// ── src/automatisations/tableau.js — le TABLEAU des automatismes, en règles pures (13 déc., automatismes-clairs) ─────────
// L'écran « Automatismes » (EcranAutomatismes.jsx) : un groupe par famille, une rangée par automatisme de la liste fermée
// (src/automatisations/cles.js). Pour chaque rangée, TROIS lectures, chacune à trois états (`undefined` en cours · `null` pas
// su · valeur lue) — jamais devinées :
//   · allumé / éteint : les réglages que l'app lit (`load`) ou que le serveur rend (`etatsAuto` de /api/compte?mode=journal) ;
//   · le dernier geste : le PREMIER événement du journal (le plus récent d'abord) qui porte SA clé (`cleAuto`) — un geste
//     n'est jamais rattaché à un automatisme par ressemblance ; aucun ⇒ `false` (« rien fait encore », jamais « 0 ») ;
//   · l'arrêt : un `auto_arret` de SA clé plus récent que son dernier geste (captcha, plafond, compte restreint…).
// Une extension d'avant notait `auto: true` SANS clé : ses gestes ne sont attribuables à aucun automatisme — tant qu'il en
// reste, les automatismes de l'extension disent « — » (pas su), pas « rien fait encore » (un vide qui mentirait).
// Aucun import lourd : `scripts/audit-automatismes-clairs.cjs` l'exécute.
import { CLES_AUTO, GROUPES_AUTO } from './cles.js';

// Les sources du journal qui portent les gestes de chaque automatisme (le serveur nomme celles qu'il n'a pas lues : `pasLu`).
export function sourceDe(a) {
  if (!a) return 'extension';
  if (a.groupe === 'ebay') return 'ebayAuto';
  if (a.cle === 'favoris_messages') return 'favoris';
  if (a.cle === 'ebay_retrait') return 'ebayRetraits';
  if (a.cle === 'offres_sites') return 'oas';
  if (a.cle === 'retirer_partout') return 'retraits';   // lu par l'app (`vrm_retraits_partout`), fusionné au journal
  return 'extension';
}

// Allumé / éteint d'UN automatisme. `bleam(section)` : true/false sur tous ses comptes, ou null (pas lu).
export function etatDe(a, { load, bleam, etatsAuto, paliersActif } = {}) {
  const l = a && a.lit;
  if (!l) return null;
  if (l.toujours === true) return 'toujours';   // aucun interrupteur : il agit dès qu'il y a un geste à faire
  if (l.ebay || l.serveur) {
    if (etatsAuto === undefined) return undefined;
    if (!etatsAuto || typeof etatsAuto !== 'object') return null;
    const v = etatsAuto[a.cle];
    return v === true ? true : v === false ? false : null;
  }
  if (l.bleam) return bleam ? (bleam(l.bleam)) : null;
  if (typeof load !== 'function') return null;
  try {
    if (l.chemin === true) return load(l.cle, false) === true;
    // Allumés par défaut (décision du 9 déc.) : seul SON `false` exact les éteint.
    if (l.chemin === 'leboncoin') { const r = load(l.cle, null); return !(r && typeof r === 'object' && r.leboncoin === false); }
    if (l.chemin === 'pasFaux') return load(l.cle, true) !== false;
    if (l.chemin === 'actif') { if (typeof paliersActif === 'function') return paliersActif(load(l.cle, null)) === true; const r = load(l.cle, null); return !!(r && r.actif === true); }
    if (l.chemin === 'comptes.*.actif') { const r = load(l.cle, null); return !!(r && r.comptes && typeof r.comptes === 'object' && Object.values(r.comptes).some((c) => c && c.actif === true)); }
  } catch (_) { return null; }
  return null;
}

