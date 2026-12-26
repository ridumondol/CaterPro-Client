import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createAuthLifecycle } from "../src/lib/auth.ts";
import { createAuthHandlerCache } from "../src/lib/auth-handler-cache.ts";
import {
  DEFAULT_AUTH_CALLBACK,
  isDashboardPath,
  resolvePostAuthPath,
  sanitizeNextPath,
  socialCallbackPath,
} from "../src/lib/next-path.ts";
import {
  changePasswordSchema,
  passwordSchema,
  resetPasswordSchema,
  signupSchema,
} from "../src/lib/validation.ts";
import {
  extractItemsFromPayload,
  toPaginatedPayload,
  unwrapDataEnvelope,
} from "../src/lib/api-contracts.ts";
import { collectPaymentReturnParams } from "../src/lib/payment-return-params.ts";

function source(relativePath) {
  return readFile(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("F-01 auth lifecycle shares one initialization, drops it on close, and creates a fresh instance", async () => {
  let created = 0;
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const closed = [];
  const lifecycle = createAuthLifecycle(async () => {
    const id = ++created;
    await gate;
    return {
      instance: { id },
      close: async () => {
        closed.push(id);
      },
    };
  });

  const first = lifecycle.getAuth();
  const concurrent = lifecycle.getAuth();
  release();
  const [firstAuth, secondAuth] = await Promise.all([first, concurrent]);

  assert.equal(created, 1);
  assert.strictEqual(firstAuth, secondAuth);
  assert.equal((await lifecycle.getAuth()).id, 1);
  assert.equal(created, 1);

  await lifecycle.close();
  assert.deepEqual(closed, [1]);

  const freshAuth = await lifecycle.getAuth();
  assert.equal(freshAuth.id, 2);
  assert.equal(created, 2);
  assert.notStrictEqual(freshAuth, firstAuth);
});

test("F-01 failed initialization is never cached and close cancels an in-flight initialization", async () => {
  let attempts = 0;
  const retrying = createAuthLifecycle(async () => {
    attempts += 1;
    if (attempts === 1) throw new Error("first connection failed");
    return { instance: { attempts }, close: () => undefined };
  });

  await assert.rejects(() => retrying.getAuth(), /first connection failed/);
  const recovered = await retrying.getAuth();
  assert.equal(attempts, 2);
  assert.equal(recovered.attempts, 2);

  let created = 0;
  let releaseFirst;
  const firstGate = new Promise((resolve) => {
    releaseFirst = resolve;
  });
  const closed = [];
  const cancelable = createAuthLifecycle(async () => {
    const id = ++created;
    if (id === 1) await firstGate;
    return {
      instance: { id },
      close: async () => {
        closed.push(id);
      },
    };
  });

  const pendingAuth = cancelable.getAuth();
  const closing = cancelable.close();
  releaseFirst();

  await assert.rejects(() => pendingAuth, /cancelled/);
  await closing;
  assert.deepEqual(closed, [1]);

  const freshAuth = await cancelable.getAuth();
  assert.equal(freshAuth.id, 2);
  assert.equal(created, 2);
});

test("F-01 auth handler cache follows instance identity and invalidates on clear", async () => {
  let auth = { generation: "first" };
  let createdHandlers = 0;
  const cache = createAuthHandlerCache(
    async () => auth,
    (currentAuth) => {
      createdHandlers += 1;
      return { auth: currentAuth, id: createdHandlers };
    },
  );

  const first = await cache.getHandlers();
  const reused = await cache.getHandlers();
  assert.strictEqual(first, reused);
  assert.equal(createdHandlers, 1);

  auth = { generation: "second" };
  const replaced = await cache.getHandlers();
  assert.notStrictEqual(replaced, first);
  assert.equal(replaced.auth.generation, "second");
  assert.equal(createdHandlers, 2);

  cache.clear();
  const afterClear = await cache.getHandlers();
  assert.notStrictEqual(afterClear, replaced);
  assert.equal(createdHandlers, 3);
});

test("F-01 auth route exports all BetterAuth handlers through the cache", async () => {
  const routeSource = await source("src/app/api/auth/[...all]/route.ts");
  const authSource = await source("src/lib/auth.ts");

  for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
    assert.match(routeSource, new RegExp(`export async function ${method}\\(`));
  }
  assert.match(routeSource, /createAuthHandlerCache\(getAuth,/);
  assert.match(authSource, /export function createAuthLifecycle/);
  assert.match(authSource, /export function getAuth\(\): Promise<CaterProAuth>/);
  assert.match(authSource, /export function closeAuth\(\): Promise<void>/);
  assert.match(authSource, /await mongoClient\.connect\(\)/);
  assert.match(authSource, /cached = null/);
  assert.match(authSource, /await resource\.close\(\)/);
});

test("F-02 API contract helpers unwrap envelopes and normalize array or paginated lists", () => {
  const paginated = {
    success: true,
    data: { items: [{ id: "item-2" }, { id: "item-3" }], total: 7, page: 2, limit: 2 },
  };
  assert.deepEqual(unwrapDataEnvelope(paginated), paginated.data);
  assert.deepEqual(toPaginatedPayload(paginated), {
    items: [{ id: "item-2" }, { id: "item-3" }],
    total: 7,
    page: 2,
    limit: 2,
  });
  assert.deepEqual(extractItemsFromPayload({ success: true, data: [{ id: "raw-1" }] }), [
    { id: "raw-1" },
  ]);
  assert.deepEqual(toPaginatedPayload(["a", "b"]), {
    items: ["a", "b"],
    total: 2,
    page: 1,
    limit: 2,
  });
  assert.deepEqual(toPaginatedPayload({ data: { items: "invalid" } }, 25), {
    items: [],
    total: 0,
    page: 1,
    limit: 25,
  });
  assert.deepEqual(toPaginatedPayload(null), { items: [], total: 0, page: 1, limit: 20 });
});

test("F-02 client list consumers use normalized pagination instead of assuming arrays", async () => {
  const apiSource = await source("src/lib/caterpro-api.ts");
  const testimonialsSource = await source("src/components/dynamic-testimonials.tsx");

  for (const methodCall of [
    "extractItemsFromPayload<CategoryRecord>",
    "unwrapPaginatedItems<ReviewRecord>",
    "unwrapPaginatedItems<CateringPackage>",
    "unwrapPaginatedPage<CateringPackage>",
    "unwrapPaginatedPage<BookingRecord>",
    "unwrapPaginatedItems<PaymentGatewayRecord>",
    "unwrapPaginatedItems<ContactMessageRecord>",
  ]) {
    assert.ok(apiSource.includes(methodCall), `missing ${methodCall}`);
  }
  assert.match(testimonialsSource, /extractItemsFromPayload<unknown>\(payload\)/);
});

test("F-03 payment return parameter collection whitelists, trims, and prefers form fields", () => {
  const query = new URLSearchParams({
    payment: "success",
    tran_id: "query-tran",
    bookingId: "booking-1",
    unknown: "must-not-pass",
    session_id: "   ",
  });
  const formData = new FormData();
  formData.set("payment", "failure");
  formData.set("tran_id", "form-tran");
  formData.set("val_id", "form-val");
  formData.set("gateway", "sslcommerz");
  formData.set("invoice_secret", "must-not-pass");

  const collected = collectPaymentReturnParams(query, formData);
  assert.deepEqual(Object.fromEntries(collected), {
    payment: "failure",
    tran_id: "form-tran",
    val_id: "form-val",
    bookingId: "booking-1",
    gateway: "sslcommerz",
  });

  assert.deepEqual(Object.fromEntries(collectPaymentReturnParams(query)), {
    payment: "success",
    tran_id: "query-tran",
    bookingId: "booking-1",
  });

  assert.deepEqual(
    Object.fromEntries(
      collectPaymentReturnParams(
        new URLSearchParams({ gateway: "stripe", session_id: "cs_test_session" }),
      ),
    ),
    { session_id: "cs_test_session", gateway: "stripe" },
  );

  const oversized = new URLSearchParams({ tran_id: "x".repeat(3000) });
  assert.equal(collectPaymentReturnParams(oversized).get("tran_id").length, 2048);
});

test("F-03 client return route redirects GET and POST callbacks to bookings and dashboard verifies once", async () => {
  const routeSource = await source("src/app/api/payments/return/route.ts");
  const bookingsSource = await source("src/components/dashboard/customer-bookings.tsx");
  const redirectSource = await source("src/lib/payment-return.ts");
  const successRouteSource = await source("src/app/payments/success/route.ts");
  const failureRouteSource = await source("src/app/payments/failure/route.ts");
  const cancelRouteSource = await source("src/app/payments/cancel/route.ts");

  assert.match(routeSource, /export async function GET\(request: NextRequest\)/);
  assert.match(routeSource, /export async function POST\(request: NextRequest\)/);
  assert.match(routeSource, /payment-return-params/);
  assert.match(routeSource, /await request\.formData\(\)\.catch\(\(\) => null\)/);
  assert.match(routeSource, /collectPaymentReturnParams\(request\.nextUrl\.searchParams, formData\)/);
  assert.match(routeSource, /target\.pathname = "\/dashboard\/customer\/bookings"/);
  assert.match(routeSource, /NextResponse\.redirect\(target, 303\)/);
  assert.match(redirectSource, /collectPaymentReturnParams\(request\.nextUrl\.searchParams, formData\)/);
  assert.match(redirectSource, /params\.set\("payment", outcome\)/);
  for (const callbackRoute of [successRouteSource, failureRouteSource, cancelRouteSource]) {
    assert.match(callbackRoute, /redirectPaymentCallback\(request,/);
  }

  assert.match(bookingsSource, /searchParams\.get\("payment"\)/);
  assert.match(bookingsSource, /searchParams\.get\("tran_id"\)/);
  assert.match(bookingsSource, /searchParams\.get\("val_id"\)[\s\S]*searchParams\.get\("session_id"\)/);
  assert.match(bookingsSource, /caterproApi\.verifyPayment\(transactionId, valId\)/);
  assert.match(bookingsSource, /payment === "failure"/);
  assert.match(bookingsSource, /payment === "cancel"/);
});

test("F-05 and F-13 client contracts match server booking, transaction, and initiation shapes", async () => {
  const apiSource = await source("src/lib/caterpro-api.ts");
  const bookingsSource = await source("src/components/dashboard/customer-bookings.tsx");

  const bookingContract = apiSource.match(/export interface BookingRecord \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(bookingContract, /customerName: string/);
  assert.match(bookingContract, /customerEmail: string/);
  assert.match(bookingContract, /packagePricePerPerson: number/);
  assert.match(bookingContract, /minimumGuests\?: number/);
  assert.match(bookingContract, /menuSnapshot: MenuItem\[\]/);
  assert.match(bookingContract, /menuItems\?: MenuItem\[\]/);

  const transactionContract = apiSource.match(/export interface TransactionRecord \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(transactionContract, /amount: number/);
  assert.match(transactionContract, /paymentMethod: "Stripe" \| "SSLCommerz"/);
  assert.match(transactionContract, /gatewaySessionKey: string \| null/);
  assert.match(transactionContract, /gatewayUrl: string \| null/);
  assert.match(transactionContract, /paidAt: string \| null/);

  const initiationContract = apiSource.match(/export interface PaymentInitiationResponse \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(initiationContract, /gatewayUrl: string/);
  assert.match(initiationContract, /transaction: TransactionRecord/);
  assert.match(initiationContract, /booking: BookingRecord/);

  assert.match(apiSource, /JSON\.stringify\(gateway \? \{ bookingId, gateway \} : \{ bookingId \}\)/);
  assert.match(bookingsSource, /caterproApi\.initiatePayment\(booking\.id, gateway\)/);
  assert.match(bookingsSource, /res\.gatewayUrl/);
  assert.match(bookingsSource, /result\.transaction\.amount/);
  assert.match(bookingsSource, /transaction\.paymentMethod/);
});

test("F-07 detail and list payment actions use configured gateways and selected checkout method", async () => {
  const bookingsSource = await source("src/components/dashboard/customer-bookings.tsx");

  assert.match(bookingsSource, /caterproApi\.getPaymentGateways\(\)/);
  assert.match(bookingsSource, /pickDefaultGateway\(items, current\)/);
  assert.match(bookingsSource, /onSelectGateway=\{setSelectedGateway\}/);
  assert.match(bookingsSource, /onClick=\{\(\) => openPaymentDialog\(booking\)\}/);
  assert.match(bookingsSource, /onClick=\{\(\) => onPay\(selectedGateway\)\}/);
  assert.match(bookingsSource, /hasAvailableGateway/);
  assert.match(bookingsSource, /eligibility\.canPayNow[\s\S]*?Pay Now/);
  assert.match(bookingsSource, /Online payment is not available right now because no payment gateway is\s+configured/);
});

test("F-08 admin change-password and messages sections are routable and linked in navigation", async () => {
  const sectionSource = await source("src/components/dashboard/dashboard-section.tsx");
  const shellSource = await source("src/components/dashboard-shell.tsx");
  const adminSource = await source("src/components/dashboard/admin-dashboard.tsx");

  assert.match(sectionSource, /admin:\s*\[[^\]]*"messages"[^\]]*"change-password"/);
  assert.match(shellSource, /href: "\/dashboard\/admin\/messages", label: "Messages"/);
  assert.match(shellSource, /href: "\/dashboard\/admin\/change-password", label: "Change password"/);
  assert.match(adminSource, /section === "change-password"/);
  assert.match(adminSource, /return <ChangePasswordSection \/>/);
});

test("F-09 shared password policy preserves whitespace and is used by change-password UI", async () => {
  const strong = "Abcd 123";
  assert.equal(passwordSchema.safeParse(strong).success, true);
  assert.equal(passwordSchema.parse(strong), strong);
  assert.equal(passwordSchema.safeParse("abcdefgh").success, false);
  assert.equal(passwordSchema.safeParse("12345678").success, false);
  assert.equal(passwordSchema.safeParse("abc1234").success, false);
  assert.equal(passwordSchema.safeParse("a1" + "x".repeat(126)).success, true);
  assert.equal(passwordSchema.safeParse("a1" + "x".repeat(127)).success, false);

  const changed = changePasswordSchema.safeParse({
    currentPassword: " ",
    newPassword: strong,
    confirmPassword: strong,
  });
  assert.equal(changed.success, true);
  assert.equal(changed.success && changed.data.newPassword, strong);
  assert.equal(changed.success && changed.data.currentPassword, " ");
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: "",
      newPassword: strong,
      confirmPassword: strong,
    }).success,
    false,
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: "old-password",
      newPassword: strong,
      confirmPassword: "different 123",
    }).success,
    false,
  );

  assert.equal(
    signupSchema.safeParse({
      name: "Test Customer",
      email: "customer@example.com",
      phone: "",
      password: "abcdefgh",
      confirmPassword: "abcdefgh",
    }).success,
    false,
  );
  assert.equal(
    resetPasswordSchema.safeParse({
      password: "12345678",
      confirmPassword: "12345678",
    }).success,
    false,
  );

  const adminSource = await source("src/components/dashboard/admin-dashboard.tsx");
  assert.match(adminSource, /changePasswordSchema\.safeParse/);
  assert.match(adminSource, /currentPassword: parsed\.data\.currentPassword/);
  assert.match(adminSource, /newPassword: parsed\.data\.newPassword/);
  assert.doesNotMatch(adminSource, /currentPassword\.trim\(\)|newPassword\.trim\(\)/);
  assert.match(adminSource, /const \[saving, setSaving\] = useState\(false\)/);
  assert.match(adminSource, /showConfirmPassword/);
  assert.match(adminSource, /disabled=\{saving\}/);
});

