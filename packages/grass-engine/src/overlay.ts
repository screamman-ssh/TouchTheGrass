/**
 * On-page overlay: a Shadow DOM host with the grass canvas, the tiny wooden toolbox on the dirt line,
 * its Tools/Seeds popup, the care HUD, the tool cursor sprites and the reminder / reward cards.
 * Vanilla DOM (no framework) so the content script stays small.
 *
 * Hit-testing (SPEC §5): the host and canvas are pointer-events:none in browse mode; only the toolbox,
 * its open popup and the small cards are clickable. In care mode the canvas takes pointer events.
 */
import {
  FLOWER_KINDS,
  MAX_SEEDS,
  coverage,
  coverageWord,
  dayKey,
  formatScrollDistance,
  todayScrollPx,
  isQualifyingBreak,
  kindKey,
  plotCssX,
  plotStatus,
  pickSeedKind,
  plant,
  totalSeeds,
  translator,
  MINUTE,
  REWARD_AUTO_DISMISS_MS,
  REWARD_CHOOSE_MS,
  REWARD_CONFIRM_MS,
  startVisibleCountdown,
  toolboxClampDrag,
  toolboxFallStep,
  toolboxLayout,
  toolboxPopAlignRight,
  TOOLBOX_PAD,
  toolboxPosFromCss,
  toolboxSpans,
  type Action,
  type FlowerKind,
  type Tool,
  type ToolSize,
  type TtgState,
  type VisibleCountdown,
} from '@ttg/core';
import { createGrass, type EngineMode, type GrassEngine, type OverlayPlot } from './engine';
import { PIXEL } from './physics';
import { TOOL_META, spriteDataURL, toolSprite } from './sprites';

export interface OverlayOptions {
  /** Design-token + overlay CSS, injected into the shadow root. */
  css: string;
  state: TtgState;
  onAction: (a: Action) => void;
  reducedMotion?: boolean;
  /** Container to attach the host to (default document.documentElement). */
  container?: HTMLElement;
  /** Test hook: use an open shadow root. */
  openShadow?: boolean;
}

export interface OverlayController {
  update(state: TtgState): void;
  /** Paint only the scroll-distance readout (cheap path for storage echoes). */
  updateOdometer(state: TtgState): void;
  openToolbox(): void;
  destroy(): void;
  readonly engine: GrassEngine;
  readonly root: ShadowRoot;
}

const CURSOR_SCALE = 2;
/** Whole-pixel multiplier per tool size, so 32x32 pixel art stays crisp. */
const TOOL_SIZE_SCALE: Record<ToolSize, number> = { small: 1, medium: 2, large: 3, xl: 4 };

/** Pixel scale of a cursor sprite: its base scale times the chosen tool size. */
export function cursorScaleFor(name: string, size: ToolSize): number {
  const base = (TOOL_META[name]?.w ?? 16) >= 32 ? 1 : CURSOR_SCALE;
  return base * (TOOL_SIZE_SCALE[size] ?? TOOL_SIZE_SCALE.medium);
}

/** Cursor margin that puts the sprite hotspot on the pointer. */
export function cursorHotspotOffset(name: string, size: ToolSize): [number, number] {
  const hs = TOOL_META[name]?.hotspot ?? [0, 0];
  const sc = cursorScaleFor(name, size);
  return [-hs[0] * sc, -hs[1] * sc];
}
const urlCache = new Map<string, { src: string; w: number; h: number }>();
function spr(name: string, frame = 0, scale = 3, kind: FlowerKind | null = null) {
  const key = `${name}:${frame}:${scale}:${kind}`;
  let hit = urlCache.get(key);
  if (!hit) {
    const cv = toolSprite(name, frame, { scale, kind });
    hit = { src: spriteDataURL(cv), w: cv.width, h: cv.height };
    urlCache.set(key, hit);
  }
  return hit;
}
function sprHTML(name: string, frame = 0, scale = 3, kind: FlowerKind | null = null, size?: number) {
  const s = spr(name, frame, scale, kind);
  const w = size ?? s.w;
  const h = size ?? s.h;
  return `<img class="spr" alt="" draggable="false" src="${s.src}" width="${w}" height="${h}" style="image-rendering:pixelated">`;
}
const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function modeOf(s: TtgState): EngineMode {
  if (s.meta.tool !== 'off') return s.meta.tool;
  if (s.meta.seed && (s.garden.seeds[s.meta.seed] ?? 0) > 0) return 'plant';
  return 'browse';
}

export function overlayPlots(s: TtgState, now = Date.now()): OverlayPlot[] {
  const today = dayKey(now);
  return s.garden.plots.map((p, i) => ({
    id: p.id,
    x: plotCssX(i, s.garden.plots.length) / PIXEL,
    kind: p.species,
    stage: p.stage,
    status: plotStatus(p, today),
  }));
}

