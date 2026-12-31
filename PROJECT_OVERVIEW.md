# ROOMMATE — Project Overview

> **Tagline:** *Find Your People. Share Your Space.*  
> **Core Idea:** *“We don’t just match people by location and rent. We match people by how they actually live.”*

*This document provides a complete, non-technical overview of the **ROOMMATE** platform — designed for stakeholders, managers, partners, and anyone who wants a clear picture of what the project does and how it works.*

---

## 1. What Is ROOMMATE?

**ROOMMATE** is a modern **lifestyle-based flatmate matching web application** designed for students and working professionals looking to share a flat in Indian cities (such as Bangalore, Mumbai, and similar urban hubs).

Instead of treating flatmate hunting like a classified ad board or a chaotic social media group, ROOMMATE helps people find **genuinely compatible living partners** by comparing their daily habits, routines, budgets, and boundaries **before** they move in together.

---

## 2. The Problem It Solves

Finding a nice apartment is easy — finding the **right person to live with** is the hard part. Most existing platforms only show rent, room photos, and pin codes. Real-life friction usually starts two weeks after moving in:

- **Clashing sleep schedules:** Early risers vs. night owls.
- **Different cleanliness standards:** Daily cleaning vs. relaxed/weekly habits.
- **Unexpected noise & parties:** Quiet weekday recharge vs. frequent gatherings.
- **Unclear shared-space boundaries:** Guests, work-from-home calls, and privacy.
- **Money & responsibility confusion:** Rent splits, deposits, utilities, and chores.
- **Hidden lifestyle mismatches:** Smoking, drinking, cooking, and pet comfort discovered only *after* signing the lease.

**ROOMMATE’s Solution:** Surface both **what aligns** and **where conflicts could happen** upfront, using a clear compatibility percentage and structured safety steps before anyone signs a rental agreement.

---

## 3. Who Is It For?

- **Young working professionals** relocating to a new city for a job.
- **University students** seeking compatible roommates on a budget.
- **Existing flat holders** looking for a replacement roommate who fits the home’s vibe.
- **Platform moderators / admins** who review ID verifications, handle reports, and keep the community safe.

---

## 4. How the App Works (End-to-End User Journey)

```mermaid
flowchart LR
    A["1. Sign Up"] --> B["2. 5-Step Lifestyle Profile"]
    B --> C["3. Discover & Compare Matches"]
    C --> D["4. Like & Mutual Match"]
    D --> E["5. Chat & Meet-First Checklist"]
    E --> F["6. Verify & Move In Safely"]
```

1. **Create an Account:** Users can sign up with email and password, reset forgotten passwords, verify their email, or sign in with Google.
2. **Complete a 5-Step Guided Onboarding:**
   - *Step 1 — Basic Info:* Name, profile photo, age, gender, occupation, company/college, and a short bio.
   - *Step 2 — Location & Budget:* City, preferred localities, monthly budget range, property type (*Shared Flat, Private Room in 2BHK/3BHK, Studio/1BHK Split, Co-living*), move-in month, lease duration (*3, 6, 11, 12+ months, or Flexible*), and gender preference.
   - *Step 3 — Lifestyle Preferences:* Sleep and wake schedules, party style, cleaning habits, cooking habits, noise preference, and guest comfort.
   - *Step 4 — Personal Habits & Dealbreakers:* Smoking, drinking, pet comfort, grocery sharing, chore sharing, work-from-home routine, plus optional strict dealbreakers (e.g., smoke-free home or pet-friendly only).
   - *Step 5 — Review & Publish:* Live preview of how the profile will look to other users before going live.
3. **Discover Compatible Flatmates:** Users browse recommended flatmates sorted by highest compatibility score — either in a **swipeable card view** or a **grid view**.
4. **Match Mutually:** Users can shortlist favorites for later, pass on unsuitable profiles, or send a Like. When two people like each other, it creates an instant **Mutual Match** with a celebration screen.
5. **Chat & Plan Safely:** Matched users talk inside the built-in real-time chat using icebreakers, online status indicators, and a **5-step Meet-First Safety Checklist**.
6. **Verify & Finalize:** Users can submit an ID for manual review to earn a **Verified** badge, meet safely in person, inspect the flat, and sign their lease with confidence.

---

## 5. Smart Compatibility Scoring (10 Factors)

Rather than random suggestions, every potential flatmate receives a transparent **0%–100% Compatibility Score** based on **10 weighted dimensions**:

| Factor | Importance (Weight) | What It Checks |
| :--- | :---: | :--- |
| **Budget Alignment** | 22% | Whether both people’s monthly rent ranges overlap |
| **Location Overlap** | 20% | Same city, primary locality, and overlapping preferred areas |
| **Sleep & Wake Rhythm** | 14% | Early sleeper vs. night owl and morning routines |
| **Cleaning Standards** | 12% | Daily, weekly, or flexible cleaning expectations |
| **Noise & Vibe** | 8% | Quiet, moderate, or social home environment |
| **Social & Party Style** | 7% | Never, occasional, or frequent hosting |
| **Guest Expectations** | 5% | Rarely, occasionally, or frequently having guests over |
| **Kitchen & Cooking** | 4% | Cooking regularly, ordering food, or both |
| **Pet Compatibility** | 4% | Comfort living with pets |
| **Daily Habits & Sharing** | 4% | Smoking, drinking, groceries, chores, and work-from-home |
| **Total** | **100%** | **Shows strengths, conflicts & exact breakdown** |

