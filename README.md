# User Registration and Authentication System

A full-stack user registration, authentication, **fixed 30-second server session**, and **role + page-level privilege management** application built with Next.js (App Router), TypeScript, Tailwind CSS, MongoDB Atlas, Mongoose, `bcryptjs`, `jose`, and `zod`.

## Features

- **User Registration & Login:** Zod validation (client & server), `bcryptjs` password hashing (`12` rounds), constant-time login comparison, and duplicate email protection.
- **Fixed 30-Second Session Timeout:** Signed HS256 JWT (`jose`) stored in an `HttpOnly`, `SameSite=Lax`, production-`Secure` cookie paired with a MongoDB `Session` record. Refreshing does not reset the 30s expiration; expired or logged-out sessions are rejected on the server.
- **User Privileges Management:** Supports **Admin**, **Manager**, and **Staff** roles, reusable **Permission Groups**, and per-user permission grants/revokes.
- **Page-Level CRUD Permissions:** Granular `View`, `Create`, `Edit`, and `Delete` permissions per page (`Dashboard`, `Users`, `Reports`, `Settings`, `Permissions`). Unauthorized pages are hidden in navigation and enforced with `403 Forbidden` on both Server Components and API routes.
- **Live Permission Enforcement:** Effective permissions are resolved fresh from MongoDB on every request, so privilege changes take effect immediately.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env.local` file in the project root (gitignored) and add your environment variables:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/user_registration_system?retryWrites=true&w=majority
   SESSION_SECRET=your_random_secret_at_least_32_characters
   ```
3. *(Optional)* Seed an Admin account and starter Permission Groups, or promote an existing registered user:
   ```bash
   npm run seed:admin
   # Or promote an existing registered user:
   npm run seed:admin -- promote your-email@example.com
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Verification Scripts

```bash
npm run test:permissions
npm run typecheck
npm run lint
npm run build
```
