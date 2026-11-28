import { isExcluded, isOfficialPage, type TtgState } from '@ttg/core';
import { mountOverlay, type OverlayController } from '@ttg/grass-engine';
import ttgCss from '@ttg/ui/styles/ttg.css?raw';
import overlayCss from '@ttg/ui/styles/overlay.css?raw';
import { dispatch, getState, onStateChange } from '@/lib/messaging';
import { stateFromChanges } from '@/lib/store';

/** Fonts are declared on the page (Shadow DOM cannot declare @font-face) under TTG-prefixed names,
 * so they never collide with the page's own fonts. */
const FONTS: [string, string, string][] = [
  ['TTG Pixelify', 'PixelifySans.ttf', '400 700'],
  ['TTG Nunito', 'Nunito.ttf', '200 1000'],
  ['TTG Sarabun', 'Sarabun-Regular.ttf', '400'],
  ['TTG Sarabun', 'Sarabun-SemiBold.ttf', '600'],
  ['TTG Sarabun', 'Sarabun-Bold.ttf', '700 900'],
];

function injectFonts() {
  if (document.getElementById('ttg-fonts')) return;
  const style = document.createElement('style');
  style.id = 'ttg-fonts';
  style.textContent = FONTS.map(
    ([family, file, weight]) =>
      `@font-face{font-family:'${family}';src:url('${browser.runtime.getURL(`/fonts/${file}` as '/')}') format('truetype');font-weight:${weight};font-display:swap;}`,
  ).join('');
  (document.head ?? document.documentElement).appendChild(style);
}

function shadowCss(): string {
  return (ttgCss + '\n' + overlayCss)
    .replace(/@font-face\s*{[^}]*}/g, '')
    .replace(/'Pixelify Sans'/g, "'TTG Pixelify'")
    .replace(/'Nunito'/g, "'TTG Nunito'")
    .replace(/'Sarabun'/g, "'TTG Sarabun'");
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  async main(ctx) {
    if (window.top !== window) return;
    // The official web app is the garden itself — no overlay there.
    if (isOfficialPage(location.origin, location.pathname)) return;
    let state: TtgState;
    try {
      state = await getState();
    } catch {
      return; // extension context gone (reloaded / updated)
    }
    let overlay: OverlayController | null = null;
    const css = shadowCss();

    const visible = (s: TtgState) => s.settings.overlayEnabled && !isExcluded(s.settings, location.hostname);
    function sync() {
      if (visible(state)) {
        if (!overlay) {
          injectFonts();
          overlay = mountOverlay({
            css,
            state,
            onAction: (a) => {
              dispatch(a).catch(() => {});
            },
            openGarden: () => window.open(browser.runtime.getURL('/options.html#garden'), '_blank'),
          });
        } else overlay.update(state);
      } else if (overlay) {
        overlay.destroy();
        overlay = null;
      }
    }

    const off = onStateChange((changes) => {
      state = stateFromChanges(state, changes);
      sync();
    });
    // Catch up after the tab was hidden for a while.
    const onVis = () => {
      if (!document.hidden)
        getState()
          .then((s) => {
            state = s;
            sync();
          })
          .catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    ctx.onInvalidated(() => {
      off();
      document.removeEventListener('visibilitychange', onVis);
      overlay?.destroy();
      overlay = null;
    });
    sync();
  },
});
