# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Reminder interval in the popup.** Choose Off, 10, 15, 20, 30, 45 or 60 minutes without opening Settings.

### Changed

- **Shorter popup.** The large grass overlay card moved to a compact row next to the per-site toggle, and the four stat cards are now one small summary. The overlay switch in the header still turns the whole extension on or off.

### Changed

- The user-facing name is now **Touch The Grass**. The repository, package names, website path and file names are unchanged.

## [0.2.0] - 2026-11-29

Grass that grows while you doomscroll, so you know when to go touch the real thing.

### Added

- **Growth modes.** New installs grow grass as you scroll. You can switch to screen time (while the browser is open) or pause growth. Existing installs keep their saved mode.
- **Growth speed** in Scroll mode: Slow (400 m), Normal (200 m) or Fast (100 m) of scrolling to full grass, or type a custom distance (10–10,000 m).
- **Scroll-distance readout.** Today's scrolled distance (in metres or kilometres) sits on the toolbox; the popup also shows the lifetime total. It resets at local midnight and can be hidden in Settings.
- **Draggable toolbox.** Drag the crate; it falls back onto the grass. Its place is remembered, and you can reset it from Settings or by double-clicking.
- Overlay **on/off** in the popup and settings (applies at once; the toolbar badge shows `OFF`). A **Disable TouchTheGrass** switch turns off the overlay, tracking, reminders and seed earning until you turn it back on.
- **Height-based mowing.** Scissors cut to the height of the stroke: a high pass leaves taller grass, a low pass cuts it short.
- Compact **seed reward card.** Rewards default to a random pick (kinds you have fewer of are a bit more likely). In choose mode you have 15 seconds; after that — or if you hit Keep browsing — we pick for you. “Always pick for me” on the card switches to random for good.

### Changed

- Doomscrolling is the main idea in the website, README, store listing and popup copy. Tagline: “Grass that grows while you doomscroll, so you know when to go touch the real thing.”
- The dedicated Garden page and its nav links are gone. You can still plant, water and tend flowers on the overlay.
- Grass, blades and flowers look the same on every tab, laid out from a stored seed. The overlay appears at the start of the page with less flash on reload.
- The landing preview is framed in a simple browser-tab silhouette.
- The popup tool row no longer shows an Esc label (Esc still puts a tool away on the page).
- The monorepo now uses Bun instead of pnpm.

### Fixed

- Mowing, pulling and planting on the active tab update in the same moment you act, instead of waiting on a storage round-trip.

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

[Unreleased]: https://github.com/screamman-ssh/TouchTheGrass/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.2.0
[0.1.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.1.0