**Hard Dealbreakers:** If a user specifies strict rules (such as gender preference, a non-smoking flat, or a pet-friendly flat), profiles that violate those rules are automatically hidden from the default feed and flagged clearly.

---

## 6. Key Features Across the Platform

### A. Public Landing Page
- Clean, welcoming introduction explaining the problem ROOMMATE solves, how it works in 5 steps, user testimonials, trust highlights, and a collapsible FAQ section.

### B. Personal Dashboard
- Personalized hub showing profile completion progress, number of mutual matches, saved shortlist count, verification status, and top 3 recommended flatmates right now.

### C. Smart Discovery & Filtering
- Switch between **Card Deck** (swipe style) and **Grid View**.
- Filter by location, maximum/minimum budget, age, gender preference, occupation, minimum compatibility %, sleep schedule, cleaning habits, smoking, and pet comfort.
- Detailed inspection view showing each person’s full score breakdown, top strengths, and potential friction points before making a decision.

### D. Matches & Shortlist
- Dedicated tabs for **Mutual Matches** (ready to chat) and **Shortlisted Profiles** (bookmarked to compare later).

### E. Real-Time Messaging
- Private 1-to-1 chat unlocked only after mutual consent (both users like each other).
- Includes ready-to-use conversation starters, unread message indicators, read receipts, online status, and direct **Report** and **Block** buttons.

### F. Trust, Verification & Safety Center
- **Identity Verification:** Users can submit *Aadhaar / National ID, Passport, Driver License, or Work / University ID*. Submitting **never** auto-verifies an account — every submission enters a **Pending Review** state until approved or rejected by an authorized moderator.
- **Meet-First Interactive Checklist** (available both in the Safety Center and inside each chat):
  1. Meet in a public place (e.g., a café first)
  2. Discuss rent, utilities & security deposits
  3. Visit the property in person
  4. Agree on household responsibilities & guest rules
  5. Verify rental agreement details (ownership, lock-in, notice period)
- **Privacy Controls:** Users can choose whether to show online status, display their exact budget, or stay visible in discovery — plus manage blocked accounts or permanently delete their account at any time.

### G. Admin Moderation Console
A dedicated internal control panel (accessible only to authorized admins) with:
- **Live Business Metrics:** Total Users, Active Profiles, Total Matches, Pro Subscribers, Estimated Monthly Revenue, and Pending Safety Queues.
- **Verification Queue:** Review submitted ID documents and approve or reject them.
- **Reported Accounts:** Review user complaints and mark them resolved or dismissed.
- **User Management:** View accounts and suspend or reactivate users when needed.

---

## 7. Business Model (Freemium Monetization)

ROOMMATE uses a simple, transparent **one-time monthly pass** model designed for Indian users — **no forced auto-renewal**:

| Feature | Free Explorer (₹0 / forever) | ROOMMATE Pro (₹200 / 30 days) |
| :--- | :---: | :---: |
| Create account & 5-step lifestyle profile | Included | Included |
| Browse Discovery cards & use all filters | Included | Included |
| Full 10-dimension compatibility scores | Included | Included |
| Shortlist profiles & Safety/Verification tools | Included | Included |
| Send unlimited Likes & create Mutual Matches | — | Included |
| Unlimited 1-to-1 Real-Time Chat | — | Included |
| Pro Member trust badge | — | Included |

- **Payments:** Supports **UPI, Debit/Credit Cards, and Netbanking** (via Razorpay), with a built-in **Payment History** section for user receipts.
- **Zero lock-in:** Users only pay ₹200 for 30 days when they are actively searching for a flatmate.

---

## 8. Look, Feel & Usability

- **Warm & Approachable Aesthetic:** Uses a soft cream, blush-pink, and deep espresso color theme — intentionally friendly and modern rather than looking like a cold property listing site.
- **Responsive Design:** Works smoothly across desktop laptops, tablets, and mobile phones.
- **Smooth Guided Experience:** Subtle animations, instant notifications, clear status badges (*Verified*, *Pending*, *Pro Member*), and straightforward navigation.
- **Ready for Live Demos:** Includes a built-in demonstration mode with sample flatmate profiles so stakeholders, partners, or new users can explore matching, chat, verification, and admin features immediately without needing real user accounts.

---

## 9. Project Summary

In short, **ROOMMATE** is a complete, end-to-end **consumer product**, not just a simple webpage. It covers:

- **Real-world problem solving** in urban shared housing across India.
- **Product thinking:** Clear onboarding, structured compatibility logic, and mutual-consent matching.
- **Trust & safety design:** Human-reviewed ID verification, privacy toggles, blocking/reporting, and a guided Meet-First checklist.
- **Monetization readiness:** Clear free-to-paid funnel with ₹200/30-day UPI/Card checkout and revenue tracking.
- **Operational readiness:** Built-in admin panel for moderation, safety, and user oversight.
- **Full user lifecycle:** From landing page → sign up → onboarding → discovery → matching → real-time chat → paid upgrade → safety verification → account management.
