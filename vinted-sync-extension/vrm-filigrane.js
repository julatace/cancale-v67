// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « FILIGRANE DES PHOTOS » DANS LE PANNEAU (30 déc., v18-filigrane — Julien : « la possibilité d'ajouter un filigrane sur
//  les photos dans l'extension »). Paramètres → Ce compte → Filigrane des photos : SON texte et/ou SON logo, la place, la
//  taille, l'opacité, la couleur ; l'aperçu se redessine à chaque geste avec LA règle de l'envoi (<filigrane-visible-regle>,
//  copie de src/filigraneVisible.js). Éteint par défaut ; un réglage par compte vendeur, rangé dans `vrm_reglages_auto`
//  (synchronisé) par le fond (`reglageAuto`, comparer-et-échanger, relu). Rien n'est envoyé à un site, aucun serveur ne
//  touche une photo, aucune IA. Le même filigrane sur toutes les photos (jamais de hasard, CLAUDE.md §3).
//  Textes : FG_MOTS ci-dessous (5 langues), posés dans U.MOTS sous `fg9_*` ; le titre et la phrase de la rangée vivent dans vrm-ui.js.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_FILIGRANE) return;
  const U = globalThis.VRM_UI; if (!U) return; const esc = U.esc;
// <filigrane-visible-regle> — COPIE de src/filigraneVisible.js (node scripts/audit-filigrane-visible.cjs --recopie). Ne pas modifier ici.
var __fvRegle = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/filigraneVisible.js
  var filigraneVisible_exports = {};
  __export(filigraneVisible_exports, {
    FV_BORNES: () => FV_BORNES,
    FV_CLE: () => FV_CLE,
    FV_COULEURS: () => FV_COULEURS,
    FV_DEFAUT: () => FV_DEFAUT,
    FV_LOGO_COTE: () => FV_LOGO_COTE,
    FV_LOGO_MAX: () => FV_LOGO_MAX,
    FV_POLICE: () => FV_POLICE,
    FV_POSITIONS: () => FV_POSITIONS,
    FV_SEUIL_DEJA: () => FV_SEUIL_DEJA,
    FV_TEXTE_MAX: () => FV_TEXTE_MAX,
    fvCorrelation: () => fvCorrelation,
    fvDe: () => fvDe,
    fvDessiner: () => fvDessiner,
    fvDisposition: () => fvDisposition,
    fvNormalise: () => fvNormalise,
    fvPoser: () => fvPoser,
    fvPoserSurToile: () => fvPoserSurToile,
    fvPreparer: () => fvPreparer,
    fvRayon: () => fvRayon,
    fvSignature: () => fvSignature,
    fvVisible: () => fvVisible,
    fvZone: () => fvZone
  });
  var FV_CLE = "vrm_filigrane_visible";
  var FV_POSITIONS = Object.freeze(["haut-gauche", "haut-droite", "centre", "bas-gauche", "bas-droite"]);
  var FV_COULEURS = Object.freeze({ blanc: "#FFFFFF", noir: "#111111" });
  var FV_BORNES = Object.freeze({ opacite: [20, 100], taille: [4, 30] });
  var FV_TEXTE_MAX = 40;
  var FV_LOGO_MAX = 6e4;
  var FV_LOGO_COTE = 256;
  var FV_DEFAUT = Object.freeze({ actif: false, texte: "", logo: "", position: "bas-droite", opacite: 70, taille: 10, couleur: "blanc" });
  var FV_POLICE = ["700 {px}px system-ui", "-apple-system", '"Segoe UI"', "Roboto", "Helvetica", "Arial", "sans-serif"].join(", ");
  var FV_SEUIL_DEJA = 0.4;
  var str = (v) => String(v == null ? "" : v);
  var RE_LOGO = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  var borne = (v, [a, b], d) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d;
  };
  function fvNormalise(brut) {
    const o = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
    const texte = str(o.texte).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, FV_TEXTE_MAX);
    const logo = typeof o.logo === "string" && o.logo.length <= FV_LOGO_MAX && RE_LOGO.test(o.logo) ? o.logo : "";
    return {
      actif: o.actif === true,
      texte,
      logo,
      position: FV_POSITIONS.includes(o.position) ? o.position : FV_DEFAUT.position,
      opacite: borne(o.opacite, FV_BORNES.opacite, FV_DEFAUT.opacite),
      taille: borne(o.taille, FV_BORNES.taille, FV_DEFAUT.taille),
      couleur: Object.prototype.hasOwnProperty.call(FV_COULEURS, o.couleur) ? o.couleur : FV_DEFAUT.couleur
    };
  }
  function fvDe(regle, uid) {
    const c = regle && typeof regle === "object" && regle.comptes && typeof regle.comptes === "object" ? regle.comptes[str(uid)] : null;
    return fvNormalise(c);
  }
  function fvPoser(regle, uid, reglage, at = 0) {
    const u = str(uid).trim();
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(u)) return null;
    const comptes = {};
    const avant = regle && typeof regle === "object" && regle.comptes && typeof regle.comptes === "object" ? regle.comptes : {};
    for (const k of Object.keys(avant)) if (/^[A-Za-z0-9_-]{1,40}$/.test(k)) comptes[k] = Object.assign(fvNormalise(avant[k]), Number(avant[k] && avant[k].at) > 0 ? { at: Number(avant[k].at) } : {});
    comptes[u] = Object.assign(fvNormalise(reglage), Number(at) > 0 ? { at: Number(at) } : {});
    return { v: 1, comptes };
  }
  var fvVisible = (r) => !!(r && r.actif === true && (str(r.texte).trim() || str(r.logo)));
  var fvSignature = (r) => {
    const n = fvNormalise(r);
    return fvVisible(n) ? JSON.stringify([n.texte, n.logo.length, n.logo.slice(-48), n.position, n.opacite, n.taille, n.couleur]) : "";
  };
  function fvDisposition(W, H, reglage, { logoW = 0, logoH = 0, texteW100 = 0 } = {}) {
    const r = fvNormalise(reglage);
    const w0 = Math.max(1, Math.round(Number(W) || 0)), h0 = Math.max(1, Math.round(Number(H) || 0));
    const court = Math.min(w0, h0);
    const marge = Math.round(court * 0.035);
    let haut = Math.max(8, court * r.taille / 100);
    const avecLogo = !!(r.logo && logoW > 0 && logoH > 0), avecTexte = !!(r.texte && texteW100 > 0);
    if (!avecLogo && !avecTexte) return null;
    const mesure = (h) => {
      const px = h * 0.62, lw = avecLogo ? h * (logoW / logoH) : 0, tw = avecTexte ? texteW100 * px / 100 : 0, gap = avecLogo && avecTexte ? h * 0.28 : 0;
      return { px, lw, tw, gap, w: lw + gap + tw };
    };
    let m = mesure(haut);
    const place = w0 - 2 * marge;
    if (m.w > place) {
      haut = haut * place / m.w;
      m = mesure(haut);
    }
    const bw = m.w, bh = avecLogo ? haut : m.px * 1.25;
    const gauche = /gauche/.test(r.position), droite = /droite/.test(r.position), enHaut = /^haut/.test(r.position);
    const x = gauche ? marge : droite ? w0 - marge - bw : (w0 - bw) / 2;
    const y = r.position === "centre" ? (h0 - bh) / 2 : enHaut ? marge : h0 - marge - bh;
    const arr = (v) => Math.round(v * 100) / 100;
    return {
      x: arr(x),
      y: arr(y),
      w: arr(bw),
      h: arr(bh),
      marge,
      logo: avecLogo ? { x: arr(x), y: arr(y + (bh - haut) / 2), w: arr(m.lw), h: arr(haut) } : null,
      texte: avecTexte ? { x: arr(x + m.lw + m.gap), y: arr(y + bh / 2), px: Math.max(6, Math.round(m.px)), w: arr(m.tw) } : null,
      ombre: Math.max(1, Math.round(m.px * 0.1))
    };
  }
  function fvZone(d, W, H) {
    if (!d) return null;
    const p = d.ombre * 4 + 2;
    const x0 = Math.max(0, Math.floor(d.x - p)), y0 = Math.max(0, Math.floor(d.y - p));
    const x1 = Math.min(W, Math.ceil(d.x + d.w + p)), y1 = Math.min(H, Math.ceil(d.y + d.h + p));
    return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }
  function fvDessiner(ctx, W, H, reglage, { logo = null } = {}) {
    const r = fvNormalise(reglage);
    if (!ctx || !fvVisible(r)) return null;
    const lw = logo && r.logo ? Number(logo.width) || 0 : 0, lh = logo && r.logo ? Number(logo.height) || 0 : 0;
    let tw100 = 0;
    ctx.save();
    if (r.texte) {
      ctx.font = FV_POLICE.replace("{px}", "100");
      tw100 = ctx.measureText(r.texte).width || 0;
    }
    const d = fvDisposition(W, H, r, { logoW: lw, logoH: lh, texteW100: tw100 });
    if (!d) {
      ctx.restore();
      return null;
    }
    ctx.globalAlpha = r.opacite / 100;
    try {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    } catch (_) {
    }
    const sombre = r.couleur === "noir";
    ctx.shadowColor = sombre ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";
    ctx.shadowBlur = d.ombre * 2;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(0, Math.round(d.ombre / 2));
    if (d.logo) ctx.drawImage(logo, d.logo.x, d.logo.y, d.logo.w, d.logo.h);
    if (d.texte) {
      ctx.font = FV_POLICE.replace("{px}", String(d.texte.px));
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = FV_COULEURS[r.couleur];
      ctx.fillText(r.texte, d.texte.x, d.texte.y);
    }
    ctx.restore();
    return d;
  }
  var lum = (t, n) => {
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = i << 2;
      o[i] = 0.299 * t[k] + 0.587 * t[k + 1] + 0.114 * t[k + 2];
    }
    return o;
  };
  function passeHaut(v, w, h, r) {
    const W1 = w + 1, I = new Float64Array(W1 * (h + 1));
    for (let y = 0; y < h; y++) {
      let ligne = 0;
      for (let x = 0; x < w; x++) {
        ligne += v[y * w + x];
        I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + ligne;
      }
    }
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const somme = I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0];
        o[y * w + x] = v[y * w + x] - somme / ((y1 - y0) * (x1 - x0));
      }
    }
    return o;
  }
  function fvCorrelation(obs, motif, w = 0, h = 0, rayon = 0) {
    const n = Math.min(obs ? obs.length : 0, motif ? motif.length : 0) >> 2;
    if (n < 16) return 0;
    let A = lum(obs, n), B = lum(motif, n);
    if (w > 0 && h > 0 && w * h === n && rayon > 0) {
      A = passeHaut(A, w, h, rayon);
      B = passeHaut(B, w, h, rayon);
    }
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let i = 0; i < n; i++) {
      const a = A[i], b = B[i];
      sa += a;
      sb += b;
      saa += a * a;
      sbb += b * b;
      sab += a * b;
    }
    const va = saa - sa * sa / n, vb = sbb - sb * sb / n;
    if (!(va > 1e-6) || !(vb > 1e-6)) return 0;
    return (sab - sa * sb / n) / Math.sqrt(va * vb);
  }
  var fvRayon = (d) => d ? Math.max(2, Math.round((d.texte ? d.texte.px : d.h) * 0.22)) : 2;
  async function fvPreparer(reglage) {
    const r = fvNormalise(reglage);
    if (!fvVisible(r)) return null;
    let logo = null, logoKo = false;
    if (r.logo) {
      try {
        const b = await (await fetch(r.logo)).blob();
        logo = await createImageBitmap(b);
      } catch (_) {
        logo = null;
        logoKo = true;
      }
    }
    const eff = logo ? r : Object.assign({}, r, { logo: "" });
    if (!fvVisible(eff)) return null;
    return { r: eff, logo, logoKo, signature: fvSignature(eff) };
  }
  function fvPoserSurToile(ctx, W, H, prep, { verifier = true } = {}) {
    if (!ctx || !prep || !fvVisible(prep.r)) return { pose: false };
    let score = null;
    if (verifier && typeof OffscreenCanvas === "function") {
      try {
        const m = new OffscreenCanvas(W, H), mx = m.getContext("2d");
        mx.fillStyle = "rgb(128,128,128)";
        mx.fillRect(0, 0, W, H);
        const d2 = fvDessiner(mx, W, H, prep.r, { logo: prep.logo });
        const z = fvZone(d2, W, H);
        if (z) {
          score = fvCorrelation(ctx.getImageData(z.x, z.y, z.w, z.h).data, mx.getImageData(z.x, z.y, z.w, z.h).data, z.w, z.h, fvRayon(d2));
          if (score >= FV_SEUIL_DEJA) return { pose: false, deja: true, score: Math.round(score * 1e3) / 1e3 };
        }
      } catch (_) {
      }
    }
    const d = fvDessiner(ctx, W, H, prep.r, { logo: prep.logo });
    return d ? { pose: true, score: score == null ? null : Math.round(score * 1e3) / 1e3 } : { pose: false };
  }
  return __toCommonJS(filigraneVisible_exports);
})();
const FV = __fvRegle;
// </filigrane-visible-regle>
  const FG_MOTS = {
    sous: { fr: 'Ton nom ou ton logo sur chaque photo envoyée.', en: 'Your name or logo on every photo sent.', es: 'Tu nombre o tu logo en cada foto enviada.', it: 'Il tuo nome o logo su ogni foto inviata.', de: 'Dein Name oder Logo auf jedem gesendeten Foto.' },
    pourquoi: { fr: 'Pourquoi ?', en: 'Why?', es: '¿Por qué?', it: 'Perché?', de: 'Warum?' },
    pourquoi_t: { fr: 'Posé sur les photos qui partent : publier, republier, aperçu de l’atelier. Tes photos rangées ne changent jamais. Le même filigrane sur toutes les photos de ce compte, à la même place. Une annonce qui le porte déjà ne le reçoit pas deux fois. Tout se fait dans ton navigateur.', en: 'Added to the photos that go out: publishing, relisting, workshop preview. Your stored photos never change. The same watermark on every photo of this account, in the same place. A listing that already has it doesn’t get it twice. Everything happens in your browser.', es: 'Se pone en las fotos que salen: publicar, republicar, vista previa del taller. Tus fotos guardadas nunca cambian. La misma marca de agua en todas las fotos de esta cuenta, en el mismo sitio. Un anuncio que ya la lleva no la recibe dos veces. Todo ocurre en tu navegador.', it: 'Messa sulle foto che partono: pubblicare, ripubblicare, anteprima del laboratorio. Le foto salvate non cambiano mai. La stessa filigrana su tutte le foto di questo account, nello stesso punto. Un annuncio che la porta già non la riceve due volte. Tutto avviene nel tuo browser.', de: 'Auf die Fotos gesetzt, die rausgehen: Veröffentlichen, neu Einstellen, Vorschau der Werkstatt. Deine gespeicherten Fotos ändern sich nie. Dasselbe Wasserzeichen auf jedem Foto dieses Kontos, an derselben Stelle. Eine Anzeige, die es schon trägt, bekommt es nicht zweimal. Alles passiert in deinem Browser.' },
    activer: { fr: 'Ajouter le filigrane', en: 'Add the watermark', es: 'Añadir la marca de agua', it: 'Aggiungi la filigrana', de: 'Wasserzeichen hinzufügen' },
    apercu: { fr: 'Aperçu', en: 'Preview', es: 'Vista previa', it: 'Anteprima', de: 'Vorschau' },
    apercu_eteint: { fr: 'Éteint : les photos partent sans filigrane.', en: 'Off: photos go out without a watermark.', es: 'Apagada: las fotos salen sin marca de agua.', it: 'Spenta: le foto partono senza filigrana.', de: 'Aus: Fotos gehen ohne Wasserzeichen raus.' },
    texte: { fr: 'Texte', en: 'Text', es: 'Texto', it: 'Testo', de: 'Text' },
    texte_ex: { fr: 'Le nom de ta boutique', en: 'Your shop name', es: 'El nombre de tu tienda', it: 'Il nome del tuo negozio', de: 'Der Name deines Shops' },
    logo: { fr: 'Logo', en: 'Logo', es: 'Logo', it: 'Logo', de: 'Logo' },
    logo_choisir: { fr: 'Choisir un logo', en: 'Choose a logo', es: 'Elegir un logo', it: 'Scegli un logo', de: 'Logo wählen' },
    logo_changer: { fr: 'Changer', en: 'Change', es: 'Cambiar', it: 'Cambia', de: 'Ändern' },
    logo_retirer: { fr: 'Retirer', en: 'Remove', es: 'Quitar', it: 'Rimuovi', de: 'Entfernen' },
    logo_lourd: { fr: 'Logo trop lourd : choisis une image plus simple (PNG, JPEG ou WebP).', en: 'Logo too heavy: choose a simpler image (PNG, JPEG or WebP).', es: 'Logo demasiado pesado: elige una imagen más simple (PNG, JPEG o WebP).', it: 'Logo troppo pesante: scegli un’immagine più semplice (PNG, JPEG o WebP).', de: 'Logo zu groß: wähle ein einfacheres Bild (PNG, JPEG oder WebP).' },
    logo_illisible: { fr: 'Image illisible : choisis un PNG, un JPEG ou un WebP.', en: 'Unreadable image: choose a PNG, JPEG or WebP.', es: 'Imagen ilegible: elige un PNG, JPEG o WebP.', it: 'Immagine illeggibile: scegli un PNG, JPEG o WebP.', de: 'Bild nicht lesbar: wähle ein PNG, JPEG oder WebP.' },
    place: { fr: 'Place', en: 'Position', es: 'Posición', it: 'Posizione', de: 'Position' },
    'p_haut-gauche': { fr: 'En haut à gauche', en: 'Top left', es: 'Arriba a la izquierda', it: 'In alto a sinistra', de: 'Oben links' },
    'p_haut-droite': { fr: 'En haut à droite', en: 'Top right', es: 'Arriba a la derecha', it: 'In alto a destra', de: 'Oben rechts' },
    p_centre: { fr: 'Au centre', en: 'Centre', es: 'En el centro', it: 'Al centro', de: 'Mitte' },
    'p_bas-gauche': { fr: 'En bas à gauche', en: 'Bottom left', es: 'Abajo a la izquierda', it: 'In basso a sinistra', de: 'Unten links' },
    'p_bas-droite': { fr: 'En bas à droite', en: 'Bottom right', es: 'Abajo a la derecha', it: 'In basso a destra', de: 'Unten rechts' },
    taille: { fr: 'Taille', en: 'Size', es: 'Tamaño', it: 'Dimensione', de: 'Größe' },
    opacite: { fr: 'Opacité', en: 'Opacity', es: 'Opacidad', it: 'Opacità', de: 'Deckkraft' },
    pct: { fr: '{n} %', en: '{n}%', es: '{n} %', it: '{n}%', de: '{n} %' },
    couleur: { fr: 'Couleur', en: 'Colour', es: 'Color', it: 'Colore', de: 'Farbe' },
    c_blanc: { fr: 'Blanc', en: 'White', es: 'Blanco', it: 'Bianco', de: 'Weiß' },
    c_noir: { fr: 'Noir', en: 'Black', es: 'Negro', it: 'Nero', de: 'Schwarz' },
    enregistrer: { fr: 'Enregistrer', en: 'Save', es: 'Guardar', it: 'Salva', de: 'Speichern' },
    enregistre: { fr: 'Enregistré : les prochaines photos le portent.', en: 'Saved: the next photos carry it.', es: 'Guardado: las próximas fotos la llevan.', it: 'Salvato: le prossime foto la portano.', de: 'Gespeichert: die nächsten Fotos tragen es.' },
    enregistre_off: { fr: 'Enregistré : plus de filigrane sur les prochaines photos.', en: 'Saved: no more watermark on the next photos.', es: 'Guardado: ya no hay marca de agua en las próximas fotos.', it: 'Salvato: niente più filigrana sulle prossime foto.', de: 'Gespeichert: kein Wasserzeichen mehr auf den nächsten Fotos.' },
    ko: { fr: 'Pas enregistré : rien n’a changé. Réessaie.', en: 'Not saved: nothing changed. Try again.', es: 'No guardado: nada ha cambiado. Inténtalo de nuevo.', it: 'Non salvato: non è cambiato nulla. Riprova.', de: 'Nicht gespeichert: nichts hat sich geändert. Versuch es noch mal.' },
    vide: { fr: 'Écris un texte ou choisis un logo.', en: 'Write a text or choose a logo.', es: 'Escribe un texto o elige un logo.', it: 'Scrivi un testo o scegli un logo.', de: 'Schreib einen Text oder wähle ein Logo.' },
    lecture: { fr: 'Lecture du réglage…', en: 'Reading the setting…', es: 'Leyendo el ajuste…', it: 'Lettura dell’impostazione…', de: 'Einstellung wird gelesen…' },
    pas_su: { fr: 'Réglage pas lu : rien n’est montré à sa place.', en: 'Setting not read: nothing is shown in its place.', es: 'Ajuste no leído: no se muestra nada en su lugar.', it: 'Impostazione non letta: non viene mostrato nulla al suo posto.', de: 'Einstellung nicht gelesen: an ihrer Stelle wird nichts gezeigt.' },
    reessayer: { fr: 'Réessayer', en: 'Try again', es: 'Reintentar', it: 'Riprova', de: 'Erneut versuchen' },
    non_enregistre: { fr: 'Pas encore enregistré.', en: 'Not saved yet.', es: 'Aún no guardado.', it: 'Non ancora salvato.', de: 'Noch nicht gespeichert.' },
  };
  if (U.MOTS) for (const k of Object.keys(FG_MOTS)) if (!U.MOTS['fg9_' + k]) U.MOTS['fg9_' + k] = FG_MOTS[k];
  const T = (k, x) => U.T('fg9_' + k, x);
  const CSS = `
  .fg9 { --f: color-mix(in srgb, var(--n-encre) 12%, transparent); --f2: color-mix(in srgb, var(--n-encre) 22%, transparent); --acc: var(--vif, #5EC8CF); display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 18px 22px; padding: 8px 16px 28px; align-items: start; }
  .fg9 > header { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
  .fg9 > header p { margin: 0; flex: 1 1 220px; color: var(--n-encre-2); }
  .fg9 details { grid-column: 1 / -1; color: var(--n-encre-2); } .fg9 details summary { cursor: pointer; min-height: 32px; display: inline-flex; align-items: center; color: var(--n-encre); font-weight: 600; } .fg9 details p { margin: 4px 0 0; max-width: 62ch; }
  .fg9-ap { position: relative; border: 1px solid var(--f); border-radius: 12px; overflow: hidden; background: var(--f); aspect-ratio: 4 / 5; }
  .fg9-ap canvas { display: block; width: 100%; height: 100%; }
  .fg9-ap[data-eteint] canvas { opacity: .55; filter: saturate(.6); }
  .fg9-ap figcaption { position: absolute; left: 8px; right: 8px; bottom: 8px; padding: 6px 10px; border-radius: 8px; background: color-mix(in srgb, var(--n-fond, #0B0B0D) 78%, transparent); color: var(--n-encre); font-size: 12px; }
  .fg9-c { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  .fg9-c label, .fg9-c .fg9-l { display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 13px; }
  .fg9-c input[type="text"] { min-height: 44px; padding: 0 12px; border: 1px solid var(--f2); border-radius: 8px; background: transparent; color: var(--n-encre); font: inherit; font-weight: 400; }
  .fg9-c input[type="text"]:focus-visible, .fg9 button:focus-visible, .fg9 input[type="range"]:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
  .fg9-rg { display: flex; align-items: center; gap: 12px; } .fg9-rg input[type="range"] { flex: 1 1 auto; min-height: 44px; accent-color: var(--acc); } .fg9-rg output { min-width: 48px; text-align: right; font-variant-numeric: tabular-nums; font-weight: 400; }
  .fg9-s { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--f2); border-radius: 8px; overflow: hidden; align-self: flex-start; }
  .fg9-s button { min-height: 44px; min-width: 44px; padding: 0 14px; border: 0; border-left: 1px solid var(--f2); background: transparent; color: var(--n-encre); font: inherit; font-weight: 500; cursor: pointer; }
  .fg9-s button:first-child { border-left: 0; } .fg9-s button[aria-pressed="true"] { background: color-mix(in srgb, var(--acc) 22%, transparent); box-shadow: inset 0 -2px 0 var(--acc); }
  .fg9-pos { display: grid; grid-template-columns: repeat(3, 44px); grid-template-rows: repeat(3, 44px); gap: 4px; padding: 4px; border: 1px solid var(--f2); border-radius: 10px; align-self: flex-start; }
  .fg9-pos button { border: 0; border-radius: 8px; background: transparent; cursor: pointer; display: grid; place-items: center; color: var(--n-encre-2); }
  .fg9-pos button::after { content: ''; width: 10px; height: 10px; border-radius: 3px; background: currentColor; opacity: .45; }
  .fg9-pos button[aria-pressed="true"] { background: color-mix(in srgb, var(--acc) 22%, transparent); color: var(--acc); } .fg9-pos button[aria-pressed="true"]::after { opacity: 1; }
  .fg9-pos [data-fg9-pos="haut-gauche"] { grid-area: 1 / 1; } .fg9-pos [data-fg9-pos="haut-droite"] { grid-area: 1 / 3; } .fg9-pos [data-fg9-pos="centre"] { grid-area: 2 / 2; } .fg9-pos [data-fg9-pos="bas-gauche"] { grid-area: 3 / 1; } .fg9-pos [data-fg9-pos="bas-droite"] { grid-area: 3 / 3; }
  .fg9-logo { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .fg9-logo img { width: 44px; height: 44px; object-fit: contain; border: 1px solid var(--f); border-radius: 8px; background: var(--f); }
  .fg9 .fg9-b { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 14px; border: 1px solid var(--f2); border-radius: 8px; background: transparent; color: var(--n-encre); font: inherit; font-weight: 600; cursor: pointer; }
  .fg9 .fg9-plein { background: var(--acc); border-color: var(--acc); color: #0B0B0D; }
  .fg9 .fg9-b:disabled { opacity: .5; cursor: default; }
  .fg9-sw { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 4px; border: 0; background: transparent; color: var(--n-encre); font: inherit; font-weight: 600; cursor: pointer; }
  .fg9-sw i { position: relative; width: 44px; height: 26px; border-radius: 13px; background: var(--f2); flex: none; }
  .fg9-sw i::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.3); }
  .fg9-sw[aria-checked="true"] i { background: var(--acc); } .fg9-sw[aria-checked="true"] i::after { left: 21px; }
  .fg9-pied { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; } .fg9-pied p { margin: 0; color: var(--n-encre-2); } .fg9-pied p[data-fg9-dit="ko"] { color: var(--n-encre); font-weight: 600; }
  .fg9-c[aria-disabled="true"] > :not(.fg9-pied) { opacity: .5; pointer-events: none; }
  @media (prefers-reduced-motion: no-preference) { .fg9-sw i, .fg9-sw i::after, .fg9-ap canvas { transition: background-color .18s ease, left .18s ease, opacity .18s ease; } }
  @media (max-width: 760px) { .fg9 { grid-template-columns: minmax(0, 1fr); } .fg9-ap { max-width: 320px; } }`;
  // L'échantillon quand aucune photo d'annonce n'est là : un fond neutre et une forme de chaussure (dessinés, rien de lu).
  function echantillon(cx, W, H) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d9dadc'); g.addColorStop(1, '#a9abaf'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(W / 2, H * 0.56); cx.fillStyle = '#f4f4f5'; cx.strokeStyle = '#6e6e76'; cx.lineWidth = W * 0.008;
    cx.beginPath(); cx.moveTo(-W * 0.36, H * 0.06); cx.quadraticCurveTo(-W * 0.36, -H * 0.12, -W * 0.18, -H * 0.12); cx.lineTo(W * 0.02, -H * 0.14); cx.quadraticCurveTo(W * 0.14, -H * 0.02, W * 0.34, H * 0.0); cx.quadraticCurveTo(W * 0.4, H * 0.03, W * 0.38, H * 0.08); cx.lineTo(-W * 0.36, H * 0.08); cx.closePath(); cx.fill(); cx.stroke();
    cx.fillStyle = '#3d4b5b'; cx.fillRect(-W * 0.37, H * 0.07, W * 0.76, H * 0.025); cx.restore();
  }
  // Réduire un logo choisi à FV_LOGO_COTE px au plus, en `data:` léger (PNG d'abord, WebP sinon) ; rend '' si trop lourd.
  function reduireLogo(fichier) {
    return new Promise((ok) => {
      if (!fichier || !/^image\/(png|jpeg|webp)$/.test(fichier.type) || fichier.size > 8e6) { ok(null); return; }
      createImageBitmap(fichier).then((bm) => {
        for (const cote of [FV.FV_LOGO_COTE, 180, 128]) {
          const k = Math.min(1, cote / Math.max(bm.width, bm.height)), w = Math.max(1, Math.round(bm.width * k)), h = Math.max(1, Math.round(bm.height * k));
          const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, w, h);
          for (const u of [c.toDataURL('image/png'), c.toDataURL('image/webp', 0.9)]) if (u.length <= FV.FV_LOGO_MAX && FV.fvNormalise({ logo: u }).logo === u) { try { bm.close(); } catch (_) {} ok(u); return; }
        }
        try { bm.close(); } catch (_) {} ok('');
      }, () => ok(null));
    });
  }
  function creer({ demander, rendre, compte, photo }) {
    let v, b = null, dit = null, vol = false, logoBm = null, logoDe = '', photoImg = null, photoDe = '';
    const dem = (m, cb) => demander(Object.assign({ from: 'vrm-badge' }, m), cb);
    const uidIci = () => String((compte && compte() && compte().id) || '');
    let enCours = false, pourLu = null;
    // Lu une fois par compte : un autre compte dans l'onglet ⇒ relu ; « pas su » ⇒ relu seulement sur « Réessayer ».
    // 1er janv. (v21) : « une fois » se juge sur le compte DEMANDÉ. Jugé sur le compte RÉPONDU, une réponse pour un autre compte (il vient
    //    d'en changer, la liste du panneau est encore l'ancienne) relançait la lecture au rendu suivant, et le rendu la lecture : 50 fois par
    //    seconde. Cette réponse-là n'est pas montrée (ce n'est pas SON réglage) : « pas su », et relue dès que le panneau connaît le compte.
    function charger(force) {
      if (enCours) return;
      if (!force && v && (!uidIci() || pourLu === uidIci() || (!v.ko && v.uid === uidIci()))) return;
      const pour = uidIci();
      enCours = true; v = undefined; pourLu = pour;
      dem({ action: 'filigraneVisibleLire' }, (r) => { enCours = false; v = r && r.ok && (!pour || String(r.uid) === pour) ? { uid: String(r.uid), reglage: FV.fvNormalise(r.reglage) } : { ko: true, uid: uidIci() }; b = v.ko ? null : Object.assign({}, v.reglage); rendre(); });
    }
    const change = () => !!(b && v && !v.ko && JSON.stringify(FV.fvNormalise(b)) !== JSON.stringify(v.reglage));
    // L'aperçu : la photo (celle d'une annonce de ce compte, sinon l'échantillon) puis LE geste de l'envoi.
    function dessiner(R) {
      const cv = R.querySelector('[data-fg9-toile]'); if (!cv || !b) return;
      const W = cv.width, H = cv.height, cx = cv.getContext('2d'); if (!cx) return;
      cx.clearRect(0, 0, W, H);
      if (photoImg && photoImg.complete && photoImg.naturalWidth) { const k = Math.max(W / photoImg.naturalWidth, H / photoImg.naturalHeight), w = photoImg.naturalWidth * k, h = photoImg.naturalHeight * k; cx.drawImage(photoImg, (W - w) / 2, (H - h) / 2, w, h); }
      else echantillon(cx, W, H);
      const r = FV.fvNormalise(Object.assign({}, b, { actif: true }));
      const avecLogo = r.logo && logoBm && logoDe === r.logo;
      FV.fvDessiner(cx, W, H, avecLogo ? r : Object.assign({}, r, { logo: '' }), { logo: avecLogo ? logoBm : null });
      const fig = R.querySelector('[data-fg9-ap]'); if (fig) fig.toggleAttribute('data-eteint', !b.actif);
      const cap = R.querySelector('[data-fg9-ap] figcaption'); if (cap) cap.hidden = !!b.actif;
    }
    function preparerImages(R) {
      const l = b && b.logo;
      if (l && logoDe !== l) { logoDe = l; logoBm = null; fetch(l).then((x) => x.blob()).then((x) => createImageBitmap(x)).then((bm) => { if (logoDe === l) { logoBm = bm; dessiner(R); } }, () => {}); }
      const u = typeof photo === 'function' ? String(photo() || '') : '';
      if (/^https:\/\/images\d*\.vinted\.net\//.test(u) && photoDe !== u) { photoDe = u; photoImg = new Image(); photoImg.decoding = 'async'; photoImg.referrerPolicy = 'no-referrer'; photoImg.onload = () => dessiner(R); photoImg.src = u; }
    }
    function html() {
      charger(false);
      let c;
      if (v === undefined) c = `<p role="status">${esc(T('lecture'))}</p>`;
      else if (v.ko) c = `<p role="status" data-fg9-ko>— ${esc(T('pas_su'))}</p><div><button type="button" class="fg9-b" data-fg9-relire>${esc(T('reessayer'))}</button></div>`;
      else {
        const r = b, nom = (compte && compte() && compte().nom) || '';
        const seg = (attr, k, opts) => `<div class="fg9-s" role="group" aria-label="${esc(T(k))}">${opts.map(([val, lib]) => `<button type="button" ${attr}="${val}" aria-pressed="${String(r[k] === val)}">${esc(T(lib))}</button>`).join('')}</div>`;
        c = `<header><button type="button" class="fg9-sw" role="switch" aria-checked="${String(r.actif)}" data-fg9-actif><i aria-hidden="true"></i><span>${esc(T('activer'))}</span></button><p>${esc(T('sous'))}</p></header>
          <details><summary>${esc(T('pourquoi'))}</summary><p>${esc(T('pourquoi_t'))}</p></details>
          <figure class="fg9-ap" data-fg9-ap${r.actif ? '' : ' data-eteint'} aria-label="${esc(T('apercu'))}"><canvas data-fg9-toile width="480" height="600" role="img" aria-label="${esc(T('apercu'))}"></canvas><figcaption${r.actif ? ' hidden' : ''}>${esc(T('apercu_eteint'))}</figcaption></figure>
          <div class="fg9-c" aria-disabled="${String(!r.actif)}">
            <label>${esc(T('texte'))}<input type="text" data-fg9-texte maxlength="${FV.FV_TEXTE_MAX}" value="${esc(r.texte)}" placeholder="${esc(nom || T('texte_ex'))}" autocomplete="off" spellcheck="false"></label>
            <div class="fg9-l">${esc(T('logo'))}<div class="fg9-logo">${r.logo ? `<img src="${esc(r.logo)}" alt="" data-fg9-logo-vu>` : ''}<button type="button" class="fg9-b" data-fg9-logo-choisir>${esc(T(r.logo ? 'logo_changer' : 'logo_choisir'))}</button>${r.logo ? `<button type="button" class="fg9-b" data-fg9-logo-retirer>${esc(T('logo_retirer'))}</button>` : ''}<input type="file" accept="image/png,image/jpeg,image/webp" data-fg9-logo-fichier hidden></div></div>
            <div class="fg9-l">${esc(T('place'))}<div class="fg9-pos" role="group" aria-label="${esc(T('place'))}">${FV.FV_POSITIONS.map((p) => `<button type="button" data-fg9-pos="${p}" aria-pressed="${String(r.position === p)}" aria-label="${esc(T('p_' + p))}" title="${esc(T('p_' + p))}"></button>`).join('')}</div></div>
            <label>${esc(T('taille'))}<span class="fg9-rg"><input type="range" data-fg9-taille min="${FV.FV_BORNES.taille[0]}" max="${FV.FV_BORNES.taille[1]}" step="1" value="${r.taille}"><output data-fg9-taille-v>${esc(T('pct', { n: r.taille }))}</output></span></label>
            <label>${esc(T('opacite'))}<span class="fg9-rg"><input type="range" data-fg9-opacite min="${FV.FV_BORNES.opacite[0]}" max="${FV.FV_BORNES.opacite[1]}" step="5" value="${r.opacite}"><output data-fg9-opacite-v>${esc(T('pct', { n: r.opacite }))}</output></span></label>
            <div class="fg9-l">${esc(T('couleur'))}${seg('data-fg9-couleur', 'couleur', [['blanc', 'c_blanc'], ['noir', 'c_noir']])}</div>
            <div class="fg9-pied"><button type="button" class="fg9-b fg9-plein" data-fg9-enregistrer${vol || !change() ? ' disabled' : ''}>${esc(T('enregistrer'))}</button><p role="status" data-fg9-dit="${dit ? (dit.ok ? 'ok' : 'ko') : ''}">${esc(dit ? dit.texte : change() ? T('non_enregistre') : '')}</p></div>
          </div>`;
      }
      return `<style data-vrm-filigrane-css>${CSS}</style><h3 hidden>${esc(U.T('fg9_titre'))}</h3><section class="fg9" data-fg9-page="${v === undefined ? 'lecture' : v.ko ? 'pas-su' : 'lu'}" data-fg9-actif-lu="${v && !v.ko ? String(v.reglage.actif) : ''}">${c}</section>`;
    }
    function lier(R) {
      const E = R.querySelector('[data-fg9-page]'); if (!E || E.__lie) return; E.__lie = true;
      const sur = (s, f, ev = 'click') => E.querySelectorAll(s).forEach((x) => x.addEventListener(ev, () => f(x)));
      const majPied = () => { const e = E.querySelector('[data-fg9-enregistrer]'); if (e) e.disabled = vol || !change(); const p = E.querySelector('[data-fg9-dit]'); if (p && !dit) p.textContent = change() ? T('non_enregistre') : ''; };
      const vif = () => { dit = null; dessiner(E); majPied(); };
      sur('[data-fg9-relire]', () => { charger(true); rendre(); });
      if (!b) return;
      preparerImages(E); dessiner(E);
      sur('[data-fg9-actif]', () => { b.actif = !b.actif; dit = null; rendre(); });
      sur('[data-fg9-texte]', (i) => { b.texte = i.value.slice(0, FV.FV_TEXTE_MAX); vif(); }, 'input');
      sur('[data-fg9-pos]', (x) => { b.position = x.getAttribute('data-fg9-pos'); E.querySelectorAll('[data-fg9-pos]').forEach((y) => y.setAttribute('aria-pressed', String(y === x))); vif(); });
      sur('[data-fg9-couleur]', (x) => { b.couleur = x.getAttribute('data-fg9-couleur'); E.querySelectorAll('[data-fg9-couleur]').forEach((y) => y.setAttribute('aria-pressed', String(y === x))); vif(); });
      for (const k of ['taille', 'opacite']) sur(`[data-fg9-${k}]`, (i) => { b[k] = Number(i.value); const o = E.querySelector(`[data-fg9-${k}-v]`); if (o) o.textContent = T('pct', { n: b[k] }); vif(); }, 'input');
      const fich = E.querySelector('[data-fg9-logo-fichier]');
      sur('[data-fg9-logo-choisir]', () => { if (fich) fich.click(); });
      if (fich) fich.addEventListener('change', () => { const f = fich.files && fich.files[0]; if (!f) return; reduireLogo(f).then((u) => { if (u) { b.logo = u; dit = null; } else dit = { ok: false, texte: T(u === '' ? 'logo_lourd' : 'logo_illisible') }; rendre(); }); });
      sur('[data-fg9-logo-retirer]', () => { b.logo = ''; dit = null; rendre(); });
      sur('[data-fg9-enregistrer]', () => {
        if (vol || !change()) return;
        const r = FV.fvNormalise(b);
        if (r.actif && !FV.fvVisible(r)) { dit = { ok: false, texte: T('vide') }; rendre(); return; }
        vol = true; dit = null; rendre();
        dem({ action: 'reglageAuto', cle: FV.FV_CLE, valeur: { uid: v.uid, reglage: r } }, (x) => {
          vol = false;
          if (x && x.ok && x.relu !== false) { v = { uid: v.uid, reglage: FV.fvDe(x.valeur, v.uid) }; b = Object.assign({}, v.reglage); dit = { ok: true, texte: T(v.reglage.actif ? 'enregistre' : 'enregistre_off') }; }
          else dit = { ok: false, texte: (x && x.raison) || T('ko') };
          rendre();
        });
      });
    }
    return { html, lier };
  }
  globalThis.VRM_FILIGRANE = Object.freeze({ creer });
})();
