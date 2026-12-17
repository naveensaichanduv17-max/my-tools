/* Regression tests for the astronomy and panchangam engine.
   Run:  node tests/check_dates.js
   Every expected value below was checked against a published source
   (Drik Panchang, Prokerala, AstroSage, or published new/full moon times).
   If a change makes any of these fail, the change is wrong. */
const A = require('../src/astro/astro.js');
const P = require('../src/panchangam/panchang.js');

let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails++; };
const IST = 'Asia/Kolkata';
const hm = ms => { const o = P.localDate(ms, IST); return o.hh*60 + o.mi; };
const near = (ms, h, m, tol) => Math.abs(hm(ms) - (h*60 + m)) <= tol;

/* 1. New and full moons (UT), tolerance 6 minutes */
const el = ms => A.rev(A.moonLon(A.jdOf(ms)).lon - A.sunLon(A.jdOf(ms)).lon);
function phaseTime(guess, target){
  const f = t => ((el(t) - target + 540) % 360) - 180;
  let a = guess - 2*864e5, b = a;
  for (let t = a; t < guess + 2*864e5; t += 36e5) if (f(t) < 0 && f(t + 36e5) >= 0) { a = t; b = t + 36e5; break; }
  for (let i = 0; i < 50; i++) { const m = (a + b)/2; if (f(m) < 0) a = m; else b = m; }
  return a;
}
for (const [iso, tgt] of [['2024-04-08T18:21Z', 0], ['2025-03-14T06:55Z', 180], ['2000-06-16T22:27Z', 180], ['2026-01-03T10:03Z', 180], ['2022-11-08T11:02Z', 180]]) {
  const k = Date.parse(iso), d = (phaseTime(k, tgt) - k)/6e4;
  ok(Math.abs(d) <= 6, `${tgt ? 'full' : 'new'} moon ${iso} within 6 min (got ${d.toFixed(1)} min)`);
}

/* 2. Sunrise / sunset */
const sr = A.sunEvent(Date.UTC(2025, 5, 21, 6, 30), 17.385, 78.487, -1);
ok(near(sr, 5, 42, 2), 'Hyderabad sunrise 21 Jun 2025 is 5:42 AM');
const ss = A.sunEvent(Date.UTC(2025, 11, 21, 6, 30), 28.614, 77.209, 1);
ok(near(ss, 17, 28, 2), 'Delhi sunset 21 Dec 2025 is 5:28 PM');

/* 3. Festival and Ekadasi dates (sunrise rule, India) */
const eluru = {name: 'Eluru', lat: 16.711, lon: 81.095, tz: IST};
const delhi = {name: 'Delhi', lat: 28.614, lon: 77.209, tz: IST};
const R = P.build(eluru, '2025-01-01', 1095);
const has = (key, name) => R.events.some(e => e.day.key === key && e.name.startsWith(name));
const expect = [
  ['2025-01-14', 'Makara Sankranti'], ['2025-02-26', 'Maha Shivaratri'], ['2025-03-30', 'Ugadi'], ['2025-04-06', 'Sri Rama Navami'],
  ['2025-08-08', 'Varalakshmi Vratam'], ['2025-08-27', 'Vinayaka Chavithi'], ['2025-10-02', 'Vijayadasami'], ['2025-10-20', 'Deepavali'],
  ['2025-12-30', 'Vaikuntha Ekadasi'], ['2026-01-14', 'Makara Sankranti'], ['2026-02-15', 'Maha Shivaratri'], ['2026-03-19', 'Ugadi'],
  ['2026-06-25', 'Nirjala Ekadasi'], ['2026-07-25', 'Tholi'], ['2026-12-20', 'Mokshada Ekadasi'],
  ['2027-01-03', 'Saphala Ekadasi'], ['2027-01-15', 'Makara Sankranti'], ['2027-02-02', 'Shattila Ekadasi'], ['2027-03-03', 'Vijaya Ekadasi'],
  ['2027-04-07', 'Ugadi'], ['2027-05-31', 'Hanuman Jayanti'], ['2027-06-14', 'Nirjala Ekadasi'], ['2027-12-09', 'Mokshada Ekadasi']
];
for (const [k, n] of expect) ok(has(k, n), `${n} on ${k}`);
ok(R.months.some(m => m.adhika && m.idx === 2 && P.localDate(m.s, IST).y === 2026), 'Adhika Jyeshtam in 2026');

/* 4. Tithi and parana times (Delhi, Drik Panchang), tolerance 6 minutes */
const D = P.build(delhi, '2026-12-01', 400);
const ek = name => D.events.find(e => e.type === 'ekadasi' && e.name.startsWith(name));
const m26 = D.events.find(e => e.type === 'ekadasi' && e.day.key === '2026-12-20');
ok(near(m26.seg.s, 22, 9, 6) && near(m26.seg.e, 20, 14, 6), 'Mokshada 2026 tithi 10:09 PM to 8:14 PM');
ok(near(m26.parana.start, 7, 10, 6) && near(m26.parana.end, 9, 13, 6), 'Mokshada 2026 parana 7:10 to 9:13 AM');
const s27 = ek('Saphala');
ok(near(s27.seg.s, 14, 24, 6) && near(s27.seg.e, 16, 8, 6), 'Saphala Jan 2027 tithi 2:24 PM to 4:08 PM');
ok(near(s27.parana.start, 7, 15, 6) && near(s27.parana.end, 9, 19, 6), 'Saphala Jan 2027 parana 7:15 to 9:19 AM');
const m27 = D.events.find(e => e.type === 'ekadasi' && e.day.key === '2027-12-09');
ok(m27.parana.afternoon && near(m27.parana.start, 13, 15, 6) && near(m27.parana.end, 15, 20, 6), 'Mokshada 2027 afternoon parana 1:15 to 3:20 PM');

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
