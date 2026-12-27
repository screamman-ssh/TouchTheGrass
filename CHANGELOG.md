# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.0] - 2026-12-27

### Added

- **Natural meadow patches.** Grass grows in denser tufts, lighter areas and small clearings, and wildflowers grow in loose clusters.
- **More plant species.** The meadow now includes fescue, foxtail, wild oats, sedge, reeds, ferns and moss. Seven new wildflowers (tulip, bluebell, dandelion, buttercup, violet, sunflower and wild lily) join the seven existing ones, each with its own pixel shape.
- **Natural spreading and regrowth.** Wild plants gradually spread to nearby patches, and mowed or pulled grass regrows with a new local mix of plants.
- **Animal eggs.** Taking a break rewards an egg that you can choose or let the extension pick. Place it in the meadow to hatch one of seven tiny pixel animals: frog, chicken, duckling, rabbit, turtle, snail or hedgehog. Up to 24 animals can live in the meadow, some behind the long grass and some in front of it.
- **Animal and grass interactions.** Animals part the grass as they pass and occasionally nibble grass tips, peck at the ground, or visit flowers. Nearby animals move away or hide briefly when grass is cut or pulled.
- **Animal removal.** Use **Remove** under **In meadow** in the Toolbox and confirm to permanently remove an animal or a placed egg. The hand still turns an animal back into an egg of the same species.

### Changed

- **Existing seeds and planted flowers** automatically convert one-to-one into unplaced animal eggs.
- **Store summary and description.** The extension summary (English and Thai), the website hero text and the README intro now lead with the varied meadow of grasses, ferns and wildflowers, and the tiny animals that hatch from eggs.
- **Popup tools.** Removed the Tool selection section from the toolbar popup. Tools are selected in the on-page Toolbox; Tool size remains in the popup.

### Removed

- Seeded flowers and the watering can. Natural grass, wildflowers, bees, scissors, hand and break reminders remain.

### Fixed

- **Meadow performance and animation speed.** Fixed duplicate animation loops that caused lag. Animals and grass now animate at a consistent speed across screen refresh rates, and scrolling no longer rebuilds the meadow unnecessarily.
- **Close icons.** The Toolbox, notification cards, and excluded-site list now use the same pixel cross, which does not depend on installed fonts.

## [0.3.0] - 2026-12-26

### Added

- **Tool size** setting for the tool cursors: Small (32 px), **Medium (64 px, the new default)**, Large (96 px) or XL (128 px). Every option is a whole-pixel scale, so the pixel art stays sharp. Hotspots scale with the size, and a change resizes the cursor right away in every open tab. Find it under the tool picker in the popup and on the Settings page (English and Thai).
- **Reminder interval (min)** picker in the popup: Off, 10, 15, 20, 30, 45 or 60 minutes. Picking a number turns reminders on and sets the interval; Off turns them off.
- The website now links to the live **Chrome Web Store** listing. The Chrome and Edge buttons both install from the Chrome Web Store, and manual `.zip` sideload steps stay available as a note.

### Changed

- **32×32 pixel-art tool icons.** The scissors (wooden garden shears), hand, watering can and cursor are redrawn at 32×32 with new animations.
- **Watering can pouring.** Holding the can tilts it and pours, and the falling droplets keep animating while you hold. Releasing plays the tilt back to the upright can.
- **Hand grabbing.** The hand now curls into a closed fist to grab and lifts as it pulls.
- **Cleaner, more compact popup.** The large Grass overlay card is now a compact row above "Grass on this site", the four stat cards are one small summary, and the scroll comparison line is gone.
- The user-facing name is now **Touch The Grass**. The repository, package names, website path and file names are unchanged.

### Fixed

- Scissors no longer feel delayed or snap back on after you switch tools.
- Tools no longer get stuck cutting, pouring or pulling after a cancelled drag, a lost pointer or a window switch.
- One press of Escape now puts the active tool away, even while the toolbox is open or mid-stroke.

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

[Unreleased]: https://github.com/screamman-ssh/TouchTheGrass/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.4.0
[0.3.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.3.0
[0.2.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.2.0
[0.1.0]: https://github.com/screamman-ssh/TouchTheGrass/releases/tag/v0.1.0
