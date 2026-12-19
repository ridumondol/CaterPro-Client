# CaterPro – Frontend Client

## Project Purpose
CaterPro is a Catering Service Management Platform connecting customers with professional catering businesses. This repository contains the Next.js App Router + TypeScript + Tailwind CSS frontend with role-based dashboards (Customer, Catering Manager, Admin), BetterAuth authentication, SSLCommerz Pay-After-Service checkout flow, and the Gemini-powered CaterPro Assistant interface.

## Live URL
- Frontend Client URL: `TBD (to be added upon deployment)`
- Backend API URL: `TBD (to be added upon deployment)`

## Key Features
- BetterAuth authentication (Email/Password + Google OAuth + JWT/JWKS plugin) using the MongoDB adapter
- New users always receive the `customer` role; privileged roles are never self-assignable
- JWT retrieval helper for authenticated Express API requests
- Responsive public pages, role-protected dashboards (Customer, Manager, Admin), Pay-After-Service checkout, analytics, and `CaterPro Assistant`

## Phase 2 Auth Setup
- Copy `.env.example` to `.env.local` and fill in `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`.
- Register `http://localhost:3000/api/auth/callback/google` (and the production equivalent) as an authorized Google OAuth redirect URI.
- `BETTER_AUTH_ISSUER` and `BETTER_AUTH_AUDIENCE` default to `BETTER_AUTH_URL`; keep them identical to the Express server settings.
- Auth endpoints are served at `/api/auth/*`, including `/api/auth/jwks` and `/api/auth/token`.

## NPM Packages Used
- `next`, `react`, `react-dom`, `typescript`
- `tailwindcss`, `lucide-react`, `motion`, `recharts`, `sonner`
- `better-auth`, `mongodb`
- `react-hook-form`, `@hookform/resolvers`, `zod`
- `clsx`, `tailwind-merge`, `class-variance-authority`

## Local Setup
1. Copy `.env.example` to `.env.local` and populate credentials.
2. Install dependencies: `npm install`
3. Start development server: `npm run dev`
4. Lint & build: `npm run lint && npm run build`
