# TaiyariBook — Privacy & DPDP Compliance Technical Audit

**Target System:** `www.taiyaribook.in` (Next.js 15 Web Application + Supabase Database & Auth)  
**Document Type:** Internal Engineering & Regulatory Compliance Audit  
**Accompanying Document:** Public Privacy Policy (`/privacy-policy`)  
**Jurisdiction:** Republic of India (DPDP Act, 2023; draft DPDP Rules, 2025; IT Act, 2000)  
**Legal Disclaimer:** This audit is an internal engineering analysis derived directly from repository source code. It does **not** constitute legal advice and must receive formal review by a qualified Indian technology and data privacy lawyer prior to regulatory filings.

---

## 1. Method

This audit was conducted by comprehensively inspecting the production repository:
- **Database Migrations:** All 53 migration scripts in `supabase/migrations/*.sql` were analyzed for table schemas, foreign key cascade constraints, Row Level Security (RLS) policies, and trigger functions.
- **API Routes:** All endpoints in `app/api/**` were audited for data input, external requests, and authentication gating.
- **Authentication & Middleware:** `lib/context/AuthContext.tsx`, `components/auth/AuthModal.tsx`, `app/auth/**`, and `middleware.ts` were reviewed for session management, token storage, role-based access control, and Multi-Factor Authentication (MFA).
- **Client Storage & Cookies:** Inspected all references to `document.cookie`, `localStorage`, `sessionStorage`, and `@supabase/ssr` cookie adapters across components.
- **Dependencies & Network Calls:** `package.json`, `package-lock.json`, and environment variables in `.env.example` were inspected to verify third-party SDKs, analytics, trackers, and external cloud integrations.

No service or data flow was presumed; anything not present in code is explicitly marked as absent or a compliance gap.

---

## 2. Data Inventory

The application stores user personal data across the following PostgreSQL tables within the `public` schema of Supabase:

| Table | Personal Data Fields | Deletion Behavior on `auth.users` Deletion |
|---|---|---|
| `profiles` | `name`, `email`, `avatar_url`, `role`, `preferred_language`, `target_exams[]`, `preparation_level`, `streak_count`, `last_active_date`, `date_of_birth` (optional), `gender` (optional), `onboarding_completed` | `ON DELETE CASCADE` |
| `user_exam_preferences` | `user_id`, `exam_id`, `created_at` | `ON DELETE CASCADE` |
| `bookmarks` | `user_id`, `content_type`, `content_id`, `notes`, `created_at` | `ON DELETE CASCADE` |
| `test_attempts` | `user_id`, `test_id`, `start_time`, `end_time`, `score`, `status`, `total_questions`, `correct_count`, `accuracy` | `ON DELETE CASCADE` |
| `test_answers` | `attempt_id`, `question_id`, `selected_option`, `is_correct`, `time_taken_seconds` | `ON DELETE CASCADE` |
| `question_attempts` | `user_id`, `question_id`, `selected_option`, `is_correct`, `time_taken_seconds`, `attempt_type`, `subject_id`, `topic_id`, `exam_id` | `ON DELETE CASCADE` |
| `user_performance_summary` | `user_id`, `exam_id`, `subject_id`, `topic_id`, `accuracy_rate`, `total_attempted`, `weak_topic_ids[]` | `ON DELETE CASCADE` |
| `user_question_revision` | `user_id`, `question_id`, `repetition_level`, `ease_factor`, `next_review_date`, `last_reviewed_at` | `ON DELETE CASCADE` |
| `daily_study_plan_tasks` | `user_id`, `plan_date`, `task_type`, `target_id`, `is_completed`, `completed_at` | `ON DELETE CASCADE` |
| `support_requests` | `name`, `email`, `query_type`, `message`, `admin_notes`, `status`, `user_id` | `ON DELETE SET NULL` (Record preserved for operational quality; personal link uncoupled) |
| `question_reports` | `user_id`, `question_id`, `report_type`, `details`, `status`, `admin_notes` | `ON DELETE SET NULL` (Record preserved for editorial question fixing; personal link uncoupled) |
| `admin_users` | `user_id`, `email`, `role_id`, `status` | Staff-only; `ON DELETE CASCADE` |
| `admin_activity_logs` | `actor_id`, `action`, `entity_type`, `entity_id`, `metadata`, `timestamp` | Staff-only; immutable audit trail |

