// ════════════════════════════════════════════════════════════════════════════
//  LA CLÉ D'UNE COPIE D'ÉCRAN (31 déc. 2026 — Julien : « Je suis sur Vinted et ça me montre eBay »)
//
//  La copie d'un écran (src/copieEcran.js) était rangée par compte VRM et par ÉCRAN seulement : « Ventes » pris dans eBay (0,00 €, « Aucune
//  vente eBay ») se montrait au-dessus des Litiges de Vinted. Une copie est maintenant rangée ET relue par :
//    compte VRM + écran + site + section + onglet (À envoyer, Litiges…) + comptes choisis + filtres et tris retenus + offre.
//  Pas de copie EXACTE ⇒ aucune copie (l'attente à la forme de l'écran), jamais celle d'à côté.
//
//  UNE fonction, `contexteCopie(tab, etat, stock, uid)`, pour les trois moments : la prise (src/App.jsx `CaptureCopie`), la relecture dans
//  l'app et au toucher d'un onglet, et la peinture d'avant l'app (src/ouvertureInstantanee.js, `etatOuverture`). Elle ne lit que l'état de
//  l'écran (`sub`, `colis`, `zone`) et le stockage de l'appareil, donc la même réponse avant et après le chargement de l'app. Rien n'est écrit.
// ════════════════════════════════════════════════════════════════════════════
import { estTacheSite, siteDeTache, sectionDeTache } from './navigationTache.js';
import { compteReprise, ecransDeVue, lireCarte, CLE_REPRISE_ECRANS } from './repriseSynchro.js';
import { choixPourSite, CLE_CHOIX_COMPTES } from './compteChoix.js';
import { cleAboDernier } from './porteHorsLigne.js';

const texte = (stock, k) => { try { return stock ? stock.getItem(k) : null; } catch (_) { return null; } };
const json = (stock, k) => { try { return JSON.parse(texte(stock, k) || 'null'); } catch (_) { return null; } };
// Ce que l'écran retient sur l'appareil et qui change CE QU'IL MONTRE.
const RETENUS = Object.freeze({
  achats: ['vrm_achats_case', 'vrm_achats_onglet_vu', 'vrm_achats_onglet', 'vrm_achats_vue', 'vrm_achats_vue_tel'],
  annonces: ['vrm_annonces_facettes', 'vrm_annonces_vue_tel'],
  compta: ['vrm_compta_periode', 'vrm_compta_periode_benef', 'vrm_argent_analyses_periode'],
});
const COMMUNS = ['vrm_onglets_rangement'];
const court = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

export function contexteCopie(tab, { sub = null, colis = null, zone = '' } = {}, stock = null, uid = '') {
  const p = [];
  if (estTacheSite(tab)) {
    const site = String(siteDeTache(tab, sub) || ''), section = String(sectionDeTache(tab, sub) || '');
    p.push('s=' + site + (section && section !== tab ? '.' + section : ''));
    if (tab === 'ventes') p.push('o=' + (colis || 'envoyer'));
    if (tab === 'messages') p.push('z=' + String(zone || ''));
    const carte = lireCarte(json(stock, CLE_REPRISE_ECRANS), uid); const c = compteReprise(carte, site);
    p.push('c=' + String(c != null ? c : choixPourSite(texte(stock, CLE_CHOIX_COMPTES), site) || ''));
  }
  const vus = [];
  const f = json(stock, 'vrm_filtre_plateformes'); if (f && typeof f === 'object') for (const k of Object.keys(f).sort()) if (k.includes(tab)) vus.push([k, f[k]]);
  const carte = lireCarte(json(stock, CLE_REPRISE_ECRANS), uid);
  for (const k of Object.keys((carte && carte.vues) || {}).sort()) { let ici = false; try { ici = ecransDeVue(k).includes(tab); } catch (_) { ici = false; } if (ici) vus.push([k, (carte.vues[k] || {}).valeur]); }
  for (const k of [...COMMUNS, ...(RETENUS[tab] || [])]) { const v = texte(stock, k); if (v != null) vus.push([k, v]); }
  p.push('f=' + court(JSON.stringify(vus)));
  const abo = json(stock, cleAboDernier(uid)); const vc = json(stock, 'vrm_voir_comme');
  p.push('e=' + String((vc && vc.vue) || '') + '/' + String((abo && abo.x && abo.x.plan) || ''));
  return p.join('|');
}

// L'état dans lequel l'app OUVRIRA cet écran : la reprise (`r`, src/repriseSynchro.js `ecranAOuvrir`), sinon un lien `?tab=` SEUL (l'app
// l'ouvre sans site demandé), sinon Ma journée. Pas sûr (un lien qui porte autre chose, une reprise sans son site) ⇒ null : aucune copie.
export function etatOuverture(ecran, { reprise = null, search = '', caseVentes = null } = {}) {
  if (!estTacheSite(ecran)) return {};
  if (reprise && reprise.tab === ecran) return reprise.sub && !reprise.vue ? { sub: reprise.sub, colis: reprise.colis || caseVentes, zone: '' } : null;
  const q = String(search || '').replace(/^\?/, '').split('&').filter(Boolean);
  return q.length === 1 && q[0] === 'tab=' + ecran ? { sub: 'ventes', colis: caseVentes, zone: '' } : null;
}

// La clé sous laquelle ranger la copie qu'on va prendre : `attendue` (celle du dernier rendu de la coque), `lue` (maintenant), `vue` (la dernière lue
// différente). La même qu'au rendu, ou la même deux fois de suite ⇒ elle ; sinon rien n'est pris (`prendre: null`), on la retient. Jamais une clé pas sûre.
export function ctxAPrendre(attendue, lue, vue = null) {
  if (!lue || String(lue).startsWith('inconnu:')) return { prendre: null, vu: null };
  return lue === attendue || lue === vue ? { prendre: lue, vu: lue === attendue ? null : lue } : { prendre: null, vu: lue };
}
