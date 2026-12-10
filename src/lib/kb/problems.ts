// Which problem a report in #4471 really shows. causes.ts says where a report's tenant and channel
// point; the desk's own reading (desk-notes.json) says when the body shows something else.
import { causeOf, uniqueById, type Report, type Tenant } from '#lib/kb/causes';

export type Problem = 'parser' | 'hint' | 'one-day';

// The desk counts a report under its tenant's cause (CauseTable). A one-day move is not a day/month
// swap, so it gets its own problem too: those reports count in both rows, as the desk files them.
export function problemsOf(r: Report, t: Tenant | undefined, oneDayMove: readonly string[]): Problem[] {
  const cause = causeOf(r, t);
  return [...(cause ? [cause] : []), ...(oneDayMove.includes(r.id) ? (['one-day'] as const) : [])];
}

export type ProblemGroup = {
  problem: Problem | 'unplaced';
  count: number;
  tenants: number;
  taggedAs: Record<string, number>;
  firstSeen: string;
  lastSeen: string;
};

export function groupByProblem(
  all: Report[],
  ticket: number,
  tenantOf: (r: Report) => Tenant | undefined,
  oneDayMove: readonly string[],
): { merged: number; rows: number; groups: ProblemGroup[] } {
  const merged = uniqueById(all).filter((r) => r.mergedInto === ticket);
  const by = new Map<ProblemGroup['problem'], Report[]>();
  for (const r of merged) {
    const ps = problemsOf(r, tenantOf(r), oneDayMove);
    for (const p of ps.length ? ps : (['unplaced'] as const)) by.set(p, [...(by.get(p) ?? []), r]);
  }
  const groups = [...by.entries()]
    .map(([problem, rs]) => {
      const days = rs.map((r) => r.receivedAt.slice(0, 10)).sort();
      return {
        problem,
        count: rs.length,
        tenants: new Set(rs.map((r) => r.tenant)).size,
        taggedAs: rs.reduce<Record<string, number>>((n, r) => ({ ...n, [r.meta.intakeTag]: (n[r.meta.intakeTag] ?? 0) + 1 }), {}),
        firstSeen: days[0],
        lastSeen: days[days.length - 1],
      };
    })
    .sort((a, b) => b.count - a.count);
  return { merged: merged.length, rows: all.filter((r) => r.mergedInto === ticket).length, groups };
}
