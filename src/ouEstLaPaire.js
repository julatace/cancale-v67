// ════════════════════════════════════════════════════════════════════════════
//  OÙ EST LA PAIRE ? (1er déc. 2026, lot ou-est-la-paire — validé par Julien : « tout doit être parfait », « pas de
//  frictions »). Une vente arrive : depuis la pop-up de l'événement, la ligne de la vente ou sa fiche, UN toucher montre
//  en très grand le N° et sa place dans le Stock (meuble, rangée, case), avec le mini-plan du meuble, case allumée.
//
//  Module PUR (aucun React, aucune lecture de la base) : la feuille (src/OuEstLaPaire.jsx) et
//  scripts/audit-ou-est-la-paire.cjs exécutent les MÊMES fonctions. AUCUNE règle neuve :
//    · la PLACE = `emplacementDe` de « la paire à sortir » (src/paireASortir.js) : la case de CE N° dans `vrm_slots`,
//      jamais un titre ; « pas su » se dit (sans N°, pas rangée, meuble disparu, case hors du meuble, N° en double) ;
//    · le MINI-PLAN = `planAutour` (même module) ; la phrase courte = `aideLieu` (mêmes clés `sortir.aide.*`).
//  ⚠️ L'IDENTITÉ (§5) : l'appelant donne le N° déjà trouvé PAR IDENTITÉ (le bordereau de SA transaction, la fiche de SON
//     annonce, le N° posé par le serveur dans l'événement de vente). Ici on ne cherche JAMAIS un N° d'après un titre :
//     sans N°, la feuille dit « pas de N° » et rien d'autre. Deux paires présentes sous le même N° ⇒ aucune case
//     montrée (la case peut être celle de l'autre) : « vérifie le carton ».
// ════════════════════════════════════════════════════════════════════════════
import { emplacementDe, planAutour, aideLieu, cleDefaut } from './paireASortir.js';

export const EVT_OU_EST = 'vrm:ou-est';
const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Les N° en double publiés par l'app (`vrm_num_doublons` = { nums: [...] }) ⇒ Set de clés.
export function doublonsDe(dbl, cle = cleDefaut) {
  const l = estObjet(dbl) && Array.isArray(dbl.nums) ? dbl.nums : [];
  return new Set(l.map((x) => cle(x)).filter(Boolean));
}

// LA RÉPONSE pour UN N°. Rend { num, cle, lieu, raison, plan, aide } — `lieu` null ⇒ `raison` ∈ 'sansNumero' ·
// 'pasRange' · 'meubleAbsent' · 'horsMeuble' · 'doublon' · 'rienRange' (aucun meuble créé : le Stock n'est pas utilisé).
export function ouEstLaPaire(num, { slots = null, meubles = null, doublons = null, cle = cleDefaut } = {}) {
  const n = num == null ? '' : String(num).trim();
  const k = n ? cle(n) : '';
  if (!k) return { num: '', cle: '', lieu: null, raison: 'sansNumero', plan: null, aide: null };
  const ms = Array.isArray(meubles) ? meubles.filter(Boolean) : [];
  const e = emplacementDe(n, { slots: estObjet(slots) ? slots : {}, meubles: ms, doublons, cle });
  if (!e.lieu) return { num: n, cle: k, lieu: null, raison: !ms.length && e.raison !== 'doublon' ? 'rienRange' : e.raison, plan: null, aide: null };
  return { num: n, cle: k, lieu: e.lieu, raison: null, plan: planAutour(e.lieu, slots, { max: 6 }), aide: aideLieu(e.lieu) };
}

// Le geste des écrans : demander la feuille pour CE N° (rien n'est cherché ici ; un N° vide ne demande rien).
export function demanderOuEst(num, extra = {}) {
  const n = num == null ? '' : String(num).trim();
  if (!n || n.length > 32) return false;
  try { window.dispatchEvent(new CustomEvent(EVT_OU_EST, { detail: { num: n, titre: typeof extra.titre === 'string' ? extra.titre.slice(0, 120) : '', photo: typeof extra.photo === 'string' ? extra.photo : '' } })); return true; } catch (_) { return false; }
}
