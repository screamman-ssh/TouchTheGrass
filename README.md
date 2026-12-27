# Touch The Grass

A varied pixel meadow of grasses, ferns, reeds and wildflowers grows along the bottom of every web page as you doomscroll, and tiny animals hatch from eggs to wander through it, so you know when to go touch the real thing. Mow it with scissors and yank patches by hand. A small readout tracks how far you have scrolled today.

- **Free, no account.** Everything stays in your browser (`chrome.storage.local`); nothing is sent to a server.
- **Browser extension** for Chrome, Edge and Firefox (Manifest V3).
- **Website** at <https://screamman-ssh.github.io/TouchTheGrass/>: landing page, plus Stats and Settings pages that read your data from the installed extension on the same device.
- English and Thai (ไทย).

## Repository layout

```
apps/
  extension/      WXT extension: background worker, grass overlay, popup, options (Stats/Settings)
  web/            Astro static site with Svelte 5 islands, deployed to GitHub Pages
  desktop/        Tauri desktop app (placeholder, not built yet)
packages/
  core/           State, growth, meadow animals & eggs, stats and reminder rules; EN/TH messages; bridge protocol
  grass-engine/   Canvas pixel-grass renderer, blade physics, sprites, Shadow DOM overlay
  ui/             Shared Svelte components and styles (popup, stats with uPlot, settings)
scripts/          make-icons.mjs; release-version.mjs (bumps X.Y.Z, changelog, tag)
```

## Setup on Windows

Prerequisites:

- [Bun](https://bun.sh/) 1.4 or newer
- Git
- Chrome or Edge, and/or Firefox 128+

Node.js is not required. Install Bun from Command Prompt or PowerShell with:

```bat
powershell -c "irm bun.sh/install.ps1 | iex"
```

Then close and reopen the terminal so `bun` is on your PATH (`bun -v` should print a version).

```bat
cd /d E:\Project
git clone https://github.com/screamman-ssh/TouchTheGrass.git
cd /d E:\Project\TouchTheGrass
bun install
```

### Everyday commands

Use `bun run test` (not `bun test`) so Vitest runs, not Bun's built-in test runner.

| Command            | What it does                                                                     |
| ------------------ | -------------------------------------------------------------------------------- |
| `bun run dev`         | Run the extension in dev mode (opens Chrome with it loaded, hot reload)          |
| `bun run dev:firefox` | The same in Firefox (MV3)                                                        |
| `bun run dev:web`     | Run the website at <http://localhost:4321/TouchTheGrass/>                        |
| `bun run build`       | Build the Chrome/Edge extension and the website                                  |
| `bun run build:ext`   | Build the extension for Chrome/Edge **and** Firefox                              |
| `bun run zip`         | Make `touchthegrass-chrome.zip` and `touchthegrass-firefox.zip` in `apps\extension\.output\` |
| `bun run lint`        | ESLint + Prettier check                                                          |
| `bun run format`      | Auto-format everything with Prettier                                             |
| `bun run test`        | Vitest unit tests                                                                |
| `bun run typecheck`   | TypeScript / svelte-check                                                        |
| `bun run release:version patch` | Bump every package to the next patch (or `minor` / `major` / `X.Y.Z`), update CHANGELOG.md, commit and tag. Does not push. See [docs/RELEASING.md](docs/RELEASING.md). |

### Load the extension unpacked

Build first (`bun run build:ext`), then:

- **Chrome / Edge:** open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, click **Load unpacked** and pick `E:\Project\TouchTheGrass\apps\extension\.output\chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick any file inside `E:\Project\TouchTheGrass\apps\extension\.output\firefox-mv3` (for example `manifest.json`). Temporary add-ons are removed when Firefox restarts.

Pin the extension, open any normal web page and start scrolling: the grass grows at the bottom, and a small readout on the toolbox shows today's scroll distance. Click the crate in the bottom-left corner to choose Off, Scissors, or Hand, and to place eggs. The toolbar popup lets you change the tool size.

## How it works (short)

- The **background service worker** is the only writer of state. An alarm ticks every 30 s. New installs grow grass as you scroll (200 m to full cover at the default Normal speed; Slow is 400 m, Fast is 100 m, or a custom number of metres). Screen time (open-browser minutes, default 40 minutes to full cover) and paused remain options; existing users keep their saved mode. Gaps longer than 3 minutes count as closed or asleep, and screen-time growth freezes.
- **Scroll distance** is counted in every mode, across tabs, and shown in metres (or kilometres). Today's total resets at local midnight; a lifetime total is kept. You can hide the on-page readout in Settings.
- Cutting 20% of the grass or 15 s of care counts as a **break** and earns an egg.
- **Animals:** Seven tiny meadow animals (frog, chicken, duckling, rabbit, turtle, snail, hedgehog). Place an egg in the meadow and it wobbles and hatches into a wandering pixel animal that persists across reloads (up to 24 at a time). Each animal randomly wanders either behind or in front of the long grass and keeps that layer across reloads. Animals part the grass as they pass, and occasionally nibble grass tips, peck at the ground, or visit flowers. Nearby cutting or pulling makes them move away or hide briefly. Click an animal with the hand tool to return it to an unplaced egg without disturbing the grass underneath; scissors leave animals alone.
- The **website** talks to the extension with `window.postMessage` (protocol v1). The extension's bridge script only runs on `https://screamman-ssh.github.io/TouchTheGrass/*`, and only a short allow-list of actions is accepted.

## Deploying the website (GitHub Pages)

1. Push to `main`.
2. In the GitHub repo open **Settings → Pages** and set **Source: GitHub Actions** (one time).
3. The `Deploy website` workflow builds the site (and may still copy zips into `apps/web/public/downloads/` as a fallback). The landing page Chrome and Edge buttons point at the [Chrome Web Store listing](https://chromewebstore.google.com/detail/touchthegrass/mhdmklglpfflgckmcjmhdpfmpklafhnm) (Edge can install from it after allowing extensions from other stores); the secondary Chrome & Edge (.zip) and Firefox (.zip) buttons point at the **latest GitHub Release** assets for manual sideload.

The `CI` workflow runs lint, typecheck, tests and both builds on every push and PR, and uploads the Chrome and Firefox zips as artifacts.

## Releases and stores

Tagged versions (`vX.Y.Z`) are cut with `bun run release:version` and published as GitHub Releases (Chrome zip for sideload, Firefox zip, and an AMO sources zip). Optional automatic submit to **Edge Add-ons** and **Firefox AMO** is documented in [docs/RELEASING.md](docs/RELEASING.md). The extension is published on the [Chrome Web Store](https://chromewebstore.google.com/detail/touchthegrass/mhdmklglpfflgckmcjmhdpfmpklafhnm).

The privacy policy lives in [PRIVACY.md](PRIVACY.md) and is served at <https://screamman-ssh.github.io/TouchTheGrass/privacy/>.

## Not in v1

- Desktop app (Tauri), a keyboard-only care mode.

## License

[MIT](LICENSE) © 2026 screamman-ssh
