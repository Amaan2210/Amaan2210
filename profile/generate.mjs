#!/usr/bin/env node
// Draws every image on the profile README from my contribution calendar.
// Needs GH_TOKEN (any token can read the public calendar). Writes to OUT_DIR.
// Run locally: GH_TOKEN=$(gh auth token) OUT_DIR=out node profile/generate.mjs
// DATA_PATH=<file> uses a saved calendar instead of the API.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = process.env.DATA_PATH;
const OUT = process.env.OUT_DIR || path.join(ROOT, "out");
const USER = process.env.GH_USERNAME || "Amaan2210";

async function loadDays() {
  const token = process.env.GH_TOKEN;
  if (token) {
    const q = `{user(login:"${USER}"){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
    const r = await fetch("https://api.github.com/graphql", { method: "POST", headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) });
    const j = await r.json();
    if (!j.data) throw new Error("GitHub API: " + JSON.stringify(j));
    return j.data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  }
  if (!DATA) throw new Error("Set GH_TOKEN, or DATA_PATH to a saved calendar");
  return JSON.parse(fs.readFileSync(DATA, "utf8")).days;
}

// ---------- shared ----------
const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'Cascadia Code', Consolas, 'Liberation Mono', monospace`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const f1 = (v) => v.toFixed(1);
const fmt = (n) => n.toLocaleString("en-US");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dayLabel = (iso) => { const d = new Date(iso + "T00:00:00Z"); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const SEED = [..."Amaan2210"].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const C = {
  space: "#05060B", space2: "#0B0F1F", fg: "#ECEEF5", muted: "#7E84A3", faint: "#3A4060", line: "#1C2136",
  star: ["#FFFFFF", "#DCE3FF", "#BFD4FF", "#FFE8C7"], sun: "#FFC857", sunDeep: "#FF8A3D",
  neb1: "#6B4BFF", neb2: "#1FB5A8", neb3: "#FF5D8F",
  ts: "#5B8CFF", kt: "#B07CFF", py: "#FFD166",
};

function write(name, svg) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), svg.trim() + "\n");
  console.log(`${name}  ${(svg.length / 1024).toFixed(0)} KB`);
}

// common backdrop: deep space, soft nebulae, a faint band of dust
function backdrop(W, H, id, r, opts = {}) {
  const dust = [];
  const n = opts.dust ?? 260;
  for (let i = 0; i < n; i++) {
    // dust gathers along a diagonal band, like the Milky Way
    const u = r(), v = (r() + r() + r()) / 3 - 0.5;
    const x = u * W, y = H * 0.85 - u * H * 0.7 + v * H * 0.55;
    dust.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${(0.3 + r() * 0.5).toFixed(2)}" fill="#C9D3FF" opacity="${(0.08 + r() * 0.22).toFixed(2)}"/>`);
  }
  return `
  <defs>
    <linearGradient id="${id}bg" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${C.space}"/><stop offset="1" stop-color="${C.space2}"/></linearGradient>
    <radialGradient id="${id}n1"><stop offset="0" stop-color="${C.neb1}" stop-opacity="0.22"/><stop offset="1" stop-color="${C.neb1}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}n2"><stop offset="0" stop-color="${C.neb2}" stop-opacity="0.14"/><stop offset="1" stop-color="${C.neb2}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}n3"><stop offset="0" stop-color="${C.neb3}" stop-opacity="0.10"/><stop offset="1" stop-color="${C.neb3}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}band" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8FA2FF" stop-opacity="0"/><stop offset="0.5" stop-color="#8FA2FF" stop-opacity="0.07"/><stop offset="1" stop-color="#8FA2FF" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" rx="${opts.rx ?? 16}" fill="url(#${id}bg)"/>
  <g clip-path="url(#${id}clip)">
    <ellipse cx="${W * (opts.n1x ?? 0.72)}" cy="${H * 0.25}" rx="${W * 0.32}" ry="${H * 0.6}" fill="url(#${id}n1)"/>
    <ellipse cx="${W * 0.18}" cy="${H * 0.85}" rx="${W * 0.28}" ry="${H * 0.5}" fill="url(#${id}n2)"/>
    <ellipse cx="${W * 0.45}" cy="${H * 0.1}" rx="${W * 0.2}" ry="${H * 0.35}" fill="url(#${id}n3)"/>
    <path d="M0,${H * 0.95} L${W},${H * 0.05} L${W},${H * 0.45} L0,${H * 1.35} Z" fill="url(#${id}band)"/>
    ${dust.join("")}
  </g>
  <clipPath id="${id}clip"><rect width="${W}" height="${H}" rx="${opts.rx ?? 16}"/></clipPath>`;
}

