// ════════════════════════════════════════════════════════════════════════════
//  LA FACTURE POSTÉE DANS LA CONVERSATION DE LA VENTE (29 nov., lot factures-acheteur-2)
// ════════════════════════════════════════════════════════════════════════════
// Julien (29 nov., « Fait tout ») : l'envoi automatique peut aussi poser le lien de la facture dans la conversation
// de CETTE vente. VRM ne fait AUCUNE requête vers Vinted : le serveur DÉPOSE une commande (`cmd_fconv_<pièce>`,
// une par pièce, créée seulement si absente — jamais deux) ; l'extension de SON ordinateur la lit, poste le message
// par le chemin du clic (compte de l'onglet, plafonds, pause 403/429, captcha) et RENVOIE LA PREUVE :
//   POST /api/compte?mode=facture-pro {action:'conversation-envoyee', id, conversation, message}
//   `message` = l'identifiant du message RENDU par la plateforme. Sans lui : refusé (400). Une seule fois par pièce
//   (le même appel rejoué rend « déjà », un autre message est refusé). Lecture ratée ⇒ 503, RIEN n'est écrit.
// L'app ne dit « Lien posté dans la conversation le … » QUE sur le champ `conv` écrit ici.
// Aucune fonction `api/` de plus (12) : la route est une action de `mode=facture-pro` (api/_lib/facture-pro.js).
// Contrat complet de l'extension : docs/passation/2026-11-29-factures-acheteur.md, « Suite » §Contrat extension.
// Tenu par scripts/bancs/facture-conversation-route.cjs (EXÉCUTE la route sur une base servie) et
// scripts/audit-factures-acheteur.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { lireLigne, lireListe, modifierSi, creer, condRev, nouveauRev } from './facture-pro.js';
import { RE_ID_PIECE } from './facture-lien.js';
import { idCommandeConv, nouvelleCommandeConv, commandeConvIntacte, convPostee, RE_PREUVE_MESSAGE, RE_CONVERSATION, messagePiece } from '../../src/facturePro/messageConversation.js';

const repondre = (res, code, corps) => res.status(code).json(corps);
const JOURNAL_ENVOIS_MAX = 20;
const estPiece = (d) => !!(d && d.contenu && d.emiseLe && (d.type === 'facture_pro' || d.type === 'avoir_pro'));
const siteDe = (id) => (/^email_invoice_(?:tx|av)\d/.test(id) ? 'vinted' : /^email_invoice_(?:av)?lbc/.test(id) ? 'leboncoin' : /^email_invoice_(?:av)?vc/.test(id) ? 'vestiaire' : /^email_invoice_(?:av)?ebay/.test(id) ? 'ebay' : '');
export const convAutoAllume = (cfg) => !!(cfg && cfg.convAuto === true && Number.isFinite(Date.parse(cfg.convAutoDepuis || '')));

