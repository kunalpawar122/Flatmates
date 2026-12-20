# ROOMMATE — Find Your People. Share Your Space.

A modern, dark-first flatmate matching application built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons, and Firebase**.

> **"WE DON'T JUST MATCH PEOPLE BY LOCATION AND RENT. WE MATCH PEOPLE BY HOW THEY ACTUALLY LIVE."**

## Features Implemented
- **Landing Page**: Hero with animated flatmate match preview, Problem/Solution sections, 5-step How It Works, Testimonials, FAQ accordion, and responsive navigation.
- **Authentication**: Sign up, Login, Forgot Password, Email Verification, Google OAuth (Firebase mode), and protected route guards.
- **5-Step Onboarding & Profile Editor**: Basic info + photo upload, location & budget, lifestyle preferences (sleep/wake, cleaning, parties, cooking, noise, guests), personal habits with flexible options + hard dealbreakers, and live profile preview.
- **Weighted Compatibility Engine** (`src/services/matchingService.ts`): Deterministic 0%–100% scoring across 10 weighted dimensions (budget 22%, location 20%, sleep/wake 14%, cleaning 12%, noise 8%, party 7%, guests 5%, cooking 4%, pets 4%, habits 4%), highlighting strengths, conflicts, and hard dealbreakers.
- **Discovery & Mutual Matching**: Swipeable Tinder-style card deck + grid view, multi-criteria filters, shortlist bookmarking, full compatibility inspection modal, and automatic mutual match creation.
- **Real-Time Chat & Meet-First Checklist**: Live conversation list, unread indicators, online status, read receipts, icebreakers, interactive Meet-First safety checklist, report & block controls.
- **Trust & Safety Center**: Identity verification submission (`unverified` → `pending` → `verified`/`rejected` only via authorized moderation review), Chat First & Meet First workflows, privacy controls, and account deletion.
- **Admin Moderation Console**: Admin-only dashboard for platform metrics, verification approval/rejection, report moderation, and user suspension.

## Running Locally

```bash
npm install
npm run dev
```

## Production Firebase Setup vs. Development Mode

- **Development Mode (default when `.env` Firebase vars are blank)**: Runs with local browser persistence (`localStorage`) + `BroadcastChannel` cross-tab real-time sync and clearly-labelled test accounts (`alex@roommate.app`, `aarav@example.dev`, `admin@roommate.app`) so you can test multi-user matching, chat, verification, and admin review immediately.
- **Production Firebase Mode**:
  1. Copy `.env.example` to `.env` and fill in your Firebase project credentials (`VITE_FIREBASE_*`).
  2. Set `VITE_ADMIN_EMAILS` to your admin email(s).
  3. Deploy `firestore.rules` and `storage.rules` to your Firebase project.

## Testing & Build

```bash
npm test
npm run build
```
