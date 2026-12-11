// ═══════════════════════════════════════════════════════════════════════════
// LA FICHE DE FACTURATION PARTAGÉE (11 déc., budget-stable) — sortie TELLE QUELLE de src/FacturePro.jsx
// ═══════════════════════════════════════════════════════════════════════════
// Ma journée (src/ecrans/Comptabilite.jsx) ne publie la TVA sur marge que pour le régime « marge » : pour lire ce
// régime elle chargeait tout src/FacturePro.jsx (et ses règles) à l'ouverture. La lecture, l'état partagé et le
// régime vivent ici ; FacturePro.jsx les importe (le MÊME état : une seule lecture en vol, les mêmes écoutes).
// ═══════════════════════════════════════════════════════════════════════════
import { COULEURS } from './couleurs.js';

export const ID_CFG = 'vrm_pro_facture';
export const VIDE = { nom: '', forme: '', siret: '', adresse: '', codePostal: '', ville: '', tva_regime: '', tva_taux: '', tva: '', rcs: '', capital: '', email: '', telephone: '', prefixe: 'FA', couleur: COULEURS[0], logo: '', note: '', message: '', mentionPaiement: '', envoiPar: 'vrm', copie: true, envoiAuto: false, messageConv: '', messageConvLangue: '', convAuto: false };

// ── Une seule lecture de la fiche pour tout l'écran (trois états) ────────────
const _ecoutesCfg = new Set(); let _cfg; // undefined en cours · null pas su · objet
export const cfgFiche = () => _cfg;
export const ecouterCfg = (f) => { _ecoutesCfg.add(f); };
export const oublierCfg = (f) => { _ecoutesCfg.delete(f); };
export function poserCfg(v) { _cfg = v; _ecoutesCfg.forEach((f) => { try { f(v); } catch (_) {} }); }
// (11 nov., intégration) UNE lecture en vol pour toutes les cartes qui montent ensemble (Ma journée,
// Argent, TVA sur marge : jusqu'à 5 lectures identiques au démarrage — budget-vitesse). Rien n'est
// gardé après la réponse : un « pas su » (null) relit à la prochaine demande.
let _cfgEnVol = null;
export function lireCfgPartagee(deps) {
  if (_cfgEnVol) return _cfgEnVol;
  const p = Promise.resolve().then(() => (deps.lireReglageMontage || deps.lireReglage)(ID_CFG)).finally(() => { if (_cfgEnVol === p) _cfgEnVol = null; });
  _cfgEnVol = p; return p;
}
// (9 nov., soir) « Ma configuration » écrit aussi cette fiche (SIRET et ce que le registre
// propose, sur son « C'est bon ») : elle annonce la ligne ENTIÈRE qu'elle vient d'écrire,
// la lecture partagée la reprend (sinon « Ma facture » montrerait l'ancienne).
if (typeof window !== 'undefined') {
  try { window.addEventListener('vrm:fiche-facturation', (e) => { const d = e && e.detail; if (d && typeof d === 'object') poserCfg({ ...VIDE, ...migrerAncienne(d) }); }); } catch (_) {}
}
// (11 nov., lot tva-marge) Le régime de TVA de SA fiche, pour qui n'affiche pas l'écran (la
// Comptabilité ne publie la TVA sur marge que pour « marge ») : '' = pas choisi, null = pas su.
export async function regimeTvaFiche(deps) {
  if (_cfg === undefined || _cfg === null) {
    try { const d = await lireCfgPartagee(deps); if (d === null || d === undefined) return null; if (_cfg === undefined || _cfg === null) poserCfg({ ...VIDE, ...migrerAncienne(d) }); } catch (_) { return null; }
  }
  return _cfg ? String(_cfg.tva_regime || '') : null;
}
// La fiche d'avant (16 oct.) : `tauxTva` « 0 » = franchise. On ne DEVINE pas
// le régime à partir de rien : un taux > 0 dit « TVA classique », « 0 » ne dit
// rien de sûr (franchise ou marge) — il reste à choisir.
export function migrerAncienne(d) {
  const x = { ...(d || {}) };
  if (!x.tva_regime && x.tauxTva && Number(String(x.tauxTva).replace(',', '.')) > 0) { x.tva_regime = 'normal'; x.tva_taux = Number(String(x.tauxTva).replace(',', '.')); }
  return x;
}
