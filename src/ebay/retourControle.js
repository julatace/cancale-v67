// ── src/ebay/retourControle.js — LE RETOUR eBAY CONTRÔLÉ À L'ARRIVÉE (9 déc., lot ebay-retour-video) ──
// Julien : « le meilleur outil pour eBay ». Quand une paire revient d'un retour eBay, il la CONTRÔLE
// (N°, étiquette de taille, boîte, état) à côté des photos de SA fiche, puis :
//   · c'est sa paire ⇒ remboursement (entier, ou avec une RETENUE qu'il SAISIT) et remise en stock sous
//     SON N° d'origine (§5 : un numéro n'est jamais réattribué) ;
//   · ce n'est pas sa paire ⇒ aucun remboursement proposé, le dossier de litige se prépare.
// Ce module est PUR : la même règle tient l'écran (src/ebay/ControleRetourEbay.jsx) et le serveur
// (api/_lib/ebay-retour-controle.js). Rien ne part sans SON toucher, la retenue n'est JAMAIS calculée seule.
//
// LA RETENUE (remboursement partiel d'un retour reçu usé, abîmé ou modifié) — ce qu'eBay en dit :
//   · aide vendeur eBay.co.uk « Handling return requests » (id 4115) : le vendeur peut déduire JUSQU'À
//     50 % pour la perte de valeur d'un article renvoyé utilisé ou abîmé (vendeurs « Above Standard » et
//     « Top Rated ») ; jamais pour les frais de retour ni un article renvoyé dans le même état ; plus de
//     déduction une fois qu'eBay est intervenu ;
//   · eBay.com applique la même règle des 50 % (Money Back Guarantee, article renvoyé pas dans son état) ;
//   · pour eBay.fr, .de, .it, .es : AUCUNE règle de déduction trouvée dans l'aide ⇒ VRM ne la propose pas
//     (« pas proposé par eBay pour ton site »), même si le compte l'avait ailleurs.
//   · ET le compte : l'API Post-Order rend, sur la lecture d'un retour, les gestes que le vendeur peut faire
//     (`sellerAvailableOptions[].actionType`). La retenue n'est proposée que si eBay y nomme un
//     remboursement partiel / une déduction ; une liste sans lui ⇒ « pas proposé par eBay pour ton compte » ;
//     pas de liste ⇒ « pas su », rien n'est proposé.
// ⚠️ NON MESURÉ (aucun retour eBay en base) : le nom exact de l'option. On reconnaît `PARTIAL_REFUND`
//   ou `DEDUCT` dans `actionType` ; c'est de toute façon eBay qui accepte ou refuse le remboursement.

export const RETENUE_MARCHES = Object.freeze(['EBAY_GB', 'EBAY_US']);
export const RETENUE_PART_MAX = 0.5;
export const OPTION_RETENUE = /PARTIAL_?REFUND|DEDUCT/i;
// Les cases du contrôle, dans l'ordre de la feuille. Chacune : 'oui' · 'non' · '' (pas encore regardée).
export const CASES_CONTROLE = Object.freeze(['numero', 'taille', 'boite', 'etat']);

const enCentimes = (v) => {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100);
};
export { enCentimes };
const deCentimes = (c) => (c / 100).toFixed(2);

// Les gestes que le vendeur peut faire, lus sur la réponse d'eBay : liste de noms · null (eBay n'en a rien dit).
export function optionsVendeur(lecture) {
  const s = lecture && typeof lecture === 'object' ? lecture : null;
  if (!s) return null;
  const brut = Array.isArray(s.sellerAvailableOptions) ? s.sellerAvailableOptions
    : (s.summary && Array.isArray(s.summary.sellerAvailableOptions)) ? s.summary.sellerAvailableOptions
      : Array.isArray(s.availableOptions) ? s.availableOptions : null;
  if (!brut) return null;
  return brut.map((o) => String((o && (o.actionType || o.action || o.type)) || '').toUpperCase().trim()).filter(Boolean);
}

// La retenue est-elle proposée ? { etat: 'oui' | 'non' | 'pas-su', raison: '' | 'site' | 'compte' | 'pas-lu' }.
// Le SITE d'abord (une règle d'eBay qui n'existe pas sur son site ne se rattrape pas par le compte).
export function retenuePermise({ marketplace, options } = {}) {
  const m = String(marketplace || '').toUpperCase().trim();
  if (!m) return { etat: 'pas-su', raison: 'pas-lu' };
  if (!RETENUE_MARCHES.includes(m)) return { etat: 'non', raison: 'site' };
  if (!Array.isArray(options)) return { etat: 'pas-su', raison: 'pas-lu' };
  return options.some((o) => OPTION_RETENUE.test(o)) ? { etat: 'oui', raison: '' } : { etat: 'non', raison: 'compte' };
}

// Le remboursement avec la retenue QU'IL A SAISIE. Rien n'est deviné : sans saisie, pas de remboursement
// partiel. `prevu` = ce qu'eBay annonce pour ce retour. Rend { ok, montant, retenue, prevu } (chaînes « 12.34 »)
// ou { ok: false, raison }.
export function remboursementAvecRetenue(prevu, retenueSaisie) {
  const p = enCentimes(prevu);
  if (!Number.isFinite(p) || p <= 0) return { ok: false, raison: 'prevu' };
  if (retenueSaisie == null || String(retenueSaisie).trim() === '') return { ok: false, raison: 'pas-saisie' };
  const r = enCentimes(retenueSaisie);
  if (!Number.isFinite(r) || r <= 0) return { ok: false, raison: 'retenue-invalide' };
  if (r >= p) return { ok: false, raison: 'retenue-totale' };
  if (r > Math.floor(p * RETENUE_PART_MAX)) return { ok: false, raison: 'retenue-max' };
  return { ok: true, montant: deCentimes(p - r), retenue: deCentimes(r), prevu: deCentimes(p) };
}

// Le verdict du contrôle, à partir de SES cases : 'ma-paire' (tout est « oui ») · 'pas-ma-paire' (le N°
// ou l'étiquette de taille dit « non » : ce n'est pas la paire envoyée) · 'abimee' (sa paire, boîte ou état
// « non ») · 'a-finir' (une case pas regardée). Jamais une case remplie à sa place.
export function verdictControle(cases) {
  const c = cases && typeof cases === 'object' ? cases : {};
  const v = (k) => (c[k] === 'oui' || c[k] === 'non' ? c[k] : '');
  if (v('numero') === 'non' || v('taille') === 'non') return 'pas-ma-paire';
  if (CASES_CONTROLE.some((k) => !v(k))) return 'a-finir';
  if (v('boite') === 'non' || v('etat') === 'non') return 'abimee';
  return 'ma-paire';
}

// L'étape du retour qui ouvre le contrôle : la paire est en route vers lui ou arrivée, et pas encore
// remboursée. (Un retour qui attend sa décision, ou déjà remboursé, ne se contrôle pas.)
export function retourAControler(r) {
  if (!r || !r.returnId) return false;
  if (r.rembourse) return false;
  const e = String(r.etat || '').toUpperCase();
  if (/^(CLOSED|RETURN_CLOSED|REFUND_ISSUED|CLOSED_WITH_REFUND|RETURN_REQUESTED)$/.test(e)) return false;
  return /SHIPPED|IN_TRANSIT|DELIVERED|RECEIVED|ITEM_READY|READY_FOR_SHIPPING|PARTIAL_REFUND|REPLACEMENT|LABEL|ESCALATED|WAITING/.test(e) || !!r.remboursementPrevu;
}
