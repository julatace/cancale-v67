// ════════════════════════════════════════════════════════════════════════════
//  PHOTO PREUVE À L'EMBALLAGE (9 déc., validé par Julien : « Photo preuve à l'emballage »)
//  Une ou DEUX photos de la paire dans son colis, prises au téléphone, rangées avec CETTE
//  vente et datées. Si l'acheteur dit « pas conforme » ou « abîmée », la preuve est là ;
//  l'assistant litige la montre par `photosPreuveDe(vente)`.
//
//  CE N'EST PAS UNE ÉTAPE (§3 : « Préparer mes colis », « Je dépose », la tournée et « Emballer »
//  sont retirés) : un geste FACULTATIF d'un toucher, jamais une carte de reproche, jamais bloquant.
//
//  OÙ ELLES VIVENT : le mécanisme de la photo du carton (src/photoCarton.js), étendu à deux
//  photos. Photo 1 = `colis_photo_{site}_{identité}` (la ligne d'origine, lue par les Litiges
//  depuis le 10 nov.), photo 2 = `colis_photo2_{site}_{identité}`. Une ligne `app_data` par
//  photo, écrite avec `withOwner` (RLS 021 : un vendeur ne lit et n'écrit que SES lignes) :
//  privée à son compte, jamais publique, jamais dans le dépôt, jamais envoyée à une plateforme.
//  Compressée dans le navigateur (JPEG, 1280 px, ≤ 480 Ko de data URL). Aucune migration.
//
//  L'IDENTITÉ (§5, jamais un titre, jamais une ressemblance) :
//    Vinted : le n° de transaction · Vestiaire : l'id de la vente · Leboncoin : le n° de
//    transaction · eBay : le n° de commande. Sans identité, rien n'est proposé ni écrit.
// ════════════════════════════════════════════════════════════════════════════
import { idPhotoCarton, photoCartonDe, aPhotoCarton, ecrirePhotoCarton, compresserPhotoCarton, venteDuColis } from './photoCarton.js';

export const MAX_PHOTOS_PREUVE = 2;
const RANGS = [1, 2];
const SITES_CONNUS = new Set(['vinted', 'vestiaire', 'leboncoin', 'ebay']);
const ALIAS = { v: 'vinted', vc: 'vestiaire', lbc: 'leboncoin', eb: 'ebay' };
const net = (x) => (x == null ? '' : String(x).trim());

// L'identité d'une vente, quelle que soit sa forme : { site, tx } · une vente Vinted brute
// (`transaction_id`) · un colis de l'écran Colis (`venteDuColis`) · une rangée de Ventes
// (`preuve: { site, tx }`). null si aucune identité certaine.
export function identitePreuve(vente) {
  if (!vente || typeof vente !== 'object') return null;
  if (vente.preuve && typeof vente.preuve === 'object') return identitePreuve(vente.preuve);
  const brut = net(vente.site).toLowerCase();
  const site = ALIAS[brut] || brut;
  if (vente.tx != null && net(vente.tx)) {
    const s = site || 'vinted';
    return SITES_CONNUS.has(s) && idPhotoCarton(s, vente.tx) ? { site: s, tx: net(vente.tx), num: net(vente.num) } : null;
  }
  if (vente.transaction_id != null && net(vente.transaction_id) && (!site || site === 'vinted')) return { site: 'vinted', tx: net(vente.transaction_id), num: net(vente.num) };
  const c = venteDuColis(vente);
  return c ? { ...c, num: net(vente.num) } : null;
}

