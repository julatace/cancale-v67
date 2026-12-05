// api/_lib/versement-email.js
// ────────────────────────────────────────────────────────────────────────────
// (5 déc., revue des familles d'e-mails) UN VERSEMENT SE CONSTATE (§5 « Les emails » :
// le sujet d'abord ; une condition ne constate rien).
//
// La ligne `email_final_*` est une SOURCE de la date de versement (src/App.jsx
// `datesDeVersement`, api/_lib/depart-vente.js) : elle date le CA déclaré. Avant, le
// mot du corps suffisait, dans n'importe quelle phrase : « l'argent sera disponible
// dans ton porte-monnaie une fois que l'acheteur aura confirmé » (une VENTE : elle
// devenait un versement, sans vente rangée ni anti double vente), « si l'acheteur ne
// signale rien, 41,00 € seront disponibles… » (commande livrée), « le montant sera
// viré sur ton compte bancaire » (le transfert bancaire, une famille connue par son
// sujet — compté deux fois).
// Désormais :
//   · le SUJET qui dit « transaction (est) finalisée » décide ;
//   · sinon une phrase du CORPS qui le CONSTATE (présent ou passé), jamais une phrase
//     au futur / conditionnel ni sous condition (« si », « une fois que », « dès que »…) ;
// (La famille connue PAR SON SUJET — transfert bancaire, remboursement… — est écartée
// en amont par la route : le corps ne décide plus pour elle.)
// Pur : aucune lecture, aucune écriture (scripts/audit-email-sujet-dabord.cjs).
// ────────────────────────────────────────────────────────────────────────────

const normaliser = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const phrases = (texte) => String(texte || '').split(/[.!?;\n\r]+/).map(normaliser).filter(Boolean);
const SUJET_FINALISE = /transaction\s+(?:est\s+)?finalis/i;
const VERSEMENT = [
  /transaction\s+(?:est\s+)?finalise/,
  /\bvire\s+sur\s+ton\s+compte/,
  /ajoutee?s?\s+(?:a|dans)\s+ton\s+porte-monnaie/,
  /disponibles?\s+(?:dans|sur)\s+ton\s+porte-monnaie/,
];
// La condition, l'échéance (les mêmes mots que la règle des colis, api/_lib/etat-colis-email.js).
const CONDITION = /(?:^|[\s,:(])(?:si|s'il|s'ils|s'elle|sinon|une\s+fois|lorsque|lorsqu'|quand|des\s+que|des\s+qu'|tant\s+que|au\s+cas\s+ou|en\s+cas|dans\s+le\s+cas|a\s+defaut|faute\s+d|sans\s+quoi)(?=[\s,'’]|$)/;
// Le futur et le conditionnel : la phrase n'annonce qu'un avenir.
const FUTUR = /\b(?:sera|seront|serait|seraient|va\s+etre|vont\s+etre|pourra|pourras|pourront|recevras|recevrez|devrait|devraient|aura|auront|bientot|prochainement)\b/;

export function versementConstate(sujet, corps) {
  const s = String(sujet || '');
  if (SUJET_FINALISE.test(s)) return true;
  return phrases(corps).some((p) => !CONDITION.test(p) && !FUTUR.test(p) && VERSEMENT.some((r) => r.test(p)));
}
