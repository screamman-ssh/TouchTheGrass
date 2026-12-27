import { describe, expect, it } from 'vitest';
import { isBridgeRequest, isOfficialPage } from './messages';
import { isExcluded, normalizeHost, defaultSettings } from './state';

describe('bridge security', () => {
  it('requires the official origin and the /TouchTheGrass/ path', () => {
    expect(isOfficialPage('https://screamman-ssh.github.io', '/TouchTheGrass/stats/')).toBe(true);
    expect(isOfficialPage('https://screamman-ssh.github.io', '/other-project/')).toBe(false);
    expect(isOfficialPage('https://evil.example', '/TouchTheGrass/')).toBe(false);
  });

  it('accepts only the documented command set', () => {
    const base = { source: 'ttg-web', v: 1, id: 'x' };
    expect(isBridgeRequest({ ...base, body: { cmd: 'getSnapshot' } })).toBe(true);
    expect(
      isBridgeRequest({
        ...base,
        body: { cmd: 'action', action: { type: 'placeEgg', kind: 'frog', x: 120 } },
      }),
    ).toBe(true);
    expect(
      isBridgeRequest({ ...base, body: { cmd: 'action', action: { type: 'setTool', tool: 'hand' } } }),
    ).toBe(false);
    expect(isBridgeRequest({ ...base, v: 2, body: { cmd: 'getSnapshot' } })).toBe(false);
  });
});

describe('exclusion list', () => {
  it('matches hosts and subdomains', () => {
    const s = { ...defaultSettings(), excludedHosts: ['example.com'] };
    expect(isExcluded(s, 'www.example.com')).toBe(true);
    expect(isExcluded(s, 'docs.example.com')).toBe(true);
    expect(isExcluded(s, 'example.org')).toBe(false);
    expect(normalizeHost('https://www.YouTube.com/watch?v=1')).toBe('youtube.com');
  });
});
