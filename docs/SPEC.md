# EasyResume — Technical Specification & Improvement Plan

> **Author:** Claude Opus 4.6 (AI pair programmer)
> **Date:** 2026-02-22
> **Status:** Living document — update as work progresses

---

## Table of Contents

1. [Current State Assessment](#1-current-state-assessment)
2. [Architecture Decision Records (ADRs)](#2-architecture-decision-records)
3. [Phase 1 — Testing Foundation](#3-phase-1--testing-foundation)
4. [Phase 2 — Architecture & Code Quality](#4-phase-2--architecture--code-quality)
5. [Phase 3 — New Features](#5-phase-3--new-features)
6. [Bug Registry](#6-bug-registry)
7. [Security Hardening Roadmap](#7-security-hardening-roadmap)

---

## 1. Current State Assessment

### 1.1 What Works Well
- Core user flow is complete and live: upload/manual → AI generate → preview → pay → download
- Bilingual support (EN/PT) with a clean context-based i18n system
- Stripe integration with proper webhook signature verification
- Sentry monitoring across client, server, and edge
- Gemini integration with retry/fallback logic
- Reasonable test coverage for core services (geminiService, resumeService)
- Lambda PDF generator with Puppeteer/Chromium

### 1.2 Technical Debt Summary

| Category | Issue | Severity | Phase |
|----------|-------|----------|-------|
| **Code quality** | God components: App.tsx (948 lines), ProfileEditor.tsx (859 lines) | High | 2 |
| **Dead code** | `postProcessGeneratedHtml` in geminiService.ts (~300 lines of dead code after early return) | Medium | 2 |
| **Type safety** | `strict: false` in tsconfig.json | Medium | 1 |
| **Build** | Tailwind CSS loaded via CDN `<script>` instead of build-time compilation | High | 2 |
| **Build** | Unused Vite config (vite.config.ts) — project is Next.js only | Low | 2 |
| **UX** | `alert()` for errors instead of existing NotificationContext | Medium | 2 |
| **Code smell** | `require()` inside JSX render function (readiness tooltip) | Medium | 2 |
| **Performance** | `JSON.stringify` equality checks for change detection | Low | 2 |
| **Dependencies** | html2canvas + jsPDF loaded in layout.tsx but unused (Lambda handles PDF) | Low | 2 |
| **Testing** | Coverage collection only from `services/` — misses `lib/`, `app/api/`, `components/` | High | 1 |
| **Testing** | No specs for checkout, download, preview, upload, prices API routes | High | 1 |
| **Testing** | No specs for ResumePreview, FeedbackModal, LanguageContext, NotificationContext | Medium | 1 |

### 1.3 Bug Registry

| ID | Location | Description | Severity |
|----|----------|-------------|----------|
| BUG-001 | `lib/readiness.ts:50` | Courses check condition is inverted: `profile.courses.length` is truthy when courses exist, should be `=== 0` | Medium |
| BUG-002 | `services/geminiService.ts` | `postProcessGeneratedHtml` is exported and called but is a no-op (returns `html` on first line) — ~300 lines of dead code below | Low (functional) |

---

## 2. Architecture Decision Records

### ADR-001: Enable TypeScript Strict Mode

**Context:** `tsconfig.json` has `strict: false`. This hides potential null reference errors, implicit `any` types, and other type-safety issues that cause runtime bugs.

**Decision:** Enable `strict: true` and fix all resulting compilation errors.

**Consequences:**
- Immediate surfacing of type-safety issues
- Better IDE autocompletion and error detection
- Short-term effort to fix existing violations
- Long-term reduction in runtime bugs

### ADR-002: Spec-Driven Development Workflow

**Context:** The project was vibe-coded and needs a disciplined testing approach going forward.

**Decision:** Adopt Red-Green-Refactor TDD:
1. **Spec first:** Write a failing test that describes the desired behavior
2. **Implement:** Write the minimum code to make the test pass
3. **Refactor:** Clean up while keeping tests green

**Test organization:**
```
__tests__/
  unit/           # Pure function & component unit tests
  integration/    # API route tests with mocked dependencies
  e2e/            # End-to-end tests (may call real APIs)
```

**Naming convention:** `{module-name}.test.ts` or `{module-name}.{aspect}.test.ts`

**Coverage targets:**
- `services/**/*.ts` — 90%+
- `lib/**/*.ts` — 90%+
- `app/api/**/*.ts` — 80%+
- `components/**/*.tsx` — 70%+

### ADR-003: Expand Coverage Collection

**Context:** `jest.config.cjs` only collects coverage from `services/**/*.ts`, missing all lib modules, API routes, and components.

**Decision:** Expand `collectCoverageFrom` to include:
```js
collectCoverageFrom: [
  'services/**/*.ts',
  'lib/**/*.ts',
  'app/api/**/*.ts',
  'components/**/*.tsx',
  'contexts/**/*.tsx',
  '!**/node_modules/**',
  '!**/*.d.ts',
],
```

### ADR-004: Supabase Auth Integration (Future)

**Context:** Currently no authentication — only a localStorage UUID. Planning to add Supabase Auth for user accounts and multi-resume management.

**Decision:** Implement Supabase Auth with:
- Email/password + social login (Google, GitHub)
- Migrate from localStorage userId to Supabase Auth user ID
- Enable Row-Level Security (RLS) on all tables
- Maintain backward compatibility for anonymous users during migration

**Status:** Planned for Phase 3.

### ADR-005: PIX Payment Support (Future)

**Context:** Brazilian users need PIX as a payment option. Stripe supports PIX natively but requires an invite for Brazilian businesses. Registration submitted.

**Decision:** When Stripe PIX access is granted, enable it in the checkout session's `payment_method_types`. If access is denied, evaluate alternatives (Mercado Pago, Asaas). Design the checkout route to be payment-method-agnostic.

**Status:** Blocked on Stripe invite. Architecture planned.

---

## 3. Phase 1 — Testing Foundation

### 3.1 Expand Jest Coverage Configuration

**File:** `jest.config.cjs`
**Change:** Broaden `collectCoverageFrom` to capture all source files.

### 3.2 New Specs to Write (Red Phase)

Each spec below follows the pattern: write the test first (RED), then verify it fails, then implement/fix to make it pass (GREEN).

#### 3.2.1 API Route Specs

| Spec File | Route | Key Test Cases |
|-----------|-------|----------------|
| `checkout.route.test.ts` | `POST /api/checkout` | Missing userId/resumeId → 400; USD pricing for 'en'; BRL pricing for 'pt'; Stripe session created with correct metadata; Stripe error → 500 |
| `download.route.test.ts` | `GET /api/download` | Missing resumeId → 400; No payment → 403; Payment exists but no resume → 404; File not in storage → 404; Successful download with correct Content-Type and headers |
| `preview.route.test.ts` | `GET /api/preview` | Missing resumeId → 400; No payment → 403; No resume record → 404; HTML not in storage → 404; Successful HTML retrieval |
| `upload.route.test.ts` | `POST /api/upload` | Missing fields → 400; Successful upload creates resume record; HTML upload alongside PDF; Storage error → 500; DB error → 500 |
| `prices.route.test.ts` | `GET /api/prices` | Missing env vars → 500; Returns formatted USD and BRL prices; Stripe error → 500 |

#### 3.2.2 Library Specs

| Spec File | Module | Key Test Cases |
|-----------|--------|----------------|
| `readiness.test.ts` | `lib/readiness.ts` | (Extend existing) Add test for courses bug BUG-001; Test `none` when all fields filled |
| `download.test.ts` | `lib/download.ts` | Successful blob download; Streaming progress callback; Base64 JSON fallback; Network error handling; DownloadError class |
| `stripe.test.ts` | `lib/stripe.ts` | Stripe client instantiated with correct API key and version |
| `supabase.test.ts` | `lib/supabase.ts` | Client created with correct URL and service role key |

#### 3.2.3 Component Specs

| Spec File | Component | Key Test Cases |
|-----------|-----------|----------------|
| `feedbackModal.test.tsx` | `FeedbackModal` | Renders star ratings; Submit sends correct payload; Close button works; Keyboard navigation |
| `languageContext.test.tsx` | `LanguageContext` | Default language detection; Language switching; `t()` returns correct translations; Missing key fallback |
| `notificationContext.test.tsx` | `NotificationContext` | Show/dismiss notifications; Auto-dismiss after timeout; Multiple concurrent notifications |

#### 3.2.4 New Feature Specs (Write First, Implement Later)

| Spec File | Feature | Key Test Cases |
|-----------|---------|----------------|
| `atsScore.test.ts` | ATS Scoring | Score 0-100 for a profile; Penalizes missing sections; Rewards keywords matching job description; Returns actionable suggestions |
| `multiResume.test.ts` | Multi-Resume Management | List resumes for a user; Create new resume; Delete resume; Rename resume; Requires authentication |

### 3.3 Test Helpers & Fixtures

Create shared test utilities:

```
__tests__/
  helpers/
    mockNextRequest.ts    # Factory for mocked NextRequest objects
    mockSupabase.ts       # Reusable Supabase mock setup
    mockStripe.ts         # Reusable Stripe mock setup
    fixtures.ts           # Sample ProfileData, payment records, etc.
```

---

## 4. Phase 2 — Architecture & Code Quality

### 4.1 TypeScript Strict Mode

Enable `strict: true` and fix all errors. Expected categories:
- Implicit `any` parameters → add explicit types
- Possible `null`/`undefined` → add null checks or optional chaining
- Missing return types → add explicit return types on exported functions

### 4.2 Component Decomposition

**App.tsx (948 lines) → split into:**
- `App.tsx` — Layout shell, routing between views
- `components/LandingHero.tsx` — Marketing section
- `components/UploadStep.tsx` — File upload + "Start from scratch"
- `components/GenerateButton.tsx` — Generate with readiness gate
- `components/PreviewModal.tsx` — Preview + refinement sidebar
- `components/SuccessView.tsx` — Post-payment success + download
- `hooks/useResumeGeneration.ts` — Generation state + API calls
- `hooks/usePaymentFlow.ts` — Checkout + success detection
- `hooks/useMobileLayout.ts` — Mobile breakpoint detection

**ProfileEditor.tsx (859 lines) → split into:**
- `ProfileEditor.tsx` — Orchestrator (step management, data flow)
- `profile-editor/BasicInfoStep.tsx`
- `profile-editor/ExperienceStep.tsx`
- `profile-editor/EducationStep.tsx`
- `profile-editor/SkillsStep.tsx`
- `profile-editor/FinalStep.tsx`
- `hooks/useProfileSuggestions.ts` — AI suggestion fetching logic

### 4.3 Dead Code Removal

- Remove `postProcessGeneratedHtml` body (keep function as passthrough or remove entirely)
- Remove duplicated template expansion logic in `generateResumeHtml`
- Remove html2canvas and jsPDF CDN scripts from `layout.tsx`
- Evaluate and potentially remove `vite.config.ts` if Vite is no longer used

### 4.4 Replace `alert()` with NotificationContext

Search and replace all `alert()` calls in:
- `App.tsx`
- `components/ResumePreview.tsx`

### 4.5 Build Improvements

- Migrate Tailwind CSS from CDN to build-time (install `tailwindcss`, `postcss`, `autoprefixer`)
- This is a significant change that affects the Lambda PDF generator too — plan carefully

---

## 5. Phase 3 — New Features

### 5.1 Supabase Auth

**Scope:**
- Add `@supabase/auth-helpers-nextjs`
- Create login/signup pages
- Migrate from localStorage userId to Auth user ID
- Enable RLS on `payments`, `resumes`, `reviews` tables
- Update all API routes to verify auth tokens

### 5.2 Multiple Resume Management

**Scope:**
- Dashboard page listing user's resumes
- Resume CRUD operations
- Resume naming/labeling
- Clone/duplicate a resume

### 5.3 ATS Scoring

**Scope:**
- Analyze generated resume against ATS best practices
- Score 0-100 with category breakdown
- Actionable improvement suggestions
- Optional: match against a specific job description

### 5.4 PIX Payment Support

**Scope:**
- Add 'pix' to `payment_method_types` in checkout session (when Stripe grants access)
- Handle PIX-specific webhook events (payment confirmation may be async)
- UI: show PIX QR code option for Brazilian users

---

## 6. Bug Registry

| ID | Status | Description | Fix |
|----|--------|-------------|-----|
| BUG-001 | **Open** | `lib/readiness.ts:50` — `profile.courses.length` is truthy when courses exist, returns `'none'` prematurely | Change to `profile.courses.length === 0` |
| BUG-002 | **Open** | `postProcessGeneratedHtml` is a no-op due to early `return html;` | Remove dead code or restore functionality |

---

## 7. Security Hardening Roadmap

> Priority is lower since traffic is pre-launch, but should be addressed before scaling.

| Item | Priority | Description |
|------|----------|-------------|
| Rate limiting on AI endpoints | High | `/api/generate-resume`, `/api/generate-field`, `/api/parse-resume` make expensive Gemini calls |
| Input validation & size limits | High | Enforce max payload sizes on all POST endpoints |
| Prompt injection defense | Medium | Sanitize `userInstructions` before interpolating into Gemini prompt |
| XSS protection | Medium | Sanitize AI-generated HTML before `dangerouslySetInnerHTML` (DOMPurify) |
| CSRF protection | Medium | Add CSRF tokens or use SameSite cookies |
| Supabase RLS | High | Enable Row-Level Security once auth is implemented |
| Lambda input sanitization | Low | Validate/sanitize HTML sent to Puppeteer |

---

## Execution Order

```
Phase 1.0: Enable strict TypeScript + fix errors
Phase 1.1: Fix known bugs (BUG-001, BUG-002)
Phase 1.2: Expand Jest coverage config
Phase 1.3: Create test helpers/fixtures
Phase 1.4: Write RED specs for all untested API routes
Phase 1.5: Make specs GREEN (fix any discovered issues)
Phase 1.6: Write RED specs for lib modules
Phase 1.7: Make specs GREEN
Phase 1.8: Write RED specs for components
Phase 1.9: Make specs GREEN
Phase 1.10: Write RED specs for new features (ATS, multi-resume)
      ↓
Phase 2: Architecture cleanup (component decomposition, dead code, build)
      ↓
Phase 3: Implement new features (auth, multi-resume, ATS, PIX)
```
