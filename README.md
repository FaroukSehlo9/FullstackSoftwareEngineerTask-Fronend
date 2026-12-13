# FullstackSoftwareEngineerTask-Fronend

Music Track & DSP Distribution Management frontend built with Angular standalone components, TypeScript, Tailwind CSS v4, PrimeNG (Aura theme), and PrimeIcons.

- **Backend API:** `https://fullstacksoftwareengineertask-backend.runasp.net`
- **Local Frontend Dev URL:** `http://localhost:4200`
- **Production Static Output:** `dist/FullstackSoftwareEngineerTask-Fronend/browser` (with IIS/RunASP SPA fallback via `public/web.config`; update with your hosted MonsterASP.NET frontend URL upon deployment)

---

## Tech Stack

- **Framework:** Angular `^21.2.0` (Standalone Components, Signals, Reactive Forms, `@angular/router`, `HttpClient` functional interceptors)
- **Language:** TypeScript `~5.9.2` (`strict: true`, `strictTemplates: true`)
- **UI & Styling:** Tailwind CSS `^4.3.5` (`@tailwindcss/postcss`, `tailwindcss-primeui`), PrimeNG `^21.1.10` (`@primeuix/themes` Aura preset), PrimeIcons `^8.1.0`
- **Testing:** Vitest `^4.0.8` + `jsdom` via `@angular/build:unit-test`

---

## Key Features

### 1. Track Catalog & Details (`/tracks`, `/tracks/:id`)
- **Track List (`/tracks`):**
  - Displays tracks in a responsive table (`TracksTableComponent`) with title link, artist name, genre, ISRC code, release date (gracefully showing `"Not set"` for unset `0001-01-01` dates), localized `StatusBadgeComponent`, and pagination when `totalPages > 1`.
  - Server-backed `TrackStatus` filtering (`Draft`, `Submitted`, `Distributed`) powered by `EnumService`, plus client-side search across title, artist, genre, and ISRC.
  - Summary cards for total tracks, active status filter, and catalog access mode.
- **Track Detail (`/tracks/:id`):**
  - Displays track metadata (ISRC, genre, release date, status badge), credited artists (`name`, `email`, `country`), and per-DSP distribution statuses (`Pending`, `Live`, `Rejected`) with submission timestamps.
- **Track Workflows (Write-Guarded):**
  - **Add Track** (`CreateTrackDialogComponent`): `POST /api/Tracks` with artist dropdown (`ArtistService`), 12-character ISRC validation, genre, optional release date, and initial status.
  - **Update Track Status** (`UpdateTrackStatusDialogComponent`): `PATCH /api/Tracks/{id}/status` transitioning between `Draft`, `Submitted`, and `Distributed`.
  - **Distribute to DSPs** (`DistributeTrackDialogComponent`): `POST /api/Tracks/{id}/distribute` allowing multi-DSP selection (`DspService`) and marking already-assigned providers.

### 2. Artists Directory (`/artists`)
- Displays registered artists (`ArtistsTableComponent`) with initials avatar, clickable `mailto:` email, country tag, search by name/email/country, country filter (`p-select`), pagination, loading skeletons, and empty/error states.
- Write-guarded **Add Artist** dialog (`CreateArtistDialogComponent`, `POST /api/Artists`) with reactive validation matching backend limits (`name` max 200, valid `email` max 320, `country` max 100).

### 3. DSPs & Reference Enums (`/dsps`)
- Displays the read-only catalog of supported Digital Service Providers (`GET /api/Dsps`) with name search, provider icons, skeleton loaders, and error/empty states.
- Displays synchronized backend reference enums (`GET /api/Enums`, `TrackStatus`, `DistributionStatus`) rendered consistently with `StatusBadgeComponent` and numeric enum codes.

### 4. Authentication & Write-Guard (`/login` + Prompt Modal)
- Public `GET` endpoints allow immediate browsing across `/tracks`, `/tracks/:id`, `/artists`, and `/dsps` without a login wall.
- Protected write operations (`POST` and `PATCH` to `environment.apiBaseUrl`, excluding `POST /api/Auth/Login`) are guarded at both the UI layer (`WriteAccessService`) and HTTP layer (`writeGuardInterceptor`):
  - Unauthenticated mutation attempts open `AuthRequiredDialogComponent` with **Go to Login** (preserving `returnUrl`) and **Cancel**.
  - `AuthService` manages signal-based `token`, `username`, and `isAuthenticated` state, persists sessions in `localStorage` (`takwene_auth_session`) with UTC expiry checks, and `authInterceptor` attaches `Authorization: Bearer <token>`.

