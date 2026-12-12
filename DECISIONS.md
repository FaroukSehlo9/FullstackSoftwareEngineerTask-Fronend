# Architectural & Technical Decisions

This document records the key architectural decisions for the **TASK 2** Angular frontend (`FullstackSoftwareEngineerTask-Fronend`) connected to `https://fullstacksoftwareengineertask-backend.runasp.net`.

---

## 1. Starting Clean from Scratch

**Decision:** Start from a fresh Angular standalone workspace (`@angular/core` `^21.2.0`) rather than copying or stripping down a heavy pre-existing application.

**Rationale:**
- **Minimal dependency footprint:** Only core Angular packages (`common`, `compiler`, `core`, `forms`, `platform-browser`, `router`, `rxjs`, `tslib`) and the built-in Vitest test setup are included—no unused UI libraries, state frameworks, or legacy polyfills.
- **Zero leftover domain code:** Avoids carrying over unrelated components, styles, routes, or configuration debt from another domain.
- **Clear Git history:** Allows the repository to grow through small, purpose-driven commits where each change directly serves TASK 2.

---

## 2. Architecture & Layout

**Decision:** Organize the application into five distinct layers (`environments`, `core`, `layout`, `shared`, `features`) using Angular standalone components and feature-scoped modules/files.

**Structure & Responsibilities:**
- **`environments/`:** Centralizes environment-specific configuration, notably the backend base URL (`https://fullstacksoftwareengineertask-backend.runasp.net`), avoiding hardcoded URLs inside services.
- **`core/`:** Contains application-wide singletons and cross-cutting concerns—HTTP interceptors (error handling, response unwrapping support), notification state/service, and shared API envelope types (`{ success, message, status, resource, resourceCount }`).
- **`layout/`:** Provides the structural shell (clean header, main content outlet, footer) so page layout remains consistent without duplicating chrome across views.
- **`shared/`:** Holds small, reusable, presentation-focused components (such as status badges, buttons, and empty-state blocks) with no coupling to specific business workflows.
- **`features/`:** Encapsulates domain views and services:
  - `features/tracks/`: Track List (with status filter) and Track Detail (track info + DSP distribution statuses).
  - `features/not-found/`: Fallback view for invalid routes.

**Rationale:** Keeping `core`, `layout`, `shared`, and `features` cleanly separated prevents circular dependencies, keeps components small and testable, and aligns with standard Angular standalone best practices without over-engineering.

---

## 3. Error Handling, Notifications & NotFound

**Decision:** Combine centralized HTTP error interception and user notifications with explicit local/inline empty and missing-resource states plus a wildcard `NotFoundComponent`.

**How the layers work together:**
- **Global HTTP Error Handling (`errorInterceptor` + Notification Service):** Intercepts failed HTTP requests (network errors, `4xx`/`5xx` responses, or envelope errors where `success` is `false`), extracts meaningful messages from the backend response when available, and surfaces non-intrusive user notifications without duplicating `try/catch` boilerplate in every component.
- **Inline & Empty States:** Feature views (`Track List` and `Track Detail`) render clear inline feedback when a filtered list has zero matching tracks, when DSP distributions are absent, or when a specific track ID returns `404` / cannot be loaded.
- **Wildcard Route (`NotFoundComponent`):** Any unrecognized URL path falls back to `NotFoundComponent` with a clear message and navigation back to `/tracks`.

**Rationale:** Global interception ensures failures never fail silently, while local empty/not-found states keep the user oriented within the UI rather than leaving blank screens or raw console errors.

---

## 4. Public Read vs. Protected Write Alignment

**Decision:** Keep the two TASK 2 read views (**Track List** and **Track Detail**) publicly accessible via the backend's public `GET` endpoints (`GET /api/Tracks`, `GET /api/Tracks/{id}/details`, `GET /api/Dsps`, `GET /api/Enums/...`) without requiring authentication upfront, while structuring `core/` so token-based authentication can be added cleanly later.

**Rationale:**
- **Matches current read scope:** Reviewers and users can open `/tracks` and `/tracks/:id` immediately without hitting a login wall just to inspect tracks and DSP distribution statuses.
- **Extensible for future write flows:** Placing HTTP cross-cutting concerns in `core/` (e.g., an auth interceptor and token storage/service alongside `errorInterceptor`) means protected write or distribution actions can be introduced later without refactoring feature views or API consumers.
