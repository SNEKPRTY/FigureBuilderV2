#!/usr/bin/env node
// Runs the rule hooks of each repo one folder below a session that starts above them. rules.mjs --install-user
// copies this file to ~/.claude/hooks/kit-rules-launch.mjs and runs it with --install-settings once.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { homedir } from 'node:os';

const COMMAND = 'node "$HOME/.claude/hooks/kit-rules-launch.mjs"';
const EVENTS = { SessionStart: null, PreToolUse: 'Bash|mcp__.*', PostToolUse: 'Bash|mcp__.*', Stop: null };

if (process.argv[2] === '--install-settings') {
  const file = join(homedir(), '.claude/settings.json');
  let settings = {};
  try { settings = JSON.parse(readFileSync(file, 'utf8')); } catch {}
  settings.hooks ??= {};
  let added = 0;
  for (const [event, matcher] of Object.entries(EVENTS)) {
    const list = (settings.hooks[event] ??= []);
    if (JSON.stringify(list).includes('kit-rules-launch.mjs')) continue;
    list.push({ ...(matcher ? { matcher } : {}), hooks: [{ type: 'command', command: COMMAND, timeout: 30 }] });
    added++;
  }
  mkdirSync(join(homedir(), '.claude'), { recursive: true });
  writeFileSync(file, JSON.stringify(settings, null, 2) + '\n');
  console.log(added ? 'Installed the rule-hook launcher in ~/.claude/settings.json.' : 'The rule-hook launcher was already installed.');
  process.exit(0);
}

const input = readFileSync(0, 'utf8');
let cwd = process.cwd();
try { cwd = JSON.parse(input).cwd || cwd; } catch {}
if (existsSync(join(cwd, '.claude/hooks/rules.mjs'))) process.exit(0); // the repo's own settings run its hooks
let code = 0;
for (const d of readdirSync(cwd, { withFileTypes: true })) {
  const script = join(cwd, d.name, '.claude/hooks/rules.mjs');
  if (!d.isDirectory() || !existsSync(script)) continue;
  const r = spawnSync(process.execPath, [script], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: join(cwd, d.name) } });
  process.stdout.write(r.stdout ?? '');
  process.stderr.write(r.stderr ?? '');
  if (r.status === 2) code = 2;
}
process.exit(code);
