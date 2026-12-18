// ════════════════════════════════════════════════════════════════════════════
//  « AIDER À AMÉLIORER VRM » — LA RÈGLE DE LA MESURE D'USAGE (18 déc. 2026, lot pilotage-admin)
// ════════════════════════════════════════════════════════════════════════════
// Julien veut voir comment VRM est utilisée pour l'améliorer sans poser de questions : quand on se
// connecte, combien de temps, quels écrans, quels boutons (et lesquels JAMAIS), où un parcours
// s'arrête, quelle version de l'extension. Ce module PUR (aucun accès au navigateur) dit ce qui a le
// droit de sortir de l'appareil ; l'appareil (src/usage/collecte.js) ET le serveur
// (api/_lib/usage-pilotage.js) passent chaque lot par `normaliserUsage` (§11 : une seule règle).
//
// CE QUI SORT : des COMPTES sous des clés FERMÉES, pour UN jour (heure de Paris) :
//   m  minutes ACTIVES par heure (« 9 » : 12)      s  ouvertures de l'app (sessions)
//   f  écrans ouverts (liste `ECRANS`)              b  boutons touchés (liste `BOUTONS_USAGE`, fabriquée du code)
//   e  étapes de parcours (liste `ETAPES`)          a  type d'appareil (3 mots)
//   l  langue de l'app (5 codes)                    x  version de l'extension (« 5.646.0 ») ou « aucune »
//   r  erreurs de l'app (un nombre)
// CE QUI NE SORT JAMAIS : aucun texte tapé, aucun titre, prix, message, pseudo, e-mail, n° d'annonce,
// d'article ou de transaction, aucune adresse de page, aucune heure précise (l'heure ronde seule).
// Toute autre propriété du corps est jetée ; une clé hors liste est jetée ; chaque nombre est borné.
// Le serveur remplace l'identité par un PSEUDONYME (empreinte à clé secrète) et range un jour par ligne.
import { jourParis } from '../dateParis.js';
import { ECRANS } from '../../api/_lib/signalement.js';
import { BOUTONS_USAGE } from './boutons.js';

export { ECRANS, BOUTONS_USAGE };
export const VERSION_USAGE = 1;
export const CLE_CHOIX_USAGE = 'vrm_usage_aide';        // { on: false, at } = coupé ; absent = allumé (mesure d'audience exemptée, CNIL)
export const CLE_LOT_USAGE = 'vrm_usage_lot';
export const CLE_ENVOI_USAGE = 'vrm_usage_envoi_at';
export const ROUTE_USAGE = '/api/compte?mode=usage';
export const ENVOI_USAGE_MS = 5 * 60000;                 // un lot toutes les 5 minutes au plus (et à la fermeture)
export const INACTIF_MS = 3 * 60000;                     // une minute compte si l'on a touché l'app dans les 3 dernières
export const SESSION_PAUSE_MS = 30 * 60000;              // 30 min sans rien ⇒ la prochaine minute active ouvre une session
export const CONSERVATION_JOURS = 395;                   // 13 mois (rangé en base, purgé au-delà)
export const OCTETS_MAX = 6000;                          // un lot sérialisé ne dépasse jamais ça (le serveur refuse au-delà)
export const APPAREILS_USAGE = Object.freeze(['telephone', 'tablette', 'ordinateur']);
export const LANGUES_USAGE = Object.freeze(['fr', 'en', 'es', 'it', 'de']);
// Les étapes des PARCOURS (un parcours = des étapes dans l'ordre ; on compte les vendeurs qui atteignent
// chacune). Une étape est soit un écran (`ecran:x`), soit un bouton (`b:…`), soit une étape notée par le
// code au bon endroit (`noterUsage('fav-lance')`, src/usage/noter.js).
export const ETAPES = Object.freeze(['fav-ouvert', 'fav-lance', 'repub-lance', 'scan-ouvert', 'scan-lu', 'satisfaction-vue', 'satisfaction-repondue']);
export const PARCOURS = Object.freeze([
  { cle: 'favoris', etapes: ['e:fav-ouvert', 'e:fav-lance'] },
  { cle: 'republier', etapes: ['f:republier', 'e:repub-lance'] },
  { cle: 'premiers', etapes: ['f:premierspas', 'f:messites', 'f:extension'] },
  { cle: 'satisfaction', etapes: ['e:satisfaction-vue', 'e:satisfaction-repondue'] },
]);
// Quel site sert un écran (pour « quels sites ils utilisent ») — des écrans de la liste, rien d'autre.
export const SITE_DES_ECRANS = Object.freeze({
  plat_vinted: 'vinted', espace_vinted: 'vinted', vinted_annonces: 'vinted', stockvinted: 'vinted', vintedaccounts: 'vinted', favoris: 'vinted', republier: 'vinted',
  leboncoin: 'leboncoin', plat_leboncoin: 'leboncoin', espace_leboncoin: 'leboncoin',
  ebay: 'ebay', plat_ebay: 'ebay', espace_ebay: 'ebay', ebay_annonces: 'ebay', ebay_ventes: 'ebay', ebay_agent: 'ebay', ebay_messages: 'ebay',
  plat_vestiaire: 'vestiaire', espace_vestiaire: 'vestiaire',
});
export const SITES_USAGE = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
// Les FONCTIONS (la carte « utilisées / jamais ») : un nom court ⇒ les clés qui la prouvent.
export const FONCTIONS = Object.freeze({
  favoris: ['e:fav-ouvert', 'e:fav-lance', 'f:favoris', 'b:plus:favoris-ext'],
  republier: ['f:republier', 'e:repub-lance', 'b:geste:republier', 'b:action:republier'],
  scanner: ['e:scan-ouvert', 'e:scan-lu', 'b:action:scanner'],
  compta: ['f:compta', 'f:comptabilite', 'f:invoices'],
  colis: ['f:colis', 'f:retraits', 'b:geste:imprime', 'b:action:imprimer'],
  stock: ['f:inventory', 'f:garage', 'f:catalog'],
  ventes: ['f:ventes', 'f:sales', 'f:cat_ventes'],
  achats: ['f:achats', 'f:cat_achats'],
  annonces: ['f:annonces', 'f:cat_annonces'],
  messages: ['f:messages', 'f:cat_msg'],
  semaine: ['f:semaine', 'f:dashboard'],
  prixmarche: ['f:prixmarche'],
  automatisations: ['f:automatisations', 'b:plus:automatisations-ext'],
  communaute: ['f:communaute'],
  emails: ['f:emails'],
  parrainage: ['f:parrainage'],
  litiges: ['f:litiges'],
});
const BORNES = { minute: 60, sessions: 48, ecran: 500, bouton: 200, etape: 100, erreurs: 100 };
const BOUTONS_MAX_CLES = 80;
const RE_JOUR = /^\d{4}-\d{2}-\d{2}$/;
const RE_VERSION = /^\d{1,3}\.\d{1,4}\.\d{1,4}$/;
const entierBorne = (v, max) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);
export const versionExtValide = (v) => (v === 'aucune' || RE_VERSION.test(String(v || '')) ? String(v) : '');