test("F-15 sanitizeNextPath accepts only safe same-origin relative destinations", () => {
  assert.equal(sanitizeNextPath("/packages?search=wedding#top"), "/packages?search=wedding#top");
  assert.equal(sanitizeNextPath("/dashboard/customer/bookings?tab=active"), "/dashboard/customer/bookings?tab=active");

  for (const unsafe of [
    "",
    "https://evil.example/path",
    "//evil.example/path",
    "/\\evil.example",
    "javascript:alert(1)",
    "/%2F%2Fevil.example",
    "/%5Cevil.example",
    "/bad%0d%0aheader",
    "/bad%E0%A4%A",
    "/" + "x".repeat(2048),
    null,
    undefined,
  ]) {
    assert.equal(sanitizeNextPath(unsafe), null, String(unsafe));
  }
});

test("F-15 role-aware post-auth resolution and social callbacks preserve only safe targets", () => {
  assert.equal(isDashboardPath("/dashboard"), true);
  assert.equal(isDashboardPath("/dashboard/customer/bookings"), true);
  assert.equal(isDashboardPath("/dashboard%2Fadmin"), true);
  assert.equal(isDashboardPath("/packages"), false);
  assert.equal(DEFAULT_AUTH_CALLBACK, "/dashboard");

  assert.equal(
    resolvePostAuthPath({ nextPath: "/packages?category=wedding", role: "customer" }),
    "/packages?category=wedding",
  );
  assert.equal(
    resolvePostAuthPath({ nextPath: "/dashboard/customer/bookings", role: "customer" }),
    "/dashboard/customer/bookings",
  );
  assert.equal(
    resolvePostAuthPath({ nextPath: "/dashboard/admin", role: "customer" }),
    "/dashboard/customer",
  );
  assert.equal(
    resolvePostAuthPath({ nextPath: "/dashboard%2Fadmin", role: "customer" }),
    "/dashboard/customer",
  );
  assert.equal(
    resolvePostAuthPath({
      nextPath: "/dashboard/manager/events",
      role: "manager",
      dashboardPath: "/dashboard/manager",
    }),
    "/dashboard/manager/events",
  );
  assert.equal(
    resolvePostAuthPath({ nextPath: "https://evil.example", role: "admin" }),
    "/dashboard/admin",
  );
  assert.equal(
    resolvePostAuthPath({ nextPath: "/dashboard/admin/change-password", role: "admin" }),
    "/dashboard/admin/change-password",
  );

  assert.equal(socialCallbackPath("/packages?search=wedding"), "/packages?search=wedding");
  assert.equal(socialCallbackPath("/dashboard/customer/bookings"), "/dashboard");
  assert.equal(socialCallbackPath("//evil.example"), "/dashboard");
  assert.equal(socialCallbackPath(null), "/dashboard");
});

