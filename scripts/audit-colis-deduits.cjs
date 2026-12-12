#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES COLIS DÉDUITS (11 déc., colis-deduits) — EXÉCUTÉ. docs/passation/2026-12-11-colis-deduits.md
//  node scripts/audit-colis-deduits.cjs [--prouve : chaque mutation doit rougir]
// ════════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « retirer des colis à retirer ceux qui ont été retirés ; retirer de "à expédier" ceux qui ont été
// expédiés […] "machin a reçu sa commande" : associe le nom à la commande, dis que la commande a été reçue. »
// Valeurs INVENTÉES à la FORME mesurée le 11 déc. (lecture seule, le dépôt est public) : sujet « Commande mise à jour
// pour <titre> », corps « <pseudo> a (bien) reçu sa commande. », lien « Aller sur la conversation » =
// `links.vinted.com/t/<base64>` ⇒ `vinted.fr/inbox/<uuid>`, aucun n° de transaction ni de suivi ; corps gardé coupé
// à 2 000 caractères (`email_inconnu_*.brut`, JSON) ; détail de transaction : buyer.login, user_msg_thread_id.
//   F  une vente FINALISÉE n'est jamais « à expédier » (le champ machine, le texte) ; finalisée par SON n° ⇒ partie ;
//   V  une vente à envoyer n'est jamais cachée par un versement d'une AUTRE transaction, ni par un versement daté
//      avant elle ;
//   T  un retrait prouvé par le transporteur (ou l'e-mail « livré » du même n°) fait sortir le colis de « À retirer » ;
//   L  la lecture de l'e-mail « reçue » : pseudo, conversation, forme ; ce qui n'en est pas un ;
//   R  le rapprochement : n° de transaction ⇒ relié ; conversation ⇒ reliée ; pseudo unique ⇒ relié ; pseudo de
//      DEUX ventes en cours ⇒ rien, dit ; titre seul ⇒ rien ; vente en attente sans acheteur connu ⇒ rien, dit ;
//      conversation connue et AUTRE ⇒ jamais candidate ;
//   D  la règle du départ : « reçue » relié ⇒ la vente sort de « À envoyer » (type `recue`, sa date, sa phrase) ;
//      les serveurs (widget, rappels) lisent les mêmes lignes et les relient pareil ;
//   S  le suivi de la vente : une étape « Reçue par l'acheteur », sa date, sa source ;
//   E  la VRAIE route api/email-inbound.js : la ligne `email_recu_conv-<conversation>` (pseudo, titre en libellé) ;
//      écriture ratée ⇒ 503 ;
//   G  la relecture des e-mails GARDÉS (corps coupé) : même clé, même pseudo, même conversation.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');

