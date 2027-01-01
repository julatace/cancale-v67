// ═══════════════════════════════════════════════════════════════════════════
// « CONNEXIONS » — TOUT CE QUI SE BRANCHE À VRM, EN UN ENDROIT : LA RÈGLE (21 déc. 2026, parametres-clairs)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : toutes les possibilités de connexion au même endroit ; ce qui est connecté brille, ce qui ne l'est pas
// encore est visible mais estompé, avec ce que ça débloque, pour donner envie ; l'e-mail d'abord (« primordial »).
// Module PUR (aucune lecture, aucun React, aucune langue) : src/connexions/Connexions.jsx lit et dessine.
// Rien n'est deviné — chaque état vient d'une lecture de toujours (trois états du §5 : `undefined` on lit · `null` pas su · lu) :
//   · e-mail      : la réception (`/api/email-rattacher?mode=reception`, `dernierEmail`) — un e-mail reçu = branché ;
//   · sites       : la règle de « Mes sites » (src/mesSites/regle.js `etatSite`) telle quelle ;
//   · extension   : ce navigateur (`etatExtension` : ok · retard · absente) ; au téléphone, ses navigateurs (`ext_appareil_*`) ;
//   · Orion       : une ligne `ext_appareil_*` d'Orion sur iPhone / iPad ;
//   · Kops : le suivi de l'extension (src/outilSuivi.js `etatSuiviOutil`) ; Souk : pas encore lu par VRM ⇒ « bientôt ».
// États communs : 'lecture' · 'passu' · 'relie' · 'arouvrir' · 'pasrelie' · 'arelier' · 'bientot'.
// « Pas su » n'est JAMAIS « connecté » ; « on lit » n'est jamais « pas connecté ».
// ═══════════════════════════════════════════════════════════════════════════

import { plateformeDansOffre, droitsDuPlan, planValide } from '../../api/_lib/plan-regle.js';
import { plateformeCachee } from '../plateformesVisibles.js';   // (30 déc., lancement) Leboncoin et Vestiaire cachés à l'écran
export const CONNEXIONS = Object.freeze(['email', 'vinted', 'leboncoin', 'vestiaire', 'ebay', 'extension', 'orion', 'kops', 'souk']);
export const GROUPES_CONNEXIONS = Object.freeze([
  ['email', ['email']],
  ['sites', ['vinted', 'leboncoin', 'vestiaire', 'ebay']],
  ['extension', ['extension', 'orion']],
  ['outils', ['kops', 'souk']],
]);
export const BRILLE = Object.freeze(['relie', 'arouvrir']);
export const ESTOMPE = Object.freeze(['pasrelie', 'arelier', 'bientot']);
const RECENT_MS = 3 * 24 * 3600e3;   // un navigateur vu depuis moins de 3 jours (src/connexions/connexions.js ANCIEN_MS)

// Ce que l'offre ouvre : un site hors de SON offre (Leboncoin, Vestiaire, eBay) et les outils d'achat (Kops, Souk) montrent
// l'offre au lieu de « Connecter ». Offre pas sue ⇒ aucun verrou
// (le serveur garde la règle) ; le propriétaire n'a jamais de verrou.
export const VERROUS = Object.freeze({ leboncoin: 'sites', vestiaire: 'sites', ebay: 'sites', kops: 'kops', souk: 'kops' });
// (1er janv. 2027) LA règle du serveur (`plateformeDansOffre`, `droitsDuPlan().kops`) au lieu d'une liste d'offres d'avant la grille par
// site : Starter eBay voyait eBay fermé, un Pro Vinted le voyait ouvert puis refusé. `plateforme` : le site de SON offre.
export function verrouDe(id, { plan = null, plateforme = null, proprietaire = false } = {}) {
  const v = VERROUS[id];
  if (proprietaire || !v || !planValide(plan)) return null;
  if (v === 'sites') return plateformeDansOffre({ plan, plateforme, bride: !!plateforme }, id) ? null : v;
  return droitsDuPlan(plan).kops === true ? null : v;
}

const ms = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; };

export function etatEmail(reception) {
  if (reception === undefined) return { id: 'email', etat: 'lecture', lu: null };
  if (!reception || typeof reception !== 'object') return { id: 'email', etat: 'passu', lu: null };
  const lu = ms(reception.dernierEmail);
  return lu ? { id: 'email', etat: 'relie', lu } : { id: 'email', etat: 'pasrelie', lu: null };
}

