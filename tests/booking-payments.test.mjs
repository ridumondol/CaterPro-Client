import test from "node:test";
import assert from "node:assert/strict";
import {
  getPaymentEligibility,
  pickDefaultGateway,
} from "../src/lib/booking-payments.ts";

const statuses = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

test("Pay Now is available after confirmation for active Unpaid bookings", () => {
  for (const status of statuses) {
    for (const paymentStatus of [
      "Unpaid",
      "Pending",
      "Paid",
      "Failed",
      "Refunded",
    ]) {
      const result = getPaymentEligibility({ status, paymentStatus });
      const eligible =
        ["Confirmed", "Preparation", "In Progress", "Completed"].includes(status) &&
        paymentStatus === "Unpaid";
      assert.equal(
        result.canPayNow,
        eligible,
        `${status} + ${paymentStatus} canPayNow`,
      );
      assert.equal(
        result.action === "pay",
        eligible ||
          (["Confirmed", "Preparation", "In Progress", "Completed"].includes(status) &&
            paymentStatus === "Awaiting Payment"),
        `${status} + ${paymentStatus} pay action`,
      );
      if (!["Confirmed", "Preparation", "In Progress", "Completed"].includes(status)) {
        assert.equal(
          result.action,
          null,
          `${status} + ${paymentStatus} must not offer payment`,
        );
        assert.equal(result.canPayNow, false);
      }
    }
  }
  assert.equal(
    getPaymentEligibility({
      status: "Completed",
      paymentStatus: "Awaiting Payment",
    }).action,
    "pay",
  );
});

test("Completed bookings expose retry, resume, and finished states clearly", () => {
  assert.deepEqual(
    getPaymentEligibility({ status: "Confirmed", paymentStatus: "Failed" }),
    {
      action: "retry",
      canPayNow: false,
      hint: "Your previous payment attempt did not complete. You can retry securely.",
    },
  );
  assert.equal(
    getPaymentEligibility({ status: "Confirmed", paymentStatus: "Pending" })
      .action,
    "resume",
  );
  assert.equal(
    getPaymentEligibility({ status: "Confirmed", paymentStatus: "Paid" }).action,
    null,
  );
  assert.equal(
    getPaymentEligibility({ status: "Confirmed", paymentStatus: "Refunded" })
      .action,
    null,
  );
});

test("legacy Awaiting Payment status is payable but not labelled Pay Now", () => {
  const result = getPaymentEligibility({
    status: "Completed",
    paymentStatus: "Awaiting Payment",
  });
  assert.equal(result.action, "pay");
  assert.equal(result.canPayNow, false);
});

test("gateway selection keeps available choices and falls back to a configured provider", () => {
  const gateways = [
    {
      method: "SSLCommerz",
      name: "SSLCommerz",
      available: false,
      description: "",
    },
    { method: "Stripe", name: "Stripe", available: true, description: "" },
  ];

  assert.equal(pickDefaultGateway(gateways, "SSLCommerz"), "Stripe");
  assert.equal(pickDefaultGateway(gateways, "Stripe"), "Stripe");
  assert.equal(
    pickDefaultGateway(
      [
        {
          method: "SSLCommerz",
          name: "SSLCommerz",
          available: true,
          description: "",
        },
        { method: "Stripe", name: "Stripe", available: true, description: "" },
      ],
      "Stripe",
    ),
    "Stripe",
  );
  assert.equal(
    pickDefaultGateway(
      gateways.map((gateway) => ({ ...gateway, available: false })),
      "Stripe",
    ),
    "SSLCommerz",
  );
});
