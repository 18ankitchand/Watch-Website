/* Draws any watch from a `design` object: front view as SVG, plus a real CSS-3D turntable. */
(() => {
const METAL = { gold: ["#f1d58f", "#8a6a2a"], silver: ["#eef0f3", "#7b8088"], black: ["#4a4c51", "#0f1012"], rose: ["#f2c6b2", "#94604d"], bronze: ["#d9a066", "#6b4423"] };
const shade = (h, t) => { const n = parseInt(h.slice(1), 16), m = t < 0 ? 0 : 255, a = Math.abs(t);
  return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (m - v) * a).toString(16).padStart(2, "0")).join(""); };
const cache = new Map();

function watchSVG(d, live) {
  const [c1, c2] = METAL[d.case] || METAL.silver, X = 250, Y = 400, u = Math.random().toString(36).slice(2, 7);
  const dr = d.bezel ? 108 : 124, mk = d.marks, sp = d.strap;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 800"><defs>
<linearGradient id="s${u}"><stop offset="0" stop-color="${shade(sp, -.5)}"/><stop offset=".5" stop-color="${sp}"/><stop offset="1" stop-color="${shade(sp, -.5)}"/></linearGradient>
<radialGradient id="c${u}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
<radialGradient id="d${u}"><stop offset="0" stop-color="${d.dial}"/><stop offset="1" stop-color="${d.dial2}"/></radialGradient></defs>`;
  for (const [a, b] of [[0, 330], [470, 800]]) {          // strap
    const top = a === 0, p = top ? "155,0 345,0 325,330 175,330" : "175,470 325,470 345,800 155,800";
    s += `<polygon points="${p}" fill="url(#s${u})"/>`;
    const ln = (y, o, w = 1.5) => `<line x1="${top ? 160 : 170}" x2="${top ? 340 : 330}" y1="${y}" y2="${y}" stroke="${o}" stroke-width="${w}"/>`;
    if (d.style === "leather") s += `<path d="M185 ${a} V${b} M315 ${a} V${b}" stroke="${shade(sp, .4)}" stroke-width="2" stroke-dasharray="9 7" fill="none"/>`;
    else for (let y = a + 4; y < b; y += d.style === "mesh" ? 5 : d.style === "rubber" ? 16 : 24)
      s += ln(y, d.style === "rubber" ? shade(sp, .22) : shade(sp, -.35), d.style === "mesh" ? 1 : 2.5);
  }
  for (let i = 0; i < 6; i++) s += `<ellipse cx="250" cy="${566 + i * 30}" rx="7" ry="10" fill="${shade(sp, -.6)}"/>`;
  for (const lx of [148, 310]) for (const ly of [240, 500]) s += `<rect x="${lx}" y="${ly}" width="42" height="60" rx="14" fill="${c2}"/>`;
  s += `<rect x="395" y="381" width="28" height="38" rx="6" fill="${c1}" stroke="${c2}"/><circle cx="${X}" cy="${Y}" r="150" fill="url(#c${u})" stroke="${c2}" stroke-width="2"/>`;
  s += `<circle cx="${X}" cy="${Y}" r="134" fill="${d.bezel || shade(c2, .15)}"/>`;
  if (d.bezel) {
    for (let m = 0; m < 60; m++) { const a = m * 6 * Math.PI / 180, r1 = 132, r2 = m % 5 ? 124 : 116;
      s += `<line x1="${X + r1 * Math.sin(a)}" y1="${Y - r1 * Math.cos(a)}" x2="${X + r2 * Math.sin(a)}" y2="${Y - r2 * Math.cos(a)}" stroke="#f1f1ee" stroke-width="${m % 5 ? 1.5 : 3}"/>`; }
    s += `<polygon points="250,268 244,282 256,282" fill="#e2572b"/>`;
  }
  s += `<circle cx="${X}" cy="${Y}" r="${dr}" fill="url(#d${u})"/>`;
  for (let h = 0; h < 12; h++) {
    const a = h * 30, big = h % 3 === 0;
    if (d.mark === "numeral" && big) { const rr = dr - 30, t = [12, 3, 6, 9][h / 3], ra = a * Math.PI / 180;
      s += `<text x="${X + rr * Math.sin(ra)}" y="${Y - rr * Math.cos(ra) + 10}" text-anchor="middle" font-family="Georgia,serif" font-size="30" fill="${mk}">${t}</text>`; }
    else if (d.mark === "dot") s += `<circle cx="${X}" cy="${Y - dr + 18}" r="${big ? 7 : 4.5}" transform="rotate(${a} ${X} ${Y})" fill="${mk}"/>`;
    else if (d.mark !== "none" || h === 0) s += `<rect x="${X - (big ? 4 : 2.5)}" y="${Y - dr + 8}" width="${big ? 8 : 5}" height="${big ? 26 : 18}" transform="rotate(${a} ${X} ${Y})" fill="${mk}"/>`;
  }
  if (d.sub) for (const [sx, sy] of [[X - 52, Y + 4], [X + 52, Y + 4], [X, Y + 60]])
    s += `<circle cx="${sx}" cy="${sy}" r="25" fill="none" stroke="${mk}" stroke-opacity=".55" stroke-width="2"/><line x1="${sx}" y1="${sy}" x2="${sx + 12}" y2="${sy - 14}" stroke="${mk}" stroke-width="2"/>`;
  s += `<text x="${X}" y="${Y - dr * .42}" text-anchor="middle" font-family="Georgia,serif" font-size="12" letter-spacing="3" fill="${mk}" opacity=".8">TEMPUS</text>`;
  const hand = (deg, len, w, col) => `<line x1="${X}" y1="${Y + 16}" x2="${X}" y2="${Y - len}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${deg} ${X} ${Y})"/>`;
  s += hand(-60, dr * .5, 8, mk) + hand(60, dr * .78, 5, mk);
  s += `<g><line x1="${X}" y1="${Y + 30}" x2="${X}" y2="${Y - dr + 6}" stroke="${d.accent}" stroke-width="2" transform="rotate(150 ${X} ${Y})"/>` +
       (live ? `<animateTransform attributeName="transform" type="rotate" from="0 ${X} ${Y}" to="360 ${X} ${Y}" dur="24s" repeatCount="indefinite"/>` : "") + `</g>`;
  s += `<circle cx="${X}" cy="${Y}" r="9" fill="${d.accent}"/><path d="M${X - dr} ${Y - 10} A${dr} ${dr} 0 0 1 ${X + 20} ${Y - dr} Q${X - 60} ${Y - 50} ${X - dr} ${Y - 10}Z" fill="#fff" opacity=".13"/></svg>`;
  return s;
}
const svgURI = (d, live) => { if (live) return "data:image/svg+xml;utf8," + encodeURIComponent(watchSVG(d, true));
  const k = JSON.stringify(d); if (!cache.has(k)) cache.set(k, "data:image/svg+xml;utf8," + encodeURIComponent(watchSVG(d))); return cache.get(k); };

// Real 3D: the face plane sits in front of a stack of discs (case thickness) and an engraved case-back.
function scene3D(d, { depth = 14, live = false, src } = {}) {
  const [c1, c2] = METAL[d.case] || METAL.silver, el = document.createElement("div");
  el.className = "scene3d";
  let discs = ""; for (let k = 1; k <= depth; k++) discs += `<i class="disc" style="transform:translateZ(${-k}px);background:linear-gradient(100deg,${c2},${c1} 45%,${c2})"></i>`;
  el.innerHTML = `<div class="rot3d"><img class="face" alt="" src="${src || svgURI(d, live)}">${discs}` +
    `<div class="back" style="transform:translateZ(${-depth - 1}px) rotateY(180deg);background:radial-gradient(circle,${c1},${c2})"><b>TEMPUS</b><span>Automatic<br>50 m</span></div></div>`;
  const rot = $1(".rot3d", el);
  el.setAngle = (ry, rx = 0) => { rot.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
  el.setAngle(0);
  return el;
}
const $1 = (s, r) => r.querySelector(s);
window.WatchKit = { watchSVG, svgURI, scene3D, METAL };
})();
