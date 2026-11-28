# TouchTheGrass

A tiny pixel meadow grows along the bottom of every web page the longer you keep your browser open. Mow it with scissors, yank patches by hand, water and plant a little garden, and take a real break from the screen.

- **Free, open source (MIT), no account.** Everything stays in your browser (`chrome.storage.local`); nothing is sent to a server.
- **Browser extension** for Chrome, Edge and Firefox (Manifest V3).
- **Website** at <https://screamman-ssh.github.io/TouchTheGrass/>: landing page, plus Garden, Stats and Settings pages that read your data from the installed extension on the same device.
- English and Thai (ไทย).

## Repository layout

```
apps/
  extension/      WXT extension: background worker, grass overlay, popup, options (Garden/Stats/Settings)
  web/            Astro static site with Svelte 5 islands, deployed to GitHub Pages
  desktop/        Tauri desktop app (placeholder, not built yet)
packages/
  core/           State, growth, garden, stats and reminder rules; EN/TH messages; bridge protocol
  grass-engine/   Canvas pixel-grass renderer, blade physics, sprites, Shadow DOM overlay
  ui/             Shared Svelte components and styles (popup, garden, stats with uPlot, settings)
scripts/          make-icons.mjs; release-version.mjs (bumps X.Y.Z, changelog, tag)
```

## Setup on Windows (PowerShell)

Prerequisites:

- [Node.js 22 LTS](https://nodejs.org/) (or newer)
- Git
- Chrome or Edge, and/or Firefox 128+

```powershell
# 1. Get the code
cd E:\Project
git clone https://github.com/screamman-ssh/TouchTheGrass.git
cd E:\Project\TouchTheGrass

# 2. Enable pnpm through Corepack (ships with Node). Run once, as admin if it complains.
corepack enable
corepack prepare pnpm@10.34.6 --activate
pnpm -v

# 3. Install dependencies
pnpm install
```

### Everyday commands

| Command            | What it does                                                                     |
| ------------------ | -------------------------------------------------------------------------------- |
| `pnpm dev`         | Run the extension in dev mode (opens Chrome with it loaded, hot reload)          |
| `pnpm dev:firefox` | The same in Firefox (MV3)                                                        |
| `pnpm dev:web`     | Run the website at <http://localhost:4321/TouchTheGrass/>                        |
| `pnpm build`       | Build the Chrome/Edge extension and the website                                  |
| `pnpm build:ext`   | Build the extension for Chrome/Edge **and** Firefox                              |
| `pnpm zip`         | Make `touchthegrass-chrome.zip` and `touchthegrass-firefox.zip` in `apps\extension\.output\` |
| `pnpm lint`        | ESLint + Prettier check                                                          |
| `pnpm format`      | Auto-format everything with Prettier                                             |
| `pnpm test`        | Vitest unit tests                                                                |
| `pnpm typecheck`   | TypeScript / svelte-check                                                        |
| `pnpm release:version patch` | Bump every package to the next patch (or `minor` / `major` / `X.Y.Z`), update CHANGELOG.md, commit and tag. Does not push. See [docs/RELEASING.md](docs/RELEASING.md). |

### Load the extension unpacked

Build first (`pnpm build:ext`), then:

- **Chrome / Edge:** open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, click **Load unpacked** and pick `E:\Project\TouchTheGrass\apps\extension\.output\chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick any file inside `E:\Project\TouchTheGrass\apps\extension\.output\firefox-mv3` (for example `manifest.json`). Temporary add-ons are removed when Firefox restarts.

Pin the extension, open any normal web page and keep browsing: the grass grows at the bottom. Click the crate in the bottom-left corner for tools and seeds.

## How it works (short)

- The **background service worker** is the only writer of state. An alarm ticks every 30 s; growth only counts while the browser is open (gaps longer than 3 minutes count as closed or asleep, and the grass freezes).
- Grass reaches full cover after the "time to full cover" setting (default 40 minutes of open browser time). Cutting 20% of it or 15 s of care counts as a **break** and earns a seed.
- **Garden:** 12 plots. A flower moves up one stage per 8 hours away. Water once a day: 1 day missed = thirsty, 2 = wilted, 3 = lost (the plot frees up).
- The **website** talks to the extension with `window.postMessage` (protocol v1). The extension's bridge script only runs on `https://screamman-ssh.github.io/TouchTheGrass/*`, and only a short allow-list of actions is accepted.

## Deploying the website (GitHub Pages)

1. Push to `main`.
2. In the GitHub repo open **Settings → Pages** and set **Source: GitHub Actions** (one time).
3. The `Deploy website` workflow builds the site (and may still copy zips into `apps/web/public/downloads/` as a fallback). The landing page install buttons point at the **latest GitHub Release** assets.

The `CI` workflow runs lint, typecheck, tests and both builds on every push and PR, and uploads the Chrome and Firefox zips as artifacts.

## Releases and stores

Tagged versions (`vX.Y.Z`) are cut with `pnpm release:version` and published as GitHub Releases (Chrome zip for sideload, Firefox zip, and an AMO sources zip). Optional automatic submit to **Edge Add-ons** and **Firefox AMO** is documented in [docs/RELEASING.md](docs/RELEASING.md). A Chrome Web Store listing is a possible later addition, not part of the current workflow.

The privacy policy lives in [PRIVACY.md](PRIVACY.md) and is served at <https://screamman-ssh.github.io/TouchTheGrass/privacy/>.

## Not in v1

- Desktop app (Tauri), a Chrome Web Store listing, a keyboard-only care mode.

## License

[MIT](LICENSE) © 2026 screamman-ssh
