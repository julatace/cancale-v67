// ════════════════════════════════════════════════════════════════════════════
// eBAY · GARDER SON NIVEAU VENDEUR (22 déc. 2026, chantier `dropshipping-22dec`, point 1 — pour TOUS les vendeurs eBay)
// ════════════════════════════════════════════════════════════════════════════
// Julien (par le coordinateur) : « protéger le niveau vendeur, le plus critique pour un dropshipper : taux de défaut, de
// retard d'envoi, de suivi transmis à temps, réclamations "non reçu" ; alerte AVANT de passer sous un seuil, avec le
// geste à faire ». Ces outils servent à TOUS les vendeurs eBay (rangés dans l'Analyse, pas dans une section à part).
//
// `pourMonter` (src/ebay/analyse.js) dit ce qui manque pour MONTER. Ici, l'inverse : ce qui reste avant de DESCENDRE.
// Sur les chiffres d'eBay seulement (findSellerStandardsProfiles, getCustomerServiceMetric) — jamais un seuil inventé :
//   · un TAUX avec son seuil haut ET sa fraction (numérateur / dénominateur) ⇒ la MARGE = combien d'incidents de plus
//     tiennent encore sous le seuil sur la période : max = plancher(seuil × dénominateur) ; marge = max − numérateur ;
//       marge < 0          ⇒ « dépassé » (déjà au-delà du seuil) ;
//       marge ≤ MARGE_URGENT ⇒ « urgent » (un ou deux incidents de plus et le critère passe sous le seuil) ;
//       marge ≤ MARGE_ATTENTION, ou taux ≥ PART_ATTENTION du seuil ⇒ « attention » ;
//     sans fraction : seul le rapport valeur / seuil est jugé (≥ 100 % dépassé, ≥ PART_ATTENTION attention) ;
//   · le niveau PRÉVU (cycle PROJECTED) plus bas que l'actuel ⇒ « urgent » ;
//   · une réclamation « non reçu » ou « pas conforme » notée HIGH / VERY_HIGH par eBay ⇒ « attention » / « urgent » ;
//   · ses propres COLIS à poster (la règle `limiteEnvoiEbay`, api/_lib/ebay-a-expedier.js) dont la date limite est
//     aujourd'hui ou passée, sans suivi transmis : chacun est un retard d'envoi À VENIR ⇒ « urgent » s'il en existe.
// Chaque alerte porte SON geste (une clé de texte, `eban.prot.geste.{famille}`), et la marge en nombre d'incidents.
// PUR : aucune lecture, aucun appel. « Pas su » ⇒ null (jamais « tout va bien »).
// ════════════════════════════════════════════════════════════════════════════
import { familleCritere, NIVEAUX_VENDEUR } from './analyse.js';

export const MARGE_URGENT = 2;
export const MARGE_ATTENTION = 5;
export const PART_ATTENTION = 0.8;
export const GRAVITES = Object.freeze(['urgent', 'attention']);
const rang = (n) => NIVEAUX_VENDEUR.indexOf(String(n || '').toUpperCase());
const fini = (x) => typeof x === 'number' && Number.isFinite(x);

// Un critère d'eBay (forme `lireProfil` : { cle, type, valeur, num, den, seuilHaut }) ⇒ son état, ou null (rien à juger).
export function margeCritere(m) {
  if (!m || String(m.type || '').toUpperCase() !== 'RATE' || !fini(m.seuilHaut) || m.seuilHaut <= 0) return null;
  const famille = familleCritere(m.cle);
  if (fini(m.num) && fini(m.den) && m.den > 0) {
    const max = Math.floor(m.seuilHaut * m.den + 1e-9);
    const marge = max - m.num;
    const part = m.num / m.den / m.seuilHaut;
    const gravite = marge < 0 ? 'depasse' : marge <= MARGE_URGENT ? 'urgent' : (marge <= MARGE_ATTENTION || part >= PART_ATTENTION) ? 'attention' : null;
    return { cle: m.cle, famille, marge, part, gravite, num: m.num, den: m.den, seuil: m.seuilHaut };
  }
  if (!fini(m.valeur)) return null;
  const part = m.valeur / m.seuilHaut;
  const gravite = part >= 1 ? 'depasse' : part >= PART_ATTENTION ? 'attention' : null;
  return { cle: m.cle, famille, marge: null, part, gravite, num: null, den: null, seuil: m.seuilHaut };
}

