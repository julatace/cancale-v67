// imprimer.js — LA PAGE D'IMPRESSION DES BORDEREAUX (2 janv. 2027).
// Julien : « j'appuie sur imprimer […] ça me fait une page blanche About Blank et on voit pas le processus, on voit pas du tout
// l'animation comme dans l'application […] exactement le même processus avec les mêmes règles ». Ouverte par le fond
// (`imprimerOuvrir`) dès son toucher. Elle montre le déroulé de l'app (chaque bordereau récupéré, puis tamponné, au rythme RÉEL),
// pose la question de l'app si un N° est douteux, puis montre le fichier réuni, prêt à imprimer.
// ⚠️ LECTURE SEULE : les PDF que VRM a déjà rangés, demandés au fond UN PAR UN ; aucune requête vers Vinted, rien d'acheté. Le
//    tampon est celui de l'app, par son code (vrm-tampon-app.js, vrm-pdf.js) ; l'offre et les réglages sont lus par le fond.
// ⚠️ UN BORDEREAU QUI MANQUE N'ARRÊTE PAS LES AUTRES : il est nommé, avec sa raison, et « Réessayer ».
(() => {
  'use strict';
  const U = globalThis.VRM_UI, T = (k, v) => U.T(k, v), esc = U.esc || ((s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`));
  const LG = U.langue(), MOTS = (globalThis.VRM_IMPRIMER_MOTS || {})[LG] || {};
  // Les mots de l'app (imprimer-app.js), au pluriel quand elle en a un.
  const A = (k, v = {}) => { let s = MOTS[k]; if (s && typeof s === 'object') s = (Number(v.n) === 1 && s.one) || s.other; return String(s == null ? k : s).replace(/\{(\w+)\}/g, (x, c) => (c in v ? String(v[c]) : x)); };
  const racine = document.documentElement, $ = (id) => document.getElementById(id);
  racine.lang = LG;
  try { const nuit = matchMedia('(prefers-color-scheme: dark)'), poser = () => racine.setAttribute('data-theme', nuit.matches ? 'dark' : 'light'); poser(); nuit.addEventListener('change', poser); } catch (_) {}

  // ⚠️ LA CAUSE DE LA PAGE BLANCHE : pdf.js dessine par `requestAnimationFrame`, que Chrome n'appelle jamais dans un onglet caché.
  //    S'il passe sur un autre onglet pendant la préparation, le dessin continue ici par un message (un minuteur d'onglet caché
  //    serait ralenti à une seconde).
  const image = window.requestAnimationFrame.bind(window), file = new Map(), canal = new MessageChannel(); let num = 0;
  const jouer = (k) => { const f = file.get(k); if (f) { file.delete(k); f(performance.now()); } };
  canal.port1.onmessage = (e) => jouer(e.data);
  window.requestAnimationFrame = (f) => { const k = ++num; file.set(k, f); if (document.hidden) canal.port2.postMessage(k); else image(() => jouer(k)); return k; };
  window.cancelAnimationFrame = (k) => { file.delete(k); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k of file.keys()) canal.port2.postMessage(k); });

  const ID = new URLSearchParams(location.search).get('t') || '', DELAI = 45000, PAR = 3;
  const envoyer = (quoi, m) => new Promise((fin) => {
    const t = setTimeout(() => fin(null), DELAI);
    try { chrome.runtime.sendMessage({ from: 'vrm-imprimer', id: ID, quoi, ...m }, (r) => { void chrome.runtime.lastError; clearTimeout(t); fin(r || null); }); } catch (_) { clearTimeout(t); fin(null); }
  });
  // Un fond endormi au mauvais moment ne répond pas : une seconde demande, puis « pas su ».
  const demander = async (quoi, m = {}) => (await envoyer(quoi, m)) || envoyer(quoi, m);

  // E.b : { [tx]: { etat: 'attente' | 'lu' | 'pose' | 'ko', raison, b64, num, page } } ; E.fait : le fichier réuni.
  const E = { txs: [], titres: {}, retour: false, b: {}, fait: null, verifies: false, notes: [], manque: null, url: '' };
  const raisonKo = (r) => (E.retour && r === 'sansPdf' ? 'retourSansPdf' : E.retour && r === 'illisible' ? 'retourIllisible' : r);
  const ko = (tx, raison) => { E.b[tx] = { ...E.b[tx], etat: 'ko', raison: raisonKo(raison) }; };
  const koListe = () => E.txs.filter((x) => E.b[x].etat === 'ko');
  const entete = (titre, gestes = '') => { $('titre').textContent = titre; document.title = `${titre} · VRM`; $('gestes').innerHTML = gestes; };

  // ── Le déroulé de l'app (src/impression/ApercuAvantImpression.jsx `AttenteBordereaux`), les mêmes classes, les mêmes mots ──
  function absents() {
    const l = koListe(); if (!l.length) return '';
    return `<div class="vrm-apx-manque" role="alert" data-manque="${l.length}"><b>${esc(A('tampons.apx.manque', { n: l.length }))}</b><ul>${l.map((x) => `<li data-manque-tx="${esc(x)}" data-raison="${esc(E.b[x].raison)}"><span class="vrm-apx-manque-qui">${esc(E.titres[x] || '#' + x)}</span><span class="vrm-apx-manque-raison">${esc(A('impr.raison.' + E.b[x].raison))}</span>${E.b[x].b64 ? `<button type="button" class="vrm-impr-lien" data-seul="${esc(x)}">${esc(T('ip_seul'))}</button>` : ''}</li>`).join('')}</ul><button type="button" class="b" data-reessayer>${esc(A('tampons.apx.reessayer'))}</button></div>`;
  }
  function attente() {
    const n = E.txs.length, etat = (x) => E.b[x].etat, nKo = koListe().length, lus = E.txs.filter((x) => etat(x) === 'lu' || etat(x) === 'pose').length, poses = E.txs.filter((x) => etat(x) === 'pose').length;
    const phase = lus + nKo < n ? 'lecture' : poses + nKo < n ? 'tampon' : 'fin', compte = phase === 'lecture' ? lus + nKo : poses + nKo, part = n ? (lus + poses + nKo * 2) / (2 * n) : 0, MAX = 8;
    entete(A('tampons.apx.titre'));
    const C = $('corps'); let P = C.querySelector('[data-attente]');
    if (!P) {
      C.innerHTML = `<div class="centre"><div class="vrm-apx-attente" data-attente><div class="vrm-apx-pile" aria-hidden="true">${E.txs.slice(0, MAX).map((x, i) => `<div class="vrm-apx-feuillet" data-carte="${esc(x)}" data-etat="attente" style="--i:${i}"><span class="vrm-apx-feuillet-traits"><i></i><i></i><i></i></span><span class="vrm-apx-feuillet-code"></span></div>`).join('')}${n > MAX ? `<div class="vrm-apx-feuillet vrm-apx-feuillet-plus" data-etat="plus">+${n - MAX}</div>` : ''}</div>
        <div class="vrm-apx-compteur" role="status" aria-live="polite"><b class="vrm-apx-compteur-n"></b><span class="vrm-apx-compteur-phase"></span></div><div class="vrm-apx-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></div></div></div>`;
      P = C.querySelector('[data-attente]');
    }
    // Chaque carte ne change que d'état (l'animation ne rejoue pas sur les autres).
    for (const d of P.querySelectorAll('[data-carte]')) {
      const x = d.getAttribute('data-carte'), e = etat(x); if (d.getAttribute('data-etat') === e) continue;
      d.setAttribute('data-etat', e); d.querySelectorAll('.vrm-apx-tampon,.vrm-apx-feuillet-ko').forEach((y) => y.remove());
      if (e === 'pose') d.insertAdjacentHTML('beforeend', `<span class="vrm-apx-tampon">${esc(E.b[x].num || '✓')}</span>`);
      if (e === 'ko') d.insertAdjacentHTML('beforeend', '<span class="vrm-apx-feuillet-ko">!</span>');
    }
    P.setAttribute('data-phase', phase); P.setAttribute('data-fait', compte);
    P.querySelector('.vrm-apx-compteur-n').innerHTML = `${compte}<span>/${n}</span>`;
    P.querySelector('.vrm-apx-compteur').setAttribute('aria-label', A('tampons.apx.attente.aria', { fait: compte, total: n }));
    P.querySelector('.vrm-apx-compteur-phase').textContent = A('tampons.apx.attente.' + phase);
    const b = P.querySelector('.vrm-apx-barre'); b.setAttribute('aria-label', A('tampons.apx.attente.' + phase)); b.setAttribute('aria-valuenow', Math.round(part * 100)); b.firstElementChild.style.transform = `scaleX(${Math.max(0.02, part)})`;
  }

  // ── Une carte seule : la question d'un N° douteux, ou pourquoi rien ne s'imprime ──
  function carte({ titre, lignes = [], textes = [], boutons, attr = '' }) {
    entete(A('tampons.apx.titre'));
    $('corps').innerHTML = `<div class="centre carte" role="alertdialog" aria-label="${esc(titre)}" ${attr}><h2>${esc(titre)}</h2>${lignes.map((l) => `<p><b>${esc(l)}</b></p>`).join('')}${textes.map((t) => `<p class="gris">${esc(t)}</p>`).join('')}<div class="gestes">${boutons}</div></div>`;
    const b = $('corps').querySelector('button'); if (b) b.focus();
  }
  const arret = (code) => {
    const cle = { abonnement: 'imp_abonnement', compte: 'ip_compte', perime: 'ip_perime' }[code];
    carte({ titre: T('ip_rien'), textes: [T(cle || 'imp_passu')], attr: `data-arret="${esc(code)}"`, boutons: `<button type="button" class="b" data-fermer>${esc(A('popups.vis.fermer'))}</button>${cle ? '' : `<button type="button" class="b plein" data-reprendre>${esc(A('tampons.apx.reessayer'))}</button>`}` });
  };
  // La question de l'app (`confirmerNumerosAVerifier`, ses mots `tp_*`) : deux articles sous ce N° d'abord, puis un N° pas vérifié.
  function questionner(dt) {
    const L = [], art = T('tp_unArticle'), d = (dt && dt.doubles) || [], q = (dt && dt.doute) || [];
    if (d.length) L.push({ k: 'doubles', titre: d.length > 1 ? T('tp_doublesN', { n: d.length }) : T('tp_doubleUn', { num: d[0].num }), lignes: d.map((x) => `N°${x.num}${T('dp')}${(x.titres || []).map((t) => t || art).join(' · ')}`), textes: [T('tp_doubleDesc')], ok: T('tp_doubleOk') });
    if (q.length) L.push({ k: 'doute', titre: q.length > 1 ? T('tp_douteN', { n: q.length }) : T('tp_douteUn', { num: q[0].num }), lignes: q.map((x) => `N°${x.num} · ${x.titre || art}`), textes: [T('tp_douteDesc'), T('tp_douteEtiquette')], ok: T('tp_douteOk') });
    return new Promise((fin) => {
      const suivante = () => {
        const x = L.shift(); if (!x) { $('corps').innerHTML = ''; fin(true); return; }
        carte({ titre: x.titre, lignes: x.lignes, textes: x.textes, attr: `data-question="${x.k}"`, boutons: `<button type="button" class="b" data-non>${esc(T('tp_annuler'))}</button><button type="button" class="b plein" data-oui>${esc(x.ok)}</button>` });
        $('corps').querySelector('[data-oui]').addEventListener('click', suivante);
        $('corps').querySelector('[data-non]').addEventListener('click', () => fin(false));
      };
      suivante();
    });
  }
  const annulee = () => carte({ titre: T('tp_annulee'), attr: 'data-arret="annulee"', boutons: `<button type="button" class="b" data-fermer>${esc(A('popups.vis.fermer'))}</button><button type="button" class="b plein" data-reprendre>${esc(A('tampons.apx.reessayer'))}</button>` });

  // ── Le travail ──
  let regles = null, enCours = false;
  const assembler = (txs, avec, etape) => globalThis.__vrmAssemblerPdf(txs.map((tx) => ({ tx, b64: E.b[tx].b64, tampon: avec && regles ? (regles.pdfs.find((p) => String(p.tx) === tx) || {}).tampon || null : null })), { contexte: (avec && regles && regles.contexteTampon) || null, etape });
  const poserUrl = (octets) => { if (E.url) URL.revokeObjectURL(E.url); E.url = URL.createObjectURL(new Blob([octets], { type: 'application/pdf' })); };
  async function travailler() {
    if (enCours) return; enCours = true;
    try {
      for (const x of E.txs) if (!E.b[x] || !E.b[x].b64) E.b[x] = { etat: 'attente' }; else E.b[x] = { ...E.b[x], etat: 'lu', raison: '' };
      E.fait = null; E.manque = null; E.notes = []; regles = null; $('corps').innerHTML = ''; attente();
      if (E.retour) {
        const poser = () => demander('retour', { numerosVerifies: E.verifies });
        let r = await poser(); if (r && r.code === 'douteux') { if (!(await questionner(r.douteux))) return annulee(); E.verifies = true; attente(); r = await poser(); }
        if (!r || (!r.ok && !['manque', 'pas-su'].includes(r.code))) return arret((r && r.code) || 'passu');
        const tx = E.txs[0]; if (r.ok) { regles = r; E.b[tx] = { etat: 'lu', b64: r.pdfs[0].b64 }; } else ko(tx, r.code === 'manque' ? 'sansPdf' : 'pasLu');
        attente();
      } else {
        // Trois lectures à la fois, chacune son message : jamais vingt PDF dans une seule réponse.
        const reste = E.txs.filter((x) => E.b[x].etat === 'attente'); let refus = '';
        await Promise.all(Array.from({ length: PAR }, async () => {
          for (let tx = reste.shift(); tx && !refus; tx = reste.shift()) {
            const r = await demander('pdf', { txs: [tx] }), p = r && r.ok && (r.pdfs || [])[0];
            if (r && ['abonnement', 'compte', 'perime', 'origine'].includes(r.code)) { refus = r.code; return; }
            if (p) E.b[tx] = { etat: 'lu', b64: p.b64 }; else ko(tx, r && r.ok && (r.manque || []).length ? 'sansPdf' : 'pasLu');
            attente();
          }
        }));
        if (refus) return arret(refus);
        const lus = E.txs.filter((x) => E.b[x].etat === 'lu');
        if (lus.length) {
          const lire = () => demander('regles', { txs: lus, numerosVerifies: E.verifies });
          let r = await lire(); if (r && r.code === 'douteux') { if (!(await questionner(r.douteux))) return annulee(); E.verifies = true; attente(); r = await lire(); }
          if (!r || !r.ok) return arret((r && r.code) || 'passu');   // l'offre, le N° : pas su ⇒ rien n'est imprimé à moitié réglé
          regles = r;
        }
      }
      await fabriquer();
    } catch (_) { arret('erreur'); } finally { enCours = false; }
  }
  async function fabriquer() {
    const lus = E.txs.filter((x) => E.b[x].etat === 'lu');
    if (lus.length) {
      const numDe = (tx) => { const t = (regles && regles.pdfs.find((p) => String(p.tx) === tx)) || {}; return (/^N° .+/.exec((t.etiquette && t.etiquette.grand) || '') || [''])[0]; };
      const etape = (x) => { const tx = String(x.cle); if (!E.b[tx]) return; if (x.ok) E.b[tx] = { ...E.b[tx], etat: 'pose', num: numDe(tx) }; else ko(tx, 'illisible'); attente(); };
      let r = await assembler(lus, true, etape);
      // Le tampon n'a pu se poser sur AUCUN : les bordereaux sortent tels quels, et c'est dit.
      if (!(r && r.ok)) { r = await assembler(lus, false, null); if (r && r.ok) E.notes.push(T('et_sans_texte')); }
      for (const x of (r && r.illisibles) || []) ko(String(x), 'illisible');
      if (r && r.ok) {
        for (const i of r.inclus) E.b[i.tx] = { ...E.b[i.tx], etat: 'pose', num: numDe(String(i.tx)), ecrit: i.ecrit || '', mode: i.mode || '' };
        poserUrl(r.octets); E.fait = { n: r.inclus.length, pages: r.pages, txs: r.inclus.map((i) => String(i.tx)), pagesDe: r.inclus.map((i) => i.pages), octets: r.octets };
        notes(r);
      } else for (const x of lus) ko(x, 'illisible');
    }
    attente(); montrer();
  }
  // Ce qui n'est pas ce qu'il attend se dit UNE fois, sous la phrase.
  function notes(r) {
    const et = regles.pdfs.map((p) => p.etiquette).filter(Boolean);
    if (regles.etiquettePasLue && !E.notes.length) E.notes.push(T('et_sans_texte'));
    else if (regles.offrePasLue || et.some((e) => e.repli === 'offre-pas-lue')) E.notes.push(T('et_offre_passu'));
    const k = et.filter((e) => e.repli && !['offre', 'offre-pas-lue'].includes(e.repli)).length; if (k) E.notes.push(T('et_replis', { n: k }));
    for (const m of ['marge', 'fiche']) if (r.inclus.some((i) => i.mode === m)) E.notes.push(A('tampons.apx.' + m));
  }

  // ── Prêt : le fichier, ses bordereaux, UN bouton plein ──
  async function vignettes() {
    const d = globalThis.pdfjsLib; if (!d) return;
    // Sa page dans le fichier réuni ; « 4 par page » mélange les bordereaux : chacun est alors posé seul.
    const F = E.fait, suite = F.pagesDe.reduce((s, x) => s + x, 0) === F.pages, lire = (o) => d.getDocument({ data: o.slice(0), isEvalSupported: false }).promise;
    const tout = suite ? await lire(F.octets).catch(() => null) : null;
    for (const cv of $('corps').querySelectorAll('canvas[data-tx]')) {
      const tx = cv.getAttribute('data-tx'), cadre = cv.parentElement, i = F.txs.indexOf(tx);
      try {
        let doc = tout; if (!doc) { const r = await assembler([tx], true, null); if (!r || !r.ok) throw new Error('vignette'); doc = await lire(r.octets); }
        try { const p = await doc.getPage(tout ? 1 + F.pagesDe.slice(0, i).reduce((s, x) => s + x, 0) : 1), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 192 / v0.width }); cv.width = Math.round(v.width); cv.height = Math.round(v.height); await p.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise; } finally { if (!tout) await doc.destroy(); }
        cadre.setAttribute('data-etat', 'pret');
      } catch (_) { cadre.setAttribute('data-etat', 'rate'); }
    }
    if (tout) await tout.destroy();
  }
  function montrer() {
    if (!E.fait) { entete(T('ip_rien')); $('corps').innerHTML = `<div class="centre" data-rien>${absents()}</div>`; return; }
    const F = E.fait;
    entete(A('tampons.apx.titre'), `<a class="b" data-telecharger href="${E.url}" download="${E.retour ? 'retour' : F.n > 1 ? `bordereaux-${F.n}` : 'bordereau'}.pdf">${esc(A('popups.vis.telecharger'))}</a><button type="button" class="b plein" data-imprimer>${esc(A('tampons.apx.imprimer', { n: F.n }))}</button>`);
    $('corps').innerHTML = `<div class="pret" data-pret="${F.n}" data-pages="${F.pages}"><div class="cote vrm-apx-corps"><p class="vrm-apx-phrase" data-phrase>${esc(A('tampons.apx.phrase'))}</p>${E.notes.map((n) => `<p class="vrm-apx-note" data-note>${esc(n)}</p>`).join('')}${absents()}<div data-apres></div><div class="vrm-impr-vignettes" role="group">${F.txs.map((x) => `<button type="button" class="vrm-impr-vignette" data-vignette="${esc(x)}" title="${esc(E.b[x].ecrit || E.titres[x] || '')}" disabled><span class="vrm-impr-vignette-cadre" data-etat="charge"><canvas data-tx="${esc(x)}" aria-hidden="true"></canvas></span><span class="vrm-impr-vignette-num">${esc(E.b[x].num || E.b[x].ecrit || A('impr.sansNum'))}</span><span class="vrm-impr-diode" aria-hidden="true" hidden></span></button>`).join('')}</div></div><iframe data-pdf title="${esc(A('popups.vis.bordereau'))}" src="${E.url}#toolbar=0&navpanes=0&view=FitH"></iframe></div>`;
    vignettes();
  }
  function apres() {
    const z = $('corps').querySelector('[data-apres]'); if (!z) return;
    const m = E.manque; z.className = 'apres'; z.setAttribute('data-apres', m ? 'manque' : 'question');
    z.innerHTML = m ? `<p class="vrm-apx-note" style="flex-basis:100%">${esc(A('impr.manque.phrase'))}</p><button type="button" class="vrm-impr-lien" data-annuler>${esc(A('impr.annuler'))}</button><button type="button" class="b plein" data-reimprimer${m.size ? '' : ' disabled'}>${esc(A('impr.reimprimer', { n: m.size }))}</button>`
      : `<span class="vrm-impr-question">${esc(A('impr.question'))}</span><button type="button" class="b" data-manquent>${esc(A('impr.manque'))}</button><button type="button" class="b plein" data-sorti>${esc(A('impr.oui'))}</button>`;
    for (const v of $('corps').querySelectorAll('[data-vignette]')) { const x = v.getAttribute('data-vignette'); v.disabled = !m; v.querySelector('.vrm-impr-diode').hidden = !m; if (m) { v.setAttribute('aria-pressed', m.has(x)); v.setAttribute('aria-label', A('impr.manque.aria', { qui: E.b[x].num || E.titres[x] || '' })); } else { v.removeAttribute('aria-pressed'); v.removeAttribute('aria-label'); } }
    const p = $('gestes').querySelector('[data-imprimer]'); if (p) p.hidden = true;   // un seul plein à l'écran
  }
  function lancer() {
    const f = $('corps').querySelector('[data-pdf]');
    try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) { window.open(E.url, '_blank'); }
    demander('fait', { txs: E.fait.txs }); apres();
  }
  async function reimprimer() {
    const l = E.fait.txs.filter((x) => E.manque.has(x)), r = await assembler(l, true, null); if (!r || !r.ok) return arret('erreur');
    poserUrl(r.octets); const f = $('corps').querySelector('[data-pdf]'); E.manque = null;
    f.addEventListener('load', () => setTimeout(lancer, 450), { once: true }); f.src = `${E.url}#toolbar=0&navpanes=0&view=FitH`;
  }
  document.addEventListener('click', (ev) => {
    const c = ev.target.closest && ev.target.closest('button,a'); if (!c) return; const a = (n) => c.hasAttribute(n);
    if (a('data-imprimer')) lancer();
    else if (a('data-telecharger')) demander('fait', { txs: E.fait.txs });
    else if (a('data-reessayer') || a('data-reprendre')) { if (E.txs.length) travailler(); else ouvrir(); }
    else if (a('data-fermer') || a('data-sorti')) window.close();
    else if (a('data-manquent')) { E.manque = new Set(); apres(); }
    else if (a('data-annuler')) { E.manque = null; apres(); }
    else if (a('data-vignette') && E.manque) { const x = c.getAttribute('data-vignette'); if (!E.manque.delete(x)) E.manque.add(x); apres(); }
    else if (a('data-reimprimer')) { c.disabled = true; reimprimer(); }
    else if (a('data-seul')) window.open(URL.createObjectURL(new Blob([Uint8Array.from(atob(E.b[c.getAttribute('data-seul')].b64), (x) => x.charCodeAt(0))], { type: 'application/pdf' })), '_blank');
  });
  async function ouvrir() {
    entete(A('tampons.apx.titre'));
    const r = await demander('liste'); if (!r || !r.ok) { arret((r && r.code) || 'passu'); return; }
    E.txs = r.txs.map(String); E.titres = r.titres || {}; E.retour = r.retour === true; travailler();
  }
  ouvrir();
})();
