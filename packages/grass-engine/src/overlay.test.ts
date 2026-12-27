import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { defaultState, reduce, type Action, type Tool, type ToolSize, type TtgState } from '@ttg/core';
import { parseHTML } from 'linkedom';
import { cursorHotspotOffset, cursorScaleFor, mountOverlay, type OverlayController } from './overlay';

type DomWindow = Window & typeof globalThis;

let win: DomWindow;
let doc: Document;

beforeAll(async () => {
  const parsed = parseHTML('<html><body><input id="field"></body></html>');
  win = parsed.window as unknown as DomWindow;
  doc = parsed.document as unknown as Document;
  const g = globalThis as Record<string, unknown>;
  for (const k of ['HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'ShadowRoot'])
    g[k] = (win as never)[k];
  g.window = win;
  g.document = doc;
  g.innerWidth = 1280;
  g.innerHeight = 800;
  g.addEventListener = win.addEventListener.bind(win);
  g.removeEventListener = win.removeEventListener.bind(win);
  g.requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 0);
  g.cancelAnimationFrame = (id: number) => clearTimeout(id);

  const proto = Object.getPrototypeOf(doc.createElement('canvas')) as HTMLCanvasElement;
  // Record each canvas's drawn pixels so toDataURL can tell sprite frames apart.
  const drawn = new WeakMap<HTMLCanvasElement, string[]>();
  proto.getContext = function (this: HTMLCanvasElement) {
    const ops: string[] = [];
    drawn.set(this, ops);
    let fill = '';
    return {
      imageSmoothingEnabled: false,
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      putImageData() {},
      get fillStyle() {
        return fill;
      },
      set fillStyle(v: string) {
        fill = v;
      },
      fillRect(x: number, y: number) {
        ops.push(`${fill}@${x},${y}`);
      },
      clearRect() {},
      drawImage() {},
    };
  } as unknown as HTMLCanvasElement['getContext'];
  proto.toDataURL = function (this: HTMLCanvasElement) {
    return 'data:image/png;base64,' + btoa((drawn.get(this) ?? []).join(';'));
  };
});

const mounted: OverlayController[] = [];
afterEach(() => {
  for (const ov of mounted.splice(0)) ov.destroy();
  vi.useRealTimers();
});

function stateWith(tool: Tool): TtgState {
  const s = defaultState(Date.now(), 'en');
  s.meta.tool = tool;
  s.grassState.columns = s.grassState.columns.map(() => 0.95);
  return s;
}

function mount(tool: Tool, mirror = false, reducedMotion = true) {
  let stored = stateWith(tool);
  const actions: Action[] = [];
  const ov = mountOverlay({
    css: '',
    state: stored,
    reducedMotion,
    openShadow: true,
    onAction: (a) => {
      actions.push(a);
      if (mirror) stored = reduce(stored, a, Date.now());
    },
  });
  mounted.push(ov);
  const cursor = ov.root.querySelector('.tool-cursor') as HTMLElement;
  const canvas = ov.root.querySelector('canvas') as HTMLCanvasElement;
  return { ov, actions, cursor, canvas, stored: () => stored };
}

function pointer(type: string, x: number, y: number, buttons: number, target: EventTarget = win) {
  const e = new win.Event(type, { bubbles: true });
  Object.assign(e, { clientX: x, clientY: y, pointerId: 1, button: 0, buttons });
  target.dispatchEvent(e);
}

function pressEscape(target: EventTarget = win, init: { key?: string; code?: string } = { key: 'Escape' }) {
  const e = new win.Event('keydown', { bubbles: true, cancelable: true });
  Object.assign(e, { key: init.key ?? '', code: init.code ?? '' });
  target.dispatchEvent(e);
}

const cutColumns = (ov: OverlayController) => ov.engine.getColumns().filter((c) => c < 0.94).length;
const toolActions = (actions: Action[]) => actions.filter((a) => a.type === 'setTool');

describe('scissors cutting', () => {
  it('cuts on pointerdown and keeps cutting along the drag', () => {
    const { ov, canvas } = mount('scissors');
    pointer('pointerdown', 300, 600, 1, canvas);
    const afterDown = cutColumns(ov);
    expect(afterDown).toBeGreaterThan(0);
    for (let x = 320; x <= 900; x += 20) pointer('pointermove', x, 600, 1);
    expect(cutColumns(ov)).toBeGreaterThan(afterDown + 20);
    pointer('pointerup', 900, 600, 0);
  });

  it('saves the cut when the stroke ends', async () => {
    const { actions, canvas } = mount('scissors');
    pointer('pointerdown', 300, 600, 1, canvas);
    pointer('pointerup', 300, 600, 0);
    expect(actions.some((a) => a.type === 'mowBatch')).toBe(true);
  });
});

describe('drag state reset', () => {
  function startStroke(canvas: HTMLCanvasElement) {
    pointer('pointerdown', 300, 600, 1, canvas);
    pointer('pointermove', 340, 600, 1);
  }
  function hoverWithButtonHeld(y: number) {
    for (let x = 400; x <= 1000; x += 20) pointer('pointermove', x, y, 1);
  }

  it('stops cutting when the button was released outside the window (move with buttons = 0)', () => {
    const { ov, canvas } = mount('scissors');
    startStroke(canvas);
    pointer('pointermove', 600, 600, 0);
    const before = cutColumns(ov);
    hoverWithButtonHeld(500);
    expect(cutColumns(ov)).toBe(before);
  });

  it('stops cutting after pointercancel', () => {
    const { ov, canvas } = mount('scissors');
    startStroke(canvas);
    pointer('pointercancel', 340, 600, 0);
    const before = cutColumns(ov);
    hoverWithButtonHeld(500);
    expect(cutColumns(ov)).toBe(before);
  });

  it('stops cutting after the window loses focus', () => {
    const { ov, canvas } = mount('scissors');
    startStroke(canvas);
    win.dispatchEvent(new win.Event('blur'));
    const before = cutColumns(ov);
    hoverWithButtonHeld(500);
    expect(cutColumns(ov)).toBe(before);
  });

  it('stops cutting after pointer capture is lost', () => {
    const { ov, canvas } = mount('scissors');
    startStroke(canvas);
    canvas.dispatchEvent(new win.Event('lostpointercapture'));
    const before = cutColumns(ov);
    hoverWithButtonHeld(500);
    expect(cutColumns(ov)).toBe(before);
  });
});

describe('Escape turns the tool off', () => {
  it('listens for Escape on window in the capture phase, before page handlers can stop it', () => {
    const add = vi.spyOn(win, 'addEventListener');
    const { actions, cursor, canvas } = mount('scissors');
    const keydownCalls = add.mock.calls.filter(([type]) => type === 'keydown');
    add.mockRestore();
    expect(
      keydownCalls.some(([, , opts]) => opts === true || (opts as AddEventListenerOptions)?.capture === true),
    ).toBe(true);
    pointer('pointerdown', 300, 600, 1, canvas);
    pressEscape(win);
    expect(cursor.hidden).toBe(true);
    expect(toolActions(actions)).toContainEqual({ type: 'setTool', tool: 'off' });
  });

  it('also accepts Escape reported only via e.code', () => {
    const { cursor } = mount('scissors');
    pressEscape(win, { code: 'Escape' });
    expect(cursor.hidden).toBe(true);
  });

  it('turns the tool off on the first Escape even when the toolbox popup is open', () => {
    const { ov, cursor } = mount('scissors');
    ov.openToolbox();
    pressEscape();
    expect(cursor.hidden).toBe(true);
    expect((ov.root.querySelector('.toolbox-pop') as HTMLElement).hidden).toBe(true);
  });

  it('ends an active stroke so moving with the button held does not keep cutting', () => {
    const { ov, canvas, cursor } = mount('scissors');
    pointer('pointerdown', 300, 600, 1, canvas);
    pressEscape();
    expect(cursor.hidden).toBe(true);
    const before = cutColumns(ov);
    for (let x = 400; x <= 1000; x += 20) pointer('pointermove', x, 500, 1);
    expect(cutColumns(ov)).toBe(before);
  });

  it('cancels a pending hand pull', () => {
    vi.useFakeTimers();
    const { ov, actions, canvas } = mount('hand');
    pointer('pointerdown', 300, 600, 1, canvas);
    pressEscape();
    vi.advanceTimersByTime(500);
    expect(actions.some((a) => a.type === 'pull')).toBe(false);
    expect(ov.engine.getColumns().every((c) => c > 0.94)).toBe(true);
  });
});

describe('storage sync of meta.tool', () => {
  it('applies a tool turned on elsewhere through the odometer path', () => {
    const { ov, cursor } = mount('off');
    ov.updateOdometer(stateWith('scissors'));
    expect(cursor.hidden).toBe(false);
  });

  it('applies a tool turned off elsewhere through the odometer path', () => {
    const { ov, cursor } = mount('scissors');
    ov.updateOdometer(stateWith('off'));
    expect(cursor.hidden).toBe(true);
  });

  it('does not bring scissors back when a grass echo arrives after Escape', () => {
    const m = mount('scissors', true);
    pressEscape();
    expect(m.cursor.hidden).toBe(true);
    const echo = { ...m.stored(), grassState: { ...m.stored().grassState } };
    m.ov.update(echo);
    expect(m.cursor.hidden).toBe(true);
    expect(m.stored().meta.tool).toBe('off');
  });
});

describe('tool size', () => {
  const img = (cursor: HTMLElement) => cursor.querySelector('img') as HTMLImageElement;

  it('scales every tool cursor by whole pixels and keeps the hotspot on the pointer', () => {
    const expected = { small: 32, medium: 64, large: 96, xl: 128 };
    for (const [size, px] of Object.entries(expected) as [ToolSize, number][]) {
      for (const [tool, hotspot] of [
        ['scissors', [23, 5]],
        ['hand', [12, 18]],
      ] as [Tool, [number, number]][]) {
        expect(cursorScaleFor(tool, size) * 32).toBe(px);
        const k = px / 32;
        expect(cursorHotspotOffset(tool, size)).toEqual([-hotspot[0] * k, -hotspot[1] * k]);
      }
    }
  });

  it('draws the default cursor at 64 px', () => {
    const { cursor } = mount('scissors');
    expect(img(cursor).getAttribute('width')).toBe('64');
    expect(cursor.style.marginLeft).toBe('-46px');
    expect(cursor.style.marginTop).toBe('-10px');
  });

  it('resizes the active cursor when the size changes in storage', () => {
    const { ov, cursor } = mount('hand');
    const base = stateWith('hand');
    ov.update({ ...base, settings: { ...base.settings, toolSize: 'xl' } });
    expect(img(cursor).getAttribute('width')).toBe('128');
    expect(cursor.style.marginLeft).toBe('-48px');
    expect(cursor.style.marginTop).toBe('-72px');
    ov.update({ ...base, settings: { ...base.settings, toolSize: 'small' } });
    expect(img(cursor).getAttribute('width')).toBe('32');
    expect(cursor.style.marginLeft).toBe('-12px');
    expect(cursor.style.marginTop).toBe('-18px');
  });
});

describe('animal egg picker and placement', () => {
  it('shows all seven animal eggs and no watering can in the toolbox popup', () => {
    const s = stateWith('off');
    s.meadow.eggs.frog = 2;
    const actions: Action[] = [];
    const ov = mountOverlay({
      css: '',
      state: s,
      reducedMotion: true,
      openShadow: true,
      onAction: (a) => actions.push(a),
    });
    mounted.push(ov);
    ov.openToolbox();
    const pop = ov.root.querySelector('.toolbox-pop') as HTMLElement;
    expect(pop.hidden).toBe(false);
    expect(pop.querySelector('[data-tool="can"]')).toBeNull();
    expect(pop.querySelectorAll('[data-egg]').length).toBe(7);

    const frogBtn = pop.querySelector('[data-egg="frog"]') as HTMLButtonElement;
    expect(frogBtn.disabled).toBe(false);
    frogBtn.click();
    expect(actions.some((a) => a.type === 'setEgg' && a.egg === 'frog')).toBe(true);

    const canvas = ov.root.querySelector('canvas') as HTMLCanvasElement;
    pointer('pointerdown', 220, 700, 1, canvas);
    expect(actions.some((a) => a.type === 'placeEgg' && a.kind === 'frog')).toBe(true);
  });

  it('returns an animal to an egg when clicked with the hand without pulling grass, while scissors ignore animals', async () => {
    const now = Date.now();
    const s = stateWith('hand');
    s.grassState.columns = s.grassState.columns.map(() => 0.8);
    s.meadow.animals = [
      { id: 'turtle-1', kind: 'turtle', x: 180, placedAt: now - 10_000, hatchedAt: now - 5_000 },
    ];
    const actions: Action[] = [];
    const ov = mountOverlay({
      css: '',
      state: s,
      reducedMotion: true,
      openShadow: true,
      onAction: (a) => actions.push(a),
    });
    mounted.push(ov);
    const canvas = ov.root.querySelector('canvas') as HTMLCanvasElement;

    // Click right on the turtle near the bottom of the 320x180 test canvas.
    pointer('pointerdown', 180, 150, 1, canvas);
    await new Promise((r) => setTimeout(r, 10));
    expect(actions).toEqual([{ type: 'pickupAnimal', id: 'turtle-1' }]);

    // Clicking empty grass with the hand still pulls grass.
    pointer('pointerdown', 60, 150, 1, canvas);
    await new Promise((r) => setTimeout(r, 10));
    expect(actions.some((a) => a.type === 'pull')).toBe(true);

    // Scissors never pick up animals.
    actions.length = 0;
    const s2 = stateWith('scissors');
    s2.meadow.animals = [
      { id: 'frog-1', kind: 'frog', x: 180, placedAt: now - 10_000, hatchedAt: now - 5_000 },
    ];
    ov.update(s2);
    pointer('pointerdown', 180, 150, 1, canvas);
    expect(actions.some((a) => a.type === 'pickupAnimal')).toBe(false);
  });
});

describe('permanent individual animal removal in toolbox', () => {
  it('lists animals and unhatched eggs, requires two-step confirmation, and removes without affecting grass', () => {
    const now = Date.now();
    const s = stateWith('off');
    s.grassState.columns = s.grassState.columns.map(() => 0.85);
    s.meadow.animals = [
      { id: 'frog-1', kind: 'frog', x: 120, placedAt: now - 10_000, hatchedAt: now - 5_000 },
      { id: 'duck-egg', kind: 'duckling', x: 200, placedAt: now, hatchedAt: now + 60_000 },
    ];
    const actions: Action[] = [];
    const ov = mountOverlay({
      css: '',
      state: s,
      reducedMotion: true,
      openShadow: true,
      onAction: (a) => actions.push(a),
    });
    mounted.push(ov);
    ov.openToolbox();
    const pop = ov.root.querySelector('.toolbox-pop') as HTMLElement;

    const rows = pop.querySelectorAll('.tp-animal');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Frog');
    expect(rows[1].textContent).toContain('Duckling (egg)');

    // First click opens inline confirmation without removing yet.
    (pop.querySelector('[data-remove="frog-1"]') as HTMLButtonElement).click();
    expect(actions).toHaveLength(0);
    expect(pop.querySelector('[data-remove-confirm="frog-1"]')).not.toBeNull();

    // Cancel aborts removal.
    (pop.querySelector('[data-remove-cancel="1"]') as HTMLButtonElement).click();
    expect(actions).toHaveLength(0);
    expect(pop.querySelector('[data-remove-confirm="frog-1"]')).toBeNull();

    // Two-step confirm permanently removes only the chosen animal and keeps grass untouched.
    (pop.querySelector('[data-remove="duck-egg"]') as HTMLButtonElement).click();
    (pop.querySelector('[data-remove-confirm="duck-egg"]') as HTMLButtonElement).click();
    expect(actions).toEqual([{ type: 'removeAnimal', id: 'duck-egg' }]);
    expect(pop.querySelectorAll('.tp-animal').length).toBe(1);
    expect(ov.engine.getColumns().every((c) => c === 0.85)).toBe(true);
  });

  it('renders Thai removal labels when locale is th', () => {
    const now = Date.now();
    const s = stateWith('off');
    s.settings.locale = 'th';
    s.meadow.animals = [
      { id: 'rabbit-1', kind: 'rabbit', x: 140, placedAt: now - 10_000, hatchedAt: now - 5_000 },
    ];
    const ov = mountOverlay({
      css: '',
      state: s,
      reducedMotion: true,
      openShadow: true,
      onAction: () => {},
    });
    mounted.push(ov);
    ov.openToolbox();
    const pop = ov.root.querySelector('.toolbox-pop') as HTMLElement;
    expect(pop.textContent).toContain('ในทุ่งหญ้า');
    const rmBtn = pop.querySelector('[data-remove="rabbit-1"]') as HTMLButtonElement;
    expect(rmBtn.textContent).toBe('ลบ');
    rmBtn.click();
    expect(pop.querySelector('[data-remove-confirm="rabbit-1"]')?.textContent).toBe('ลบไหม?');
    expect(pop.querySelector('[data-remove-cancel="1"]')?.textContent).toBe('ยกเลิก');
  });
});

describe('close buttons', () => {
  it('shows a pixel cross that closes the toolbox', () => {
    const { ov } = mount('off');
    ov.openToolbox();
    const pop = ov.root.querySelector('.toolbox-pop') as HTMLElement;
    const close = pop.querySelector('.tp-x') as HTMLButtonElement;
    expect(close.getAttribute('aria-label')).toBe('Close toolbox');
    expect(close.textContent).toBe('');
    const mark = close.querySelector('.x-mark') as HTMLElement;
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    mark.dispatchEvent(new win.Event('click', { bubbles: true }));
    expect(pop.hidden).toBe(true);
  });

  it.each(['choose', 'claimed', 'reminder'] as const)(
    'shows a pixel cross that closes the %s card',
    (kind) => {
      const s = stateWith('off');
      if (kind === 'choose') s.meta.pendingRewards = 1;
      if (kind === 'claimed') s.meta.lastClaimedKind = 'frog';
      if (kind === 'reminder') s.meta.reminderDue = true;
      let current = s;
      const ov: OverlayController = mountOverlay({
        css: '',
        state: s,
        reducedMotion: true,
        openShadow: true,
        onAction: (a) => {
          current = reduce(current, a, Date.now());
          ov.update(current);
        },
      });
      mounted.push(ov);
      const nudge = ov.root.querySelector('.nudge') as HTMLElement;
      expect(nudge.hidden).toBe(false);
      const close = nudge.querySelector('.x') as HTMLButtonElement;
      expect(close.getAttribute('aria-label')).toBe('Dismiss');
      expect(close.textContent).toBe('');
      const mark = close.querySelector('.x-mark') as HTMLElement;
      expect(mark.getAttribute('aria-hidden')).toBe('true');
      mark.dispatchEvent(new win.Event('click', { bubbles: true }));
      expect(nudge.hidden).toBe(true);
    },
  );
});

describe('toolbox tool selection', () => {
  it('lets the user choose scissors, hand, and off', () => {
    const { ov, actions } = mount('off', true);
    for (const tool of ['scissors', 'hand', 'off'] as const) {
      ov.openToolbox();
      (ov.root.querySelector('[data-tool="' + tool + '"]') as HTMLButtonElement).click();
      expect(actions.filter((a) => a.type === 'setTool').at(-1)).toEqual({ type: 'setTool', tool });
    }
  });
});
