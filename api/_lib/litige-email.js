// api/_lib/litige-email.js
// ────────────────────────────────────────────────────────────────────────────
// (1er déc., bug-litige-email) UN ACHETEUR A SIGNALÉ UN PROBLÈME : VINTED SUSPEND LA VENTE.
//
// Mesuré dans sa base (lecture seule, 1er déc.) : 3 e-mails de novembre, tous rangés
// « aucune règle ne le reconnaît » — donc AUCUNE notification, alors que Vinted
// SUSPEND la commande et donne 48 h pour proposer une solution (sinon il tranche,
// souvent par un remboursement). Deux formes, mot pour mot :
//   · « L'acheteur a signalé un problème avec la commande <article> : réponds d'ici
//       le <date> » — corps : « … a été endommagée pendant le transport. Examine le
//       problème et propose une solution dans les 48 heures. Nous avons suspendu la
//       commande … » ;
//   · « Action requise : problème avec la commande « <article> » » — corps :
//       « L'acheteur a signalé un problème avec la commande « … ». Consulte les
//       détails et propose une solution. Nous avons suspendu la commande … ».
// Le lien « Voir le litige » mène (lien de suivi `links.vinted.com/t/<base64>`) à la
// CONVERSATION de la commande (`/inbox/<uuid>`) : son identité, lue par
// `conversationVinted` — jamais le titre (§5, le titre n'est qu'un libellé).
//
// ⚠️ « Action requise : le colis semble avoir été perdu » est une AUTRE famille
//    (`colisPerdu`, api/_lib/etat-colis-email.js) : elle n'entre pas ici.
// ⚠️ Rien n'est deviné : l'échéance est celle ÉCRITE (sujet, ou « dans les 48 heures »
//    du corps) ; absente ⇒ la notification ne dit pas d'échéance.
//
// Pur : aucune lecture, aucune écriture (scripts/audit-litige-email.cjs).
// ────────────────────────────────────────────────────────────────────────────

import { SUJET_SIGNALE, SUJET_PROBLEME, limiteDuSignalement } from '../../src/litiges.js';

const plat = (s) => String(s || '').replace(/[ ‌​]/g, ' ').replace(/\s+/g, ' ').trim();
const nettoyerArticle = (a) => plat(a).replace(/^[«"“'\s]+|[»"”'\s.]+$/g, '').slice(0, 140);
// Le corps le confirme : un signalement de l'acheteur, ou la commande SUSPENDUE.
const CORPS_SUSPENDU = /a signal[ée] (?:que|un probl[èe]me|des dommages)|suspendu la commande/i;
const DELAI_H = /dans les\s+(\d{1,3})\s+heures/i;

// Les MÊMES sujets que l'écran « Retours et litiges » (src/litiges.js : une règle, un propriétaire).
// Rend null (ce n'est pas un litige ouvert par l'acheteur) ou { article, limite, delaiH } — chaque champ LU :
// `limite` = l'instant ISO écrit dans le sujet (heure de Paris), sinon '' ; `delaiH` = « dans les N heures » du corps.
export function lireLitigeVinted({ subject = '', text = '', recuLe = '' } = {}) {
  const s = plat(subject);
  let article = '', limite = '';
  const m1 = SUJET_SIGNALE.exec(s);
  const m2 = m1 ? null : SUJET_PROBLEME.exec(s);
  if (m1) { article = nettoyerArticle(m1[1]); const l = m1[2] && recuLe ? limiteDuSignalement(m1[2], recuLe) : null; limite = l ? l.iso : ''; }
  else if (m2) article = nettoyerArticle(m2[1]);
  else return null;
  const corps = plat(text);
  if (corps && !CORPS_SUSPENDU.test(corps)) return null;   // un corps lu qui ne parle ni de signalement ni de suspension : pas ce cas
  const d = DELAI_H.exec(corps);
  const delaiH = d && Number(d[1]) > 0 && Number(d[1]) <= 240 ? Number(d[1]) : null;
  return { article, limite, delaiH };
}

export const FAMILLE_LITIGE = "litige ouvert par l'acheteur";
