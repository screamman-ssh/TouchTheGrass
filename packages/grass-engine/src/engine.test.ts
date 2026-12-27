import { describe, expect, it, vi } from 'vitest';
import { ANIMAL_KINDS, initialEcology, type MeadowAnimal } from '@ttg/core';
import { syncActors } from './animals';
import { createGrass, type GrassEngine } from './engine';

function installDomStubs() {
  const g = globalThis as typeof globalThis & {
    addEventListener?: typeof addEventListener;
    removeEventListener?: typeof removeEventListener;
    requestAnimationFrame?: typeof requestAnimationFrame;
    cancelAnimationFrame?: typeof cancelAnimationFrame;
    document?: Document;
  };
  const noop = () => {};
  if (typeof g.addEventListener !== 'function') {
    g.addEventListener = noop as typeof addEventListener;
    g.removeEventListener = noop as typeof removeEventListener;
  }
  if (typeof g.requestAnimationFrame !== 'function') {
    g.requestAnimationFrame = ((cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 0)) as unknown as typeof requestAnimationFrame;
    g.cancelAnimationFrame = ((id: number) => clearTimeout(id)) as typeof cancelAnimationFrame;
  }
  if (typeof g.document === 'undefined') {
    g.document = {
      addEventListener: noop,
      removeEventListener: noop,
      hidden: false,
      documentElement: { addEventListener: noop, removeEventListener: noop },
    } as unknown as Document;
  }
}

