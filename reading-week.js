const pick = document.getElementById("school"), out = document.getElementById("answer"), act = document.getElementById("acts"), date = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const nice = k => date(k).toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" });
pick.append(...SCHOOLS.map(s => new Option(s[1], s[0])));
const school = () => SCHOOLS.find(s => s[0] === pick.value);
function show() {
  const s = school(); act.hidden = !s; if (!s) { out.textContent = ""; return; }
  const n = new Date(), days = Math.round((date(s[2]) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5), over = n >= new Date(+date(s[3]) + 1.08e8);
  out.replaceChildren(Object.assign(document.createElement("b"), { textContent: `${nice(s[2])} to ${nice(s[3])}` }), over ? "That's over." : days > 1 ? `${days} days to go.` : days === 1 ? "It starts tomorrow." : "It's on now.", s[5] ? " " + s[5] : "");
}
pick.onchange = () => { show(); history.replaceState(null, "", pick.value ? "#" + pick.value : location.pathname); };
document.getElementById("ics").onclick = () => {
  const s = school(), c = k => k.replaceAll("-", ""), e = date(s[3]); e.setDate(e.getDate() + 1);
  const end = [e.getFullYear(), e.getMonth() + 1, e.getDate()].map(x => String(x).padStart(2, "0")).join("");
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GLINNT//Reading week//EN", "BEGIN:VEVENT", `UID:reading-week-2027-${s[0]}@glinnt.github.io`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${c(s[2])}`, `DTEND;VALUE=DATE:${end}`, "SUMMARY:Reading week", `DESCRIPTION:${s[1]}. Check your program's dates.`, "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" })); a.download = "reading-week-2027.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
};
pick.value = location.hash.slice(1); if (pick.selectedIndex < 0) pick.value = ""; show();
