/* Shared astronomy core: Schlyter orbital elements, sun, moon, planets, Rahu.
   Longitudes returned are tropical, geocentric, equinox of date (degrees). */
const RAD = Math.PI/180, DEG = 180/Math.PI;
const rev = x => ((x % 360) + 360) % 360;
const sd = x => Math.sin(x*RAD), cd = x => Math.cos(x*RAD);
function kepler(M, e){ let E = M + e*DEG*sd(M)*(1 + e*cd(M)); for (let k = 0; k < 6; k++) E -= (E - e*DEG*sd(E) - M) / (1 - e*cd(E)); return E; }
function orbit(N, i, w, a, e, M){
  M = rev(M); const E = kepler(M, e);
  const xv = a*(cd(E) - e), yv = a*Math.sqrt(1 - e*e)*sd(E), v = Math.atan2(yv, xv)*DEG, r = Math.hypot(xv, yv);
  return {x: r*(cd(N)*cd(v+w) - sd(N)*sd(v+w)*cd(i)), y: r*(sd(N)*cd(v+w) + cd(N)*sd(v+w)*cd(i)), z: r*sd(v+w)*sd(i)};
}
const sph = p => ({lon: rev(Math.atan2(p.y, p.x)*DEG), lat: Math.atan2(p.z, Math.hypot(p.x, p.y))*DEG, r: Math.hypot(p.x, p.y, p.z)});
const rect = (lon, lat, r) => ({x: r*cd(lon)*cd(lat), y: r*sd(lon)*cd(lat), z: r*sd(lat)});
const PLANET_EL = {
  Mercury: d => [48.3313+3.24587e-5*d, 7.0047+5e-8*d, 29.1241+1.01444e-5*d, 0.387098, 0.205635+5.59e-10*d, 168.6562+4.0923344368*d],
  Venus:   d => [76.6799+2.4659e-5*d, 3.3946+2.75e-8*d, 54.891+1.38374e-5*d, 0.72333, 0.006773-1.302e-9*d, 48.0052+1.6021302244*d],
  Mars:    d => [49.5574+2.11081e-5*d, 1.8497-1.78e-8*d, 286.5016+2.92961e-5*d, 1.523688, 0.093405+2.516e-9*d, 18.6021+0.5240207766*d],
  Jupiter: d => [100.4542+2.76854e-5*d, 1.303-1.557e-7*d, 273.8777+1.64505e-5*d, 5.20256, 0.048498+4.469e-9*d, 19.895+0.0830853001*d],
  Saturn:  d => [113.6634+2.3898e-5*d, 2.4886-1.081e-7*d, 339.3939+2.97661e-5*d, 9.55475, 0.055546-9.499e-9*d, 316.967+0.0334442282*d]
};
function sunLon(jd){
  const d = jd - 2451543.5;
  const ws = 282.9404 + 4.70935e-5*d, es = 0.016709 - 1.151e-9*d, Ms = rev(356.047 + 0.9856002585*d);
  const E = kepler(Ms, es), xv = cd(E) - es, yv = Math.sqrt(1 - es*es)*sd(E);
  return {lon: rev(Math.atan2(yv, xv)*DEG + ws), r: Math.hypot(xv, yv), Ms, ws};
}
function moonLon(jd){
  const d = jd - 2451543.5, S = sunLon(jd);
  const Nm = 125.1228 - 0.0529538083*d, wm = 318.0634 + 0.1643573223*d, Mm = rev(115.3654 + 13.0649929509*d);
  const mo = sph(orbit(Nm, 5.1454, wm, 60.2666, 0.0549, Mm));
  const Ms = S.Ms, Ls = Ms + S.ws, Lm = Mm + wm + Nm, D = Lm - Ls, F = Lm - Nm;
  mo.lon += -1.274*sd(Mm-2*D) + 0.658*sd(2*D) - 0.186*sd(Ms) - 0.059*sd(2*Mm-2*D) - 0.057*sd(Mm-2*D+Ms) + 0.053*sd(Mm+2*D) + 0.046*sd(2*D-Ms) + 0.041*sd(Mm-Ms) - 0.035*sd(D) - 0.031*sd(Mm+Ms) - 0.015*sd(2*F-2*D) + 0.011*sd(Mm-4*D);
  mo.lat += -0.173*sd(F-2*D) - 0.055*sd(Mm-F-2*D) - 0.046*sd(Mm+F-2*D) + 0.033*sd(F+2*D) + 0.017*sd(2*Mm+F);
  mo.r += -0.58*cd(Mm-2*D) - 0.46*cd(2*D);
  return {lon: rev(mo.lon), lat: mo.lat, r: mo.r, node: rev(Nm)};
}
function planetLon(name, jd){
  const d = jd - 2451543.5, S = sunLon(jd);
  const Mj = rev(19.895 + 0.0830853001*d), Msat = rev(316.967 + 0.0334442282*d);
  const h = sph(orbit(...PLANET_EL[name](d)));
  if (name === 'Jupiter') h.lon += -0.332*sd(2*Mj-5*Msat-67.6) - 0.056*sd(2*Mj-2*Msat+21) + 0.042*sd(3*Mj-5*Msat+21) - 0.036*sd(Mj-2*Msat) + 0.022*cd(Mj-Msat) + 0.023*sd(2*Mj-3*Msat+52) - 0.016*sd(Mj-5*Msat-69);
  if (name === 'Saturn') { h.lon += 0.812*sd(2*Mj-5*Msat-67.6) - 0.229*cd(2*Mj-4*Msat-2) + 0.119*sd(Mj-2*Msat-3) + 0.046*sd(2*Mj-6*Msat-69) + 0.014*sd(Mj-3*Msat+32); h.lat += -0.02*cd(2*Mj-4*Msat-2) + 0.018*sd(2*Mj-6*Msat-49); }
  const p = rect(h.lon, h.lat, h.r), xs = S.r*cd(S.lon), ys = S.r*sd(S.lon);
  return sph({x: p.x + xs, y: p.y + ys, z: p.z});
}
/* sun's equatorial coords of date, for rise/set */
function sunEq(jd){
  const d = jd - 2451543.5, L = sunLon(jd).lon, ecl = 23.4393 - 3.563e-7*d;
  return {ra: rev(Math.atan2(sd(L)*cd(ecl), cd(L))*DEG), dec: Math.asin(sd(ecl)*sd(L))*DEG};
}
const ayanamsa = jd => 23.853 + 0.013969*(jd - 2451545)/365.25;   /* Lahiri */
const jdOf = ms => ms/864e5 + 2440587.5, msOf = jd => (jd - 2440587.5)*864e5;
/* time (ms) when sun's altitude crosses h0 near the given local noon guess; dir -1 rise, +1 set */
function sunEvent(noonMs, lat, lon, dir, h0 = -0.833){
  let t = noonMs;
  for (let k = 0; k < 4; k++) {
    const jd = jdOf(t), s = sunEq(jd);
    const gmst = rev(280.46061837 + 360.98564736629*(jd - 2451545));
    const cosH = (sd(h0) - sd(lat)*sd(s.dec)) / (cd(lat)*cd(s.dec));
    if (cosH > 1 || cosH < -1) return null;
    const H = Math.acos(cosH)*DEG*dir;
    const transitHA = rev(gmst + lon - s.ra); /* current hour angle */
    let dh = H - (transitHA > 180 ? transitHA - 360 : transitHA);
    t += dh / 360.98564736629 * 864e5;
  }
  return t;
}
if (typeof module !== 'undefined') module.exports = {rev, sd, cd, sunLon, moonLon, planetLon, sunEq, ayanamsa, jdOf, msOf, sunEvent};
