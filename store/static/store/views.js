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
  const fav = user.favorite_category || c.lastCat || cats[0]?.slug || "all";
  const favName = cats.find(x => x.slug === fav)?.name || "All";
  const picks = all.filter(w => fav === "all" || w.category === fav).slice(0, 6);
  const featured = picks[0] || all[0];
  const saved = favs.map(s => all.find(w => w.slug === s)).filter(Boolean);
  const orders = user.orders || [];
  const status = s => ({sandbox_pending:"Awaiting test payment",sandbox_paid:"Test payment verified",new:"Order received"})[s] || s;
  const card = w => `<button class="pick" data-slug="${esc(w.slug)}" data-cat="${esc(w.category)}"><div class="product-art"><img loading="lazy" alt="" src="${esc(imgOf(w))}"><span class="product-stock">${Number(w.stock)>0?"In stock":"Sold out"}</span></div><div class="product-copy"><small>${esc(cats.find(k=>k.slug===w.category)?.name || w.category)}</small><b>${esc(w.name)}</b><span>${esc(w.movement)} · ${esc(w.case_size_mm)} mm</span><strong>${money(w.price)}</strong><span class="product-action">Explore watch →</span></div></button>`;
  el.innerHTML = `
  <div class="storefront">
    <div class="store-kicker"><span>THE TEMPUS COLLECTION</span><span>${all.length} watch designs · ${cats.length} collections</span></div>
    <section class="dash-hero"><div class="hero-copy"><p class="eyebrow">TIME, PERSONALIZED.</p><h2>Make every<br>moment yours<span>.</span></h2>
    <p class="hero-desc">Discover a watch that feels like you. Explore the collection, turn each design in 3D and see how it looks on our virtual models.</p>
    <div class="row"><button class="solid" data-go="all">Explore collection ↗</button><button class="ghost" data-go="${esc(fav)}">Shop ${esc(favName)}</button></div>
    <div class="hero-foot"><span>01 / THE COLLECTION</span><span>INTERACTIVE 3D PREVIEW</span></div></div>
    <div class="hero-visual"><span class="hero-index">FEATURED DESIGN / 01</span><div class="dash-watch" id="dashWatch"></div>
    ${featured?`<button class="hero-product" data-cat="${esc(featured.category)}" data-slug="${esc(featured.slug)}"><span><small>FEATURED WATCH</small><b>${esc(featured.name)}</b><small>${esc(featured.movement)} · ${esc(featured.case_size_mm)} mm</small></span><strong>${money(featured.price)} ↗</strong></button>`:""}</div></section>
    <div class="experience-strip"><div><b>01 · Explore</b><span>Seven distinctive collections</span></div><div><b>02 · Try it on</b><span>Interactive virtual models</span></div><div><b>03 · Check out</b><span>eSewa test payment</span></div></div>
    <section class="collection-section"><div class="section-head"><div><p class="eyebrow">CURATED FOR YOU</p><h3>Discover your next watch.</h3></div><button class="ghost" data-go="all">View all watches ↗</button></div><div class="picks">${picks.map(card).join("")}</div></section>
    <section class="collection-section"><div class="section-head"><div><p class="eyebrow">FIND YOUR STYLE</p><h3>Shop by collection.</h3></div></div><div class="catgrid">${cats.map(k => {const w=all.find(x=>x.category===k.slug);return `<button class="cattile" data-go="${esc(k.slug)}">${w?`<img alt="" loading="lazy" src="${esc(imgOf(w))}">`:""}<b>${esc(k.name)} ↗</b><span>${esc(k.tagline||"")}</span></button>`;}).join("")}</div></section>
    <section class="account-section"><p class="eyebrow">YOUR TEMPUS ACCOUNT</p><h3>${greet()}, ${esc(user.name||"watch enthusiast")}.</h3><div class="stats"><div><b>${orders.length}</b><span>Orders</span></div><div><b>${saved.length}</b><span>Saved watches</span></div><div><b>${all.length}</b><span>Catalog designs</span></div></div>
    <div class="two"><section><h3>Your orders</h3>${orders.length ? orders.map(o=>`<div class="orow"><b>#${o.id}</b><span>${(o.lines||[]).map(l=>`${l.quantity}× ${esc(l.name)}`).join(", ")}</span><i>${money(o.total)} · ${esc(status(o.status))}${o.payment_url?` <a class="order-check" href="${esc(o.payment_url)}">Check payment</a>`:""}</i></div>`).join(""):`<p class="empty">No orders yet.</p>`}</section><section><h3>Saved watches</h3>${saved.length?`<div class="picks small">${saved.map(card).join("")}</div>`:`<p class="empty">Save a watch to revisit it here.</p>`}</section></div></section>
    <footer class="store-footer"><b>Tempus.</b><span>Interactive watch collection · Concept catalog · Sandbox checkout only</span><button class="link" data-go="all">Explore watches ↑</button></footer>
  </div>`;
  if (featured) {
    const sc = WatchKit.scene3D(featured.design, {depth:22,live:!reduce,src:featured.image||undefined});
    const host=$("#dashWatch");host.replaceChildren(sc);sc.setAngle(-18,4);
    if(!reduce){host.addEventListener("pointermove",e=>{const r=host.getBoundingClientRect();sc.setAngle(((e.clientX-r.left)/r.width-.5)*120,((e.clientY-r.top)/r.height-.5)*-20);});host.addEventListener("pointerleave",()=>sc.setAngle(-18,4));}
  }
  el.onclick=e=>{const g=e.target.closest("[data-go]"),p=e.target.closest("[data-slug]");if(g)c.openShop(g.dataset.go);else if(p)c.openShop(p.dataset.cat,p.dataset.slug);};
}
window.Views = { mountAuth, renderDashboard };
})();
