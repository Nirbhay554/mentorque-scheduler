# Mentorque Mentoring Call Scheduling System

This is a completed take-home assignment containing the Mentorque Availability Tracker, refactored to support Role-Based Access Control (RBAC) and a full vectorless recommendation system.

## Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL database (NeonDB, Supabase, or local Postgres)

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd availability-trackerbackend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your `.env` file (see `.env.example` if available, or create one):
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/mentorque"
   JWT_SECRET="your-super-secret-key"
   PORT=5000
   ```
4. Push the Prisma schema to the database:
   ```bash
   npx prisma db push
   ```
5. Seed the database (creates 1 admin, 5 mentors, 10 users):
   ```bash
   node src/scripts/seed.js
   ```
6. Start the server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd availabilitytrackerfrontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file for the frontend:
   ```
   VITE_API_URL=http://localhost:5000
   ```
4. Start the frontend:
   ```bash
   npm run dev
   ```

## Key Features Implemented
- **RBAC Simplification**: Stripped out Google OAuth and embedded SSO logic in favor of a robust, standard JWT authentication flow.
- **Dynamic Book-a-Call Dashboard**: Converted `AdminSettings` into a full-featured booking flow. Admins can search for users, select call types (`RESUME_REVAMP`, `JOB_MARKET_GUIDANCE`, `MOCK_INTERVIEW`), and see dynamically scored mentor recommendations based on mutual tags and descriptions.
- **Overlap Validation**: Includes a true mutual overlap check between the selected User and Mentor before finalizing a booking. Timezone conversion (GMT/IST) is fully supported during the scheduling flow.
- **Clean Architecture**: Database schema updated to reflect role-based `tags`, `descriptions`, and explicit `CallType` definitions to support precise matching logic without complex external vector dependencies.

## Deployment Guide
- **Database**: Use NeonDB or Supabase. Obtain your connection string and add it to `DATABASE_URL`.
- **Backend (Render / Railway / Vercel)**: Set the Build Command to `npm install && npx prisma generate && npx prisma db push` and Start Command to `npm start`. Add `DATABASE_URL` and `JWT_SECRET` to the environment variables.
- **Frontend (Vercel / Netlify)**: Set Build Command to `npm run build`. Add `VITE_API_URL` pointing to the deployed backend URL.
