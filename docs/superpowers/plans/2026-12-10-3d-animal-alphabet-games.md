# 3D Animal and Alphabet Games Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn "Cocokkan Hewan" into a 3D hide-and-seek game and "Kenali Huruf" into a 3D letter train, in the same visual family as "Masukkan Tiga Pisang".

**Architecture:** A shared 3D shell in `packages/game-kit` owns the SDK lifecycle, splash/board/overlay DOM, narration and the Three.js stage. Each game supplies models, a scene and round rules. `counting-fruits` is not touched.

**Tech Stack:** TypeScript, Three.js `^0.187.0`, Vite 7, Vitest 3, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-3d-animal-alphabet-games-design.md` and PRD 1.1 sections 5 and 6.

## Global Constraints

- UI copy is Bahasa Indonesia. Target age 3–5.
- 6 rounds per game; score `Math.max(levels * 50, levels * 100 - hints * 10)`; accuracy `firstTry / levels`; hint thresholds `[2, 4]`; animal difficulty and the 20-word vocabulary unchanged.
- No time limit, lives or punishment. Rounds advance by themselves; no `Lanjut` / `Lihat hasil` buttons.
- Names kept for e2e: button `Mulai`, heading `Pilih huruf X`, letter buttons named by the letter.
- Tap only. Touch targets at least 56 CSS px (play objects about 2 cm); nothing tappable at the bottom edge.
- `prefers-reduced-motion` disables jumps, wobble and travel. Without WebGL 2 show a message with `Coba lagi`.
- Bundles are self-contained: no external requests. No emoji as animal characters.
- Manifests: `engine: "three"`, `capabilities` adds `fullscreen`, version `1.1.0`.
- No git commits unless the owner asks (owner has not).

## Review Focus

1. Pause or the exit dialog during a celebration: the round must not advance until resumed.
2. Rapid double tap on the right answer: the round completes once.
3. Rotating the phone mid-animation: tap buttons stay on their objects, nothing clipped.
4. Muted or no Indonesian voice: every clue is solvable from the picture and the game never waits for audio.
5. Keyboard play across an automatic round change: focus stays on a usable control.

---

### Task 1: Eight animal models (owner review gate)

**Files:**
- Create: `games/animal-matching/src/models.ts`, `games/animal-matching/src/models.test.ts`, `games/animal-matching/preview.html`, `games/animal-matching/src/preview.ts`
- Modify: `games/animal-matching/package.json` (add `three`, `@types/three`)

**Interfaces:**
- Produces: `makeAnimal(id: AnimalId): Group` — feet at `y = 0`, centred on x/z, faces +z turned a three-quarter view by the caller, largest side ≤ 1.7. `silhouette(model: Group): Group` — a clone painted one flat dark colour.

- [x] **Step 1:** Add dependencies, `pnpm install`.
- [x] **Step 2:** Write `models.test.ts`: for every id in `ANIMALS`, `new Box3().setFromObject(makeAnimal(id))` has `min.y` within 0.02 of 0, size ≤ 1.7 on each axis; `silhouette` does not change the original's materials. Run `pnpm test`, expect FAIL.
- [x] **Step 3:** Implement the models with the distinguishing features in the spec. Run `pnpm test`, expect PASS.
- [x] **Step 4:** Preview page: all eight, colour row and silhouette row. Screenshot it, fix what is unreadable.
- [ ] **Step 5:** Show the screenshot to the owner. **Stop until they judge it.**

### Task 2: Shared shell and stage

**Files:**
- Create: `packages/game-kit/src/session.ts`, `session.test.ts`, `stage.ts`, `shell.ts`, `shell.css`
- Modify: `packages/game-kit/package.json` (exports `./session`, `./stage`, `./shell`; add `three`)

**Interfaces:**
- Produces:
  - `createSession(o: { levels: number }): { level: number; miss(): 0|1|2; correct(): boolean; next(): boolean; result(): { score: number; accuracy: number; completedLevels: number; progress: { rounds: number; first_try: number } } }` — `correct()` returns `false` if the round is already solved.
  - `pausableDelay(run: () => void, ms: number): { pause(): void; resume(): void; cancel(): void }`
  - `createStage(host: HTMLElement): Stage` with `scene`, `camera`, `frame(wide)`, `bind(button, object)`, `tween(ms, step): Promise<void>`, `setPaused(v)`, `dispose()`.
  - `launchShell(o: { id: string; title: string; instruction: string; levels: number; build(ctx: { stage: Stage; actions: HTMLElement; solved(): void; missed(): 0|1|2; say(text: string): void; setPrompt(text: string): void }): { round(level: number): void; finale(): void } }): Promise<void>`

- [x] **Step 1:** Write `session.test.ts`:
  - two misses then correct: hint level `1`, `result().accuracy === 0` for 1 level;
  - `correct()` twice returns `true` then `false` and counts one level;
  - six first-try rounds with no hints: score `600`, accuracy `1`;
  - fake timers: `pausableDelay` paused at 500 of 1000 ms does not run after 5000 ms, runs 500 ms after `resume()`.
- [x] **Step 2:** Run `pnpm test`, expect FAIL. Implement `session.ts`. Run, expect PASS.
- [x] **Step 3:** Implement `stage.ts`, `shell.ts`, `shell.css` following `games/counting-fruits/src/main.ts`, `market-scene.ts` and `market.css` (pause, mute, `pagehide`, queued result, WebGL failure, keyboard focus). Narration is never awaited.
- [x] **Step 4:** `pnpm typecheck`, expect PASS.

### Task 3: Hide-and-seek (Cocokkan Hewan)

**Files:**
- Create: `games/animal-matching/src/scene.ts`, `clues.ts`, `clues.test.ts`, `game.css`, `assets/farm.webp`
- Modify: `main.ts`, `index.html`, `matching.ts`, `matching.test.ts`, `public/manifest.json`

**Interfaces:**
- Consumes: Task 1 `makeAnimal`, `silhouette`; Task 2 `launchShell`.
- Produces: `clueFor(level: number): 'peek'|'shadow'|'riddle'` = `(level - 1) % 3`; `RIDDLES: Record<AnimalId, { text: string; sound: string }>`; `buildRound(level, difficulty, rng, used?: AnimalId[])` never returns a target in `used`.

- [x] **Step 1:** Tests: `clueFor` for 1..6 is `peek, shadow, riddle, peek, shadow, riddle`; every animal has non-empty riddle and sound, and no riddle contains the animal's name; six rounds with accumulated `used` give six distinct targets. Run, expect FAIL.
- [x] **Step 2:** Implement `clues.ts` and the `used` parameter. Run, expect PASS.
- [x] **Step 3:** Generate `farm.webp` (Figma image generator; stop and tell the owner if unavailable). Implement the scene: hiding place, 2–4 choices, jump out, walk to the pen, parade.
- [x] **Step 4:** `pnpm typecheck && pnpm --filter @games/animal-matching build`. Play it through in a browser, portrait and landscape, checking Review Focus 1–5.
- [x] **Step 5:** **Stop for the owner** to play it, with a child if possible.

### Task 4: Letter train (Kenali Huruf)

**Files:**
- Create: `games/alphabet-learning/src/models.ts`, `scene.ts`, `game.css`, `assets/station.webp`
- Modify: `main.ts`, `index.html`, `letters.ts`, `letters.test.ts`, `public/manifest.json`, `package.json`

**Interfaces:**
- Consumes: Task 2 `launchShell`.
- Produces: `buildRound(level, rng, used?: string[])` never returns a letter in `used`; `locomotive()`, `wagon()`, `letterBlock(letter: string)`, `crate(letter: string)` returning `Group`.

- [ ] **Step 1:** Test: six rounds with accumulated `used` give six distinct letters, rounds 1–3 within A–J. Run, expect FAIL. Implement, run, expect PASS.
- [ ] **Step 2:** Generate `station.webp`; implement models and scene: wagon arrives, block flies, crate opens, emoji card with word, narrator "B, Bola!", departing train.
- [ ] **Step 3:** `pnpm typecheck && pnpm --filter @games/alphabet-learning build`; play through, same checks as Task 3.

### Task 5: Portal, tests, docs and publishing

**Files:**
- Modify: `apps/portal/src/views/Player.vue`, `e2e/tests/parent.spec.ts`, `e2e/tests/retry.spec.ts`, `docs/game-design/{animal-matching,alphabet-learning}.md`, `apps/portal/public/art/{animal-matching,alphabet-learning}.webp`
- Delete: `packages/game-kit/src/{runtime.ts,index.ts exports that need Phaser,style.css}`, `phaser` dependencies

- [ ] **Step 1:** Immersive dialog copy per slug: `counting-fruits` keeps `Tutup lapak?`; others use `Keluar dari permainan?` and `Ronde yang sedang dimainkan akan berakhir.`
- [ ] **Step 2:** e2e: remove the `Lanjut` / `Lihat hasil` clicks; wait for the next `Pilih huruf` heading instead.
- [ ] **Step 3:** Remove the Phaser runtime. `pnpm install && pnpm typecheck && pnpm test && pnpm build`, expect PASS.
- [ ] **Step 4:** Covers from real screenshots; update the two GDD files.
- [ ] **Step 5:** `pnpm setup` to publish 1.1.0 locally, run `pnpm dev` and `pnpm e2e`, expect PASS. Confirm the active version of both games is 1.1.0.
