# QA Testing Quiz

An iOS study app for QA testing types. 108 scenario-based questions across 12
categories, each at three difficulty levels, and every question explains *why*
the answer is right.

Built with Expo (SDK 57) / React Native, TypeScript, and Expo Router.

## What's in it

- **12 categories** — Smoke & Sanity, Functional, Regression, Integration,
  End-to-End, API, Exploratory, Acceptance & UAT, Performance, Accessibility,
  Security, Bugs & Triage.
- **Three levels per category** — easy, medium, hard. Longer clocks and more
  points as difficulty rises (10/20/30 points; 25/35/45 seconds).
- **An explanation for every question**, shown whether you were right or wrong.
- **Mixed quiz** — 12 questions drawn from every category, ramping easy → hard.
- **All-levels run** — a category's full 9 questions in one sitting.
- **Progress tracking** — overall accuracy, accuracy per category and per level,
  quizzes completed, day streak, and the questions you miss most.
- **Local leaderboard** — saved scores, ranked, on the device.
- Native iOS feel: SF Symbols, haptics, spring transitions, a native tab bar,
  and full light/dark support.

Everything is stored on-device via `AsyncStorage`. There is no account, no
network call, and no analytics.

## Layout

```
src/
├── app/                    Expo Router routes
│   ├── _layout.tsx         Root stack + providers
│   ├── (tabs)/             Practice · Progress · Scores
│   ├── category/[id].tsx   Level picker for one category
│   ├── quiz.tsx            The quiz itself
│   └── results.tsx         Score, misses review, save
├── components/             Design-system primitives
├── constants/theme.ts      Colour, type, spacing, radius tokens
├── data/                   Question bank (one file per category)
├── quiz/quiz-machine.ts    Pure quiz reducer
└── store/                  Persistence + derived stats
e2e/
├── playwright/             Web-target end-to-end specs
└── appium/                 iOS simulator specs (XCUITest)
legacy-web/                 The original HTML/CSS/JS quiz, kept for reference
```

The quiz engine (`src/quiz/quiz-machine.ts`) and the stats layer
(`src/store/progress-state.ts`) are pure functions, which is why they carry the
bulk of the unit tests.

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

77 tests over the quiz reducer (scoring, timeouts, double-tap guards, advancing),
the persistence layer (streak arithmetic, accuracy selectors, corrupt-payload
handling, leaderboard ranking and caps), question-bank integrity (unique ids,
answer indices in range, no duplicate choices, full difficulty coverage), and the
presentational components.

### End-to-end — Playwright

```bash
npm run test:web        # 36 specs
npm run test:web:ui     # interactive
```

Drives the app through Expo's **web target**, which runs the same screens,
router, and store as the native build. Covers the full journey: category → level
→ answer → explanation → results → save score → leaderboard → stats → reset,
plus persistence across reloads and the per-question timer.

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

## Shipping to the App Store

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

## Notes

- `legacy-web/` holds the original four-page HTML/CSS/JS quiz this replaced. It
  is not part of the build.
- SF Symbols are iOS-only, so on the web target the icon slots render as empty
  space. That is expected and does not affect the iOS app.