---

## 3. Processing Purposes

Under the DPDP Act, 2023 (Section 4), personal data may only be processed for specified, lawful purposes for which the Data Principal has given consent or for certain legitimate uses:

1. **Account Identification & Security:** Authenticating users, preventing session hijacking, and managing credentials.
2. **CBT Examination Simulation & Analytics:** Simulating real exam conditions (timers, question palettes, response logging), evaluating answers against answer keys, and calculating percentiles.
3. **Personalized Learning & Spaced Repetition:** Recommending questions based on candidate-selected target exams, identifying weak topics, and scheduling spaced-repetition prompts.
4. **Editorial Quality & Discrepancy Redressal:** Reviewing reported question errors and responding to aspirant inquiries.
5. **Platform Security & Integrity:** Enforcing role-based access control, logging administrative actions, and mitigating unauthorized scraping of proprietary question banks.

---

## 4. Authentication Data

- **Primary Identity Providers:**
  - Email + Password via Supabase Auth.
  - Optional Google OAuth (via Google Identity Services).
- **Data Harvested on Authentication:**
  - Email address, hashed credentials (managed entirely by Supabase Auth; raw passwords never hit application servers).
  - When Google OAuth is selected: Google Display Name, Primary Email Address, and Avatar URL from Google account metadata (`app/auth/callback/route.ts`).
- **Session Tokens:**
  - Managed via `@supabase/ssr`.
  - Tokens stored in secure HTTP cookies prefixed `sb-<project>-auth-token`.
  - Validated on protected routes in `middleware.ts`.
- **Administrative MFA Posture:**
  - Administrative routes (`/admin/**`) require Multi-Factor Authentication at Authenticator Assurance Level 2 (AAL2 / TOTP) enforced before any admin route is reachable (`middleware.ts`).

---

## 5. Educational Data

Candidate educational telemetry constitutes the core operational data of TaiyariBook:
- **Question Attempt Records:** Stored per question with granular timing (`time_taken_seconds`), chosen option, and correctness.
- **Diagnostic Summaries:** Aggregated accuracy calculations per topic used to power candidate performance charts.
- **Spaced Repetition Metrics:** Algorithmic revision schedules stored in `user_question_revision` to resurface difficult or previously failed questions.
- **Isolation:** Educational records are bound to `auth.uid()` through Supabase Row Level Security. Candidates cannot view scores, answers, or study plans belonging to other candidates.

---

## 6. Third-Party Processors & Services

The following external services are integrated into the application:

| Processor | Role | Personal Data Shared | Contractual Safeguard Required |
|---|---|---|---|
| **Supabase Inc.** | Database, Auth, Storage Provider | All personal data listed in §2 | Data Processing Addendum (DPA) |
| **Vercel Inc.** | Web Application Hosting & Edge CDN | Server request logs, IP addresses, aggregated cookieless web telemetry | Data Processing Addendum (DPA) |
| **Google LLC** | OAuth 2.0 Identity Provider | Name, email, profile photo (upon user election) | Google Cloud Identity Terms |
| **Google Gemini / OpenAI** | Server-side OCR for cutoff tables | **None.** Public cut-off tables only (`lib/cutoffs/cutoffAiExtractor.ts`). No user PII or student data is transmitted. | Standard API terms |

### Explicitly Excluded Services (Verified Absent)
Our audit verified that the following third-party trackers, ad-tech platforms, and software-as-a-service libraries are **not** present in the codebase:
- **No Advertising Pixels:** Zero instances of Meta Pixel, Twitter Pixel, LinkedIn Insight, TikTok Pixel.
- **No Web Analytics Trackers:** Zero instances of Google Analytics (GA4), Google Tag Manager (GTM), Hotjar, Microsoft Clarity, PostHog, or Mixpanel.
- **No Error/Telemetry SaaS:** Zero instances of Sentry, Datadog, or Bugsnag.
- **No Payment Gateways:** No integrations with Razorpay, Cashfree, PayU, Stripe, or Paytm. (The database column `fee_payment_last_date` refers purely to government examination deadlines).
- **No Transactional Email SaaS:** Auth emails are handled natively by Supabase Auth; no SendGrid, Resend, Postmark, Mailgun, or AWS SES integrations exist.
- **No Messaging APIs:** No WhatsApp Business API or automated SMS gateway integrations.

---

