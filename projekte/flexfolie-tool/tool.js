/* Flexfolie-Werkzeug: macht aus den Anleitungen «Schriftzug» und «Grafik» eine interaktive Schritt-für-Schritt-Anleitung.
   Beide Seiten nutzen dieses Skript und merken sich dieselbe Auswahl (Kleidungsstück, Position, Farben).
   Ohne JavaScript und beim Drucken bleibt die normale Anleitung mit allen Schritten. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, wrap = $(".wrap");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KEY = "flexfolie-werkzeug";
  const TYPE = document.body.dataset.anleitung, WORT = TYPE === "wort";
  const DRAW = window.FLEX_KLEIDER, MOTIVE = window.FLEX_MOTIVE;

  /* ========== DATEN: hier lassen sich Farben, Grössen und Positionen anpassen ========== */
  const FOILS = [["Oliv", "#6f7a55"], ["Schwarz", "#1d1d1f"], ["Weiss", "#ffffff"], ["Rot", "#c8322f"], ["Gold", "#d9a521"], ["Pink", "#e4589b"], ["Türkis", "#159a9c"]];
  const FABRICS = [["Weiss", "#ffffff"], ["Grau", "#b9bcc1"], ["Schwarz", "#2b2d31"], ["Dunkelblau", "#34456b"], ["Beige", "#e2d3b8"], ["Rosa", "#efc3cf"]];
  // stem = Strichdicke im Verhältnis zur Schriftgrösse (geschätzt, für den 2-mm-Hinweis)
  const FONTS = {
    breit: { label: "Breit", css: '"Archivo Black","Arial Black",Impact,sans-serif', w: 400, stem: .15 },
    schmal: { label: "Schmal", css: 'Anton,Impact,"Arial Black",sans-serif', w: 400, stem: .12 },
    rund: { label: "Rund", css: '"Lilita One","Arial Black",sans-serif', w: 400, stem: .12 },
    duenn: { label: "Dünn", css: 'Inter,"Segoe UI",sans-serif', w: 100, stem: .03 }
  };
  const GRAFIK = {
    stern: { name: "Stern", file: "Stern.jpg", gleich: true }, herz: { name: "Herz", file: "Herz.jpg", gleich: true },
    smiley: { name: "Smiley", file: "Smiley.jpg", gleich: true }, schnuppe: { name: "Sternschnuppe", file: "Sternschnuppe.jpg", gleich: false }
  };

  // Empfohlene Grössen in cm: [Schriftzug, Grafik]
  const GR = { vorne: [[20, 25], [12, 15]], hinten: [[20, 25], [15, 20]], klein: [[6, 10], [5, 8]], aermel: [[12, 18], [5, 8]], bein: [[20, 30]], beinKurz: [[14, 18]], kordel: [[20, 25], [9, 11]], frei: [[6, 22], [5, 15]] };
  const MITTE = "Längs in der Mitte falten und kurz andrücken. Die Falz zeigt die <b>Mitte</b>.";
  const BEIN = "Das Hosenbein der Länge nach falten und kurz andrücken. Die <b>Falz</b> zeigt die Mitte des Beins.";
  /* Position: nr = Nummer auf dem Plakat «Verzierung positionieren», v = Zeichnung, x/y = Mitte des Motivs in der Zeichnung
     (mit top: Oberkante), rot = Drehung, rand = äussere Naht (hohe Wörter rücken nach innen), box = sichtbarer Ausschnitt beim Platzieren, nur = nur für "wort" oder "grafik",
     falten/abstand = Text im Schritt «Position festlegen» (ohne Angabe bleibt der Text der Anleitung) */
  const gross = (v, x, top) => [
    { id: "vorne", nr: 1, name: "Vorne gross", info: "In der Mitte, 8 cm unter dem Ausschnitt", v, x, top, mitte: true, gr: GR.vorne, nur: "grafik" },
    { id: "vorne", nr: 2, name: "Vorne breit", info: "Auf Brusthöhe, 20–25 cm breit", v, x, top, mitte: true, gr: GR.vorne, nur: "wort" }];
  const brust = (v, x, y) => ({ id: "brust", nr: 4, name: "Brust", info: "Linke Seite, auf Höhe der Achsel", v, x, y, gr: GR.klein,
    falten: "Die Verzierung kommt auf die <b>linke Seite</b>, von der Person aus gesehen, die das Kleidungsstück trägt.", abstand: "Auf <b>Höhe der Achsel</b> platzieren, nicht zu nah am Ärmel." });
  const AERMEL = { id: "aermel", nr: 5, name: "Ärmel", falten: "Den Ärmel flach hinlegen und der Länge nach falten. Die <b>Falz</b> zeigt die Mitte.", gr: GR.aermel };
  const aermel = (v, w, g) => [
    { ...AERMEL, info: "Auf der Falz, der Länge nach", abstand: "Den Schriftzug <b>der Länge nach</b> auf die Falz legen.", v, ...w, nur: "wort" },
    { ...AERMEL, info: "Auf der Falz, klein", abstand: "Die Grafik <b>klein</b> auf die Falz legen.", v, ...g, nur: "grafik" }];
  const beinLang = (v, x, y, rot, rand, gr, box) => ({ rand, id: "bein", nr: 7, name: "Hosenbein", info: "Aussen, nahe an der Falz oder Naht", v, x, y, rot, box, gr, nur: "wort", falten: BEIN, abstand: "<b>Aussen</b> am Bein, nahe an der Falz oder Naht, der Länge nach." });
  const schenkel = (v, x, y) => ({ id: "schenkel", nr: 8, name: "Oberschenkel", info: "Klein, vorne in der Beinmitte", v, x, y, gr: GR.klein, falten: BEIN, abstand: "<b>Klein</b>, vorne in der Beinmitte." });
  const unten = (v, x, y, rand) => ({ id: "unten", nr: 9, name: "Unten am Bein", info: `Mit Abstand zum ${rand}`, v, x, y, gr: GR.klein, falten: BEIN, abstand: `Mit Abstand zum <b>${rand}</b>.` });
  const frei = views => ({ id: "frei", name: "Eigene Position", info: "Selbst wählen, aber nie über Nähte oder Taschen", v: views[0][0], views, frei: true, gr: GR.frei,
    falten: "Die passende Seite des Kleidungsstücks nach oben legen.", abstand: "Auflegen, messen und aus Distanz anschauen. <b>Nie über Nähte oder Taschen.</b>" });
  const VH = k => [[k + "V", "vorne"], [k + "H", "hinten"]];

  // cm = Einheiten der Zeichnung pro Zentimeter
  const KLEIDER = {
    hoodie: { name: "Hoodie", fertig: "Dein Hoodie ist fertig!", cm: 3.8, ziel: [176, 165], pos: [
      { id: "vorne", nr: WORT ? 2 : 1, name: WORT ? "Vorne breit" : "Vorne gross", info: "In der Mitte, zwischen Kordeln und Tasche", v: "hoodieV", x: 176, y: WORT ? 174 : 171, mitte: true, gr: GR.kordel,
        abstand: "In der Mitte, <b>unter den Kordeln</b> und mit Abstand zur Tasche." },
      { id: "hinten", nr: 3, name: "Hinten gross", info: "In der Mitte, unter der Kapuze", v: "hoodieH", x: 173, top: 124, mitte: true, gr: GR.hinten, falten: MITTE, abstand: "In der Mitte, <b>unter der Kapuze</b>. Die Kapuze darf das Motiv nicht verdecken." },
      brust("hoodieV", 228, 117), ...aermel("hoodieV", { x: 293, y: 168, rot: 76 }, { x: 57, y: 165, rot: 16 }),
      { id: "kapuze", nr: 6, name: "Kapuze", info: "Auf der Seite, weg von der Naht", v: "kapuze", x: 76, y: 85, cm: 4.6, gr: GR.klein, falten: "Die Kapuze <b>seitlich</b> flach hinlegen.", abstand: "Auf der Seite platzieren, <b>weg von der Naht</b>." },
      frei(VH("hoodie"))] },
    sweater: { name: "Sweater", fertig: "Dein Sweater ist fertig!", cm: 3.8, ziel: [178, 140], pos: [
      ...gross("sweaterV", 179, 73),
      { id: "hinten", nr: 3, name: "Hinten gross", info: "In der Mitte, 8 cm unter dem Ausschnitt", v: "sweaterH", x: 174, top: 56, mitte: true, gr: GR.hinten },
      brust("sweaterV", 228, 95), ...aermel("sweaterV", { x: 293, y: 146, rot: 76 }, { x: 62, y: 143, rot: 16 }), frei(VH("sweater"))] },
    shirt: { name: "T-Shirt", fertig: "Dein T-Shirt ist fertig!", cm: 4, ziel: [120, 110], pos: [...gross("shirtV", 120, 70), brust("shirtV", 149, 80), frei([["shirtV", "vorne"]])] },
    jogger: { name: "Jogginghose mit Bündchen", fertig: "Deine Jogginghose ist fertig!", cm: 3.5, ziel: [118, 150], pos: [
      beinLang("joggerV", 131, 160, 93, 147, GR.bein, [0, 70, 167, 190]), schenkel("joggerV", 118, 126), unten("joggerV", 125, 297, "Bündchen"), frei(VH("jogger"))] },
    lang: { name: "Jogginghose mit Saum", fertig: "Deine Jogginghose ist fertig!", cm: 3.5, ziel: [122, 150], pos: [
      beinLang("langV", 134, 160, 90, 150, GR.bein, [0, 70, 170, 190]), schenkel("langV", 121, 126), unten("langV", 126, 311, "Saum"), frei(VH("lang"))] },
    shorts: { name: "Shorts", fertig: "Deine Shorts sind fertig!", cm: 4.1, ziel: [142, 140], pos: [
      beinLang("shortsV", 165, 156, 91, 182, GR.beinKurz), schenkel("shortsV", 141, 138), unten("shortsV", 143, 176, "Saum"), frei(VH("shorts"))] }
  };
  /* ========== ENDE DATEN ========== */

  // Welcher Schritt der Anleitung welche Übung bekommt
  const AT = WORT ? { size: 2, font: 3, mirror: 4, lay: 5, weed: 7, place: 8, press: 9 } : { load: 1, trace: 2, size: 4, mirror: 5, lay: 6, weed: 8, place: 9, press: 10 };

  const start = { type: TYPE, word: "HAPPY", font: "breit", grafik: "stern", kleid: "hoodie", pos: "vorne", seite: 0, rot: 0,
    foil: FOILS[0][1], fabric: FABRICS[0][1], cm: 0, placed: false, px: 0, py: 0, page: 0, all: false, forgot: false };
  const state = { ...start };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k in start) if (typeof saved[k] === typeof start[k]) state[k] = saved[k];
  } catch {}
  if (state.type !== TYPE) Object.assign(state, { type: TYPE, page: 0, cm: 0, placed: false, forgot: false });
  if (!FONTS[state.font] || state.font === "duenn") state.font = "breit";
  if (!GRAFIK[state.grafik]) state.grafik = "stern";
  if (!KLEIDER[state.kleid]) state.kleid = "hoodie";
  if (!FOILS.some(f => f[1] === state.foil)) state.foil = start.foil;
  if (!FABRICS.some(f => f[1] === state.fabric)) state.fabric = start.fabric;
  const clean = s => s.replace(/[^\p{L}\p{N} !?&.+-]/gu, "").slice(0, 12);
  state.word = clean(state.word);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

  const word = () => state.word.trim() || "HAPPY";
  const kleid = () => KLEIDER[state.kleid];
  const posList = () => kleid().pos.filter(p => !p.nur || p.nur === TYPE);
  const pos = () => posList().find(p => p.id === state.pos) || posList()[0];
  const view = () => { const p = pos(); return p.views ? (p.views[state.seite] || p.views[0])[0] : p.v; };
  const unit = () => pos().cm || kleid().cm;
  const range = () => pos().gr[WORT ? 0 : 1] || pos().gr[0];
  const cmNow = () => state.cm || Math.round((range()[0] + range()[1]) / 2);
  const along = () => WORT && Math.abs(pos().rot || 0) > 45; // der Länge nach
  const das = WORT ? "Das Wort" : "Die Grafik", dasKlein = WORT ? "das Wort" : "die Grafik";
  const symm = () => !WORT && GRAFIK[state.grafik].gleich;

  /* ---------- Hilfen ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const ctxM = document.createElement("canvas").getContext("2d");
  const ratio = (w = word(), f = FONTS[state.font]) => { ctxM.font = `${f.w} 100px ${f.css}`; return Math.max(ctxM.measureText(w).width / 100, .1); };
  const say = (box, text, kind = "") => { box.textContent = text; box.className = "msg " + kind; };
  const msg = '<p class="msg" role="status"></p>';
  const lum = hex => { const c = [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const grid = (w, h) => `<rect width="${w}" height="${h}" fill="url(#grid)"/>`;
  const press = (b, on) => b.setAttribute("aria-pressed", on);

  /* Das Motiv, zentriert um 0/0. w = Breite in Einheiten der Zeichnung */
  const highOf = w => WORT ? w / ratio() * .74 : w * MOTIVE[state.grafik].h / 100;
  function fillMotif(g, w) {
    g.classList.add("motif"); g.replaceChildren();
    if (WORT) {
      const f = FONTS[state.font], s = w / ratio(), t = document.createElementNS(NS, "text");
      t.setAttribute("class", "solid word"); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", s); t.setAttribute("y", s * .35);
      t.style.cssText = `font-family:${f.css};font-weight:${f.w}`; t.textContent = word(); g.append(t);
    } else {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("class", "solid word"); p.setAttribute("fill-rule", "evenodd"); p.setAttribute("d", MOTIVE[state.grafik].d); p.setAttribute("transform", `scale(${w / 100})`); g.append(p);
    }
  }
  const fitWidth = (maxW, maxH) => WORT ? Math.min(maxH * ratio(), maxW) : Math.min(maxW, maxH * 100 / MOTIVE[state.grafik].h);

  /* Kleiderzeichnungen einmal ablegen, danach nur noch verweisen */
  const defs = el(`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${Object.entries(DRAW).map(([k, o]) => `<g id="k-${k}">${o.svg}</g>`).join("")}
    ${Object.entries(MOTIVE).map(([k, o]) => `<path id="m-${k}" fill-rule="evenodd" d="${o.d}"/>`).join("")}
    <clipPath id="kordeln"><path d="M154 60H164V153H154ZM197 60H207V153H197Z"/></clipPath></defs></svg>`);
  document.body.prepend(defs);

  // Zielpunkt (Mitte des Motivs) für die gewählte Position
  function target() {
    const p = pos(), d = DRAW[view()];
    if (p.frei) return { x: kleid().ziel[0], y: Math.min(kleid().ziel[1], d.h - 30) };
    const h = highOf(cmNow() * unit());
    return { x: p.rand ? Math.min(p.x, p.rand - h / 2 - unit()) : p.x, y: p.top !== undefined ? p.top + h / 2 : p.y };
  }
  const placedAt = () => state.placed ? { x: state.px, y: state.py } : target();
  const turn = () => pos().frei ? state.rot : pos().rot || 0;

  /* Kleidungsstück mit Motiv */
  function scene(svg, at, flip, box) {
    const v = view(), d = DRAW[v], b = box || [0, 0, d.w, d.h], fresh = svg.dataset.v !== v;
    if (fresh) {
      svg.dataset.v = v;
      svg.innerHTML = `<use href="#k-${v}"/><g class="under"></g><g class="at"><g class="flip"></g></g>` + (v === "hoodieV" ? '<use href="#k-hoodieV" clip-path="url(#kordeln)" style="pointer-events:none"/>' : "");
    }
    svg.setAttribute("viewBox", b.join(" "));
    fillMotif($(".flip", svg), cmNow() * unit());
    $(".flip", svg).setAttribute("transform", flip ? "scale(-1,1)" : "");
    $(".at", svg).setAttribute("transform", `translate(${at.x},${at.y}) rotate(${turn()})`);
    return fresh;
  }
  const motifName = () => WORT ? `Schriftzug ${word()}` : `Grafik ${GRAFIK[state.grafik].name}`;

  /* ---------- Vorhandene Zeichnungen der Anleitung: Motiv und Farben übernehmen (auch für den Ausdruck) ---------- */
  const statics = $$(".wrap svg text").filter(t => t.textContent === "HAPPY").map(t => ({
    t, size: +t.getAttribute("font-size"), len: +t.getAttribute("textLength"), adjust: t.getAttribute("lengthAdjust"), thin: !t.classList.contains("vt"), font: t.style.fontFamily }));
  statics.forEach(s => { if (!s.thin) s.t.classList.add("word"); });
  const stars = WORT ? [] : $$('.wrap svg use[href="#star"]');
  const labels = $$(".wrap svg[aria-label]").map(s => [s, s.getAttribute("aria-label")]);
  function applyStatics() {
    const original = word() === "HAPPY" && state.font === "breit";
    for (const s of statics) {
      if (original) {
        s.t.textContent = "HAPPY"; s.t.style.fontFamily = s.font; s.t.style.fontWeight = "";
        s.t.setAttribute("font-size", s.size); s.t.setAttribute("textLength", s.len); s.t.setAttribute("lengthAdjust", s.adjust);
      } else {
        const f = s.thin ? FONTS.duenn : FONTS[state.font];
        s.t.removeAttribute("textLength"); s.t.removeAttribute("lengthAdjust");
        s.t.textContent = word(); s.t.style.fontFamily = f.css; s.t.style.fontWeight = f.w;
        s.t.setAttribute("font-size", Math.min(s.size, s.len / ratio(word(), f)));
      }
    }
    stars.forEach(u => u.setAttribute("href", state.grafik === "stern" ? "#star" : "#m-" + state.grafik));
    labels.forEach(([s, l]) => s.setAttribute("aria-label", WORT ? l.replace("HAPPY", word()) : l.replace(/Sterns?\b/g, GRAFIK[state.grafik].name)));
    const own = state.foil !== start.foil || state.fabric !== start.fabric;
    const vars = { "--my-foil": state.foil, "--my-foil-dark": `color-mix(in srgb, ${state.foil} 72%, #000)`, "--my-fabric": state.fabric,
      "--my-edge": "var(--muted)", "--sh1": "rgba(0,0,0,.1)", "--sh2": "rgba(0,0,0,.17)", "--sh3": "rgba(0,0,0,.55)" };
    for (const k in vars) own ? root.style.setProperty(k, vars[k]) : root.style.removeProperty(k);
  }

  /* ---------- Startseite: planen ---------- */
  const hero = $(".hero"), heroFig = $("figure", hero);
  [...heroFig.children].forEach(c => c.classList.add("static"));
  const preview = el('<svg class="live" role="img"></svg>'); heroFig.prepend(preview);
  const swatches = (name, k, list) => `<div role="radiogroup" aria-label="${name}" class="row" data-k="${k}">` +
    list.map(([n, c]) => `<button type="button" role="radio" class="sw" title="${n}" aria-label="${n}" data-c="${c}" style="background:${c}"></button>`).join("") + "</div>";
  const thumb = k => { const v = k + "V", d = DRAW[v]; return `<svg viewBox="0 0 ${d.w} ${d.h}" aria-hidden="true"><use href="#k-${v}"/></svg>`; };
  const designer = el(`<div class="designer">
    <div role="group" aria-label="Motiv"><span class="cap">Was möchtest du aufbügeln?</span><div class="row">
      <button type="button" class="btn alt" data-type="wort">Schriftzug</button><button type="button" class="btn alt" data-type="grafik">Grafik</button></div></div>
    ${WORT ? '<div><label class="cap" for="wort">Dein Wort</label><input id="wort" maxlength="12" autocomplete="off" spellcheck="false" placeholder="HAPPY"></div>'
      : `<div role="group" aria-label="Deine Grafik"><span class="cap">Deine Grafik</span><div class="pics four">${Object.entries(GRAFIK).map(([k, g]) =>
        `<button type="button" class="btn alt pic" data-grafik="${k}" aria-label="${g.name}" title="${g.name}"><svg viewBox="-54 -54 108 108" aria-hidden="true"><use href="#m-${k}" class="solid"/></svg></button>`).join("")}</div></div>`}
    <div role="group" aria-label="Kleidungsstück"><span class="cap">Worauf?</span><div class="pics">${Object.entries(KLEIDER).map(([k, o]) =>
      `<button type="button" class="btn alt pic" data-kleid="${k}">${thumb(k)}<span>${o.name}</span></button>`).join("")}</div></div>
    <div role="group" aria-label="Position"><span class="cap">Wo?</span><div class="row wo"></div><p class="info"></p></div>
  </div>`);
  const colors = el(`<div class="designer colors"><div><span class="cap">Farbe der Folie</span>${swatches("Farbe der Folie", "foil", FOILS)}</div>
    <div><span class="cap">Farbe des Stoffs</span>${swatches("Farbe des Stoffs", "fabric", FABRICS)}</div>
    <p class="msg low" role="status" style="min-height:0"></p></div>`);
  hero.append(designer); preview.after(colors);
  const fresh = () => { state.cm = 0; state.placed = false; state.rot = 0; };
  const input = $("#wort", designer);
  if (input) {
    input.value = state.word === "HAPPY" ? "" : state.word;
    input.addEventListener("input", () => { const c = clean(input.value); if (c !== input.value) input.value = c; state.word = c; update(); });
  }
  $$("[data-type]", designer).forEach(b => {
    press(b, b.dataset.type === TYPE);
    b.onclick = () => { if (b.dataset.type !== TYPE) { save(); location.href = b.dataset.type === "wort" ? "flexfolie-schriftzug.html" : "flexfolie-grafik.html"; } };
  });
  $$("[data-grafik]", designer).forEach(b => b.onclick = () => { state.grafik = b.dataset.grafik; update(); });
  $$("[data-kleid]", designer).forEach(b => b.onclick = () => { state.kleid = b.dataset.kleid; state.pos = pos().id; state.seite = 0; fresh(); update(); });
  $$("[role=radiogroup]", colors).forEach(g => {
    const b = $$("button", g), pick = x => { state[g.dataset.k] = x.dataset.c; update(); };
    b.forEach((x, i) => {
      x.onclick = () => pick(x);
      x.onkeydown = e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); const n = b[(i + d + b.length) % b.length]; pick(n); n.focus(); }
      };
    });
  });
  const sideButtons = p => p.views && p.views.length > 1 ? p.views.map(([, n], i) => `<button type="button" class="btn alt small" data-seite="${i}" aria-pressed="${i === state.seite}">${n}</button>`).join("") : "";
  const wo = $(".wo", designer);
  wo.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    state.pos = b.dataset.pos; state.seite = 0; fresh(); update(); $(`[data-pos="${state.pos}"]`, wo).focus({ preventScroll: true });
  };
  function drawDesigner() {
    const p = pos();
    $$("[role=radiogroup]", colors).forEach(g => $$("button", g).forEach(b => {
      const on = b.dataset.c === state[g.dataset.k]; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; }));
    $$("[data-grafik]", designer).forEach(b => press(b, b.dataset.grafik === state.grafik));
    $$("[data-kleid]", designer).forEach(b => press(b, b.dataset.kleid === state.kleid));
    wo.innerHTML = posList().map(q => `<button type="button" class="btn alt small" data-pos="${q.id}" aria-pressed="${q === p}">${q.name}</button>`).join("");
    $(".info", designer).textContent = p.info + (p.nr ? ` (Nr. ${p.nr} auf dem Plakat)` : "") + ".";
    const low = contrast(state.foil, state.fabric) < 1.7, m = $(".low", colors);
    m.textContent = low ? "Folie und Stoff sind fast gleich hell. Mit einer Kontrastfarbe sieht man das Motiv besser." : ""; m.className = "msg low bad"; m.style.display = low ? "" : "none";
    scene(preview, target(), false);
    preview.setAttribute("aria-label", `${kleid().name} mit ${motifName()}, Position ${p.name}`);
  }

  /* ---------- Übungen in den Schritten ---------- */
  const steps = $$(".step"); // 0 = Material, danach die nummerierten Schritte
  const labs = {};
  function addLab(key, html, draw, hideCaption) {
    const n = AT[key], fig = $("figure", steps[n]), lab = el(`<div class="lab">${html}</div>`);
    [...fig.children].forEach(c => { if (c.matches("svg") || (!c.matches(".panel") && $("svg", c)) || (hideCaption && c.matches("figcaption"))) c.classList.add("static"); });
    fig.prepend(lab); steps[n].classList.add("has-lab"); labs[key] = { draw: () => draw(lab) }; return lab;
  }

  /* Grafik laden: passendes Übungsbild anbieten */
  if (!WORT) {
    const a = el('<a class="btn alt" style="align-self:flex-start;text-decoration:none" download></a>'), box = el('<div class="lab"></div>');
    box.append(a); $("figure", steps[AT.load]).append(box);
    labs.load = { draw: () => { const f = GRAFIK[state.grafik].file; a.href = "flexfolie-grafik/" + f; a.textContent = f + " herunterladen"; } };
  }

  /* Nachzeichnen: Schwellenwert */
  if (!WORT) {
    const TW = 680, TH = 380; let thr = 60, traced = false, light = null, key = "";
    const lab = addLab("trace", `<canvas width="${TW}" height="${TH}" style="cursor:default" role="img" aria-label="Bild mit gelb markierter Fläche"></canvas>
      <label>Schwellenwert<input type="range" min="20" max="235" step="1"></label>
      <div class="row"><button type="button" class="btn">Nachzeichnen</button></div>${msg}`, () => {
      if (key !== state.grafik) { key = state.grafik; traced = false; thr = 60; light = null; }
      if (!light) {
        const c = document.createElement("canvas"); c.width = TW; c.height = TH; const x = c.getContext("2d"), s = document.createElement("canvas"); s.width = TW / 2; s.height = TH / 2;
        const y = s.getContext("2d"), w = fitWidth(400, 300) / 200; y.translate(TW / 4, TH / 4); y.scale(w, w); y.fill(new Path2D(MOTIVE[key].d), "evenodd");
        x.drawImage(s, 0, 0, TW, TH); const a = x.getImageData(0, 0, TW, TH).data; light = new Uint8Array(TW * TH);
        const spots = [[28, 34, 4], [306, 40, 5], [40, 158, 5], [300, 150, 4], [318, 96, 3], [20, 100, 3]];
        for (let i = 0; i < light.length; i++) {
          const px = i % TW, py = i / TW | 0, m = a[i * 4 + 3] / 255, spot = spots.some(([u, v, r]) => (px / 2 - u) ** 2 + (py / 2 - v) ** 2 < r * r);
          light[i] = (spot ? 196 : 248) * (1 - m) + (35 + 115 * px / TW) * m; // Motiv links dunkel, rechts heller
        }
      }
      const cv = $("canvas", lab), cx = cv.getContext("2d"), img = cx.createImageData(TW, TH), d = img.data, on = i => light[i] < thr;
      for (let i = 0; i < light.length; i++) {
        const px = i % TW, y = on(i); let c = y ? [246, 214, 40] : [light[i], light[i], light[i]];
        if (traced && ((px && on(i - 1) !== y) || (i >= TW && on(i - TW) !== y) || (px < TW - 1 && on(i + 1) !== y))) c = [200, 40, 35];
        else if (traced) c = [250, 250, 250];
        d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
      }
      cx.putImageData(img, 0, 0); $("input", lab).value = thr;
      const m = $(".msg", lab), low = thr < 160, high = thr > 196;
      if (!traced) low ? say(m, "Noch nicht das ganze Motiv ist gelb. Schieb den Schwellenwert weiter nach rechts.") : high ? say(m, "Zu viel: Jetzt werden auch die Flecken im Hintergrund gelb.", "bad") : say(m, "Genau richtig: Das Motiv ist ganz gelb, der Hintergrund nicht. Klick auf «Nachzeichnen».", "good");
      else low ? say(m, "Die rote Schnittlinie folgt nicht dem ganzen Motiv. Erhöhe den Schwellenwert.", "bad") : high ? say(m, "Auch die Flecken haben eine Schnittlinie. Verringere den Schwellenwert.", "bad") : say(m, "Super! Die rote Linie folgt genau dem Rand. Ihr folgt später das Messer.", "good");
    }, true);
    $("input", lab).oninput = e => { thr = +e.target.value; traced = false; labs.trace.draw(); };
    $(".btn", lab).onclick = () => { traced = true; labs.trace.draw(); };
  }

  /* Grösse */
  const size = addLab("size", `<svg viewBox="0 0 340 200" role="img" aria-label="Motiv mit Lineal"></svg>
    <label>${das} grösser oder kleiner ziehen<input type="range" step="1"></label>${msg}`, lab => {
    const [lo, hi] = range(), max = Math.round(hi * 1.35), min = Math.max(2, Math.round(lo * .4)), cm = state.cm || Math.max(min, Math.round(lo * .6));
    const u = Math.min(300 / max, 140 / highOf(max)), svg = $("svg", lab), w = cm * u, x0 = 170 - max * u / 2;
    let ticks = ""; for (let i = 0; i <= max; i++) ticks += `M${x0 + i * u} 172v${i % 5 ? 5 : 10}`;
    svg.innerHTML = `${grid(340, 200)}<g class="m" transform="translate(${x0 + w / 2},${158 - highOf(w) / 2})"></g><path d="M${x0} 172H${x0 + max * u}${ticks}" class="dim"/>
      <path d="M${x0 + w} ${158 - highOf(w)}V172" class="dash"/>` + Array.from({ length: Math.floor(max / 5) + 1 }, (_, i) => `<text x="${x0 + i * 5 * u}" y="196" text-anchor="middle" class="lbl" font-size="11">${i * 5}</text>`).join("");
    fillMotif($(".m", svg), w);
    const r = $("input", lab); r.min = min; r.max = max; r.value = cm;
    const what = `${cm} cm ${along() ? "lang" : "breit"}. `, ziel = `Für «${pos().name}» passen ${lo}–${hi} cm.`, m = $(".msg", lab);
    const thin = WORT && cm / ratio() * FONTS[state.font].stem < .2;
    cm < lo ? say(m, what + "Noch zu klein. " + ziel) : cm > hi ? say(m, what + "Zu gross. " + ziel, "bad")
      : thin ? say(m, what + "Die Grösse passt, aber bei einem so langen Wort werden die Linien wahrscheinlich dünner als 2 mm. Nimm ein kürzeres Wort oder eine andere Position.", "bad") : say(m, what + "Passt! " + ziel, "good");
  }, true);
  $("input", size).oninput = e => { state.cm = +e.target.value; update(); };

  /* Schrift */
  let tryFont = state.font;
  if (WORT) {
    const font = addLab("font", `<div class="row fonts" role="group" aria-label="Schrift">` +
      ["duenn", "breit", "schmal", "rund"].map(k => `<button type="button" class="btn alt" data-f="${k}" style='font-family:${FONTS[k].css};font-weight:${FONTS[k].w}'>${FONTS[k].label}</button>`).join("") +
      `</div><svg viewBox="0 0 340 150" role="img" aria-label="Schriftprobe mit deinem Wort">${grid(340, 150)}<g></g></svg>
      <div class="row"><button type="button" class="btn test">Entgitter-Test starten</button></div>${msg}`, lab => {
      const f = FONTS[tryFont], g = $("g", lab), w = word(), s = Math.min(62, 270 / ratio(w, f)), chars = [...w];
      g.replaceChildren(); ctxM.font = `${f.w} ${s}px ${f.css}`;
      const x0 = 170 - ctxM.measureText(w).width / 2;
      chars.forEach((c, i) => {
        const t = document.createElementNS(NS, "text"); t.textContent = c;
        t.setAttribute("class", "letter" + (tryFont === "duenn" ? "" : " solid word")); t.setAttribute("x", x0 + ctxM.measureText(chars.slice(0, i).join("")).width); t.setAttribute("y", 90); t.setAttribute("font-size", s);
        t.style.cssText = `font-family:${f.css};font-weight:${f.w};${tryFont === "duenn" ? "fill:var(--fg)" : ""}`; g.append(t);
      });
      $$("[data-f]", lab).forEach(b => press(b, b.dataset.f === tryFont));
      say($(".msg", lab), "Wähle eine Schrift und teste, ob sie das Entgittern aushält.");
    }, true);
    $$("[data-f]", font).forEach(b => b.onclick = () => { tryFont = b.dataset.f; if (tryFont !== "duenn") state.font = tryFont; update(); });
    $(".test", font).onclick = () => {
      labs.font.draw();
      if (tryFont === "duenn") {
        $("svg g", font).getBoundingClientRect(); // Startposition festhalten, damit die Bewegung sichtbar ist
        $$(".letter", font).forEach((t, i) => { if (i % 3 !== 1) t.style.transform = `translate(${i % 2 ? 6 : -5}px,${26 + i * 7 % 17}px) rotate(${i % 2 ? 38 : -47}deg)`; });
        say($(".msg", font), "Gerissen! Die Linien sind dünner als 2 mm. Nimm eine kräftigere Schrift.", "bad");
      } else say($(".msg", font), "Hält! Kräftige Linien lassen sich gut entgittern und überstehen die Wäsche. Diese Schrift siehst du ab jetzt überall.", "good");
    };
  }

  /* Spiegeln */
  let mirrored = false, ironed = false;
  const mirror = addLab("mirror", `<svg viewBox="0 0 560 200" role="img" aria-label="Links die Schneidematte, rechts der Stoff">${grid(560, 200)}
      <rect x="20" y="24" width="220" height="130" rx="6" class="bed"/><g class="left"></g><text x="130" y="180" text-anchor="middle" class="lblb">Bildschirm und Matte</text>
      <path d="M252 90 Q280 44 308 90" class="dim" stroke-width="2" marker-end="url(#arr)"/><text x="280" y="38" text-anchor="middle" class="lbl">wenden</text>
      <rect x="320" y="24" width="220" height="130" rx="8" class="stoff" stroke="var(--line)"/><g class="right"></g><text x="430" y="180" text-anchor="middle" class="lblb">Auf dem Stoff</text></svg>
    <div class="row"><button type="button" class="btn alt flipit">Horizontal spiegeln</button><button type="button" class="btn go">Folie wenden und aufbügeln</button></div>${msg}`, lab => {
    const w = fitWidth(185, WORT ? 48 : 100);
    [[".left", 130, mirrored ? -1 : 1], [".right", 430, mirrored ? 1 : -1]].forEach(([s, x, f]) => { const g = $(s, lab); fillMotif(g, w); g.setAttribute("transform", `translate(${x},89) scale(${f},1)`); });
    $(".right", lab).style.display = ironed ? "" : "none"; press($(".flipit", lab), mirrored);
    const m = $(".msg", lab), name = WORT ? "" : GRAFIK[state.grafik].name;
    if (!ironed) mirrored ? say(m, symm() ? `Gespiegelt! Beim Motiv «${name}» sieht man keinen Unterschied. Und auf dem Stoff?` : WORT ? "Am Bildschirm steht das Wort jetzt spiegelverkehrt. Und auf dem Stoff?" : "Am Bildschirm schaut die Grafik jetzt auf die andere Seite. Und auf dem Stoff?")
      : say(m, "Was passiert, wenn du die Folie so aufbügelst? Probiere es aus.");
    else if (mirrored) say(m, WORT ? "Richtig! Auf dem Stoff kann man das Wort lesen." : "Richtig! Auf dem Stoff sieht die Grafik aus wie im Original.", "good");
    else symm() ? say(m, `Glück gehabt: Beim Motiv «${name}» fällt es nicht auf. Bei der Sternschnuppe oder bei Text schon. Gewöhne dir an, immer zu spiegeln.`)
      : say(m, `Oje, ${dasKlein} steht verkehrt auf dem Stoff. Spiegeln und nochmals aufbügeln!`, "bad");
  });
  $(".flipit", mirror).onclick = () => { mirrored = !mirrored; ironed = false; state.forgot = false; update(); };
  $(".go", mirror).onclick = () => { ironed = true; labs.mirror.draw(); };

  /* Folie einlegen */
  let side = "";
  const lay = addLab("lay", `<p><b>Welche Seite der Folie kommt nach unten auf die Matte?</b></p>
    <div class="row"><button type="button" class="btn alt" data-s="matt">Matte Seite</button><button type="button" class="btn alt" data-s="glanz">Glänzende Seite</button></div>
    <svg viewBox="0 0 340 180" role="img" aria-label="Querschnitt durch Messer, Folie und Schneidematte">${grid(340, 180)}
      <g class="l1"><rect x="20" width="200" height="14"/><rect class="cut" x="118" width="4" height="14" fill="var(--bg)"/><text x="230" class="lblb"></text></g>
      <g class="l2"><rect x="20" width="200" height="14"/><text x="230" class="lblb"></text></g>
      <rect x="20" y="138" width="200" height="14" fill="var(--line)"/><text x="230" y="150" class="lbl">Schneidematte</text>
      <g class="knife"><path d="M110 12 H130 V52 L120 76 L110 52 Z" class="metal"/><text x="140" y="34" class="lbl">Messer</text></g></svg>${msg}`, lab => {
    const ok = side !== "matt";
    [[".l1", 110, ok], [".l2", 124, !ok]].forEach(([s, y, foil]) => {
      const g = $(s, lab), r = $("rect", g), t = $("text", g);
      g.style.opacity = side ? 1 : .25; $$("rect", g).forEach(q => q.setAttribute("y", y)); r.setAttribute("class", foil ? "solid" : "carrier");
      t.setAttribute("y", y + 11); t.textContent = side ? (foil ? "Flexfolie" : "Träger") : "?";
    });
    $(".cut", lab).style.display = side ? "" : "none"; $(".knife", lab).style.transform = side ? "translateY(48px)" : "";
    $$("[data-s]", lab).forEach(b => press(b, b.dataset.s === side));
    const m = $(".msg", lab);
    !side ? say(m, "Entscheide dich, dann schneidet das Messer.")
      : ok ? say(m, "Richtig! Das Messer schneidet nur die farbige Folie. Der Träger bleibt ganz und hält alles zusammen.", "good")
      : say(m, `Schade: Das Messer zerschneidet den Träger, ${dasKlein} fällt auseinander. Versuche die andere Seite.`, "bad");
  });
  $$("[data-s]", lay).forEach(b => b.onclick = () => { side = b.dataset.s; labs.lay.draw(); });

  /* Entgittern: Restfolie und Innenteile werden aus dem gezeichneten Motiv berechnet */
  const W = 680, H = WORT ? 280 : 400;
  let map = null, parts = [], gone = new Set(), peel = 0, weedKey = "", run = 0;
  const weed = addLab("weed", `<canvas width="${W}" height="${H}" role="img" aria-label="Geschnittene Folie auf dem Träger"></canvas>
    <div class="row"><button type="button" class="btn pull">Nächstes Teil wegziehen</button><button type="button" class="btn alt again">Nochmals</button></div>${msg}`, () => {
    const key = [WORT ? word() + state.font : state.grafik, state.forgot].join("|");
    if (key !== weedKey) { weedKey = key; cutFoil(); }
    paint(); weedInfo();
  }, true);
  const cv = $("canvas", weed), cx = cv.getContext("2d");
  function cutFoil() {
    run++; gone = new Set(); peel = 0; parts = []; map = new Int16Array(W * H);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true }), w = fitWidth(560, WORT ? 170 : 330);
    x.translate(W / 2, H / 2); if (!state.forgot) x.scale(-1, 1);
    if (WORT) { const f = FONTS[state.font], s = w / ratio(); x.font = `${f.w} ${s}px ${f.css}`; x.textAlign = "center"; x.fillText(word(), 0, s * .35); }
    else { x.scale(w / 100, w / 100); x.fill(new Path2D(MOTIVE[state.grafik].d), "evenodd"); }
    const a = x.getImageData(0, 0, W, H).data;
    for (let i = 0; i < map.length; i++) map[i] = a[i * 4 + 3] > 120 ? 0 : -1; // 0 = Motiv
    let id = 0;
    for (let i = 0; i < map.length; i++) {
      if (map[i] !== -1) continue;
      id++; const stack = [i]; let n = 0; map[i] = id;
      while (stack.length) {
        const p = stack.pop(), col = p % W; n++;
        for (const q of [col ? p - 1 : -1, col < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < map.length && map[q] === -1) { map[q] = id; stack.push(q); }
      }
      if (id > 1) n < 12 ? gone.add(id) : parts.push(id); // 1 = Restfolie rundherum, winzige Punkte ignorieren
    }
  }
  function paint() {
    if (!map) return;
    const img = cx.createImageData(W, H), d = img.data, rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
    const foil = rgb(state.foil), carrier = [207, 224, 234], line = lum(state.foil) > .3 ? [70, 74, 66] : [245, 245, 240];
    for (let i = 0; i < map.length; i++) {
      const k = map[i], col = i % W, row = i / W | 0, off = k === 1 ? (col + row) / (W + H) < peel : gone.has(k);
      const edge = (col < W - 1 && map[i + 1] !== k) || (row < H - 1 && map[i + W] !== k) || (col && map[i - 1] !== k) || (row && map[i - W] !== k);
      const c = off ? carrier : edge ? line : foil;
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
  }
  const left = () => parts.filter(p => !gone.has(p)).length;
  function weedInfo() {
    const m = $(".msg", weed), n = left(), done = peel >= 1 && !n;
    $(".pull", weed).disabled = done;
    if (done) {
      if (symm()) say(m, "Sauber entgittert! Nur noch das Motiv liegt auf dem Träger.", "good");
      else if (state.forgot) say(m, `Sauber entgittert. Aber Moment: ${das} müsste hier gespiegelt sein! Geh zurück zu Schritt ${AT.mirror}.`, "bad");
      else say(m, `Sauber entgittert! ${das} ist noch ${WORT ? "spiegelverkehrt" : "gespiegelt"}. Das ist richtig so.`, "good");
    } else if (!peel) say(m, "Tippe auf die Restfolie rund um das Motiv, um sie abzuziehen.");
    else if (peel < 1) say(m, "Langsam und flach abziehen …");
    else say(m, n === 1 ? "Noch 1 Innenteil: Tippe es an, um es mit dem Entgitterhaken herauszuheben." : `Noch ${n} Innenteile: Tippe sie an, um sie mit dem Entgitterhaken herauszuheben.`);
  }
  function pullRest() {
    if (peel) return;
    if (calm) { peel = 1; paint(); weedInfo(); return; }
    const t0 = performance.now(), mine = run; peel = .001; weedInfo();
    const pulling = setInterval(() => {
      if (mine !== run) return clearInterval(pulling);
      peel = Math.min(1, Math.max(.001, (performance.now() - t0) / 900)); paint();
      if (peel >= 1) { clearInterval(pulling); weedInfo(); }
    }, 25);
  }
  cv.onclick = e => {
    const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H);
    const at = (a, b) => a >= 0 && b >= 0 && a < W && b < H ? map[b * W + a] : 0;
    if (at(x, y) === 1 && !peel) return pullRest();
    let hit = 0, best = 400; // kleine Innenteile dürfen auch knapp verfehlt werden
    for (let j = -19; j <= 19; j++) for (let i = -19; i <= 19; i++) {
      const k = at(x + i, y + j), dist = i * i + j * j;
      if (k > 1 && !gone.has(k) && dist < best) { best = dist; hit = k; }
    }
    if (hit) { gone.add(hit); paint(); weedInfo(); }
    else if (at(x, y) === 0) say($(".msg", weed), "Halt, das gehört zum Motiv. Es bleibt auf dem Träger.", "bad");
  };
  $(".pull", weed).onclick = () => { if (!peel) return pullRest(); const p = parts.find(k => !gone.has(k)); if (p) { gone.add(p); paint(); weedInfo(); } };
  $(".again", weed).onclick = () => { cutFoil(); paint(); weedInfo(); };

  /* Position */
  let help = false;
  const placeBox = () => {
    const p = pos(), d = DRAW[view()]; if (p.box) return p.box;
    if (p.frei || p.top !== undefined || p.mitte || d.w < 200) return d.h > 300 && d.w < 200 && !p.frei ? [0, Math.min(d.h - 170, Math.max(0, p.y - 85)), d.w, 170] : [0, 0, d.w, d.h];
    const w = d.w * .56, h = w * .8; return [Math.max(0, Math.min(d.w - w, p.x - w / 2)), Math.max(0, Math.min(d.h - h, p.y - h / 2)), w, h];
  };
  const begin = () => { const t = target(), u = unit(); return pos().frei ? t : { x: t.x - 4 * u, y: t.y + (pos().id === "unten" ? -5 : 5) * u }; };
  const spot = () => state.placed ? { x: state.px, y: state.py } : begin();
  const offset = at => { const t = target(), u = unit(); return [Math.round((at.x - t.x) / u), Math.round((at.y - t.y) / u)]; };
  function outside(at) { // liegt eine Ecke des Motivs neben dem Stoff?
    const v = view(), w = cmNow() * unit(), h = highOf(w), a = turn() * Math.PI / 180, big = v !== "kapuze" && v !== "shirtV";
    const path = v === "kapuze" ? $$("#k-kapuze .stoff")[1] : $(`#k-${v} .stoff`);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([i, j]) => {
      const x = i * w * .45, y = j * h * .45, p = new DOMPoint(at.x + x * Math.cos(a) - y * Math.sin(a), at.y + x * Math.sin(a) + y * Math.cos(a));
      return !path.isPointInFill(big ? new DOMPoint(p.x * 4, p.y * 4) : p);
    });
  }
  const place = addLab("place", `<div class="row sides"></div><svg class="live" role="img"></svg>
    <div class="row"><button type="button" class="btn alt small aim">Zielfeld zeigen</button><button type="button" class="btn alt small rot">Drehen</button><button type="button" class="link other">Anderes Kleidungsstück oder andere Position</button></div>${msg}`, lab => {
    const p = pos(), svg = $("svg", lab), at = spot(), box = placeBox(), d = DRAW[view()];
    if (scene(svg, at, state.forgot, box)) {
      const g = $(".at", svg); g.classList.add("drag"); g.setAttribute("tabindex", "0"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Motiv, mit Pfeiltasten verschiebbar"); g.prepend(document.createElementNS(NS, "rect"));
    }
    svg.setAttribute("aria-label", `${kleid().name} mit verschiebbarem Motiv`);
    const w = cmNow() * unit(), h = highOf(w), r = $(".at rect", svg), W2 = Math.max(w, 8 * unit()), H2 = Math.max(h, 8 * unit());
    for (const [k, v] of Object.entries({ x: -W2 / 2, y: -H2 / 2, width: W2, height: H2, fill: "transparent" })) r.setAttribute(k, v);
    const t = target();
    $(".under", svg).innerHTML = (p.mitte ? `<path d="M${p.x} ${box[1]}V${d.h - 14}" stroke="#666b5c" stroke-width="1" stroke-dasharray="4 4"/>` : "") +
      (help && !p.frei ? `<rect x="${-w / 2 - 4}" y="${-h / 2 - 4}" width="${w + 8}" height="${h + 8}" rx="2" transform="translate(${t.x},${t.y}) rotate(${turn()})" fill="#2c8657" fill-opacity=".15" stroke="#2c8657" stroke-width="1.4" stroke-dasharray="4 3"/>` : "");
    const s = $(".sides", lab); s.innerHTML = sideButtons(p); s.style.display = s.innerHTML ? "" : "none";
    $(".aim", lab).hidden = !!p.frei; $(".rot", lab).hidden = !p.frei; $(".aim", lab).textContent = help ? "Zielfeld ausblenden" : "Zielfeld zeigen";
    const m = $(".msg", lab);
    if (p.frei) return outside(at) ? say(m, "Ein Teil liegt neben dem Stoff.", "bad") : say(m, "Zieh das Motiv an deine Wunschstelle. Achte darauf, dass es nicht über Nähte oder Taschen geht.");
    const [dx, dy] = offset(at), hint = [];
    if (dx) hint.push(`${Math.abs(dx)} cm zu weit ${dx > 0 ? "rechts" : "links"}`); if (Math.abs(dy) > 1) hint.push(`${Math.abs(dy)} cm zu weit ${dy > 0 ? "unten" : "oben"}`);
    hint.length ? say(m, `${p.info}. Das Motiv liegt noch ${hint.join(" und ")}.`) : say(m, `Genau richtig! ${p.info}.`, "good");
  }, true);
  $(".sides", place).onclick = e => { const b = e.target.closest("button"); if (b) { state.seite = +b.dataset.seite; state.placed = false; update(); } };
  $(".aim", place).onclick = () => { help = !help; labs.place.draw(); };
  $(".rot", place).onclick = () => { state.rot = (state.rot + 45) % 360; update(); };
  $(".other", place).onclick = () => go(0);
  const psvg = $("svg", place);
  const move = (x, y) => { const b = placeBox(); state.px = Math.min(b[0] + b[2] - 8, Math.max(b[0] + 8, x)); state.py = Math.min(b[1] + b[3] - 8, Math.max(b[1] + 8, y)); state.placed = true; labs.place.draw(); drawFinish(); save(); };
  let grab = null;
  const point = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(psvg.getScreenCTM().inverse());
  psvg.onpointerdown = e => { if (!e.target.closest(".drag")) return; const p = point(e), s = spot(); grab = { x: p.x - s.x, y: p.y - s.y }; try { psvg.setPointerCapture(e.pointerId); } catch {} };
  psvg.onpointermove = e => { if (grab) { const p = point(e); move(p.x - grab.x, p.y - grab.y); } };
  psvg.onpointerup = psvg.onpointercancel = () => { grab = null; };
  psvg.onkeydown = e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); const s = spot(), u = unit(); move(s.x + d[0] * u, s.y + d[1] * u); }
  };

  /* Timer */
  const MODES = [["Presse", 15], ["Bügeleisen", 20], ["Nachpressen", 5]];
  let mode = 0, secs = 15, end = 0, tick = 0, audio = null, finished = false;
  const timer = addLab("press", `<div class="row" role="group" aria-label="Timer">${MODES.map(([n], i) => `<button type="button" class="btn alt" data-m="${i}">${n}</button>`).join("")}</div>
    <svg viewBox="0 0 340 150" role="img" aria-label="Bügeleisen oder Presse drückt auf Backpapier, Träger, Folie und Stoff">${grid(340, 150)}
      <g class="iron"><path class="h" d="M70 26 Q72 14 92 14 H170 Q190 14 190 26" fill="none" stroke="var(--fg)" stroke-width="6" stroke-linecap="round"/><path class="p" d="" fill="var(--metal)"/></g>
      <rect x="30" y="92" width="210" height="5" fill="var(--paper)"/><rect class="carrier tr" x="70" y="97" width="140" height="4"/><rect x="80" y="101" width="120" height="4" class="solid"/>
      <rect x="30" y="105" width="210" height="9" class="fab" stroke="var(--line)" stroke-width=".5"/><rect x="20" y="114" width="230" height="12" fill="var(--line)"/>
      <g class="lbl"><text x="252" y="84">Backpapier</text><text class="tr" x="252" y="98">Träger</text><text x="252" y="112">Flexfolie</text><text x="252" y="126">Stoff</text></g></svg>
    <div class="row"><button type="button" class="btn alt less" aria-label="1 Sekunde weniger">−</button><span class="time" role="timer"></span><button type="button" class="btn alt more" aria-label="1 Sekunde mehr">+</button>
      <button type="button" class="btn go"></button><label class="row"><input type="checkbox" checked> Ton am Schluss</label></div>${msg}`, lab => {
    const rest = end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : secs;
    $(".time", lab).textContent = rest + " s"; $(".go", lab).textContent = end ? "Stopp" : "Start";
    $$(".less,.more", lab).forEach(b => b.disabled = !!end);
    $$("[data-m]", lab).forEach(b => { press(b, +b.dataset.m === mode); b.disabled = !!end; });
    $(".h", lab).style.display = mode === 1 ? "" : "none";
    $(".p", lab).setAttribute("d", mode === 1 ? "M40 70 Q48 38 90 38 H220 Q228 38 228 50 V70 Z" : "M26 48 H244 V70 H26 Z M120 6 H150 V48 H120 Z");
    $$(".tr", lab).forEach(t => t.style.display = mode === 2 ? "none" : ""); $(".iron", lab).style.transform = end ? "translateY(22px)" : "";
    const m = $(".msg", lab), idle = ["Presse schliessen und Timer starten. Die Zeit auf der Folienpackung geht vor.", "Kräftig drücken, nicht schieben. Den Timer für jede Stelle neu starten.", "Der Träger ist weg. Backpapier auflegen und kurz nachpressen."][mode];
    end ? say(m, mode === 1 ? "Fest drücken, nicht schieben …" : "Pressen …")
      : finished ? say(m, mode === 2 ? "Fertig! Jetzt abkühlen lassen." : "Zeit um! Träger warm oder kalt abziehen, so wie es auf der Folie steht.", "good") : say(m, idle);
  });
  function beep() {
    if (!audio) return;
    [0, .3, .6].forEach(t => {
      const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t;
      o.frequency.value = 880; g.gain.setValueAtTime(.2, at); g.gain.exponentialRampToValueAtTime(.001, at + .22); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .24);
    });
  }
  function stopTimer(ok) { clearInterval(tick); end = 0; finished = !!ok; if (ok) beep(); labs.press.draw(); }
  const setSecs = s => { secs = s; finished = false; labs.press.draw(); };
  $$("[data-m]", timer).forEach(b => b.onclick = () => { mode = +b.dataset.m; setSecs(MODES[mode][1]); });
  $(".less", timer).onclick = () => setSecs(Math.max(1, secs - 1));
  $(".more", timer).onclick = () => setSecs(Math.min(60, secs + 1));
  $(".go", timer).onclick = () => {
    if (end) return stopTimer(false);
    try { audio = $("input", timer).checked ? audio || new AudioContext() : null; audio?.resume(); } catch { audio = null; }
    finished = false; end = Date.now() + secs * 1000; labs.press.draw();
    tick = setInterval(() => {
      if (Date.now() >= end) return stopTimer(true);
      const s = Math.ceil((end - Date.now()) / 1000) + " s"; if ($(".time", timer).textContent !== s) $(".time", timer).textContent = s;
    }, 100);
  };

  /* ---------- Texte der Anleitung an Kleidungsstück und Position anpassen (nur am Bildschirm in der Schritt-Ansicht) ---------- */
  const li = (key, n) => $$("ol.do li", steps[AT[key]])[n];
  const sizeB = $$("b", li("size", WORT ? 2 : 1)).find(b => /cm/.test(b.textContent)), sizeChip = $$(".chip", hero)[1], foldLi = li("place", 1), distLi = li("place", 3);
  const original = [sizeB, sizeChip, foldLi, distLi].map(n => [n, n.innerHTML]);
  function applyTexts() {
    original.forEach(([n, h]) => { n.innerHTML = h; });
    if (state.all) return;
    const p = pos(), [lo, hi] = range();
    sizeB.textContent = `${lo}–${hi} cm ${along() ? "lang" : "breit"}`;
    sizeChip.textContent = `ca. ${lo}–${hi} cm ${along() ? "lang" : "breit"}`;
    if (p.falten) foldLi.innerHTML = p.falten; if (p.abstand) distLi.innerHTML = p.abstand;
  }
  addEventListener("beforeprint", () => original.forEach(([n, h]) => { n.innerHTML = h; }));
  addEventListener("afterprint", applyTexts);

  /* ---------- Abschluss ---------- */
  const finish = el(`<section class="page finish"><div class="step top"><div><h2></h2><p class="note"></p>
      <button type="button" class="btn fix" style="margin-top:12px"></button>
      <div class="ready"><p style="margin-top:14px"><b>Bereit für die echte Arbeit?</b></p>
      <ul class="checks">${["", "Alle Teile sind mindestens 2 mm breit.", `${das} ist am Bildschirm gespiegelt.`, "Die glänzende Seite liegt unten.", "Der Testschnitt ist gemacht.", "Das Backpapier liegt bereit."].map(c => `<li><label><input type="checkbox"><span>${c}</span></label></li>`).join("")}</ul></div></div>
    <figure><svg class="live" role="img"></svg><figcaption class="where"></figcaption></figure></div></section>`);
  const errors = $(".errors").closest("section"); errors.before(finish);
  function drawFinish() {
    const at = placedAt(), wrong = state.forgot && !symm(), p = pos(), [lo, hi] = range(), cm = cmNow(), [dx, dy] = p.frei ? [0, 0] : offset(at);
    scene($(".live", finish), at, state.forgot);
    $(".live", finish).setAttribute("aria-label", `${kleid().name} mit ${motifName()}` + (wrong ? ", spiegelverkehrt" : ""));
    $(".where", finish).textContent = `${p.name}, ca. ${cm} cm ${along() ? "lang" : "breit"}`;
    const off = dx || Math.abs(dy) > 1, small = cm < lo || cm > hi, b = $(".fix", finish);
    $("h2", finish).textContent = wrong ? "Hoppla, verkehrt herum!" : off || small ? "Fast geschafft!" : kleid().fertig;
    $(".note", finish).textContent = wrong ? `Du hast in Schritt ${AT.mirror} nicht gespiegelt. Am Bildschirm lässt sich das noch ändern, auf dem Stoff nicht mehr.`
      : small ? `Die Grösse stimmt noch nicht: Für «${p.name}» passen ${lo}–${hi} cm.` : off ? "Das Motiv sitzt noch nicht an der richtigen Stelle." : "So könnte es aussehen. Jetzt machst du es in echt.";
    const to = wrong ? AT.mirror : small ? AT.size : AT.place;
    b.hidden = !(wrong || off || small); b.textContent = "Zurück zu Schritt " + to; b.onclick = () => go(to + 1);
    $(".ready", finish).style.display = b.hidden ? "" : "none";
    $(".checks span", finish).textContent = `${das} ist ${lo}–${hi} cm ${along() ? "lang" : "breit"}.`;
  }

  /* ---------- Blättern ---------- */
  const pages = [hero, ...steps, finish], last = pages.length - 1;
  const names = ["Start", "Material", ...Array.from({ length: steps.length - 1 }, (_, i) => String(i + 1)), "Fertig"];
  hero.classList.add("page"); steps.forEach(s => s.classList.add("page")); errors.classList.add("page");
  const nav = el(`<nav class="guide-nav" aria-label="Schritte"><div class="dots">${names.map((n, i) => `<button type="button" class="dot" aria-label="${i > 1 && i < last ? `Schritt ${n}: ${$("h2", pages[i]).textContent}` : n}">${n}</button>`).join("")}</div><button type="button" class="link view"></button></nav>`);
  const foot = el(`<div class="guide-foot"><button type="button" class="btn alt back">Zurück</button><button type="button" class="btn next"></button></div>`);
  wrap.prepend(nav); wrap.append(foot);
  const dots = $$(".dot", nav);
  dots.forEach((d, i) => d.onclick = () => go(i));
  $(".back", foot).onclick = () => go(state.page - 1);
  $(".next", foot).onclick = () => state.page === last ? restart() : go(state.page + 1);
  $(".view", nav).onclick = () => { state.all = !state.all; update(); };

  function go(n) {
    if (end) stopTimer(false);
    // «Spiegeln» verlassen, ohne zu spiegeln: Der Fehler begleitet das Motiv bis zum Schluss
    if (state.page === AT.mirror + 1 && n > state.page) state.forgot = !mirrored;
    state.page = Math.min(last, Math.max(0, n)); update();
    nav.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }
  function restart() {
    Object.assign(state, start); if (input) input.value = "";
    tryFont = "breit"; mirrored = ironed = help = false; side = ""; mode = 0; secs = 15; finished = false; weedKey = "";
    $$(".checks input", finish).forEach(c => c.checked = false); go(0);
  }
  function update() {
    if (!Number.isInteger(state.page) || state.page < 0 || state.page > last) state.page = 0;
    state.pos = pos().id;
    root.classList.toggle("play", !state.all);
    pages.forEach((p, i) => p.classList.toggle("on", i === state.page)); errors.classList.toggle("on", state.page === last);
    dots.forEach((d, i) => { d.classList.toggle("done", i < state.page); i === state.page ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current"); });
    $(".dots", nav).hidden = state.all;
    $(".view", nav).textContent = state.all ? "Schritt für Schritt anzeigen" : "Alle Schritte anzeigen";
    $(".back", foot).style.visibility = state.page ? "" : "hidden";
    $(".next", foot).textContent = state.page === 0 ? "Los gehts" : state.page === last ? "Neu beginnen" : "Weiter";
    applyStatics(); applyTexts(); drawDesigner(); drawFinish();
    for (const n in labs) labs[n].draw();
    save();
  }
  // Beim Wiederkommen mitten in der Anleitung gilt das Spiegeln als erledigt, ausser es wurde vergessen
  mirrored = state.page > AT.mirror + 1 && !state.forgot;
  root.classList.add("js"); update();
  Promise.all(Object.values(FONTS).map(f => document.fonts.load(`${f.w} 40px ${f.css.split(",")[0]}`))).then(() => { weedKey = ""; update(); }, () => {});
})();
