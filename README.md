# QA Testing Quiz

A Duolingo-style study app for QA testing types. 108 scenario-based questions
across 12 categories, arranged into a learning path you work through lesson by
lesson — and every question explains *why* the answer is right.

Built with Expo (SDK 57) / React Native, TypeScript, and Expo Router.

## What's in it

### The learning path

- **4 sections → 12 units → 48 lessons.** A unit is one testing type. Its three
  lessons ramp easy → medium → hard, then a **unit review** mixes the whole type
  back together.
- **Unlocking.** A node opens once the one before it has been cleared, so the
  path is walked in order rather than browsed.
- **Crowns.** Every lesson levels up to 3 crowns by replaying it; a unit is
  gilded when all of its lessons are maxed. 144 crowns in total.
- **Hearts.** 5 lives, one spent per wrong answer, and the lesson ends when they
  run out. One comes back every 30 minutes, or immediately for a clean round of
  practice.
- **Untimed lessons.** No clock, and a missed question is re-asked later in the
  same lesson — you cannot finish without seeing it again.
- **XP and a daily goal.** XP per lesson plus a bonus for a flawless run, against
  a goal of 10/20/30/50 XP a day.
- **A streak that tracks the goal**, not merely opening the app, and that lapses
  once a day is skipped.

### Practice and challenge

- **Mistakes deck.** Anything you miss lands here and needs two correct practice
  answers to retire. Practice never costs a heart.
- **Timed challenge.** 12 questions on the clock, scored by level
  (10/20/30 points; 25/35/45 seconds), feeding a local leaderboard.
- **Free play by type** — any category at any level, no hearts, no unlocking.

### Throughout

- **12 categories** — Smoke & Sanity, Functional, Regression, Integration,
  End-to-End, API, Exploratory, Acceptance & UAT, Performance, Accessibility,
  Security, Bugs & Triage.
- **An explanation for every question**, shown whether you were right or wrong.
- **Progress tracking** — XP, crowns, lessons cleared, hearts, streak, overall
  accuracy, accuracy per category and per level, and the questions you miss most.
- Native iOS feel: SF Symbols, haptics, spring transitions, chunky pressable
  buttons, a native tab bar, and full light/dark support.

Everything is stored on-device via `AsyncStorage`. There is no account, no
network call, and no analytics.

## Layout

```
src/
├── app/                        Expo Router routes
│   ├── _layout.tsx             Root stack + providers
│   ├── (tabs)/                 Learn · Practice · Scores · Profile
│   │   ├── index.tsx           The learning path
│   │   ├── practice.tsx        Mistakes deck, timed challenge, free play
│   │   ├── leaderboard.tsx     Saved scores
│   │   └── stats.tsx           Profile: XP, crowns, hearts, goal, accuracy
│   ├── category/[id].tsx       Level picker for one category
│   ├── lesson.tsx              A path lesson, or a practice round
│   ├── lesson-complete.tsx     Celebration, or the out-of-hearts screen
│   ├── practice-complete.tsx   Practice round summary
│   ├── quiz.tsx                The timed challenge
│   └── results.tsx             Score, misses review, save
├── components/                 Design-system primitives
├── constants/theme.ts          Colour, type, spacing, radius tokens
├── data/
│   ├── questions/              Question bank (one file per category)
│   └── path.ts                 Sections → units → lessons, derived from the bank
├── quiz/
│   ├── quiz-machine.ts         Pure run reducer (hearts, re-asks, scoring)
│   └── quiz-runner.tsx         The shared answering surface
└── store/                      Persistence + derived progress
e2e/
├── playwright/                 Web-target end-to-end specs
└── appium/                     iOS simulator specs (XCUITest)
legacy-web/                     The original HTML/CSS/JS quiz, kept for reference
```

The run engine (`src/quiz/quiz-machine.ts`), the path derivation
(`src/data/path.ts`) and the progress layer (`src/store/progress-state.ts`) are
pure functions, which is why they carry the bulk of the unit tests.

One `QuizRunner` serves lessons, practice and the timed challenge; the
differences between them live entirely in a `QuizConfig` (`timed`, `hearts`,
`requeueMistakes`).

## Setup

Requires **Node 18+**. This repo pins Node 22 via `.nvmrc`, and the machine's
global default is older, so run `nvm use` first.

```bash
nvm use
npm install
```

## Running

```bash
npm run ios     # build and run on the iOS simulator (needs CocoaPods, see below)
npm run web     # run in a browser via react-native-web
npm start       # Expo dev server
```

> **Expo Go does not work for this app.** Expo Go 57 segfaults on launch inside
> `react-native-worklets` — a Reanimated 4 incompatibility in Expo Go itself, not
> in this code. Use a development build (`npm run ios`), which is what App Store
> submission requires anyway.

### CocoaPods prerequisite

