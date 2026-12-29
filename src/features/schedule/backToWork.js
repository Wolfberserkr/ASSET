// Which back-to-work days must be a shift. The day after an absence normally has to be worked, but
// cross-training (code 7) is worked every day it is entered for, so five training days in a row
// already reach the legal limit and the next day can't be a shift (Mon–Fri training → Saturday).
// Vacation and sick leave keep their normal days off inside them, so they are never exempt.
// Pure module (no DOM/Supabase), unit-testable in plain Node.

export const TRAINING = 7;
const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`; // m = 0-11

// Training days in a row ending the day before `day` (1-31). If they reach back to the 1st, the days
// already worked at the end of last month (`carry`) count too.
function trainingRun(absences, id, y, m, day, carry) {
  const mine = absences.filter((a) => a.id === id && a.type === TRAINING);
  const on = (k) => mine.some((a) => k >= a.from && (!a.ret || k < a.ret));
  let n = 0;
  for (let d = day - 1; d >= 1; d--) { if (!on(iso(y, m, d))) return n; n++; }
  // reached the 1st: training entered for last month, or the streak carried in from it
  let before = 0;
  for (let back = 0; back < 31; back++) {
    const t = new Date(y, m, -back);
    if (!on(iso(t.getFullYear(), t.getMonth(), t.getDate()))) break;
    before++;
  }
  return n + Math.max(before, n ? carry || 0 : 0);
}

// Returns 'i:d' keys (d 0-based), i = index in ids. absent[i][d] = absence code or null.
// streak[i] = days worked in a row at the end of the month before.
export function backToWorkDays({ absences, ids, y, m, days, absent, streak = [], maxRun }) {
  const out = [];
  absences.forEach((a) => {
    const i = ids.indexOf(a.id);
    if (i < 0 || !a.ret) return;
    for (let d = 0; d < days; d++) {
      if (iso(y, m, d + 1) !== a.ret || absent[i][d]) continue;
      if (a.type === TRAINING && trainingRun(absences, a.id, y, m, d + 1, streak[i]) >= maxRun) continue;
      out.push(`${i}:${d}`);
    }
  });
  return out;
}