const CR = 'api/_lib/commande-recue.js', RL = 'api/_lib/recues-relier.js', DV = 'api/_lib/depart-vente.js';
const MUTATIONS = {
  'pseudo-ambigu-relie': [[RL, "    if (cands.length > 1) { nonRelies.push({ cle, pseudo, raison: 'pseudo-ambigu', n: cands.length }); continue; }", '    if (cands.length > 1) { poser(cands[0], l, \'pseudo\'); continue; }']],
  'pseudo-sans-en-cours': [[RL, '    if (v.pseudo && v.enCours) {', '    if (v.pseudo) {']],
  'inconnu-ignore': [[RL, "    if (inconnus.length) { nonRelies.push({ cle, pseudo, raison: 'acheteur-inconnu', n: inconnus.length }); continue; }\n", '']],
  'conv-contraire': [[RL, ' return !(conv && v && v.conv && v.conv !== conv); });', ' return true; });']],
  'conv-ambigue-choisie': [[RL, "      if (s && s.size > 1) { nonRelies.push({ cle, pseudo, raison: 'conversation-ambigue', n: s.size }); continue; }", "      if (s && s.size > 1) { poser([...s][0], l, 'conversation'); continue; }"]],
  'phrase-negative': [[CR, String.raw`\s+a\s+(bien\s+)?re[çc]u\s+sa\s+commande\s*[.!]/u;`, String.raw`\s+(?:n['’])?a\s+(?:pas\s+)?(bien\s+)?re[çc]u\s+sa\s+commande/u;`]],
  'deux-conversations': [[CR, "conv: conv.size === 1 ? [...conv][0] : ''", "conv: conv.size ? [...conv][0] : ''"]],
  'recue-ignoree': [[DV, "    if (rx && !avantVente(rx.at)) return out({ type: 'recue', at: rx.at, par: rx.par });", '']],
  'recue-avant-vente': [[DV, "    if (rx && !avantVente(rx.at)) return out({ type: 'recue'", "    if (rx) return out({ type: 'recue'"]],
  'serveur-sans-recues': [[DV, ', sur(REQ_RECUES), sur(REQ_ACHETEURS)]);', ', null, null]);']],
  'suivi-sans-recue': [['api/_lib/suivi-envoi.js', "  else if (lue(p.recue)) etapes.retire = fait(p.recue.t, 'acheteur');\n", '']],
  'depot-date-inventee': [['src/friseProuvee.js', "lue(depart.type === 'recue' ? null : depart.at,", 'lue(depart.at,']],
  'frise-recue-avant-vente': [['src/friseProuvee.js', ' && !(venteMs != null && recueAt != null && recueAt < venteMs - TOLERANCE_AVANT_VENTE_MS) ? lue(', ' ? lue(']],
  'route-sans-ligne': [['api/email-inbound.js', "        const ok = await supabaseUpsert([{ id: rowId, data: ligneRecue(", "        const ok = true || await supabaseUpsert([{ id: rowId, data: ligneRecue("]],
  'route-par-titre': [['api/email-inbound.js', "        const rowId = cleRecue(lu, mail.messageId);", "        const rowId = 'email_recu_titre-' + lu.titre;"]],
  'finalisee-autre-tx': [[DV, '    const fz = ctx.finalisees instanceof Map ? ctx.finalisees.get(t) : null;', '    const fz = ctx.finalisees instanceof Map ? [...ctx.finalisees.values()][0] : null;']],
  'vc-envoi-attendu-ignore': [['api/_lib/vestiaire-regle.js', '  if (v.aExpedier !== true) return !p.prouvee && (attendEnvoiLuVc(v) || envoiAttenduVc(v));', '  if (v.aExpedier !== true) return !p.prouvee && attendEnvoiLuVc(v);']],
  'vc-annulee-frise-ignoree': [['api/_lib/vestiaire-regle.js', "  if ([v.statutVc, ...(e ? Object.values(e) : [])].some((x) => VC_VENTE_ETAPES[0][1].test(String(x == null ? '' : x)))) return false;", '']],
  'recue-pas-sure': [['src/colisPartis/regle.js', "'finalisee', 'recue']);", "'finalisee']);"]],
  'vc-mot-ignore': [['api/_lib/vestiaire-regle.js', "  if (!objet(v) || expeditionVc(v).prouvee || String(v.etat == null ? '' : v.etat).trim()) return false;", "  if (!objet(v) || expeditionVc(v).prouvee || /cancel/i.test(String(v.etat || ''))) return false;"]],
  'vc-frise-seule': [['api/_lib/vestiaire-regle.js', "  if (!Array.isArray(v.sources) || !v.sources.some((x) => x === 'ventes' || x === 'email')) return false;", '']],
  'retrait-transporteur-ignore': [['api/_lib/suivi-colis.js', "    if (f.retire) return 'retire';\n", '']],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS); return; }

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 400)); } };
const importer = (p) => import('file://' + path.join(R, p));

// ── La forme mesurée, valeurs inventées ─────────────────────────────────────
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const CONV = (n) => `0a1b2c3d-1111-7222-8333-${String(n).padStart(12, '0')}`;
const lienConv = (c) => `https://links.vinted.com/t/${b64(`https://www.vinted.fr/inbox/${c}?l=email.body.new_msg.view&login=true&source=email&t=in|inv_00000000-0000-4000-8000-000000000000|SIGBANC000000000000000=`)}`;
const lienAccueil = `https://links.vinted.com/t/${b64('https://www.vinted.fr|inv_00000000-0000-4000-8000-000000000000|SIGBANC0000=')}`;
const lienAide = `https://links.vinted.com/t/${b64('https://www.vinted.fr/help/886|inv_00000000-0000-4000-8000-000000000000|SIGBANC1111=')}`;
const TEXTE = ({ pseudo = 'acheteuse_banc42', bien = true, conv = CONV(1), sansLien = false, deux = false, phrase = null } = {}) => ` E-mail Vinted \n<${lienAccueil}> \n  \nBonjour, \n\n${phrase || `${pseudo} a ${bien ? 'bien ' : ''}reçu sa commande.`}\n\nTu recevras le paiement avant 28 déc. 19:07, sauf si l'acheteur signale un \nproblème avant cette date. Pendant la période de retour, l'acheteur a le \ndroit de retourner cette commande \n<${lienAide}> \npour n'importe quelle raison.\n\nAller sur la conversation \n${sansLien ? '' : `<${lienConv(conv)}>`}${deux ? `\n<${lienConv(CONV(999))}>` : ''}\n  \nCet e-mail t'a été envoyé par Vinted, UAB, Švitrigailos g. 13, LT-03228, \nVilnius, Lituanie \n`;
const SUJET = (t = 'Baskets Banc blanches taille 40') => `Commande mise à jour pour ${t}`;
const TX = (n) => String(9000000000 + n);
// Le détail des transactions EN COURS (forme projetée : tx, s, side, th, bl).
const acheteur = (n, pseudo, { conv = CONV(n), s = '230', side = 'seller' } = {}) => ({ tx: TX(n), s, side, th: conv, bl: pseudo });
const jour = (j) => new Date(Date.UTC(2026, 11, j, 10)).toISOString();

