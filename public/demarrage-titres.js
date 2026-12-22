// public/demarrage-titres.js — FABRIQUÉ par scripts/audit-demarrage-titres.cjs --ecrire : NE PAS MODIFIER À LA MAIN.
// (17 déc., Julien : « Pourquoi tu mets pas les choses qui sont là d'office ? ») La forme d'attente (index.html `.vrm-boot-sq`)
// reçoit, avant le premier dessin, le VRAI titre de l'écran du lien, ses ronds et la barre d'onglets du téléphone (quand elle
// est sûre). Les textes viennent des dictionnaires de l'app (mêmes clés que la tête et la barre). Rien n'est lu de la session.
(function () {
  var TEXTES = {"fr":{"a3.annules":"Annulés","a3.cours":"En cours","a3.finalises":"Finalisés","a3.retoursCourt":"Retours","egalite.etat.enligne":"En ligne","fsc.toutesCourt":"Tous","menu.favorisCourt":"Favoris","nav.achats":"Achats","nav.annonces":"Annonces","nav.compta":"Argent","nav.emails":"E-mails","nav.garage":"Stock","nav.journee.court":"Aujourd’hui","nav.messages":"Messages","nav.ventes":"Ventes","v4a.brouillons":"Brouillons","v4a.toutes":"Toutes","vq.annulees":"Annulées","vq.cours":"En cours","vq.retours":"Retours et litiges","vq.terminees":"Terminées"},"en":{"a3.annules":"Cancelled","a3.cours":"In progress","a3.finalises":"Completed","a3.retoursCourt":"Returns","egalite.etat.enligne":"Live","fsc.toutesCourt":"All","menu.favorisCourt":"Favorites","nav.achats":"Purchases","nav.annonces":"Listings","nav.compta":"Money","nav.emails":"Emails","nav.garage":"Stock","nav.journee.court":"Today","nav.messages":"Messages","nav.ventes":"Sales","v4a.brouillons":"Drafts","v4a.toutes":"All","vq.annulees":"Cancelled","vq.cours":"In progress","vq.retours":"Returns and disputes","vq.terminees":"Completed"},"es":{"a3.annules":"Canceladas","a3.cours":"En curso","a3.finalises":"Finalizadas","a3.retoursCourt":"Devoluciones","egalite.etat.enligne":"En línea","fsc.toutesCourt":"Todos","menu.favorisCourt":"Favoritos","nav.achats":"Compras","nav.annonces":"Anuncios","nav.compta":"Dinero","nav.emails":"E-mails","nav.garage":"Stock","nav.journee.court":"Hoy","nav.messages":"Mensajes","nav.ventes":"Ventas","v4a.brouillons":"Borradores","v4a.toutes":"Todas","vq.annulees":"Canceladas","vq.cours":"En curso","vq.retours":"Devoluciones y disputas","vq.terminees":"Terminadas"},"it":{"a3.annules":"Annullati","a3.cours":"In corso","a3.finalises":"Conclusi","a3.retoursCourt":"Resi","egalite.etat.enligne":"Online","fsc.toutesCourt":"Tutti","menu.favorisCourt":"Preferiti","nav.achats":"Acquisti","nav.annonces":"Annunci","nav.compta":"Soldi","nav.emails":"E-mail","nav.garage":"Magazzino","nav.journee.court":"Oggi","nav.messages":"Messaggi","nav.ventes":"Vendite","v4a.brouillons":"Bozze","v4a.toutes":"Tutti","vq.annulees":"Annullate","vq.cours":"In corso","vq.retours":"Resi e controversie","vq.terminees":"Concluse"},"de":{"a3.annules":"Storniert","a3.cours":"Laufend","a3.finalises":"Abgeschlossen","a3.retoursCourt":"Retouren","egalite.etat.enligne":"Online","fsc.toutesCourt":"Alle","menu.favorisCourt":"Favoriten","nav.achats":"Einkäufe","nav.annonces":"Anzeigen","nav.compta":"Finanzen","nav.emails":"E-Mails","nav.garage":"Lager","nav.journee.court":"Heute","nav.messages":"Nachrichten","nav.ventes":"Verkäufe","v4a.brouillons":"Entwürfe","v4a.toutes":"Alle","vq.annulees":"Storniert","vq.cours":"Laufend","vq.retours":"Rücksendungen und Streitfälle","vq.terminees":"Abgeschlossen"}};
  var ECRANS = {"journee":{"k":"nav.journee.court","b":["scan","message","grille"],"o":{"y":35.5,"c":1180,"p":40,"d":-16,"e":32}},"ventes":{"k":"nav.ventes","b":["loupe","plus","grille"],"o":{"y":28,"c":1180}},"achats":{"k":"nav.achats","b":["scan","plus","grille"],"o":{"y":23.5,"c":880}},"annonces":{"k":"nav.annonces","b":["filtre","plus","grille"],"o":{"y":28,"c":1180}},"compta":{"k":"nav.compta","b":["plus","grille"],"o":{"y":27.5,"c":880}},"messages":{"k":"nav.messages","d":70,"b":["loupe","points"],"o":{"y":28,"c":1180}},"favoris":{"k":"menu.favorisCourt","d":70,"b":["points"],"o":{"y":28,"c":1180}},"emails":{"k":"nav.emails","d":70,"b":["points"],"o":null},"garage":{"k":"nav.garage","d":68,"b":["loupe","plus"],"o":{"y":28,"c":880}}};
  var BARRE = [{"id":"journee","k":"nav.journee.court","i":"soleilLevant"},{"id":"annonces","k":"nav.annonces","i":"box"},{"id":"ventes","k":"nav.ventes","i":"bag"},{"id":"achats","k":"nav.achats","i":"cart"},{"id":"compta","k":"nav.compta","i":"euro"}];
  var TRACES = {"retour":"<path d=\"M15 5l-7 7 7 7\"/>","loupe":"<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-4-4\"/>","points":"<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>","scan":"<path d=\"M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M12 9v6M16 9v6\"/>","message":"<path d=\"M4 5h16v11H9l-5 4z\"/>","filtre":"<path d=\"M4 7h16M7 12h10M10 17h4\"/>","grille":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/>","soleilLevant":"<path d=\"M12 2v8\"/><path d=\"m4.93 10.93 1.41 1.41\"/><path d=\"M2 18h2\"/><path d=\"M20 18h2\"/><path d=\"m19.07 10.93-1.41 1.41\"/><path d=\"M22 22H2\"/><path d=\"m8 6 4-4 4 4\"/><path d=\"M16 18a4 4 0 0 0-8 0\"/>","box":"<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\"/><path d=\"M12 22V12\"/><path d=\"m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7\"/><path d=\"m7.5 4.27 9 5.15\"/>","bag":"<path d=\"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z\"/><path d=\"M3 6h18\"/><path d=\"M16 10a4 4 0 0 1-8 0\"/>","cart":"<circle cx=\"8\" cy=\"21\" r=\"1\"/><circle cx=\"19\" cy=\"21\" r=\"1\"/><path d=\"M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12\"/>","euro":"<path d=\"M4 10h12\"/><path d=\"M4 14h9\"/><path d=\"M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2\"/>"};
  var ORDI = "(min-width: 1024px), (min-width: 768px) and (hover: hover) and (pointer: fine), (min-width: 744px) and (min-height: 600px) and (hover: none), (min-width: 744px) and (min-height: 600px) and (pointer: coarse), (min-width: 744px) and (min-height: 600px) and (pointer: none)";
  var ONGLETS_ETAT = ["vq.cours","vq.terminees","vq.annulees","vq.retours","a3.cours","a3.finalises","a3.annules","a3.retoursCourt","egalite.etat.enligne","v4a.brouillons","v4a.toutes","fsc.toutesCourt"];
  var poser = function () {
  var h = document.documentElement;
  if (!h.hasAttribute('data-vrm-boot-forme')) return;
  var sq = document.querySelector('#vrm-demarrage .vrm-boot-sq');
  if (!sq) return;
  var q; try { q = new URLSearchParams(location.search || ''); } catch (e) { return; }
  var tab = q.get('tab') || 'journee';
  var E = ECRANS[tab]; if (!E) return;
  var ls = null; try { ls = window.localStorage; } catch (e) { ls = null; }
  var lire = function (k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  var ok = { fr: 1, en: 1, es: 1, it: 1, de: 1 };
  // La langue (src/i18n/index.js `langueDepart`, sans jamais rien écrire) : choisie, puis notée, puis celle du navigateur.
  var L = (function () {
    var v = lire('vrm_langue'); if (v != null) { try { v = JSON.parse(v); } catch (e) {} if (ok[v] === 1) return v; }
    try { var d = JSON.parse(lire('vrm_langue_detectee') || 'null'); if (d && ok[d.l] === 1) return d.l; } catch (e) {}
    try { var n = [].concat(navigator.languages || [], navigator.language || []); for (var i = 0; i < n.length; i++) { var x = String(n[i] || '').toLowerCase().split(/[-_]/)[0]; if (ok[x] === 1) return x; } } catch (e) {}
    return 'fr';
  })();
  var D = TEXTES[L] || TEXTES.fr;
  // Les noms des onglets d'état, aussi pour la forme d'attente de l'APP (src/Squelette.jsx) : le dictionnaire de l'app arrive
  // après elle (src/i18n/index.js, `fr.js` avec l'app) — elle les prend ici, dans la même langue.
  try { var et0 = {}; for (var t0 = 0; t0 < ONGLETS_ETAT.length; t0++) et0[ONGLETS_ETAT[t0]] = D[ONGLETS_ETAT[t0]] || TEXTES.fr[ONGLETS_ETAT[t0]]; window.__vrmTextesEtats = et0; } catch (e) {}
  var mm = function (m) { try { return !!(window.matchMedia && window.matchMedia(m).matches); } catch (e) { return false; } };
  var svg = function (nom, t, trait) { return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + trait + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRACES[nom] + '</svg>'; };
  var tete = document.createElement('div');
  tete.className = 'bs-entete';
  var titre = document.createElement('span');
  titre.className = 'bs-t';
  titre.textContent = D[E.k] || TEXTES.fr[E.k];
  if (mm('(max-width: 759px)')) {
    // Les noms des onglets d'état (Ventes, Achats, Annonces) : leur texte, dans la langue de l'app.
    var et = sq.querySelectorAll('[data-bs-texte]');
    for (var t = 0; t < et.length; t++) { var kt = et[t].getAttribute('data-bs-texte'); et[t].textContent = D[kt] || TEXTES.fr[kt] || ''; }
    // La rangée reste invisible tant que ses noms ne sont pas écrits (une image peinte avant ce script les montrerait vides, plus
    // étroites) : elle apparaît d'un coup, à sa largeur.
    if (et.length) h.setAttribute('data-vrm-boot-etats', '');
    // (21 déc., niveau Revolut) Ventes : la puce des sites « Tous ⌄ » en tête des statuts, même règle que l'écran (plusieurs comptes
    // liés sur cet appareil, ou pas encore su ⇒ elle est là ; src/natif/FiltrePlateformes.jsx `fusion`).
    try { var cl = JSON.parse(localStorage.getItem('vrm_comptes_lies') || 'null'); if (!(cl && cl.uids && cl.uids.length !== undefined) || cl.uids.length > 1) h.setAttribute('data-vrm-boot-tous', ''); } catch (e) { h.setAttribute('data-vrm-boot-tous', ''); }
    var html = '';
    var rond = function (pos, nom) { return '<span class="bs-rond" style="' + pos + '">' + (nom === 'plus' ? svg('points', 34, 1.5) : svg(nom, nom === 'retour' ? 15 : 18, 1.5)) + '</span>'; };
    if (E.d) html += rond('left:19px', 'retour');
    for (var j = 0; j < E.b.length; j++) html += rond('right:' + (19 + 48 * (E.b.length - 1 - j)) + 'px', E.b[j]);
    tete.innerHTML = html;
    titre.style.top = (E.d ? E.d : 21) + 'px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    h.setAttribute('data-vrm-boot-entete', E.d ? 'd' : 'o');
    // La barre d'onglets : SÛRE seulement sans choix posé (ou le choix = la barre d'aujourd'hui) et sans compte eBay
    // gardé sur l'appareil (src/ongletsChoix.js `barreDe`, App.jsx `useEbayRelieBarre`). Sinon : grise (« pas su »).
    var sure = true;
    try {
      var c = lire('vrm_onglets_barre');
      if (c) { var o = JSON.parse(c); var l = o && Array.isArray(o.barre) ? o.barre : null; if (l && l.length) { var connus = ['journee', 'paires', 'ventes', 'achats', 'compta', 'garage', 'messages', 'emails', 'ebay', 'leboncoin', 'vestiaire', 'vinted', 'communaute', 'extension', 'adistance'], vus = []; for (var a = 0; a < l.length; a++) { var id = String(l[a] || ''); if (connus.indexOf(id) >= 0 && vus.indexOf(id) < 0) vus.push(id); } if (vus.length && vus.join() !== 'journee,paires,ventes,achats,compta') sure = false; } }
      for (var b = 0; ls && sure && b < ls.length; b++) { var k = ls.key(b); if (k && k.indexOf('vrm_barre_ebay:') === 0 && ls.getItem(k) === '1') sure = false; }
    } catch (e) { sure = false; }
    var cases = sq.querySelectorAll('.bs-onglets > span');
    // SA barre telle que l'app l'a dessinée la dernière fois sur cet appareil (src/barreDessin.js, `vrm_barre_dessin`) : la même
    // langue, de 2 à 6 onglets, chaque libellé un texte ; le traceIcone de chaque icône relu par une liste blanche (balises et
    // attributs de dessin, valeurs sans guillemet ni parenthèse ni deux-points), jamais injecté tel quel — sinon l'icône reste grise.
    var vue = null;
    try { var dv = JSON.parse(lire('vrm_barre_dessin') || 'null'); if (dv && dv.v === 1 && dv.L === L && Array.isArray(dv.cases) && dv.cases.length >= 2 && dv.cases.length <= 6) { vue = dv.cases; for (var q0 = 0; q0 < vue.length; q0++) { var c0 = vue[q0]; if (!c0 || typeof c0.l !== 'string' || !c0.l || c0.l.length > 40) { vue = null; break; } } } } catch (e) { vue = null; }
    var sur = function (v) { return typeof v === 'string' && v.length <= 2000 && /^[-#0-9a-zA-Z .,%]*$/.test(v); };
    var traceIcone = function (c) {
      var ATT = { viewBox: 1, fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-rule': 1, 'clip-rule': 1 };
      var BAL = { path: 1, circle: 1, rect: 1, line: 1, polyline: 1, polygon: 1, ellipse: 1, g: 1 };
      var ATB = { d: 1, cx: 1, cy: 1, r: 1, rx: 1, ry: 1, x: 1, y: 1, x1: 1, y1: 1, x2: 1, y2: 1, width: 1, height: 1, points: 1, fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-rule': 1, 'clip-rule': 1, opacity: 1, 'fill-opacity': 1 };
      var src = typeof c.s === 'string' && c.s.length <= 6000 ? c.s : null; if (src == null) return null;
      var tete = '<svg width="23" height="23" aria-hidden="true"';
      var a = c.a && typeof c.a === 'object' ? c.a : {};
      for (var ka in a) { if (Object.prototype.hasOwnProperty.call(a, ka)) { if (ATT[ka] !== 1 || !sur(a[ka])) return null; tete += ' ' + ka + '="' + a[ka] + '"'; } }
      var re = /<(\/?)([a-z]+)((?:\s+[a-zA-Z-]+="[^"]*")*)\s*(\/?)>/g, m, fin = 0, out = '';
      while ((m = re.exec(src))) {
        if (/\S/.test(src.slice(fin, m.index))) return null;
        fin = re.lastIndex;
        if (BAL[m[2]] !== 1) return null;
        if (m[1]) { out += '</' + m[2] + '>'; continue; }
        var ar = /\s+([a-zA-Z-]+)="([^"]*)"/g, n2, attrs = '';
        while ((n2 = ar.exec(m[3]))) { if (ATB[n2[1]] !== 1 || !sur(n2[2])) return null; attrs += ' ' + n2[1] + '="' + n2[2] + '"'; }
        out += '<' + m[2] + attrs + (m[4] ? '/>' : '>');
      }
      if (/\S/.test(src.slice(fin))) return null;
      return tete + '>' + out + '</svg>';
    };
    if (vue) {
      var barre = sq.querySelector('.bs-onglets');
      if (barre && cases.length !== vue.length) {
        for (var r0 = cases.length - 1; r0 >= vue.length; r0--) barre.removeChild(cases[r0]);
        for (var r1 = cases.length; r1 < vue.length; r1++) barre.appendChild(document.createElement('span'));
        barre.style.gridTemplateColumns = 'repeat(' + vue.length + ',1fr)';
        cases = sq.querySelectorAll('.bs-onglets > span');
      }
      if (cases.length === vue.length) {
        for (var v1 = 0; v1 < vue.length; v1++) {
          var dessin = traceIcone(vue[v1]);
          cases[v1].innerHTML = (dessin || '<i></i>') + '<em></em>';
          cases[v1].lastChild.textContent = vue[v1].l;
          if (vue[v1].t && vue[v1].t === tab) cases[v1].setAttribute('data-bs-actif', '');
        }
        h.setAttribute('data-vrm-boot-barre', 'vue');
        sure = false;
      }
    }
    if (sure && cases.length === BARRE.length) {
      for (var m = 0; m < BARRE.length; m++) {
        cases[m].innerHTML = svg(BARRE[m].i, 23, 1.5) + '<em></em>';
        cases[m].lastChild.textContent = D[BARRE[m].k] || TEXTES.fr[BARRE[m].k];
        if (BARRE[m].id === (tab === 'favoris' ? '' : tab)) cases[m].setAttribute('data-bs-actif', '');
      }
      h.setAttribute('data-vrm-boot-barre', '');
    }
  } else if (E.o && mm(ORDI)) {
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    // La colonne de l'écran (barre latérale 240, marges 32 / 28 de la coque) : centrée à sa largeur c, puis son retrait.
    var x = 272 + (E.o.d || 0) + Math.max(0, (vw - 300 + (E.o.e || 0) - E.o.c) / 2) + (E.o.p || 0);
    titre.style.left = x + 'px';
    titre.style.top = E.o.y + 'px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    h.setAttribute('data-vrm-boot-entete', 'ordi');
  }
  };
  // Chargé dans <head> : la forme d'attente n'existe pas encore. Une page dont l'analyse s'arrête (script à télécharger, réseau
  // lent) peut être PEINTE à moitié : la forme est posée dès que l'analyseur l'a écrite (sa dernière pièce, la barre du bas),
  // par un observateur dont l'appel passe avant toute peinture — jamais une forme grise sans son titre à l'écran.
  // Une forme encore à moitié écrite par l'analyseur reste invisible (index.html : « data-vrm-boot-attend » sans « -pose ») : elle
  // apparaît d'un coup, entière, son titre posé. Script absent ou en erreur ⇒ l'attribut n'est jamais posé, ou « -pose » l'est.
  var h0 = document.documentElement, fait = false;
  var essai = function (fin) {
    if (fait) return true;
    if (!fin && !document.querySelector('#vrm-demarrage .bs-onglets')) return false;
    fait = true;
    try { poser(); } catch (e) { /* la forme grise reste : jamais une erreur au démarrage */ }
    try { h0.setAttribute('data-vrm-boot-pose', ''); } catch (e) {}
    return true;
  };
  if (!essai(false)) {
    if (window.MutationObserver && h0.hasAttribute('data-vrm-boot-forme')) {
      try { h0.setAttribute('data-vrm-boot-attend', ''); } catch (e) {}
      var mo = new window.MutationObserver(function () { if (essai(false)) mo.disconnect(); });
      mo.observe(h0, { childList: true, subtree: true });
    }
    document.addEventListener('DOMContentLoaded', function () { essai(true); if (mo) mo.disconnect(); });
  }
})();
