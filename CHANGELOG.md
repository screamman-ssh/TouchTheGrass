# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- A Custom growth-speed option: type any number of metres to full grass (integers, 10–10,000 m). Invalid or empty input keeps the last valid value.
- A Growth speed setting in Scroll mode: Slow / Normal [Default] / Fast, described as 800 m / 400 m / 200 m of scrolling to full grass. Existing installs that have no saved speed get Normal.
- A scroll-distance odometer (CSS pixels, shown as metres or kilometres) for how far you have doomscrolled. Today's total is on the toolbox and in the popup (with the lifetime total). It resets at local midnight, is counted in every growth mode, and the on-page readout can be hidden in Settings.
- The in-page toolbox can be dragged anywhere on the page. On release it falls back onto the grass with a small bounce (or snaps down if you prefer reduced motion). Its horizontal place is stored; it always rests on the grass, and can be reset from Settings or by double-clicking the crate.
- A growth-mode setting: scrolling (the default for new installs; about 80 screen-heights to full cover), screen time, or paused (grass stays put; flowers still need watering on the same daily schedule). Existing users keep their saved mode.
- Reward seeds default to a random pick (kinds you have fewer of are a bit more likely), with a short “+1 Daisy seed” card. Switch to a one-tap chooser in Settings; the card also has “Surprise me” and “Always pick for me”.
- The landing-page preview is framed in a small pixel-art browser window with a plain tab silhouette on the top bar.

- A clearly visible on/off switch for the grass overlay in the popup and settings. The change applies to open tabs immediately, without a reload. The toolbar badge shows `OFF` when the overlay is disabled.
- Scissors now cut each swath of grass to the height of the stroke: a high pass leaves taller grass, a low pass cuts it short, and blades already shorter than the cut are left alone. They regrow from that height.

### Fixed

- Mowing, pulling and planting on the active tab now update the overlay in the same pointer event. Cuts used to appear only after the background wrote storage and `storage.onChanged` echoed back (plus a short throttle), and a stale echo could overwrite a stroke that was already applied locally.

### Changed

- Removed the [Default] labels from the popup and settings segmented controls (Grass grows and Growth speed) so the buttons have more room.
- Scroll growth presets are now Slow 400 m, Normal [Default] 200 m, and Fast 100 m to full grass. Saved preset names are kept, so an existing Normal setting now uses 200 m.
- Scroll growth is much slower and is measured in metres scrolled, not viewport-heights. The old rate was 80 screen-heights to full cover (about 17 m in an 800 px-tall window, or 23 m at 1080 px). The new Normal default is 400 m.
- Doomscrolling is now the main idea: new installs default to scroll growth, the popup lists Scroll first (marked [Default]), and the website, README, store listing and popup copy drop the old “give your eyes a moment away from the screen” framing. Tagline: “Grass that grows while you doomscroll, so you know when to go touch the real thing.” The landing preview shows the scroll-distance readout next to the toolbox.
- The seed reward card is smaller (compact icon, tighter padding, icon-only flower tiles). In choose mode a 15-second countdown runs while the tab is visible; if it runs out — or you hit Keep browsing — we pick a flower for you the same weighted-random way, show a short “+1 Daisy seed” card, and close. The dismiss control is a drawn × (the old character often rendered as an empty square).
- The landing preview's browser chrome is a single empty tab shape (no window dots, favicon, title, close or address bar).
- Grass, blades and flowers are laid out from a stored seed and world-x anchored to the left edge of the screen (10 CSS px per stored column), so every tab and reload shows the same meadow. The overlay mounts at `document_start` and draws the first frame from cached storage with no fade-in.
- The popup tool row no longer shows an Esc label (the Esc key still puts a tool away on the page).
- Switched the monorepo package manager from pnpm to Bun.
- Removed the dedicated Garden page, nav links and "Open garden" entry points. Flower seeding on the overlay (seeds, plots, watering can) is unchanged.
- Stopped promoting the project as open source or MIT-licensed on the website, popup and store listing copy. The `LICENSE` file and `package.json` license field remain.

## [0.1.0] - 2026-11-28

First public release of TouchTheGrass: a Manifest V3 extension (Chrome, Edge, Firefox) and a static website that reads your garden, stats and settings from the extension on the same device. There is no account and nothing leaves the browser.

### Added

- Pixel grass overlay that grows while the browser is open and freezes while it is closed or asleep.
- Toolbox with scissors, hand and watering can, plus a 12-plot garden, reminders, break rewards and seeds.
- English and Thai UI, popup, options pages (Garden / Stats / Settings) and a GitHub Pages site with a landing page plus synced Garden, Stats and Settings views.
- **Sway speed** setting (Off / Calm / Gentle / Breezy). Gentle is the default: slower and softer than the original wind. `prefers-reduced-motion` still keeps the meadow still.
- Per-blade growth: each blade has a deterministic delay and rate so tufts lead or lag instead of rising as a flat carpet, including after a mow or pull. Average coverage still follows the core growth model.
- Release tooling: `pnpm release:version`, this changelog, and a GitHub Release workflow that attaches Chrome and Firefox zips. Optional publish to Edge Add-ons and Firefox AMO when store secrets are set.

### Changed

- Removed the Free / Open source / No account badges from the landing hero.
- Hid the Garden / Stats / Settings header nav on the landing page (those links stay on the app pages).

[Unreleased]: https://github.com/screamman-ssh/TouchTheGrass/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.1.0
