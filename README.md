# CaterPro – Client

## Project Purpose
CaterPro is a catering service management platform that connects customers with catering teams. This repository is the Next.js App Router + TypeScript + Tailwind CSS frontend: public catalogue, role-based dashboards, BetterAuth authentication, JWT-backed calls to the Express API, SSLCommerz checkout redirect, and the database-grounded CaterPro Assistant.

## Live URL
https://caterpro-client-amber.vercel.app/

## Key Features
- Email/password sign-in and optional Google and GitHub OAuth through BetterAuth with the MongoDB adapter. Configure each OAuth provider's client ID and secret to enable it; leave its credentials unset to disable that provider.
- Forgot-password and reset-password flows use BetterAuth verification tokens, expire after one hour, and revoke sessions after a successful reset.
- Password reset email delivery uses Brevo with `BREVO_API_KEY`, `EMAIL_FROM`, and optional `EMAIL_FROM_NAME`; leave the API key and sender unset only for local development where mail delivery is intentionally unavailable.

## Password Reset Configuration

Password reset emails use Brevo. Configure these variables in the Vercel project:

- `BREVO_API_KEY`: a Brevo API key.
- `EMAIL_FROM`: a verified Brevo sender, for example `noreply@your-verified-domain.example`.
- `EMAIL_FROM_NAME` (optional): the sender display name.
- Keep `BETTER_AUTH_URL` set to the public frontend origin.
- Keep `NEXT_PUBLIC_APP_URL` set to the public frontend origin.

Brevo requires sender/domain verification before production mail can be sent from a custom sender. Without `BREVO_API_KEY` or `EMAIL_FROM`, BetterAuth returns a delivery failure instead of claiming an email was sent.
- New users always receive the `customer` role; privileged roles cannot be self-assigned.
- JWT access-token helper that attaches `Authorization: Bearer <JWT>` to Express API requests.
- Role-scoped dashboards: customer bookings/payments/reviews, manager catalogue and booking workflow, admin users/categories/contact inbox.
- SSLCommerz and Stripe checkout for confirmed active bookings, with server-side payment verification.
- Public package browser, booking request form, testimonials shown only when data exists, and a public contact form.
- Monthly revenue, booking-status and popular-package charts on the dashboards.
- CaterPro Assistant answers grounded in published database packages.
- Build-time production checks that require public, non-localhost values for the public app and API URLs.
- Contact and social links are rendered only when their public variables are set.

## NPM Packages Used
- Runtime: `next`, `react`, `react-dom`, `better-auth`, `mongodb`, `lucide-react`, `motion`, `recharts`, `sonner`, `react-hook-form`, `@hookform/resolvers`, `zod`, `clsx`, `tailwind-merge`, `class-variance-authority`
- Development: `typescript`, `eslint`, `eslint-config-next`, `tailwindcss`, `@tailwindcss/turbopack`, `@types/node`, `@types/react`, `@types/react-dom`

## Local Setup
1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_API_URL` for public browser configuration.
3. Set `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `MONGODB_URI`, and `MONGODB_DB_NAME` in the Next.js server runtime only; never use the `NEXT_PUBLIC_` prefix for secrets or database settings.
4. Configure Brevo's `BREVO_API_KEY`, `EMAIL_FROM`, and optional `EMAIL_FROM_NAME` in the Next.js server runtime.
5. Google and GitHub sign-in additionally use `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` and `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`, respectively. Leave a provider's pair unset to disable it.
6. Configure `BETTER_AUTH_JWKS_URL`, `BETTER_AUTH_ISSUER`, and `BETTER_AUTH_AUDIENCE` on the Express server to match the canonical `BETTER_AUTH_URL` origin. Auth routes are served under `/api/auth/*`, including the JWKS endpoint.
7. Install dependencies with `npm install`, then start the development server with `npm run dev`.
8. Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

Optional public display variables: `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_ADDRESS`, `NEXT_PUBLIC_SOCIAL_FACEBOOK`, `NEXT_PUBLIC_SOCIAL_INSTAGRAM`, `NEXT_PUBLIC_SOCIAL_X`. Unset values hide the corresponding footer and contact-page items.

## Verification
- `npm test`
- `npm run typecheck`: passed.
- `npm run lint`: passed with no warnings.
- `npm run build`: passed.
