// ── src/ebay/prevuesHorloge.js — L'HORLOGE SERVEUR DES ANNONCES eBAY « PRÉVUES » (23 déc. 2026, décision de Julien) ─────────
// « Oui fais tout » : une annonce « Prévue » (programmation eBay payante, pas sue, ou au-delà de 3 semaines — la règle est
// src/ebay/programmationEbay.js) part à l'heure MÊME APP FERMÉE. Avant, seule l'app (onglet eBay ouvert, `traiterPrevuesEbay`)
// la publiait. Le serveur (api/_lib/ebay-prevues.js, passage `?moment=ebayprevues` toutes les 5 min, migration 075) lit CES
// règles — les mêmes que l'app, une seule fois écrites ici (§11) :
//   · `prochaineEcheanceEbay(items)` : l'instant où une ligne `ebay_brouillons` demande un geste (une prévue à envoyer, une mise
//     en ligne à dire, un échec à dire), ou null. L'app ET le serveur l'écrivent dans `data.prochaine` à CHAQUE écriture de la
//     ligne : le passage ne lit que les vendeurs dont l'échéance est passée (jamais toutes les lignes, §4.4).
//   · `prevueAEnvoyer(d)` : une prévue en attente, avec l'annonce VÉRIFIÉE rangée au moment où il l'a programmée
//     (`prevu.item`, bâtie par `itemDeBrouillon` dans l'app — le serveur n'a ni les détails de l'appareil ni la traduction :
//     il envoie EXACTEMENT ce qui a été vérifié avec lui). Sans `item` (prévue d'une app d'avant), l'app s'en charge comme avant.
//   · `echeanceMiseEnLigne(d)` / `echecADire(d)` : la notification « En ligne sur eBay · titre (N° 12) » (programmée chez eBay
//     ou prévue dans VRM), et « Pas publiée · raison · Réessayer » — UNE fois chacune (`programme.notifie`, `prevu.errNotifie`
//     écrits AVANT d'envoyer), et seulement dans les FENETRE_NOTIF_MS qui suivent (jamais une rafale d'anciennes annonces).
import { MIN_MS, MAX_MS, gestePrevue } from './programmationEbay.js';

export const FENETRE_NOTIF_MS = 2 * 3600e3;
export const ESSAIS_MAX_PREVUE = 6;          // réponses muettes d'eBay de suite : au-delà, « pas publiée » (jamais une boucle)

const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const msDe = (v) => { if (v == null || v === '') return NaN; const n = typeof v === 'number' ? v : Date.parse(String(v)); return Number.isFinite(n) ? n : NaN; };

// Une prévue en attente (ni refusée, ni déjà partie).
export function prevueEnAttente(d) {
  const p = d && d.prevu;
  return !!(objet(p) && !p.err && !(objet(d.programme) && d.programme.itemId));
}
// … que le SERVEUR peut envoyer : l'annonce vérifiée est rangée avec elle.
export function prevueAEnvoyer(d) {
  return prevueEnAttente(d) && objet(d.prevu.item) && !!d.prevu.item.title && Number.isFinite(Number(d.prevu.ms));
}

// Le prochain instant où `gestePrevue` ne dira plus « attendre ».
export function prochainGestePrevue({ ms, gratuit = null, maintenant = Date.now() }) {
  const t = Number(ms);
  if (!Number.isFinite(t)) return null;
  if (gratuit === true) {
    if (t - maintenant > MAX_MS) return t - MAX_MS;
    if (t - maintenant >= MIN_MS) return maintenant;
  }
  return t - 60e3;
}
export { gestePrevue };

// L'heure de mise en ligne d'une annonce programmée : `debut` rendu par eBay, sinon l'heure demandée.
const debutProgramme = (pr) => { const a = msDe(pr.debut); return Number.isFinite(a) ? a : msDe(pr.demande); };

// Quand dire « En ligne sur eBay » ⇒ ms (peut être à venir : une programmée chez eBay) · null (rien à dire, ou trop ancien).
//   · programmée chez eBay (`demande`, pas en ligne tout de suite) : à SON heure de début ;
//   · prévue publiée (`depuisPrevue`, en ligne tout de suite) : à l'instant où elle est partie (`at`).
export function echeanceMiseEnLigne(d, maintenant = Date.now()) {
  const pr = d && d.programme;
  if (!objet(pr) || !pr.itemId || pr.notifie) return null;
  let t = NaN;
  if (pr.demande && pr.enLigneMaintenant !== true) t = debutProgramme(pr);
  else if (pr.depuisPrevue != null) t = msDe(pr.at);
  if (!Number.isFinite(t) || maintenant - t >= FENETRE_NOTIF_MS) return null;
  return t;
}
// Quand dire « Pas publiée » ⇒ ms · null.
export function echecADire(d, maintenant = Date.now()) {
  const p = d && d.prevu;
  if (!objet(p) || !p.err || p.errNotifie) return null;
  const t = msDe(p.errAt);
  if (!Number.isFinite(t) || maintenant - t >= FENETRE_NOTIF_MS) return null;
  return t;
}

// L'échéance d'une ligne `ebay_brouillons` (son objet `items`) ⇒ ms · null.
export function prochaineEcheanceEbay(items, maintenant = Date.now()) {
  let min = null;
  const garde = (t) => { if (t != null && Number.isFinite(t) && (min == null || t < min)) min = Math.floor(t); };
  for (const d of Object.values(objet(items) ? items : {})) {
    if (!objet(d)) continue;
    if (prevueAEnvoyer(d)) garde(prochainGestePrevue({ ms: d.prevu.ms, gratuit: d.prevu.gratuit, maintenant }));
    garde(echeanceMiseEnLigne(d, maintenant));
    garde(echecADire(d, maintenant));
  }
  return min;
}

// Un refus rangé dans `prevu.err` (« frais · 0,35 € », « refus · Titre trop long ») ⇒ { code, detail }. Les codes sont fermés
// (CODES_ECHEC) : l'écran les traduit (`efin.raison.{code}`), la notification du serveur les dit en clair (`raisonEchec`).
export const CODES_ECHEC = Object.freeze(['frais', 'manque', 'refus', 'incertain', 'offre', 'bientot', 'abonnement', 'compte']);
export function codeEchec(err) {
  const [c, ...reste] = String(err || '').split(' · ');
  return { code: CODES_ECHEC.includes(c) ? c : 'refus', detail: reste.join(' · ').trim().slice(0, 160) };
}
const RAISONS = Object.freeze({
  frais: 'frais d’eBay à accepter', manque: 'à compléter', refus: 'refusée par eBay', incertain: 'eBay n’a pas répondu',
  offre: 'pas dans ton offre', bientot: 'eBay pas encore ouvert', abonnement: 'abonnement coupé', compte: 'compte eBay à reconnecter',
});
export function raisonEchec(err) {
  const { code, detail } = codeEchec(err);
  return (code === 'refus' && detail ? detail : RAISONS[code]).slice(0, 90);
}
