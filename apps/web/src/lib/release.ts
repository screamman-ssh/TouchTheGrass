/**
 * Site release + store-listing config (one file).
 *
 * Download links point at the latest GitHub Release assets. To show Edge / Firefox
 * store badges on the landing page, paste the listing URLs below. Leave them empty
 * to keep the badges hidden. Chrome Web Store can be added here later the same way.
 */
// apps/web/package.json stays in lockstep with the root version via bun run release:version.
import rootPkg from '../../package.json';

export const VERSION: string = rootPkg.version;

export const REPO = 'https://github.com/screamman-ssh/TouchTheGrass';

export const releaseAsset = (file: string) => `${REPO}/releases/latest/download/${file}`;

export const DOWNLOADS = {
  chromeZip: releaseAsset('touchthegrass-chrome.zip'),
  firefoxZip: releaseAsset('touchthegrass-firefox.zip'),
  sourcesZip: releaseAsset('touchthegrass-sources.zip'),
} as const;

export interface StoreListing {
  name: string;
  /** Official store listing URL. Empty = badge hidden. */
  url: string;
}

export const stores: { edge: StoreListing; firefox: StoreListing } = {
  edge: {
    name: 'Edge Add-ons',
    // e.g. 'https://microsoftedge.microsoft.com/addons/detail/touchthegrass/<id>'
    url: '',
  },
  firefox: {
    name: 'Firefox Add-ons',
    // e.g. 'https://addons.mozilla.org/firefox/addon/touchthegrass/'
    url: '',
  },
};

export const listedStores = () => Object.values(stores).filter((s) => s.url);
