const U = U24, $ = i => document.getElementById(i), KEY = "under24", blank = () => ({ v: 1, first: 1, jobs: [], shifts: [], breaks: [] });
let data = blank(), broken = false, today = U.key(new Date());
try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) data = s; } catch { broken = true; }
let from = U.weekOf(today, data.first);
// Safari deletes a page's saved data after 7 days without a visit, but not for Home Screen apps.
const tab = (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) && !navigator.standalone;
function valid(s) {
  const D = /^\d{4}-\d\d-\d\d$/, T = /^\d\d:\d\d$/;
  return !!s && s.v === 1 && [0, 1].includes(s.first) && [s.jobs, s.shifts, s.breaks].every(Array.isArray)
    && s.jobs.every(j => typeof j.id === "string" && typeof j.name === "string" && ["off", "on", "away", "placement"].includes(j.kind))
    && s.shifts.every(x => typeof x.id === "string" && typeof x.job === "string" && D.test(x.date) && T.test(x.start) && T.test(x.end) && x.unpaid >= 0)
    && s.breaks.every(b => D.test(b.from) && D.test(b.to));
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(data)); broken = false; } catch { broken = true; } navigator.storage?.persist?.().catch(() => {}); draw(); }
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h} h ${r} min` : h || !r ? `${h} h` : `${r} min`; };
const nice = (k, o = { weekday: "short", month: "short", day: "numeric" }) => U.day(k).toLocaleDateString("en-CA", o);
const clock = t => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const job = i => data.jobs.find(j => j.id === i) || { name: "Work", kind: "off" }, KIND = { off: "Counts", on: "On campus, doesn't count", away: "Outside Canada, doesn't count", placement: "School placement, not counted" };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
function row(list, title, small, name, remove) {
  const li = el("li"), s = el("span", title), b = el("button", "Remove"); s.append(el("small", small)); b.setAttribute("aria-label", "Remove " + name); b.onclick = remove; li.append(s, b); list.append(li);
}
const mine = () => data.shifts.filter(s => U.split(s).some(([k]) => k >= from && k <= U.add(from, 6))).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
function draw() {
  const w = U.week(data, from), end = U.add(from, 6), over = w.left < 0, now = U.weekOf(today, data.first) === from;
  const free = Array.from({ length: 7 }, (_, i) => U.add(from, i)).filter(k => U.onBreak(k, data.breaks)).length;
  $("range").textContent = `${nice(from, { month: "short", day: "numeric" })} to ${nice(end, { month: "short", day: "numeric" })}`;
  $("week").className = over ? "over" : ""; $("big").textContent = free === 7 ? "No limit" : over ? `${hm(-w.left)} over` : `${hm(w.left)} left`;
  $("blocks").replaceChildren(...Array.from({ length: 24 }, (_, i) => { const x = el("i"), f = el("b"); f.style.height = Math.max(0, Math.min(1, w.total / 60 - i)) * 100 + "%"; x.append(f); return x; }));
  $("note").textContent = (free === 7 ? "School break all week." : `${hm(w.total)} of 24 h ${now ? "this week" : "that week"}.` + (free ? ` ${free} break ${free > 1 ? "days" : "day"} not counted.` : ""))
    + (over ? " Talk to your school's international student office." : "") + (broken ? " Your browser isn't saving this. Private mode can cause that." : "");
  const r = !over && w.busiest.total > U.LIMIT; $("roll").className = r ? "warn" : "";
  $("roll").textContent = r ? `Careful: the 7 days from ${nice(w.busiest.from)} add up to ${hm(w.busiest.total)}.` : "";
  $("iphone").hidden = !tab; $("moved").hidden = !data.shifts.length;
  const L = $("shifts"); L.replaceChildren(); for (const s of mine()) row(L, `${nice(s.date)}, ${hm(U.length(s))}`, `${job(s.job).name}, ${clock(s.start)} to ${clock(s.end)}${s.unpaid ? `, ${s.unpaid} min unpaid` : ""}`, "shift on " + nice(s.date), () => { data.shifts = data.shifts.filter(x => x !== s); store(); });
  if (!L.children.length) L.append(el("li", "Nothing yet.", "empty"));
  const prev = data.shifts.some(s => U.weekOf(s.date, data.first) === U.add(from, -7)); $("copy").hidden = !prev || data.shifts.some(s => U.weekOf(s.date, data.first) === from);
  const J = $("jobs"); J.replaceChildren(); for (const j of data.jobs) { const n = data.shifts.filter(s => s.job === j.id).length; row(J, j.name, KIND[j.kind], j.name, () => { if (n && !confirm(`Remove ${j.name} and its ${n} ${n > 1 ? "shifts" : "shift"}?`)) return; data.shifts = data.shifts.filter(s => s.job !== j.id); data.jobs = data.jobs.filter(x => x !== j); store(); }); }
  const keep = $("job").value; $("job").replaceChildren(...data.jobs.map(j => { const o = el("option", j.name); o.value = j.id; return o; })); if (data.jobs.some(j => j.id === keep)) $("job").value = keep; $("jobRow").hidden = data.jobs.length < 2;
  const B = $("breaks"); B.replaceChildren(); for (const b of data.breaks) row(B, `${nice(b.from)} to ${nice(b.to)}`, "Hours don't count", "break from " + nice(b.from), () => { data.breaks = data.breaks.filter(x => x !== b); store(); });
  $("first").value = data.first; preview(); paper();
}
const read = () => ({ id: "new", job: $("job").value || "", date: $("date").value, start: $("start").value, end: $("end").value, unpaid: Math.max(0, +$("unpaid").value || 0) });
function preview() {
  const p = $("preview"), s = read(); p.className = "full"; if (!s.date || !s.start || !s.end) { p.textContent = ""; return; }
  const { weeks, free } = U.check(data, s, data.first), over = weeks.find(w => w.left < 0), roll = weeks.find(w => w.busiest.total > U.LIMIT), clash = U.overlaps(data, s), night = s.end <= s.start ? ", ending the next day" : "";
  let t = `${hm(U.length(s))}${night}. `;
  if (clash) t += "This overlaps a shift you already saved.";
  else if (free && job(s.job).kind === "off") t += "It's in a school break, so it isn't counted.";
  else if (over) t += `This puts you ${hm(-over.left)} over ${over === weeks[1] ? `the next week, from ${nice(over.from)}` : "that week"}.`;
  else if (roll) t += `You'd be under for the week, but 7 days in a row would reach ${hm(roll.busiest.total)}.`;
  else if (weeks.length) t += `You'd have ${hm(weeks[0].left)} left that week${weeks[1] ? `, and ${hm(weeks[1].left)} the week after` : ""}.`;
  if (clash || (over && !(free && job(s.job).kind === "off"))) p.className = "full bad"; p.textContent = t;
}
function paper() {
  const P = $("paper"); P.replaceChildren(el("h1", "Record of work hours"), el("p", `Made ${nice(today, { dateStyle: "long" })} with Under 24, from shifts entered by the student. Unofficial.`));
  const days = U.perDay(data), groups = {}; for (const s of [...data.shifts].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))) (groups[U.weekOf(s.date, data.first)] ??= []).push(s);
  for (const [f, ss] of Object.entries(groups)) {
    const total = Array.from({ length: 7 }, (_, i) => days[U.add(f, i)] || 0).reduce((a, b) => a + b, 0), T = el("table"), H = el("tr"); H.append(...["Day", "Job", "Time", "Unpaid break", "Hours", "Type"].map(x => el("th", x))); T.append(H);
    for (const s of ss) { const r = el("tr"); r.append(...[nice(s.date), job(s.job).name, `${clock(s.start)} to ${clock(s.end)}`, s.unpaid ? s.unpaid + " min" : "", hm(U.length(s)), { off: "Off campus", on: "On campus", away: "Remote, outside Canada", placement: "School placement" }[job(s.job).kind]].map(x => el("td", x))); T.append(r); }
    P.append(el("h2", `Week of ${nice(f, { dateStyle: "long" })}: ${hm(total)} counted off campus`), T);
  }
  if (data.breaks.length) P.append(el("h2", "School breaks entered"), ...data.breaks.map(b => el("p", `${nice(b.from, { dateStyle: "long" })} to ${nice(b.to, { dateStyle: "long" })}`)));
}
function download(name, text, type) { const a = el("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
let typing = false; // a shift is half entered
const go = f => { typing = false; from = f; const k = U.weekOf(today, data.first) === f ? today : f; $("date").value = k; draw(); };
$("prev").onclick = () => go(U.add(from, -7)); $("next").onclick = () => go(U.add(from, 7));
$("add").oninput = () => { typing = true; preview(); };
$("add").onsubmit = e => { e.preventDefault(); const s = read(); if (U.overlaps(data, s) || !U.length(s)) { preview(); if (!U.length(s)) { $("preview").className = "full bad"; $("preview").textContent = "The unpaid break is as long as the shift."; } return; }
  if (!data.jobs.length) data.jobs.push({ id: id(), name: "My job", kind: "off" }); if (!data.jobs.some(j => j.id === s.job)) s.job = data.jobs[0].id; s.id = id(); data.shifts.push(s); typing = false; from = U.weekOf(s.date, data.first); $("date").value = U.add(s.date, 1); store(); $("preview").className = "full"; $("preview").textContent = `Saved ${nice(s.date)}.`; $("week").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); };
$("copy").onclick = () => { for (const s of data.shifts.filter(s => U.weekOf(s.date, data.first) === U.add(from, -7))) { const n = { ...s, id: id(), date: U.add(s.date, 7) }; if (!U.overlaps(data, n)) data.shifts.push(n); } store(); };
$("addJob").onsubmit = e => { e.preventDefault(); const n = $("jobName").value.trim(); if (!n) return; data.jobs.push({ id: id(), name: n, kind: $("jobKind").value }); e.target.reset(); store(); };
$("addBreak").onsubmit = e => { e.preventDefault(); let a = $("bf").value, b = $("bt").value; if (b < a) [a, b] = [b, a]; data.breaks.push({ from: a, to: b }); data.breaks.sort((x, y) => x.from.localeCompare(y.from)); e.target.reset(); store(); };
$("preset").append(...SCHOOLS.map(s => new Option(s[1], s[0])));
$("preset").onchange = e => { const s = SCHOOLS.find(x => x[0] === e.target.value); $("bf").value = s ? s[2] : ""; $("bt").value = s ? s[3] : ""; };
$("first").onchange = e => { data.first = +e.target.value; from = U.weekOf($("date").value || today, data.first); store(); };
$("print").onclick = () => print();
$("csv").onclick = () => { const q = s => { s = String(s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; download("work-hours.csv", "\ufeff" + [["Date", "Job", "Where", "Start", "End", "Unpaid minutes", "Hours"], ...data.shifts.map(s => [s.date, job(s.job).name, KIND[job(s.job).kind], s.start, s.end, s.unpaid, (U.length(s) / 60).toFixed(2)])].map(r => r.map(q).join(",")).join("\r\n"), "text/csv"); };
$("save").onclick = () => download(`under24-backup-${today}.json`, JSON.stringify(data), "application/json");
$("load").onclick = () => $("file").click();
$("file").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; let s; try { s = JSON.parse(await f.text()); } catch {} if (!valid(s)) return alert("That isn't an Under 24 backup."); if (data.shifts.length && !confirm("Replace what's here with the backup?")) return; data = s; from = U.weekOf(today, data.first); store(); };
// Open in two tabs? Take in what the other one saved, or the next save here would wipe it.
function sync() {
  const was = today, here = from === U.weekOf(was, data.first); today = U.key(new Date());
  if (!broken) try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) data = s; } catch { /* keep what's here */ }
  // Phones keep this open for days: move on to the new week, but leave a half-typed shift alone.
  if (today !== was) { if (here) from = U.weekOf(today, data.first); if ($("date").value === was && !typing) $("date").value = today; }
  draw();
}
addEventListener("storage", e => { if (e.key === KEY) sync(); });
addEventListener("pageshow", e => { if (e.persisted) sync(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
$("date").value = today; draw();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