// Les navigateurs du compte (useAppareils : `undefined` · `null` · [{ nom: 'Orion · iPhone', atMs, ver }]).
const estOrionTel = (a) => /Orion/.test(a.nom || '') && /iPhone|iPad/.test(a.nom || '');
export function etatOrion(appareils, maintenant = Date.now()) {
  if (appareils === undefined) return { id: 'orion', etat: 'lecture', lu: null };
  if (!Array.isArray(appareils)) return { id: 'orion', etat: 'passu', lu: null };
  const o = appareils.filter(estOrionTel).sort((a, b) => b.atMs - a.atMs)[0];
  if (!o) return { id: 'orion', etat: 'pasrelie', lu: null };
  return { id: 'orion', etat: maintenant - o.atMs > RECENT_MS ? 'arouvrir' : 'relie', lu: o.atMs };
}

// L'extension : sur l'ordinateur, CE navigateur ; au téléphone (aucune extension ici), un navigateur d'ordinateur du compte.
export function etatExtensionIci({ ext, telephone = false, appareils, maintenant = Date.now() } = {}) {
  if (telephone) {
    if (appareils === undefined) return { id: 'extension', etat: 'lecture', lu: null, ici: false };
    if (!Array.isArray(appareils)) return { id: 'extension', etat: 'passu', lu: null, ici: false };
    const a = appareils.filter((x) => !estOrionTel(x) && !/iPhone|iPad|Android/.test(x.nom || '')).sort((x, y) => y.atMs - x.atMs)[0];
    if (!a) return { id: 'extension', etat: 'pasrelie', lu: null, ici: false };
    return { id: 'extension', etat: maintenant - a.atMs > RECENT_MS ? 'arouvrir' : 'relie', lu: a.atMs, ici: false };
  }
  if (ext === undefined) return { id: 'extension', etat: 'lecture', lu: null, ici: true };
  if (ext === 'ok') return { id: 'extension', etat: 'relie', lu: null, ici: true };
  if (ext === 'retard') return { id: 'extension', etat: 'arelier', lu: null, ici: true, maj: true };
  if (ext === 'absente') return { id: 'extension', etat: 'pasrelie', lu: null, ici: true };
  return { id: 'extension', etat: 'passu', lu: null, ici: true };
}

// Un outil d'achat, depuis `etatSuiviOutil` (src/outilSuivi.js) : { etat, lu, relie }.
export function etatOutil(id, suiviOutil) {
  if (id === 'souk') return { id, etat: 'bientot', lu: null };
  const s = suiviOutil;
  if (s === undefined || (s && s.etat === 'lecture')) return { id, etat: 'lecture', lu: null };
  if (!s || s.etat === 'passu') return { id, etat: 'passu', lu: null };
  if (s.etat === 'aucun') return { id, etat: 'pasrelie', lu: null };
  const lu = ms(s.lu);
  if (s.relie || ['relie', 'fini', 'marche', 'pause'].includes(s.etat)) return { id, etat: 'relie', lu };
  return { id, etat: 'arouvrir', lu };   // autorisé, rien encore lu
}

// Un site, depuis « Mes sites » (src/mesSites/regle.js `etatSite`) : les mêmes états, rien recalculé.
export function etatSiteConnexion(x) {
  if (!x) return { etat: 'lecture', lu: null, n: null };
  return { id: x.site, etat: x.etat, lu: x.lu == null ? null : x.lu, n: x.n };
}

// Le geste d'une rangée : 'gerer' (connecté) · 'connecter' (pas encore) · 'offre' (verrou de l'offre) · 'relire' (pas su) · null.
export function gesteConnexion(x, verrou) {
  if (!x || x.etat === 'lecture' || x.etat === 'bientot') return null;
  if (BRILLE.includes(x.etat)) return 'gerer';
  if (x.etat === 'passu') return 'relire';
  if (verrou) return 'offre';
  return 'connecter';
}

// Le bilan compact : combien sont connectées, sur combien qu'on SAIT dire (« pas su » et « on lit » ne comptent ni pour ni contre).
export function bilanConnexions(etats) {
  const liste = CONNEXIONS.filter((id) => !plateformeCachee(id)).map((id) => etats && etats[id]).filter(Boolean);   // (30 déc.) une plateforme cachée ne compte pas
  const sus = liste.filter((x) => x.etat !== 'lecture' && x.etat !== 'passu' && x.etat !== 'bientot');
  return { relies: sus.filter((x) => BRILLE.includes(x.etat)).length, sur: sus.length, passu: liste.filter((x) => x.etat === 'passu').length, lecture: liste.some((x) => x.etat === 'lecture') };
}
