# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- The in-page toolbox is clearer (solid pixel frame, opaque background, larger tool tiles and a stronger active highlight) and can be dragged along the grass by a grip handle. Its position is stored as a viewport-width fraction, clamped to the ground band, and can be reset from Settings or by double-clicking the grip.

- A clearly visible on/off switch for the grass overlay in the popup and settings. The change applies to open tabs immediately, without a reload. The toolbar badge shows `OFF` when the overlay is disabled.
- Scissors now cut each swath of grass to the height of the stroke: a high pass leaves taller grass, a low pass cuts it short, and blades already shorter than the cut are left alone. They regrow from that height.

### Changed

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
