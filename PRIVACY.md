# Privacy policy

**Touch The Grass** is a browser extension and a static website. This policy describes what the extension and the site do with data. Last updated 27 December 2026.

## Short version

**Everything stays on your device.** There is no account, no analytics, no advertising, and no server that receives your meadow animals, your stats, or the pages you visit.

## What is stored, and where

The extension keeps its data in the browser’s local extension storage (`chrome.storage.local` / the Firefox equivalent) on this device only:

- Grass height, meadow animals, eggs and settings (including language, excluded sites, growth speed and sway speed)
- Daily screen-time rollups (browser-open minutes, breaks, eggs earned) for a limited window (42 days)
- Reminder state

The official website ([Touch The Grass on GitHub Pages](https://screamman-ssh.github.io/TouchTheGrass/)) does not have its own database. Stats and Settings pages on the site read that same local data from the extension on this device, through `window.postMessage`, and only on the official site origin. If the extension is not installed, those pages show an install prompt and store nothing about you.

Uninstalling the extension removes this data from the browser.

## What is not collected

Touch The Grass does not:

- Create or require an account
- Sync data to a remote server, cloud backup, or other device
- Use cookies, advertising identifiers, or third-party analytics
- Sell, rent, or share personal data (there is no personal data leaving the device to share)
- Read the contents of the web pages you visit in order to send them anywhere

## Why the extension needs certain access

These are the permissions declared in the extension manifest, and why they exist:

- **storage** — to save your meadow animals, eggs, grass, settings and stats on this device.
- **alarms** — to tick about every 30 seconds so the grass can grow while the browser is open, even if no Touch The Grass page is in the foreground.
- **activeTab** — so the toolbar popup can see the address of the tab you opened it from, and offer to pause grass on that site. The address is not sent off the device.
- **Access to web pages** (the overlay content script may run on sites you visit, except ones you exclude) — only to draw the grass overlay and toolbox on the page. The extension does not scrape or upload page content. Fonts used by the overlay are bundled with the extension and listed as web-accessible resources.

## The website

The project site is a static site hosted on GitHub Pages. GitHub may record ordinary web-server logs (such as IP addresses) as part of hosting; that is outside this extension’s control and is described in [GitHub’s privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement). The site itself does not add tracking scripts.

Install links point at the [Chrome Web Store](https://chromewebstore.google.com/detail/touchthegrass/mhdmklglpfflgckmcjmhdpfmpklafhnm) or at [GitHub Releases](https://github.com/screamman-ssh/TouchTheGrass/releases) for the extension zip files.

## Children

Touch The Grass does not knowingly collect personal information from anyone, including children.

## Changes

If this policy changes, the new text will be published at the same URL and the date at the top will be updated.

## Contact

Questions and requests can be opened as issues on [the GitHub repository](https://github.com/screamman-ssh/TouchTheGrass).
