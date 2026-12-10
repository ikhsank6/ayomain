# Ayomain MVP Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the MVP of a web platform of educational HTML5 mini-games for children aged 3–5: all games free, guests may play, progress saved per child profile, three Phaser games, and an admin area that publishes immutable game bundles.

**Architecture:** Laravel modular monolith (`apps/api`) owns accounts, catalog, access, sessions and progress. A Vue 3 portal (`apps/portal`, admin included as lazy routes) embeds each game in a sandboxed iframe served from a separate games origin. Games are standalone Phaser bundles that talk to the portal via `postMessage` (UI control) and to the API via a short-lived, single-session token (results), both through `@platform/game-sdk`.

**Tech Stack:** pnpm workspaces; Laravel (current stable, ≥12) + Pest + Sanctum SPA cookies + spatie/laravel-permission + dedoc/scramble; PostgreSQL, Redis, MinIO (S3-compatible); Vue 3 + TypeScript + Vite + Tailwind v4 + Pinia + Vue Router + Reka UI + Vitest; Phaser 3 (`^3.90`) + tsup; Playwright; Docker Compose; GitHub Actions.

**Spec:** `docs/prd/PRD_Platform_Game_Edukasi_HTML5.txt` (PRD v1.0) plus the scope decisions under Global Constraints, which override the PRD where they differ.

## Global Constraints

Scope decisions (owner, 2026-12-02), these override the PRD:
- **Payments are deferred.** No `products`, `product_items`, `orders`, `order_items`, `payments`, `subscriptions`, `entitlements`, `payment_webhook_events` tables; no `/products`, `/orders`, `/webhooks`, `/subscriptions` endpoints; no payment UI. `games.access_type` exists but is always `free`. Access checks go through one seam, `GameAccessService`, so entitlements can be added later.
- **All games are free.** No premium label or lock in the MVP UI.
- **Guests may play without login.** Guest sessions never create `game_scores` or `game_progress` rows.
- **Child profiles live under the parent account.** No child email/password.
- **Target age 3–5.** `child_profiles.age_years` 3..5; every game `minAge`=3, `maxAge`=5.
- **Progress syncs across devices:** stored server-side per `child_profile_id`.
- Deferred: achievements, favorites, recommendations, PWA, native apps, multiplayer, chat, ads, AI tutor, teacher/class features, email-verification gating, admin 2FA.

Verbatim from the PRD:
- UI language Bahasa Indonesia (all strings in `apps/portal/src/lib/strings.ts`).
- All endpoints under `/api/v1`; JSON; consistent error format; pagination for lists; validation in the backend; rate limiting on login, session and sensitive endpoints; authorization per resource.
- Touch targets 44–56 CSS px or larger for primary actions; never hover as the only interaction; avoid precise drag; no punishment or scary failure animations; replay-instruction button; mute option; no pressure timers.
- Palette (starting point): primary `#35B95A`, secondary `#FF9F35`, accent `#FFD34E`, sky `#7CCDF2`, background `#FFF4D8`, text `#49382B`. Do not convey status by colour alone. System-font fallback only (no webfont download).
- Payment/parent areas are never reachable from the child area; logout and account settings live in the parent area behind the parental gate.
- Game session token: one session, one game, short-lived, never in a URL, never in `localStorage`, cannot call account endpoints. Client scores are client input: validate format and range, never tie them to value.
- `postMessage`: validate sender origin and payload shape; never use `'*'` as target origin for data.
- Games are hosted on a separate origin from the API and portal; a published version is immutable (a new release is a new version); no secrets in a bundle; CSP and a CORS allowlist apply.
- Data minimisation: no child personal data sent to a game that it does not need; no tracking or third-party ads; never log passwords, tokens or child personal data.
- Game events: `game_started`, `instruction_replayed`, `level_started`, `level_completed`, `hint_used`, `game_paused`, `game_resumed`, `game_completed`, `game_exited`, `game_error`.
- Game statuses `draft, review, published, archived, disabled`.
- Each game ships a GDD (`docs/game-design/<id>.md`) and a manifest with `id, name, version, engine, entry, orientation, minAge, maxAge, capabilities`.

Conventions fixed by this plan:
- Error envelope `{"error":{"code","message","details"?}}`; codes: `validation_failed, unauthenticated, forbidden, not_found, rate_limited, server_error, gate_required, game_unavailable, invalid_sequence, token_expired, session_closed, version_exists, invalid_manifest, invalid_bundle`.
- Pagination envelope `{"data":[...],"meta":{"page","per_page","total","last_page"}}`, default 20, max 50.
- Roles `parent`, `content_manager`, `admin`; permissions `games.manage`, `games.publish`, `users.manage`, `reports.view`. `content_manager` has `games.manage`, `reports.view`; `admin` has all.
- Config in `apps/api/config/platform.php` (keys introduced where used). Dev ports: portal 5173, api 8000, games origin 8090, MinIO 9000/9001, Mailpit 8025.
- Commits: English Conventional Commits, no `Co-Authored-By`.

## Review Focus

Behaviours the PRD implies but no happy-path task would exercise; each has a pinning test in the owning task:
1. A parent requesting another parent's child (progress, history, session creation, update, delete) gets 404, never 403 or data (Tasks 4, 7, 8).
2. `complete` sent twice, or twice concurrently, yields exactly one `game_scores` row and the same response (Task 7).
3. A malicious or malformed bundle (zip-slip path, oversized, missing entry, disallowed extension, existing version) is rejected and leaves nothing in storage (Task 6).
4. A `postMessage` from a wrong origin, or from a window that is not the game iframe, cannot complete, exit, or initialise a session (Tasks 9, 15, 20).
5. An expired, foreign, or other-session token, or a token used against account endpoints, is refused; out-of-range score/accuracy/levels are rejected (Task 7).

## File Structure

```
ayomain/
  apps/api/                      Laravel (app/Services/{Auth,Games,Sessions}, app/Http/Controllers/Api/V1[/Admin])
  apps/portal/                   Vue 3 portal + admin routes (src/{api,stores,router,components,views,lib})
  games/{counting-fruits,animal-matching,alphabet-learning}/   Phaser bundles, each with manifest.json
  packages/{game-sdk,game-kit,shared-types}/
  e2e/                           Playwright
  scripts/pack-game.mjs
  infrastructure/{docker,nginx}/
  docs/{prd,game-design,superpowers/plans}/
```

---

### Task 1: Monorepo, local infrastructure, API skeleton

**Files:**
- Create: `pnpm-workspace.yaml`, `package.json`, `.gitignore`, `.editorconfig`, `.env.example`, `README.md`, `docker-compose.yml`, `infrastructure/nginx/games.conf`, `.github/workflows/ci.yml`, `apps/api/` (Laravel scaffold), `apps/api/config/platform.php`
- Test: `apps/api/tests/Feature/HealthTest.php`