// ── LA PREUVE RENVOYÉE PAR L'EXTENSION ──────────────────────────────────────────────────────────
export async function conversationEnvoyee(owner, corps, res, { maintenant = Date.now() } = {}) {
  const id = String((corps && corps.id) || '');
  const conversation = String((corps && corps.conversation) || '');
  const message = String((corps && corps.message) || '');
  const site = siteDe(id);
  if (!RE_ID_PIECE.test(id) || !site || site === 'ebay') return repondre(res, 400, { erreur: 'id', message: 'Pièce inconnue.' });
  if (!RE_CONVERSATION.test(conversation)) return repondre(res, 400, { erreur: 'conversation', message: 'La conversation n’est pas dite.' });
  if (!RE_PREUVE_MESSAGE.test(message)) return repondre(res, 400, { erreur: 'preuve', message: 'Sans l’identifiant du message rendu par la plateforme, rien n’est noté.' });
  const idCmd = idCommandeConv(id);
  for (let essai = 0; essai < 4; essai++) {
    const [d, cmd] = await Promise.all([lireLigne(id, owner), idCmd ? lireLigne(idCmd, owner) : Promise.resolve(null)]);
    if (d === undefined || cmd === undefined) return repondre(res, 503, { erreur: 'pas-su', message: "La base n'a pas répondu : rien n'est noté. Réessaie." });
    if (!estPiece(d)) return repondre(res, 409, { erreur: 'pas-emise', message: "La facture n'est pas émise." });
    if (d.annuleePar && d.type === 'facture_pro') return repondre(res, 409, { erreur: 'annulee', message: `Facture annulée par l'avoir ${d.annuleePar}.` });
    // Une seule fois : la même preuve rejouée ⇒ « déjà » (rien d'écrit) ; une autre ⇒ refusée.
    if (convPostee(d)) {
      if (String(d.conv.message) === message && String(d.conv.conversation) === conversation) return repondre(res, 200, { ok: true, deja: true, conv: d.conv });
      return repondre(res, 409, { erreur: 'deja', message: 'Le lien de cette facture est déjà posté dans la conversation.', conv: d.conv });
    }
    // Le message posté porte le LIEN : il doit vivre (jamais « posté » pour un lien coupé ou expiré).
    if (!(d.lien && d.lien.jeton && Number(d.lien.exp) > maintenant)) return repondre(res, 409, { erreur: 'pas-de-lien', message: 'Cette facture n’a pas de lien valable : rien n’est noté.' });
    // La conversation de CETTE vente (identité) : celle de la commande déposée, sinon (Vinted, posté depuis le panneau)
    // la conversation que la liste des ventes Vinted donne à CE n° de transaction. Jamais par titre.
    let viaCmd = false;
    if (cmd) {
      if (!commandeConvIntacte(cmd) || String(cmd.pour) !== String(owner) || cmd.piece !== id) return repondre(res, 409, { erreur: 'commande', message: 'La commande de cette facture a été modifiée : rien n’est noté.' });
      if (cmd.conversation && String(cmd.conversation) !== conversation) return repondre(res, 409, { erreur: 'conversation', message: 'Ce n’est pas la conversation de cette vente : rien n’est noté.' });
      viaCmd = true;
    }
    if (!viaCmd || !cmd.conversation) {
      const tx = (id.match(/^email_invoice_(?:tx|av)(\d{4,20})$/) || [])[1];
      if (!tx || !/^\d{1,20}$/.test(conversation)) return repondre(res, 409, { erreur: 'conversation-pas-prouvee', message: 'La conversation de cette vente n’est pas prouvée : rien n’est noté.' });
      const ventes = await lireListe(`id=like.harvest_*_orders_sold&data->payload->my_orders=cs.${encodeURIComponent(JSON.stringify([{ transaction_id: Number(tx), conversation_id: Number(conversation) }]))}&select=id`, owner);
      if (ventes === undefined) return repondre(res, 503, { erreur: 'pas-su', message: "La base n'a pas répondu : rien n'est noté. Réessaie." });
      if (!ventes.length) return repondre(res, 409, { erreur: 'conversation-pas-prouvee', message: 'La conversation de cette vente n’est pas prouvée : rien n’est noté.' });
    }
    const at = new Date(maintenant).toISOString();
    const auto = !!(viaCmd && cmd.auto);
    const conv = { at, conversation, message, site, via: viaCmd ? 'commande' : 'panneau', ...(auto ? { auto: true } : {}) };
    const dejaEnvoyee = d.envoi && d.envoi.etat === 'envoyee';
    const fin = {
      ...d, conv,
      ...(dejaEnvoyee ? {} : { envoi: { etat: 'envoyee', at, via: 'conversation', message, ...(auto ? { auto: true } : {}) } }),
      envois: [...(Array.isArray(d.envois) ? d.envois : []), { etat: 'envoyee', at, via: 'conversation', a: '', ...(auto ? { auto: true } : {}) }].slice(-JOURNAL_ENVOIS_MAX),
      rev: nouveauRev(),
    };
    const w = await modifierSi(id, owner, condRev(d.rev), fin);
    if (w === 'ko') return repondre(res, 503, { erreur: 'base', message: "La base n'a pas pu noter l'envoi. Réessaie." });
    if (w === 'conflit') continue;
    if (viaCmd) await modifierSi(idCmd, owner, condRev(cmd.rev), { ...cmd, etat: 'fait', faitLe: at, preuve: message, rev: nouveauRev() });
    return repondre(res, 200, { ok: true, conv });
  }
  return repondre(res, 409, { erreur: 'course', message: 'La facture a changé à l’instant. Réessaie.' });
}

// ── DÉPOSER LA COMMANDE (envoi automatique, serveur seulement) ──────────────────────────────────
// Rend un code court pour le journal : deposee · deja · sans-conversation · texte-refuse · pas-de-lien · pas-su.
// `creerLienFn(owner, corps, res)` : la création du lien (api/_lib/facture-lien.js), injectée (bancs).
export async function deposerConvAuto(owner, cfg, { tx, commandes = [], creerLienFn, maintenant = Date.now() } = {}) {
  if (!convAutoAllume(cfg)) return 'eteint';
  const c = (Array.isArray(commandes) ? commandes : []).find((x) => x && String(x.transaction_id) === String(tx));
  const conversation = c && c.conversation_id != null ? String(c.conversation_id) : '';
  const compte = c && c.uid ? String(c.uid) : '';
  if (!/^\d{1,20}$/.test(conversation) || !/^\d{1,20}$/.test(compte)) return 'sans-conversation';
  const id = `email_invoice_tx${tx}`;
  const idCmd = idCommandeConv(id);
  const deja = await lireLigne(idCmd, owner, 'id');
  if (deja === undefined) return 'pas-su';
  if (deja) return 'deja';
  const p = await lireLigne(id, owner, 'numero:data->>number,nom:data->contenu->acheteur->>nom,ttc:data->contenu->totaux->>ttc,anglais:data->contenu->>anglais,annuleePar:data->>annuleePar');
  if (p === undefined) return 'pas-su';
  if (!p || !p.numero || p.annuleePar) return 'pas-de-lien';
  const cap = { code: 0, corps: null, status(k) { this.code = k; return { json: (j) => { this.corps = j; return this; } }; } };
  await creerLienFn(owner, { id, confirme: true }, cap);
  const lien = cap.code === 200 && cap.corps && cap.corps.lien ? cap.corps.lien : null;
  if (!lien) return cap.code === 503 ? 'pas-su' : 'pas-de-lien';
  const m = messagePiece(cfg, { numero: p.numero, lien: lien.url, prenom: p.nom || '', centimes: p.ttc != null ? Number(p.ttc) : null, anglais: p.anglais === 'true' });
  if (!m.texte) return 'texte-refuse';
  const cmd = nouvelleCommandeConv({ owner, site: 'vinted', compte, tx, conversation, piece: id, numero: p.numero, message: m.texte, lienExp: lien.exp, auto: true, maintenant });
  const w = await creer(idCmd, owner, cmd);
  return w === 'ok' ? 'deposee' : w === 'conflit' ? 'deja' : 'pas-su';
}
