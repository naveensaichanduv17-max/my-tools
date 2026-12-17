/* Panchangam engine. Depends on astro.js (sunLon, moonLon, ayanamsa, jdOf, sunEvent, rev). */
const P = (() => {
  const A = (typeof module !== 'undefined') ? require('../astro/astro.js') : window.ASTRO;
  const {rev, jdOf} = A;
  const HOUR = 36e5, DAY = 864e5;

  /* ---- names ---- */
  const TITHI = [['Padyami','పాడ్యమి'],['Vidiya','విదియ'],['Tadiya','తదియ'],['Chavithi','చవితి'],['Panchami','పంచమి'],['Shashti','షష్ఠి'],['Saptami','సప్తమి'],['Ashtami','అష్టమి'],['Navami','నవమి'],['Dasami','దశమి'],['Ekadasi','ఏకాదశి'],['Dwadasi','ద్వాదశి'],['Trayodasi','త్రయోదశి'],['Chaturdasi','చతుర్దశి'],['Pournami','పౌర్ణమి'],['Amavasya','అమావాస్య']];
  const tithiName = i => i === 14 ? TITHI[14] : i === 29 ? TITHI[15] : TITHI[i % 15];
  const NAK = ['Ashwini','Bharani','Krittika','Rohini','Mrigasira','Arudra','Punarvasu','Pushyami','Ashlesha','Makha','Pubba','Uttara','Hasta','Chitta','Swati','Visakha','Anuradha','Jyeshta','Moola','Purvashadha','Uttarashadha','Sravanam','Dhanishta','Satabhisham','Purvabhadra','Uttarabhadra','Revati'];
  const YOGA = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyan','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
  const KAR7 = ['Bava','Balava','Kaulava','Taitila','Garaja','Vanija','Vishti'];
  const karanaName = i => i === 0 ? 'Kimstughna' : i >= 57 ? ['Shakuni','Chatushpada','Naga'][i - 57] : KAR7[(i - 1) % 7];
  const MONTH = [['Chaitram','చైత్రం'],['Vaisakham','వైశాఖం'],['Jyeshtam','జ్యేష్ఠం'],['Ashadham','ఆషాఢం'],['Sravanam','శ్రావణం'],['Bhadrapadam','భాద్రపదం'],['Aswayujam','ఆశ్వయుజం'],['Karthikam','కార్తీకం'],['Margasiram','మార్గశిరం'],['Pushyam','పుష్యం'],['Magham','మాఘం'],['Phalgunam','ఫాల్గుణం']];
  const VARA = [['Aadivaaram','ఆదివారం'],['Somavaaram','సోమవారం'],['Mangalavaaram','మంగళవారం'],['Budhavaaram','బుధవారం'],['Guruvaaram','గురువారం'],['Sukravaaram','శుక్రవారం'],['Sanivaaram','శనివారం']];
  const SAMVAT = ['Prabhava','Vibhava','Shukla','Pramoduta','Prajotpatti','Angirasa','Srimukha','Bhava','Yuva','Dhatu','Eswara','Bahudhanya','Pramadhi','Vikrama','Vrisha','Chitrabhanu','Swabhanu','Tarana','Parthiva','Vyaya','Sarvajit','Sarvadhari','Virodhi','Vikruti','Khara','Nandana','Vijaya','Jaya','Manmatha','Durmukhi','Hevilambi','Vilambi','Vikari','Sharvari','Plava','Shubhakritu','Shobhakritu','Krodhi','Viswavasu','Parabhava','Plavanga','Keelaka','Saumya','Sadharana','Virodhikritu','Paridhavi','Pramadicha','Ananda','Rakshasa','Nala','Pingala','Kalayukti','Siddharthi','Raudri','Durmati','Dundubhi','Rudhirodgari','Raktakshi','Krodhana','Akshaya'];
  const RASI = ['Mesha','Vrishabha','Mithuna','Karkataka','Simha','Kanya','Tula','Vrischika','Dhanus','Makara','Kumbha','Meena'];
  /* Ekadasi names by amanta month and paksha */
  const EKADASI = [['Kamada','Varuthini'],['Mohini','Apara'],['Nirjala','Yogini'],['Tholi (Devashayani)','Kamika'],['Sravana Putrada','Aja'],['Parivartini','Indira'],['Papankusha','Rama'],['Prabodhini (Utthana)','Utpanna'],['Mokshada','Saphala'],['Pushya Putrada','Shattila'],['Jaya','Vijaya'],['Amalaki','Papamochani']];
  /* festivals: [name, telugu, month, tithi index 0-29, when] */
  const FEST = [
    ['Ugadi (Telugu New Year)','ఉగాది',0,0,'sunrise'],['Sri Rama Navami','శ్రీరామ నవమి',0,8,'madhyahna'],['Akshaya Tritiya','అక్షయ తృతీయ',1,2,'sunrise'],['Hanuman Jayanti','హనుమాన్ జయంతి',1,24,'sunrise'],
    ['Guru Purnima','గురు పౌర్ణమి',3,14,'sunrise'],['Raksha Bandhan','రాఖీ పౌర్ణమి',4,14,'sunrise'],['Sri Krishna Janmashtami','కృష్ణాష్టమి',4,22,'nishita'],
    ['Vinayaka Chavithi','వినాయక చవితి',5,3,'madhyahna'],['Mahalaya Amavasya','మహాలయ అమావాస్య',5,29,'aparahna'],
    ['Dasara Navaratri begins','దసరా నవరాత్రులు',6,0,'sunrise'],['Durgashtami (Saddula Bathukamma)','దుర్గాష్టమి',6,7,'sunrise'],['Maha Navami','మహర్నవమి',6,8,'sunrise'],['Vijayadasami (Dasara)','విజయదశమి',6,9,'aparahna'],
    ['Atla Taddi','అట్ల తద్ది',6,17,'sunrise'],['Naraka Chaturdasi','నరక చతుర్దశి',6,28,'sunrise'],['Deepavali','దీపావళి',6,29,'pradosh'],
    ['Karthika Masam begins','కార్తీక మాసం',7,0,'sunrise'],['Nagula Chavithi','నాగుల చవితి',7,3,'sunrise'],['Karthika Pournami','కార్తీక పౌర్ణమి',7,14,'sunrise'],
    ['Subrahmanya Shashti','సుబ్రహ్మణ్య షష్ఠి',8,5,'sunrise'],['Ratha Saptami','రథ సప్తమి',10,6,'sunrise'],['Maha Shivaratri','మహా శివరాత్రి',10,28,'nishita'],
    ['Holika Dahan (Kamuni Punnami)','కాముని పున్నమి',11,14,'pradosh']
  ];
  const RAHU = [8,2,7,5,6,4,3], YAMA = [5,4,3,2,1,7,6], GULIKA = [7,6,5,4,3,2,1]; /* 1-based eighth of daytime, Sun..Sat */

  /* ---- time zones ---- */
  const fmtCache = {};
  function offsetMin(ms, tz){
    if (typeof tz === 'number') return tz*60;
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}));
    const p = {}; for (const x of f.formatToParts(new Date(ms))) p[x.type] = +x.value;
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms/1000)*1000)/6e4;
  }
  const localToUtc = (y, m, d, hh, mm, tz) => { const g = Date.UTC(y, m - 1, d, hh, mm); const o = offsetMin(g - offsetMin(g, tz)*6e4, tz); return g - o*6e4; };
  const localDate = (ms, tz) => { const t = new Date(ms + offsetMin(ms, tz)*6e4); return {y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay(), hh: t.getUTCHours(), mi: t.getUTCMinutes()}; };
  const key = o => `${o.y}-${String(o.m).padStart(2, '0')}-${String(o.d).padStart(2, '0')}`;

  /* ---- angles ---- */
  const elong = ms => { const j = jdOf(ms); return rev(A.moonLon(j).lon - A.sunLon(j).lon); };
  const moonSid = ms => { const j = jdOf(ms); return rev(A.moonLon(j).lon - A.ayanamsa(j)); };
  const sunSid = ms => { const j = jdOf(ms); return rev(A.sunLon(j).lon - A.ayanamsa(j)); };
  const F = {
    tithi: ms => Math.floor(elong(ms)/12),
    karana: ms => Math.floor(elong(ms)/6),
    nak: ms => Math.floor(moonSid(ms)/(40/3)),
    yoga: ms => Math.floor(rev(sunSid(ms) + moonSid(ms))/(40/3)),
    rasi: ms => Math.floor(sunSid(ms)/30)
  };
  /* next time after t where fn changes value; step in ms */
  function nextChange(fn, t, step){
    const v = fn(t); let a = t, b = t + step;
    while (fn(b) === v) { a = b; b += step; }
    for (let k = 0; k < 24; k++) { const m = (a + b)/2; if (fn(m) === v) a = m; else b = m; }
    return b;
  }
  function prevChange(fn, t, step){
    const v = fn(t); let b = t, a = t - step;
    while (fn(a) === v) { b = a; a -= step; }
    for (let k = 0; k < 24; k++) { const m = (a + b)/2; if (fn(m) === v) b = m; else a = m; }
    return b;
  }
  /* segments of fn between t0 and t1 */
  function segments(fn, t0, t1, step){
    const out = []; let s = prevChange(fn, t0, step);
    while (s < t1) { const v = fn(s + 1000), e = nextChange(fn, s + 1000, step); out.push({i: v, s, e}); s = e; }
    return out;
  }

  /* ---- build a range of days for a place ---- */
  function build(place, startKey, nDays){
    const tz = place.tz ?? place.utc;
    const [y0, m0, d0] = startKey.split('-').map(Number);
    const t0 = localToUtc(y0, m0, d0, 0, 0, tz) - 40*DAY, t1 = t0 + (nDays + 80)*DAY;
    const tithis = segments(F.tithi, t0, t1, 3*HOUR);
    const at = (segs, t) => segs.find(s => s.s <= t && t < s.e);
    /* new moons -> lunar months */
    const newMoons = tithis.filter(s => s.i === 29).map(s => s.e);
    const months = [];
    for (let k = 0; k < newMoons.length - 1; k++) {
      const r = F.rasi(newMoons[k]), rn = F.rasi(newMoons[k + 1]);
      months.push({s: newMoons[k], e: newMoons[k + 1], idx: (r + 1) % 12, adhika: r === rn});
    }
    const monthAt = t => months.find(m => m.s <= t && t < m.e);
    /* days */
    const days = [];
    for (let k = -35; k < nDays + 40; k++) {
      const dt = new Date(Date.UTC(y0, m0 - 1, d0 + k)), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
      const noon = localToUtc(y, m, d, 12, 0, tz);
      const rise = A.sunEvent(noon, place.lat, place.lon, -1), set = A.sunEvent(noon, place.lat, place.lon, 1);
      if (rise == null || set == null) continue;
      const mo = monthAt(rise), ti = at(tithis, rise);
      days.push({key: key({y, m, d}), y, m, d, wd: dt.getUTCDay(), rise, set, tithi: ti, month: mo});
    }
    for (let k = 0; k < days.length - 1; k++) days[k].nextRise = days[k + 1].rise;
    const dayAtTime = t => { for (let k = days.length - 1; k >= 0; k--) if (days[k].rise <= t) return days[k]; return null; };
    const dayByKey = Object.fromEntries(days.map(d => [d.key, d]));
    /* which day "owns" a tithi for a given time-of-day rule */
    const when = (day, w) => w === 'sunrise' ? day.rise : w === 'madhyahna' ? (day.rise + day.set)/2 : w === 'aparahna' ? day.rise + (day.set - day.rise)*0.7 : w === 'pradosh' ? day.set + 72*6e4 : w === 'nishita' ? (day.set + (day.nextRise || day.set + 12*HOUR))/2 : day.rise;
    function observe(seg, w){
      const c = days.filter(d => d.nextRise && seg.s <= when(d, w) && when(d, w) < seg.e);
      if (c.length) return {day: c[0], second: c[1] || null};
      /* kshaya: tithi touches no reference time -> the day it begins on */
      return {day: dayAtTime(seg.s) || days[0], second: null, kshaya: true};
    }
    const events = [];
    const inRange = d => d && d.key >= startKey && days.indexOf(d) < days.indexOf(dayByKey[startKey]) + nDays;
    for (let k = 0; k < tithis.length; k++) {
      const seg = tithis[k], mo = monthAt(seg.s + 1000); if (!mo) continue;
      const mName = (mo.adhika ? 'Adhika ' : '') + MONTH[mo.idx][0];
      if (seg.i === 10 || seg.i === 25) {
        const o = observe(seg, 'sunrise'), next = tithis[k + 1];
        const nm = mo.adhika ? (seg.i === 10 ? 'Padmini' : 'Parama') : EKADASI[mo.idx][seg.i === 10 ? 0 : 1];
        const vaikuntha = seg.i === 10 && F.rasi(seg.s) === 8;
        /* parana: day after the fast, after sunrise and after Hari Vasara (first quarter of Dwadasi), within pratahkal */
        const pd = days[days.indexOf(o.day) + 1];
        let parana = null;
        if (pd && next) {
          const hv = next.s + (next.e - next.s)/4, prat = pd.rise + (pd.set - pd.rise)/5;
          if (next.e <= pd.rise) parana = {day: pd, start: pd.rise, end: prat, hv, dwEnd: next.e, dwBefore: true};
          else {
            const dl = pd.set - pd.rise, start = Math.max(pd.rise, hv), end = Math.min(next.e, prat);
            if (end - start >= 20*6e4) parana = {day: pd, start, end, hv, dwEnd: next.e};
            else { /* morning window missed: avoid madhyahna, break in aparahna */
              const s2 = Math.max(hv, pd.rise + dl*3/5), e2 = Math.min(next.e, pd.rise + dl*4/5);
              parana = e2 > s2 ? {day: pd, start: s2, end: e2, hv, dwEnd: next.e, afternoon: true} : {day: pd, start, end: Math.min(next.e, start + 2*HOUR), hv, dwEnd: next.e};
            }
          }
        }
        events.push({type: 'ekadasi', name: `${nm} Ekadasi`, extra: vaikuntha ? 'also Vaikuntha (Mukkoti) Ekadasi' : '', te: 'ఏకాదశి', seg, day: o.day, second: o.second, kshaya: o.kshaya, parana, month: mName, paksha: seg.i === 10 ? 'Shukla' : 'Bahula'});
      }
      if (seg.i === 14) events.push({type: 'pournami', name: `${mName} Pournami`, te: 'పౌర్ణమి', seg, day: observe(seg, 'sunrise').day, month: mName});
      if (seg.i === 29) events.push({type: 'amavasya', name: `${mName} Amavasya`, te: 'అమావాస్య', seg, day: observe(seg, 'sunrise').day, month: mName});
      if (seg.i === 12 || seg.i === 27) events.push({type: 'pradosham', name: `Pradosham${days.find(d => d === observe(seg, 'pradosh').day)?.wd === 1 ? ' (Soma)' : ''}`, te: 'ప్రదోషం', seg, day: observe(seg, 'pradosh').day, month: mName});
      if (!mo.adhika) for (const f of FEST) if (f[2] === mo.idx && f[3] === seg.i) {
        const o = observe(seg, f[4]);
        events.push({type: 'festival', name: f[0], te: f[1], seg, day: o.day, month: mName});
        if (f[0].startsWith('Holika')) { const nd = days[days.indexOf(o.day) + 1]; if (nd) events.push({type: 'festival', name: 'Holi', te: 'హోళీ', seg, day: nd, month: mName}); }
        if (f[0] === 'Raksha Bandhan') { /* Varalakshmi Vratam: the Friday before Sravana Pournami */
          let i = days.indexOf(o.day) - 1; while (i >= 0 && days[i].wd !== 5) i--;
          if (i >= 0) events.push({type: 'festival', name: 'Varalakshmi Vratam', te: 'వరలక్ష్మీ వ్రతం', seg: null, day: days[i], month: mName});
        }
      }
    }
    /* Makara Sankranti and friends (solar) */
    for (const d of days) {
      if (!d.nextRise) continue;
      if (F.rasi(d.rise) === 8 && F.rasi(d.nextRise) === 9) {
        const t = nextChange(F.rasi, d.rise, 6*HOUR); let sd = dayAtTime(t), i = days.indexOf(sd);
        if (t > sd.set) { i += 1; sd = days[i]; } /* after sunset: celebrated next day */
        events.push({type: 'festival', name: 'Bhogi', te: 'భోగి', seg: null, day: days[i - 1]});
        events.push({type: 'festival', name: 'Makara Sankranti', te: 'మకర సంక్రాంతి', seg: {s: t, e: t}, instant: t, day: sd});
        events.push({type: 'festival', name: 'Kanuma', te: 'కనుమ', seg: null, day: days[i + 1]});
      }
    }
    /* Vaikuntha Ekadasi as its own festival entry */
    for (const e of events.filter(e => e.extra)) events.push({...e, type: 'festival', name: 'Vaikuntha Ekadasi (Mukkoti)', te: 'ముక్కోటి ఏకాదశి'});
    const list = events.filter(e => e.day && inRange(e.day)).sort((a, b) => a.day.rise - b.day.rise || (a.type === 'festival') - (b.type === 'festival'));
    return {days, tithis, months, events: list, dayByKey, monthAt, tz};
  }

  /* full panchangam for one day */
  function dayDetail(R, day, place){
    const t = day.rise, nx = day.nextRise;
    const span = (fn, names, step) => { const out = []; let s = t; let guard = 0; while (s < nx && guard++ < 4) { const v = fn(s + 1000), e = nextChange(fn, s + 1000, step); out.push({name: names(v), i: v, end: e}); s = e; } return out; };
    const tithis = span(F.tithi, i => i, 3*HOUR);
    const naks = span(F.nak, i => NAK[i], 3*HOUR);
    const yogas = span(F.yoga, i => YOGA[i], 3*HOUR);
    const kars = span(F.karana, i => karanaName(i), 1.5*HOUR);
    const part = (n) => { const len = (day.set - day.rise)/8; return [day.rise + (n - 1)*len, day.rise + n*len]; };
    const mo = day.month;
    const ugadiYear = (() => { /* samvatsara changes at Chaitra Shukla Padyami */
      let y = day.y; if (mo && mo.idx >= 9 && day.m <= 4) y -= 1; return y; })();
    const sv = SAMVAT[(((ugadiYear - 1987) % 60) + 60) % 60];
    return {tithis, naks, yogas, kars, rahu: part(RAHU[day.wd]), yama: part(YAMA[day.wd]), gulika: part(GULIKA[day.wd]),
      vara: VARA[day.wd], month: mo ? [(mo.adhika ? 'Adhika ' : '') + MONTH[mo.idx][0], MONTH[mo.idx][1]] : ['', ''], paksha: day.tithi && day.tithi.i < 15 ? ['Shukla paksham', 'శుక్ల పక్షం'] : ['Bahula paksham', 'బహుళ పక్షం'], samvat: sv,
      moonRasi: RASI[Math.floor(moonSid(t)/30)], sunRasi: RASI[F.rasi(t)]};
  }
  return {build, dayDetail, tithiName, TITHI, NAK, MONTH, VARA, offsetMin, localDate, localToUtc, key, elong, F};
})();
if (typeof module !== 'undefined') module.exports = P;
