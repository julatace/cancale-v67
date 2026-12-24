// ═══════════════════════════════════════════════════════════════════════════
// « UN ARTICLE DORT » — LA NOTIFICATION (22 déc. 2026, lot finitions-22dec, choix de Julien : « alerte sur les
// articles qui stagnent »)
// ═══════════════════════════════════════════════════════════════════════════
// La règle et les mots : src/articleDort.js (pur, importé tel quel). Deux sources, aucun verdict recalculé :
//   · Vinted : l'app (les annonces en ligne, `baisseConseillee`) appelle `/api/push` (action `dort`) avec les entrées
//     (identité, prix lu, verdict, prix conseillé et plancher, N°) — jamais un titre ;
//   · eBay : la lecture « Qui dorment » (api/_lib/ebay-dormantes.js, `dormantesDe`) donne SES dormantes ici même.
//   · ÉTEINTE PAR DÉFAUT : seul `push_prefs.dort === true` l'allume ; la famille « Rappels » décide aussi, heures
//     calmes et plafonds de `sendPushToAll` compris ;
//   · UNE PAR ARTICLE, sauf s'il se remet à dormir après une baisse ; UNE PAR JOUR au plus, qui regroupe ;
//   · le mémo `vrm_dort_dit` (écrit par le serveur seul) est écrit AVANT d'envoyer — illisible ou pas écrit ⇒ rien.
// Rien n'est baissé, republié ni envoyé aux favoris ici : le geste reste SON toucher dans l'app.
// ═══════════════════════════════════════════════════════════════════════════
import { CAT_DORT, MEMO_DORT_DIT, aNotifierDort, texteDort, vueDort } from '../../src/articleDort.js';
import { MEMO_BAISSE_DIT } from '../../src/baisseProposee.js';
import { getRowVendeur, ecrireVendeur } from './veille-chiffres.js';
import { proprietaireCourant } from './owner.js';
import { sendPushToAll, pushCategorieActive, prefsDuVendeur, langueDuVendeur } from './push.js';
import { lienNotif } from './lien-notif.js';

export const dortAllume = (prefs) => !!(prefs && typeof prefs === 'object' && prefs.dort === true);

// `prefs()` : push_prefs (null = pas su ⇒ le défaut : éteinte). `getRow(id)` : objet · null · undefined (pas su).
// `ecrire(id, data)` : vrai si la base a confirmé. `pousser(notif)` : `sendPushToAll`. `active()` : la famille.
export async function notifierDort({ entrees, prefs, getRow, ecrire, pousser, active = async () => true, langue = async () => 'fr', maintenant = Date.now() }) {
  if (!dortAllume(await prefs())) return { envoye: false, n: 0, raison: 'désactivé par le vendeur' };
  if (!(await active())) return { envoye: false, n: 0, raison: 'désactivé par le vendeur' };
  const memo = await getRow(MEMO_DORT_DIT);
  const baisseDit = await getRow(MEMO_BAISSE_DIT);
  const d = aNotifierDort({ memo, entrees, baisseDit: baisseDit === undefined ? null : baisseDit, maintenant });
  if (!d.neuves) return { envoye: false, n: 0, raison: d.raison };
  if (!(await ecrire(MEMO_DORT_DIT, d.memoApres))) return { envoye: false, n: 0, raison: 'mémo non écrit — rien envoyé' };
  // (24 déc.) dans la langue du vendeur (api/_lib/dort-textes.js) ; `langue()` pas su ⇒ le français.
  let lang = 'fr'; try { lang = (await langue()) || 'fr'; } catch (_) { lang = 'fr'; }
  const txt = texteDort(d.neuves, lang);
  if (!txt) return { envoye: false, n: 0, raison: 'texte vide' };
  const v = vueDort(d.neuves);
  const envoi = await pousser({ cat: CAT_DORT, ...txt, tag: 'vrm-dort-' + d.memoApres.jour,
    cle: 'dort:' + d.neuves.map((e) => `${e.cle}@${e.prixC}`).join(',').slice(0, 140), url: lienNotif('annonces', v) });
  return { envoye: true, n: d.neuves.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

// La version « route » (`/api/push`, action `dort`) : au nom du vendeur de la session.
export async function notifierDortDuVendeur(body, { maintenant = Date.now() } = {}) {
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const r = await notifierDort({ entrees: body && body.entrees, prefs: prefsDuVendeur, getRow: getRowVendeur, ecrire: ecrireVendeur, pousser: sendPushToAll, langue: langueDuVendeur,
    active: () => pushCategorieActive(CAT_DORT), maintenant });
  return { status: /illisible|non écrit/.test(String(r.raison || '')) ? 503 : 200, ...r };
}