## 7. Cookies & Local Storage

### HTTP Cookies
| Cookie Name | Provider | Classification | Purpose |
|---|---|---|---|
| `sb-<project>-auth-token` (and chunks) | Supabase Auth / SSR | Strictly Necessary | Maintains candidate login session across page transitions. Expires per session settings. |

### Browser Local Storage (`localStorage`)
| Key Name | Purpose | Data Contained |
|---|---|---|
| `taiyari_target_exam_slug` | Fast page hydration | Active exam identifier (e.g. `"ssc-cgl"`) |
| `taiyari_target_exam_name` | Fast page hydration | Active exam name (e.g. `"SSC CGL"`) |
| `taiyari_test_attempt_{testId}` | Offline recovery | In-progress test answers before final submission |
| `taiyari_last_result_{attemptId}` | Display caching | Cached scorecard for instant client render |

### Evaluation
Because only strictly necessary session cookies and functional client-side cache keys are used, a cookie consent banner is not legally mandated under current standards. However, if any non-essential analytics or advertising cookie is introduced in the future, a consent banner must be deployed prior to firing those cookies.

---

## 8. Children's Data Assessment (DPDP Section 9)

Section 9 of the DPDP Act, 2023 establishes strict mandates for processing data relating to individuals under 18 years of age:

### 1. Demographics & Risk Profile
TaiyariBook provides resources for exams frequently attempted by high-school students (e.g., CUET UG, NEET UG, NDA, SSC CHSL). Consequently, a substantial segment of the user base is reasonably expected to be minors (15–17 years of age).

### 2. Current Implementation Assessment
- **Signup Age Gate:** **Absent.** `AuthModal.tsx` and `app/auth/signup/page.tsx` permit registration with only name, email, and password without affirming age.
- **Onboarding DOB:** Date of birth is optional (`components/onboarding/OnboardingModal.tsx`, lines 186–190). When provided, it validates `ageInYears >= 10 && ageInYears <= 90`.
- **Parental Consent:** **Absent.** No verifiable parental or guardian consent mechanism exists in the codebase.

### 3. Mitigating Factors
- **No Behavioral Tracking / Targeted Ads:** The platform does not engage in behavioral monitoring, commercial profiling, or advertising targeting directed at children, satisfying the substantive objective of Section 9(3).
- **Explicit Content Matching:** Recommendations are based solely on explicit user choices (e.g., candidate selects "NEET UG"), avoiding invasive behavioral inference.

---

## 9. Security Posture

Security measures currently implemented by TaiyariBook:

1. **Row Level Security (RLS):**
   - RLS is enabled on all tables containing personal data (`20260909_urgent_security_fix_rls_hardening.sql`).
   - Profile policy: `profiles_select_own_or_admin` enforces least-privilege:
     ```sql
     USING ((auth.uid() = id) OR public.is_admin(auth.uid()))
     ```
2. **Administrative Access Control:**
   - Admin routes (`/admin/**`) mandate Multi-Factor Authentication at AAL2 (TOTP) in `middleware.ts`.
   - Access is restricted to accounts with active administrative status in `admin_users` or verified super-admin credentials.
3. **Privilege Escalation Protection:**
   - Trigger `prevent_role_self_escalation` on table `profiles` intercepts and blocks attempts by non-admin users to elevate their own `role` column.
4. **Audit Logging:**
   - Table `admin_activity_logs` records administrator actions (actor ID, entity type, action, timestamp, metadata).
5. **Transport Security:**
   - HTTPS/TLS 1.3 enforced by Vercel.
   - Canonical domain redirection (`taiyaribook.in` → `www.taiyaribook.in`) implemented in `middleware.ts`.

---

## 10. Data Retention

- **Current Status:** The database does not currently run automated purge jobs. Candidate data remains persisted until manually deleted or modified.
- **Statutory Mandate:** DPDP Act Section 8(7) mandates erasure of personal data as soon as the purpose for which it was collected has been served, or upon withdrawal of consent.
- **Support & Audit Records:** Records in `support_requests` and `question_reports` are dissociated (`ON DELETE SET NULL`) upon user account deletion, preserving technical questions while uncoupling user personal identity.

---

## 11. Account Deletion

