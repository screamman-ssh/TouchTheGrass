import { describe, expect, it } from 'vitest';
import { ANIMAL_KINDS, initialEcology } from '@ttg/core';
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
