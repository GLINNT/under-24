// Under 24: the counting. No page code here, so it can be tested on its own.
(function (root) {
  const LIMIT = 24 * 60, pad = n => String(n).padStart(2, "0");
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const add = (k, n) => { const d = day(k); d.setDate(d.getDate() + n); return key(d); };
  const weekOf = (k, first) => add(k, -((day(k).getDay() - first + 7) % 7));
  const at = (k, t) => { const [y, m, d] = k.split("-").map(Number), [h, i] = t.split(":").map(Number); return new Date(y, m - 1, d, h, i); };
  // Minutes worked on each date. A shift that ends at or before its start time ends the next day.
  function split(s) {
    const a = at(s.date, s.start), b = at(s.end > s.start ? s.date : add(s.date, 1), s.end), next = add(s.date, 1), mid = day(next);
    const parts = b > mid ? [[s.date, (mid - a) / 6e4], [next, (b - mid) / 6e4]] : [[s.date, (b - a) / 6e4]];
    let rest = Math.max(0, +s.unpaid || 0); // an unpaid break comes off the longer part first
    for (const p of [...parts].sort((x, y) => y[1] - x[1])) { const cut = Math.min(p[1], rest); p[1] -= cut; rest -= cut; }
    return parts.filter(p => p[1] > 0);
  }
  const length = s => split(s).reduce((n, p) => n + p[1], 0);
  const onBreak = (k, breaks) => breaks.some(b => k >= b.from && k <= b.to);
  // Only off-campus work on class days counts.
  function perDay(data) {
    const kind = Object.fromEntries(data.jobs.map(j => [j.id, j.kind])), out = {};
    for (const s of data.shifts) if ((kind[s.job] || "off") === "off") for (const [k, m] of split(s)) if (!onBreak(k, data.breaks)) out[k] = (out[k] || 0) + m;
    return out;
  }
  const sum = (days, from) => { let n = 0; for (let i = 0; i < 7; i++) n += days[add(from, i)] || 0; return n; };
  // The busiest 7 days in a row that touch this week.
  function busiest(days, from) {
    let best = { from, total: -1 };
    for (let i = -6; i <= 6; i++) { const f = add(from, i), t = sum(days, f); if (t > best.total) best = { from: f, total: t }; }
    return best;
  }
  const week = (data, from) => { const d = perDay(data), total = sum(d, from); return { total, left: LIMIT - total, busiest: busiest(d, from) }; };
  function overlaps(data, s) {
    const span = x => [at(x.date, x.start), at(x.end > x.start ? x.date : add(x.date, 1), x.end)], [a, b] = span(s);
    return data.shifts.filter(x => x.id !== s.id).find(x => { const [c, d] = span(x); return a < d && c < b; });
  }
  // What a new shift does to every week it touches. A Sunday night shift can land in two.
  function check(data, s, first) {
    const all = { ...data, shifts: [...data.shifts, s] }, days = split(s).map(p => p[0]);
    const weeks = [...new Set(days.map(k => weekOf(k, first)))].map(from => ({ from, ...week(all, from) }));
    return { weeks, free: days.length > 0 && days.every(k => onBreak(k, data.breaks)) };
  }
  root.U24 = { LIMIT, key, day, add, weekOf, split, length, onBreak, perDay, week, check, overlaps };
})(typeof module === "object" ? module.exports : window);