### Current Deletion Mechanics
Foreign key constraints on user-related tables enforce `ON DELETE CASCADE`:
- Deleting a record in `auth.users` automatically cascades to delete rows in `profiles`, `user_exam_preferences`, `bookmarks`, `test_attempts`, `test_answers`, `question_attempts`, `user_performance_summary`, `user_question_revision`, and `daily_study_plan_tasks`.
- In `support_requests` and `question_reports`, `user_id` is set to `NULL`, anonymizing the feedback.

### Compliance Gap
There is currently **no self-service user-facing deletion button** in the UI. Account deletion currently requires manual intervention via an email request to the privacy desk.

---

## 12. User Rights Fulfillment (DPDP Chapter III)

As statutory rights under Chapter III of the DPDP Act, 2023 commence under the official phased rollout, Data Principals will be entitled to statutory rights regarding personal data. TaiyariBook currently processes access, correction, and erasure requests under applicable law and existing operational procedures:

1. **Right to Access Information (Section 11):** Summary of personal data processed and third-party identities.
2. **Right to Correction & Erasure (Section 12):** Updating inaccurate records and deleting unnecessary data.
3. **Right of Grievance Redressal (Section 13):** Access to an effective grievance redressal mechanism.
4. **Right to Nominate (Section 14):** Nominating a representative in the event of death or incapacity.

**Operational Process Today:** Candidates may submit requests to `support@taiyaribook.in`. Identity verification is established by requiring requests to originate from the registered email address.

---

## 13. Grievance Process

Under the IT Act, 2000, the IT (Intermediary Guidelines) Rules, 2021, and Section 13 of the DPDP Act, 2023:
- A designated **Grievance Officer** must be appointed and prominently published.
- The Grievance Officer must acknowledge complaints and resolve them within the statutorily mandated timeframe.
- The **Data Protection Board of India (DPBI)** has been established under the DPDP Act, 2023; applicable statutory grievance and escalation mechanisms will apply as the relevant provisions commence.

**Finalized Contact Details:**
- **Platform / Operating Name:** TaiyariBook
- **Public Address:** Aligarh, Uttar Pradesh – 202002, India
- **Privacy & Grievance Contact:** Grievance & Privacy Contact — TaiyariBook
- **Privacy / Grievance Email:** support@taiyaribook.in
- **Effective Date:** 15 September 2026
- **Last Updated:** 15 September 2026

---

## 14. Cross-Border Processing

Section 16 of the DPDP Act allows personal data transfers outside India except to countries restricted by the Central Government (the &ldquo;negative list&rdquo; approach).
- **Current Architecture:** Supabase (AWS backend) and Vercel (Edge network).
- **Action Required:** Confirm the physical primary AWS region selected in the Supabase project console (e.g. AWS Mumbai `ap-south-1`) to confirm Indian data residency.

---

## 15. DPDP Readiness Assessment Matrix

> **Regulatory Classification Note:** The table below assesses platform posture against the Digital Personal Data Protection Act, 2023. In accordance with statutory rules, a clear distinction is maintained between:
> 1. **Provisions currently in force:** Legal obligations under the Information Technology Act, 2000 and applicable IT Rules;
> 2. **Provisions subject to phased commencement:** Statutory obligations under the DPDP Act, 2023 and DPDP Rules, 2025 that commence upon official notification;
> 3. **Security measures currently implemented by TaiyariBook:** Engineering controls (RLS, MFA, TLS) deployed by the team to safeguard data.

| DPDP Act Provision | Subject Matter | Current Platform Status | Compliance Readiness |
|---|---|---|---|
| **Section 5** | Notice Requirements | Implemented via `/privacy-policy` | High (Accurately describes data flows) |
| **Section 6** | Consent Standards | Implemented for core account creation | Medium (Need to formalize multilingual consent notices) |
| **Section 7** | Certain Legitimate Uses | Documented in policy | High |
| **Section 8(5)** | Security Safeguards | Security measures currently implemented by TaiyariBook (RLS, admin MFA/AAL2, TLS, trigger guards); statutory standards subject to phased commencement | High |
| **Section 8(6)** | Breach Notification | Subject to phased commencement; internal runbook needed | Medium |
| **Section 8(7)** | Erasure upon Purpose Fulfillment | Cascades exist; automated purges absent | Medium |
| **Section 9(1)** | Verifiable Parental Consent | Subject to phased commencement; not implemented | **Action Required** prior to notification |
| **Section 9(2)** | No Harmful Child Processing | Fully compliant by design | High |
| **Section 9(3)** | No Child Behavioral Ads/Tracking | Fully compliant by design (zero ad trackers) | High |
| **Section 11–14** | Data Principal Rights | Subject to phased commencement; current manual email workflow | Medium (Needs self-service portal) |
| **Section 13** | Grievance Redressal | DPBI established; statutory escalation applies as provisions commence | High (Pending business details) |
| **Section 16** | Cross-Border Transfer | Compliant (No blacklisted transfers) | Medium (Region verification needed) |