// a star with an optional four-point flare
function star(x, y, s, col, o, flare, twinkle) {
  let g = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${s.toFixed(2)}" fill="${col}" opacity="${o.toFixed(2)}">${twinkle || ""}</circle>`;
  if (flare) {
    const L = s * 7;
    g = `<g opacity="${Math.min(1, o + 0.2).toFixed(2)}">
      <circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 3.2)}" fill="${col}" opacity="0.12"/>
      <path d="M${f1(x - L)},${f1(y)} L${f1(x + L)},${f1(y)} M${f1(x)},${f1(y - L)} L${f1(x)},${f1(y + L)}" stroke="${col}" stroke-width="0.8" opacity="0.7"/>
      <path d="M${f1(x - L * 0.4)},${f1(y - L * 0.4)} L${f1(x + L * 0.4)},${f1(y + L * 0.4)} M${f1(x - L * 0.4)},${f1(y + L * 0.4)} L${f1(x + L * 0.4)},${f1(y - L * 0.4)}" stroke="${col}" stroke-width="0.5" opacity="0.35"/>
      <circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}" fill="#FFFFFF">${twinkle || ""}</circle></g>`;
  }
  return g;
}

function shootingStar(id, x0, y0, dx, dy, period, delay) {
  const len = Math.hypot(dx, dy), ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.95"/></linearGradient>
  <g transform="translate(${x0},${y0}) rotate(${f1(ang)})" opacity="0">
    <rect x="-120" y="-0.9" width="120" height="1.8" rx="0.9" fill="url(#${id})"/>
    <circle cx="0" cy="0" r="1.6" fill="#FFFFFF"/>
    <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 0;${f1(len)} 0;${f1(len)} 0" keyTimes="0;${(delay / period).toFixed(3)};${((delay + 0.9) / period).toFixed(3)};1" dur="${period}s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${(delay / period).toFixed(3)};${((delay + 0.15) / period).toFixed(3)};${((delay + 0.9) / period).toFixed(3)};1" dur="${period}s" repeatCount="indefinite"/>
  </g>`;
}

// planet with lighting; extras: ring, moon
function planet(r, col, id, extra = {}) {
  let s = `<defs><radialGradient id="${id}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="0.25" stop-color="${col}"/><stop offset="1" stop-color="#0A0C18"/></radialGradient></defs>`;
  s += `<circle r="${r * 2.2}" fill="${col}" opacity="0.12"/>`;
  if (extra.ring) s += `<ellipse rx="${r * 2}" ry="${r * 0.55}" fill="none" stroke="${col}" stroke-width="${r * 0.22}" opacity="0.55" transform="rotate(-18)"/>`;
  s += `<circle r="${r}" fill="url(#${id})"/>`;
  // front half of the ring passes over the planet
  if (extra.ring) s += `<path d="M${-r * 2},0 A${r * 2},${r * 0.55} 0 0 0 ${r * 2},0" transform="rotate(-18)" fill="none" stroke="${col}" stroke-width="${r * 0.22}" opacity="0.55"/>`;
  if (extra.moon) s += `<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${extra.moon}s" repeatCount="indefinite"/><circle cx="${r * 2.1}" cy="0" r="${Math.max(1.6, r * 0.28)}" fill="#C9CFE6"/></g>`;
  if (extra.bands) s += `<path d="M${-r * 0.95},${-r * 0.25} Q0,${-r * 0.05} ${r * 0.95},${-r * 0.3} M${-r * 0.9},${r * 0.3} Q0,${r * 0.5} ${r * 0.9},${r * 0.25}" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="${r * 0.12}" fill="none"/>`;
  return s;
}

