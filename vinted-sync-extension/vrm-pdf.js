// ════════════════════════════════════════════════════════════════════════════
//  LES BORDEREAUX EN UN SEUL PDF (ext. 5.420, 21 nov. — `bordereauxunpdf`)
//
//  Julien, 21 nov. : « Imprimer N bordereaux » (Commandes, sélection) doit donner UN fichier, une étiquette par page,
//  ouvert pour l'impression — plus N fichiers téléchargés à la suite.
//  Injecté À LA DEMANDE par le service worker (`bordereauxUnPdf`, `chrome.scripting.executeScript`, monde isolé de
//  l'extension, l'onglet vinted.fr du panneau), juste après `pdf-lib.min.js` (pdf-lib 1.17.1, MIT — voir
//  pdf-lib.LICENSE.txt). Rien n'est chargé sur une page tant qu'il ne touche pas « Imprimer ».
//  ⚠️ LECTURE SEULE : il ne reçoit QUE les PDF que VRM a déjà rangés (`bordereauCarte` : compte de l'onglet, aucune
//     requête vers Vinted, rien d'acheté) ; il ne fabrique aucune page, ne redessine rien, ne touche à aucun code :
//     chaque page du fichier est une page d'un bordereau, dans l'ORDRE de la sélection (26 déc. : SON texte, s'il en a choisi un).
//  ⚠️ AUCUNE COMMANDE SANS BORDEREAU : un PDF illisible (abîmé, chiffré, vide, trop de pages) n'entre pas dans le
//     fichier — il est rendu à part (`illisibles`) et le panneau l'ouvre seul, dit ; jamais une page blanche à sa place.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.__vrmAssemblerPdf && globalThis.__vrmAssemblerPdfV === 4) return;   // 2 (22 déc.) : une seule face ; 3 (26 déc.) : SON texte en haut ; 4 (28 déc.) : le cartouche RETOUR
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
  // 26 déc. (Julien : ce qui s'écrit sur chaque bordereau) — LE TEXTE CHOISI, dans une bande BLANCHE à lui en haut de la 1re page :
  //    la page garde sa taille, son contenu est réduit de 3 à 6 % (jamais déformé, jamais coupé) pour libérer la bande. Rien n'est
  //    donc jamais posé sur un code-barres, un QR ou une adresse. Trop long ⇒ plus petit, puis raccourci au mot.
  const lisible = (police, t) => [...String(t || '').normalize('NFC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ')].filter((c) => { try { police.encodeText(c); return true; } catch (_) { return false; } }).join('').replace(/\s+/g, ' ').trim();
  function auMot(police, texte, large, max, min) {
    let t = texte, k = max;
    while (k > min && police.widthOfTextAtSize(t, k) > large) k -= 0.5;
    if (police.widthOfTextAtSize(t, k) <= large) return { t, k };
    const mots = t.split(' ');
    while (mots.length > 1 && police.widthOfTextAtSize(mots.join(' ') + '...', k) > large) mots.pop();
    t = mots.join(' ') + '...';
    if (police.widthOfTextAtSize(t, k) > large) { let s = mots[0]; while (s.length > 1 && police.widthOfTextAtSize(s + '...', k) > large) s = s.slice(0, -1); t = s + '...'; }
    return { t, k };
  }
  // (28 déc., lot tampon) `e.lignes` : [{ t, g (gras), k: 'tres' | 'grand' | 'petit' }] — le cartouche RETOUR de l'app (« RETOUR »
  //    en grand, le N°, le titre, « Achat renvoyé · pas une vente »), `e.cadre` : cerné de noir comme dans l'app. Sinon `grand` / `petit`.
  function ecrireEnHaut(L, page, gras, maigre, e) {
    const src = Array.isArray(e && e.lignes) ? e.lignes : [{ t: e && e.grand, g: true, k: 'grand' }, { t: e && e.petit, g: false, k: 'petit' }];
    const voulues = src.map((x) => ({ police: x && x.g ? gras : maigre, k: (x && x.k) || 'petit', t: lisible(x && x.g ? gras : maigre, x && x.t) })).filter((x) => x.t);
    if (!voulues.length || !(Array.isArray(e && e.lignes) || lisible(gras, e && e.grand))) return '';
    const c = page.getCropBox(), rot = ((page.getRotation().angle % 360) + 360) % 360, couche = rot === 90 || rot === 270;
    const W = couche ? c.height : c.width, H = couche ? c.width : c.height, marge = Math.min(14, W * 0.05), etroit = W < 330, cadre = !!(e && e.cadre);
    const TAILLES = { tres: etroit ? [16, 9] : [22, 12], grand: etroit ? [13, 8] : [17, 10], petit: etroit ? [8, 7] : [9.5, 7] };
    const larg = W - 2 * marge - (cadre ? 10 : 0);
    const lignes = voulues.map((x) => { const [max, min] = TAILLES[x.k] || TAILLES.petit; return Object.assign({ police: x.police }, auMot(x.police, x.t, larg, max, min)); });
    const haut = etroit ? 7 : 16;                                 // hors de la marge non imprimable d'une A4
    const pad = cadre ? 4 : 0, corps = lignes.reduce((h, q, i) => h + q.k + (i ? 3 : 0), 0);
    const bande = haut + corps + 2 * pad + 4, s = (H - bande) / H;
    if (!(s > (cadre ? 0.8 : 0.85))) return '';                   // une page minuscule : mieux vaut sans texte qu'un code trop petit
    // Le repère AFFICHÉ (x vers la droite, y vers le haut, origine en bas à gauche) → celui de la page, tourné par /Rotate.
    const vers = (x, y) => (rot === 90 ? { x: c.x + W0(y), y: c.y + x } : rot === 180 ? { x: c.x + c.width - x, y: c.y + c.height - y } : rot === 270 ? { x: c.x + y, y: c.y + c.height - x } : { x: c.x + x, y: c.y + y });
    function W0(y) { return c.width - y; }
    const o = vers(W * (1 - s) / 2, 0), b = vers(0, 0);           // le coin bas gauche affiché : où il va, où il était
    page.scaleContent(s, s);
    page.translateContent(o.x - s * b.x, o.y - s * b.y);
    page.contentStream = undefined;                              // pdf-lib garderait le flux DÉJÀ réduit : ce qui suit s'écrit dans un neuf, à l'échelle 1
    const angle = L.degrees(rot), a = vers(0, H - bande), z = vers(W, H);
    page.drawRectangle({ x: Math.min(a.x, z.x), y: Math.min(a.y, z.y), width: Math.abs(a.x - z.x), height: Math.abs(a.y - z.y), color: L.rgb(1, 1, 1) });
    if (cadre) {
      const lw = Math.max(...lignes.map((q) => q.police.widthOfTextAtSize(q.t, q.k))) + 10, x0 = (W - lw) / 2, y0 = H - haut - corps - 2 * pad, p0 = vers(x0, y0), p1 = vers(x0 + lw, H - haut + 1);
      page.drawRectangle({ x: Math.min(p0.x, p1.x), y: Math.min(p0.y, p1.y), width: Math.abs(p1.x - p0.x), height: Math.abs(p1.y - p0.y), borderColor: L.rgb(0, 0, 0), borderWidth: 1.5 });
    }
    let y = H - haut - pad + 1;
    for (const [i, q] of lignes.entries()) {
      y -= q.k + (i ? 3 : 0);
      const d = vers((W - q.police.widthOfTextAtSize(q.t, q.k)) / 2, y + q.k * 0.24);
      page.drawText(q.t, { x: d.x, y: d.y, size: q.k, font: q.police, color: L.rgb(0, 0, 0), rotate: angle });
    }
    return lignes[0].t;
  }
  // liste : [{ tx, b64, etiquette?: { grand, petit } }] dans l'ordre de la sélection.
  // → { ok, octets (Uint8Array), pages, inclus: [{ tx, pages }], illisibles: [tx] } · { ok: false, code, illisibles }
  globalThis.__vrmAssemblerPdf = async (liste) => {
    const L = globalThis.PDFLib;
    if (!L || typeof L.PDFDocument !== 'function' && typeof L.PDFDocument !== 'object') return { ok: false, code: 'bibliotheque', illisibles: [] };
    const out = await L.PDFDocument.create();
    const inclus = [], illisibles = []; let gras = null, maigre = null;
    for (const x of Array.isArray(liste) ? liste : []) {
      const tx = String((x && x.tx) || '');
      try {
        const b64 = String((x && x.b64) || '');
        if (!b64.startsWith('JVBERi0') || b64.length * 0.75 > OCTETS_MAX) { illisibles.push(tx); continue; }
        const src = await L.PDFDocument.load(versOctets(b64), { updateMetadata: false });
        const n = src.getPageCount();
        if (n < 1 || n > PAGES_MAX) { illisibles.push(tx); continue; }
        const pages = await out.copyPages(src, src.getPageIndices());
        for (const p of pages) out.addPage(p);
        let ecrit = '';
        if (x.etiquette && (x.etiquette.grand || Array.isArray(x.etiquette.lignes))) { try { gras = gras || await out.embedFont(L.StandardFonts.HelveticaBold); maigre = maigre || await out.embedFont(L.StandardFonts.Helvetica); ecrit = ecrireEnHaut(L, pages[0], gras, maigre, x.etiquette); } catch (_) { ecrit = ''; } }
        inclus.push({ tx, pages: pages.length, ecrit });
      } catch (_) { illisibles.push(tx); }
    }
    if (!inclus.length) return { ok: false, code: 'illisibles', illisibles };
    try { out.setTitle(`Bordereaux VRM (${inclus.length})`); out.setCreator('VRM'); out.setProducer('VRM'); } catch (_) {}
    uneFace(L, out);
    const octets = await out.save();
    return { ok: true, octets, pages: out.getPageCount(), inclus, illisibles };
  };
  globalThis.__vrmAssemblerPdfV = 4;
})();