**Interfaces:**
- Produces: route prefix `api/v1` (set in `bootstrap/app.php`); `GET /api/v1/health`; compose services `postgres, redis, minio, games (nginx → MinIO bucket `games`, port 8090, adds `Content-Security-Policy: frame-ancestors http://localhost:5173`), mailpit`; root scripts `pnpm typecheck|test|build` running recursively; env `GAMES_BASE_URL=http://localhost:8090`.

- [ ] **Step 1:** `git init` in `ayomain`, commit the PRD copy: `docs: import PRD v1.0`.
- [ ] **Step 2:** Scaffold Laravel in `apps/api` (Pest, PostgreSQL, Redis for cache/queue/session, `apiPrefix: 'api/v1'`), compose file and games nginx proxy, root workspace files. Test database `ayomain_test` on PostgreSQL (not SQLite).
- [ ] **Step 3: Write failing test** `HealthTest::test_health_returns_ok`: `GET /api/v1/health` → 200, JSON `{"status":"ok"}`. Run `cd apps/api && php artisan test --filter=HealthTest` → FAIL (404).
- [ ] **Step 4:** Implement the route (checks DB and Redis connectivity, `status` is `ok` only if both respond). Run test → PASS. Run `docker compose up -d` and confirm `curl localhost:8090` reaches MinIO and the CSP header is present.
- [ ] **Step 5:** CI workflow: jobs `api` (Pest with Postgres/Redis services), `js` (`pnpm install --frozen-lockfile && pnpm typecheck && pnpm test`). Commit `chore: scaffold monorepo, infra and api skeleton`.

### Task 2: API conventions, OpenAPI, shared types

**Files:**
- Create: `apps/api/app/Support/Paginated.php`, `packages/shared-types/{package.json,tsconfig.json,src/index.ts,src/api.ts,src/protocol.ts}`
- Modify: `apps/api/bootstrap/app.php` (exception rendering), `apps/api/composer.json` (dedoc/scramble; docs route only when `APP_ENV` ≠ production)
- Test: `apps/api/tests/Feature/ErrorEnvelopeTest.php`, `apps/api/tests/Unit/PaginatedTest.php`

**Interfaces:**
- Produces (PHP): `Paginated::from(LengthAwarePaginator $p, string $resourceClass): array` → pagination envelope; `per_page` clamped to 1..50.
- Produces (TS, `@platform/shared-types`):
```ts
export interface ApiErrorBody { error: { code: string; message: string; details?: Record<string,string[]> } }
export interface Paginated<T> { data: T[]; meta: { page:number; per_page:number; total:number; last_page:number } }
export const PROTOCOL = 'ayomain.game.v1';
export type GameEventType = 'game_started'|'instruction_replayed'|'level_started'|'level_completed'|'hint_used'|'game_paused'|'game_resumed'|'game_error';
export interface SessionInit { sessionId:string; token:string; apiBase:string; isGuest:boolean; ageYears:number|null; locale:'id-ID' }
export type GameToPortal =
  | { protocol:typeof PROTOCOL; type:'sdk:ready'; gameId:string; sdkVersion:string }
  | { protocol:typeof PROTOCOL; type:'sdk:progress'; event:GameEventType; level?:number }
  | { protocol:typeof PROTOCOL; type:'sdk:completed'; summary:{ score:number; stars:number } }
  | { protocol:typeof PROTOCOL; type:'sdk:exit-request' }
  | { protocol:typeof PROTOCOL; type:'sdk:error'; code:string };
export type PortalToGame =
  | { protocol:typeof PROTOCOL; type:'portal:init'; session:SessionInit }
  | { protocol:typeof PROTOCOL; type:'portal:pause' } | { protocol:typeof PROTOCOL; type:'portal:resume' }
  | { protocol:typeof PROTOCOL; type:'portal:mute'; muted:boolean };
export function isGameToPortal(x: unknown): x is GameToPortal;   // runtime shape check
export function isPortalToGame(x: unknown): x is PortalToGame;
```

- [ ] **Step 1: Write failing tests** `ErrorEnvelopeTest`: validation failure → 422 `validation_failed` with `details.<field>`; unauthenticated → 401 `unauthenticated`; unknown route/model → 404 `not_found`; throttled → 429 `rate_limited` with `Retry-After`; uncaught exception in production → 500 `server_error` with no stack trace. `PaginatedTest`: `per_page=500` → 50; meta values correct. Run → FAIL.
- [ ] **Step 2:** Implement exception rendering for all `api/*` requests and `Paginated`. Run → PASS.
- [ ] **Step 3:** Create `shared-types`; add Vitest tests `protocol.test.ts` asserting `isGameToPortal` accepts each valid variant and rejects wrong `protocol`, unknown `type`, and non-objects; implement guards. Run `pnpm --filter @platform/shared-types test`.
- [ ] **Step 4:** Install Scramble and confirm `/docs/api` renders in local env. Commit `feat(api): add error envelope, pagination and shared protocol types`.

### Task 3: Authentication and roles

**Files:**
- Create: `apps/api/app/Http/Controllers/Api/V1/AuthController.php`, `apps/api/app/Http/Requests/{RegisterRequest,LoginRequest}.php`, `apps/api/database/seeders/RolesSeeder.php`, `apps/api/app/Console/Commands/CreateAdmin.php`
- Modify: `users` migration (`parent_pin_hash` nullable string, `status` string default `active`), `config/sanctum.php`, `config/cors.php`, `routes/api.php`
- Test: `apps/api/tests/Feature/AuthTest.php`, `apps/api/tests/Feature/AdminAccessTest.php`

**Interfaces:**
- Produces: Sanctum SPA cookie auth (`SANCTUM_STATEFUL_DOMAINS=localhost:5173`); endpoints `POST /auth/register {name,email,password,password_confirmation,pin(4 digits)}` → 201; `POST /auth/login`; `POST /auth/logout`; `POST /auth/forgot-password`; `POST /auth/reset-password`; `GET /auth/me` → `{id,name,email,roles:string[],permissions:string[]}`; `GET /admin/ping` guarded by `role:admin|content_manager`; artisan `platform:create-admin {email}`; role/permission names per Global Constraints.

- [ ] **Step 1: Write failing tests** (`AuthTest`): register assigns role `parent`, stores `password` and `parent_pin_hash` hashed (never plaintext); duplicate email → 422; login with wrong password and with unknown email return the identical 422 message; 6th login attempt in a minute → 429; suspended user (`status=suspended`) cannot log in; `me` requires auth and lists roles and permissions; forgot-password returns 202 for unknown and known emails alike; reset with a valid token changes the password. `AdminAccessTest`: parent → 403 `forbidden` on `/admin/ping`; guest → 401; content_manager and admin → 200. Run → FAIL.
- [ ] **Step 2:** Implement controller, requests, seeder (roles + permissions), command; throttle `login` 5/min keyed by email+IP and `register` 10/hour per IP. Run → PASS.
- [ ] **Step 3:** Confirm password reset mail arrives in Mailpit locally. Commit `feat(api): add authentication, roles and admin guard`.