// ---------- data ----------
const days = await loadDays();
const counts = days.map((d) => d.contributionCount);
const max = Math.max(...counts);
const total = counts.reduce((a, b) => a + b, 0);
const active = counts.filter((c) => c > 0).length;
const weeks = [];
for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
const weekSums = weeks.map((w) => w.reduce((a, d) => a + d.contributionCount, 0));
const busiest = days.reduce((a, d) => (d.contributionCount > a.contributionCount ? d : a), days[0]);
const busiestWeek = Math.max(...weekSums);
const ranked = [...days].filter((d) => d.contributionCount > 0).sort((a, b) => b.contributionCount - a.contributionCount);
const top = new Set(ranked.slice(0, 6).map((d) => d.date));
// best day of each month, in date order: the year's constellation
const monthBest = new Map();
for (const d of days) {
  if (!d.contributionCount) continue;
  const k = d.date.slice(0, 7);
  if (!monthBest.has(k) || d.contributionCount > monthBest.get(k).contributionCount) monthBest.set(k, d);
}

const PROJECTS = [
  { key: "afk", name: "afk", lang: "TypeScript", col: C.ts, line1: "Watch and answer the coding agents", line2: "on your laptop from your phone.", extra: { moon: 9 } },
  { key: "mods", name: "claude-code-mods", lang: "TypeScript", col: "#4FD1C5", line1: "Four Claude Code mods that check", line2: "its claims and what it touched.", extra: { bands: true } },
  { key: "toolkit", name: "toolkit", lang: "Kotlin", col: C.kt, line1: "PDF, Office and file tools for", line2: "Android. Nothing leaves the phone.", extra: { ring: true } },
  { key: "claims", name: "Claims", lang: "Python", col: C.py, line1: "Outside contributor to a science", line2: "claims network. 2 PRs merged.", extra: {} },
];

