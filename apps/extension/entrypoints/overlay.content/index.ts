import { isExcluded, isOfficialPage, normalize, reduce, tick, type TtgState } from '@ttg/core';
import { mountOverlay, type OverlayController } from '@ttg/grass-engine';
import ttgCss from '@ttg/ui/styles/ttg.css?raw';
import overlayCss from '@ttg/ui/styles/overlay.css?raw';
import { dispatch, onStateChange } from '@/lib/messaging';
import { READ_KEYS, stateFromChanges } from '@/lib/store';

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

function whenDocumentElement(): Promise<void> {
  if (document.documentElement) return Promise.resolve();
  return new Promise((resolve) => {
    const mo = new MutationObserver(() => {
      if (document.documentElement) {
        mo.disconnect();
        resolve();
      }
    });
    mo.observe(document, { childList: true });
  });
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_start',
  async main(ctx) {
    if (window.top !== window) return;
    // The official web app is the garden itself — no overlay there.
    if (isOfficialPage(location.origin, location.pathname)) return;
    await whenDocumentElement();

    let state: TtgState;
    try {
      // Read storage directly (one round-trip) and apply tick locally so the first
      // frame matches every other tab. Avoid going through the background first.
      const raw = (await browser.storage.local.get<Record<string, unknown>>([
        ...READ_KEYS,
      ])) as Partial<TtgState>;
      const lang = browser.i18n?.getUILanguage?.() ?? undefined;
      state = tick(normalize(raw, Date.now(), lang), Date.now());
    } catch {
      return; // extension context gone (reloaded / updated)
    }
    let overlay: OverlayController | null = null;
    const css = shadowCss();

    const visible = (s: TtgState) =>
      s.settings.extensionEnabled && s.settings.overlayEnabled && !isExcluded(s.settings, location.hostname);
    function sync() {
      if (visible(state)) {
        if (!overlay) {
          injectFonts();
          overlay = mountOverlay({
            css,
            state,
            onAction: (a) => {
              // Persist in the background; the overlay already applied the
              // gesture locally and does not wait on this round-trip.
              state = reduce(state, a, Date.now());
              dispatch(a).catch(() => {});
            },
          });
        } else overlay.update(state);
      } else if (overlay) {
        overlay.destroy();
        overlay = null;
      }
    }

    let changeTimer = 0;
    let pendingChanges: Record<string, { newValue?: unknown }> = {};
    const off = onStateChange((changes) => {
      pendingChanges = { ...pendingChanges, ...changes };
      if (changeTimer) return;
      changeTimer = window.setTimeout(() => {
        changeTimer = 0;
        const batch = pendingChanges;
        pendingChanges = {};
        state = tick(stateFromChanges(state, batch), Date.now());
        const keys = Object.keys(batch);
        const live = overlay;
        const odoOnly =
          live && visible(state) && keys.length > 0 && keys.every((k) => k === 'statsDaily' || k === 'meta');
        if (odoOnly) {
          live.updateOdometer(state);
          return;
        }
        sync();
      }, 50);
    });

    // Catch up after the tab was hidden for a while.
    const onVis = () => {
      if (document.hidden) return;
      browser.storage.local
        .get<Record<string, unknown>>([...READ_KEYS])
        .then((raw) => {
          state = tick(normalize(raw as Partial<TtgState>, Date.now()), Date.now());
          sync();
        })
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);

    // Scroll distance (and, in scrolling mode, grass growth): send accumulated |delta|.
    let scrollAcc = 0;
    let scrollH = innerHeight || 800;
    let lastScrollY = window.scrollY || 0;
    let wheelAt = 0;
    let scrollTimer = 0;
    function flushScroll() {
      scrollTimer = 0;
      const dy = scrollAcc;
      const h = scrollH;
      scrollAcc = 0;
      if (!(dy > 2) || !state.settings.extensionEnabled) return;
      dispatch({ type: 'scroll', dy, screenH: Math.max(1, h) }).catch(() => {});
    }
    function accScroll(dy: number) {
      scrollAcc += Math.abs(dy);
      scrollH = innerHeight || scrollH;
      if (!scrollTimer) scrollTimer = window.setTimeout(flushScroll, 100);
    }
    const onWheel = (e: WheelEvent) => {
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= innerHeight || 800;
      wheelAt = performance.now();
      accScroll(dy);
    };
    const onScroll = () => {
      const y = window.scrollY || 0;
      const dy = y - lastScrollY;
      lastScrollY = y;
      // Wheel already counted this motion.
      if (performance.now() - wheelAt < 80) return;
      accScroll(dy);
    };
    addEventListener('wheel', onWheel, { passive: true, capture: true });
    addEventListener('scroll', onScroll, { passive: true });

    ctx.onInvalidated(() => {
      off();
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('wheel', onWheel, { capture: true } as EventListenerOptions);
      removeEventListener('scroll', onScroll);
      if (changeTimer) clearTimeout(changeTimer);
      if (scrollTimer) clearTimeout(scrollTimer);
      overlay?.destroy();
      overlay = null;
    });
    sync();
  },
});
