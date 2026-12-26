# Releasing Touch The Grass

Versioning uses **plain dotted numbers** (`X.Y.Z`) only. Browser stores reject pre-release suffixes (`-beta`, and so on). The single source of truth is the root `package.json` `version` field. `bun run release:version` copies it to every workspace package, including `apps/extension/package.json`, which WXT writes into the extension manifest.

## First release (v0.1.0)

The repository is already at **0.1.0**, with a matching changelog entry. Do **not** run `bun run release:version` for this version — that would bump to 0.1.1. Once this work is on `main`, create and push the tag only:

```powershell
cd E:\Project\TouchTheGrass
git checkout main
git pull
git tag v0.1.0
git push origin v0.1.0
```

That starts the Release workflow. Later versions use the bump command below.

## Cut a release (Windows / PowerShell)


Prerequisites: Bun 1.4+ (see the root [README](../README.md)), and a clean `main` except for changelog notes you are about to ship.

```powershell
cd E:\Project\TouchTheGrass
git checkout main
git pull

# 1. Write what changed under ## [Unreleased] in CHANGELOG.md
#    (Keep a Changelog: Added / Changed / Fixed / …)
#    Leave the heading itself in place.

# 2. Bump every package.json, move [Unreleased] into a dated version
#    section, commit `chore(release): vX.Y.Z`, and tag `vX.Y.Z`.
#    Pick one:
bun run release:version patch          # 0.1.0 → 0.1.1
bun run release:version minor          # 0.1.0 → 0.2.0
bun run release:version major          # 0.1.0 → 1.0.0
bun run release:version 0.2.0          # set an explicit X.Y.Z
bun run release:version patch --dry-run

# 3. Push the commit and the tag (this is what starts the Release workflow)
git push origin main --follow-tags
```

The script does **not** push. After the tag reaches GitHub, `.github/workflows/release.yml` will:

1. Check that the tag (`vX.Y.Z`) matches `package.json`
2. Run lint, typecheck and tests
3. Build `touchthegrass-chrome.zip` (Chrome **and** Edge sideload), `touchthegrass-firefox.zip`, and `touchthegrass-sources.zip` (for AMO)
4. Create a [GitHub Release](https://github.com/screamman-ssh/TouchTheGrass/releases) with those zips and the changelog section as notes
5. If store secrets are set, submit the new version to **Edge Add-ons** and/or **Firefox AMO** with `wxt submit`. Missing secrets are skipped, not failed.

The website download buttons point at:

`https://github.com/screamman-ssh/TouchTheGrass/releases/latest/download/<asset>`

The GitHub Pages workflow can still copy zips into `apps/web/public/downloads/` as a fallback; the landing page uses the Release assets.

## Store listings

**Chrome:** the extension is published on the [Chrome Web Store](https://chromewebstore.google.com/detail/touchthegrass/mhdmklglpfflgckmcjmhdpfmpklafhnm); new versions are uploaded there by hand for now. **Edge Add-ons and Firefox AMO** (both free) can be submitted automatically when their secrets are set. Keep attaching the Chrome-compatible zip to the GitHub Release for manual sideload in Chrome or Edge.

The first listing on each store is usually created by hand in the developer dashboard (you need a product / add-on ID before CI can upload updates). After that, a tagged release can submit the next version automatically.

The Chrome and Edge buttons on the landing page use `CHROME_WEB_STORE` in [`apps/web/src/lib/release.ts`](../apps/web/src/lib/release.ts). Set the Edge / Firefox listing URLs in the same file to reveal their store badges. Leave those `url` fields empty to keep the badges hidden.

Privacy policy URL for every listing:

**https://screamman-ssh.github.io/TouchTheGrass/privacy/**

(Source: [`PRIVACY.md`](../PRIVACY.md), built as `/privacy/` on the site.)

### Listing assets (both stores)

| Asset | Size / notes |
| --- | --- |
| Icon | **128×128** PNG already in `apps/extension/public/icon/128.png` (also 16, 32, 48, 96) |
| Screenshots | **1280×800** PNG, up to several. The overlay, toolbox and settings captures used in development are this size. |
| Promo tile | **440×280** PNG (small promotional tile; required or recommended on both stores) |
| Privacy policy | The URL above |
| Short and long description | English first; Thai can be added as a locale where the store supports it |

### Edge Add-ons (free)

1. Register a [Microsoft Partner Center](https://partner.microsoft.com/) account and open [Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge/overview). There is no listing fee.
2. Create a new extension listing, upload a first zip (`touchthegrass-chrome.zip` — the Chromium build is the one Edge uses), and fill in the assets above plus the permission justifications below.
3. After the listing exists, copy the **Product ID**, **Client ID** and **API key** from the dashboard.
4. Add repository secrets: `EDGE_PRODUCT_ID`, `EDGE_CLIENT_ID`, `EDGE_API_KEY`.
5. Later tags will run `wxt submit --edge-zip` when all three secrets are present.

### Firefox Add-ons (AMO, free)

1. Create a [Firefox Add-ons developer account](https://addons.mozilla.org/developers/). There is no listing fee.
2. The extension already declares the gecko id `touchthegrass@screamman-ssh.github.io` and `strict_min_version: 128.0`.
3. First listed upload: the Firefox zip **and** the sources zip (`touchthegrass-sources.zip`). AMO rebuilds from sources as part of review.
4. Create an API key at [AMO API credentials](https://addons.mozilla.org/developers/addon/api/key/) and add repository secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (the same pair the Pages workflow can use to sign an unlisted build).
5. Later tags will run `wxt submit` to the **listed** channel when both secrets are present.

### Chrome Web Store

The listing is live at <https://chromewebstore.google.com/detail/touchthegrass/mhdmklglpfflgckmcjmhdpfmpklafhnm>. Uploading new versions from CI is optional future work, not part of the current release workflow:

- The [Chrome Web Store](https://chrome.google.com/webstore/devconsole) developer account (one-time $5 registration fee)
- The same 128 icon, 1280×800 screenshots, 440×280 promo tile, and privacy policy URL
- Same permission justifications
- API secrets (`CHROME_EXTENSION_ID`, `CHROME_CLIENT_ID`, `CHROME_CLIENT_SECRET`, `CHROME_REFRESH_TOKEN`) and a `wxt submit --chrome-zip` step, if you add them later
- Until then, upload each new `touchthegrass-chrome.zip` in the developer dashboard. Chrome users can also sideload it from the GitHub Release (Developer mode → Load unpacked)

## Permission justifications

Use this wording (or a close paraphrase) in each store’s “why do you need this permission?” fields.

**storage**  
Saves flower plots, grass height, settings and local screen-time stats on this device only (`chrome.storage.local`). Nothing is synced to a server.

**alarms**  
Fires about every 30 seconds so the grass can grow while the browser is open, even if no Touch The Grass page is in the foreground. Gaps longer than three minutes are treated as the browser being closed, and growth pauses.

**activeTab**  
When you open the toolbar popup, the extension reads the address of that tab so it can show whether grass is on for this site and let you exclude it. The address never leaves the device.

**Access to websites (content script on pages you visit; web-accessible fonts)**  
The grass overlay and toolbox are drawn on web pages (except sites you exclude). The extension does not read or upload page content. Overlay fonts are bundled with the extension.

## Handy commands

```powershell
bun run release:version check     # every package.json is on the same X.Y.Z
bun run release:version notes     # print the changelog section for the current version
bun run zip                       # chrome + firefox + sources zips in apps\extension\.output\
```
