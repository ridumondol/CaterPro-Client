# CaterPro — Client

<p align="center">
  <strong>A modern catering service management platform</strong><br/>
  Discover catering packages, request event bookings, track service progress, and manage payments.
</p>

<p align="center">
  <a href="https://caterpro-client-amber.vercel.app/">Live Website</a> ·
  <a href="https://github.com/ridumondol/CaterPro-Client">Client Repository</a> ·
  <a href="https://github.com/ridumondol/CaterPro-Server">Server Repository</a> ·
  <a href="https://caterpro-server.onrender.com">Live API</a>
</p>

---

## Overview

**CaterPro** is a full-stack catering service management platform that connects customers with catering businesses. Customers can explore catering packages, review menus and pricing, submit event booking requests, follow booking progress, and pay after the catering service has been completed.

The client application provides the public website and role-based dashboards for Customers, Catering Managers, and Administrators. It communicates with the CaterPro REST API for application data and protected operations.

## Live Project

| Resource | Link |
|---|---|
| Live Website | https://caterpro-client-amber.vercel.app/ |
| Live API | https://caterpro-server.onrender.com |
| Client GitHub | https://github.com/ridumondol/CaterPro-Client |
| Server GitHub | https://github.com/ridumondol/CaterPro-Server |

## Key Features

### Public Website
- Responsive landing page with featured catering packages and service categories.
- Browse and explore published catering packages.
- Package details with pricing, minimum guest requirements, and included menu items.
- About Us and Contact pages.
- Responsive navigation and footer.

### Authentication & Access
- Email and password authentication powered by Better Auth.
- Google authentication.
- Persistent authenticated sessions.
- Role-based access for Customers, Catering Managers, and Administrators.
- Protected dashboard navigation and account actions.

### Customer Dashboard
- View booking summaries and recent activity.
- Explore packages and submit booking requests.
- View booking details, event information, and booking status.
- Track event progress and cancel eligible pending requests.
- Pay the full amount after the event is marked Completed.
- View payment history and manage profile information.

### Catering Manager Dashboard
- Create, view, update, and manage catering packages.
- Add and edit menu items within packages.
- Review, accept, or reject booking requests.
- Track confirmed events through Preparation, In Progress, and Completed.
- View payment records and revenue information.
- Manage business and personal profile details.

### Admin Dashboard
- View platform statistics.
- Manage customers and catering managers.
- Manage catering packages and categories.
- Monitor bookings and payment transactions.
- Manage platform content and user access.

### Payments & AI
- Pay-after-service-completion payment workflow.
- SSLCommerz payment integration.
- CaterPro Assistant powered by an AI provider to help customers understand packages and make event-related choices.

> Features and access depend on the corresponding backend implementation and account role.

## Technology Stack

| Area | Technologies |
|---|---|
| Framework | Next.js (App Router) |
| UI | React, Tailwind CSS |
| Language | TypeScript |
| Authentication | Better Auth |
| Forms & Validation | React Hook Form, Zod |
| Charts | Recharts |
| Animation | Motion |
| Notifications | Sonner |
| API Communication | REST API |

## Getting Started

### Prerequisites
- Node.js (use the version supported by the project)
- npm
- Access to the CaterPro Server API

### 1. Clone the repository

```bash
git clone https://github.com/ridumondol/CaterPro-Client.git
cd CaterPro-Client
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root and add the client-side configuration required by the application.

Use the exact variable names documented in the repository's environment example and source code. Configure the API base URL to point to the deployed API:

`https://caterpro-server.onrender.com`

For local backend development, use the local API URL configured by your server. Do not add a new environment variable name unless the application code reads it.

**Important:** Never put private API keys, database credentials, payment secrets, email credentials, or authentication secrets in `NEXT_PUBLIC_` variables. Next.js exposes those variables to the browser.

### 4. Run the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 5. Create a production build

```bash
npm run build
npm run start
```

Check `package.json` for the exact scripts supported by the current project version.

## Environment & Security

- Keep local environment files out of Git.
- Configure production environment variables in the hosting provider.
- Only public configuration values should be exposed to the browser.
- Authentication, authorization, price calculation, and payment verification must be enforced by the backend.
- Do not trust client-submitted booking totals or payment status.

## Related Project

The client works with the CaterPro backend:

- **Server repository:** https://github.com/ridumondol/CaterPro-Server
- **Live API:** https://caterpro-server.onrender.com

## Deployment

The client is deployed on **Vercel**.

Live URL: https://caterpro-client-amber.vercel.app/

For a new deployment:
1. Import the client repository into Vercel.
2. Configure the required environment variables.
3. Set the production API base URL to the deployed CaterPro API.
4. Deploy and verify the public pages, authentication, protected dashboards, and API-dependent features.

## Author

**Ridoy Mondol**

- GitHub: https://github.com/ridumondol

---

<p align="center">Built with care for better catering and event management.</p>

