# User Registration and Authentication System

A full-stack user registration and authentication application built with Next.js (App Router), TypeScript, Tailwind CSS, MongoDB Atlas, Mongoose, `bcryptjs`, `jose`, and `zod`.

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
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.
