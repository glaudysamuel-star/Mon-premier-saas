// Utilisé par les vidéos « installer Fichéo » (Android et iPhone) : injecté dans la page pendant l’enregistrement (rien ne change dans l’application).
// Décor de téléphone Android générique (sans marque) dessiné par-dessus l'application, pour la vidéo « installer Fichéo » :
// barre d'état, barre d'adresse du navigateur, fenêtre d'installation, écran d'accueil, écran de lancement.
window.__tel = (() => {
  const css = `
  #telEtat{position:fixed;left:0;right:0;top:0;height:24px;z-index:99980;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font:600 12px system-ui,Roboto,sans-serif;color:#161B33;background:#fff}
  #telEtat .d{display:flex;gap:5px;align-items:center}#telEtat svg{width:13px;height:13px}
  #telEtat.app{background:#243B7A;color:#fff}
  #telAdr{position:fixed;left:0;right:0;top:24px;height:52px;z-index:99980;background:#fff;display:flex;align-items:center;gap:8px;padding:0 8px 0 12px;border-bottom:1px solid #E3E6EF;font-family:system-ui,Roboto,sans-serif}
  #telAdr .u{flex:1;display:flex;align-items:center;gap:8px;background:#EEF0F6;border-radius:999px;height:36px;padding:0 12px;font-size:14px;color:#545B75}
  #telAdr .u img{width:18px;height:18px}#telAdr .o{width:36px;height:36px;display:grid;place-items:center;color:#161B33}#telAdr .o svg{width:20px;height:20px}
  body.telnav{padding-top:76px}body.telnav .topbar{top:76px}
  body.telapp{padding-top:24px}body.telapp .topbar{top:24px}
  #telDlg{position:fixed;inset:0;z-index:99985;background:rgba(22,27,51,.45);display:flex;align-items:flex-end;opacity:0;transition:opacity .25s}
  #telDlg.on{opacity:1}
  #telDlg .b{width:100%;background:#fff;border-radius:22px 22px 0 0;padding:22px 20px 26px;transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.8,.2,1);font-family:system-ui,Roboto,sans-serif}
  #telDlg.on .b{transform:none}
  #telDlg h3{margin:0 0 16px;font:600 19px system-ui,Roboto,sans-serif;color:#161B33}
  #telDlg .a{display:flex;align-items:center;gap:14px;margin-bottom:22px}#telDlg .a img{width:48px;height:48px;border-radius:12px}
  #telDlg .a b{display:block;font-size:17px;color:#161B33}#telDlg .a span{font-size:13px;color:#545B75}
  #telDlg .k{display:flex;justify-content:flex-end;gap:10px}
  #telDlg .k button{border:0;border-radius:999px;padding:11px 20px;font:600 15px system-ui,Roboto,sans-serif;background:none;color:#2557C7;cursor:pointer}
  #telDlg .k button.p{background:#2557C7;color:#fff}
  #telAcc{position:fixed;inset:0;z-index:99990;background:linear-gradient(160deg,#8FA8F0 0%,#4B66B5 45%,#243B7A 100%);font-family:system-ui,Roboto,sans-serif;color:#fff;opacity:0;transform:scale(1.06);transition:opacity .45s,transform .45s cubic-bezier(.2,.8,.2,1)}
  #telAcc.on{opacity:1;transform:none}
  #telAcc .e{height:24px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font:600 12px system-ui}
  #telAcc .h{text-align:center;margin-top:44px}#telAcc .h b{display:block;font:300 58px system-ui;letter-spacing:1px}#telAcc .h span{font-size:15px;opacity:.9}
  #telAcc .g{position:absolute;left:18px;right:18px;top:236px;display:grid;grid-template-columns:repeat(4,1fr);row-gap:26px}
  #telAcc .i{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;text-shadow:0 1px 2px rgba(0,0,0,.35)}
  #telAcc .i i{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;box-shadow:0 3px 8px rgba(0,0,0,.18)}
  #telAcc .i i svg{width:28px;height:28px;fill:#fff}
  #telAcc .i img{width:54px;height:54px;border-radius:16px;box-shadow:0 3px 8px rgba(0,0,0,.25)}
  #telFicheo{transform:scale(0);opacity:0}
  #telFicheo.pop{animation:telpop .6s cubic-bezier(.2,1.4,.4,1) forwards}
  @keyframes telpop{0%{transform:scale(0);opacity:0}100%{transform:scale(1);opacity:1}}
  #telFicheo .halo{position:absolute;width:74px;height:74px;border-radius:22px;border:3px solid #F4A621;margin-top:-10px;animation:telhalo 1.6s ease-out .5s 2;opacity:0}
  @keyframes telhalo{0%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(1.35)}}
  #telAcc .dock{position:absolute;left:18px;right:18px;bottom:34px;display:grid;grid-template-columns:repeat(4,1fr);background:rgba(255,255,255,.16);border-radius:26px;padding:12px 0}
  #telLance{position:fixed;inset:0;z-index:99995;background:#243B7A;display:grid;place-items:center;opacity:0;transition:opacity .3s}
  #telLance.on{opacity:1}#telLance div{text-align:center;color:#fff;font:700 22px 'Plus Jakarta Sans',system-ui}
  #telLance img{width:104px;height:104px;display:block;margin:0 auto 14px;transform:scale(.6);transition:transform .5s cubic-bezier(.2,1.3,.4,1)}#telLance.on img{transform:none}

  body.telsafari{padding-top:24px}body.telsafari .topbar{top:24px}body.telsafari .sheet-bg{bottom:92px}body.telsafari .toast{bottom:110px}
  #telSaf{position:fixed;left:0;right:0;bottom:0;height:92px;z-index:99980;background:rgba(248,248,250,.97);border-top:1px solid #E3E6EF;font-family:system-ui,-apple-system,sans-serif}
  #telSaf .u{margin:8px 12px 0;height:40px;border-radius:12px;background:#E9EAEE;display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;color:#161B33}#telSaf .u img{width:18px;height:18px}
  #telSaf .o{display:flex;justify-content:space-around;align-items:center;height:42px;color:#2557C7}#telSaf .o span{width:40px;height:36px;display:grid;place-items:center}#telSaf .o svg{width:22px;height:22px}
  #telSaf .o .gris{color:#B6BCCB}
  #telPart{position:fixed;inset:0;z-index:99985;background:rgba(22,27,51,.35);opacity:0;transition:opacity .25s;display:flex;align-items:flex-end;font-family:system-ui,-apple-system,sans-serif}
  #telPart.on{opacity:1}
  #telPart .b{width:100%;background:#F2F2F7;border-radius:14px 14px 0 0;padding:14px 12px 26px;transform:translateY(100%);transition:transform .35s cubic-bezier(.2,.8,.2,1)}#telPart.on .b{transform:none}
  #telPart .t{display:flex;align-items:center;gap:10px;background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:12px}#telPart .t img{width:40px;height:40px;border-radius:9px}#telPart .t b{font-size:15px;color:#161B33}
  #telPart .l{background:#fff;border-radius:12px;overflow:hidden}
  #telPart .l div{display:flex;justify-content:space-between;align-items:center;padding:13px 14px;font-size:16px;color:#161B33;border-bottom:1px solid #E5E5EA}#telPart .l div:last-child{border-bottom:0}
  #telPart .l svg{width:22px;height:22px;fill:#161B33}
  #telPart .l div.v{background:#FFF4DF;box-shadow:inset 0 0 0 3px #F4A621}
  #telAjout{position:fixed;inset:0;z-index:99986;background:#F2F2F7;font-family:system-ui,-apple-system,sans-serif;transform:translateY(100%);transition:transform .35s cubic-bezier(.2,.8,.2,1)}#telAjout.on{transform:none}
  #telAjout .h{display:flex;justify-content:space-between;align-items:center;padding:34px 14px 12px;font-size:16px}#telAjout .h span{color:#2557C7}#telAjout .h b{font-size:15px;color:#161B33;white-space:nowrap}#telAjout .h span{font-size:15px}#telAjout .h .a{font-weight:700;padding:4px 10px;border-radius:999px}
  #telAjout .c{margin:16px;background:#fff;border-radius:12px;padding:14px;display:flex;gap:14px;align-items:center}#telAjout .c img{width:60px;height:60px;border-radius:14px}
  #telAjout .c .n{flex:1;border-bottom:1px solid #E5E5EA;padding:6px 0;font-size:17px;color:#161B33}
  #telAjout p{margin:0 22px;font-size:13px;color:#6B7280}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const P = {
    sig: '<path d="M2 20h3v-4H2v4Zm5 0h3v-8H7v8Zm5 0h3V8h-3v12Zm5 0h3V4h-3v16Z"/>',
    bat: '<path d="M7 4h2V2h6v2h2a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"/>',
    dots: '<path d="M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm0 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm0 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/>',
    tel: '<path d="M6.6 2.5 9 2l2 5-2.3 1.5a11 11 0 0 0 6.8 6.8L17 13l5 2-.5 2.4A3 3 0 0 1 18.6 20C10 20 4 14 4 5.4a3 3 0 0 1 2.6-2.9Z"/>',
    msg: '<path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2Z"/>',
    cam: '<path d="M9 3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3l2-3Zm3 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z"/>',
    gal: '<path d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm1 15h14l-4.5-6-3.5 4.5-2.5-3L5 18ZM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/>',
    hor: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1 5v6l5 3 1-1.7-4-2.4V7h-2Z"/>',
    calc: '<path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm1 3v4h10V5H7Zm0 7v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v6h2v-6h-2Zm-8 4v2h2v-2H7Zm4 0v2h2v-2h-2Z"/>',
    agenda: '<path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V2Zm-2 8v10h14V10H5Z"/>',
    reg: '<path d="m13.7 2 .5 2.6 1.6.9 2.5-.9 1.7 3-2 1.7v1.8l2 1.7-1.7 3-2.5-.9-1.6.9-.5 2.6h-3.4l-.5-2.6-1.6-.9-2.5.9-1.7-3 2-1.7V9.3l-2-1.7 1.7-3 2.5.9 1.6-.9.5-2.6h3.4ZM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/>',
    web: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1.6 2.2A8 8 0 0 0 4.1 11h3.5c.2-2.5.9-4.8 2.8-6.8ZM13.6 4.2c1.9 2 2.6 4.3 2.8 6.8h3.5a8 8 0 0 0-6.3-6.8ZM12 4.6c-1.6 1.8-2.2 3.8-2.4 6.4h4.8c-.2-2.6-.8-4.6-2.4-6.4ZM4.1 13a8 8 0 0 0 6.3 6.8c-1.9-2-2.6-4.3-2.8-6.8H4.1Zm5.5 0c.2 2.6.8 4.6 2.4 6.4 1.6-1.8 2.2-3.8 2.4-6.4H9.6Zm6.8 0c-.2 2.5-.9 4.8-2.8 6.8a8 8 0 0 0 6.3-6.8h-3.5Z"/>',
    livre: '<path d="M4 4h6a3 3 0 0 1 2 .8A3 3 0 0 1 14 4h6v15h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4V4Z"/>',
    onglets: '<path d="M8 2h11a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-1v-2h1a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1H5V5a3 3 0 0 1 3-3ZM5 8h11a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3Z"/>',
    avant: '<path d="M9.3 5.3a1 1 0 0 1 1.4 0l6 6a1 1 0 0 1 0 1.4l-6 6a1 1 0 0 1-1.4-1.4l5.3-5.3-5.3-5.3a1 1 0 0 1 0-1.4Z"/>',
    arriere: '<path d="M14.7 5.3a1 1 0 0 1 0 1.4L9.4 12l5.3 5.3a1 1 0 0 1-1.4 1.4l-6-6a1 1 0 0 1 0-1.4l6-6a1 1 0 0 1 1.4 0Z"/>',
    share: '<path d="M12 2a1 1 0 0 1 .7.3l3.5 3.5a1 1 0 0 1-1.4 1.4L13 5.4V14a1 1 0 1 1-2 0V5.4L9.2 7.2a1 1 0 0 1-1.4-1.4l3.5-3.5A1 1 0 0 1 12 2ZM6 9h2a1 1 0 0 1 0 2H7v9h10v-9h-1a1 1 0 1 1 0-2h2a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1Z"/>',
    plussq: '<path d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm6 4a1 1 0 0 0-1 1v3H8a1 1 0 1 0 0 2h3v3a1 1 0 1 0 2 0v-3h3a1 1 0 1 0 0-2h-3V8a1 1 0 0 0-1-1Z"/>',
    copie: '<path d="M9 2h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h1V5a3 3 0 0 1 3-3Zm0 2a1 1 0 0 0-1 1v1h7a3 3 0 0 1 3 3v7h1a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H9Z"/>',
    etoile: '<path d="m12 2 3 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3l-6.1 3.3 1.4-6.8L2.1 9.1 9 8.3 12 2Z"/>',
    impr: '<path d="M7 2h10a1 1 0 0 1 1 1v4h1a3 3 0 0 1 3 3v6a2 2 0 0 1-2 2h-2v3a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-3H4a2 2 0 0 1-2-2v-6a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1Zm1 2v3h8V4H8Zm0 11v5h8v-5H8Z"/>',
    musique: '<path d="M20 3v12.5a3.5 3.5 0 1 1-2-3.2V7l-8 2v8.5A3.5 3.5 0 1 1 8 14.3V6l12-3Z"/>',
  };
  const svg2 = (k) => `<svg viewBox="0 0 24 24" fill="currentColor">${P[k]}</svg>`;
  const svg = (k) => `<svg viewBox="0 0 24 24">${P[k]}</svg>`;
  const etat = (cls = "") => `<span>08:30</span><span class="d"><svg viewBox="0 0 24 24" fill="currentColor">${P.sig}</svg><svg viewBox="0 0 24 24" fill="currentColor">${P.bat}</svg></span>`;
  const icone = (k, nom, c) => `<div class="i"><i style="background:${c}">${svg(k)}</i>${nom}</div>`;
  return {
    safari() {
      const e = document.createElement("div"); e.id = "telEtat"; e.innerHTML = etat(); document.body.appendChild(e);
      const b = document.createElement("div"); b.id = "telSaf";
      b.innerHTML = `<div class="u"><img src="/logo/ficheo-icone-192.png" alt="">Fichéo</div><div class="o"><span>${svg2("arriere")}</span><span class="gris">${svg2("avant")}</span><span id="telPartager">${svg2("share")}</span><span>${svg2("livre")}</span><span>${svg2("onglets")}</span></div>`;
      document.body.appendChild(b); document.body.classList.add("telsafari");
    },
    partage() {
      return new Promise((ok) => {
        const d = document.createElement("div"); d.id = "telPart";
        d.innerHTML = `<div class="b"><div class="t"><img src="/logo/ficheo-icone-192.png" alt=""><b>Fichéo</b></div><div class="l">
          <div>Copier${svg("copie")}</div><div>Ajouter aux favoris${svg("etoile")}</div><div id="telSurEcran">Sur l’écran d’accueil${svg("plussq")}</div><div>Imprimer${svg("impr")}</div></div></div>`;
        document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
        d.querySelector("#telSurEcran").addEventListener("click", () => { d.querySelector("#telSurEcran").classList.add("v"); setTimeout(() => { d.classList.remove("on"); setTimeout(() => d.remove(), 350); }, 250); ok(); });
      });
    },
    ajoutEcran() {
      return new Promise((ok) => {
        const d = document.createElement("div"); d.id = "telAjout";
        d.innerHTML = `<div class="h"><span>Annuler</span><b>Ajouter à l’écran d’accueil</b><span class="a" id="telAjouter">Ajouter</span></div>
          <div class="c"><img src="/logo/ficheo-apple-touch-180.png" alt=""><div class="n">Fichéo</div></div><p>Une icône sera ajoutée à votre écran d’accueil pour ouvrir Fichéo rapidement.</p>`;
        document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
        d.querySelector("#telAjouter").addEventListener("click", () => ok());
      });
    },
    navigateur() {
      const e = document.createElement("div"); e.id = "telEtat"; e.innerHTML = etat(); document.body.appendChild(e);
      const a = document.createElement("div"); a.id = "telAdr";
      a.innerHTML = `<span class="u"><img src="/logo/ficheo-icone-192.png" alt="">Fichéo</span><span class="o"><svg viewBox="0 0 24 24" fill="currentColor">${P.dots}</svg></span>`;
      document.body.appendChild(a); document.body.classList.add("telnav");
    },
    dialogue() {
      return new Promise((ok) => {
        const d = document.createElement("div"); d.id = "telDlg";
        d.innerHTML = `<div class="b"><h3>Installer l'application ?</h3><div class="a"><img src="/logo/ficheo-icone-192.png" alt=""><div><b>Fichéo</b><span>Vos fiches PNAPAS, prêtes en quelques minutes.</span></div></div><div class="k"><button>Annuler</button><button class="p" id="telInstaller">Installer</button></div></div>`;
        document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
        d.querySelector("#telInstaller").addEventListener("click", () => { d.classList.remove("on"); setTimeout(() => d.remove(), 350); ok(); });
      });
    },
    accueil(ios = false) {
      const a = document.createElement("div"); a.id = "telAcc";
      a.innerHTML = `<div class="e">${etat()}</div><div class="h"><b>08:30</b><span>lundi 14 décembre</span></div>
        <div class="g">${icone("cam", "Photo", "#5B6274")}${icone("gal", "Galerie", "#D9488B")}${icone("hor", "Horloge", "#3E4A8C")}${icone("calc", "Calculatrice", "#E07A1F")}
        ${icone("agenda", "Agenda", "#2F80ED")}${icone("musique", "Musique", "#E5484D")}${icone("reg", "Paramètres", "#6B7280")}
        <div class="i" id="telFicheo"><span class="halo"></span><img src="${ios ? "/logo/ficheo-apple-touch-180.png" : "/logo/ficheo-icone-192.png"}" alt="">Fichéo</div></div>
        <div class="dock">${icone("tel", "", "#22A45D")}${icone("msg", "", "#2F80ED")}${icone("web", "", "#0EA5B7")}${icone("cam", "", "#5B6274")}</div>`;
      document.body.appendChild(a); requestAnimationFrame(() => requestAnimationFrame(() => a.classList.add("on")));
    },
    icone() { document.getElementById("telFicheo").classList.add("pop"); },
    lancer() {
      const l = document.createElement("div"); l.id = "telLance";
      l.innerHTML = `<div><img src="/logo/ficheo-icone-192.png" alt="">Fichéo</div>`;
      document.body.appendChild(l); requestAnimationFrame(() => requestAnimationFrame(() => l.classList.add("on")));
      // Derrière l'écran de lancement : l'application en plein écran, sans barre d'adresse
      setTimeout(() => {
        document.getElementById("telAcc")?.remove(); document.getElementById("telAdr")?.remove(); document.getElementById("telSaf")?.remove(); document.getElementById("telAjout")?.remove(); document.getElementById("installCard")?.remove();
        document.body.classList.remove("telnav", "telsafari"); document.body.classList.add("telapp");
        document.getElementById("telEtat").classList.add("app"); scrollTo(0, 0);
      }, 400);
    },
    fermerLancement() { const l = document.getElementById("telLance"); l.classList.remove("on"); setTimeout(() => l.remove(), 350); },
  };
})();
