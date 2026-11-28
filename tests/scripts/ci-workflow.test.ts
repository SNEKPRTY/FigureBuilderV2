import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

type Step = { uses?: string; run?: string; name?: string; id?: string; with?: Record<string, unknown> };
type Job = { steps: Step[] };
const ci = Bun.YAML.parse(readFileSync('.github/workflows/ci.yml', 'utf8')) as { env?: Record<string, string>; jobs: Record<string, Job> };
const steps = Object.entries(ci.jobs).flatMap(([job, j]) => j.steps.map((s) => ({ job, ...s })));

describe('bun in CI', () => {
  test('one exact version, named once for the whole workflow', () => {
    expect(String(ci.env?.BUN_VERSION)).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('every setup-bun step uses that version', () => {
    const setups = steps.filter((s) => s.uses?.startsWith('oven-sh/setup-bun'));
    expect(setups.length).toBeGreaterThan(0);
    for (const s of setups) expect({ job: s.job, version: s.with?.['bun-version'] }).toEqual({ job: s.job, version: '${{ env.BUN_VERSION }}' });
  });

  test('every bun installed from npm uses that version', () => {
    const installs = steps.flatMap((s) => (s.run ?? '').split('\n').filter((l) => /npm (i|install)\b.*\bbun\b/.test(l)).map((line) => ({ job: s.job, line })));
    expect(installs.length).toBeGreaterThan(0);
    for (const i of installs) expect(i.line).toContain('"bun@$BUN_VERSION"');
  });
});

describe('the journey times', () => {
  test('each piece keeps its times in an artifact of their own', () => {
    const upload = ci.jobs.journeys!.steps.find((s) => s.uses?.startsWith('actions/upload-artifact') && String(s.with?.name).startsWith('journey-times-'));
    expect(upload?.with?.path).toBe('piece/times.xml');
  });

  test('main\'s times are fetched alone, and a failed download fails the job', () => {
    const fetch = ci.jobs['journey-pieces']!.steps.find((s) => s.run?.includes('gh run download'))!;
    expect(fetch.run).toContain("-p 'journey-times-*'");
    expect(fetch.run).not.toContain("'journeys-*'");
    expect(fetch.run).not.toMatch(/gh run download[^\n]*\|\|/);
  });
});
