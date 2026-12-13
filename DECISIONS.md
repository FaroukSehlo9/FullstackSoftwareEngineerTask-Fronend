# Architectural & Engineering Decisions

This document records the key architectural, UX, and integration decisions made in `FullstackSoftwareEngineerTask-Fronend`, aligned with the backend API at `https://fullstacksoftwareengineertask-backend.runasp.net`.

---

## 1. Standalone Components & Feature-Sliced Architecture

**Decision:** Build the application using Angular `^21.2.0` standalone components, Angular signals, and a layered structure (`core/`, `layout/`, `shared/`, `features/`) with lazy-loaded feature pages.

**Details & Rationale:**
- **`core/`:** Holds cross-cutting singletons and HTTP infrastructure:
  - `core/api/`: `GeneralResponse<T>` unwrapping (`unwrapGeneralResponse`), `extractApiError()`, handled-error tracking (`WeakSet` via `markHttpErrorHandled` / `isHttpErrorHandled`), and `SUPPRESS_GLOBAL_ERROR_NOTIFICATION`.
  - `core/auth/`: `AuthService`, `WriteAccessService`, `authInterceptor`, `writeGuardInterceptor`, and `AuthRequiredDialogComponent`.
  - `core/i18n/`: `TranslationService` and typed EN/AR dictionaries (`translations.ts`).
  - `core/interceptors/` & `core/services/`: `errorInterceptor`, `loadingInterceptor`, `LoadingService`, and `NotificationService`.
- **`layout/`:** `AppShellComponent` provides a single sticky header, indeterminate request progress bar, `<router-outlet />`, and localized footer.
- **`shared/`:** Reusable UI primitives (`GenericButtonComponent`, `EmptyStateComponent`, `StatusBadgeComponent`) decoupled from feature services.
- **`features/`:** Domain-isolated slices (`tracks/`, `artists/`, `dsps/`, `auth/`, `not-found/`) with their own DTOs/models, services, components, and lazy-loaded route pages (`/tracks`, `/tracks/:id`, `/artists`, `/dsps`).

This avoids NgModule boilerplate, keeps initial bundle routing lazy-loaded per feature, and scales cleanly as features are added on separate branches.

---

## 2. Public Read + Write-Guard UX Pattern

**Decision:** Allow unauthenticated users to browse all catalog views (`/tracks`, `/tracks/:id`, `/artists`, `/dsps`), while protecting every write operation (`POST`, `PATCH`) with both a proactive UI write-guard and a transport-level HTTP interceptor.

**Implementation:**
- **Proactive UI Guard (`WriteAccessService.ensureAuthenticated()` / `guardWrite$()`):** Clicking **Add Track**, **Status**, **Distribute**, or **Add Artist** checks `AuthService.isAuthenticated()`. If unauthenticated, `AuthRequiredDialogComponent` opens immediately with **Go to Login** (navigating to `/login?returnUrl=...`) and **Cancel** (aborting without issuing a request).
- **Transport Guard (`writeGuardInterceptor`):** Placed before `authInterceptor` and `loadingInterceptor` in `app.config.ts`. Any `POST` or `PATCH` targeting `environment.apiBaseUrl` (other than `POST /api/Auth/Login`) without a valid token is cancelled (`EMPTY`) and triggers the sign-in prompt. (Note: `PROTECTED_WRITE_METHODS` currently checks `POST` and `PATCH` matching the backend API surface and can be extended to `PUT`/`DELETE` if added later.)
- **Bearer Attachment (`authInterceptor`):** Automatically attaches `Authorization: Bearer <token>` on API calls when authenticated, skipping `/api/Auth/Login`.

This gives reviewers immediate access to read-only track and DSP views without a login wall, while ensuring write mutations never fail with unexpected `401` responses.

---

## 3. Strict API & Internal Identifier Privacy in UI

**Decision:** Keep database GUIDs (`id`, `artistId`, `dspId`, `distributionId`) and internal backend route paths (`GET /api/...`, `/api/Enums/...`) inside TypeScript models, router links, and services—never in visible UI text.

**Implementation:**
- Tables, cards, dropdowns, and dialogs display human-readable fields (`title`, `artistName`, `dspName`, `isrc`, `email`, `country`, `submittedAt`) and map selection values internally (`optionLabel="name"` with `optionValue="id"`).
- Copy-ID buttons and raw GUID columns were intentionally excluded from DSPs, Artists, and Tracks views.
- Subtitles and empty/error states describe domain concepts instead of exposing API endpoint strings, verified by unit tests asserting neither GUIDs nor `/api/` strings appear in rendered page DOM.

---

## 4. Backend Contract & Status Lifecycle Alignment

**Decision:** Match UI capabilities strictly to the actual backend OpenAPI/live contract rather than inventing unsupported client-side mutations.

