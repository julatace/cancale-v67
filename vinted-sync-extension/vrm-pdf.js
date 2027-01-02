// ════════
//  LES BORDEREAUX EN UN SEUL PDF (ext. 5.420, 21 nov. — `bordereauxunpdf`)
//
//  Julien, 21 nov. : « Imprimer N bordereaux » (Commandes, sélection) doit donner UN fichier, une étiquette par page,
//  ouvert pour l'impression — plus N fichiers téléchargés à la suite.
//  Chargé par la page d'impression du paquet (`imprimer.html`), juste après `pdf-lib.min.js` (pdf-lib 1.17.1, MIT — voir
//  pdf-lib.LICENSE.txt), jamais dans une page de Vinted (2 janv. 2027 : un onglet caché ne dessine rien, voir imprimer.js).
//  ⚠️ LECTURE SEULE : il ne reçoit QUE les PDF que VRM a déjà rangés (`bordereauCarte` : compte de l'onglet, aucune
//     requête vers Vinted, rien d'acheté) ; il ne fabrique aucune page, ne redessine rien, ne touche à aucun code :
//     chaque page du fichier est une page d'un bordereau, dans l'ORDRE de la sélection (26 déc. : SON texte, s'il en a choisi un).
//  ⚠️ AUCUNE COMMANDE SANS BORDEREAU : un PDF illisible (abîmé, chiffré, vide, trop de pages) n'entre pas dans le
//     fichier — il est rendu à part (`illisibles`) et le panneau l'ouvre seul, dit ; jamais une page blanche à sa place.
// ════════
(() => {
  if (globalThis.__vrmAssemblerPdf && globalThis.__vrmAssemblerPdfV === 6) return;   // 6 (2 janv.) : `opts.etape` ; 2 (22 déc.) : une seule face ; 3 (26 déc.) : SON texte en haut ; 4 (28 déc.) : le cartouche RETOUR ; 5 (30 déc.) : LE TAMPON DE L'APP, par son code
  const PAGES_MAX = 6;            // un bordereau de Vinted : l'étiquette (+ parfois une page d'instructions)
  const OCTETS_MAX = 6 * 1024 * 1024;
  // 22 déc. (Julien : « je veux pas de recto verso ») : le fichier DEMANDE une seule face — `/Duplex /Simplex`, que la
  //    visionneuse PDF de Chrome lit et qui décoche « Recto verso » dans sa fenêtre d'impression. Copie À L'IDENTIQUE de
  //    `posePrefsImpression` (src/impression/uneFace.js, audit-impression-une-face) ; aucune page ajoutée, aucune retirée.
  const uneFace = (L, doc) => {
    try {
      const p = doc.catalog.getOrCreateViewerPreferences();
      p.setDuplex(L.Duplex.Simplex);      // une feuille par bordereau
      p.setPickTrayByPDFSize(false);
    } catch (_) { /* vieux lecteur : rien de perdu, la page part quand même */ }
  };
  const versOctets = (b64) => { const bin = atob(String(b64 || '')); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
  // 30 déc. (v18-tampon — Julien : « le tamponnage des bordereaux n'est pas du tout exactement pareil que sur l'application […]
  //    c'est une grave erreur ») : le dessin de l'extension (la page réduite, une bande blanche en haut, le texte centré) est RETIRÉ.
  //    Le tampon est celui de l'app, par SON code : `globalThis.__vrmTamponApp` (vrm-tampon-app.js, recopié de src/App.jsx et
  //    src/ecrans/Impression.js par scripts/recopier-moteur-tampon-extension.cjs) — zone blanche trouvée sur le rendu (pdf.js 3.11.174,
  //    celui de l'app), N° à 12 mm en A4, « Créé par vrm.center », étiquette 10×15 posée sur A4, thermique, fiche colis sinon.
  //    Ventes : `composerBordereaux` (le lot de l'app, composerLot) ; retour : `tamponPourPage` + `tamponnerBordereau` (preparerRetourPdf).
  const ecritDe = (r) => (r && r.cartouche ? [r.cartouche.grand || (r.cartouche.numero ? 'N° ' + r.cartouche.numero : ''), r.cartouche.titre].filter(Boolean).join(' · ') : '');
  async function retourApp(L, T, b64, t) {
    const pdf = await L.PDFDocument.load(versOctets(b64));
    const tp = T.tamponPourPage(L, pdf, { famille: 'retour' });
    const r = await T.tamponnerBordereau(L, pdf, { numero: t.numero || '', titre: String(t.title || '').replace(/\s+/g, ' ').trim().slice(0, 90), choix: tp.choix, tampon: tp.tampon, retour: true });
    T.posePrefsImpression(L, pdf);
    return { doc: pdf, ecrit: r && r.mode !== 'rien' ? 'RETOUR' : '', mode: (r && r.mode) || '' };
  }
  // liste : [{ tx, b64, etiquette?: { grand, petit } }] dans l'ordre de la sélection.
  // → { ok, octets (Uint8Array), pages, inclus: [{ tx, pages }], illisibles: [tx] } · { ok: false, code, illisibles }
  // liste : [{ tx, b64, tampon?: { numero, title, itemId, description, site } | { retour: true, numero, title } }] dans l'ordre de la
  // sélection ; `opts.contexte` : ce que l'app lit de SON navigateur (le fond, `contexteTamponApp`). Sans contexte ou sans moteur : le
  // bordereau tel quel (jamais un tampon d'une autre règle).
  // → { ok, octets (Uint8Array), pages, inclus: [{ tx, pages, ecrit, mode }], illisibles: [tx], tampon: 'app' | 'aucun' } · { ok: false, code, illisibles }
  globalThis.__vrmAssemblerPdf = async (liste, opts = {}) => {
    const L = globalThis.PDFLib;
    if (!L || typeof L.PDFDocument !== 'function' && typeof L.PDFDocument !== 'object') return { ok: false, code: 'bibliotheque', illisibles: [] };
    const T = globalThis.__vrmTamponApp, ctx = opts && opts.contexte;
    const app = !!(T && ctx && typeof T.composerBordereaux === 'function');
    if (app) T.poserContexte(ctx);
    const out = await L.PDFDocument.create();
    // `opts.etape({ cle, ok })` : chaque bordereau, quand il est VRAIMENT posé (le déroulé de la page suit le travail réel).
    const etape = (cle, ok) => { if (typeof opts.etape === 'function') { try { opts.etape({ cle: String(cle), ok }); } catch (_) {} } };
    const inclus = [], illisibles = [];
    const valides = [];
    for (const x of Array.isArray(liste) ? liste : []) {
      const tx = String((x && x.tx) || ''), b64 = String((x && x.b64) || '');
      if (!b64.startsWith('JVBERi0') || b64.length * 0.75 > OCTETS_MAX) { illisibles.push(tx); continue; }
      try { const n = (await L.PDFDocument.load(versOctets(b64), { updateMetadata: false })).getPageCount(); if (n < 1 || n > PAGES_MAX) { illisibles.push(tx); continue; } } catch (_) { illisibles.push(tx); continue; }
      valides.push(x);
    }
    const copier = async (doc, tx, ecrit, mode) => { const pages = await out.copyPages(doc, doc.getPageIndices()); for (const p of pages) out.addPage(p); inclus.push({ tx, pages: pages.length, ecrit, mode }); etape(tx, true); };
    // Les ventes tamponnées, À LA SUITE, en UN appel au lot de l'app (la planche « 4 par page » se fait sur tout le lot).
    const ventes = app ? valides.filter((x) => x.tampon && !x.tampon.retour) : [];
    let lot = null;
    if (ventes.length) {
      try {
        lot = await T.composerBordereaux(ventes.map((x) => { const t = x.tampon || {}, nv = t.itemId ? T.numeroVendeurDe('vinted', t.itemId) : '';
          return { numero: t.numero || '', title: t.title || '', itemId: t.itemId || undefined, ...(typeof t.description === 'string' ? { description: t.description } : {}), ...(nv ? { numeroVendeur: nv } : {}), ...(Array.isArray(t.lot) && t.lot.length > 1 ? { lot: t.lot } : {}), site: t.site || 'vinted', pdfBuf: versOctets(x.b64), cle: String(x.tx) }; }), null, { apercu: false, etape: (e) => etape(e.cle, e.ok) });
      } catch (_) { lot = null; }
    }
    const docLot = lot ? await L.PDFDocument.load(lot.bytes) : null;
    const plageDe = new Map(((lot && lot.plages) || []).map((p) => [String(p.cle), p]));
    let lotPose = false;
    for (const x of valides) {
      const tx = String(x.tx);
      try {
        if (app && x.tampon && x.tampon.retour) { const r = await retourApp(L, T, x.b64, x.tampon); await copier(r.doc, tx, r.ecrit, r.mode); continue; }
        if (app && x.tampon) {
          if (!lot) { illisibles.push(tx); continue; }
          // La planche (4 par page) mélange les ventes : le lot entier se pose une fois, à la place de la 1re vente.
          if (lot.planche) { if (!lotPose) { lotPose = true; const pages = await out.copyPages(docLot, docLot.getPageIndices()); for (const p of pages) out.addPage(p); } const p = plageDe.get(tx); if (p) inclus.push({ tx, pages: p.n, ecrit: ecritDe(p), mode: ((p.poses || [])[0] || {}).mode || '' }); else illisibles.push(tx); continue; }
          const p = plageDe.get(tx); if (!p) { illisibles.push(tx); continue; }
          const pages = await out.copyPages(docLot, Array.from({ length: p.n }, (_, i) => p.debut + i)); for (const q of pages) out.addPage(q);
          inclus.push({ tx, pages: pages.length, ecrit: ecritDe(p), mode: ((p.poses || [])[0] || {}).mode || '' }); continue;
        }
        await copier(await L.PDFDocument.load(versOctets(x.b64), { updateMetadata: false }), tx, '', '');
      } catch (_) { illisibles.push(tx); }
    }
    if (!inclus.length) return { ok: false, code: 'illisibles', illisibles };
    try { out.setTitle(`Bordereaux VRM (${inclus.length})`); out.setCreator('VRM'); out.setProducer('VRM'); } catch (_) {}
    if (app) T.posePrefsImpression(L, out); else uneFace(L, out);
    const octets = await out.save();
    return { ok: true, octets, pages: out.getPageCount(), inclus, illisibles, tampon: app ? 'app' : 'aucun', offrePasLue: !!(lot && lot.offrePasLue) };
  };
  globalThis.__vrmAssemblerPdfV = 6;
})();