### 5. Bilingual Support (EN / AR & LTR / RTL)
- Header language toggle (`EN / AR`) switches between English (`en`, `dir="ltr"`) and Arabic (`ar`, `dir="rtl"`), persists preference in `localStorage` (`takwene_lang`), updates `<html lang dir>`, positions toast notifications (`top-right` vs `top-left`), and translates navigation, footer, dialogs, forms, validation messages, status badges, and notifications.

---

## Architecture & Project Structure

```text
FullstackSoftwareEngineerTask-Fronend/
├── public/
│   ├── favicon.ico
│   └── web.config                           # IIS / MonsterASP.NET SPA fallback rewrite
└── src/
    ├── environments/
    │   ├── environment.ts                   # Development API base URL
    │   └── environment.prod.ts              # Production API base URL (fileReplacements)
    ├── index.html
    ├── main.ts
    ├── styles.scss                          # Tailwind CSS v4 + tailwindcss-primeui + PrimeIcons + theme CSS vars
    └── app/
        ├── app.config.ts                    # Router, HttpClient interceptors, PrimeNG Aura, MessageService
        ├── app.routes.ts                    # '', /tracks, /tracks/:id, /artists, /dsps, /login, '**'
        ├── app.ts / app.html / app.spec.ts  # Root <p-toast>, <app-auth-required-dialog>, <app-shell>
        ├── core/
        │   ├── api/                         # GeneralResponse unwrap, error extraction, HttpContextToken
        │   ├── auth/                        # AuthService, WriteAccessService, interceptors, prompt dialog
        │   ├── i18n/                        # TranslationService + typed EN/AR dictionary (221 keys each)
        │   ├── interceptors/                # errorInterceptor, loadingInterceptor
        │   ├── models/                      # GeneralResponse<T>, PaginationMeta
        │   └── services/                    # LoadingService, NotificationService
        ├── layout/
        │   └── app-shell/                   # Sticky header (nav, EN/AR toggle, Login/Logout), loading bar, footer
        ├── shared/
        │   └── components/                  # GenericButtonComponent, EmptyStateComponent, StatusBadgeComponent
        └── features/
            ├── auth/                        # LoginComponent (/login)
            ├── tracks/                      # Track List, Track Detail, Create/Status/Distribute dialogs, TrackService
            ├── artists/                     # Artists Directory, Create Artist dialog, ArtistService
            ├── dsps/                        # DSP Catalog, Reference Enums Grid, DspService, EnumService
            └── not-found/                   # Wildcard 404 NotFoundComponent
```

---

## Getting Started & Configuration

### Prerequisites
- **Node.js** (LTS recommended) and **npm**
- **Angular CLI** (`npx ng` works locally without a global install)

### Environment Configuration
The backend base URL is configured in:
- [src/environments/environment.ts](file:///g:/programing/csharpe/3.API/FullstackSoftwareEngineerTask-Fronend/src/environments/environment.ts)
- [src/environments/environment.prod.ts](file:///g:/programing/csharpe/3.API/FullstackSoftwareEngineerTask-Fronend/src/environments/environment.prod.ts)

```ts
export const environment = {
  production: true,
  apiBaseUrl: 'https://fullstacksoftwareengineertask-backend.runasp.net',
};
```

### Commands

```bash
# Install dependencies
npm install

# Start local dev server (http://localhost:4200)
npm start

# Production build (outputs to dist/FullstackSoftwareEngineerTask-Fronend)
npx ng build

# Run unit tests (single run with Vitest)
npx ng test --watch=false
```

### Test Suite Coverage
The Vitest suite currently comprises **14 spec files (31 tests)** covering:
- **Routing & Shell:** `/`, `/tracks`, `/tracks/:id`, `**` 404 fallback, header navigation, `Login` button, EN/AR RTL toggling, and footer rendering (`app.spec.ts`).
- **Auth & Interceptors:** `AuthService` login/logout/session signals, `WriteAccessService` prompt/redirect/cancel flows, `authInterceptor` Bearer header attachment, `writeGuardInterceptor` unauthenticated `POST`/`PATCH` blocking, and `LoginComponent` submission.
- **i18n:** `TranslationService` default LTR, EN/AR persistence, and `<html lang dir>` updates.
- **Feature Services & Pages:** `TrackService`, `TracksPageComponent`, `TrackDetailPageComponent`, `ArtistService`, `ArtistsPageComponent`, `DspService`, `EnumService`, and `DspsPageComponent` (including GUID/endpoint privacy assertions and search-input padding checks).

---

Developed by Farouk Abdelsamie