### Task 4: Parental gate, child profiles, account deletion

**Files:**
- Create: migration `child_profiles` (`id, parent_user_id FK cascade, display_name, age_years, avatar, preferences_json, status, timestamps`), `app/Models/ChildProfile.php`, `app/Policies/ChildProfilePolicy.php`, `app/Services/Auth/ParentGate.php`, `app/Http/Middleware/RequireParentGate.php`, controllers `ParentPinController`, `ChildProfileController`, `ParentAccountController`
- Modify: `config/platform.php` (`child_age_min=3`, `child_age_max=5`, `max_children_per_parent=5`, `avatars` = 8 fixed keys, `parent_gate_ttl_minutes=10`), `bootstrap/app.php` (alias `parent.gate`)
- Test: `apps/api/tests/Feature/{ParentGateTest,ChildProfileTest,AccountDeletionTest}.php`

**Interfaces:**
- Produces: `ParentGate::issue(User $u): array{token:string, expires_at:string}`; `ParentGate::check(User $u, ?string $token): bool` (token stored in Redis keyed by user id, so a token is never valid for another user); header `X-Parent-Gate`; middleware `parent.gate` → 403 `gate_required` when missing/invalid/expired.
- Endpoints: `POST /parent/pin/verify {pin}` → `{gate_token, expires_at}` (5 wrong attempts → 429 lockout 5 min); `PUT /parent/pin {current_pin,new_pin}` (gated); `GET /parent/profile`; `GET /children` and `GET /children/{id}` (ungated: needed by the profile picker); `POST|PUT|DELETE /children…` (gated); `DELETE /parent/account {password}` (gated).

- [ ] **Step 1: Write failing tests:** `ChildProfileTest`: list returns only own children; another parent's child `GET/PUT/DELETE` → 404; create without gate → 403 `gate_required`; `age_years=6` → 422; sixth profile → 422; `display_name` needs no surname and is capped at 20 chars. `ParentGateTest`: wrong PIN → 422, five wrong → 429; gate token of user A rejected for user B; token rejected after `travel(11)->minutes()`. `AccountDeletionTest`: wrong password → 422; success removes the user, children, and their sessions/progress (assert via models added later: use `DB::table` checks, extended in Task 7).
- [ ] **Step 2:** Run → FAIL. Implement model, policy (ownership; missing or foreign → 404 via scoped route binding), gate service/middleware, controllers. Run → PASS.
- [ ] **Step 3:** Commit `feat(api): add parental gate, child profiles and account deletion`.

### Task 5: Catalog schema and public endpoints

**Files:**
- Create: migrations `game_categories`, `games`, `game_versions`; models `GameCategory`, `Game`, `GameVersion`; factories; `database/seeders/CategoriesSeeder.php` (slugs `matematika, bahasa, lingkungan, logika, memori, kreativitas`); `app/Http/Controllers/Api/V1/CatalogController.php`; resources `GameResource`, `CategoryResource`
- Test: `apps/api/tests/Feature/CatalogTest.php`