**Alignment Details:**
- **Response Envelope (`GeneralResponse<T>`):** Every service unwraps `{ success, message, status, resource, resourceCount, pagination? }` via `unwrapGeneralResponse()`.
- **Track Lifecycle (`PATCH /api/Tracks/{id}/status`):** Status updates transition tracks across `TrackStatus` (`Draft` -> `Submitted` -> `Distributed`), populated dynamically from `EnumService.getTrackStatuses()` (`GET /api/Enums/TrackStatus`).
- **DSP Distribution (`POST /api/Tracks/{id}/distribute`):** Submits `{ dspIds: string[] }` (`minItems: 1`) to create `Pending` distribution records; per-DSP status updates (`Pending` -> `Live` / `Rejected`) are displayed read-only on `/tracks/:id` (`GET /api/Tracks/{id}/details`) because no per-distribution status `PATCH`/`PUT` endpoint exists on the backend.
- **Read-Only Reference Catalogs & Artists:** DSPs (`/api/Dsps`) and Enums (`/api/Enums`) are strictly read-only, Artists supports `GET /api/Artists` and `POST /api/Artists` (no `PUT`/`DELETE`), and unset backend `0001-01-01` release dates are handled via `hasValidReleaseDate()` and displayed as `"Not set"`.

---

## 5. Bilingual EN / AR (LTR / RTL) Localization Strategy

**Decision:** Implement a zero-dependency, signal-based `TranslationService` paired with a compile-time-checked dictionary (`translations.ts`) supporting English (`en`, LTR) and Arabic (`ar`, RTL).

**Implementation:**
- `TranslationService` restores the saved language from `localStorage` (`takwene_lang`), keeps `<html lang="..." dir="...">` synchronized via an Angular `effect()`, and updates `<p-toast>` positioning (`top-right` in LTR, `top-left` in RTL).
- `TRANSLATIONS` uses `as const satisfies Record<AppLanguage, Record<string, string>>` and `TranslationKey = keyof typeof TRANSLATIONS.en` so missing or mistyped keys fail TypeScript compilation immediately (221 keys in `en` and 221 keys in `ar`).
- Search inputs across Tracks, Artists, and DSPs use CSS logical properties (`start-3` / `inset-inline-start: 0.875rem` on `pi-search` and `!ps-10` / `padding-inline-start: 2.5rem` on `<input pInputText>`) so PrimeNG's unlayered `.p-inputtext` padding never overlaps placeholder text in either LTR or RTL.

---

## 6. Styling & UI System Choices

**Decision:** Combine **Tailwind CSS v4** (`@tailwindcss/postcss` + `tailwindcss-primeui`) with **PrimeNG 21** (**Aura** preset) and **PrimeIcons**, backed by light/dark CSS custom properties in `src/styles.scss`.

**Rationale:**
- PrimeNG provides accessible, data-dense primitives (`Table`, `Dialog`, `Select`, `Checkbox`, `Tag`, `Toast`, `Skeleton`, `Button`, `Password`, `InputText`) wrapped cleanly in project primitives (`GenericButtonComponent`, `StatusBadgeComponent`, `EmptyStateComponent`).
- Tailwind CSS v4 handles layout, responsive grids, spacing, and logical RTL utilities (`ms-*`, `start-*`, `!ps-*`, `text-end`).
- Light/dark CSS variables (`--app-bg`, `--app-surface`, `--app-border`, `--app-text`, `--app-text-muted`, `--app-accent`) adapt automatically via `prefers-color-scheme`.

---

## 7. Deployment & Cross-Origin Setup

**Decision:** Package the frontend as a static Angular browser bundle with IIS URL Rewrite fallback for MonsterASP.NET hosting, paired with explicit backend CORS allowlisting.

**Details:**
- **Build Output:** `ng build` (`@angular/build:application`) produces `dist/FullstackSoftwareEngineerTask-Fronend/browser` with `environment.prod.ts` substituted via `angular.json` `fileReplacements` (`apiBaseUrl: 'https://fullstacksoftwareengineertask-backend.runasp.net'`).
- **SPA Routing (`public/web.config`):** Included in `public/` and copied to the build output so direct refreshes on deep routes (`/tracks`, `/tracks/:id`, `/artists`, `/dsps`, `/login`) rewrite non-file/non-directory requests to `/index.html` instead of returning IIS 404s.
- **CORS:** Because the frontend calls `https://fullstacksoftwareengineertask-backend.runasp.net` directly from the browser (`http://localhost:4200` locally and `https://fullstacksoftwareengineertask-fronend.runasp.net` in production) using `Authorization: Bearer <token>` headers, the backend explicitly allowlists those frontend origins along with `GET`, `POST`, `PATCH`, `OPTIONS` methods and `Authorization` / `Content-Type` headers.
