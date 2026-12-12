(() => {
"use strict";

const CURRENCY = "$";
const API = "/api/watches/";
const ORDER_API = "/api/orders/";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const lerp = (a, b, t) => a + (b - a) * t;
const lerpAny = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const money = n => CURRENCY + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const imgOf = w => w.image || WatchKit.svgURI(w.design);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

/* ------------------------------------------------------------------ *
 *  Models (man / woman) — flat editorial illustrations in SVG.
 *  Coordinates live in a 400 × 900 space.  The viewer's-right arm is the
 *  animated one: it swings across the body, then the camera zooms to the wrist.
 * ------------------------------------------------------------------ */
const MODELS = {
  woman: {
    skin: "#ecc2a4", skinDk: "#c8967a", hair: "#dcb86f", hairDk: "#c39a4e",
    top: "#151515", pants: "#f0e8d8", pantsDk: "#d6ccb6", shoe: "#9b6b43",
    S: [266, 214], Sb: [134, 214], E0: [284, 352], E1: [300, 338], Eb: [116, 352], Wb: [108, 470],
    r: [15.5, 13.5, 12.5, 11.2], L: 118, A1: 203, sleeve: false, hs: .93,
  },
  man: {
    skin: "#d7a07c", skinDk: "#b57f5d", hair: "#3b2b21", hairDk: "#2a1d16",
    top: "#2d3036", pants: "#cdbfa6", pantsDk: "#b4a589", shoe: "#f1efe9",
    S: [272, 222], Sb: [128, 222], E0: [294, 364], E1: [306, 348], Eb: [106, 364], Wb: [98, 482],
    r: [17.5, 15.5, 14, 12.2], L: 122, A1: 203, sleeve: true, hs: 1.02,
  },
};

function limb(a, b, ra, rb, fill) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const p = [[a[0] + nx * ra, a[1] + ny * ra], [b[0] + nx * rb, b[1] + ny * rb], [b[0] - nx * rb, b[1] - ny * rb], [a[0] - nx * ra, a[1] - ny * ra]];
  const d = "M" + p.map(q => q.map(v => v.toFixed(2)).join(" ")).join("L") + "Z";
  return `<path d="${d}" fill="${fill}"/><circle cx="${a[0]}" cy="${a[1]}" r="${ra}" fill="${fill}"/><circle cx="${b[0]}" cy="${b[1]}" r="${rb}" fill="${fill}"/>`;
}

// Back of a hand, fingers along +x, wrist at x=0, thumb on the -y side.
function handSVG(m) {
  const fingers = [[-8.6, 24, 6.4, -3], [-2.9, 27, 6.6, -1], [2.9, 25, 6.4, 1.5], [8.4, 19, 5.6, 4]];
  let o = `<g transform="scale(${m.hs})" fill="${m.skin}" stroke="${m.skinDk}" stroke-width=".5" stroke-linejoin="round">`;
  o += `<path d="M4 -9 C9 -14 15 -18 22 -19" fill="none" stroke="${m.skinDk}" stroke-width="8" stroke-linecap="round"/>`;
  o += `<path d="M4 -9 C9 -14 15 -18 22 -19" fill="none" stroke="${m.skin}" stroke-width="7" stroke-linecap="round"/>`;
  for (const [y, len, w, rot] of fingers) {
    o += `<g transform="rotate(${rot} 22 ${y})"><rect x="22" y="${y - w / 2}" width="${len}" height="${w}" rx="${w / 2}"/>` +
         `<ellipse cx="${22 + len - 4.4}" cy="${y}" rx="2.7" ry="${w / 2 - 1.3}" fill="#f7e5da" stroke="none" opacity=".85"/></g>`;
  }
  o += `<path stroke="none" d="M-3 -11.5 C8 -13.5 20 -13.5 29 -12.5 L29 12.5 C20 13.5 8 13 -3 11.5 Z"/></g>`;
  return o;
}

function staticBody(g, m) {
  const woman = g === "woman";
  let o = `<ellipse cx="200" cy="858" rx="130" ry="11" fill="rgba(0,0,0,.09)"/>`;
  // legs
  if (woman) {
    o += `<path d="M150 430 L200 430 L198 560 L192 842 L112 842 Z" fill="${m.pants}"/><path d="M250 430 L200 430 L202 560 L208 842 L288 842 Z" fill="${m.pants}"/>`;
    o += `<path d="M168 440 L152 842 M232 440 L248 842" stroke="${m.pantsDk}" stroke-width="1.2" fill="none"/>`;
    o += `<ellipse cx="150" cy="847" rx="40" ry="10" fill="${m.shoe}"/><ellipse cx="250" cy="847" rx="40" ry="10" fill="${m.shoe}"/>`;
  } else {
    o += `<path d="M140 430 L200 430 L198 560 L194 842 L128 842 Z" fill="${m.pants}"/><path d="M260 430 L200 430 L202 560 L206 842 L272 842 Z" fill="${m.pants}"/>`;
    o += `<path d="M168 440 L161 842 M232 440 L239 842" stroke="${m.pantsDk}" stroke-width="1.2" fill="none"/>`;
    o += `<ellipse cx="158" cy="848" rx="38" ry="11" fill="${m.shoe}" stroke="#d6d3cb"/><ellipse cx="242" cy="848" rx="38" ry="11" fill="${m.shoe}" stroke="#d6d3cb"/>`;
  }
  // hair behind (woman)
  if (woman) o += `<path d="M163 88 C158 44 242 44 237 88 C244 130 248 176 236 208 C222 214 178 214 164 208 C152 176 156 130 163 88 Z" fill="${m.hair}"/>`;
  // neck + torso
  const nx = woman ? [187, 26] : [182, 36];
  o += `<rect x="${nx[0]}" y="120" width="${nx[1]}" height="70" rx="10" fill="${m.skin}"/>`;
  if (woman) {
    o += `<path d="M142 218 C144 200 156 193 172 190 L184 182 L216 182 L228 190 C244 193 256 200 258 218 L256 300 L144 300 Z" fill="${m.skin}"/>`;
    o += `<path d="M152 198 L170 190 C178 238 222 238 230 190 L248 198 C256 236 254 300 252 336 L250 440 L150 440 L148 336 C146 300 144 236 152 198 Z" fill="${m.top}"/>`;
    o += `<rect x="150" y="428" width="100" height="8" fill="${m.pantsDk}"/>`;
  } else {
    o += `<path d="M132 222 C134 202 150 194 170 190 L182 180 L218 180 L230 190 C250 194 266 202 268 222 L266 300 L134 300 Z" fill="${m.skin}"/>`;
    o += `<path d="M132 222 C134 204 150 196 170 192 C180 208 220 208 230 192 C250 196 266 204 268 222 L266 330 L262 440 L138 440 L134 330 Z" fill="${m.top}"/>`;
    o += `<rect x="138" y="428" width="124" height="11" fill="#5a4636"/><rect x="194" y="430" width="12" height="7" rx="1" fill="#c9b99a"/>`;
  }
  // head
  if (!woman) o += `<ellipse cx="167" cy="95" rx="5" ry="9" fill="${m.skin}"/><ellipse cx="233" cy="95" rx="5" ry="9" fill="${m.skin}"/>`;
  o += `<ellipse cx="200" cy="92" rx="${woman ? 32 : 33}" ry="${woman ? 41 : 42}" fill="${m.skin}"/>`;
  o += `<ellipse cx="200" cy="146" rx="${woman ? 15 : 19}" ry="6" fill="${m.skinDk}" opacity=".35"/>`;
  if (woman) {
    o += `<path d="M168 84 C170 52 232 50 232 84 C222 68 200 60 190 62 C180 64 172 74 168 84 Z" fill="${m.hairDk}"/>`;
    o += `<path d="M166 90 C158 130 160 172 170 198 C177 170 175 130 173 96 Z M234 90 C242 130 240 172 230 198 C223 170 225 130 227 96 Z" fill="${m.hair}"/>`;
  } else {
    o += `<path d="M166 88 C160 46 240 46 234 88 C230 72 222 64 200 63 C178 64 170 72 166 88 Z" fill="${m.hair}"/>`;
  }
  // back (viewer-left) arm, hanging
  o += limb(m.Sb, m.Eb, m.r[0], m.r[1], m.skin) + limb(m.Eb, m.Wb, m.r[2], m.r[3], m.skin);
  if (m.sleeve) o += limb(m.Sb, [lerp(m.Sb[0], m.Eb[0], .55), lerp(m.Sb[1], m.Eb[1], .55)], 20, 19.5, m.top);
  o += `<g transform="translate(${m.Wb[0]} ${m.Wb[1]}) rotate(90) scale(1 -1)">${handSVG(m)}</g>`;
  return o;
}

let uid = 0;
// Builds a figure inside an <svg>; returns a controller with drawArm(t) and watch helpers.
function buildFigure(svg, g) {
  const m = MODELS[g], id = "wc" + (++uid);
  svg.innerHTML =
    `<defs><clipPath id="${id}"><rect x="-13.5" y="-12.6" width="27" height="25.2"/></clipPath>` +
    `<filter id="${id}s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>` +
    staticBody(g, m) + `<g class="arm"></g>` +
    `<g class="watch" opacity="0"><ellipse cx="1" cy="1.5" rx="12" ry="14" fill="rgba(0,0,0,.28)" filter="url(#${id}s)"/>` +
    `<g clip-path="url(#${id})"><g class="watch-inner"><image x="-17" y="-27.2" width="34" height="54.4" preserveAspectRatio="none"/></g></g></g>`;
  const gArm = $(".arm", svg), gWatch = $(".watch", svg), img = $("image", svg);
  const pose = t => {
    const e = lerpAny(m.E0, m.E1, t), a = (90 + (m.A1 - 90) * t) * Math.PI / 180, ad = a * 180 / Math.PI;
    const W = [e[0] + m.L * Math.cos(a), e[1] + m.L * Math.sin(a)];
    const c = [W[0] - Math.cos(a) * 13, W[1] - Math.sin(a) * 13];
    return { e, W, a, ad, c };
  };
  const drawArm = t => {
    const p = pose(t);
    let s = limb(m.S, p.e, m.r[0], m.r[1], m.skin) + limb(p.e, p.W, m.r[2], m.r[3], m.skin);
    if (m.sleeve) s += limb(m.S, [lerp(m.S[0], p.e[0], .55), lerp(m.S[1], p.e[1], .55)], 20, 19.5, m.top);
    s += `<g transform="translate(${p.W[0].toFixed(2)} ${p.W[1].toFixed(2)}) rotate(${p.ad.toFixed(2)})">${handSVG(m)}</g>`;
    gArm.innerHTML = s;
    gWatch.setAttribute("transform", `translate(${p.c[0].toFixed(2)} ${p.c[1].toFixed(2)}) rotate(${(p.ad + 180).toFixed(2)})`);
  };
  drawArm(0);
  return {
    svg, drawArm, watchCenter: () => pose(1).c, wristPoint: () => pose(1).W,
    setWatch(url, animate = true) {
      img.setAttribute("href", url);
      gWatch.setAttribute("opacity", "1");
      if (animate && !reduce && $(".watch-inner", svg).animate)
        $(".watch-inner", svg).animate([{ opacity: 0, transform: "scale(.6) rotate(-40deg)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
    },
  };
}

/* ------------------------------------------------------------------ *
 *  State + animation helpers
 * ------------------------------------------------------------------ */
const FULL = [0, 30, 400, 840];
const state = { user: null, cat: "all", cats: [], all: [], want: null, gender: null, watches: [], cur: -1, fig: null, armUp: false, pose: 0, view: FULL.slice(), zoomed: false, bag: [], busy: false };
const tokens = {};
function animateTo(ch, from, to, ms, apply) {
  const tok = tokens[ch] = (tokens[ch] || 0) + 1;
  return new Promise(res => {
    if (reduce || !ms) { apply(to); return res(); }
    const t0 = performance.now();
    (function f(now) {
      if (tokens[ch] !== tok) return res();
      const p = Math.min(1, (now - t0) / ms);
      apply(lerpAny(from, to, ease(p)));
      p < 1 ? requestAnimationFrame(f) : res();
    })(t0);
  });
}
const setView = v => { state.view = v; $("#fig").setAttribute("viewBox", v.map(n => +n.toFixed(2)).join(" ")); };
const stageAspect = () => { const r = $("#stage").getBoundingClientRect(); return r.width / Math.max(1, r.height); };
function zoomTarget() {
  const A = stageAspect(), c = state.fig.watchCenter(), W = state.fig.wristPoint(), h = Math.max(92, 78 / A), w = h * A;
  const fx = c[0] + (W[0] - c[0]) * .9, fy = c[1] + (W[1] - c[1]) * .9;   // look slightly toward the hand
  return [fx - w / 2, fy - h / 2, w, h];
}
async function raiseArm() {
  state.armUp = true;
  await animateTo("pose", state.pose, 1, 1200, t => { state.pose = t; state.fig.drawArm(t); });
}
async function setZoom(on) {
  state.zoomed = on;
  document.body.classList.toggle("zoomed", on);
  $("#zoomBtn").textContent = on ? "Full look" : "Zoom to wrist";
  positionRail();
  await animateTo("view", state.view, on ? zoomTarget() : FULL, reduce ? 0 : 1400, setView);
}

/* ------------------------------------------------------------------ *
 *  Data
 * ------------------------------------------------------------------ */
async function fetchWatches(g) { return TempusAPI.watches(g, state.cat); }
const preload = url => new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = url; setTimeout(res, 4000); });
function notice(msg) { const n = $("#notice"); n.hidden = !msg; n.textContent = msg || ""; }

/* ------------------------------------------------------------------ *
 *  Rail of cards
 * ------------------------------------------------------------------ */
const isMobile = () => matchMedia("(max-width:760px)").matches;
function buildRail() {
  const rail = $("#rail");
  rail.innerHTML = "";
  state.watches.forEach((w, i) => {
    const b = document.createElement("button");
    b.className = "card pre";
    b.innerHTML = `<img src="${esc(imgOf(w))}" alt=""><span>${esc(w.name)}</span>`;
    b.setAttribute("aria-label", `${w.name}, ${money(w.price)}`);
    b.addEventListener("click", () => select(i));
    rail.appendChild(b);
  });
  positionRail();
  requestAnimationFrame(() => requestAnimationFrame(() => $$(".card", rail).forEach((c, i) => {
    c.style.transitionDelay = (reduce ? 0 : i * 70) + "ms";
    c.classList.remove("pre");
    setTimeout(() => c.style.transitionDelay = "", 1400 + i * 70);
  })));
}
function positionRail() {
  const rail = $("#rail"), n = state.watches.length, mob = isMobile();
  rail.classList.toggle("strip", mob);
  const vw = innerWidth, vh = innerHeight;
  const baseX = Math.min(Math.max(vw * .17, 150), 270), stepX = Math.min(vw * .085, 118), stepY = Math.min(Math.max(vh * .085, 50), 84);
  const zoomed = state.zoomed, half = Math.floor(n / 2);
  rail.classList.toggle("docked", zoomed && !mob);
  $$(".card", rail).forEach((c, i) => {
    c.classList.toggle("is-current", i === state.cur);
    if (mob) { c.style.removeProperty("--x"); return; }
    const k = ((i - Math.max(state.cur, 0) + n + half) % n) - half;
    const sign = Math.sign(k) || 1, ak = Math.abs(k), far = ak > (zoomed ? 3 : 6);
    c.classList.toggle("far", far);
    if (zoomed) {   // compact dock along the bottom, between the details and the zoom button
      c.style.setProperty("--x", `${k * 82 + 150}px`);
      c.style.setProperty("--y", `${vh / 2 - 74}px`);
      c.style.setProperty("--s", ".72");
      c.style.setProperty("--o", far ? "0" : "1");
      return;
    }
    c.style.setProperty("--x", `${sign * (baseX + (ak - 1) * stepX)}px`);
    c.style.setProperty("--y", `${k * stepY + 36}px`);
    c.style.setProperty("--s", `${Math.max(.55, 1 - ak * .06)}`);
    c.style.setProperty("--o", far ? "0" : `${Math.max(.45, 1 - ak * .09)}`);
  });
  const cur = $$(".card", rail)[state.cur];
  if (mob && cur) cur.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
}

/* ------------------------------------------------------------------ *
 *  Selecting a watch
 * ------------------------------------------------------------------ */
const mid = w => Math.floor(w.angles.length / 2);
function showAngle(i) {
  const w = state.watches[state.cur]; if (!w) return;
  $(":scope > img", $("#now")).src = w.angles && w.angles.length ? w.angles[i] : imgOf(w);
}
function sweep(w) {
  clearInterval(state.sw);
  if (!w.angles || !w.angles.length) {                       // procedural watch: real 3D turntable
    if (reduce || !state.scene) return;
    const seq = [0, 30, 60, 90, 60, 30, 0, -30, -60, -90, -60, -30, 0]; let k = 0;
    state.sw = setInterval(() => { if (k >= seq.length) return clearInterval(state.sw); state.scene.setAngle(seq[k++]); }, 110);
    return;
  }
  w.angles.forEach(u => { new Image().src = u; });
  if (reduce) return;
  const n = w.angles.length, m = mid(w), seq = [];
  for (let i = m; i < n; i++) seq.push(i);
  for (let i = n - 2; i >= 0; i--) seq.push(i);
  for (let i = 1; i <= m; i++) seq.push(i);
  let k = 0;
  state.sw = setInterval(() => { if (k >= seq.length) return clearInterval(state.sw); showAngle(seq[k++]); }, 85);
}
function fillPanel(w) {
  const gl = { men: "Men", women: "Women", unisex: "Unisex" }[w.gender] || "";
  $("#pMeta").textContent = [gl, w.case_size_mm && `${w.case_size_mm} mm`, w.movement, w.water_resistance_m && `${w.water_resistance_m} m`].filter(Boolean).join(" · ");
  $("#pName").textContent = w.name;
  $("#pDesc").textContent = w.description || w.tagline || "";
  $("#pPrice").textContent = money(w.price);
  $("#addBtn").disabled = w.stock === 0;
  $("#addBtn").textContent = w.stock === 0 ? "Sold out" : "Add to bag";
  $("#nextBtn").hidden = state.watches.length < 2;
  const now = $("#now");
  const hasPhotos = !!(w.angles && w.angles.length), proc = !hasPhotos;
  now.classList.toggle("has-angles", hasPhotos); now.classList.toggle("proc", proc);
  if (proc) { state.scene = WatchKit.scene3D(w.design, { depth: 12, src: imgOf(w) }); $(".scene-slot", now).replaceChildren(state.scene); }
  const sv = favs().includes(w.slug); $("#saveBtn").textContent = sv ? "Saved ✓" : "Save";
  $(":scope > img", now).src = w.angles && w.angles.length ? w.angles[mid(w)] : imgOf(w); $(".nt b", now).textContent = w.name; $(".nt i", now).textContent = money(w.price);
  for (const e of [$("#pName"), $("#pMeta")]) { e.classList.remove("anim-in"); void e.offsetWidth; e.classList.add("anim-in"); }
}
async function select(i) {
  if (!state.watches.length || (i === state.cur && state.armUp)) return;
  state.cur = i;
  const w = state.watches[i];
  fillPanel(w);
  positionRail();
  state.fig.setWatch(imgOf(w));
  sweep(w);
  if (!state.armUp) {
    await sleep(350);
    await raiseArm();
    await sleep(200);
    if (!state.zoomed) await setZoom(true);
  }
}
const step = d => state.watches.length > 1 && select((state.cur + d + state.watches.length) % state.watches.length);

/* ------------------------------------------------------------------ *
 *  Starting / switching model
 * ------------------------------------------------------------------ */
async function loadGender(g, { first = false } = {}) {
  if (state.busy) return;
  state.busy = true;
  try {
    const stage = $("#stage");
    if (!first) { stage.classList.add("swap"); await sleep(280); }
    state.gender = g; store.set("tempus.gender", g);
    document.body.dataset.gender = g;
    $$(".seg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.gender === g)));
    notice("");
    state.armUp = false; state.pose = 0; state.zoomed = false; state.cur = -1; state.watches = [];
    document.body.classList.remove("zoomed");
    $("#zoomBtn").textContent = "Zoom to wrist";
    tokens.pose = (tokens.pose || 0) + 1; tokens.view = (tokens.view || 0) + 1;
    setView(FULL.slice());
    state.fig = buildFigure($("#fig"), g);
    $("#rail").innerHTML = "";
    stage.classList.remove("swap");
    let list = [];
    try { list = await fetchWatches(g); }
    catch (e) { notice("Couldn't load the watches. Please refresh."); console.error(e); return; }
    if (!list.length) { notice("No watches here yet. Check back soon."); return; }
    state.watches = list;
    await Promise.all(list.map(w => preload(imgOf(w))));
    buildRail();
    const wi = state.want ? list.findIndex(w => w.slug === state.want) : -1; state.want = null;
    select(Math.max(0, wi));
  } finally { state.busy = false; }
}

/* ------------------------------------------------------------------ *
 *  Bag + orders
 * ------------------------------------------------------------------ */
function saveBag() { store.set("tempus.bag", JSON.stringify(state.bag)); }
function renderBag() {
  const count = state.bag.reduce((s, l) => s + l.qty, 0), total = state.bag.reduce((s, l) => s + l.qty * l.price, 0);
  $("#bagCount").textContent = count;
  $("#bagTotal").textContent = money(total);
  $("#sandboxTotal").textContent = "NPR " + Number(total).toFixed(2);
  $("#bagItems").innerHTML = state.bag.length ? state.bag.map(l => `
    <div class="line"><img src="${esc(l.image)}" alt=""><div><b>${esc(l.name)}</b>${money(l.price)}
      <div class="qty"><button data-id="${l.id}" data-d="-1" aria-label="Fewer">−</button><span>${l.qty}</span><button data-id="${l.id}" data-d="1" aria-label="More">+</button></div></div>
      <span>${money(l.price * l.qty)}</span></div>`).join("") : `<p class="empty">Your bag is empty.</p>`;
  $("#orderBtn").disabled = !state.bag.length;
}
function addToBag() {
  const w = state.watches[state.cur]; if (!w) return;
  const line = state.bag.find(l => l.id === w.id);
  if (line) line.qty = Math.min(10, line.qty + 1);
  else state.bag.push({ id: w.id, name: w.name, price: Number(w.price), image: imgOf(w), qty: 1 });
  saveBag(); renderBag();
  const b = $("#addBtn"); b.textContent = "Added"; setTimeout(() => b.textContent = "Add to bag", 1100);
}
function toggleBag(open) {
  const b = $("#bag"); b.classList.toggle("open", open); b.setAttribute("aria-hidden", String(!open));
  if (open) { const f=$("#orderForm"); if(state.user){if(!f.customer_name.value)f.customer_name.value=state.user.name||"";if(!f.email.value)f.email.value=state.user.email||"";} $("#bagClose").focus(); }
}
async function placeOrder(e) {
  e.preventDefault();
  const f = e.target, msg = $("#orderMsg"); msg.className = ""; msg.textContent = "";
  const body = {
    customer_name: f.customer_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), address: f.address.value.trim(),
    payment_method: "esewa_sandbox",
    items: state.bag.map(l => ({ watch: l.id, quantity: l.qty, name: l.name, price: l.price })),
  };
  if (!f.reportValidity() || !state.bag.length) return;
  $("#orderBtn").disabled = true; $("#orderBtn").textContent="Connecting to eSewa…"; msg.textContent="Creating secure test payment…";
  try {
    const d = await TempusAPI.order(body);
    if (d.payment && d.checkout_url) {
      const gateway = "https://rc-epay.esewa.com.np/api/epay/main/v2/form";
      if (d.payment.url !== gateway) throw new Error("Invalid sandbox gateway");
      msg.textContent = "Order saved. Opening eSewa… ";
      const fallback = document.createElement("a");
      fallback.href = d.checkout_url; fallback.textContent = "Retry payment";
      msg.append(fallback);
      const form = document.createElement("form");
      form.method = "POST"; form.action = gateway;
      for (const [name, value] of Object.entries(d.payment.fields)) {
        const input = document.createElement("input");
        input.type = "hidden"; input.name = name; input.value = value;
        form.appendChild(input);
      }
      document.body.appendChild(form);
      HTMLFormElement.prototype.submit.call(form);
      return;
    }
    throw new Error("Payment session unavailable");
  } catch (err) {
    msg.className = "err";
    const d = (err && err.data) || {};
    msg.textContent = Object.entries(d).map(([k, v]) => `${k.replace("_", " ")}: ${[].concat(v).map(x => typeof x === "object" ? "invalid" : x).join(", ")}`).join(" · ") || "Network error. Please try again.";
  }
  $("#orderBtn").disabled = !state.bag.length; $("#orderBtn").textContent="Continue to eSewa";
}

/* ------------------------------------------------------------------ *
 *  Boot
 * ------------------------------------------------------------------ */
function wire() {
  $$(".seg button").forEach(b => b.addEventListener("click", () => b.dataset.gender !== state.gender && loadGender(b.dataset.gender)));
  $("#nextBtn").addEventListener("click", () => step(1));
  $("#addBtn").addEventListener("click", addToBag);
  const now = $("#now");
  now.addEventListener("pointermove", e => {
    const w = state.watches[state.cur]; if (!w) return;
    clearInterval(state.sw);
    const r = now.getBoundingClientRect();
    if (!w.angles || !w.angles.length) { if (state.scene) state.scene.setAngle(((e.clientX - r.left) / r.width - .5) * 190, ((e.clientY - r.top) / r.height - .5) * -24); return; }
    showAngle(Math.max(0, Math.min(w.angles.length - 1, Math.floor((e.clientX - r.left) / r.width * w.angles.length))));
  });
  now.addEventListener("pointerleave", () => { const w = state.watches[state.cur]; if (!w) return; if (w.angles && w.angles.length) showAngle(mid(w)); else if (state.scene) state.scene.setAngle(0); });
  $("#zoomBtn").addEventListener("click", () => state.armUp && setZoom(!state.zoomed));
  $("#stage").addEventListener("click", () => state.armUp && setZoom(!state.zoomed));
  $("#bagBtn").addEventListener("click", () => toggleBag(true));
  $("#bagClose").addEventListener("click", () => toggleBag(false));
  $("#orderForm").addEventListener("submit", placeOrder);
  $("#bagItems").addEventListener("click", e => {
    const b = e.target.closest("button[data-id]"); if (!b) return;
    const l = state.bag.find(x => x.id === +b.dataset.id); l.qty += +b.dataset.d;
    state.bag = state.bag.filter(x => x.qty > 0); saveBag(); renderBag();
  });
  addEventListener("keydown", e => {
    if (e.key === "Escape") toggleBag(false);
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  let lastWheel = 0;
  addEventListener("wheel", e => {
    if (e.target.closest("#bag") || Math.abs(e.deltaY) < 24 || performance.now() - lastWheel < 650) return;
    lastWheel = performance.now(); step(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
  let sx = null;
  addEventListener("pointerdown", e => { sx = e.pointerType === "touch" ? e.clientX : null; });
  addEventListener("pointerup", e => { if (sx !== null && Math.abs(e.clientX - sx) > 70 && !e.target.closest("#rail,#bag")) step(e.clientX < sx ? 1 : -1); sx = null; });
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { positionRail(); if (state.zoomed && state.fig) setView(zoomTarget()); }, 120); });
}

const favKey = () => "tempus.fav." + (state.user ? state.user.email : "guest");
function favs() { try { return JSON.parse(store.get(favKey()) || "[]"); } catch { return []; } }
function toggleFav() {
  const w = state.watches[state.cur]; if (!w) return;
  const f = favs(), i = f.indexOf(w.slug); i < 0 ? f.push(w.slug) : f.splice(i, 1);
  store.set(favKey(), JSON.stringify(f)); $("#saveBtn").textContent = i < 0 ? "Saved ✓" : "Save";
}
function syncCats() {
  const nav = $("#cats");
  $("#catMenu").innerHTML = [{ slug: "all", name: "All watches", tagline: "Every category" }, ...state.cats].map(c =>
    `<button data-cat="${esc(c.slug)}" aria-current="${c.slug === state.cat}"><b>${esc(c.name)}</b><span>${esc(c.tagline || "")}</span></button>`).join("");
  nav.innerHTML = [{ slug: "all", name: "All" }, ...state.cats].map(c => `<button data-cat="${esc(c.slug)}" aria-pressed="${c.slug === state.cat}">${esc(c.name)}</button>`).join("");
}
async function showView(v) {
  document.body.dataset.view = v;
  $$(".nav [data-view]").forEach(b => b.setAttribute("aria-current", String(b.dataset.view === v)));
  if (v !== "dashboard") return;
  if (!state.all.length) state.all = await TempusAPI.watches();
  Views.renderDashboard(state.user, { all: state.all, cats: state.cats, favs: favs(), imgOf, money, esc,
    lastCat: state.cat === "all" ? null : state.cat, openShop: (cat, slug) => { state.cat = cat || "all"; store.set("tempus.cat", state.cat); state.want = slug || null; syncCats(); enterShop(true); } });
}
async function enterShop(reload) {
  showView("shop");
  if (state.fig) { if (reload) loadGender(state.gender); return; }
  const saved = store.get("tempus.gender");
  if (saved && MODELS[saved]) return loadGender(saved, { first: true });
  $("#choose").hidden = false;
  $$("#choose .choice").forEach(c => c.addEventListener("click", () => { $("#choose").hidden = true; loadGender(c.dataset.gender, { first: true }); }, { once: true }));
}
function afterAuth() {
  document.body.classList.remove("loading"); document.body.classList.add("ready");
  state.cat = (state.user && state.user.favorite_category) || store.get("tempus.cat") || "all";
  syncCats(); showView("dashboard");
}

async function boot() {
  try { state.bag = JSON.parse(store.get("tempus.bag") || "[]"); } catch { state.bag = []; }
  renderBag(); wire();
  $$("#cats").forEach(n => n.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
    state.cat = b.dataset.cat; store.set("tempus.cat", state.cat); $$("#cats button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); if (state.fig) loadGender(state.gender); }));
  $$(".nav [data-view]").forEach(b => b.addEventListener("click", () => b.dataset.view === "shop" ? enterShop() : showView("dashboard")));
  const menu = $("#catMenu"), toggleMenu = on => { menu.hidden = !on; $("#catBtn").setAttribute("aria-expanded", String(on)); };
  $("#catBtn").addEventListener("click", e => { e.stopPropagation(); toggleMenu(menu.hidden); });
  menu.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
    toggleMenu(false); state.cat = b.dataset.cat; store.set("tempus.cat", state.cat); state.want = null; syncCats(); enterShop(true); });
  document.addEventListener("click", () => toggleMenu(false));
  addEventListener("keydown", e => { if (e.key === "Escape") toggleMenu(false); });
  $("#signOut").addEventListener("click", async () => { await TempusAPI.logout(); location.reload(); });
  $("#saveBtn").addEventListener("click", toggleFav);
  $$("#choose .choice").forEach(c => buildFigure($("svg", c), c.dataset.gender));

  const count = $("#count"), dur = reduce ? 0 : 2000, t0 = performance.now();
  const dataP = Promise.all([TempusAPI.categories().catch(() => []), TempusAPI.me().catch(() => null)]);
  await new Promise(res => (function f(now) {
    const p = dur ? Math.min(1, (now - t0) / dur) : 1;
    count.textContent = Math.round(ease(p) * 100);
    p < 1 ? requestAnimationFrame(f) : res();
  })(t0));
  const [cats, user] = await dataP;
  state.cats = cats; state.user = user;
  await sleep(200);
  if (user) return afterAuth();
  document.body.classList.remove("loading");
  showView("auth");
  Views.mountAuth(cats, u => { state.user = u; $("#auth").classList.remove("leaving"); afterAuth(); });
}
boot();
})();
