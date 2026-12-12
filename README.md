# Fullstack Software Engineer Task — Frontend (TASK 2)

A focused, two-view Angular single-page application (SPA) for browsing music tracks, filtering them by status, and inspecting track metadata alongside Digital Service Provider (DSP) distribution statuses.

Generated with Angular CLI `21.2.6` (`@angular/core` `^21.2.0`, standalone components, SCSS, and Vitest).

---

## Overview & Task Scope

This frontend delivers the TASK 2 requirements with a clean, functional UI free of unnecessary bloat:

1. **Track List (`/tracks`)**
   - Displays tracks retrieved from the backend API.
   - Supports filtering tracks by status (using backend enum definitions and status query/filtering).
   - Provides clear loading, empty, and error states, plus direct navigation to each track's detail view.
2. **Track Detail (`/tracks/:id`)**
   - Displays full track information and metadata.
   - Shows DSP distribution statuses per provider so reviewers can inspect where each track is distributed and its current status.
3. **Not Found (`**`)**
   - Fallback view (`NotFound`) for unknown routes, plus clean handling when a requested track ID does not exist.

---

## Backend Integration

The SPA connects to the hosted backend API:

- **Base URL:** `https://fullstacksoftwareengineertask-backend.runasp.net`

### Key Endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /api/Tracks` | Fetch the track list (with status filtering support) |
| `GET /api/Tracks/{id}/details` | Fetch full track details and DSP distribution statuses |
| `GET /api/Dsps` | Fetch available DSP definitions/providers |
| `GET /api/Enums/...` | Fetch enum values (such as track/distribution statuses) |

### Response Envelope

API responses follow a standard envelope and are unwrapped in the frontend data layer before reaching feature components:

```json
{
  "success": true,
  "message": "...",
  "status": 200,
  "resource": {},
  "resourceCount": 0
}
```

- `resource` holds the payload (object or array) for successful requests.
- `resourceCount` provides item count metadata where applicable.
- `success`, `message`, and `status` are handled consistently across API services and the global HTTP error interceptor.

---

## Planned Structure & Routing

The codebase is organized into clear, single-responsibility layers under `src/app/` (alongside `src/environments/`):

```text
src/
├── environments/          # Environment configs (API base URL)
└── app/
    ├── core/              # Cross-cutting services, models, interceptors (error, notifications)
    ├── layout/            # Application shell (header, footer, main container)
    ├── shared/            # Reusable UI primitives (status badge, button, empty state)
    └── features/
        ├── tracks/        # Track List view, Track Detail view, track services & models
        └── not-found/     # Wildcard 404 NotFound view
```

### Planned Routes

| Path | View | Description |
| --- | --- | --- |
| `/` | Redirect | Redirects to `/tracks` |
| `/tracks` | Track List | Browse tracks and filter by status |
| `/tracks/:id` | Track Detail | Inspect track metadata and DSP distribution statuses |
| `**` | `NotFound` | Fallback page for unmatched routes |

---

## Local Setup & Commands

### Prerequisites

- Node.js (LTS recommended) and `npm`

### Install Dependencies

```bash
npm install
```

### Run Locally

```bash
ng serve
```

Then open `http://localhost:4200/` in your browser. The dev server reloads automatically on source changes.

### Run Unit Tests

```bash
npm test
```

Runs the unit test suite (`ng test` powered by Vitest).

### Production Build

```bash
ng build
```

Compiles the application and outputs build artifacts to `dist/`.

---

## Commit History Approach

Development is intentionally organized into **small, clean, logical commits** (for example: documentation & architecture setup, environment & core infrastructure, layout & shared UI primitives, track list feature, track detail feature, and polish/tests) rather than one monolithic commit so every step is easy to review and trace.
