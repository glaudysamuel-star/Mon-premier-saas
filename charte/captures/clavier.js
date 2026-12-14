// Utilisé par la vidéo « dictée vocale » : injecté dans la page pendant l’enregistrement (rien ne change dans l’application).
// Clavier de téléphone générique (sans marque) dessiné par-dessus l'application, pour la démo de dictée vocale.
window.__kb = (() => {
  const css = `
  #kb{position:fixed;left:0;right:0;bottom:0;height:262px;background:#E6E8EE;z-index:99990;transform:translateY(100%);transition:transform .28s ease-out;font-family:system-ui,Roboto,sans-serif;box-shadow:0 -1px 0 #cfd3dc}
  #kb.on{transform:none}
  #kb .barre{height:40px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;color:#5b6170}
  #kb .barre .g{display:flex;gap:22px;align-items:center}
  #kb .barre i{width:18px;height:18px;border:2px solid #8a90a0;border-radius:4px;display:block}
  #kb .mic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:transparent;transition:background .2s}
  #kb .mic.actif{background:#cfd6ea}
  #kb .rangs{padding:2px 3px}
  #kb .r{display:flex;justify-content:center;gap:5px;margin:7px 0}
  #kb .t{height:40px;flex:0 0 30px;background:#fff;border-radius:6px;box-shadow:0 1px 0 #b9bdc7;display:grid;place-items:center;font-size:19px;color:#1b1f2a}
  #kb .t.s{background:#d3d7e0;flex-basis:44px;font-size:14px}
  #kb .t.esp{flex-basis:170px}
  #kb .t.ok{background:#3c4a73;color:#fff;flex-basis:44px}
  #kb .ecoute{position:absolute;inset:40px 0 0 0;background:#E6E8EE;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px}
  #kb.ecoute .ecoute{display:flex}
  #kb .ecoute p{font-size:17px;color:#3b4150;margin:0}
  #kb .rond{width:78px;height:78px;border-radius:50%;background:#3c4a73;display:grid;place-items:center;position:relative}
  #kb .rond::before{content:"";position:absolute;inset:-12px;border-radius:50%;background:rgba(60,74,115,.18);animation:kbp 1.1s ease-in-out infinite}
  @keyframes kbp{0%,100%{transform:scale(.85)}50%{transform:scale(1.12)}}
  #kb .ondes{display:flex;gap:4px;align-items:center;height:26px}
  #kb .ondes b{width:4px;border-radius:2px;background:#3c4a73;height:6px;transition:height .12s}
  body.kbouvert .pass-nav{visibility:hidden}
  body.kbouvert{padding-bottom:262px}
  body.kbouvert .sheet-bg{padding-bottom:262px;transition:padding .28s ease-out}`;
  const micSvg = (c, t) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="${c}"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const kb = document.createElement("div"); kb.id = "kb";
  const rang = (l) => `<div class="r">${l.map((x) => `<span class="t ${x.c || ""}">${typeof x === "string" ? x : x.k}</span>`).join("")}</div>`;
  kb.innerHTML = `<div class="barre"><div class="g"><i></i><i style="border-radius:50%"></i><i></i></div><div class="mic" id="kbmic">${micSvg("#3c4a73", 22)}</div></div>
    <div class="rangs">${rang("AZERTYUIOP".split(""))}${rang("QSDFGHJKLM".split(""))}${rang([{ k: "⇧", c: "s" }, ..."WXCVBN".split(""), { k: "’", c: "" }, { k: "⌫", c: "s" }])}${rang([{ k: "?123", c: "s" }, { k: ",", c: "" }, { k: "", c: "esp" }, { k: ".", c: "" }, { k: "↵", c: "ok" }])}</div>
    <div class="ecoute"><div class="rond">${micSvg("#fff", 34)}</div><div class="ondes">${"<b></b>".repeat(14)}</div><p id="kbmsg">Parlez maintenant…</p></div>`;
  document.body.appendChild(kb);
  kb.addEventListener("mousedown", (e) => e.preventDefault());  // le champ garde le curseur
  let anim = null;
  const ondes = () => { kb.querySelectorAll(".ondes b").forEach((b) => b.style.height = (6 + Math.random() * 20) + "px"); };
  return {
    show() { document.body.classList.add("kbouvert"); kb.classList.add("on"); },
    hide() { this.stop(); kb.classList.remove("on"); document.body.classList.remove("kbouvert"); },
    listen() { kb.classList.add("ecoute"); kb.querySelector("#kbmic").classList.add("actif"); document.getElementById("kbmsg").textContent = "Parlez maintenant…"; clearInterval(anim); anim = setInterval(ondes, 120); },
    stop() { kb.classList.remove("ecoute"); kb.querySelector("#kbmic").classList.remove("actif"); clearInterval(anim); kb.querySelectorAll(".ondes b").forEach((b) => b.style.height = "6px"); },
    calme() { clearInterval(anim); kb.querySelectorAll(".ondes b").forEach((b) => b.style.height = "6px"); },
  };
})();