// =====================================================================
// HERO
// =====================================================================
function hero() {
  const W = 1200, H = 460, cx = 840, cy = 240;
  const r = rng(SEED);
  const pos = new Map();
  // the busiest day of each month sits on a belt across the top right, in date order
  const belt = new Map([...monthBest.values()].map((d, i, a) => {
    const k = Math.sqrt(d.contributionCount / max);
    return [d.date, [600 + (i / Math.max(1, a.length - 1)) * 540, 112 - k * 62 + Math.sin(i * 1.7) * 9]];
  }));
  const stars = days.map((d) => {
    let x = r() * W; let y = r() * H; const c = d.contributionCount;
    if (belt.has(d.date)) [x, y] = belt.get(d.date);
    else if (x > 560 && y < 135) y += 300; // keep the belt clear
    if (x < 560 && y > 110 && y < 400) x += 600; // keep the name clear
    if (Math.hypot(x - cx, (y - cy) * 2.6) < 70) x = (x + 380) % W; // and the sun
    const col = C.star[Math.floor(r() * C.star.length)];
    const tw = (r() * 3 + 2).toFixed(1);
    if (!c) return "";
    pos.set(d.date, [x, y]);
    const k = Math.sqrt(c / max);
    const s = 0.6 + k * 2.2, o = 0.3 + k * 0.7;
    const twinkle = k > 0.35 || r() < 0.25 ? `<animate attributeName="opacity" values="${o.toFixed(2)};${(o * 0.3).toFixed(2)};${o.toFixed(2)}" dur="${tw}s" repeatCount="indefinite"/>` : "";
    return star(x, y, s, col, o, top.has(d.date), twinkle);
  }).join("");
  // constellation through each month's best day
  const cons = [...monthBest.values()].map((d) => [d, pos.get(d.date)]).filter(([, p]) => p);
  const consPath = "M" + cons.map(([, [x, y]]) => `${f1(x)},${f1(y)}`).join("L");
  let consLen = 0;
  for (let i = 1; i < cons.length; i++) consLen += Math.hypot(cons[i][1][0] - cons[i - 1][1][0], cons[i][1][1] - cons[i - 1][1][1]);
  const consLabels = cons.map(([d, [x, y]]) => `<text x="${f1(x)}" y="${f1(y + 18)}" text-anchor="middle" class="cl">${MONTHS[+d.date.slice(5, 7) - 1].toUpperCase()}</text>`).join("");
  const [bx, by] = pos.get(busiest.date) || [0, 0];
  // orbits
  const orbits = PROJECTS.map((p, i) => {
    const rx = 92 + i * 50, ry = rx * 0.34, dur = 22 + i * 10;
    const path = `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0`;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f1(ry)}" fill="none" stroke="#2A3050" stroke-width="1" stroke-dasharray="${i % 2 ? "2 5" : "1 0"}" opacity="0.9"/>
    <g><animateMotion dur="${dur}s" begin="-${f1(dur * (0.15 + i * 0.27))}s" repeatCount="indefinite" path="${path}"/>
      ${planet(7.5, p.col, `hp${i}`, p.extra)}
      <text x="14" y="-12" class="o">${p.name}</text><text x="14" y="2" class="ol">${p.lang}</text></g>`;
  }).join("");
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    text { font-family: ${SANS}; fill: ${C.fg}; }
    .n { font-size: 60px; font-weight: 700; letter-spacing: -1.5px; }
    .l { font-size: 21px; fill: #A9AECB; }
    .k { font-family: ${MONO}; font-size: 12px; letter-spacing: 3px; fill: ${C.muted}; }
    .s { font-family: ${MONO}; font-size: 13px; fill: ${C.muted}; }
    .o { font-family: ${MONO}; font-size: 13px; fill: ${C.fg}; }
    .ol { font-family: ${MONO}; font-size: 10px; fill: ${C.muted}; }
    .cl { font-family: ${MONO}; font-size: 9px; fill: #6F7799; letter-spacing: 1px; }
    .b { font-family: ${MONO}; font-size: 11px; fill: ${C.sun}; }
    .ak { font-size: 22px; font-weight: 800; fill: #2A1A02; }
  </style>
  ${backdrop(W, H, "h", r)}
  <g clip-path="url(#hclip)">
    <path d="${consPath}" fill="none" stroke="#8FA2FF" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="${f1(consLen)}" stroke-dashoffset="${f1(consLen)}">
      <animate attributeName="stroke-dashoffset" from="${f1(consLen)}" to="0" dur="4s" begin="0.4s" fill="freeze"/>
    </path>
    <g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="1s" begin="3.5s" fill="freeze"/>${consLabels}</g>
    ${stars}
    <g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.8s" begin="4.4s" fill="freeze"/>
      <circle cx="${f1(bx)}" cy="${f1(by)}" r="11" fill="none" stroke="${C.sun}" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${f1(Math.min(bx, 1110))}" y="${f1(by - 16)}" text-anchor="middle" class="b">${dayLabel(busiest.date)} · ${busiest.contributionCount}</text>
    </g>
    ${orbits}
    <defs><radialGradient id="sunG"><stop offset="0" stop-color="${C.sun}"/><stop offset="0.45" stop-color="${C.sunDeep}" stop-opacity="0.35"/><stop offset="1" stop-color="${C.sunDeep}" stop-opacity="0"/></radialGradient>
      <radialGradient id="sunC" cx="0.4" cy="0.35"><stop offset="0" stop-color="#FFF4D6"/><stop offset="0.6" stop-color="${C.sun}"/><stop offset="1" stop-color="${C.sunDeep}"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="66" fill="url(#sunG)"><animate attributeName="r" values="60;72;60" dur="5s" repeatCount="indefinite"/></circle>
    <g transform="translate(${cx},${cy})"><circle r="40" fill="none" stroke="${C.sun}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="1 7"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="60s" repeatCount="indefinite"/></circle></g>
    <circle cx="${cx}" cy="${cy}" r="27" fill="url(#sunC)"/>
    <text x="${cx}" y="${cy + 8}" text-anchor="middle" class="ak">AK</text>
    ${shootingStar("ss1", 980, 40, -260, 120, 9, 2.5)}${shootingStar("ss2", 420, 30, -220, 140, 13, 8)}
  </g>
  <text x="70" y="78" class="k">SKY OVER THE LAST ${days.length} DAYS</text>
  <text x="66" y="198" class="n">Amaan Khan</text>
  <text x="70" y="238" class="l">Builds AI products end to end.</text>
  <text x="70" y="338" class="s">${active} stars, one for each day I pushed work.</text>
  <text x="70" y="360" class="s">The brighter the star, the busier the day. The line</text>
  <text x="70" y="382" class="s">joins the busiest day of each month.</text>
</svg>`;
}

// =====================================================================
// PROJECT CARDS (one per planet)
// =====================================================================
function card(p, i) {
  const W = 590, H = 210;
  const r = rng(SEED + i * 101);
  const bits = [];
  for (let k = 0; k < 40; k++) bits.push(`<circle cx="${f1(r() * W)}" cy="${f1(r() * H)}" r="${(0.4 + r() * 0.9).toFixed(2)}" fill="#DCE3FF" opacity="${(0.15 + r() * 0.5).toFixed(2)}"/>`);
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    text { font-family: ${SANS}; fill: ${C.fg}; }
    .t { font-family: ${MONO}; font-size: 24px; font-weight: 700; }
    .d { font-size: 17px; fill: #A9AECB; }
    .m { font-family: ${MONO}; font-size: 12px; letter-spacing: 2px; }
  </style>
  ${backdrop(W, H, `c${i}`, r, { dust: 60, n1x: 0.2 })}
  <g clip-path="url(#c${i}clip)">${bits.join("")}</g>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="none" stroke="#252B45" stroke-width="1.5"/>
  <g transform="translate(112,${H / 2})">
    <ellipse rx="78" ry="24" fill="none" stroke="#2A3050" stroke-dasharray="2 5"/>
    ${planet(34, p.col, `cp${i}`, { ...p.extra, moon: p.extra.moon ? 12 : 0 })}
  </g>
  <text x="222" y="70" class="t">${esc(p.name)}</text>
  <text x="222" y="108" class="d">${esc(p.line1)}</text>
  <text x="222" y="132" class="d">${esc(p.line2)}</text>
  <circle cx="228" cy="165" r="5" fill="${p.col}"/>
  <text x="242" y="170" class="m" style="fill:${p.col}">${p.lang.toUpperCase()}</text>
  <text x="${W - 30}" y="70" text-anchor="end" class="t" style="fill:${C.muted}">↗</text>
</svg>`;
}

// =====================================================================
// YEAR: the calendar as a star chart
// =====================================================================
function year() {
  const W = 1200, H = 400, gx = 90, gy = 104, step = 20;
  const r = rng(SEED + 7);
  const cells = weeks.map((w, wi) => w.map((d, di) => {
    const x = gx + wi * step, y = gy + di * step * 1.25, c = d.contributionCount;
    if (!c) return `<circle cx="${f1(x)}" cy="${f1(y)}" r="0.9" fill="#3A4060"/>`;
    const k = Math.sqrt(c / max), s = 1.1 + k * 4.2, o = 0.35 + k * 0.65;
    const col = C.star[Math.floor(r() * C.star.length)];
    const begin = (0.1 + wi * 0.05).toFixed(2);
    return `<g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.5s" begin="${begin}s" fill="freeze"/>${star(x, y, s, col, o, top.has(d.date), "")}</g>`;
  }).join("")).join("");
  const months = [];
  let last = -1;
  weeks.forEach((w, i) => { const m = new Date(w[0].date + "T00:00:00Z").getUTCMonth(); if (m !== last && i < 51) { months.push(`<text x="${f1(gx + i * step - 4)}" y="${gy - 26}" class="ax">${MONTHS[m].toUpperCase()}</text>`); last = m; } });
  const DOW = ["SUN", "", "TUE", "", "THU", "", "SAT"].map((d, i) => d ? `<text x="${gx - 16}" y="${f1(gy + i * step * 1.25 + 4)}" text-anchor="end" class="ax">${d}</text>` : "").join("");
  const gw = (weeks.length - 1) * step;
  const facts = [[fmt(total), "contributions in the last year"], [fmt(busiestWeek), "in my busiest week"], [`${busiest.contributionCount}`, `on my busiest day, ${dayLabel(busiest.date)}`], [`${active} of ${days.length}`, "days with work pushed"]];
  const fw = (W - 2 * 70) / 4;
  const factEls = facts.map(([a, b], i) => `<text x="${f1(70 + i * fw)}" y="${H - 62}" class="fv">${esc(a)}</text><text x="${f1(70 + i * fw)}" y="${H - 38}" class="fl">${esc(b)}</text>`).join("");
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    text { font-family: ${SANS}; fill: ${C.fg}; }
    .k { font-family: ${MONO}; font-size: 12px; letter-spacing: 3px; fill: ${C.muted}; }
    .ax { font-family: ${MONO}; font-size: 10px; letter-spacing: 1px; fill: #5C6488; }
    .fv { font-size: 26px; font-weight: 700; }
    .fl { font-size: 14px; fill: ${C.muted}; }
  </style>
  ${backdrop(W, H, "y", r, { dust: 160 })}
  <g clip-path="url(#yclip)">
    ${shootingStar("ys", 1100, 30, -300, 110, 11, 4)}
  </g>
  <text x="${gx}" y="44" class="k">STAR CHART · ONE STAR PER DAY</text>
  ${months.join("")}
  ${DOW}
  <line x1="${gx - 6}" x2="${gx + gw + 6}" y1="${gy + 6 * step * 1.25 + 22}" y2="${gy + 6 * step * 1.25 + 22}" stroke="${C.line}"/>
  ${cells}
  ${factEls}
</svg>`;
}

// =====================================================================
// STACK: tools as constellations
// =====================================================================
function stack() {
  const W = 1200, H = 330;
  const r = rng(SEED + 13);
  const groups = [
    { title: "AI", x: 70, pts: [["Anthropic", 0, 20], ["OpenAI", 90, 0], ["Gemini", 150, 60], ["LangChain", 40, 110], ["Embeddings", 140, 150]] },
    { title: "WEB AND BACKEND", x: 350, pts: [["TypeScript", 0, 30], ["React", 100, 0], ["Node.js", 170, 70], ["MongoDB", 60, 120], ["Postgres", 160, 160], ["WebSockets", 10, 175]] },
    { title: "MOBILE", x: 660, pts: [["Kotlin", 20, 20], ["Jetpack Compose", 90, 90], ["Android", 0, 150]] },
    { title: "CLOUD", x: 900, pts: [["GCP", 10, 10], ["Cloudflare", 120, 40], ["Docker", 30, 100], ["Firebase", 150, 130], ["GitHub Actions", 20, 175]] },
  ];
  const gy = 70;
  const out = groups.map((g, gi) => {
    const P = g.pts.map(([n, x, y]) => [n, g.x + x, gy + y]);
    let d = "";
    for (let i = 1; i < P.length; i++) d += `M${P[i - 1][1]},${P[i - 1][2]}L${P[i][1]},${P[i][2]}`;
    const begin = (0.3 + gi * 0.6).toFixed(1);
    const nodes = P.map(([n, x, y], i) => `${star(x, y, 2.6, C.star[i % 4], 1, i === 0, `<animate attributeName="opacity" values="1;0.5;1" dur="${(2.5 + r() * 2).toFixed(1)}s" repeatCount="indefinite"/>`)}<text x="${x + 10}" y="${y + 4}" class="n">${esc(n)}</text>`).join("");
    return `<g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.8s" begin="${begin}s" fill="freeze"/>
      <path d="${d}" stroke="#8FA2FF" stroke-opacity="0.35" stroke-width="1" fill="none"/>${nodes}
      <text x="${g.x}" y="${H - 28}" class="g">${g.title}</text></g>`;
  }).join("");
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    text { font-family: ${SANS}; fill: ${C.fg}; }
    .k { font-family: ${MONO}; font-size: 12px; letter-spacing: 3px; fill: ${C.muted}; }
    .n { font-size: 15px; fill: #C9CEE6; }
    .g { font-family: ${MONO}; font-size: 12px; letter-spacing: 3px; fill: ${C.sun}; }
  </style>
  ${backdrop(W, H, "s", r, { dust: 140, n1x: 0.3 })}
  <text x="70" y="44" class="k">WHAT I BUILD WITH</text>
  ${out}
</svg>`;
}

