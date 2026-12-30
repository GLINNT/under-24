process.env.TZ = "America/Toronto";
const { U24: U } = require("./core.js"), A = require("assert"); let n = 0; const ok = (a, b, m) => { A.deepStrictEqual(a, b, m); n++; };
const J = [{ id: 1, kind: "off" }, { id: 2, kind: "on" }, { id: 3, kind: "away" }, { id: 4, kind: "off" }, { id: 5, kind: "placement" }];
const S = (date, start, end, unpaid = 0, job = 1) => ({ id: Math.random(), date, start, end, unpaid, job }), D = (shifts, breaks = []) => ({ jobs: J, shifts, breaks });
ok(U.length(S("2027-01-11", "09:00", "17:00", 30)), 450, "unpaid break");
ok(U.split(S("2027-01-16", "22:00", "06:00")), [["2027-01-16", 120], ["2027-01-17", 360]], "overnight");
ok(U.split(S("2027-01-16", "18:00", "00:00")), [["2027-01-16", 360]], "ends at midnight");
ok(U.length(S("2027-01-11", "09:00", "10:00", 90)), 0, "break longer than shift");
ok(U.length(S("2027-03-13", "22:00", "06:00")), 420, "clocks go forward");
ok(U.length(S("2027-11-06", "22:00", "06:00")), 540, "clocks go back");
ok(U.weekOf("2027-01-17", 1), "2027-01-11", "Sunday belongs to Monday week"); ok(U.weekOf("2027-01-17", 0), "2027-01-17"); ok(U.weekOf("2027-01-01", 1), "2026-12-28", "over new year");
const wk = "2027-01-11", w = (s, b) => U.week(D(s, b), wk);
ok(w([S("2027-01-11", "09:00", "21:00"), S("2027-01-13", "09:00", "21:00", 0, 4)]).left, 0, "two jobs, exactly 24");
ok(w([S("2027-01-11", "09:00", "17:00", 0, 2), S("2027-01-12", "09:00", "17:00", 0, 3)]).total, 0, "on campus and foreign remote don't count");
ok(w([S("2027-01-11", "09:00", "17:00"), S("2027-01-15", "09:00", "17:00")], [{ from: "2027-01-15", to: "2027-01-20" }]).total, 480, "break days don't count");
ok(w([S("2027-01-11", "09:00", "17:00", 0, 5), S("2027-01-12", "09:00", "12:00")]).total, 180, "required placement doesn't count, the other job does");
const b = w([S("2027-01-15", "08:00", "20:00"), S("2027-01-17", "08:00", "16:00"), S("2027-01-18", "08:00", "20:00")]);
ok([b.total, b.busiest.total], [1200, 1920], "each week is under, 7 days in a row is over");
const one = S("2027-01-16", "22:00", "06:00"), d = D([one]);
ok(U.overlaps(d, S("2027-01-17", "05:00", "08:00")), one, "overlap past midnight"); ok(U.overlaps(d, S("2027-01-17", "06:00", "08:00")), undefined, "back to back is fine"); ok(U.overlaps(d, one), undefined, "not with itself");
// The night a break ends: Sunday isn't counted, but the hours after midnight belong to the first week of classes.
const xmas = [{ from: "2026-12-23", to: "2027-01-03" }], first = [S("2027-01-06", "17:00", "22:00"), S("2027-01-07", "17:00", "22:00"), S("2027-01-09", "09:00", "15:00"), S("2027-01-10", "09:00", "15:00")];
const c = U.check(D(first, xmas), S("2027-01-03", "22:00", "06:00"), 1);
ok([c.free, c.weeks.map(x => [x.from, x.left])], [false, [["2026-12-28", 1440], ["2027-01-04", -240]]], "a shift over Sunday midnight is checked in both weeks");
ok(U.check(D([], xmas), S("2027-01-02", "09:00", "21:00"), 1).free, true, "all inside the break");
ok(U.check(D([]), S("2027-01-13", "09:00", "10:00", 90), 1), { weeks: [], free: false }, "nothing worked");
// Every school: real dates in order, all in the winter term, and the same dates printed on the page.
const SCHOOLS = require("./schools.js"), page = require("fs").readFileSync(__dirname + "/reading-week.html", "utf8");
ok(new Set(SCHOOLS.map(s => s[0])).size, SCHOOLS.length, "no school twice");
for (const [, name, a, b, url] of SCHOOLS) {
  const days = Math.round((U.day(b) - U.day(a)) / 864e5) + 1, long = k => U.day(k).toLocaleDateString("en-CA", { month: "long", day: "numeric" });
  ok([U.key(U.day(a)), U.key(U.day(b)), days >= 4 && days <= 9, a > "2027-02-12" && b < "2027-03-08", url.startsWith("https://")], [a, b, true, true, true], name);
  ok(page.includes(`<dt>${name}</dt><dd><b>${long(a)} to ${a.slice(0, 7) === b.slice(0, 7) ? +b.slice(8) : long(b)}</b>`) && page.includes(url.replace(/&/g, "&amp;")), true, name + " on the page");
}
console.log(n, "checks passed");