// LES PHOTOS D'UNE VENTE, pour l'assistant litige (et la fiche) :
//   → Promise< [{ src, at, rang }] >  les photos trouvées (data URL JPEG, date ISO), la plus ancienne d'abord ;
//                                     [] = les DEUX lectures ont répondu : aucune photo pour cette vente.
//   → Promise< null >                 PAS SU (base injoignable, session absente, aucune identité lisible
//                                     n'a répondu) — « pas su » ne vaut pas « aucune » (§5).
//   Une photo lue est un fait : si l'une des deux lectures échoue, celles qui ont répondu sont rendues
//   (la liste porte alors `incomplet: true`, jamais énumérée).
export async function photosPreuveDe(vente) {
  const id = identitePreuve(vente);
  if (!id) return [];
  const lus = await Promise.all(RANGS.map((rang) => photoCartonDe(id.tx, id.site, rang).then((v) => [rang, v], () => [rang, null])));
  const photos = [];
  let pasSu = 0;
  for (const [rang, v] of lus) {
    if (v === null || v === undefined) pasSu += 1;
    else if (v && v.src) photos.push({ src: v.src, at: v.at || null, rang });
  }
  if (!photos.length && pasSu) return null;
  photos.sort((a, b) => (Date.parse(a.at || '') || 0) - (Date.parse(b.at || '') || 0) || a.rang - b.rang);
  if (pasSu) Object.defineProperty(photos, 'incomplet', { value: true, enumerable: false });
  return photos;
}

// La même question sans les images (lectures scalaires) : [{ rang, at }] · [] · null (pas su).
export async function etatPreuve(vente) {
  const id = identitePreuve(vente);
  if (!id) return [];
  const lus = await Promise.all(RANGS.map((rang) => aPhotoCarton(id.tx, id.site, rang).then((v) => [rang, v], () => [rang, null])));
  if (lus.some(([, v]) => v === null || v === undefined)) return null;
  return lus.filter(([, v]) => v && v.at).map(([rang, v]) => ({ rang, at: v.at }));
}

// La place libre : 1, puis 2 ; 0 = les deux sont prises ; null = pas su (on n'écrase rien sans savoir).
export function rangLibre(etat) {
  if (!Array.isArray(etat)) return null;
  const pris = new Set(etat.map((x) => x.rang));
  return RANGS.find((r) => !pris.has(r)) || 0;
}

// Range UNE photo (un fichier de l'appareil photo) avec la vente. `rang` imposé (la case touchée)
// ou, sans rang, la première place libre lue en base. Rend { ok, rang, raison } :
//   raison 'identite' (aucune vente certaine) · 'pleine' (déjà 2) · 'pas-su' (lecture ratée : rien
//   n'est écrit) · 'illisible' (photo pas lue) · 'envoi' (la base a refusé).
export async function ajouterPhotoPreuve(vente, fichier, { rang = null } = {}) {
  const id = identitePreuve(vente);
  if (!id) return { ok: false, raison: 'identite' };
  let r = rang === 1 || rang === 2 ? rang : null;
  if (!r) {
    const libre = rangLibre(await etatPreuve(id));
    if (libre === null) return { ok: false, raison: 'pas-su' };
    if (libre === 0) return { ok: false, raison: 'pleine' };
    r = libre;
  }
  const d = await compresserPhotoCarton(fichier);
  if (!d) return { ok: false, raison: 'illisible' };
  const ok = await ecrirePhotoCarton({ site: id.site, tx: id.tx, dataUrl: d, num: id.num || '', rang: r });
  return ok ? { ok: true, rang: r, src: d } : { ok: false, raison: 'envoi' };
}

// Retire une photo (vide SA ligne : un DELETE sur app_data ne supprime rien, règle de la base).
export async function retirerPhotoPreuve(vente, rang) {
  const id = identitePreuve(vente);
  if (!id || !(rang === 1 || rang === 2)) return false;
  return ecrirePhotoCarton({ site: id.site, tx: id.tx, dataUrl: null, rang });
}

// L'appareil photo du téléphone, ouvert DANS le toucher (iOS n'ouvre un sélecteur que pendant le geste).
// Rend une promesse du fichier choisi (null si rien). Jamais d'appel réseau avant le choix.
export function ouvrirAppareilPhoto() {
  return new Promise((ok) => {
    try {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment');
      inp.style.display = 'none'; inp.setAttribute('data-preuve-fichier', '');
      let fini = false;
      const fin = (f) => { if (fini) return; fini = true; try { inp.remove(); } catch (_) {} ok(f || null); };
      inp.addEventListener('change', () => fin(inp.files && inp.files[0]));
      inp.addEventListener('cancel', () => fin(null));
      document.body.appendChild(inp);
      inp.click();
    } catch (_) { ok(null); }
  });
}