// =====================================================================
// FOOTER: horizon at dawn
// =====================================================================
function footer() {
  const W = 1200, H = 230;
  const r = rng(SEED + 21);
  const stars = [];
  for (let i = 0; i < 70; i++) stars.push(`<circle cx="${f1(r() * W)}" cy="${f1(r() * 120)}" r="${(0.4 + r()).toFixed(2)}" fill="#DCE3FF" opacity="${(0.2 + r() * 0.6).toFixed(2)}"/>`);
  let hill = `M0,${H}`;
  for (let x = 0; x <= W; x += 20) hill += ` L${x},${f1(170 + Math.sin(x / 140) * 14 + Math.sin(x / 47 + 1) * 6)}`;
  hill += ` L${W},${H} Z`;
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.space}"/><stop offset="0.6" stop-color="#151A36"/><stop offset="1" stop-color="#3A2440"/></linearGradient>
    <radialGradient id="fdawn" cx="0.5" cy="1" r="0.6"><stop offset="0" stop-color="${C.sunDeep}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.sunDeep}" stop-opacity="0"/></radialGradient>
    <clipPath id="fclip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
  </defs>
  <style>
    text { font-family: ${SANS}; fill: ${C.fg}; }
    .h { font-size: 34px; font-weight: 700; letter-spacing: -0.5px; }
    .s { font-family: ${MONO}; font-size: 14px; fill: #A9AECB; }
  </style>
  <g clip-path="url(#fclip)">
    <rect width="${W}" height="${H}" fill="url(#fsky)"/>
    <rect width="${W}" height="${H}" fill="url(#fdawn)"><animate attributeName="opacity" values="0.7;1;0.7" dur="6s" repeatCount="indefinite"/></rect>
    ${stars.join("")}
    <path d="${hill}" fill="#07080F"/>
  </g>
  <text x="${W / 2}" y="84" text-anchor="middle" class="h">Say hello</text>
  <text x="${W / 2}" y="116" text-anchor="middle" class="s">amaankhan.site  ·  contact@amaankhan.site</text>
</svg>`;
}

// ---------- run ----------
write("hero.svg", hero());
PROJECTS.forEach((p, i) => write(`card-${p.key}.svg`, card(p, i)));
write("year.svg", year());
write("stack.svg", stack());
write("footer.svg", footer());
console.log(`total ${total}, active ${active}, busiest ${busiest.date} ${busiest.contributionCount}`);