**Interfaces:**
- Produces schema: `games(id, category_id, title, slug unique, description, learning_objectives, how_to_play, estimated_minutes, min_age, max_age, difficulty enum easy|medium|hard, access_type enum free|premium default free, thumbnail_url, status, published_version_id nullable FK, play_count default 0, published_at, created_by, timestamps)`; `game_versions(id, game_id, version, entry_url, bundle_path, manifest_json, release_notes, status, published_at, unique(game_id, version))`.
- Endpoints: `GET /games?q&category&age&difficulty&sort=newest|popular&page&per_page`; `GET /games/{slug}`; `GET /categories`; `GET /categories/{slug}/games`. `GameResource` exposes `id, slug, title, description, learning_objectives, how_to_play, estimated_minutes, min_age, max_age, difficulty, access_type, thumbnail_url, category, orientation` (from the published version's manifest) and never `created_by` or `bundle_path`.

- [ ] **Step 1: Write failing tests:** only `published` games with a published version are listed, and draft/review/archived/disabled return 404 on `/games/{slug}`; `q` matches title case-insensitively; `age=4` includes games with `min_age<=4<=max_age`; category filter; `sort=popular` orders by `play_count`; meta pagination; response lacks `created_by`/`bundle_path`.
- [ ] **Step 2:** Run → FAIL. Implement migrations, models, resources, controller (single `GameCatalogQuery` class holding the filter logic). Run → PASS.
- [ ] **Step 3:** Commit `feat(api): add game catalog schema and public endpoints`.

### Task 6: Admin content management and bundle upload

**Files:**
- Create: migrations `game_assets` (`id, game_version_id, asset_type, file_path, file_size, mime_type, metadata_json`), `audit_logs` (`id, actor_user_id nullable, action, resource_type, resource_id, metadata_json, ip_address nullable, created_at`); `app/Services/Games/{ManifestValidator,BundleUploader,GamePublisher}.php`; `app/Services/AuditLogger.php`; controllers `Admin/{CategoryController,GameController,GameVersionController}`; form requests
- Modify: `config/platform.php` (`bundle_max_zip_mb=50`, `bundle_max_unzipped_mb=150`, `bundle_max_files=2000`), `config/filesystems.php` (disk `games`, S3/MinIO)
- Test: `apps/api/tests/Feature/Admin/{ManifestValidatorTest,BundleUploadTest,PublishWorkflowTest}.php`, `apps/api/tests/Fixtures/bundles/` (generated in test helper)

**Interfaces:**
- Produces: `ManifestValidator::validate(array $manifest, Game $game): array` returns normalised manifest or throws `InvalidManifest` carrying `details` per field. Rules: `id` equals game slug; `version` semver; `engine` = `phaser`; `entry` relative path that exists in the zip; `orientation` in `portrait|landscape|any`; `minAge`/`maxAge` within 3..5; integer `maxScore`>0 and `levels`>=1; `sdkVersion` major `1`; `capabilities` ⊆ `audio, touch, progress-reporting, fullscreen`; unknown keys rejected.
- `BundleUploader::store(Game $game, UploadedFile $zip, User $actor): GameVersion` (status `draft`, files written to disk `games` at `{slug}/{version}/…` with `Cache-Control: public, max-age=31536000, immutable`, rows in `game_assets`; all-or-nothing). Extension allowlist: `html,js,css,json,png,jpg,webp,mp3,ogg,m4a,woff2,txt`. Rejects: entry names containing `..`, absolute paths, backslashes, symlinks; zip or unzipped size/file-count over limits; missing `manifest.json`; existing `(game, version)` → 409 `version_exists`. Throws `InvalidBundle` → 422 `invalid_bundle`/`invalid_manifest`.
- `GamePublisher::submitForReview(GameVersion $v, User $actor): void`; `publish(Game $g, GameVersion $v, User $actor): void` (version must be `review` or `archived`; sets `games.status=published`, `published_version_id`, `published_at`; previous published version → `archived`); `disable(Game $g, User $actor): void`.
- `AuditLogger::log(User $actor, string $action, string $resourceType, int|string $resourceId, array $metadata = []): void`.
- Endpoints (`/admin`, permission `games.manage`; publish needs `games.publish`): categories CRUD; games CRUD; `POST /games/{game}/versions` (multipart `bundle`, `release_notes`); `POST /games/{game}/versions/{version}/submit-review`; `POST /games/{game}/publish {version_id}`; `POST /games/{game}/disable`.

- [ ] **Step 1: Write failing tests:** `ManifestValidatorTest` (one case per rule above). `BundleUploadTest` (zip fixtures built in-test): valid bundle → version `draft`, files present on a fake disk with immutable cache header; zip-slip entry → 422 and **no file written**; oversized unzipped total → 422 and nothing written; no `manifest.json` → 422; entry missing → 422; `.php` file → 422; same version again → 409 `version_exists`; `content_manager` can upload, parent cannot. `PublishWorkflowTest`: content_manager cannot publish (403) while admin can; publishing archives the previous version; rolling back = publishing an `archived` version; `disable` hides the game from `/games` and a draft version is never served; every admin write creates an `audit_logs` row.
- [ ] **Step 2:** Run → FAIL. Implement; extract the zip in a temp directory, validate fully, then copy to the disk, deleting partial output on any failure. Run → PASS.
- [ ] **Step 3:** Commit `feat(api): add admin content management and bundle upload`.

### Task 7: Game access and session API

**Files:**
- Create: migrations `game_sessions` (ULID primary key, `child_profile_id` **nullable** FK, `game_id`, `game_version_id`, `session_token_hash`, `status` active|completed|exited|expired, `started_at`, `ended_at`, `expires_at`, `duration_seconds`, `client_metadata_json`), `game_session_events` (`id, game_session_id, seq, type, payload_json, occurred_at`, unique `(game_session_id, seq)`), `game_progress` (unique `(child_profile_id, game_id)`), `game_scores` (unique `game_session_id`); models; `app/Services/Sessions/{GameAccessService,SessionTokenService,GameSessionService,EventValidator}.php`; `app/Http/Middleware/AuthenticateGameSession.php` (alias `game.session`); controllers `GameAccessController`, `GameSessionController`
- Modify: `config/cors.php`, `config/platform.php` (`session_token_ttl_minutes=30`, `session_max_minutes=180`)
- Test: `apps/api/tests/Feature/Sessions/{AccessTest,StartSessionTest,EventsTest,CompleteTest,SessionCorsTest}.php`

**Interfaces:**
- Produces: `GameAccessService::check(?User $u, Game $g): AccessDecision{playable:bool, reason:?string}`: MVP rule = game `published` and its published version `published` (reason `game_unavailable` otherwise). `SessionTokenService::issue(GameSession $s): string` returns `gst_` + 40 random chars (only the SHA-256 is stored); `resolve(string $token): ?GameSession`; TTL slides forward on each accepted request up to the max lifetime.
- Endpoints: `GET /games/{game}/access` → `{playable, reason}`; `POST /games/{game}/sessions {child_id?}` → 201 `{session_id, token, expires_at, entry_url, is_guest, game:{id,slug,version,orientation,levels,max_score}}`; session-token routes (`Authorization: Bearer gst_…`, **not** `auth:sanctum`): `GET /game-sessions/{session}`, `POST /game-sessions/{session}/events {type, seq, payload?}` → 202, `POST /game-sessions/{session}/complete {score, accuracy?, completed_levels, progress?}` → 200 `{session:{id,status,duration_seconds,score,accuracy,completed_levels}}`, `POST /game-sessions/{session}/exit` → 200.
- Rules: `child_id` requires a Sanctum-authenticated parent who owns it (else 404/401); no `child_id` ⇒ guest. `game_started` must come first; `seq` strictly increasing, a repeated `seq` is a no-op 202; events after `complete`/`exit` → 409 `session_closed`; out-of-order → 409 `invalid_sequence`; ≤500 events, payload ≤2 KB; `score` in `0..maxScore`, `accuracy` in `0..1`, `completed_levels` ≤ `levels`; duration is computed server-side. `complete` is idempotent (row lock inside a transaction). Guest `complete` stores only the session row; child `complete` also writes `game_scores` and upserts `game_progress` (increments `total_play_count`, keeps `highest_level`, sets `last_played_at`). First accepted `game_started` increments `games.play_count`. CORS: `api/v1/game-sessions/*` allows only `GAMES_ORIGINS` (no credentials); other routes allow only the portal origin with credentials. Throttles: guest session creation 30/min/IP; events 120/min per session.

- [ ] **Step 1: Write failing tests**
  - `StartSessionTest`: guest → 201, `is_guest=true`, null child; own `child_id` → bound; other parent's `child_id` → 404; `child_id` while unauthenticated → 401; draft/disabled game → 403 `game_unavailable` and no row created; 31st guest creation/minute → 429; DB stores only the token hash.
  - `EventsTest`: first event not `game_started` → 409; duplicate `seq` → 202 with one row; unknown type → 422; 3 KB payload → 422; token of session A against session B → 403; `travel(31)` → 401 `token_expired`; sliding window extends expiry; the session token calling `/auth/me` or `/children` → 401; events after complete → 409.
  - `CompleteTest`: score > `maxScore`, accuracy 1.2, `completed_levels` > `levels` → 422; two sequential completes → same body and exactly one `game_scores` row; two simulated concurrent completes → one row; guest complete → no score/progress rows; second child session → `total_play_count` 2 and `highest_level` kept; `play_count` incremented once.
  - `SessionCorsTest`: preflight from an allowed games origin gets `Access-Control-Allow-Origin`; from another origin gets none; credentials never allowed on session routes.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Extend `AccountDeletionTest` to assert sessions, events, progress and scores of a deleted child/parent are gone. Commit `feat(api): add game access and session API`.

### Task 8: Progress, history, summaries, admin reports, retention

**Files:**
- Create: controllers `ChildProgressController`, `ParentSummaryController`, `Admin/{DashboardController,UserController,ReportController}`; console commands `sessions:expire`, `sessions:prune`
- Modify: `routes/console.php` (schedule `sessions:expire` every 5 minutes; `sessions:prune` daily), `config/platform.php` (`guest_session_retention_days=30`, `event_retention_days=90`)
- Test: `apps/api/tests/Feature/{ProgressTest,ParentSummaryTest,RetentionTest}.php`, `apps/api/tests/Feature/Admin/{DashboardTest,UserAdminTest}.php`

**Interfaces:**
- Endpoints: `GET /children/{child}/recent-games` (ungated; `{slug,title,thumbnail_url,last_played_at}[]`, max 10); gated by `parent.gate`: `GET /children/{child}/progress`, `GET /children/{child}/history` (paginated sessions), `GET /children/{child}/games/{game}/progress`, `GET /parent/summary` (`{total_sessions, total_minutes, top_games[], children[]}`, wording is an activity summary, not an assessment). Admin: `GET /admin/dashboard` (`reports.view`: `parents_total, children_total, games_by_status, sessions_7d, top_games[5], recent_audit[10]`), `GET /admin/reports/sessions?from&to`, `GET /admin/users?q`, `PUT /admin/users/{id}/status`, `PUT /admin/users/{id}/roles` (`users.manage`).

- [ ] **Step 1: Write failing tests:** another parent's child on every child endpoint → 404; `history`/`summary` without gate → 403; summary never includes other parents' data; `recent-games` is empty for a new child and ordered by recency; dashboard 403 for parents and 200 for content_manager; user status/roles 403 for content_manager; `sessions:expire` marks `active` sessions past `expires_at` as `expired`; `sessions:prune` deletes guest sessions older than 30 days and events older than 90 days but keeps child sessions.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Commit `feat(api): add progress, history, summaries, admin reports and retention`.

### Task 9: `@platform/game-sdk`

**Files:**
- Create: `packages/game-sdk/{package.json,tsconfig.json,tsup.config.ts,src/index.ts,src/sdk.ts,src/handshake.ts,src/transport.ts}`
- Test: `packages/game-sdk/src/{handshake,transport,sdk}.test.ts` (Vitest, jsdom)

**Interfaces:**
- Consumes: `PROTOCOL`, `SessionInit`, `GameEventType`, `isPortalToGame` from `@platform/shared-types`.
- Produces:
```ts
export interface GameSdkOptions { gameId: string; portalOrigins: string[]; handshakeTimeoutMs?: number /*10000*/; allowStandalone?: boolean /*dev only*/ }
export interface CompleteResult { score:number; accuracy?:number; completedLevels:number; progress?:Record<string,unknown> }
export class GameSdk {
  static init(opts: GameSdkOptions): Promise<GameSdk>;       // rejects HandshakeTimeoutError
  readonly session: SessionInit;
  readonly muted: boolean;
  on(event:'pause'|'resume'|'mute', cb:(muted?:boolean)=>void): () => void;
  start(): Promise<void>;                                     // game_started
  levelStarted(level:number): void; levelCompleted(level:number): void;
  hintUsed(): void; instructionReplayed(): void; paused(): void; resumed(): void;
  complete(r: CompleteResult): Promise<{ ok:boolean; queued:boolean }>;   // second call returns the first call's promise
  exit(): void;   // posts sdk:exit-request; the portal decides
  error(code:string): void;
}
```
Behaviour: posts `sdk:ready` to each allowed portal origin; accepts only a `portal:init` whose `event.origin` is allowlisted, `event.source === window.parent`, and shape valid. Events go to `${apiBase}/game-sessions/${sessionId}/events` with an incrementing `seq` and the bearer token held in memory only. Failures are queued and retried in order with backoff 1 s → 30 s (cap 100 queued); `online` flushes; a 401 `token_expired` stops sending and posts `sdk:error`.

- [ ] **Step 1: Write failing tests:** handshake resolves for allowed origin; ignores wrong origin; ignores message from a source that is not `window.parent`; rejects after timeout; `seq` increases by one; a failed POST is retried in order without skipping or duplicating a `seq`; `complete` offline returns `{queued:true}` then flushes on `online`; calling `complete` twice sends once; `pause`/`mute` messages invoke listeners; standalone mode works with no network when `allowStandalone`; token never written to `localStorage`/`sessionStorage`.
- [ ] **Step 2:** Run `pnpm --filter @platform/game-sdk test` → FAIL. Implement. Run → PASS; `pnpm --filter @platform/game-sdk build` outputs ESM + types.
- [ ] **Step 3:** Commit `feat(sdk): add game SDK with handshake, event queue and completion`.

### Task 10: `@platform/game-kit`

**Files:**
- Create: `packages/game-kit/{package.json,tsconfig.json,src/index.ts,src/config.ts,src/audio/{Narrator,Sfx}.ts,src/ui/{LoadingScene,BigButton,Hud}.ts,src/logic/{HintLadder,fit}.ts}`
- Test: `packages/game-kit/src/logic/{HintLadder,fit}.test.ts`, `packages/game-kit/src/audio/Narrator.test.ts`

**Interfaces:**
- Produces: `MIN_TOUCH_PX = 56`; `createGameConfig(o:{ width:number; height:number; scenes: Phaser.Types.Scenes.SceneType[] }): Phaser.Types.Core.GameConfig` (Scale.FIT, CENTER_BOTH); `class HintLadder { constructor(o:{ thresholds:[number,number] }); recordWrong(): 0|1|2; reset(): void }` (levels: none, soft hint, strong hint; never negative); `computeScale(viewport:{w:number;h:number}, design:{w:number;h:number}): number`; `class Narrator { registerClips(map:Record<string,string>): void; say(key:string, fallbackText:string): Promise<void>; setMuted(m:boolean): void }` (plays the clip; if the file is missing or fails, falls back to `speechSynthesis` with `lang='id-ID'`); `LoadingScene` shows progress and a retry button when an asset fails; `Hud` provides a replay-instruction button (≥56 px) and a mute indicator with icon and label.

- [ ] **Step 1: Write failing tests:** `HintLadder` with `[2,4]` returns 0 on the 1st wrong answer, 1 on the 2nd and 3rd, 2 from the 4th on, and after `reset()` the next wrong answer returns 0 again; `computeScale` keeps aspect ratio and never exceeds 1 on large screens; `Narrator` uses the clip when present, falls back to `speechSynthesis` (utterance `lang==='id-ID'`) when the clip errors, and does nothing when muted.
- [ ] **Step 2:** Run → FAIL. Implement; Phaser scenes/buttons are thin wrappers and are verified through the games (Tasks 17–19). Run → PASS.
- [ ] **Step 3:** Commit `feat(game-kit): add shared Phaser config, narrator, hints and HUD`.

### Task 11: Portal scaffold, design tokens, API client

**Files:**
- Create: `apps/portal/{package.json,vite.config.ts,index.html,tsconfig.json,.env.example}`, `src/{main.ts,App.vue}`, `src/router/index.ts`, `src/styles/tokens.css`, `src/api/client.ts`, `src/stores/{auth,child,gate}.ts`, `src/lib/strings.ts`, `src/components/ui/{AppButton,AppBadge,GameCard,GameCardSkeleton,ModalConfirm,EmptyState,ErrorState}.vue`
- Test: `src/api/client.test.ts`, `src/styles/tokens.contrast.test.ts`, `src/router/guards.test.ts`, `src/components/ui/*.test.ts`

**Interfaces:**
- Produces: `api.get<T>(path, {params}) / post<T> / put<T> / del<T>` (base `VITE_API_BASE`, dev proxy of `/api` and `/sanctum` to `localhost:8000`; sends `X-XSRF-TOKEN` from cookie after one `/sanctum/csrf-cookie`; adds `X-Parent-Gate` while the gate token is unexpired); throws `ApiError{status:number; code:string; message:string; details?:Record<string,string[]>}`. Stores: `useAuthStore {user, fetchMe(), login(), register(), logout()}`; `useChildStore {children, activeChildId:number|null, select(id), clear()}` (persisted in `sessionStorage`, guarded by try/catch); `useGateStore {token, expiresAt, set(), isValid()}`. Router meta: `requiresAuth`, `requiresParentGate`, `requiresPermission`; all non-landing routes lazy-loaded. Env: `VITE_API_BASE=/api/v1`, `VITE_GAME_API_BASE=http://localhost:8000/api/v1`, `VITE_GAMES_ORIGINS=http://localhost:8090`.
- Tokens in `@theme`: the palette from Global Constraints plus an error colour `#E5584F`; utility `.touch-target` (min 56×56 px); system font stack `ui-rounded, system-ui, sans-serif`.

- [ ] **Step 1: Write failing tests:** `client.test.ts`: maps an error envelope to `ApiError`; attaches the gate header only while valid; fetches the CSRF cookie once before the first mutation. `tokens.contrast.test.ts`: WCAG ratio ≥4.5 for text on background and ≥3 for button label on primary, secondary and accent. `guards.test.ts`: unauthenticated → `/masuk`; missing gate → opens the gate flow; missing permission → 403 view. `AppButton` renders with `.touch-target` and a visible label; `GameCard` image uses `loading="lazy"`.
- [ ] **Step 2:** Run `pnpm --filter portal test` → FAIL. Implement. Run → PASS; `pnpm --filter portal build` succeeds.
- [ ] **Step 3:** Commit `feat(portal): scaffold portal with design tokens, router and API client`.

### Task 12: Landing, catalog, game detail, privacy page

**Files:**
- Create: `apps/portal/src/views/{LandingView,CatalogView,GameDetailView,PrivacyView}.vue`, `src/composables/useGames.ts`
- Test: `src/views/{CatalogView,GameDetailView,LandingView}.test.ts`

**Interfaces:**
- Consumes: `api`, `GameCard`, `GameCardSkeleton`, `EmptyState`, `ErrorState`. Produces routes `/` (landing), `/games` (query-synced filters `q, category, age(3–5), difficulty, sort`), `/games/:slug`, `/privasi`. Landing sections per PRD 4.4 without the plans/pricing section. The privacy page lists the data stored (parent name/email, child nickname and age, session results) and is visibly marked "Draft, needs legal review".

- [ ] **Step 1: Write failing tests:** changing a filter calls `GET /games` with the matching params and updates the URL; skeleton shows while loading; empty and error states render with a retry action; detail shows learning objectives, age range, estimated minutes, how-to-play and a "Mainkan" button linking to `/play/:slug`; every filter control meets the touch-target class.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Commit `feat(portal): add landing, catalog, game detail and privacy pages`.

### Task 13: Auth screens and parent area

**Files:**
- Create: `apps/portal/src/views/auth/{LoginView,RegisterView,ForgotPasswordView,ResetPasswordView}.vue`, `src/views/{ProfilePickerView}.vue`, `src/views/parent/{ParentLayout,ParentOverviewView,ChildrenView,HistoryView,SettingsView,HelpView}.vue`, `src/components/{ParentGateModal,PinKeypad,AvatarPicker}.vue`
- Test: `src/components/ParentGateModal.test.ts`, `src/views/parent/*.test.ts`, `src/views/auth/*.test.ts`

**Interfaces:**
- Consumes: gate/auth/child stores, `api`. Produces `ParentGateModal` (large numeric keypad; on success stores the gate token and resumes the intended route), routes `/masuk, /daftar, /lupa-sandi, /atur-ulang-sandi, /profil, /orang-tua/*`. Register collects name, email, password, 4-digit PIN. Deleting a child or the account needs a `ModalConfirm`.

- [ ] **Step 1: Write failing tests:** the gate modal verifies the PIN, stores the token, then navigates to the pending route; a wrong PIN shows a friendly message, a 429 shows the lock message; child create/edit/delete call the matching endpoints and deletion requires the confirm modal; history and summary show an activity summary with no scores framed as assessment; field validation errors from the API render under the right fields.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Commit `feat(portal): add auth screens and parent area`.

### Task 14: Child home

**Files:**
- Create: `apps/portal/src/views/ChildHomeView.vue`, `src/components/{CategoryTile,ChildNav}.vue`
- Test: `src/views/ChildHomeView.test.ts`

**Interfaces:**
- Consumes: `useChildStore`, `GET /children/{id}/recent-games`, `GET /games`, `GET /categories`. Produces route `/beranda`. Child navigation contains only Beranda, Semua Game, Kategori, Terakhir Dimainkan, and an "Area Orang Tua" button that opens the gate. Guest state: greeting "Halo, teman!", no recent games, and one small parent-directed link "Masuk untuk menyimpan progres".

- [ ] **Step 1: Write failing tests:** with an active child the greeting uses `display_name` and recent games render; as a guest the greeting is generic and no recent request is made; the child nav contains no logout, settings or account link (assert absence); "Area Orang Tua" opens the gate and does not navigate until verified; category tiles are ≥56 px.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Commit `feat(portal): add child home`.

### Task 15: Game player

**Files:**
- Create: `apps/portal/src/views/PlayerView.vue`, `src/composables/usePlayerBridge.ts`, `src/components/{PlayerChrome,OrientationNotice,CompletionOverlay}.vue`
- Test: `src/composables/usePlayerBridge.test.ts`, `src/views/PlayerView.test.ts`

**Interfaces:**
- Consumes: protocol types and guards from `@platform/shared-types`; `POST /games/{id}/sessions`, `POST /game-sessions/{id}/exit` (session token). Produces route `/main/:slug`.
- Behaviour: create the session with `child_id` when a child is active (else guest). Render `<iframe sandbox="allow-scripts allow-same-origin" allow="autoplay; fullscreen">` only if `new URL(entry_url).origin` is in `VITE_GAMES_ORIGINS`. Answer `sdk:ready` only when `event.origin === gameOrigin && event.source === iframe.contentWindow` with `portal:init` whose `targetOrigin` is exactly the game origin (never `'*'`) and `apiBase = VITE_GAME_API_BASE`. Exit button or `sdk:exit-request` asks for confirmation only while a session is active (after `game_started`, before completion), then calls `exit` and returns to `/beranda`. Pause and mute post `portal:pause|resume|mute`. `sdk:completed` shows the completion overlay ("Main lagi" / "Pilih game lain"). 15 s load timeout shows an error with retry; the `offline` event shows a banner. Landscape-only manifest on a portrait viewport shows `OrientationNotice` without blocking load. Invalid messages are ignored silently.

- [ ] **Step 1: Write failing tests:** message from a wrong origin ignored; message from the right origin but another `source` ignored; `portal:init` is posted with the exact game origin; exit asks for confirmation while active and does not before start; `entry_url` outside the allowlist is refused and no iframe renders; timeout shows retry and retry recreates the iframe; `sdk:completed` renders the overlay; a malformed payload does nothing.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Commit `feat(portal): add sandboxed game player with postMessage bridge`.

### Task 16: Admin UI

**Files:**
- Create: `apps/portal/src/views/admin/{AdminLayout,DashboardView,CategoriesView,GamesView,GameEditView,UsersView}.vue`, `src/views/admin/components/{VersionsPanel,BundleUpload,ManifestErrors}.vue`
- Test: `src/views/admin/*.test.ts`

**Interfaces:**
- Consumes: `me.permissions`, all `/admin/*` endpoints from Tasks 6 and 8. Routes `/admin/*` with `requiresPermission`. `VersionsPanel` lists versions with status and actions: upload (progress bar), submit for review, publish/rollback (only with `games.publish`), disable (confirm).

- [ ] **Step 1: Write failing tests:** nav items hidden without the matching permission; a 422 `invalid_manifest` response renders each field error; publish/rollback hidden for `content_manager`; disable requires confirmation; the dashboard shows only counts from the API (no payment figures).
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Commit `feat(portal): add admin dashboard and game management UI`.

### Task 17: Game 1, Masukkan Tiga Pisang (`counting-fruits`)

**Files:**
- Create: `games/counting-fruits/{package.json,vite.config.ts (base './'),index.html,manifest.json,src/main.ts,src/logic/counting.ts,src/scenes/{PlayScene,ResultScene}.ts}`, `docs/game-design/counting-fruits.md` (GDD per PRD 6.4)
- Test: `games/counting-fruits/src/logic/counting.test.ts`

**Interfaces:**
- Consumes: `GameSdk`, `HintLadder`, `Narrator`, `createGameConfig`, `LoadingScene`, `Hud`.
- Produces: manifest `{id:'counting-fruits', name:'Masukkan Tiga Pisang', version:'1.0.0', engine:'phaser', entry:'index.html', orientation:'landscape', minAge:3, maxAge:5, maxScore:500, levels:5, sdkVersion:'1.0.0', capabilities:['audio','touch','progress-reporting']}`. Logic: `type Fruit='banana'|'apple'|'orange'`; `generateRound(level:number, rng:()=>number): {target:number; fruit:Fruit; boardCount:number}` (level n → target n, board = target+2..+4); `evaluate(target:number, inBasket:number): 'correct'|'more'|'less'`; `scoreRun(levelsDone:number, hintsUsed:number): number` (100 per level, −10 per hint, never below 50 per completed level). Interaction: tap a fruit to put it in the basket, tap it in the basket to take it out (drag optional, never required); wrong count gives a gentle wiggle and a spoken hint via `HintLadder`, no penalty sound. `sdk.start()` on the first tap (audio unlock), `levelStarted/levelCompleted` per level, `complete()` at the end with `accuracy = firstTryLevels/levels`. Art is procedural placeholder (Phaser Graphics → textures) listed in the GDD asset list.

- [ ] **Step 1: Write failing tests:** `generateRound` is deterministic for a seeded rng and `target===level`; `evaluate(3,3)==='correct'`, `evaluate(3,4)==='more'`, `evaluate(3,2)==='less'`; `scoreRun(5,0)===500`; `scoreRun(5,3)===470`; hints never push a level below 50.
- [ ] **Step 2:** Run `pnpm --filter @games/counting-fruits test` → FAIL. Implement logic then scenes. Run → PASS.
- [ ] **Step 3:** `pnpm --filter @games/counting-fruits build` → `dist/` contains `index.html` and `manifest.json`. Open the game standalone with `allowStandalone` and play one full run on a 375×667 and a 1024×768 viewport (Playwright screenshot) to confirm nothing is clipped.
- [ ] **Step 4:** Commit `feat(games): add counting-fruits game`.

### Task 18: Game 2, Cocokkan Hewan (`animal-matching`)

**Files:**
- Create: `games/animal-matching/{package.json,vite.config.ts,index.html,manifest.json,src/main.ts,src/logic/matching.ts,src/scenes/{PlayScene,ResultScene}.ts}`, `docs/game-design/animal-matching.md`
- Test: `games/animal-matching/src/logic/matching.test.ts`

**Interfaces:**
- Produces: manifest as Task 17 with `id:'animal-matching'`, `name:'Cocokkan Hewan'`, `orientation:'any'`, `maxScore:600`, `levels:6`. Logic: `type AnimalId = 'kucing'|'anjing'|'sapi'|'ayam'|'bebek'|'kuda'|'kambing'|'kelinci'`; `buildRound(level:number, difficulty:0|1|2, rng:()=>number): {target:AnimalId; options:AnimalId[]}` (options unique, include `target`, count `2+difficulty`); `nextDifficulty(correctStreak:number, current:0|1|2): 0|1|2` (+1 after 3 correct in a row, capped at 2, never decreases). Interaction: the narrator names an animal, the child taps the matching picture for the silhouette (drag optional); wrong tap → soft wiggle and highlight via `HintLadder`.

- [ ] **Step 1: Write failing tests:** `buildRound` deterministic; options unique and contain the target; option count equals `2+difficulty`; `nextDifficulty(3,0)===1`, `nextDifficulty(2,0)===0`, `nextDifficulty(9,2)===2`.
- [ ] **Step 2:** Run → FAIL. Implement logic then scenes. Run → PASS.
- [ ] **Step 3:** Build, verify `dist/` and portrait + landscape rendering as in Task 17. Commit `feat(games): add animal-matching game`.

### Task 19: Game 3, Kenali Huruf (`alphabet-learning`)

**Files:**
- Create: `games/alphabet-learning/{package.json,vite.config.ts,index.html,manifest.json,src/main.ts,src/logic/letters.ts,src/scenes/{PlayScene,ResultScene}.ts}`, `docs/game-design/alphabet-learning.md`
- Test: `games/alphabet-learning/src/logic/letters.test.ts`

**Interfaces:**
- Produces: manifest with `id:'alphabet-learning'`, `name:'Kenali Huruf'`, `orientation:'any'`, `maxScore:600`, `levels:6`. Logic: `buildRound(level:number, rng:()=>number): {letter:string; options:string[]; example:{word:string; imageKey:string}}` (3 unique uppercase options including `letter`; letters drawn from A–J for levels 1–3 and A–T for 4–6); `accuracy(firstTry:number, rounds:number): number`; `EXAMPLE_WORDS: Record<string,{word:string;imageKey:string}>` covering every letter used. Flow: show a large letter, play its sound, the child picks the same letter, then the example word is shown ("A — Apel"); `accuracy` is sent in `complete()`.

- [ ] **Step 1: Write failing tests:** `buildRound` deterministic; options unique and contain the target; every letter reachable at level 6 has an `EXAMPLE_WORDS` entry; `accuracy(5,6)` ≈ 0.833 and `accuracy(0,0)===0` (no division by zero).
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Build and verify as before. Commit `feat(games): add alphabet-learning game`.

### Task 20: Pack/import pipeline and end-to-end tests

**Files:**
- Create: `scripts/pack-game.mjs`, `apps/api/app/Console/Commands/ImportGameBundle.php` (`games:import {zip} {--publish}`, uses `BundleUploader` and `GamePublisher` with a system actor), `apps/api/database/seeders/DemoGamesSeeder.php`, `e2e/{package.json,playwright.config.ts,tests/*.spec.ts}`
- Modify: `.github/workflows/ci.yml` (job `e2e` using the compose stack)

**Interfaces:**
- Produces: `node scripts/pack-game.mjs <gameId>` → `dist-bundles/<gameId>-<version>.zip` (built `dist/`, `manifest.json` at root; fails if the manifest is missing or the version is unchanged since the last pack); `php artisan games:import <zip> --publish`.

- [ ] **Step 1: Write failing e2e specs** (Playwright against the compose stack, demo games imported by the seeder): (a) a guest plays `counting-fruits` to completion and sees the completion overlay; the DB has a `game_sessions` row with null child and no `game_scores`/`game_progress` rows; (b) a parent registers, creates a child, plays `animal-matching`, and `history` plus `progress` show it; (c) parent B requesting parent A's child via API gets 404; (d) an admin uploads a malformed zip and sees the field errors, then a valid one, publishes it, disables a game, and the game disappears from `/games` while `POST /games/{id}/sessions` returns 403; (e) a script posting a forged `sdk:completed` from the portal page's own origin does not show the overlay.
- [ ] **Step 2:** Run → FAIL (pipeline missing). Implement the pack script, import command and seeder; run the specs → PASS.
- [ ] **Step 3:** Run `php artisan games:import` on all three packed bundles to confirm each passes `ManifestValidator` as built (this is the cross-check between game manifests and the API rules). Commit `feat: add game packing, import command and e2e coverage`.

### Task 21: Production hardening and deployment config

**Files:**
- Create: `infrastructure/docker/{api.Dockerfile,portal.Dockerfile}`, `infrastructure/nginx/{portal.conf,api.conf}`, `apps/api/app/Logging/RedactSensitive.php`, `apps/portal/.size-limit.json`, `docs/deployment.md`
- Modify: `infrastructure/nginx/games.conf`, `docker-compose.prod.yml`, `.github/workflows/ci.yml`
- Test: `apps/api/tests/Unit/RedactSensitiveTest.php`, `apps/api/tests/Feature/SecurityHeadersTest.php`, e2e spec `e2e/tests/csp.spec.ts`

**Interfaces:**
- Produces: `RedactSensitive` Monolog processor masking keys `password, pin, token, authorization, display_name, email` in log context; portal CSP `default-src 'self'; frame-src $GAMES_ORIGIN; img-src 'self' data: $GAMES_ORIGIN; connect-src 'self' $API_ORIGIN; script-src 'self'`; games CSP `default-src 'self'; connect-src 'self' $API_ORIGIN blob: data:; img-src 'self' data: blob:; media-src 'self' blob: data:; worker-src blob:; frame-ancestors $PORTAL_ORIGIN`; HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`; authenticated API responses send `Cache-Control: no-store`; services `api, queue, scheduler, portal, games`. Portal initial JS budget ≤ 200 KB gzip.

- [ ] **Step 1: Write failing tests:** `RedactSensitiveTest` (a log record with a password, PIN, bearer token and child nickname comes out masked); `SecurityHeadersTest` (authenticated JSON response has `no-store`; production config has `session.secure=true`, `http_only=true`, `same_site=lax`); `csp.spec.ts` (with the production nginx config, playing `counting-fruits` end to end emits no CSP violation in the console); `size-limit` failing when the budget is exceeded.
- [ ] **Step 2:** Run → FAIL. Implement processor, middleware, nginx configs, Dockerfiles, prod compose, CI `size-limit` step. Run → PASS.
- [ ] **Step 3:** Write `docs/deployment.md` (env vars, domain split `www`/`api`/`games`, release flow: pack → import to staging → review → publish). Commit `chore: add production hardening and deployment config`.

---

## Self-Review

**Spec coverage.** Auth, profiles and PIN gate (PRD 3, 4.9, 11.1–11.2, 12) → Tasks 3–4, 13. Catalog and detail (4.6–4.7, 11.3) → 5, 12. Player, iframe and session flow (4.8, 8.2–8.5) → 7, 9, 15. Game standards and the three games with GDDs (6) → 10, 17–19. Admin CRUD, publication workflow, manifest, immutable versions (14, 12.2) → 6, 16. Progress, history and the parent summary (15, 4.9) → 8, 13. Admin dashboard (4.10) → 8, 16. Security, privacy and observability (12, 13.5) → 3, 4, 7, 21. Performance and compatibility (13) → 11 (lazy loading), 21 (budget), 17–19 (viewport checks). Deferred by decision: payments (PRD 9, Phase 2), achievements and favorites (Phase 3), PWA (Phase 4).

**Known gaps and deviations, to confirm:**
- Guest sessions keep one `game_sessions` row (null child) so "most played games" counts work; no scores or progress are stored. This is slightly more than "not saved on the server" and is pruned after 30 days.
- Added beyond the PRD table list: `games.published_version_id`, `games.play_count`, `game_session_events`, `users.parent_pin_hash`, `packages/game-kit`.
- Real artwork and recorded narration are out of this plan. Games ship with procedural placeholder art and `speechSynthesis` (`id-ID`) fallback; clips drop in through `Narrator.registerClips`.
- The privacy page is a placeholder pending legal review (PRD 12.3, 19.12).
- Product name, domain and mascot (PRD 19.15) are undecided; `ayomain` and `@platform/*` are working names.

**Type consistency.** Names reused across tasks match their defining block: `ParentGate`/`parent.gate`/`X-Parent-Gate` (4, 8, 11, 13), `GameAccessService`/`SessionTokenService`/`game.session` (7), `BundleUploader`/`GamePublisher`/`AuditLogger` (6, 20), protocol types (2, 9, 15), `HintLadder`/`Narrator`/`createGameConfig` (10, 17–19), `VITE_GAME_API_BASE`/`VITE_GAMES_ORIGINS` (11, 15, 21), error codes in the Global Constraints list.

**Proportion.** About 650 lines against a ~930-line PRD, with signatures, test names and assertions in place of bodies.
