# AGENTS.md: guide for AI assistants working on this repository

Read this whole file before changing anything. The owner relies on the panchangam
for real religious observances (Ekadasi fasting, festival dates), so a wrong date
is a serious bug, not a cosmetic one.

## What this is

A static website served by **GitHub Pages** from the `main` branch, repository root:
https://naveensaichanduv17-max.github.io/my-tools/

| Folder | Tool | Built from |
|---|---|---|
| `panchangam/` | Telugu panchangam: daily tithi/nakshatra/yoga/karana, rahu kalam, next Ekadasi with fasting day and parana (fast-breaking) window, festivals, `.ics` calendar export with reminders, year-of-moons poster | `src/astro/astro.js` + `src/panchangam/panchang.js` + `src/panchangam/page.html` |
| `birth-sky/` | Star map of the sky at a birth moment, rasi/nakshatra/lagna, South Indian jathakam chart, tonight's sky, family sky book, poster export | `src/birth-sky/template.html` + `src/birth-sky/skydata.json` |
| `life-in-weeks/` | Life-in-weeks poster | `src/life-in-weeks/page.html` |
| `time-capsule/` | Letter to future self, sealed into a self-contained HTML file | `src/time-capsule/page.html` |
| `index.html` | Home page linking the four tools | `src/home.html` |

**The files at the repository root are build output. Never edit them by hand.**
Edit `src/`, then run the build.

## Commands

```bash
node tests/check_dates.js   # must print "all passed" before AND after your change
python3 build.py            # regenerates index.html and the four tool folders
```

No dependencies: Node (any recent version) and the Python 3 standard library only.
Deploying = committing the rebuilt output and pushing to `main`; Pages updates in about a minute.

## Hard rules

1. **Each page must stay a single self-contained HTML file.** All code and data are inline.
   The only external request allowed is Google Fonts, and every font has a system fallback,
   because the pages must also work offline (saved to disk) and on phones.
2. **No frameworks, no npm packages, no build tools beyond `build.py`.**
3. **Personal data never leaves the device.** State lives in `localStorage` only. Don't add
   analytics, trackers, external APIs, or anything that uploads entries.
4. **Run `node tests/check_dates.js` before and after any change to `src/astro` or
   `src/panchangam`.** If a test fails, your change is wrong; don't edit the expected values.
   Each one was checked against Drik Panchang, Prokerala, AstroSage or published moon-phase times.
5. When you add or change a festival or rule, add a test with a date you verified against a
   published panchangam, and name the source in your commit message.
6. Keep mobile working: no horizontal scrolling at 390 px wide, tap targets ≥ 44 px.
7. The pages run in two hosts: GitHub Pages and claude.ai artifacts. Code like
   `window.claude?.use?.('downloads')` and `window.claude?.hot` is for claude.ai and is
   optional-chained so it does nothing elsewhere. Keep it, and keep the plain
   `<a download>` fallback beside it.

## How the astronomy works

- `src/astro/astro.js`: sun, moon and planet positions from **Paul Schlyter's orbital elements**
  with his main perturbation terms. Longitudes are tropical, geocentric, of date.
  Measured accuracy: new/full moon instants within about 0 to 6 minutes; sunrise within 1 to 2 minutes.
  `sunEvent()` solves for sunrise/sunset at altitude −0.833° (upper limb with refraction, as Drik does).
- **Ayanamsa: Lahiri**, `23.853° + 0.013969° × years since J2000`.
- `birth-sky/` has its **own copy** of the same Schlyter code inside `template.html` (it predates
  `src/astro`). If you fix a formula in one place, fix it in the other.
- Star catalogue: `src/birth-sky/skydata.json`, from **d3-celestial 0.7.35** (Olaf Frohn,
  BSD-3-Clause, see `src/birth-sky/DATA-LICENSE.txt`). It holds stars to magnitude 5.6 as
  `[ra°, dec°, mag, B−V, name?]` (J2000), constellation lines, constellation label points,
  and Milky Way outlines simplified to about 1.2°. Rebuild it from the d3-celestial `data/`
  folder if more is needed.

## Panchangam conventions (src/panchangam/panchang.js)

- **Tithi** = floor((moon − sun) / 12°); index 0–14 is Shukla Padyami to Pournami (14),
  15–29 is Bahula Padyami to Amavasya (29). Boundaries are found by stepping and bisection (`nextChange`).
- **Months are amanta** (new moon to new moon), as in the Telugu calendar. The month is named from the
  sidereal sun sign at the new moon that starts it (Meena → Chaitram …). Two new moons with the
  sun in the same sign make the first an **Adhika** month (2026 has Adhika Jyeshtam, tested).
- **Samvatsaram** = 60-year cycle indexed from Prabhava = 1987, changing at Ugadi.
- **Which day "owns" a tithi** depends on a time of day (`observe(seg, when)`):
  `sunrise` (default, udaya tithi), `madhyahna` (midday), `aparahna` (0.7 of daylight),
  `pradosh` (sunset + 72 min), `nishita` (midpoint of the night). Each festival in `FEST` names its rule.
- **Ekadasi fasting day (Smarta rule)**: the day whose sunrise falls in the Ekadasi tithi. If the
  tithi covers two sunrises, `second` is set and the UI shows it as the Vaishnava/ISKCON day.
  If it covers none (kshaya), it is kept on the day it begins.
- **Parana window** (day after the fast): start = max(sunrise, end of Hari Vasara), where Hari
  Vasara = first quarter of Dwadasi; end = min(Dwadasi end, end of pratahkal = first fifth of
  daylight). If that leaves under 20 minutes, the parana moves to the afternoon (aparahna,
  3/5 to 4/5 of daylight), never at midday. If Dwadasi ends before sunrise, the parana is
  sunrise to the end of pratahkal. All three cases are tested.
- **Makara Sankranti** is the day the sidereal sun enters Makara; if that happens after sunset, the next
  day (2027 → 15 Jan, tested). Bhogi is the day before and Kanuma the day after.
- **Vaikuntha (Mukkoti) Ekadasi** is the Shukla Ekadasi while the sun is in sidereal Dhanus.
- **Varalakshmi Vratam** is the Friday before Sravana Pournami.
- Rahu kalam, yamagandam and gulika are the standard eighths of daytime by weekday.

### Known limitations (don't "fix" these without a verified source)
- Moon timing error is up to about 6 minutes, so a tithi ending within minutes of sunrise can
  occasionally flip a day. A more precise lunar theory (e.g. Meeus ch. 47) would remove this;
  if you add one, keep every test passing.
- Holika Dahan uses the pradosh rule and ignores Bhadra, so in some years published calendars
  shift it by a day.
- Raksha Bandhan uses the sunrise rule and ignores Bhadra.
- Rahu and Ketu are the **mean** nodes.

## Calendar export (.ics)

Built in `buildICS()` in `page.html`. Ekadasi becomes an all-day event with alarms at −5h
(7 PM the evening before) and +5h (5 AM), plus a separate timed "Break Ekadasi fast (parana)"
event. Pournami and Amavasya are timed events spanning the tithi. Lines are folded at 75 octets
and are UTF-8 safe. UIDs are stable (`type-date-name`), so re-importing updates events instead
of duplicating them. Keep them stable.

## Style

Plain ES2020, 2-space indent, small functions, data in arrays rendered with `map().join('')`.
Set user-entered values with `textContent` or escape them with `esc()`. Never put raw input into `innerHTML`.