export function mountOverlay(opts: OverlayOptions): OverlayController {
  let state = opts.state;
  let t = translator(state.settings.locale);
  const host = document.createElement('ttg-overlay');
  host.setAttribute('aria-hidden', 'false');
  host.style.cssText =
    'all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none;display:block;contain:layout style;';
  const root = host.attachShadow({ mode: opts.openShadow ? 'open' : 'closed' });
  const css = opts.css.replace(/:root\b/g, ':host');
  root.innerHTML = `<style>${css}</style>
<div class="ttg-root" lang="${state.settings.locale}">
  <canvas class="grass"></canvas>
  <div class="ttg-layer">
    <div class="toolbox-dock">
      <button type="button" class="toolbox" aria-expanded="false"></button>
      <div class="scroll-odo" hidden></div>
      <div class="toolbox-pop pxb raised" role="dialog" hidden></div>
    </div>
    <div class="hud" role="status" aria-live="polite" hidden></div>
    <section class="nudge" role="status" aria-live="polite" hidden></section>
    <div class="tool-cursor" hidden></div>
  </div>
</div>`;
  (opts.container ?? document.documentElement).appendChild(host);

  const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
  const rootEl = $<HTMLDivElement>('.ttg-root');
  const layer = $<HTMLDivElement>('.ttg-layer');
  const canvas = $<HTMLCanvasElement>('canvas.grass');
  const dock = $<HTMLDivElement>('.toolbox-dock');
  const boxBtn = $<HTMLButtonElement>('.toolbox');
  const odo = $<HTMLDivElement>('.scroll-odo');
  const pop = $<HTMLDivElement>('.toolbox-pop');
  const hud = $<HTMLDivElement>('.hud');
  const nudge = $<HTMLElement>('.nudge');
  const cursor = $<HTMLDivElement>('.tool-cursor');

  const reducedMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = opts.reducedMotion ?? !!reducedMq?.matches;

  let mowCuts: { from: number; to: number; height?: number }[] = [];
  let mowTimer = 0;
  function flushMows() {
    if (mowTimer) {
      clearTimeout(mowTimer);
      mowTimer = 0;
    }
    if (!mowCuts.length) return;
    const cuts = mowCuts;
    mowCuts = [];
    opts.onAction({ type: 'mowBatch', cuts });
  }
  function queueMow(from: number, to: number, height: number) {
    mowCuts.push({ from, to, height });
    if (!mowTimer) mowTimer = window.setTimeout(flushMows, 50);
  }

  const engine = createGrass(canvas, {
    columns: state.grassState.columns,
    seed: state.grassState.seed ?? 21,
    ecology: state.grassState.ecology,
    fade: 0.5,
    flowerEvery: 26,
    pointer: 'window',
    windSpeed: state.settings.wind,
    reducedMotion: reduced,
    plots: overlayPlots(state),
    mode: modeOf(state),
    onMow: (from, to, height) => queueMow(from, to, height),
    onPull: (center, radius) => opts.onAction({ type: 'pull', center, radius }),
    onWater: (id) => {
      if (id != null && !wateredThisSession.has(id)) {
        wateredThisSession.add(id);
        opts.onAction({ type: 'water', plotId: id });
      }
    },
    onPlant: (id) => {
      if (state.meta.seed) opts.onAction({ type: 'plant', plotId: id, kind: state.meta.seed });
    },
  });
  const onReduced = () => {
    reduced = !!reducedMq?.matches;
    engine.setReducedMotion(reduced);
  };
  reducedMq?.addEventListener?.('change', onReduced);

  let popOpen = false;
  let mode: EngineMode = modeOf(state);
  let rewardHiddenAt = -1;
  let reminderHidden = false;
  const wateredThisSession = new Set<number>();
  const pendingPlants = new Map<number, FlowerKind>();

  function adoptLocalColumns() {
    state = {
      ...state,
      grassState: { ...state.grassState, columns: engine.getColumns(), updatedAt: Date.now() },
    };
  }

  // ---- care session (qualifying break: 15 s in care mode or a ≥20% cut) ----
  let session: { start: number; cov0: number; awarded: boolean } | null = null;
  let lastCut: { a: number; b: number } | null = null;
  let sessionTimer: ReturnType<typeof setInterval> | undefined;
  function startSession() {
    if (session) return;
    session = { start: performance.now(), cov0: coverage(state.grassState.columns), awarded: false };
    sessionTimer = setInterval(checkSession, 250);
  }
  function checkSession() {
    if (!session) return;
    if (document.hidden) return;
    const ms = performance.now() - session.start;
    const cov = coverage(state.grassState.columns);
    if (!session.awarded && isQualifyingBreak(ms, session.cov0, cov)) {
      session.awarded = true;
      lastCut = { a: Math.round(session.cov0 * 100), b: Math.round(cov * 100) };
      opts.onAction({ type: 'break' });
    }
    renderHud();
  }
  function endSession() {
    if (!session) return;
    clearInterval(sessionTimer);
    opts.onAction({ type: 'careTime', ms: performance.now() - session.start, tool: state.meta.tool });
    session = null;
    wateredThisSession.clear();
  }

  // ---- rendering ----
  function pipIndex() {
    if (!state.settings.overlayEnabled) return 3;
    if (state.meta.reminderDue) return 2;
    return mode === 'browse' ? 0 : 1;
  }
  function renderBox() {
    const care = mode !== 'browse';
    boxBtn.className = `toolbox${popOpen ? ' is-open' : ''}${care ? ' is-care' : ''}`;
    boxBtn.setAttribute('aria-expanded', String(popOpen));
    boxBtn.setAttribute('aria-label', popOpen ? t('box.close') : t('box.open'));
    boxBtn.title = t('box.title');
    boxBtn.innerHTML = `${sprHTML('toolbox', popOpen ? 2 : 0, 5)}<span class="toolbox-pip">${sprHTML('pip', pipIndex(), 2)}</span>`;
  }
  function renderPop() {
    pop.hidden = !popOpen;
    if (!popOpen) return;
    pop.setAttribute('aria-label', t('box.title'));
    const tool = state.meta.tool;
    const seed = mode === 'plant' ? state.meta.seed : null;
    const tools: [Tool, string][] = [
      ['scissors', 'scissors'],
      ['hand', 'hand'],
      ['can', 'can'],
      ['off', 'off'],
    ];
    const tiles = tools
      .map(([id, s]) => {
        const on = id === tool && !(id === 'off' && seed);
        return `<button type="button" class="tp-tile${on ? ' on' : ''}" aria-pressed="${on}" data-tool="${id}">${sprHTML(s, 0, 1, null, 48)}<span>${esc(t(`tool.${id}`))}</span></button>`;
      })
      .join('');
    const seeds = FLOWER_KINDS.map((k) => {
      const n = state.garden.seeds[k] ?? 0;
      const on = seed === k;
      return `<button type="button" class="tp-seed${on ? ' on' : ''}${n ? '' : ' is-empty'}" ${n ? '' : 'disabled'} aria-pressed="${on}" data-seed="${k}">${sprHTML('seed', 0, 4, k)}<span class="nm">${esc(t(kindKey(k)))}</span><span class="ct${n ? '' : ' zero'}">×${n}</span></button>`;
    }).join('');
    pop.innerHTML = `<div class="tp-head"><span>${sprHTML('toolbox', 2, 3)}</span><b class="display" style="font-size:20px">${esc(t('box.title'))}</b><button type="button" class="icon-btn tp-x" aria-label="${esc(t('box.close'))}">✕</button></div>
<div class="tp-sec"><div class="tp-label">${esc(t('box.tools'))}</div><div class="tp-tools">${tiles}</div></div>
<div class="tp-sec"><div class="tp-label">${esc(t('box.seeds'))} · <b>${totalSeeds(state.garden)}</b> ${esc(t('box.toPlant'))}</div><div class="tp-seeds">${seeds}</div></div>
<p class="tp-hint">${esc(t('box.hint'))}</p>`;
  }
  function renderHud() {
    const care = mode !== 'browse';
    hud.hidden = !care;
    if (!care) return;
    const ms = session ? performance.now() - session.start : 0;
    const pct = Math.min(100, Math.round((ms / 15000) * 100));
    const done = session?.awarded;
    const cov = Math.round(coverage(state.grassState.columns) * 100);
    const name = mode === 'plant' ? t('tool.plant') : t(`tool.${mode as Tool}`);
    const icon =
      mode === 'plant'
        ? sprHTML('seed', 0, 3, state.meta.seed)
        : sprHTML(mode === 'can' ? 'can' : mode, 0, 1);
    hud.innerHTML = `${icon}<div><div class="mode">${esc(name)}</div><div class="sub">${esc(t(`hud.${mode as 'scissors'}`))}</div></div>
<div class="meter" role="img" aria-label="${esc(t('rem.grass', { n: cov }))}"><i style="width:${cov}%"></i></div>
<div class="ring" style="--p:${done ? 100 : pct}%" aria-label="${esc(t('hud.break'))} ${done ? 15 : Math.floor(ms / 1000)}/15 s"><b>${done ? '✓' : Math.max(0, 15 - Math.floor(ms / 1000))}</b></div>
<span class="kbd" title="${esc(t('hud.esc'))}">Esc</span>`;
  }
  let rewardTimer = 0;
  let chooseClock: VisibleCountdown | null = null;
  let nudgeView = '';
  /** After a choose-mode auto-pick, the confirmation card dismisses faster. */
  let confirmQuick = false;

  function clearRewardTimer() {
    if (rewardTimer) {
      clearTimeout(rewardTimer);
      rewardTimer = 0;
    }
    if (chooseClock) {
      chooseClock.stop();
      chooseClock = null;
    }
  }
  function closeBtn(act: string): string {
    // CSS-drawn mark: the ✕ glyph is missing in Pixelify, which left an empty square.
    return `<button type="button" class="icon-btn x" data-act="${act}" aria-label="${esc(t('rem.dismiss'))}"><span class="x-mark" aria-hidden="true"></span></button>`;
  }
  function tabVisible(): boolean {
    return typeof document === 'undefined' ? true : !document.hidden;
  }
  function paintChooseCountdown(remainingMs: number) {
    const secs = Math.max(0, Math.ceil(remainingMs / 1000));
    const nEl = nudge.querySelector('.countdown-n');
    const bar = nudge.querySelector('.countdown-bar i') as HTMLElement | null;
    const wrap = nudge.querySelector('.countdown-bar');
    if (nEl) nEl.textContent = t('rew.countdown', { n: secs });
    if (bar) bar.style.width = `${Math.max(0, Math.min(100, (remainingMs / REWARD_CHOOSE_MS) * 100))}%`;
    wrap?.setAttribute('aria-valuenow', String(secs));
  }
  function autoPickReward() {
    if (state.meta.pendingRewards <= 0) return;
    if (totalSeeds(state.garden) >= MAX_SEEDS) {
      rewardHiddenAt = state.meta.pendingRewards;
      opts.onAction({ type: 'dismissReward' });
      renderNudge();
      return;
    }
    const kind = pickSeedKind(state.garden.seeds, Math.random());
    confirmQuick = true;
    opts.onAction({ type: 'claimReward', kind, celebrate: true });
  }
  function startChooseClock() {
    chooseClock?.stop();
    chooseClock = startVisibleCountdown({
      durationMs: REWARD_CHOOSE_MS,
      isVisible: tabVisible,
      onTick: paintChooseCountdown,
      onTimeout: autoPickReward,
    });
    paintChooseCountdown(REWARD_CHOOSE_MS);
  }
  function renderNudge() {
    const pending = state.meta.pendingRewards;
    const claimed = state.meta.lastClaimedKind;
    let view = 'none';
    if (claimed && pending <= 0) view = `claimed:${claimed}`;
    else if (pending > 0 && rewardHiddenAt !== pending) view = `choose:${pending}`;
    else if (state.meta.reminderDue && !reminderHidden) view = 'reminder';
    // Don't rebuild (and reset timers) when the same card is still showing.
    if (view === nudgeView && view !== 'none') return;
    nudgeView = view;
    clearRewardTimer();

    if (view.startsWith('claimed:')) {
      nudge.hidden = false;
      nudge.className = 'nudge reward';
      nudge.setAttribute('aria-label', t('rew.titleKind', { kind: t(kindKey(claimed!)) }));
      const cut = lastCut ? esc(t('rew.cut', lastCut)) : '';
      nudge.innerHTML = `${closeBtn('hide-reward')}
<div class="row"><div class="art">${sprHTML('seed', 0, 3, claimed)}</div><div><h3>${esc(t('rew.titleKind', { kind: t(kindKey(claimed!)) }))}</h3>${cut ? `<p>${cut}</p>` : ''}</div></div>
<div class="actions"><button type="button" class="btn sm" data-act="hide-reward">${esc(t('rew.keep'))}</button></div>`;
      const dwell = confirmQuick ? REWARD_CONFIRM_MS : REWARD_AUTO_DISMISS_MS;
      confirmQuick = false;
      rewardTimer = window.setTimeout(() => {
        rewardTimer = 0;
        opts.onAction({ type: 'dismissReward' });
      }, dwell);
      return;
    }
    confirmQuick = false;
    if (view.startsWith('choose:')) {
      nudge.hidden = false;
      nudge.className = 'nudge reward';
      nudge.setAttribute('aria-label', t('rew.title'));
      const full = totalSeeds(state.garden) >= MAX_SEEDS;
      const kinds = FLOWER_KINDS.map((k) => {
        const name = esc(t(kindKey(k)));
        return `<button type="button" data-claim="${k}" title="${name}" aria-label="${name}">${sprHTML('seed', 0, 3, k)}</button>`;
      }).join('');
      const extra = full
        ? ''
        : `<div class="countdown"><span class="countdown-n">${esc(t('rew.countdown', { n: 15 }))}</span>
<div class="meter countdown-bar" role="progressbar" aria-valuemin="0" aria-valuemax="15" aria-valuenow="15"><i style="width:100%"></i></div></div>
<div class="kinds">${kinds}</div>
<div class="reward-extra"><button type="button" class="linkish" data-act="always-random">${esc(t('rew.alwaysRandom'))}</button></div>`;
      nudge.innerHTML = `${closeBtn('hide-reward')}
<div class="row"><div class="art">${sprHTML('seed', 0, 3, 'poppy')}</div><div><h3>${esc(t('rew.title'))}</h3><p>${esc(full ? t('rew.full') : t('rew.body'))}</p></div></div>
${extra}
<div class="actions"><button type="button" class="btn sm" data-act="surprise">${esc(t('rew.keep'))}</button></div>`;
      if (!full) startChooseClock();
      return;
    }
    if (view === 'reminder') {
      nudge.hidden = false;
      nudge.className = 'nudge';
      nudge.setAttribute('aria-label', t('rem.title'));
      const cov = Math.round(coverage(state.grassState.columns) * 100);
      const mins = Math.round(state.meta.reminderOpenMs / MINUTE) || state.settings.reminderMinutes;
      nudge.innerHTML = `${closeBtn('dismiss')}
<div class="row"><div class="art">${sprHTML('scissors', 0, 1, null, 48)}</div><div><h3>${esc(t('rem.title'))}</h3><p>${esc(t('rem.body', { n: mins }))}</p></div></div>
<div class="meter"><i style="width:${cov}%"></i></div><div class="xs muted" style="margin:0 3px;font-weight:800;display:flex;justify-content:space-between"><span>${esc(t('rem.grass', { n: cov }))}</span><span>${esc(t('rem.next', { n: state.settings.reminderMinutes }))}</span></div>
<div class="actions"><button type="button" class="btn sm" data-act="open">${esc(t('rem.open'))}</button><button type="button" class="btn sm secondary" data-act="snooze">${esc(t('rem.snooze'))}</button></div>`;
      return;
    }
    nudge.hidden = true;
    nudge.innerHTML = '';
  }
  let shownCursor: [string, number, FlowerKind | null] | null = null;
  function cursorFrame(name: string, frame: number, kind: FlowerKind | null = null) {
    shownCursor = [name, frame, kind];
    const size = state.settings.toolSize;
    const [mx, my] = cursorHotspotOffset(name, size);
    cursor.innerHTML = sprHTML(name, frame, cursorScaleFor(name, size), kind);
    cursor.style.marginLeft = `${mx}px`;
    cursor.style.marginTop = `${my}px`;
  }
  function cursorSprite(): [string, FlowerKind | null] {
    if (mode === 'plant') return ['seed', state.meta.seed];
    return [mode === 'browse' ? 'arrow' : mode, null];
  }
  function applyMode() {
    const next = modeOf(state);
    const changed = next !== mode;
    if (changed) stopGesture();
    mode = next;
    rootEl.classList.toggle('care', mode !== 'browse');
    engine.setMode(mode);
    if (mode === 'browse') {
      cursor.hidden = true;
      endSession();
    } else {
      cursor.hidden = false;
      if (changed || !cursor.innerHTML || mode === 'plant') {
        const [name, kind] = cursorSprite();
        cursorFrame(name, 0, kind);
      }
      if (mode !== 'plant') startSession();
    }
  }
  function paintOdo() {
    const show =
      state.settings.extensionEnabled &&
      state.settings.overlayEnabled &&
      state.settings.showScrollDistance !== false;
    if (!show) {
      odo.hidden = true;
      return;
    }
    const px = todayScrollPx(state.statsDaily, dayKey(Date.now()));
    odo.hidden = false;
    odo.textContent = formatScrollDistance(px, state.settings.locale);
  }
  function renderAll(prevSize?: ToolSize) {
    rootEl.lang = state.settings.locale;
    rootEl.classList.toggle('paused', !state.settings.overlayEnabled);
    applyMode();
    if (prevSize !== undefined && prevSize !== state.settings.toolSize && mode !== 'browse' && shownCursor) {
      cursorFrame(...shownCursor);
    }
    renderBox();
    renderPop();
    renderHud();
    renderNudge();
    paintOdo();
    applyDock();
  }

  // ---- tool gestures ----
  let dragging = false;
  let prevX: number | null = null;
  let animTimer: ReturnType<typeof setTimeout> | undefined;
  let canTimer: ReturnType<typeof setInterval> | undefined;
  let pourTimer: ReturnType<typeof setTimeout> | undefined;
  let pourLoop: ReturnType<typeof setInterval> | undefined;
  let pullTimer: ReturnType<typeof setTimeout> | undefined;
  function stopGesture() {
    dragging = false;
    prevX = null;
    clearInterval(canTimer);
    clearTimeout(animTimer);
    clearTimeout(pullTimer);
    stopPourLoop();
    pullTimer = undefined;
    flushMows();
  }
  // Stop the held watering can's f2 <-> f3 droplet loop.
  function stopPourLoop() {
    clearTimeout(pourTimer);
    clearInterval(pourLoop);
    pourTimer = undefined;
    pourLoop = undefined;
  }
  // After the pour-in [1, 2, 3] ends, alternate the two deep-tilt droplet frames while held.
  function startPourLoop() {
    stopPourLoop();
    if (reduced) return;
    pourTimer = setTimeout(() => {
      pourTimer = undefined;
      let frame = 3;
      pourLoop = setInterval(() => {
        frame = frame === 3 ? 2 : 3;
        cursorFrame('can', frame);
      }, 200);
    }, 180);
  }
  function playFrames(
    name: string,
    frames: number[],
    ms: number,
    end?: number,
    kind: FlowerKind | null = null,
  ) {
    clearTimeout(animTimer);
    if (reduced) {
      cursorFrame(name, end ?? frames[frames.length - 1], kind);
      return;
    }
    let i = 0;
    const next = () => {
      cursorFrame(name, frames[i], kind);
      i++;
      if (i < frames.length) animTimer = setTimeout(next, ms);
      else if (end != null) animTimer = setTimeout(() => cursorFrame(name, end, kind), ms);
    };
    next();
  }
  function fx(
    cls: string,
    name: string,
    frame: number,
    x: number,
    y: number,
    scale = 3,
    kind: FlowerKind | null = null,
  ) {
    if (reduced) return;
    const d = document.createElement('div');
    d.className = cls;
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    d.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 30)}px`);
    d.innerHTML = sprHTML(name, frame, scale, kind);
    layer.appendChild(d);
    setTimeout(() => d.remove(), 800);
  }
  function onCanvasDown(e: PointerEvent) {
    if (boxDragging) return;
    if (mode === 'browse') return;
    e.preventDefault();
    const x = e.clientX;
    const y = e.clientY;
    if (mode === 'scissors') {
      dragging = true;
      prevX = x;
      engine.mowAt(x, y);
      adoptLocalColumns();
      playFrames('scissors', [1, 2, 1, 0], 70, 0);
      canvas.setPointerCapture?.(e.pointerId);
    } else if (mode === 'hand') {
      playFrames('hand', [1, 2, 3], 110, 0);
      clearTimeout(pullTimer);
      pullTimer = setTimeout(
        () => {
          pullTimer = undefined;
          if (mode !== 'hand') return;
          engine.pullAt(x);
          adoptLocalColumns();
          fx('fx-patch', 'patch', 1, x - 24, y - 24, 3);
        },
        reduced ? 0 : 200,
      );
    } else if (mode === 'can') {
      dragging = true;
      playFrames('can', [1, 2, 3], 90);
      startPourLoop();
      engine.waterAt(x, y);
      clearInterval(canTimer);
      canTimer = setInterval(() => {
        engine.waterAt(lastPtr.x, lastPtr.y);
        fx('fx-drop', 'drop', (Math.random() * 3) | 0, lastPtr.x + 18, lastPtr.y + 6, 2);
      }, 140);
      canvas.setPointerCapture?.(e.pointerId);
    } else if (mode === 'plant') {
      const id = engine.plantAt(x);
      if (id != null && state.meta.seed) {
        const seedKind = state.meta.seed;
        pendingPlants.set(id, seedKind);
        const garden = plant(state.garden, id, seedKind, Date.now(), dayKey(Date.now()));
        const left = garden.seeds[seedKind] ?? 0;
        state = { ...state, garden, meta: { ...state.meta, seed: left > 0 ? state.meta.seed : null } };
        engine.setPlots(overlayPlots(state));
        const p = overlayPlots(state).find((pp) => pp.id === id)!;
        const px = p.x * PIXEL;
        const d = document.createElement('div');
        d.className = 'fx-drop';
        d.style.cssText = `left:${px - 30}px;top:${innerHeight - 90}px;animation:none`;
        layer.appendChild(d);
        let f = 0;
        const step = () => {
          d.innerHTML = sprHTML('seedDrop', f, 5, seedKind);
          f++;
          if (f < 4 && !reduced) setTimeout(step, 120);
          else setTimeout(() => d.remove(), 400);
        };
        step();
      }
    }
  }
  const lastPtr = { x: 0, y: 0 };
  let snipTick = 0;
  function onWinMove(e: PointerEvent) {
    lastPtr.x = e.clientX;
    lastPtr.y = e.clientY;
    if (mode !== 'browse') cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    if (dragging && (e.buttons & 1) === 0) {
      endGesture();
      return;
    }
    if (dragging && !boxDragging && mode === 'scissors' && e.buttons & 1) {
      engine.mowAt(e.clientX, e.clientY, prevX ?? e.clientX);
      adoptLocalColumns();
      prevX = e.clientX;
      if (++snipTick % 3 === 0) {
        cursorFrame('scissors', (snipTick / 3) % 2 ? 2 : 1);
        fx('fx-clip', 'clip', (Math.random() * 4) | 0, e.clientX, e.clientY + 8, 3);
      }
    }
  }
  function endGesture() {
    flushMows();
    if (!dragging) return;
    dragging = false;
    prevX = null;
    clearInterval(canTimer);
    stopPourLoop();
    if (mode === 'scissors') cursorFrame('scissors', 3);
    if (mode === 'can') playFrames('can', [2, 1, 0], 80);
  }
  function onWinBlur() {
    endGesture();
  }
  function onDocVisibility() {
    if (document.hidden) endGesture();
  }

  // ---- toolbox dock position ----
  let boxDragging = false;
  let boxMoved = false;
  const grab = { dx: 0, dyBottom: 0 };
  function viewport() {
    return { w: innerWidth, h: innerHeight };
  }
  function boxSize() {
    // offset* ignores the hover/open scale so the clamp does not jump.
    return { w: Math.max(8, boxBtn.offsetWidth), h: Math.max(8, boxBtn.offsetHeight) };
  }
  let fallRaf = 0;
  let fall = { bottom: 0, vy: 0 };
  let liveLeft = 0;
  function applyDockAt(left: number, bottom: number) {
    const vp = viewport();
    const c = toolboxClampDrag(left, bottom, vp, boxSize());
    liveLeft = c.left;
    dock.style.left = `${Math.round(c.left)}px`;
    dock.style.bottom = `${Math.round(c.bottom)}px`;
    const popW = pop.hidden ? 372 : Math.max(pop.offsetWidth, 200);
    dock.classList.toggle('is-right', toolboxPopAlignRight(c.left, popW, vp));
    return c;
  }
  function applyDock(pos = { x: state.settings.toolboxX, y: 0 }) {
    const layout = toolboxLayout({ x: pos.x, y: 0 }, viewport(), boxSize());
    applyDockAt(layout.left, layout.bottom);
  }
  function persistDockX(x: number) {
    state = {
      ...state,
      settings: { ...state.settings, toolboxX: x, toolboxY: 0 },
    };
    opts.onAction({ type: 'updateSettings', patch: { toolboxX: x, toolboxY: 0 } });
  }
  function cancelFall() {
    if (fallRaf) {
      cancelAnimationFrame(fallRaf);
      fallRaf = 0;
    }
  }
  function startFall(left: number, bottom: number) {
    cancelFall();
    const rest = toolboxSpans(viewport(), boxSize()).restBottom;
    const x = toolboxPosFromCss(left, rest, viewport(), boxSize()).x;
    if (reduced || Math.abs(bottom - rest) < 1) {
      applyDockAt(left, rest);
      persistDockX(x);
      return;
    }
    fall = { bottom, vy: 0 };
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const s = toolboxFallStep(fall.bottom, fall.vy, rest, dt, false);
      fall = { bottom: s.bottom, vy: s.vy };
      applyDockAt(left, s.bottom);
      if (!s.settled) fallRaf = requestAnimationFrame(step);
      else {
        fallRaf = 0;
        persistDockX(x);
      }
    };
    fallRaf = requestAnimationFrame(step);
  }
  function resetDock() {
    cancelFall();
    persistDockX(0);
    applyDock({ x: 0, y: 0 });
  }
  const DRAG_THRESHOLD = 5;
  function onBoxDown(e: PointerEvent) {
    if (e.button != null && e.button !== 0) return;
    e.stopPropagation();
    const r = dock.getBoundingClientRect();
    grab.dx = e.clientX - r.left;
    grab.dyBottom = r.bottom - e.clientY;
    cancelFall();
    boxDragging = true;
    boxMoved = false;
    boxBtn.setPointerCapture?.(e.pointerId);
  }
  function onBoxMove(e: PointerEvent) {
    if (!boxDragging) return;
    const rawLeft = e.clientX - grab.dx;
    const rawBottom = innerHeight - e.clientY - grab.dyBottom;
    const c = toolboxClampDrag(rawLeft, rawBottom, viewport(), boxSize());
    const start = toolboxLayout({ x: state.settings.toolboxX, y: 0 }, viewport(), boxSize());
    if (Math.hypot(c.left - start.left, c.bottom - start.bottom) <= DRAG_THRESHOLD && !boxMoved) return;
    if (!boxMoved) {
      boxMoved = true;
      dock.classList.add('is-dragging');
      e.preventDefault();
    }
    applyDockAt(c.left, c.bottom);
    const pos = toolboxPosFromCss(c.left, c.bottom, viewport(), boxSize());
    // Horizontal only in local settings so a mid-drag update() keeps the x; y is not persisted.
    state = { ...state, settings: { ...state.settings, toolboxX: pos.x } };
  }
  function onBoxUp(e: PointerEvent) {
    if (!boxDragging) return;
    boxDragging = false;
    dock.classList.remove('is-dragging');
    try {
      boxBtn.releasePointerCapture?.(e.pointerId);
    } catch {
      /* already released */
    }
    if (boxMoved) {
      const bottom = parseFloat(dock.style.bottom || '0') || TOOLBOX_PAD;
      startFall(liveLeft, bottom);
    }
    // Leave boxMoved set until after the click so a drag does not toggle the pop.
    setTimeout(() => {
      boxMoved = false;
    }, 0);
  }
  function onBoxDblClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    resetDock();
  }
  function onResize() {
    if (!boxDragging && !fallRaf) applyDock();
  }

  // ---- UI events ----
  function setPop(open: boolean) {
    popOpen = open;
    renderBox();
    renderPop();
    if (open)
      (pop.querySelector('.tp-tile.on, .tp-tile') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  boxBtn.addEventListener('click', (e) => {
    if (boxMoved || e.detail > 1) return;
    setPop(!popOpen);
  });
  boxBtn.addEventListener('pointerdown', onBoxDown);
  boxBtn.addEventListener('pointermove', onBoxMove);
  boxBtn.addEventListener('pointerup', onBoxUp);
  boxBtn.addEventListener('pointercancel', onBoxUp);
  // Also listen on the window: pointer capture can be lost when the host is
  // pointer-events:none, and the pointer quickly leaves the small crate.
  addEventListener('pointermove', onBoxMove);
  addEventListener('pointerup', onBoxUp);
  addEventListener('pointercancel', onBoxUp);
  boxBtn.addEventListener('dblclick', onBoxDblClick);
  addEventListener('resize', onResize);
  pop.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest('button');
    if (!el) return;
    if (el.classList.contains('tp-x')) return setPop(false);
    const tool = el.dataset.tool as Tool | undefined;
    if (tool) {
      state = { ...state, meta: { ...state.meta, tool, seed: tool === 'off' ? null : state.meta.seed } };
      opts.onAction({ type: 'setTool', tool });
      if (tool === 'off') opts.onAction({ type: 'setSeed', seed: null });
      renderAll();
      if (tool !== 'off') setPop(false);
      return;
    }
    const seed = el.dataset.seed as FlowerKind | undefined;
    if (seed) {
      state = { ...state, meta: { ...state.meta, seed, tool: 'off' } };
      opts.onAction({ type: 'setSeed', seed });
      renderAll();
      setPop(false);
    }
  });
  nudge.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest('button');
    if (!el) return;
    const claim = el.dataset.claim as FlowerKind | undefined;
    if (claim) {
      opts.onAction({ type: 'claimReward', kind: claim });
      return;
    }
    switch (el.dataset.act) {
      case 'surprise':
        autoPickReward();
        return;
      case 'always-random': {
        opts.onAction({ type: 'updateSettings', patch: { seedPick: 'random' } });
        autoPickReward();
        return;
      }
      case 'hide-reward':
        clearRewardTimer();
        opts.onAction({ type: 'dismissReward' });
        rewardHiddenAt = state.meta.pendingRewards;
        nudgeView = '';
        renderNudge();
        return;
      case 'dismiss':
        reminderHidden = true;
        opts.onAction({ type: 'dismissReminder' });
        break;
      case 'snooze':
        reminderHidden = true;
        opts.onAction({ type: 'snoozeReminder' });
        break;
      case 'open':
        reminderHidden = true;
        opts.onAction({ type: 'dismissReminder' });
        state = { ...state, meta: { ...state.meta, tool: 'scissors' } };
        opts.onAction({ type: 'setTool', tool: 'scissors' });
        renderAll();
        break;
    }
    renderNudge();
  });
  function onKey(e: KeyboardEvent) {
    if (e.key !== 'Escape' && e.code !== 'Escape') return;
    if (popOpen) {
      setPop(false);
      boxBtn.focus({ preventScroll: true });
    }
    if (mode !== 'browse') {
      stopGesture();
      state = { ...state, meta: { ...state.meta, tool: 'off', seed: null } };
      opts.onAction({ type: 'setTool', tool: 'off' });
      opts.onAction({ type: 'setSeed', seed: null });
      renderAll();
    } else if (!popOpen && !nudge.hidden) {
      if (state.meta.pendingRewards > 0) rewardHiddenAt = state.meta.pendingRewards;
      else {
        reminderHidden = true;
        opts.onAction({ type: 'dismissReminder' });
      }
      renderNudge();
    }
  }
  canvas.addEventListener('pointerdown', onCanvasDown);
  addEventListener('pointermove', onWinMove, { passive: true });
  addEventListener('pointerup', endGesture);
  addEventListener('pointercancel', endGesture);
  canvas.addEventListener('lostpointercapture', endGesture);
  addEventListener('blur', onWinBlur);
  document.addEventListener('visibilitychange', onDocVisibility);
  addEventListener('keydown', onKey, true);

  renderAll();

  const controller: OverlayController = {
    engine,
    root,
    updateOdometer(next) {
      const toolChanged =
        next.meta.tool !== state.meta.tool ||
        next.meta.seed !== state.meta.seed ||
        next.meta.reminderDue !== state.meta.reminderDue ||
        next.meta.pendingRewards !== state.meta.pendingRewards ||
        next.meta.lastClaimedKind !== state.meta.lastClaimedKind;
      if (toolChanged) {
        controller.update(next);
        return;
      }
      state = { ...state, statsDaily: next.statsDaily, meta: next.meta, settings: next.settings };
      t = translator(state.settings.locale);
      paintOdo();
    },
    update(next) {
      const prev = state;
      // Keep un-acked local cuts (engine min-merges) and optimistic plants so a
      // stale storage echo cannot hide work already shown on this tab.
      engine.setColumns(next.grassState.columns);
      if (next.grassState.ecology !== prev.grassState.ecology) engine.setEcology(next.grassState.ecology);
      let garden = next.garden;
      if (pendingPlants.size) {
        for (const [id, kind] of [...pendingPlants]) {
          const plot = garden.plots.find((p) => p.id === id);
          if (plot?.species) pendingPlants.delete(id);
          else garden = plant(garden, id, kind, Date.now(), dayKey(Date.now()));
        }
      }
      state = {
        ...next,
        garden,
        grassState: { ...next.grassState, columns: engine.getColumns() },
      };
      t = translator(state.settings.locale);
      if (!next.meta.reminderDue) reminderHidden = false;
      else if (!prev.meta.reminderDue) reminderHidden = false;
      engine.setWind(next.settings.wind);
      engine.setPlots(overlayPlots(state));
      renderAll(prev.settings.toolSize);
      if (!boxDragging && !fallRaf) applyDock();
    },
    openToolbox() {
      setPop(true);
    },
    destroy() {
      endSession();
      stopGesture();
      cancelFall();
      flushMows();
      clearRewardTimer();
      engine.destroy();
      reducedMq?.removeEventListener?.('change', onReduced);
      removeEventListener('pointermove', onWinMove);
      removeEventListener('pointerup', endGesture);
      removeEventListener('pointercancel', endGesture);
      canvas.removeEventListener('lostpointercapture', endGesture);
      removeEventListener('blur', onWinBlur);
      document.removeEventListener('visibilitychange', onDocVisibility);
      removeEventListener('pointermove', onBoxMove);
      removeEventListener('pointerup', onBoxUp);
      removeEventListener('pointercancel', onBoxUp);
      removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      host.remove();
    },
  };
  return controller;
}

export { coverageWord };
