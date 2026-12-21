// (19 déc., app-intelligente) L'île d'un message du robot qui guide — sans dépendance à l'app (le banc
// scripts/bancs/robot-guide.cjs la rend telle quelle). Le titre, la phrase (≤ 8 mots), « Pourquoi je te dis ça » au toucher,
// UN geste (plein), puis le refus doux (Plus tard / Non merci ; Ignorer pour ce qui ne va pas).
import { tr } from '../i18n/index.js';

const aller = (g) => { if (!g || !g.tab) return; try { window.dispatchEvent(new CustomEvent('vrm:sante-aller', { detail: g })); } catch (_) {} };

export function texteMessage(msg) {
  const v = { ...(msg.vars || {}) };
  return { t0: tr(`rg.${msg.id}.t0`, v), t1: tr(`rg.${msg.id}.t1`, v), p: tr(`rg.${msg.id}.p`, v), g: tr(`rg.${msg.id}.g`, v) };
}
// L'île d'un message : le titre, la phrase (≤ 8 mots), « Pourquoi je te dis ça » au toucher, UN geste, puis le refus doux.
export function ileDuMessage(msg, { surReponse, onFin } = {}) {
  const t = texteMessage(msg);
  const anomalie = msg.sorte === 'anomalie';
  const rep = (etat) => () => { if (surReponse) surReponse(msg, etat); };
  return {
    cle: 'guide:' + msg.id, sorte: 'conseil', t0: t.t0, t1: t.t1, attendre: true, duree: 12000,
    // Les attitudes du robot (src/robot/Robot.jsx ATTITUDES) : il lit, puis sourit (bravo), relie (je vois), pose (astuce), plisse les yeux (ne va pas).
    robot: anomalie ? ['lit', 'souci'] : msg.sorte === 'bravo' ? ['lit', 'bien'] : msg.sorte === 'explique' ? ['lit', 'relie'] : ['pose'],
    // Comme « Reconnu par VRM » (src/natif/ile.css `data-n-ile-boutons`) : la pilule d'abord, calme ; un toucher la déplie —
    // « Pourquoi je te dis ça », puis les réponses (deux touches côte à côte) et le geste, le plein en dernier, sur toute la largeur.
    detail: [{ cle: 'pourquoi', icone: 'info', t0: tr('rg.pourquoi'), t1: t.p, attrs: { 'data-robot-pourquoi': msg.id },
      actions: [
        ...(anomalie ? [{ libelle: tr('rg.ignorer'), forme: 'touche', faire: rep('ignore'), attrs: { 'data-robot-guide-ignorer': msg.id } }]
          : [{ libelle: tr('rg.plusTard'), forme: 'touche', faire: rep('plustard'), attrs: { 'data-robot-guide-plustard': msg.id } },
            { libelle: tr('rg.nonMerci'), forme: 'touche', faire: rep('non'), attrs: { 'data-robot-guide-non': msg.id } }]),
        ...(msg.geste ? [{ libelle: t.g, forme: 'plein', faire: () => { rep('fait')(); aller(msg.geste); }, attrs: { 'data-robot-guide-geste': msg.id } }] : []),
      ] }],
    attrs: { 'data-robot-guide': msg.id, 'data-robot-guide-sorte': msg.sorte, 'data-robot-guide-ev': String(msg.evenement).slice(0, 60) },
    onFin: () => { if (onFin) onFin(); },
  };
}