// `niveau` : la réponse `niveauvendeur` (src/ebay/analyse.js `lireNiveauVendeur` : { actuel, prevu }) ;
// `nonRecu`, `nonConforme` : `lireServiceClient` (ou un `{ ko }`) ; `colis` : les commandes à poster (avec leur limite),
// `maintenant` : l'heure. Rend null (niveau pas su) ou { alertes[], sures, aVenir } — `alertes` trié du plus grave au moins grave.
export function protegerNiveau({ niveau, nonRecu = null, nonConforme = null, colis = null, limiteDe = null, maintenant = Date.now() } = {}) {
  if (!niveau || typeof niveau !== 'object' || niveau.ko) return null;
  const actuel = niveau.actuel;
  if (actuel === undefined) return null;
  const alertes = [];
  let sures = 0;
  if (actuel && Array.isArray(actuel.metriques)) {
    for (const m of actuel.metriques) {
      const c = margeCritere(m);
      if (!c) continue;
      if (!c.gravite) { sures++; continue; }
      alertes.push({ sorte: 'critere', ...c, gravite: c.gravite === 'depasse' ? 'urgent' : c.gravite, depasse: c.gravite === 'depasse', geste: 'eban.prot.geste.' + c.famille });
    }
    if (niveau.prevu && rang(niveau.prevu.niveau) >= 0 && rang(niveau.prevu.niveau) < rang(actuel.niveau)) {
      alertes.push({ sorte: 'prevu', cle: 'PROJECTED', famille: 'prevu', gravite: 'urgent', de: actuel.niveau, vers: niveau.prevu.niveau, geste: 'eban.prot.geste.prevu' });
    }
  }
  for (const [k, x] of [['nonRecu', nonRecu], ['nonConforme', nonConforme]]) {
    if (!x || x.ko || !x.note) continue;
    if (x.note === 'HIGH' || x.note === 'VERY_HIGH') alertes.push({ sorte: 'reclamation', cle: k, famille: k, gravite: x.note === 'VERY_HIGH' ? 'urgent' : 'attention', note: x.note, geste: 'eban.prot.geste.' + k });
  }
  // Les retards d'envoi À VENIR : ses colis à poster dont la limite est aujourd'hui (heure de Paris) ou passée.
  let aVenir = null;
  if (Array.isArray(colis) && typeof limiteDe === 'function') {
    const finJour = finJourParis(maintenant);
    const enRetard = [], aujourdhui = [];
    for (const o of colis) {
      const l = limiteDe(o);
      if (!fini(l)) continue;
      if (l < maintenant) enRetard.push(o); else if (l <= finJour) aujourdhui.push(o);
    }
    aVenir = { enRetard: enRetard.length, aujourdhui: aujourdhui.length, ids: [...enRetard, ...aujourdhui].map((o) => String((o && o.orderId) || '')).filter(Boolean) };
    if (enRetard.length) alertes.push({ sorte: 'colis', cle: 'LATE_NOW', famille: 'retardColis', gravite: 'urgent', n: enRetard.length, geste: 'eban.prot.geste.retardColis' });
    if (aujourdhui.length) alertes.push({ sorte: 'colis', cle: 'LATE_TODAY', famille: 'jourColis', gravite: 'attention', n: aujourdhui.length, geste: 'eban.prot.geste.jourColis' });
  }
  alertes.sort((a, b) => GRAVITES.indexOf(a.gravite) - GRAVITES.indexOf(b.gravite) || (a.marge ?? 99) - (b.marge ?? 99));
  return { alertes, sures, aVenir, niveau: actuel ? actuel.niveau : null };
}

// La fin du jour (23:59:59.999) à Paris, en ms, pour l'instant `t`.
export function finJourParis(t) {
  const j = new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  // Le décalage de Paris à cet instant (heure d'été ou d'hiver), lu par Intl.
  const h = Number(new Date(t).toLocaleString('en-US', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).replace(/\D/g, '')) % 24;
  const hu = new Date(t).getUTCHours();
  const dec = ((h - hu + 36) % 24) - 12;
  return Date.parse(j + 'T23:59:59.999Z') - dec * 3600000;
}
