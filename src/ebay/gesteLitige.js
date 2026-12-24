// ── src/ebay/gesteLitige.js — le geste d'une ligne de litige à l'écran (24 déc., lot ebay-litiges) ──────────────────────
// Une ligne dont le geste porte `vrm` (un retour / litige eBay que VRM sait traiter, src/litiges.js `gesteDe`,
// src/ebay/litigeCible.js) ouvre l'écran de VRM pour CE litige ; sinon le lien vers le site, comme avant.
import { tr } from '../i18n/index.js';
import { ouvrirLitigeEbay, vrmSaitRepondre } from './litigeCible.js';

export const gesteDansVrm = (g) => !!(g && g.vrm && vrmSaitRepondre(g.vrm));
// Le libellé : « Répondre dans VRM » quand VRM le fait, sinon celui du site.
export const libelleGeste = (g, defaut) => (gesteDansVrm(g) ? tr('elit.repondreVrm') : (defaut != null ? defaut : (g && g.libelle) || ''));
// Le clic : dans VRM (le lien du site n'est pas suivi), sinon rien (le lien `href` fait le reste).
export const clicGeste = (g) => (gesteDansVrm(g) ? (e) => { if (e && e.preventDefault) e.preventDefault(); ouvrirLitigeEbay(g.vrm); } : undefined);
// Les attributs d'un lien ou d'un bouton : pas d'onglet neuf quand VRM ouvre lui-même son écran.
export const lienGeste = (g) => (gesteDansVrm(g) ? { href: undefined, onClick: clicGeste(g), 'data-litige-vrm': g.vrm.sorte + ':' + g.vrm.id } : { href: g && g.url, target: '_blank', rel: 'noreferrer' });