// `journal` : { evenements, pasLu } (la réponse de la route), `undefined` en cours, `null` pas lu.
export function dernierDe(a, journal) {
  if (journal === undefined) return undefined;
  if (!journal || !Array.isArray(journal.evenements)) return null;
  const evts = journal.evenements;
  // Un « sauté » (rien n'est parti : sans plancher, sans N°…) n'est pas un geste : il reste lisible dans SON journal filtré.
  const geste = evts.find((e) => e && e.cleAuto === a.cle && e.type !== 'auto_arret' && e.resultat !== 'saute') || null;
  if (geste) return geste;
  if ((journal.pasLu || []).includes(sourceDe(a))) return null;
  // Une extension d'avant : des gestes automatiques SANS clé sur ce site ⇒ pas su (jamais « rien fait encore »).
  if (sourceDe(a) === 'extension' && evts.some((e) => e && e.source === 'extension' && e.auto === true && !e.cleAuto && a.sites.includes(e.site || 'vinted'))) return null;
  return false;
}
export function arretDe(a, journal, dernier) {
  if (!journal || !Array.isArray(journal.evenements)) return null;
  // Un arrêt de TOUT le compte (`'*'` : captcha, « Tout arrêter », abonnement…) vaut pour chaque automatisme de l'extension.
  const tous = sourceDe(a) === 'extension';
  const arret = journal.evenements.find((e) => e && e.type === 'auto_arret' && (e.cleAuto === a.cle || (tous && e.cleAuto === '*' && a.sites.includes(e.site || 'vinted')))) || null;
  if (!arret) return null;
  if (dernier && Number(dernier.at) >= Number(arret.at)) return null;   // il a repris depuis
  return arret;
}

// Le tableau : [{ groupe, rangees: [{ a, etat, dernier, arret }] }] dans l'ordre de la liste fermée. `sites` (facultatif) :
// les plateformes qu'il utilise — un automatisme d'aucune de ses plateformes n'est pas montré.
export function tableauAutomatismes({ load, bleam, etatsAuto, paliersActif, journal, sites = null } = {}) {
  const montre = (a) => !Array.isArray(sites) || !sites.length || a.sites.some((s) => sites.includes(s));
  return GROUPES_AUTO.map((g) => ({
    groupe: g,
    rangees: CLES_AUTO.filter((a) => a.groupe === g && montre(a)).map((a) => {
      const dernier = dernierDe(a, journal);
      return { a, etat: etatDe(a, { load, bleam, etatsAuto, paliersActif }), dernier, arret: arretDe(a, journal, dernier) };
    }),
  })).filter((g) => g.rangees.length);
}

// « il y a 12 min » : des NOMBRES (l'écran passe le texte par tr()). `null` si l'heure n'est pas lue.
export function depuis(at, maintenant = Date.now()) {
  const t = Number(at);
  if (!Number.isFinite(t) || t <= 0) return null;
  const min = Math.max(0, Math.round((maintenant - t) / 60000));
  if (min < 1) return { u: 'now', n: 0 };
  if (min < 60) return { u: 'min', n: min };
  const h = Math.round(min / 60);
  if (h < 24) return { u: 'h', n: h };
  return { u: 'j', n: Math.round(h / 24) };
}

// (13 déc., décision de Julien via l'orchestrateur) LE RÉSUMÉ DU JOUR, en tête de l'écran : combien de gestes FAITS aujourd'hui
// (jour de Paris), par automatisme, dans l'ordre de la liste. `undefined` en cours · `null` journal pas lu · `[]` rien fait
// aujourd'hui · [{ cle, n }]. Seuls les gestes portant SA clé comptent (un sauté, un refus, un arrêt ne sont pas des gestes).
const jourParis = (t) => new Date(t).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' });
export function resumeDuJour(journal, maintenant = Date.now()) {
  if (journal === undefined) return undefined;
  if (!journal || !Array.isArray(journal.evenements)) return null;
  const auj = jourParis(maintenant), n = {};
  for (const e of journal.evenements) {
    if (!e || e.resultat !== 'ok' || e.type === 'auto_arret' || !CLES_AUTO.some((a) => a.cle === e.cleAuto)) continue;
    const t = Number(e.at);
    if (!Number.isFinite(t) || t <= 0 || jourParis(t) !== auj) continue;
    n[e.cleAuto] = (n[e.cleAuto] || 0) + 1;
  }
  return CLES_AUTO.filter((a) => n[a.cle]).map((a) => ({ cle: a.cle, n: n[a.cle] }));
}
