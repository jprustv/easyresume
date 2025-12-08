#!/usr/bin/env node
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
if (!args || args.length === 0) {
  console.error('Usage: run-jest.cjs <unit|integration> [pattern]');
  process.exit(1);
}
const scope = args[0];
const allowed = ['unit', 'integration'];
if (!allowed.includes(scope)) {
  console.error(`Scope must be one of ${allowed.join(', ')}`);
  process.exit(1);
}
const extra = args.slice(1);
// Exclude any npm flags like --silent or other option-like strings passed to the script
const filteredExtra = extra.filter((a) => !a.startsWith('-'));
const baseArgs = [
  'jest',
  '--config', 'jest.config.cjs',
  '--passWithNoTests',
  '--runInBand',
  '--detectOpenHandles'
];

// Build a pretty command string for debug visibility (we'll add the testPathPattern below)
let cmdStr = `npx ${baseArgs.join(' ')}`;

// If user provided extra patterns, check for matching files under the chosen scope
if (filteredExtra.length > 0) {
  const scopeDir = path.join(process.cwd(), '__tests__', scope);
  let matches = [];
  if (fs.existsSync(scopeDir)) {
    const walk = (dir) => {
      for (const f of fs.readdirSync(dir)) {
        const fp = path.join(dir, f);
        if (fs.statSync(fp).isDirectory()) walk(fp);
        else matches.push(path.relative(process.cwd(), fp));
      }
    };
    walk(scopeDir);
    // filter matches
    matches = matches.filter((m) => filteredExtra.some((pat) => m.includes(pat)));
  }
  console.log('Test scope:', scope);
  if (matches.length > 0) {
    console.log(`Matching test files (${matches.length}):\n  ${matches.join('\n  ')}`);
  } else {
    console.log(`No matching test files found under __tests__/${scope} matching: ${filteredExtra.join(', ')}`);
    console.log('Aborting: no matching tests to run');
    process.exit(0);
  }
} else {
  console.log('Test scope:', scope);
  console.log('Jest command:', cmdStr);
}
// Build a single testPathPattern that restricts to scope and optional extra patterns
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let testPathPattern;
if (filteredExtra.length > 0) {
  const pat = filteredExtra.map((p) => escapeRegex(p)).join('|');
  testPathPattern = `__tests__/${scope}/.*(${pat})`;
} else {
  testPathPattern = `__tests__/${scope}`;
}
baseArgs.push(`--testPathPattern=${testPathPattern}`);
cmdStr = `npx ${baseArgs.join(' ')}`;
// Print the final jest command for transparency (after final pattern addition)
console.log('Final Jest command:', cmdStr);

// Prefer executing local jest binary directly via node for cross-platform
const jestBin = path.join(process.cwd(), 'node_modules', 'jest', 'bin', 'jest.js');
let res;
if (fs.existsSync(jestBin)) {
  const nodeArgs = [jestBin, ...baseArgs.slice(1)]; // drop 'jest' duplicate
  res = spawnSync('node', nodeArgs, { stdio: 'inherit' });
} else {
  const npxCommand = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  res = spawnSync(npxCommand, baseArgs, { stdio: 'inherit' });
}
if (res.error) {
  console.error('Failed to run jest:', res.error);
  process.exit(1);
}
if (res.status !== 0) {
  console.error(`Jest exited with status ${res.status}`);
  process.exit(res.status);
}
console.log('Jest run complete.');
process.exit(res.status || 0);
