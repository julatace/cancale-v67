// ═══════════════════════════════════════════════════════════════════════════
// « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » — LA NOTIFICATION (1er déc. 2026, lot baisse-notif)
// ═══════════════════════════════════════════════════════════════════════════
// La règle et les mots : src/baisseProposee.js (pur, importé tel quel). L'écran Annonces calcule les propositions
// (relevés « plus vue », règle de baisse, plancher, garde du prix) et appelle `/api/push` (action `baisse`) avec les
// NEUVES : identité (vinted:compte:id), prix, prix proposé, jours, N° — jamais un titre ni un acheteur.
//   · ALLUMÉE par défaut (sa décision du 1er déc.) : seul `push_prefs.baisse === false` (Réglages → Notifications)
//     l'éteint ; la famille « Rappels » décide aussi, heures calmes et regroupement de `sendPushToAll` compris ;
//   · UNE PAR ANNONCE ET PAR PÉRIODE (les jours de sa règle de compte, 7 à 30) : le mémo `vrm_baisse_dit` (écrit par
//     le serveur seul) retient chaque identité, écrit AVANT d'envoyer — illisible ou pas écrit ⇒ rien n'est envoyé ;
//     deux appareils qui appellent en même temps n'envoient qu'une fois (relu juste avant l'écriture) ;
//   · UNE NOTIFICATION PAR JOUR AU PLUS (jour de Paris), qui regroupe ; le toucher ouvre Annonces sur les propositions.
// Rien n'est baissé ici : le geste « Baisser » est SON toucher dans l'app (la porte, l'extension, ses plafonds).
// ═══════════════════════════════════════════════════════════════════════════
import { CAT_BAISSE, MEMO_BAISSE_DIT, texteBaisse, propositionsPropres } from '../../src/baisseProposee.js';
import { jourParis } from '../../src/essoufflement.js';
import { getRowVendeur, ecrireVendeur } from './veille-chiffres.js';
import { proprietaireCourant } from './owner.js';
import { sendPushToAll, pushCategorieActive, prefsDuVendeur } from './push.js';
import { lienNotif } from './lien-notif.js';

export const baisseAllumee = (prefs) => !(prefs && typeof prefs === 'object' && prefs.baisse === false);
const JOUR = 864e5;
export const URL_BAISSE = lienNotif('annonces', { site: 'vinted', cible: 'baisse' });

// `prefs()` : push_prefs (null = pas su ⇒ le défaut : allumée). `getRow(id)` : objet · null · undefined (pas su).
export async function notifierBaisses({ propositions, prefs, getRow, ecrire, pousser, active = async () => true, maintenant = Date.now() }) {
  const l = propositionsPropres(propositions);
  if (!l.length) return { envoye: false, n: 0, raison: 'aucune proposition valable' };
  if (!baisseAllumee(await prefs())) return { envoye: false, n: 0, raison: 'désactivé par le vendeur' };
  if (!(await active())) return { envoye: false, n: 0, raison: 'désactivé par le vendeur' };
  const memo = await getRow(MEMO_BAISSE_DIT);
  if (memo === undefined) return { envoye: false, n: 0, raison: 'mémo illisible — rien envoyé' };
  const m = memo && typeof memo === 'object' ? memo : {};
  const cles = {};
  for (const [k, v] of Object.entries(m.cles && typeof m.cles === 'object' ? m.cles : {})) { const at = Number(v); if (Number.isFinite(at) && maintenant - at < 60 * JOUR) cles[k] = at; }
  const neuves = l.filter((p) => !(cles[p.cle] && maintenant - cles[p.cle] < p.periode * JOUR));
  if (!neuves.length) return { envoye: false, n: 0, raison: 'déjà proposée dans la période' };
  const jour = jourParis(maintenant);
  if (m.jour === jour) return { envoye: false, n: 0, raison: 'déjà une aujourd’hui' };
  for (const p of neuves) cles[p.cle] = maintenant;
  if (!(await ecrire(MEMO_BAISSE_DIT, { jour, cles, at: new Date(maintenant).toISOString() }))) return { envoye: false, n: 0, raison: 'mémo non écrit — rien envoyé' };
  const txt = texteBaisse(neuves);
  if (!txt) return { envoye: false, n: 0, raison: 'texte vide' };
  const envoi = await pousser({ cat: CAT_BAISSE, ...txt, tag: 'vrm-baisse-' + jour, cle: 'baisse:' + neuves.map((p) => p.cle).join(',').slice(0, 120), url: URL_BAISSE });
  return { envoye: true, n: neuves.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

// La version « route » (`/api/push`, action `baisse`) : au nom du vendeur de la session.
export async function notifierBaissesDuVendeur(body, { maintenant = Date.now() } = {}) {
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const r = await notifierBaisses({ propositions: body && body.propositions, prefs: prefsDuVendeur, getRow: getRowVendeur, ecrire: ecrireVendeur, pousser: sendPushToAll,
    active: () => pushCategorieActive(CAT_BAISSE), maintenant });
  return { status: r.raison === 'aucune proposition valable' ? 400 : /illisible|non écrit/.test(String(r.raison || '')) ? 503 : 200, ...r };
}
