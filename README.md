# DeadHex

A standalone hex-grid detective mystery about managing credibility, alertness, and evidence.

This repository is the standalone edition extracted from the Micro Colony multi-game portal. It is fully client-side and mobile-friendly.

## Run locally

Use Node.js 22.12 or newer and pnpm 10.4.1, the package manager version pinned in `package.json`. The game runs in a modern browser; sound uses Web Audio and vibration depends on device support.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite, normally `http://localhost:3000`.

## Play

Select an unexplored hex to uncover clues, evidence, suspects, or hazards. Drag the empty board area to pan. Each explored hex spends a turn and can change credibility and alertness. The case ends if credibility reaches zero, alertness reaches 100, or the turn limit expires.

Use **Accuse** after discovering a suspect, then choose a name. A correct accusation solves the case; a wrong one costs 25 credibility. A solution hex can also appear after collecting at least three pieces of evidence and taking eight turns. Select **New Case** to restart. Winning scores can update the local record.

The first visit offers sound, haptic, and visual cue preferences. The speaker, wave, and eye controls in the header remain available during play. See [accessibility](ACCESSIBILITY.md), [feedback](FEEDBACK.md), [onboarding](ONBOARDING.md), and [preference storage](PREFERENCES.md) for details.

## Demo

Open `http://localhost:3000/?demo` to skip onboarding and start deterministic automated exploration. Autopilot selects a hex every 850 milliseconds until the case ends. Controls remain interactive, so manual actions can change playback. Reload to start the same seeded opening again; remove `?demo` to return to manual play. Demo wins use the same local score record as manual play.

## Validate

```bash
pnpm check
pnpm build
```

There is no test script in this repository.

## Build and host

`pnpm build` writes the browser app to `dist/public` and the optional Express server to `dist/index.js`. To preview the browser build locally:

```bash
pnpm preview
```

For static hosting, publish the contents of `dist/public` at the site's root. Gameplay requires no backend or environment variables. The page requests Google Fonts; system font fallbacks remain available if those requests fail. Hosting under a URL subdirectory requires a Vite base-path configuration.

To serve the build with the included Node server and installed dependencies:

```bash
pnpm start
```

The server uses port 3000 unless `PORT` is set.

## Current limits

This edition contains only DeadHex. Cases are generated locally, challenges resolve randomly, and there are no accounts or saved in-progress cases. Preferences and the best winning score stay in this browser's local storage rather than syncing between devices. Sound may require a user gesture, and vibration is unavailable in some browsers.

## Technology

React, TypeScript, Vite, and Tailwind CSS. DeadHex draws its board with HTML and CSS.

## License

My original project code is available under the [MIT License](LICENSE).

The retained template UI components in `client/src/components/ui` are adapted from shadcn/ui and wrap third-party Radix UI and Sonner components. I include shadcn/ui's copyright and full MIT permission notice in [the UI license](client/src/components/ui/LICENSE). Third-party code and installed packages remain subject to their upstream licenses.
