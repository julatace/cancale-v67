// ════════════════════════════════════════════════════════════════════════════
//  LE GUIDE PHOTO EN DIRECT (22 déc. 2026, décision de Julien) — après chaque photo, AU PLUS UNE phrase, jamais bloquante.
//  Mesures LOCALES et gratuites sur une copie réduite (aucun réseau) : netteté (variance du laplacien), lumière (luminance
//  moyenne), cadrage (l'article touche-t-il les bords ?) ; puis ce qui MANQUE à l'ensemble (l'étiquette, le dos ou la semelle selon
//  la catégorie). Les phrases passent par tr() (clés `na.guide.*`) : la langue du vendeur. L'original n'est jamais touché.
// ════════════════════════════════════════════════════════════════════════════
export const SEUILS_GUIDE = Object.freeze({ flou: 60, sombre: 55, bord: 0.35 });

// `px` : { data: Uint8ClampedArray RGBA, width, height } (une copie de ~128 px). Rend { nettete, lumiere, coupe }.
export function mesurerPhoto(px) {
  const { data, width: w, height: h } = px || {};
  if (!data || !(w > 2) || !(h > 2)) return null;
  const g = new Float32Array(w * h);
  let somme = 0;
  for (let i = 0; i < w * h; i++) { const v = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]; g[i] = v; somme += v; }
  const lumiere = somme / (w * h);
  let n = 0, m = 0, m2 = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
    n++; const d = l - m; m += d / n; m2 += d * (l - m);
  }
  const nettete = n > 1 ? m2 / (n - 1) : 0;
  // Le fond = la couleur médiane des coins ; « coupé » si une grande part d'un bord n'est PAS du fond.
  const coin = (x, y) => g[y * w + x]; const fond = [coin(0, 0), coin(w - 1, 0), coin(0, h - 1), coin(w - 1, h - 1)].sort((a, b) => a - b)[1];
  const partBord = (pts) => pts.filter((v) => Math.abs(v - fond) > 28).length / pts.length;
  const haut = [], bas = [], gauche = [], droite = [];
  for (let x = 0; x < w; x++) { haut.push(g[x]); bas.push(g[(h - 1) * w + x]); }
  for (let y = 0; y < h; y++) { gauche.push(g[y * w]); droite.push(g[y * w + w - 1]); }
  const coupe = Math.max(partBord(haut), partBord(bas), partBord(gauche), partBord(droite));
  return { nettete, lumiere, coupe };
}

// Le type d'article ⇒ la vue qui doit exister : chaussures ⇒ la semelle ; vêtement du haut / bas ⇒ le dos.
export function vueAttendue(categorie) {
  const c = String(categorie || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/chaussure|basket|sneaker|botte|sandale|escarpin|mocassin|shoe|zapat|scarpe|schuh/.test(c)) return 'semelle';
  if (/veste|manteau|pull|sweat|t-shirt|chemise|robe|jean|pantalon|short|jupe|haut|top|gilet|blouson|jacket|coat|hoodie/.test(c)) return 'dos';
  return '';
}

// LA phrase (une clé `na.guide.*`, ou null). `mesure` : celle de la DERNIÈRE photo ; `ensemble` : { nPhotos, etiquetteLue (bool|null),
// categorie, vues: { dos?: bool, semelle?: bool } } — `null`/inconnu ne déclenche jamais un « il manque ».
export function conseilPhoto(mesure, ensemble = {}) {
  if (mesure) {
    if (mesure.nettete < SEUILS_GUIDE.flou) return 'na.guide.flou';
    if (mesure.lumiere < SEUILS_GUIDE.sombre) return 'na.guide.sombre';
    if (mesure.coupe > SEUILS_GUIDE.bord) return 'na.guide.coupe';
  }
  const n = Number(ensemble.nPhotos) || 0;
  if (n >= 2 && ensemble.etiquetteLue === false) return 'na.guide.etiquette';
  const vue = vueAttendue(ensemble.categorie);
  if (n >= 3 && vue && ensemble.vues && ensemble.vues[vue] === false) return vue === 'semelle' ? 'na.guide.semelle' : 'na.guide.dos';
  return null;
}

// Navigateur : une copie de 128 px de la photo (aucun envoi).
export async function mesurerImage(src, doc = (typeof document !== 'undefined' ? document : null)) {
  if (!doc || !src) return null;
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    const k = 128 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const w = Math.max(3, Math.round((img.naturalWidth || img.width) * k)), h = Math.max(3, Math.round((img.naturalHeight || img.height) * k));
    const c = doc.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    return mesurerPhoto(x.getImageData(0, 0, w, h));
  } catch (_) { return null; }
}
