/* Auth screen (3D watch) + personalised dashboard. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const msgOf = e => { const d = (e && e.data) || {}; if (d.detail) return d.detail;
  return Object.entries(d).map(([k, v]) => `${k.replace("_", " ")}: ${[].concat(v).join(" ")}`).join(" · ") || "Couldn't reach the server. Try again."; };

function mountAuth(cats, onDone) {
  const form = $("#authForm"), msg = $("#authMsg"), btn = $("#authBtn"), pw = $("[name=password]", form);
  const sc = WatchKit.scene3D({ case: "gold", dial: "#17181c", dial2: "#050506", marks: "#e9d9a8", strap: "#3a2a22", style: "leather",
    mark: "baton", sub: false, accent: "#d6a94a", bezel: "" }, { depth: 30, live: true });
  $("#authWatch").replaceChildren(sc);
  let mode = "in", flip = 0, mx = 0, my = 0;
  const apply = () => sc.setAngle(flip + mx * 26, -my * 12);
  addEventListener("pointermove", e => { if (document.body.dataset.view !== "auth") return; mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; apply(); });
  pw.addEventListener("focus", () => { flip = 180; apply(); });                 // turn the watch over: engraved case-back
  pw.addEventListener("blur", () => { flip = 0; apply(); });
  document.querySelectorAll("#authForm .tabs button").forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.tab; form.classList.toggle("signup", mode === "up");
    document.querySelectorAll("#authForm .tabs button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    btn.textContent = mode === "up" ? "Create account" : "Sign in"; pw.autocomplete = mode === "up" ? "new-password" : "current-password"; msg.textContent = "";
  }));
  form.addEventListener("submit", async e => {
    e.preventDefault(); msg.className = ""; msg.textContent = ""; btn.disabled = true;
    const b = Object.fromEntries(new FormData(form));
    try {
      const user = mode === "in" ? await TempusAPI.login({ email: b.email, password: b.password }) : await TempusAPI.register(b);
      flip = 360; apply(); await wait(500);                                     // wind: one full turn, then zoom into the dial
      sc.classList.add("unlock"); $("#auth").classList.add("leaving"); await wait(1100);
      onDone(user);
    } catch (err) {
      msg.className = "err"; msg.textContent = msgOf(err);
      sc.classList.remove("shake"); void sc.offsetWidth; sc.classList.add("shake");
    } finally { btn.disabled = false; }
  });
}

const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

function renderDashboard(user, c) {
  const el = $("#dash"), { all, cats, favs, imgOf, money, esc } = c;
  const fav = user.favorite_category || c.lastCat || cats[0].slug, favName = (cats.find(x => x.slug === fav) || cats[0]).name;
  const picks = all.filter(w => w.category === fav).slice(0, 6);
  const saved = favs.map(s => all.find(w => w.slug === s)).filter(Boolean);
  const card = w => `<button class="pick" data-slug="${esc(w.slug)}" data-cat="${esc(w.category)}"><img alt="" src="${esc(imgOf(w))}"><b>${esc(w.name)}</b><span>${money(w.price)}</span></button>`;
  const orders = user.orders || [];
  el.innerHTML = `
  <div class="dash-hero"><div><p class="meta">${greet()}</p><h2>${esc(user.name)}</h2>
    <p class="desc">${c.lastCat || user.favorite_category ? "Picked from what you browse." : "A good place to start."} Hover the watch to turn it.</p>
    <div class="row"><button class="solid" data-go="${esc(fav)}">Shop ${esc(favName)}</button><button class="ghost" data-go="all">Browse everything</button></div></div>
    <div class="dash-watch" id="dashWatch"></div></div>
  <div class="stats"><div><b>${orders.length}</b><span>Orders</span></div><div><b>${saved.length}</b><span>Saved</span></div><div><b>${all.filter(w => w.category === fav).length}</b><span>${esc(favName)} watches</span></div></div>
  <h3>Picked for you</h3><div class="picks">${picks.map(card).join("")}</div>
  <h3>Browse by category</h3><div class="catgrid">${cats.map(k => { const w = all.find(x => x.category === k.slug);
    return `<button class="cattile" data-go="${esc(k.slug)}">${w ? `<img alt="" src="${esc(imgOf(w))}">` : ""}<b>${esc(k.name)}</b><span>${esc(k.tagline || "")}</span></button>`; }).join("")}</div>
  <div class="two"><section><h3>Your orders</h3>${orders.length ? orders.map(o => `<div class="orow"><b>#${o.id}</b><span>${(o.lines || []).map(l => `${l.quantity}× ${esc(l.name)}`).join(", ")}</span><i>${money(o.total)} · ${esc(o.status)}</i></div>`).join("") : `<p class="empty">No orders yet. Your first watch is waiting.</p>`}</section>
  <section><h3>Saved watches</h3>${saved.length ? `<div class="picks small">${saved.map(card).join("")}</div>` : `<p class="empty">Tap Save on any watch to keep it here.</p>`}</section></div>`;
  if (picks[0]) {
    const sc = WatchKit.scene3D(picks[0].design, { depth: 22, live: true, src: picks[0].image || undefined });
    const host = $("#dashWatch"); host.replaceChildren(sc);
    host.addEventListener("pointermove", e => { const r = host.getBoundingClientRect(); sc.setAngle(((e.clientX - r.left) / r.width - .5) * 120, ((e.clientY - r.top) / r.height - .5) * -20); });
    host.addEventListener("pointerleave", () => sc.setAngle(-18, 4)); sc.setAngle(-18, 4);
  }
  el.onclick = e => { const g = e.target.closest("[data-go]"), p = e.target.closest(".pick");
    if (g) c.openShop(g.dataset.go); else if (p) c.openShop(p.dataset.cat, p.dataset.slug); };
}
window.Views = { mountAuth, renderDashboard };
})();