function fakeCanvas(cssW = 640, cssH = 180): HTMLCanvasElement {
  const ctx = {
    imageSmoothingEnabled: false,
    createImageData: (w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
      width: w,
      height: h,
    }),
    putImageData: () => {},
  };
  return {
    style: {},
    width: 0,
    height: 0,
    clientWidth: cssW,
    clientHeight: cssH,
    getBoundingClientRect: () => ({
      width: cssW,
      height: cssH,
      top: 0,
      left: 0,
      right: cssW,
      bottom: cssH,
      x: 0,
      y: 0,
      toJSON() {},
    }),
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

function engineWith(columns: number[]): GrassEngine {
  return createGrass(fakeCanvas(), {
    columns,
    still: true,
    pointer: null,
    wind: false,
    windSpeed: 'off',
  });
}

describe('synchronous local mowing', () => {
  installDomStubs();

  it('mowAt updates engine heights in the same turn (no storage wait)', () => {
    const columns = Array.from({ length: 64 }, () => 1);
    const engine = engineWith(columns);
    const before = engine.getColumns();
    expect(before.every((h) => h === 1)).toBe(true);

    // Mid-height stroke around 120 CSS px. The field must already be shorter
    // when mowAt returns — not after a later tick or storage echo.
    engine.mowAt(120, 90);
    const after = engine.getColumns();
    const cut = after.filter((h, i) => h < before[i]);
    expect(cut.length).toBeGreaterThan(0);
    expect(Math.max(...cut)).toBeLessThan(0.85);
    expect(Math.min(...cut)).toBeGreaterThan(0);

    // A stale / in-flight snapshot from storage must not restore the uncut field.
    engine.setColumns(before);
    expect(engine.getColumns()).toEqual(after);

    // Once storage has caught up, later growth can raise columns again.
    engine.setColumns(after);
    const grown = after.map(() => 0.95);
    engine.setColumns(grown);
    expect(engine.getColumns()).toEqual(grown);

    engine.destroy();
  });

  it('pullAt zeros the patch immediately', () => {
    const engine = engineWith(Array.from({ length: 64 }, () => 0.8));
    engine.pullAt(200);
    const after = engine.getColumns();
    expect(after.some((h) => h === 0)).toBe(true);
    engine.setColumns(Array.from({ length: 64 }, () => 0.8));
    expect(engine.getColumns().some((h) => h === 0)).toBe(true);
    engine.destroy();
  });
});

describe('ecology updates in engine', () => {
  installDomStubs();

  it('setEcology rebuilds plants without losing height columns', () => {
    const columns = Array.from({ length: 64 }, () => 0.75);
    const engine = engineWith(columns);
    const eco1 = initialEcology(11, 1000);
    const eco2 = { ...eco1, steps: 1, regrowth: eco1.regrowth.map((r, i) => (i === 0 ? 1 : r)) };
    engine.setEcology(eco1);
    engine.setEcology(eco2);
    expect(engine.getColumns()).toEqual(columns);
    engine.destroy();
  });
});

describe('tiny animal hit testing', () => {
  installDomStubs();

  it('picks up every animal and egg from nearby clicks but ignores distant clicks', () => {
    const now = Date.now();
    for (const kind of ANIMAL_KINDS) {
      for (const hatched of [true, false]) {
        const engine = createGrass(fakeCanvas(), {
          still: true,
          reducedMotion: true,
          pointer: null,
          wind: false,
          animals: [
            {
              id: kind,
              kind,
              x: 200,
              placedAt: now,
              hatchedAt: hatched ? now - 1000 : now + 60_000,
            },
          ],
        });
        expect(engine.animalAt(200, 170)).toBe(kind);
        expect(engine.animalAt(200, 140)).toBe(kind);
        expect(engine.animalAt(200, 100)).toBeNull();
        expect(engine.animalAt(240, 170)).toBeNull();
        expect(engine.pickupAnimalAt(200, 140)).toBe(kind);
        engine.destroy();
      }
    }
  });

  it('prefers a directly clicked animal over a neighboring animal padding', () => {
    const now = Date.now();
    const engine = createGrass(fakeCanvas(), {
      still: true,
      reducedMotion: true,
      pointer: null,
      wind: false,
      animals: [
        { id: 'turtle', kind: 'turtle', x: 200, placedAt: now - 2000, hatchedAt: now - 1000 },
        { id: 'frog', kind: 'frog', x: 250, placedAt: now - 2000, hatchedAt: now - 1000 },
      ],
    });
    expect(engine.animalAt(222, 170)).toBe('turtle');
    expect(engine.animalAt(232, 170)).toBe('frog');
    engine.destroy();
  });
});

describe('animal depth among long grass', () => {
  installDomStubs();

  const now = Date.now();
  const candidates: MeadowAnimal[] = Array.from({ length: 20 }, (_, i) => ({
    id: 'chicken-' + (now + i * 1000) + '-0',
    kind: 'chicken',
    x: 200,
    placedAt: now - 10_000,
    hatchedAt: now - 5000,
  }));
  const layers = syncActors([], candidates, 128, now);
  const behind = candidates[layers.findIndex((a) => a.behindGrass)];
  const front = candidates[layers.findIndex((a) => !a.behindGrass)];

  function scene(coverage: number) {
    let data = new Uint8ClampedArray();
    let width = 0;
    let height = 0;
    const canvas = fakeCanvas();
    const ctx = {
      imageSmoothingEnabled: false,
      createImageData: (w: number, h: number) => {
        width = w;
        height = h;
        data = new Uint8ClampedArray(w * h * 4);
        return { data, width: w, height: h };
      },
      putImageData: () => {},
    };
    canvas.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
    const engine = createGrass(canvas, {
      coverage,
      still: true,
      reducedMotion: true,
      pointer: null,
      wind: false,
      bees: 0,
      flowerEvery: 0,
    });
    const render = (animals: MeadowAnimal[]) => {
      engine.setAnimals([]);
      engine.setAnimals(animals);
      engine.redraw();
      return data.slice();
    };
    const same = (a: Uint8ClampedArray, b: Uint8ClampedArray, x: number, y: number) => {
      const i = (y * width + x) * 4;
      return [0, 1, 2, 3].every((c) => a[i + c] === b[i + c]);
    };
    return { engine, render, same, size: () => ({ width, height }) };
  }

  it('draws some animals partly behind long grass and others in front', () => {
    const s = scene(1);
    const grass = s.render([]);
    const { width, height } = s.size();
    let covered = 0;
    let visible = 0;

    for (const kind of ANIMAL_KINDS) {
      for (let x = 10; x < width - 10; x += 7) {
        const b = { ...behind, kind, x: x * 5 };
        const f = { ...front, kind, x: x * 5 };
        const frontImage = s.render([f]);
        const backImage = s.render([b]);
        let animalVisible = 0;
        for (let y = height - 16; y < height; y++) {
          for (let px = x - 6; px <= x + 6; px++) {
            if (!s.same(backImage, grass, px, y)) animalVisible++;
            if (!s.same(backImage, frontImage, px, y)) {
              expect(s.same(backImage, grass, px, y)).toBe(true);
              covered++;
            }
          }
        }
        expect(animalVisible).toBeGreaterThan(0);
        visible += animalVisible;
        expect(s.engine.animalAt(x * 5 + 1, (height - 4) * 5 + 1)).toBe(b.id);
      }
    }
    expect(covered).toBeGreaterThan(0);
    expect(visible).toBeGreaterThan(covered);
    s.engine.destroy();
  });

  it('shows background animals fully when the grass is short or removed', () => {
    for (const coverage of [0, 0.03]) {
      const s = scene(coverage);
      expect(s.render([behind])).toEqual(s.render([front]));
      s.engine.destroy();
    }
  });

  it('picks up the foreground animal first and can pick up animals behind grass', () => {
    const s = scene(1);
    const grass = s.render([]);
    const { width, height } = s.size();
    let found = false;
    for (let x = 10; x < width - 10 && !found; x++) {
      const b = { ...behind, x: x * 5 };
      const f = { ...front, x: x * 5 };
      const backImage = s.render([b]);
      const frontImage = s.render([f]);
      for (let y = height - 12; y < height - 2 && !found; y++) {
        for (let px = x - 4; px <= x + 4; px++) {
          if (!s.same(backImage, frontImage, px, y) && s.same(backImage, grass, px, y)) {
            const cssX = px * 5 + 1;
            const cssY = y * 5 + 1;
            s.render([f, b]);
            expect(s.engine.animalAt(cssX, cssY)).toBe(f.id);
            s.render([b]);
            expect(s.engine.pickupAnimalAt(cssX, cssY)).toBe(b.id);
            expect(s.engine.getColumns().every((c) => c === 1)).toBe(true);
            found = true;
            break;
          }
        }
      }
    }
    expect(found).toBe(true);
    s.engine.destroy();
  });
});

describe('fixed-timestep loop and rAF safety', () => {
  installDomStubs();

  function withManualRaf() {
    const g = globalThis as typeof globalThis & {
      requestAnimationFrame: typeof requestAnimationFrame;
      cancelAnimationFrame: typeof cancelAnimationFrame;
    };
    const origRaf = g.requestAnimationFrame;
    const origCancel = g.cancelAnimationFrame;
    let nextId = 1;
    const pending = new Map<number, FrameRequestCallback>();
    g.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      const id = nextId++;
      pending.set(id, cb);
      return id;
    }) as typeof requestAnimationFrame;
    g.cancelAnimationFrame = ((id: number) => {
      pending.delete(id);
    }) as typeof cancelAnimationFrame;
    return {
      pending,
      flush(ts: number) {
        const cbs = Array.from(pending.values());
        pending.clear();
        for (const cb of cbs) cb(ts);
      },
      restore() {
        g.requestAnimationFrame = origRaf;
        g.cancelAnimationFrame = origCancel;
      },
    };
  }

  it('never leaks duplicate rAF loops when animals peck, nibble, or hatch', () => {
    const raf = withManualRaf();
    try {
      const now = Date.now();
      const animals: MeadowAnimal[] = [
        { id: 'chick-1', kind: 'chicken', x: 100, placedAt: now - 10_000, hatchedAt: now - 5000 },
        { id: 'duck-1', kind: 'duckling', x: 180, placedAt: now - 10_000, hatchedAt: now - 5000 },
        { id: 'rabbit-1', kind: 'rabbit', x: 260, placedAt: now - 10_000, hatchedAt: now - 5000 },
        { id: 'turtle-1', kind: 'turtle', x: 340, placedAt: now - 10_000, hatchedAt: now - 5000 },
        { id: 'egg-1', kind: 'frog', x: 420, placedAt: now, hatchedAt: now + 10 },
      ];
      const engine = createGrass(fakeCanvas(), {
        coverage: 0.9,
        still: false,
        pointer: null,
        wind: true,
        animals,
      });
      let maxPending = raf.pending.size;
      let ts = 1000;
      for (let i = 0; i < 600; i++) {
        ts += 1000 / 60;
        raf.flush(ts);
        if (raf.pending.size > maxPending) maxPending = raf.pending.size;
      }
      expect(maxPending).toBe(1);
      expect(raf.pending.size).toBe(1);
      engine.destroy();
      expect(raf.pending.size).toBe(0);
    } finally {
      raf.restore();
    }
  });

  it('caps draw rate at 120Hz and clamps large tab-return gaps', () => {
    const raf = withManualRaf();
    try {
      let draws = 0;
      const canvas = fakeCanvas();
      const origGetCtx = canvas.getContext;
      canvas.getContext = (() => {
        const ctx = (origGetCtx as unknown as () => Record<string, unknown>)();
        return {
          ...ctx,
          putImageData: () => {
            draws++;
          },
        };
      }) as unknown as HTMLCanvasElement['getContext'];

      const engine = createGrass(canvas, {
        coverage: 0.8,
        still: false,
        pointer: null,
        wind: true,
      });
      engine.setPointer(100, 100);
      draws = 0;

      // 120Hz for 1 simulated second (120 frames at 8.333ms) should draw at most ~60 times.
      let ts = performance.now();
      raf.flush(ts);
      for (let i = 0; i < 120; i++) {
        ts += 1000 / 120;
        raf.flush(ts);
      }
      expect(draws).toBeGreaterThanOrEqual(55);
      expect(draws).toBeLessThanOrEqual(62);

      // A huge 10-second gap (returning to a hidden tab) clamps cleanly to a single frame draw.
      draws = 0;
      ts += 10_000;
      raf.flush(ts);
      expect(draws).toBe(1);

      engine.destroy();
    } finally {
      raf.restore();
    }
  });

  it('ignores cloned identical ecology snapshots without redrawing', () => {
    let draws = 0;
    const canvas = fakeCanvas();
    const origGetCtx = canvas.getContext;
    canvas.getContext = (() => {
      const ctx = (origGetCtx as unknown as () => Record<string, unknown>)();
      return {
        ...ctx,
        putImageData: () => {
          draws++;
        },
      };
    }) as unknown as HTMLCanvasElement['getContext'];

    const eco = initialEcology(11, 1000);
    const engine = createGrass(canvas, {
      coverage: 0.7,
      ecology: eco,
      still: true,
      pointer: null,
      wind: false,
    });
    draws = 0;
    engine.setEcology(JSON.parse(JSON.stringify(eco)));
    expect(draws).toBe(0);
    engine.destroy();
  });

  function timingHarness(idle: boolean) {
    const raf = withManualRaf();
    let steps = 0;
    let draws = 0;
    const wallTime = Date.now();
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => {
      steps++;
      return wallTime;
    });
    const perf = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const canvas = fakeCanvas(160, 100);
    const ctx = canvas.getContext('2d')!;
    ctx.putImageData = () => {
      draws++;
    };
    canvas.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
    const engine = createGrass(canvas, { coverage: 0.5, still: false, pointer: null, wind: true });

    return {
      frame(ts: number) {
        if (!idle) {
          perf.mockReturnValue(ts);
          engine.setPointer(null);
        }
        steps = 0;
        draws = 0;
        raf.flush(ts);
        expect(draws).toBe(steps > 0 ? 1 : 0);
        return steps;
      },
      close() {
        engine.destroy();
        clock.mockRestore();
        perf.mockRestore();
        raf.restore();
      },
    };
  }

  describe.each([false, true])('stable frame cadence (idle: %s)', (idle) => {
    it.each([30, 60, 75, 120, 144])('keeps consistent speed and cadence at %i Hz', (hz) => {
      for (const mode of ['exact', 'below', 'above', 'alternating', 'random'] as const) {
        const h = timingHarness(idle);
        try {
          const start = 10_000;
          h.frame(start);
          let seed = 7;
          const sequence: number[] = [];
          for (let i = 1; i <= hz * 3; i++) {
            seed = (seed * 16807) % 2147483647;
            const jitter =
              mode === 'below'
                ? -0.000001
                : mode === 'above'
                  ? 0.000001
                  : mode === 'alternating'
                    ? i % 2 === 1
                      ? -0.3
                      : 0.3
                    : mode === 'random'
                      ? (seed / 2147483647) * 2 - 1
                      : 0;
            sequence.push(h.frame(start + (i * 1000) / hz + jitter));
          }
          const total = sequence.reduce((sum, n) => sum + n, 0);
          expect(Math.abs(total - 180)).toBeLessThanOrEqual(1);
          if (hz === 30) {
            expect(sequence).toEqual(Array(sequence.length).fill(2));
          } else if (hz === 60) {
            expect(sequence).toEqual(sequence.map((_, i) => (idle ? (i % 2 === 1 ? 2 : 0) : 1)));
          } else if (idle) {
            expect(sequence.every((n) => n === 0 || n === 2)).toBe(true);
            expect(sequence.filter((n) => n > 0)).toHaveLength(90);
          } else {
            expect(sequence.every((n) => n === 0 || n === 1)).toBe(true);
          }
        } finally {
          h.close();
        }
      }
    });

    it('waits until the next frame is due and preserves early-frame time debt', () => {
      const h = timingHarness(idle);
      try {
        const interval = (1000 / 60) * (idle ? 2 : 1);
        const expected = idle ? 2 : 1;
        let ts = 10_000;
        expect(h.frame(ts)).toBe(0);
        expect(h.frame((ts += interval - 3))).toBe(0);
        expect(h.frame((ts += 2))).toBe(expected);
        expect(h.frame(ts)).toBe(0);
        expect(h.frame((ts += 2))).toBe(0);
        expect(h.frame((ts += interval - 1))).toBe(expected);
      } finally {
        h.close();
      }
    });
  });
});
