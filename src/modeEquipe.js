// ═══════════════════════════════════════════════════════════════════════════
// LE MODE ÉQUIPE, MIS DE CÔTÉ (20 déc. 2026, décision de Julien : « mets-le arrive bientôt, on le fera plus tard »)
// ═══════════════════════════════════════════════════════════════════════════
// Le mode équipe (migration 016 : inviter un aide, l'aide qui accepte et voit les colis du vendeur) est FERMÉ :
//   · Paramètres → Équipe : la rangée reste visible, avec un badge « Bientôt », inerte (aucun panneau, aucune invitation) ;
//   · la porte de l'aide (`PorteEquipe`, App.jsx) ne lit plus `/api/compte?mode=equipe` : chacun ouvre SA boutique ;
//   · la fiche d'aide « Inviter un aide pour les colis » se tait.
// TOUT le code reste (EquipeSetting, ColisEquipe, InvitationsEquipe, la route, la 016 jamais appliquée) : le rouvrir =
// passer `MODE_EQUIPE_OUVERT` à `true` (comme `CHOIX_LANGUE_OUVERT`, src/i18n/index.js). Aucune donnée n'est touchée.
// Contrôle : scripts/audit-equipe-bientot.cjs (et --mutation : le drapeau rouvert doit le faire passer au ROUGE).
// Le crochet de banc `__vrmBancEquipe` rouvre le mode pour les bancs qui jugent ses écrans (equipe, vendeurs-differents).
export const MODE_EQUIPE_OUVERT = false;
export const modeEquipeOuvert = () => MODE_EQUIPE_OUVERT || (typeof globalThis !== 'undefined' && globalThis.__vrmBancEquipe === true);