(async () => {
  let CRm = {}, DVm = {}, W = {}, SC = {}, SE = {}, FP = {}, RA = {};
  // Chaque module chargé SEUL : sur le code d'avant (sans commande-recue.js), les règles existantes s'exécutent
  // et les contrôles nouveaux rougissent sur leur COMPORTEMENT (D, S), pas seulement sur un module absent.
  const charge = async (p) => { try { return await importer(p); } catch (e) { dit(false, 'chargement de ' + p, String((e && e.message) || e).slice(0, 200)); return {}; } };
  CRm = await charge(CR); DVm = await charge(DV); W = await charge('api/widget.js');
  SC = await charge('api/_lib/suivi-colis.js'); SE = await charge('api/_lib/suivi-envoi.js'); FP = await charge('src/friseProuvee.js');
  RA = await charge('src/recuesAcheteur.js');

  // ── F : une vente finalisée n'est jamais « à expédier » ─────────────────
  await essaie('F — finalisée', async () => {
    const aExp = W.aExpedier;
    dit(typeof aExp === 'function' && aExp({ status: 'Commande finalisée - l’acheteur a confirmé', transaction_user_status: 'completed' }) === false, 'F1 « Commande finalisée » (completed) : jamais « à expédier »');
    dit(aExp({ status: 'Bordereau envoyé au vendeur', transaction_user_status: 'completed' }) === false, 'F2 le champ machine `completed` l’emporte sur un texte resté « bordereau envoyé »');
    dit(aExp({ status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action' }) === true, 'F3 témoin : une vente au bordereau envoyé est bien « à expédier »');
    const fin = DVm.ventesPartiesParPreuve({ txs: [TX(1), TX(2)], finalisees: [{ tx: TX(1), at: jour(9) }], ventesMs: { [TX(1)]: Date.parse(jour(2)), [TX(2)]: Date.parse(jour(2)) } });
    dit(fin.get(TX(1)) && fin.get(TX(1)).type === 'finalisee', 'F4 finalisée par SON n° (e-mail « transaction finalisée », versement) ⇒ partie, hors de « À envoyer »', JSON.stringify([...fin]));
  });

  // ── V : jamais cachée par un versement non relié ─────────────────────────
  await essaie('V — versement non relié', async () => {
    const m = DVm.ventesPartiesParPreuve({ txs: [TX(1), TX(2)], finalisees: [{ tx: TX(1), at: jour(9) }], ventesMs: { [TX(1)]: Date.parse(jour(2)), [TX(2)]: Date.parse(jour(2)) } });
    dit(!m.has(TX(2)), 'V1 le versement d’une AUTRE transaction ne fait pas partir CETTE vente', JSON.stringify([...m]));
    const m2 = DVm.ventesPartiesParPreuve({ txs: [TX(3)], finalisees: [{ tx: TX(3), at: jour(1) }], ventesMs: { [TX(3)]: Date.parse(jour(8)) } });
    dit(!m2.has(TX(3)), 'V2 un versement daté AVANT la vente contredit l’identité : la vente reste à envoyer', JSON.stringify([...m2]));
    const m3 = DVm.ventesPartiesParPreuve({ txs: [TX(4)], finalisees: null, ventesMs: { [TX(4)]: Date.parse(jour(8)) } });
    dit(!m3.has(TX(4)), 'V3 versements pas lus (null) : rien n’est déduit, la vente reste');
  });

  // ── T : un retrait prouvé par le transporteur sort le colis de « À retirer » ──
  await essaie('T — retrait', async () => {
    const fins = SC.finsDesLignes([], { transp: [{ suivi: 'BANC123456789FR', etat: 'retire', fini: true, etatAt: jour(5) }] });
    dit(SC.sortiParSuivis(['BANC123456789FR'], fins, Date.parse(jour(3))) === 'retire', 'T1 le transporteur dit « retiré » pour SON n° ⇒ sorti de « À retirer »');
    const fins2 = SC.finsDesLignes([{ suivi: 'BANC987654321FR', status: 'delivered', subject: 'Votre colis a été retiré', receivedAt: jour(6) }], {});
    dit(SC.sortiParSuivis(['BANC987654321FR'], fins2, Date.parse(jour(3))) === 'retire', 'T2 l’e-mail « Votre colis a été retiré » du MÊME n° ⇒ sorti');
    dit(SC.sortiParSuivis(['BANCAUTRE00000FR'], fins, Date.parse(jour(3))) === null, 'T3 un autre n° ne sort rien (identité seulement)');
  });

  // ── L : la lecture de l'e-mail ───────────────────────────────────────────
  await essaie('L — lecture', async () => {
    const lu = CRm.lireCommandeRecue({ subject: SUJET(), text: TEXTE() });
    dit(lu && lu.pseudo === 'acheteuse_banc42' && lu.conv === CONV(1) && lu.forme === 'bien' && !lu.tx, 'L1 « a bien reçu sa commande » : pseudo, conversation du lien, aucun n° inventé', JSON.stringify(lu));
    const lu2 = CRm.lireCommandeRecue({ subject: SUJET(), text: TEXTE({ bien: false, pseudo: 'Zoé.b-77' }) });
    dit(lu2 && lu2.pseudo === 'Zoé.b-77' && lu2.forme === 'simple', 'L2 « a reçu sa commande » ; pseudo à accent, point, tiret', JSON.stringify(lu2));
    dit(CRm.lireCommandeRecue({ subject: SUJET(), text: TEXTE({ phrase: 'acheteuse_banc42 n’a pas reçu sa commande.' }) }) === null, 'L3 « n’a pas reçu sa commande » n’est PAS une réception');
    dit(CRm.lireCommandeRecue({ subject: SUJET(), text: TEXTE({ phrase: 'acheteuse_banc42 a reçu la commande retournée.' }) }) === null, 'L4 « a reçu la commande retournée » (un retour) n’est pas une réception de vente');
    dit(CRm.lireCommandeRecue({ subject: 'Ton article s’est vendu !', text: TEXTE() }) === null, 'L5 un autre sujet ⇒ rien');
    const lu3 = CRm.lireCommandeRecue({ subject: SUJET(), text: TEXTE({ deux: true }) });
    dit(lu3 && lu3.conv === '', 'L6 deux conversations dans le même e-mail ⇒ aucune (on ne choisit pas)', JSON.stringify(lu3));
    const lu4 = CRm.lireCommandeRecue({ subject: SUJET(), text: TEXTE({ sansLien: true }) });
    dit(lu4 && lu4.conv === '' && lu4.pseudo === 'acheteuse_banc42', 'L7 sans lien : le pseudo seul', JSON.stringify(lu4));
  });

  // ── R : le rapprochement ─────────────────────────────────────────────────
  const ligne = (o) => CRm.ligneRecue({ pseudo: 'acheteuse_banc42', conv: '', tx: '', titre: 'Baskets Banc blanches taille 40', forme: 'bien', ...o }, { cle: 'k-' + JSON.stringify(o), emailAt: jour(10) });
  await essaie('R — rapprochement', async () => {
    const ach = [acheteur(1, 'acheteuse_banc42'), acheteur(2, 'autre_banc')];
    let r = CRm.relierRecues([ligne({ tx: TX(2), pseudo: 'personne' })], { acheteurs: ach });
    dit(r.parTx.get(TX(2)) && r.parTx.get(TX(2)).par === 'transaction', 'R1 un e-mail « reçu » avec un n° de transaction est relié à CETTE vente', JSON.stringify([...r.parTx]));
    r = CRm.relierRecues([ligne({ conv: CONV(2), pseudo: 'quelqu_un' })], { acheteurs: ach });
    dit(r.parTx.size === 1 && r.parTx.get(TX(2)) && r.parTx.get(TX(2)).par === 'conversation', 'R2 la conversation du lien relie l’e-mail à SA vente (même si le pseudo ne dit rien)', JSON.stringify([...r.parTx]));
    r = CRm.relierRecues([ligne({ conv: CONV(77) })], { acheteurs: [{ ...acheteur(5, 'x'), th: '' }], convParTx: { [TX(5)]: CONV(77) } });
    dit(r.parTx.get(TX(5)) && r.parTx.get(TX(5)).par === 'conversation', 'R3 la conversation de la LISTE des ventes (`conversation_id`) relie aussi', JSON.stringify([...r.parTx]));
    r = CRm.relierRecues([ligne({})], { acheteurs: ach });
    dit(r.parTx.size === 1 && r.parTx.get(TX(1)) && r.parTx.get(TX(1)).par === 'pseudo', 'R4 un e-mail « reçu » avec SEULEMENT un pseudo, qui désigne UNE vente en cours ⇒ relié', JSON.stringify([...r.parTx]));
    r = CRm.relierRecues([ligne({})], { acheteurs: [...ach, acheteur(3, 'Acheteuse_Banc42')] });
    dit(r.parTx.size === 0 && r.nonRelies.length === 1 && r.nonRelies[0].raison === 'pseudo-ambigu' && r.nonRelies[0].n === 2, 'R5 un pseudo qui désigne DEUX ventes en cours ⇒ relié à AUCUNE, et dit (« pseudo-ambigu », 2)', JSON.stringify(r));
    const cinquante = Array.from({ length: 50 }, (_, i) => acheteur(100 + i, 'vendeur_x' + i));
    r = CRm.relierRecues([ligne({ pseudo: 'inconnue_banc', titre: 'Baskets Banc blanches taille 40' })], { acheteurs: cinquante });
    dit(r.parTx.size === 0 && r.nonRelies[0] && r.nonRelies[0].raison === 'aucune-vente', 'R6 un e-mail qui ne RESSEMBLE que par le titre (50 ventes au même titre, pseudo inconnu) n’est relié à rien', JSON.stringify(r.nonRelies));
    r = CRm.relierRecues([ligne({})], { acheteurs: [acheteur(1, 'acheteuse_banc42', { s: '450' })] });
    dit(r.parTx.size === 0, 'R7 le pseudo ne vise que les ventes EN COURS : une vente finalisée n’est pas candidate', JSON.stringify([...r.parTx]));
    r = CRm.relierRecues([ligne({})], { acheteurs: ach, enAttente: [TX(1), TX(8)] });
    dit(r.parTx.size === 0 && r.nonRelies[0] && r.nonRelies[0].raison === 'acheteur-inconnu', 'R8 une vente à envoyer dont l’acheteur n’est pas lu peut être au même acheteur ⇒ rien, dit', JSON.stringify(r));
    r = CRm.relierRecues([ligne({ conv: CONV(55) })], { acheteurs: ach });
    dit(r.parTx.size === 0, 'R9 la seule vente de ce pseudo a une AUTRE conversation connue ⇒ jamais candidate', JSON.stringify([...r.parTx]));
    r = CRm.relierRecues([ligne({ conv: CONV(9) })], { acheteurs: [acheteur(9, 'a'), { ...acheteur(10, 'b'), th: CONV(9) }] });
    dit(r.parTx.size === 0 && r.nonRelies[0] && r.nonRelies[0].raison === 'conversation-ambigue', 'R10 deux ventes à la même conversation ⇒ on ne choisit pas', JSON.stringify(r));
    r = CRm.relierRecues([ligne({})], { acheteurs: null });
    dit(r.parTx.size === 0 && r.nonRelies[0].raison === 'acheteurs-pas-lus', 'R11 acheteurs pas lus (null) : le pseudo ne relie rien, dit');
    dit(CRm.relierRecues(null, { acheteurs: ach }) === null, 'R12 e-mails pas lus (null) ⇒ null (pas su), jamais une liste vide');
    r = CRm.relierRecues([ligne({})], { acheteurs: [acheteur(1, 'acheteuse_banc42', { side: 'buyer' })] });
    dit(r.parTx.size === 0, 'R13 un détail lu côté ACHETEUR (un de ses achats) n’est jamais une vente', JSON.stringify([...r.parTx]));
  });

  // ── D : la règle du départ ───────────────────────────────────────────────
  await essaie('D — départ', async () => {
    const venteMs = { [TX(1)]: Date.parse(jour(2)), [TX(2)]: Date.parse(jour(2)), [TX(3)]: Date.parse(jour(2)) };
    const ach = [acheteur(1, 'acheteuse_banc42'), acheteur(2, 'autre_banc'), acheteur(3, 'troisieme_banc', { conv: '' })];
    const lig = [{ cle: 'a', pseudo: 'quelqu_un', conv: CONV(2), tx: '', at: jour(9) }, { cle: 'b', pseudo: 'troisieme_banc', conv: '', tx: '', at: jour(10) }];
    const m = DVm.ventesPartiesParPreuve({ txs: [TX(1), TX(2), TX(3)], ventesMs: venteMs, recuesLignes: lig, acheteurs: ach });
    const r2 = m.get(TX(2)), r3 = m.get(TX(3));
    dit(r2 && r2.type === 'recue' && r2.par === 'conversation' && r2.at === Date.parse(jour(9)) && /Reçue par l’acheteur/.test(r2.phrase), 'D1 « reçue » par la conversation ⇒ la vente sort de « À envoyer », datée de l’e-mail, phrase dite', JSON.stringify(r2));
    dit(r3 && r3.type === 'recue' && r3.par === 'pseudo', 'D2 « reçue » par le pseudo unique ⇒ sortie', JSON.stringify(r3));
    dit(!m.has(TX(1)), 'D3 la vente sans e-mail reste à envoyer', JSON.stringify(m.get(TX(1))));
    const m2 = DVm.ventesPartiesParPreuve({ txs: [TX(1), TX(3)], ventesMs: venteMs, recuesLignes: [{ cle: 'c', pseudo: 'acheteuse_banc42', at: jour(9) }], acheteurs: [acheteur(1, 'acheteuse_banc42'), acheteur(3, 'acheteuse_banc42', { conv: '' })] });
    dit(m2.size === 0, 'D4 deux ventes en cours au même acheteur : aucune ne sort', JSON.stringify([...m2]));
    const m3 = DVm.ventesPartiesParPreuve({ txs: [TX(2)], ventesMs: { [TX(2)]: Date.parse(jour(8)) }, recuesLignes: [{ cle: 'd', conv: CONV(2), at: jour(1) }], acheteurs: [acheteur(2, 'autre_banc')] });
    dit(!m3.has(TX(2)), 'D5 un « reçu » daté avant la vente contredit l’identité ⇒ rien', JSON.stringify([...m3]));
    const m4 = DVm.ventesPartiesParPreuve({ txs: [TX(2)], ventesMs: venteMs, recuesLignes: null, acheteurs: ach });
    dit(!m4.has(TX(2)), 'D6 lignes « reçue » pas lues ⇒ la vente reste');
    // Le serveur lit les mêmes lignes.
    const vues = [];
    const pr = await DVm.lirePreuvesDepart(async (p) => { vues.push(p); if (/email_recu_/.test(p)) return lig; if (/_txn_/.test(p)) return ach; return []; });
    dit(vues.some((p) => /id=like\.email_recu_\*/.test(p) && /pseudo:meta->>pseudo/.test(p) && /conv:meta->>conv/.test(p)) && vues.some((p) => /harvest_\*_txn_\*/.test(p) && /buyer->>login/.test(p) && !/select=data(&|$)/.test(p)), 'D7 le serveur (widget, rappels) lit les lignes « reçue » et le pseudo par PROJECTION (jamais select=data)', vues.join(' | '));
    dit(Array.isArray(pr.recues) && Array.isArray(pr.acheteurs), 'D8 lirePreuvesDepart rend `recues` et `acheteurs`');
    const fs = require('fs');
    const w = fs.readFileSync(path.join(R, 'api/widget.js'), 'utf8'), sr = fs.readFileSync(path.join(R, 'api/ship-reminders.js'), 'utf8');
    dit(/recuesLignes:\s*preuves\.recues/.test(w) && /recuesLignes:\s*pr\.recues/.test(sr), 'D9 le widget et les rappels passent ces lignes à la MÊME règle');
  });

  // ── S : le suivi de la vente ─────────────────────────────────────────────
  await essaie('S — suivi', async () => {
    const vente = { transaction_id: TX(2), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: jour(2) };
    const p = FP.preuvesFriseVinted({ vente, recue: { at: Date.parse(jour(9)), par: 'conversation' } });
    dit(p.recue && p.recue.lu === true && p.recue.source === 'acheteur' && p.recue.t === Date.parse(jour(9)), 'S1 la frise : « reçue » lue, sa date, sa source (l’acheteur)', JSON.stringify(p.recue));
    const pc = SE.parcoursEnvoi({ preuves: p, venteMs: Date.parse(jour(2)) });
    const et = pc.etapes.find((e) => e.cle === 'retire');
    dit(et && et.etat === 'fait' && et.source === 'acheteur' && et.t === Date.parse(jour(9)), 'S2 le suivi de l’envoi : l’étape « Reçue par l’acheteur » faite, datée, source dite', JSON.stringify(et));
    const et2 = SE.parcoursEnvoi({ preuves: { recue: { lu: true, t: Date.parse(jour(9)), source: 'acheteur' }, livree: { lu: false } } }).etapes.find((e) => e.cle === 'retire');
    dit(et2 && et2.etat === 'fait' && et2.source === 'acheteur', 'S2b le suivi lit « reçue » même sans preuve « livrée »', JSON.stringify(et2));
    const p0 = FP.preuvesFriseVinted({ vente: { ...vente, date: jour(8) }, recue: { at: Date.parse(jour(1)), par: 'pseudo' } });
    dit(!p0.recue.lu, 'S3 un « reçu » daté avant la vente ne coche rien', JSON.stringify(p0.recue));
    const pn = FP.preuvesFriseVinted({ vente });
    dit(!pn.recue.lu && SE.parcoursEnvoi({ preuves: pn }).etapes.find((e) => e.cle === 'retire').etat === 'passu', 'S4 sans e-mail : « pas encore su », jamais coché');
    const pd = FP.preuvesFriseVinted({ vente, depart: { type: 'recue', at: Date.parse(jour(9)), phrase: 'Reçue par l’acheteur' }, recue: { at: Date.parse(jour(9)), par: 'conversation' } });
    dit(pd.deposee.lu === true && pd.deposee.t == null, 'S7 « reçue » prouve le dépôt sans en inventer la date (déposée, sans date)', JSON.stringify(pd.deposee));
    const fs = require('fs');
    const jsx = fs.readFileSync(path.join(R, 'src/SuiviEnvoi.jsx'), 'utf8');
    dit(/e\.source === 'acheteur' \? 'recue'/.test(jsx), 'S5 l’écran dit « Reçue par l’acheteur » quand la preuve est l’e-mail (clé envois.etape.recue)');
    const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => fs.readFileSync(path.join(R, `src/i18n/langues/${l}/envois.js`), 'utf8'));
    dit(langues.every((t) => /"envois\.etape\.recue": "[^"]+"/.test(t) && /"envois\.source\.acheteur": "[^"]+"/.test(t)), 'S6 les deux textes existent en 5 langues');
  });

  // ── E : la vraie route ───────────────────────────────────────────────────
  await essaie('E — route', async () => {
    const J = '11111111-1111-4111-8111-111111111111';
    const ADR = 'ventes-banc_7q@icloud.com';
    const base = new Map(); let etat = {};
    const k = (o, i) => o + '|' + i;
    const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': s >= 500 ? 'text/html' : 'application/json' } });
    global.fetch = async (url, o = {}) => {
      const u = new URL(String(url));
      if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
      const q = u.searchParams, methode = (o.method || 'GET').toUpperCase();
      const id = (q.get('id') || '').replace(/^eq\./, ''), owner = (q.get('owner') || '').replace(/^eq\./, '');
      if (methode === 'GET') {
        if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: J }]);
        if (id === 'vrm_email_owners') return rep([{ owner: J, data: { adresses: { [ADR]: { owner: J } } } }]);
        if (/vrm_email_preuve_/.test(u.search)) { const { idPreuve } = await importer('api/_lib/preuve-adresse.js'); return rep([{ id: idPreuve(J, ADR), owner: J, adresse: ADR, etat: 'prouvee' }]); }
        if (!id || !owner) return rep([]);
        const d = base.get(k(owner, id)); return rep(d === undefined ? [] : [{ id, data: d }]);
      }
      if (methode === 'POST') {
        const lignes = JSON.parse(o.body || '[]');
        if (etat.ecritureKO && lignes.some((l) => String(l.id).startsWith(etat.ecritureKO))) return rep('<html>503</html>', 503);
        for (const l of lignes) { if (!l.owner) return rep({ message: 'sans vendeur' }, 400); base.set(k(l.owner, l.id), JSON.parse(JSON.stringify(l.data))); }
        return rep('', 201);
      }
      if (methode === 'PATCH') { const kk = k(owner, id); if (!owner || !base.has(kk)) return rep([]); base.set(kk, JSON.parse(o.body).data); return rep([{ id }]); }
      return rep([]);
    };
    process.env.VRM_OWNER_UID = J; process.env.EMAIL_INBOUND_SECRET = 'cle-banc-recue';
    const route = await import('file://' + path.join(R, 'api', 'email-inbound.js') + '?recue');
    const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
    const AUTH = 'mx.google.com; dkim=pass header.i=@vinted.fr; dmarc=pass header.from=vinted.fr';
    const corps = (o = {}) => ({ messageId: `<recue-${Math.random()}@banc>`, from: `"L'équipe Vinted" <no-reply_at_vinted_fr_banc000_abc@icloud.com>`, to: ADR, subject: SUJET(), text: TEXTE(o), html: '', attachments: [], source: 'gmail-v2', authentification: AUTH, sourceDate: '2026-12-10T10:52:48.000Z' });
    const envoyer = async (body, e = {}) => { etat = e; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-recue' }, body }, res); return res; };
    const r = await envoyer(corps());
    const cle = `email_recu_conv-${CONV(1)}`;
    const d = base.get(k(J, cle));
    dit(r.code === 200 && r.corps && r.corps.recue === true, 'E1 la route reconnaît « a bien reçu sa commande », 200', JSON.stringify(r.corps));
    dit(d && d.pseudo === 'acheteuse_banc42' && d.conv === CONV(1) && d.type === 'recue' && d.article === 'Baskets Banc blanches taille 40' && !d.transaction, 'E2 UNE ligne `email_recu_conv-<conversation>` : pseudo, conversation ; le titre seulement en libellé', JSON.stringify(d));
    dit(![...base.keys()].some((x) => x.startsWith(J + '|email_inconnu_')), 'E3 plus rangé « sans action » dans les inconnus');
    const r2 = await envoyer(corps({ conv: CONV(2) }), { ecritureKO: 'email_recu_' });
    dit(r2.code === 503 && !base.has(k(J, `email_recu_conv-${CONV(2)}`)), 'E4 écriture ratée ⇒ 503 (le collecteur rejoue), rien d’écrit', JSON.stringify({ c: r2.code }));
  });

  // ── G : la relecture des e-mails gardés ──────────────────────────────────
  await essaie('G — gardés', async () => {
    const brut = JSON.stringify({ messageId: '<garde-1@banc>', from: '"L\'équipe Vinted" <no-reply@vinted.fr>', to: '<banc@example.com>', cc: '', subject: SUJET(), text: TEXTE({ conv: CONV(3) }), html: '<html>' + 'x'.repeat(4000) + '</html>', sourceDate: '2026-11-20T09:00:00.000Z' }).slice(0, 2000);
    const g = CRm.recueDUnGarde({ id: 'email_inconnu_banc', subject: SUJET(), receivedAt: '2026-11-20T09:01:00.000Z', brut });
    dit(g && g.cleLigne === `email_recu_conv-${CONV(3)}` && g.pseudo === 'acheteuse_banc42' && g.conv === CONV(3) && g.emailAt === '2026-11-20T09:01:00.000Z', 'G1 un e-mail GARDÉ (corps coupé à 2 000, sa date d’origine coupée avec) : même clé, pseudo, conversation, datée de sa réception', JSON.stringify(g));
    const lus = [];
    const lire = async (q) => { lus.push(q); if (/email_recu_/.test(q)) return [{ cle: `email_recu_conv-${CONV(3)}`, pseudo: 'acheteuse_banc42', conv: CONV(3), at: '2026-11-20T09:00:00.000Z' }]; if (/email_inconnu_/.test(q)) return [{ id: 'email_inconnu_banc', subject: SUJET(), receivedAt: '2026-11-20T09:01:00.000Z', brut }]; if (/_txn_/.test(q)) return []; return []; };
    const lu = await RA.lireRecuesAcheteur(lire, Date.parse('2026-11-25T00:00:00Z'));
    dit(lu.lignes.length === 1, 'G2 une ligne déjà rangée par le serveur (même clé) gagne : pas de doublon', JSON.stringify(lu.lignes));
    dit(lus.some((q) => /^id=like\.email_inconnu_\*/.test(q) && /ilike\.\*Commande%20mise\*/.test(q) && /re%C3%A7u%20sa%20commande/.test(q)), 'G3 la relecture ne lit QUE les « Commande mise à jour … reçu sa commande » (projection, bornée)', lus.join(' | '));
    const ko2 = await RA.lireRecuesAcheteur(async () => null);
    dit(ko2.lignes === null, 'G4 lecture ratée ⇒ null (pas su), jamais une liste vide');
  });

  // ── VC : la vente Vestiaire qui dit elle-même attendre l'envoi (11 déc., le sac) ─────────────
  await essaie('VC — Vestiaire', async () => {
    const VR = await charge('api/_lib/vestiaire-regle.js'), ST = await charge('api/_lib/statut-commande.js');
    // La FORME mesurée le 11 déc. (valeurs inventées) : arrivée par « Mes ventes » (veille 5.590), jamais par la liste « à expédier ».
    const sac = { productId: '70000001', etat: 'ACTION_NEEDED', statutVc: 'shipmentInProgress', aExpedier: false, sources: ['ventes'], suivi: 'XU100000001JF',
      etapesVc: { sellerSale: 'done', sellerPayment: 'upcoming', sellerDelivery: 'upcoming', sellerShipment: 'pending', sellerConformity: 'upcoming' }, etapesAt: '2026-12-11T12:16:36.390Z', date: '2026-12-07T17:23:22+01:00' };
    dit(VR.aExpedierVc(sac) === true, 'VC1 frise « envoi en attente », jamais lue dans la liste « à expédier » ⇒ À EXPÉDIER');
    dit(VR.aExpedierVc({ ...sac, etat: '', sources: ['email'] }) === true && VR.aExpedierVc({ ...sac, etat: '', sources: [] }) === false, 'VC1b vente connue (e-mail) sans mot lu : la frise « envoi en attente » suffit ⇒ À EXPÉDIER ; une frise seule ne conclut rien');
    dit(ST.statutVenteVc && ST.statutVenteVc(sac, {}) === 'a_expedier', 'VC2 le statut partagé (panneau de l’extension, app) dit « à expédier »', ST.statutVenteVc && ST.statutVenteVc(sac, {}));
    dit(!VR.aExpedierVc({ ...sac, etat: 'CANCELLED', statutVc: 'shipmentComplete', etapesVc: { sellerSale: 'done', sellerShipment: 'cancelled' } }), 'VC3 annulée ⇒ jamais à expédier');
    dit(!VR.aExpedierVc({ ...sac, etat: 'COMPLETED' }) && !VR.aExpedierVc({ ...sac, etat: 'IN_PROGRESS' }), 'VC4 le mot de Vestiaire d’une étape d’après (terminée) ou relu IN_PROGRESS gagne ⇒ rien');
    dit(!VR.aExpedierVc({ ...sac, etapesVc: { ...sac.etapesVc, sellerShipment: 'done' }, statutVc: 'deliveryInProgress' }), 'VC5 envoi fait (frise) ⇒ plus à expédier');
    dit(!VR.aExpedierVc({ ...sac, etat: '', statutVc: 'saleCancelled' }) && !VR.aExpedierVc({ ...sac, etat: '', etapesVc: { sellerSale: 'refunded', sellerShipment: 'pending' } }), 'VC8 annulée ou remboursée dite par le statut ou la frise (sans mot) ⇒ jamais à expédier');
    dit(!VR.aExpedierVc({ productId: '70000002', etat: '', aExpedier: false, sources: ['ventes'] }), 'VC6 frise pas lue (« pas su ») ⇒ rien de déduit');
    const bg = require('fs').readFileSync(path.join(R, 'vinted-sync-extension/background.js'), 'utf8');
    dit(/function envoiAttenduVc\(v\)/.test(bg) && /if \(v\.aExpedier !== true\) return !p\.prouvee && \(attendEnvoiLuVc\(v\) \|\| envoiAttenduVc\(v\)\);/.test(bg), 'VC7 l’extension porte la MÊME règle (copie refabriquée)');
  });

  // ── DP. « VRM a décidé » (src/colisPartis/regle.js) : la sortie par « reçue » est une décision annoncée, preuve SÛRE. ──
  await essaie('DP — VRM a décidé', async () => {
    const CP = await charge('src/colisPartis/regle.js');
    dit(CP.forceDepart && CP.forceDepart({ type: 'recue', at: 1 }) === 'sur', 'DP1 « reçue par l’acheteur » (identité) est une preuve SÛRE du pop-up « VRM a décidé »');
    const ev = CP.evenementsColisPartis ? CP.evenementsColisPartis([{ tx: '1700009001', aExpedier: true, raison: { type: 'recue', at: 5 } }]) : null;
    dit(Array.isArray(ev) && ev.length === 1 && ev[0].type === 'colis_parti' && ev[0].depart && ev[0].depart.cle === 'recue', 'DP2 annoncée « partie », sa source dite (« reçue par l’acheteur »)', JSON.stringify(ev));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-colis-deduits : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
