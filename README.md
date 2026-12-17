# CaterPro – Frontend Client

## Project Purpose
CaterPro is a Catering Service Management Platform connecting customers with professional catering businesses. This repository contains the Next.js App Router + TypeScript + Tailwind CSS frontend with role-based dashboards (Customer, Catering Manager, Admin), BetterAuth authentication, SSLCommerz Pay-After-Service checkout flow, and the Gemini-powered CaterPro Assistant interface.

## Live URL
- Frontend Client URL: `TBD (to be added upon deployment)`
- Backend API URL: `TBD (to be added upon deployment)`

## Key Features (Planned)
- Responsive public landing page, package catalog (server-driven search/filter/sort/pagination), and package details
- BetterAuth authentication (Email/Password + Google OAuth + JWT plugin)
- Role-protected dashboards for Customer, Catering Manager, and Admin
- Pay-After-Service booking lifecycle & SSLCommerz Sandbox (BDT) payment integration
- Interactive analytics charts powered by MongoDB aggregations
- Conversational Gemini AI Catering Assistant (`CaterPro Assistant`)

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
