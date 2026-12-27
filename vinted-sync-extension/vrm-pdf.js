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
  if (globalThis.__vrmAssemblerPdf && globalThis.__vrmAssemblerPdfV === 3) return;   // 2 (22 déc.) : une seule face ; 3 (26 déc.) : SON texte en haut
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
  function ecrireEnHaut(L, page, gras, maigre, e) {
    const grand = lisible(gras, e && e.grand), petit = lisible(maigre, e && e.petit);
    if (!grand) return '';
    const c = page.getCropBox(), rot = ((page.getRotation().angle % 360) + 360) % 360, couche = rot === 90 || rot === 270;
    const W = couche ? c.height : c.width, H = couche ? c.width : c.height, marge = Math.min(14, W * 0.05), etroit = W < 330;
    const g = auMot(gras, grand, W - 2 * marge, etroit ? 13 : 17, etroit ? 8 : 10), p = petit ? auMot(maigre, petit, W - 2 * marge, etroit ? 8 : 9.5, 7) : null;
    const haut = etroit ? 7 : 16;                                 // hors de la marge non imprimable d'une A4
    const bande = haut + g.k + (p ? p.k + 3 : 0) + 4, s = (H - bande) / H;
    if (!(s > 0.85)) return '';                                   // une page minuscule : mieux vaut sans texte qu'un code trop petit
    // Le repère AFFICHÉ (x vers la droite, y vers le haut, origine en bas à gauche) → celui de la page, tourné par /Rotate.
    const vers = (x, y) => (rot === 90 ? { x: c.x + W0(y), y: c.y + x } : rot === 180 ? { x: c.x + c.width - x, y: c.y + c.height - y } : rot === 270 ? { x: c.x + y, y: c.y + c.height - x } : { x: c.x + x, y: c.y + y });
    function W0(y) { return c.width - y; }
    const o = vers(W * (1 - s) / 2, 0), b = vers(0, 0);           // le coin bas gauche affiché : où il va, où il était
    page.scaleContent(s, s);
    page.translateContent(o.x - s * b.x, o.y - s * b.y);
    page.contentStream = undefined;                              // pdf-lib garderait le flux DÉJÀ réduit : ce qui suit s'écrit dans un neuf, à l'échelle 1
    const angle = L.degrees(rot), a = vers(0, H - bande), z = vers(W, H);
    page.drawRectangle({ x: Math.min(a.x, z.x), y: Math.min(a.y, z.y), width: Math.abs(a.x - z.x), height: Math.abs(a.y - z.y), color: L.rgb(1, 1, 1) });
    const ligne = (police, x, y, q) => { const d = vers(x, y); page.drawText(q.t, { x: d.x, y: d.y, size: q.k, font: police, color: L.rgb(0, 0, 0), rotate: angle }); };
    ligne(gras, (W - gras.widthOfTextAtSize(g.t, g.k)) / 2, H - haut - g.k * 0.76, g);
    if (p) ligne(maigre, (W - maigre.widthOfTextAtSize(p.t, p.k)) / 2, H - haut - g.k - 3 - p.k * 0.76, p);
    return g.t;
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
        if (x.etiquette && x.etiquette.grand) { try { gras = gras || await out.embedFont(L.StandardFonts.HelveticaBold); maigre = maigre || await out.embedFont(L.StandardFonts.Helvetica); ecrit = ecrireEnHaut(L, pages[0], gras, maigre, x.etiquette); } catch (_) { ecrit = ''; } }
        inclus.push({ tx, pages: pages.length, ecrit });
      } catch (_) { illisibles.push(tx); }
    }
    if (!inclus.length) return { ok: false, code: 'illisibles', illisibles };
    try { out.setTitle(`Bordereaux VRM (${inclus.length})`); out.setCreator('VRM'); out.setProducer('VRM'); } catch (_) {}
    uneFace(L, out);
    const octets = await out.save();
    return { ok: true, octets, pages: out.getPageCount(), inclus, illisibles };
  };
  globalThis.__vrmAssemblerPdfV = 3;
})();
