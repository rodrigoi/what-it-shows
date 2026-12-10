<script lang="ts">
  import reports from '#lib/data/reports-4471.json';
  import notes from '#lib/data/desk-notes.json';
  import type { Report } from '#lib/kb/causes';
  import { groupByProblem, type Problem } from '#lib/kb/problems';
  import { tenantOf } from '#lib/kb/locales';

  let {
    ticket,
    repo,
    tickets,
  }: { ticket: number; repo: string; tickets: Partial<Record<Problem, number>> } = $props();

  const LABEL: Record<Problem | 'unplaced', string> = {
    parser: 'shared parser reads dates month first',
    hint: 'booking-v3 form hint says MM/DD, form reads DD/MM',
    'one-day': 'booking moves by one day (time zone)',
    unplaced: 'no tenant on file',
  };

  const split = $derived(groupByProblem(reports as Report[], ticket, tenantOf, notes.oneDayMove));
  const tags = (t: Record<string, number>) =>
    Object.entries(t)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, n]) => `${tag} ×${n}`)
      .join(' · ');
</script>

<p class="sum">
  <strong>{split.merged}</strong> reports in #{ticket} ({split.rows} export rows, {split.rows - split.merged} repeated) ·
  <strong>{split.groups.length}</strong> problems
</p>
<p class="note">Counted as the desk counts: each report under its tenant's cause. A one-day move also counts in its own row.</p>

<table>
  <thead>
    <tr><th>problem</th><th>reports</th><th>tenants</th><th>intake tagged</th><th>seen</th><th>ticket</th></tr>
  </thead>
  <tbody>
    {#each split.groups as g (g.problem)}
      {@const n = g.problem === 'unplaced' ? undefined : tickets[g.problem]}
      <tr>
        <td><code>{g.problem}</code> {LABEL[g.problem]}</td>
        <td><strong>{g.count}</strong></td>
        <td>{g.tenants}</td>
        <td class="tags">{tags(g.taggedAs)}</td>
        <td>{g.firstSeen} → {g.lastSeen}</td>
        <td>{#if n}<a href="https://github.com/{repo}/issues/{n}">{repo}#{n}</a>{:else}none yet{/if}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .sum { font-size: 1.1rem; }
  .tags { color: var(--muted); font-size: 0.85em; }
  .note { color: var(--muted); font-size: 0.85em; }
</style>