Every React Native iOS build needs CocoaPods. On this machine Ruby is 2.6, which
is too old (CocoaPods needs 3.1+), and Homebrew's directories are not
user-writable. One-time fix:

```bash
sudo chown -R $(whoami) /usr/local/bin /usr/local/share /usr/local/share/man /usr/local/share/man/man8
brew install cocoapods
```

Then:

```bash
npm run prebuild:ios
npm run ios
```

## Testing

Three layers, each covering something the others cannot.

### Unit tests — Jest

```bash
npm test
npm run test:coverage
```

158 tests over the run reducer (scoring, timeouts, hearts, re-asked misses,
double-tap guards, progress arithmetic), the progress layer (XP and daily goals,
goal-driven streaks, heart refill over time, crowns and unlocking, the mistakes
deck, accuracy selectors, corrupt-payload handling, v1 → v2 migration, leaderboard
ranking and caps), the path derivation (every category reachable, no empty
lessons, review sampling and ramp), question-bank integrity (unique ids, answer
indices in range, no duplicate choices, full difficulty coverage), and the
presentational components.

### End-to-end — Playwright

```bash
npm run test:web        # 64 specs
npm run test:web:ui     # interactive
```

Drives the app through Expo's **web target**, which runs the same screens,
router, and store as the native build. Covers the path (units, locked nodes,
unlocking, the daily goal), a lesson end to end (hearts spent, misses re-asked,
XP and crowns awarded, running out of hearts), the mistakes deck, and the timed
journey: category → level → answer → explanation → results → save score →
leaderboard → profile → reset, plus persistence across reloads and the timer.

Playwright cannot drive a native binary, so it does not cover SF Symbols,
haptics, or the native tab bar — that is the Appium layer's job.

### iOS automation — Appium / XCUITest

Runs the app as a real iOS binary in the simulator. Needs the CocoaPods step
above first.

```bash
npm run ios:pods
npm run ios:build:sim
npm run appium            # leave running in another terminal
npm run test:ios
```

`testID` in React Native becomes the iOS accessibility identifier, so the Appium
specs address elements by the same names the Playwright specs use.

Override the target device with `IOS_DEVICE="iPhone 15 Pro"`, or point at a
prebuilt artefact with `APP_PATH=/path/to/QATestingQuiz.app`.

### Everything at once

```bash
npm run test:all        # typecheck + unit + web e2e
```

## Shipping to the App Store (iOS)

1. **Apple Developer Program** membership ($99/year) — required to submit.
2. **Set your identifiers.** `app.json` uses
   `com.annemarywynter.qatestingquiz`; change `ios.bundleIdentifier` if you want
   a different one. It must match the App ID in App Store Connect.
3. **Create the app record** in App Store Connect, then put its Apple ID and your
   Team ID into `eas.json` under `submit.production.ios`.
4. **Build and submit** with EAS — no local Xcode signing needed:
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build --platform ios --profile production
   npx eas-cli@latest submit --platform ios --profile production
   ```
5. **Store assets you still need to produce:**
   - 6.7" iPhone screenshots (1290×2796), at least three. The screens worth
     showing are Practice, a revealed quiz question, and Progress.
   - Description, keywords, support URL, and a privacy policy URL.
   - App Privacy answers: the app collects **no data** — nothing leaves the
     device — so every category is "Not Collected".
   - Age rating questionnaire.

`ITSAppUsesNonExemptEncryption: false` is already set in `app.json`, which skips
the export-compliance prompt on every upload.

The app is currently **iPhone-only** (`ios.supportsTablet: false`). Setting that
to `true` enables iPad, but App Store Connect then also requires iPad
screenshots.

## Shipping to Google Play (Android)

The codebase is already cross-platform — React Native, and no iOS-only APIs
outside the `Icon` component, which degrades to blank space rather than breaking.
Two things need doing before an Android build is presentable:

1. **`app.json` needs an `android` block** — at minimum a `package` identifier
   (e.g. `com.annemarywynter.qatestingquiz`), an adaptive icon, and
   `edgeToEdgeEnabled`.
2. **Icons.** SF Symbols do not exist on Android, so every glyph in the app would
   render as empty space. `src/components/icon.tsx` is the single place to fix
   this: map each `SFSymbol` name to a Material or Lucide equivalent there and
   the whole app picks it up.

Then:

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest submit --platform android --profile production
```

Google Play also needs a **Play Console** account (one-off $25), a signing key
(EAS manages one for you), a feature graphic (1024×500), phone screenshots, and
the same privacy-policy URL and data-safety declaration as the App Store — again
all "no data collected", since nothing leaves the device.

## Notes

- `legacy-web/` holds the original four-page HTML/CSS/JS quiz this replaced. It
  is not part of the build.
- SF Symbols are iOS-only, so on the web target the icon slots render as empty
  space. That is expected and does not affect the iOS app.