test("F-15 login, registration, and social buttons carry sanitized next targets", async () => {
  const loginSource = await source("src/components/auth/login-form.tsx");
  const registerSource = await source("src/components/auth/register-form.tsx");
  const googleSource = await source("src/components/google-auth-button.tsx");
  const githubSource = await source("src/components/github-auth-button.tsx");
  const registerPageSource = await source("src/app/(site)/register/page.tsx");

  for (const formSource of [loginSource, registerSource]) {
    assert.match(formSource, /sanitizeNextPath\(searchParams\.get\("next"\)\)/);
    assert.match(formSource, /resolvePostAuthPath\(\{/);
    assert.match(formSource, /<GoogleAuthButton mode="(?:login|signup)" nextPath=\{nextPath\} \/>/);
    assert.match(formSource, /<GitHubAuthButton mode="(?:login|signup)" nextPath=\{nextPath\} \/>/);
  }
  assert.match(registerSource, /useSearchParams/);
  assert.match(registerPageSource, /import \{ Suspense \} from "react"/);
  assert.match(registerPageSource, /<Suspense fallback=/);
  assert.match(googleSource, /socialCallbackPath\(nextPath\)/);
  assert.match(googleSource, /nextPath\?: string \| null/);
  assert.match(githubSource, /nextPath\?: string \| null/);
  assert.match(githubSource, /nextPath=\{nextPath\}/);
});

test("F-16 partner calls to action use contact onboarding instead of customer registration", async () => {
  const homeSource = await source("src/app/(site)/page.tsx");

  assert.match(homeSource, /<Link href="\/contact"[^>]*>\s*Partner with CaterPro\s*<\/Link>/);
  assert.match(homeSource, /<Link href="\/contact"[^>]*>\s*Contact our partnerships team/);
  assert.match(homeSource, /Catering partners are onboarded through our team/i);
  assert.doesNotMatch(homeSource, /Become a catering partner|Join as a catering partner/);
});

test("F-17 newsletter signup is clearly unavailable with no fake form or success toast", async () => {
  const footerSource = await source("src/components/site-footer.tsx");

  assert.match(footerSource, /Newsletter signup is not available yet/);
  assert.match(footerSource, /href="\/contact"/);
  assert.doesNotMatch(footerSource, /<form|handleSubscribe|newsletterSchema|toast\.message|type="email"/);
});

test("F-18 client env example and README document Brevo variables and no Resend key", async () => {
  const envExample = await source(".env.example");
  const readme = await source("README.md");

  assert.match(envExample, /# Server-runtime password reset email \(Brevo\)/);
  assert.match(envExample, /^BREVO_API_KEY=/m);
  assert.match(envExample, /^EMAIL_FROM=/m);
  assert.match(envExample, /^EMAIL_FROM_NAME=/m);
  assert.doesNotMatch(envExample, /RESEND_API_KEY/);

  assert.match(readme, /Brevo/);
  assert.match(readme, /BREVO_API_KEY/);
  assert.match(readme, /EMAIL_FROM_NAME/);
  assert.doesNotMatch(readme, /Resend|RESEND_API_KEY/);
});
