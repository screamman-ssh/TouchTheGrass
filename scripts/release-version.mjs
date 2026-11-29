#!/usr/bin/env bun
/**
 * Bump the single source-of-truth version (root package.json) and sync it to every
 * workspace package.json — including apps/extension, which WXT copies into the
 * store manifest. Manifest versions are plain dotted numbers (X.Y.Z) only.
 *
 *   bun run release:version patch|minor|major|X.Y.Z
 *   bun run release:version 0.2.0 --dry-run
 *   bun run release:version notes          # print the changelog section for the current version
 *   bun run release:version check          # all package.json files share one X.Y.Z
 *
 * The bump command updates CHANGELOG.md, commits `chore(release): vX.Y.Z` and
 * tags `vX.Y.Z`. It does not push.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'https://github.com/screamman-ssh/TouchTheGrass';
const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)$/;

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const positional = args.filter((a) => !a.startsWith('--'));
const dryRun = flags.has('--dry-run');
const noGit = flags.has('--no-git');
const cmd = positional[0];

function read(p) {
  return readFileSync(p, 'utf8');
}
function write(p, s) {
  writeFileSync(p, s);
}
function rel(p) {
  return relative(ROOT, p).replaceAll('\\', '/');
}

export function packageJsonFiles(root = ROOT) {
  const files = [join(root, 'package.json')];
  for (const dir of ['apps', 'packages']) {
    const abs = join(root, dir);
    if (!existsSync(abs)) continue;
    for (const name of readdirSync(abs, { withFileTypes: true })) {
      if (!name.isDirectory()) continue;
      const p = join(abs, name.name, 'package.json');
      if (existsSync(p)) files.push(p);
    }
  }
  return files;
}

export function bumpVersion(current, spec) {
  if (VERSION_RE.test(spec)) return spec;
  const m = VERSION_RE.exec(current);
  if (!m) throw new Error(`Current version "${current}" is not a plain X.Y.Z store version`);
  const major = +m[1],
    minor = +m[2],
    patch = +m[3];
  if (spec === 'major') return `${major + 1}.0.0`;
  if (spec === 'minor') return `${major}.${minor + 1}.0`;
  if (spec === 'patch') return `${major}.${minor}.${patch + 1}`;
  throw new Error(`Usage: bun run release:version <patch|minor|major|X.Y.Z>  (got "${spec}")`);
}

export function extractNotes(changelog, version) {
  const re = new RegExp(
    `^## \\[${version.replaceAll('.', '\\.')}\\][^\\n]*\\n+([\\s\\S]*?)(?=^## \\[|^\\[)`,
    'm',
  );
  const m = changelog.match(re);
  if (!m) throw new Error(`No "## [${version}]" section in CHANGELOG.md`);
  return m[0].trimEnd() + '\n';
}

export function applyChangelog(changelog, newVersion, date) {
  if (!/^## \[Unreleased\]/m.test(changelog)) {
    throw new Error('CHANGELOG.md must have an "## [Unreleased]" section');
  }
  if (new RegExp(`^## \\[${newVersion.replaceAll('.', '\\.')}\\]`, 'm').test(changelog)) {
    throw new Error(`CHANGELOG.md already has a section for ${newVersion}`);
  }
  const re = /^## \[Unreleased\]\s*\n+([\s\S]*?)(?=^## \[)/m;
  const m = changelog.match(re);
  if (!m) throw new Error('CHANGELOG.md: [Unreleased] must be followed by a version heading');
  const body = m[1].trim();
  const notes = body || '### Changed\n\n- Routine release.';
  let next = changelog.replace(re, `## [Unreleased]\n\n## [${newVersion}] - ${date}\n\n${notes}\n\n`);
  if (/^\[Unreleased\]:/m.test(next)) {
    next = next.replace(/^\[Unreleased\]:.*$/m, `[Unreleased]: ${REPO}/compare/v${newVersion}...HEAD`);
  } else {
    next = next.trimEnd() + `\n\n[Unreleased]: ${REPO}/compare/v${newVersion}...HEAD\n`;
  }
  if (!new RegExp(`^\\[${newVersion.replaceAll('.', '\\.')}\\]:`, 'm').test(next)) {
    next = next.replace(
      /^\[Unreleased\]:.*$/m,
      (line) => `${line}\n[${newVersion}]: ${REPO}/releases/tag/v${newVersion}`,
    );
  }
  return next;
}

function rootVersion(root = ROOT) {
  return JSON.parse(read(join(root, 'package.json'))).version;
}

function checkVersions(root = ROOT) {
  const files = packageJsonFiles(root);
  const versions = files.map((p) => ({ file: rel(p), version: JSON.parse(read(p)).version }));
  const v = versions[0].version;
  if (!VERSION_RE.test(v)) throw new Error(`${versions[0].file} version "${v}" is not a plain X.Y.Z`);
  const drift = versions.filter((x) => x.version !== v);
  if (drift.length) {
    throw new Error(
      `Version drift: root is ${v}, but ${drift.map((d) => `${d.file}=${d.version}`).join(', ')}`,
    );
  }
  return { version: v, files: versions.map((x) => x.file) };
}

function git(args, opts = {}) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', ...opts }).trim();
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function setVersions(files, version) {
  for (const p of files) {
    const json = JSON.parse(read(p));
    json.version = version;
    write(p, JSON.stringify(json, null, 2) + '\n');
  }
}

function runCheck() {
  const { version, files } = checkVersions();
  console.log(`OK  v${version}  (${files.length} package.json files)`);
}

function runNotes() {
  const v = rootVersion();
  process.stdout.write(extractNotes(read(join(ROOT, 'CHANGELOG.md')), v));
}

function runBump(spec) {
  const current = rootVersion();
  const next = bumpVersion(current, spec);
  if (next === current) throw new Error(`Already at ${current}`);
  const pkgs = packageJsonFiles();
  checkVersions();
  const changelogPath = join(ROOT, 'CHANGELOG.md');
  const newLog = applyChangelog(read(changelogPath), next, today());

  console.log(`v${current} → v${next}`);
  for (const p of pkgs) console.log(`  version ${rel(p)}`);
  console.log('  CHANGELOG.md');
  if (dryRun) {
    console.log('\n[dry-run] no files written, no commit, no tag');
    const preview = extractNotes(newLog, next);
    console.log('\nChangelog section that would be added:\n');
    process.stdout.write(preview);
    return;
  }

  if (!noGit) {
    let porcelain;
    try {
      porcelain = git(['status', '--porcelain']);
    } catch {
      throw new Error('Not a git repository');
    }
    const allowed = new Set(['CHANGELOG.md', ...pkgs.map(rel)]);
    const blocked = porcelain
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => l.replace(/^\S+\s+/, '').replace(/^"(.*)"$/, '$1'))
      .filter((f) => !allowed.has(f));
    if (blocked.length) {
      throw new Error(
        `Working tree has unrelated changes (commit or stash them first):\n  ${blocked.join('\n  ')}`,
      );
    }
  }

  setVersions(pkgs, next);
  write(changelogPath, newLog);
  if (noGit) {
    console.log('\n[--no-git] files updated, no commit or tag');
    return;
  }
  git(['add', ...pkgs.map(rel), 'CHANGELOG.md']);
  git(['commit', '-m', `chore(release): v${next}`]);
  git(['tag', `v${next}`]);
  console.log(`\nCommitted and tagged v${next}. Push with:\n  git push origin main --follow-tags`);
}

try {
  if (!cmd || cmd === 'help' || flags.has('--help')) {
    console.log(
      'Usage:\n  bun run release:version <patch|minor|major|X.Y.Z> [--dry-run] [--no-git]\n  bun run release:version notes\n  bun run release:version check',
    );
    process.exit(cmd ? 0 : 1);
  }
  if (cmd === 'check') runCheck();
  else if (cmd === 'notes') runNotes();
  else runBump(cmd);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