// Le jour et l'heure de Paris d'un instant (les cases de la carte de chaleur).
export function jourHeureParis(ms) {
  try {
    const p = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms));
    const g = (t) => (p.find((x) => x.type === t) || {}).value || '';
    const jour = `${g('year')}-${g('month')}-${g('day')}`, heure = Number(g('hour'));
    if (RE_JOUR.test(jour) && Number.isInteger(heure) && heure >= 0 && heure < 24) return { jour, heure };
  } catch (_) {}
  const d = new Date(ms);
  return { jour: jourParis(ms), heure: d.getUTCHours() };   // secours : le jour de Paris de src/dateParis.js
}

export const lotUsageVide = (jour) => ({ v: VERSION_USAGE, j: jour });

// LE FILTRE. Ne garde que des clés fermées et des entiers bornés ; `null` si rien ne reste. Idempotent.
export function normaliserUsage(corps) {
  const c = objet(corps);
  if (!c || !RE_JOUR.test(String(c.j || ''))) return null;
  const out = { v: VERSION_USAGE, j: String(c.j) };
  let utile = false;
  const m = objet(c.m);
  if (m) { const o = {}; for (let h = 0; h < 24; h++) { const n = entierBorne(m[String(h)], BORNES.minute); if (n) o[String(h)] = n; } if (Object.keys(o).length) { out.m = o; utile = true; } }
  const s = entierBorne(c.s, BORNES.sessions); if (s) { out.s = s; utile = true; }
  const table = (src, liste, max, maxCles = Infinity) => {
    const x = objet(src); if (!x) return null;
    const o = {}; let k = 0;
    for (const cle of liste) { if (k >= maxCles) break; const n = entierBorne(x[cle], max); if (n) { o[cle] = n; k++; } }
    return k ? o : null;
  };
  const f = table(c.f, ECRANS, BORNES.ecran); if (f) { out.f = f; utile = true; }
  const b = table(c.b, BOUTONS_USAGE, BORNES.bouton, BOUTONS_MAX_CLES); if (b) { out.b = b; utile = true; }
  const e = table(c.e, ETAPES, BORNES.etape); if (e) { out.e = e; utile = true; }
  const r = entierBorne(c.r, BORNES.erreurs); if (r) { out.r = r; utile = true; }
  if (!utile) return null;
  if (APPAREILS_USAGE.includes(c.a)) out.a = c.a;
  if (LANGUES_USAGE.includes(c.l)) out.l = c.l;
  const x = versionExtValide(c.x); if (x) out.x = x;
  return out;
}

// Ajoute un compte à une table du lot (modifié et rendu) ; une clé hors liste ⇒ rien.
export function compterUsage(lot, sorte, cle, n = 1) {
  if (!lot || typeof lot !== 'object') return lot;
  const liste = sorte === 'f' ? ECRANS : sorte === 'b' ? BOUTONS_USAGE : sorte === 'e' ? ETAPES : null;
  if (!liste || !liste.includes(cle)) return lot;
  const t = objet(lot[sorte]) || {};
  t[cle] = (Number(t[cle]) || 0) + n;
  lot[sorte] = t;
  return lot;
}

// La clé d'un bouton touché, lue sur l'élément et ses parents (au plus 8) — seulement des ATTRIBUTS posés
// par le code (`data-geste`, `data-n-action`, `data-n-plus-entree`, `data-reglage-*`), jamais un texte.
export function cleBouton(el) {
  let n = el, k = 0;
  while (n && k < 8) {
    if (n.getAttribute) {
      const g = n.getAttribute('data-geste'); if (g && BOUTONS_USAGE.includes('geste:' + g)) return 'geste:' + g;
      const a = n.getAttribute('data-n-action'); if (a && BOUTONS_USAGE.includes('action:' + a)) return 'action:' + a;
      const p = n.getAttribute('data-n-plus-entree'); if (p && BOUTONS_USAGE.includes('plus:' + p)) return 'plus:' + p;
      if (n.attributes) for (const at of n.attributes) { if (at.name.startsWith('data-reglage-')) { const r = 'reglage:' + at.name.slice(13); if (BOUTONS_USAGE.includes(r)) return r; } }
    }
    n = n.parentNode; k++;
  }
  return '';
}
