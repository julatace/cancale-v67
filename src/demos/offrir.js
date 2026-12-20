// ═══════════════════════════════════════════════════════════════════════════
// « VOIR COMMENT ÇA MARCHE · 20 s » — L'OFFRE DE LA PREMIÈRE FOIS (20 déc. 2026, demos-anim).
// Chargé À LA DEMANDE (import dynamique) quand il ouvre un écran ou une fonction : jamais au démarrage.
// L'île (src/natif/ile.js) propose UNE fois la démo de cette fonction ; elle part seule (passable), attend qu'une feuille
// se ferme, et la démo reste rejouable depuis le « ? » de l'écran et Réglages → Aide. Proposée = notée (`vrm_demos_vues`),
// qu'il la regarde ou non : jamais deux fois (CLAUDE.md §2.10, « pas chiant »).
// Seulement pour un compte de moins de 30 jours : un vendeur installé connaît déjà ses écrans (aucune île pour lui).
// ═══════════════════════════════════════════════════════════════════════════
import { tr } from '../i18n/index.js';
import { montrerIle } from '../natif/ile.js';
import { exempleActif } from '../modeExemple.js';
import { AUTH, isCloudReady, load, save } from '../App.jsx';
import { CLE_DEMOS, aOffrir, noterDemo, demoDe } from './regle.js';
import { DEMOS } from './scenarios.js';

export const JOURS_NOUVEAU = 30;
export const secondes = (id) => Math.round(((DEMOS[id] && DEMOS[id].duree) || 20000) / 1000);
const nouveau = () => { try { const c = Date.parse(AUTH && AUTH.user && AUTH.user.created_at); return Number.isFinite(c) && Date.now() - c < JOURS_NOUVEAU * 864e5; } catch (_) { return false; } };
export const ouvrirDemo = (id) => { try { window.dispatchEvent(new CustomEvent('vrm:demo', { detail: id })); } catch (_) {} };

export function offrirDemo(id) {
  try {
    if (!isCloudReady() || !nouveau()) return false;
    const v = load(CLE_DEMOS, null);
    if (!aOffrir(v, id, { exemple: exempleActif() })) return false;
    save(CLE_DEMOS, noterDemo(v, id, 'offert'));
    const n = secondes(id);
    montrerIle({
      cle: 'demo-offre', t0: tr('demo.ile.t0'), t1: tr('demo.titre.' + id), icone: 'play', duree: 9000, attendre: true,
      actions: [{ libelle: tr('demo.ile.voir', { n }), faire: () => ouvrirDemo(id), attrs: { 'data-demo-offre-voir': id } }],
      attrs: { 'data-demo-offre': id },
    });
    return true;
  } catch (_) { return false; }
}
export const offrirPourEcran = (ecran) => { const id = demoDe(ecran); return id ? offrirDemo(id) : false; };