---

## 16. Compliance Gaps & Risk Evaluation

| # | Gap Description | Severity | Risk Analysis |
|---|---|---|---|
| **1** | No Self-Service Account Deletion UI | **High** | Under DPDP Sec 12, users must have accessible erasure mechanisms. Relying solely on manual emails creates operational friction. |
| **2** | No Signup Age Gate or DOB Verification | **High** | When Section 9 is notified, platform cannot distinguish minors from adults at account creation. |
| **3** | No Verifiable Parental Consent System | **High** | Required once DPDP Rules for children's consent are formally notified. |
| **4** | Unautomated Retention & Purge Schedules | **Medium** | Storing inactive candidate accounts indefinitely conflicts with storage limitation principles. |
| **5** | Missing Data Residency Confirmation | **Medium** | Physical hosting location of Supabase DB must be verified in project settings. |
| **6** | Domain Consistency in Support Email | **Resolved** | Standardized across platform web support (`/support`), mobile navigation/drawer, profile views, and Privacy Policy to canonical `support@taiyaribook.in`. |
| **7** | Business Identity Placeholders | **Resolved** | Finalized operating name ("TaiyariBook"), public operational address (Aligarh, UP – 202002), grievance contact channel (`support@taiyaribook.in`), and non-exclusive jurisdiction terms inserted into `/privacy-policy`. |

---

## 17. Recommended Future Engineering Tasks

> All tasks in this section are explicitly designated as:  
> **Recommended — Not Currently Implemented**

### Task 1: Self-Service Account & Data Deletion Flow
*Status: Recommended — Not Currently Implemented*
- Create an authenticated API route `/api/user/delete-account`.
- Require re-authentication (password verification or OAuth token refresh).
- Call Supabase admin `deleteUser(userId)` using secure server-side credentials with audit logging.
- Render a confirmation modal in candidate settings (`components/profile/ProfileSettingsModal.tsx`).

### Task 2: Signup Age Gate & Minor Identification
*Status: Recommended — Not Currently Implemented*
- Add an age-confirmation checkbox or Date of Birth selector to `components/auth/AuthModal.tsx`.
- Classify accounts into adult or minor cohorts upon creation to enable targeted parental consent workflows.

### Task 3: Verifiable Parental Consent Architecture (DPDP Section 9)
*Status: Recommended — Not Currently Implemented*
- Design a guardian consent mechanism (e.g. OTP verification to a parent/guardian email or phone number) in compliance with notified DPDP Rules, 2025.
- Record and timestamp verifiable guardian consent tokens.

### Task 4: Automated Data Purge & Retention Jobs
*Status: Recommended — Not Currently Implemented*
- Implement scheduled database cron jobs (`pg_cron` or Supabase Edge Functions) to:
  - Purge technical request logs older than 90 days.
  - Anonymize accounts that have remained inactive for greater than 3 years following email notification.

### Task 5: Cookie Preference & Consent Banner Component
*Status: Recommended — Not Currently Implemented*
- If marketing tags, non-essential cookies, or analytics scripts are introduced in the future, implement a consent banner that blocks non-essential cookies until affirmative opt-in is recorded.

### Task 6: Data Subject Request (DSR) Management Dashboard
*Status: Recommended — Not Currently Implemented*
- Create an administrative queue inside `/admin/privacy-requests` to track, process, and log statutory Data Principal access, correction, and erasure requests within mandated turnaround timelines.

### Task 7: Bot Abuse Protection on Public Forms
*Status: Recommended — Not Currently Implemented*
- Implement rate-limiting and privacy-respecting bot protection (e.g. Cloudflare Turnstile) on `app/auth/signup` and `/support` forms to prevent automated spam and synthetic account creation.

---

*Audit compiled by: Antigravity Automated Verification Agent*  
*Repository: Kaish2002/Taiyari (`taiyaribook.in`)*
