#!/usr/bin/env node
// audit-besoin-reponse (30 déc.) — « Les messages doivent être vraiment envoyés lorsque les personnes ont des questions » (Julien).
// Exécute <besoin-reponse-regle> et <reponse-acheteur-regle> TELLES QU'ELLES SONT DANS background.js, puis `raTick` lui-même
// (vrai fond, fausse base, gestes comptés) :
//  B1 un CORPUS de messages inventés (aucune donnée réelle) en 5 langues : salutations seules, merci, accusés, messages de la
//     plateforme, constats (« taille 42 parfait », « je les ai payées 50 € »)  ⇒ en automatique RIEN ne part (ni réponse, ni offre,
//     ni « je vérifie ») ; salutations, merci et plateforme ne dérangent même pas Julien ('rien') ; un constat pas sûr ⇒ à lui ;
//  B2 les VRAIES questions et demandes (« ? », mots de question, « envoie-moi », « je vous en propose 50 € »), même sans « ? »,
//     passent la porte : celles que l'annonce sait (dispo, taille, état, coupe, offre) partent comme avant ;
//  B3 le dernier message est le sien ⇒ rien ; le mode à la main n'est pas changé (une proposition, jamais un envoi) ;
//  B4 le fond : « Bonjour ! » et « Vérifie ta commande… » ⇒ AUCUN geste, la décision « sautée » est notée UNE fois avec SA phrase
//     (Activité : « pas de vraie question ») ; « Toujours dispo ? » ⇒ une réponse, notée avec la question ET la réponse.
//  B5 le dernier message est de Vinted (champs machine, puis l'aperçu en 5 langues) ⇒ jamais « à répondre » ; B6 ni réponse de l'IA.
// --src <background.js> : lancer sur un autre arbre (le code d'avant doit rougir). --prouve : la porte affaiblie ⇒ rouge.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension/background.js');
const bloc = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); return i < 0 || j < 0 ? null : t.slice(i, j + b.length); };
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();

// ── LE CORPUS (inventé) ──
// non : [texte, attendu] — 'rien' (personne dérangé) ou 'vendeur' (pas sûr : à toi de répondre). Jamais un envoi.
const NON = [
  ['Bonjour !', 'rien'], ['Bonjour, ça va ?', 'rien'], ['Coucou 👋', 'rien'], ['Salut, comment vas-tu ?', 'rien'], ['Bonsoir madame', 'rien'],
  ['Hello, how are you?', 'rien'], ['Hi! How’s it going?', 'rien'], ['Hola, ¿qué tal?', 'rien'], ['Ciao! Come stai?', 'rien'], ['Hallo, wie geht’s?', 'rien'],
  ['Merci beaucoup !', 'rien'], ['Bien reçu, merci, super vendeur', 'rien'], ['Merci pour l’envoi rapide, taille parfaite', 'rien'], ['Thanks a lot, received today', 'rien'], ['Grazie mille, ricevuto', 'rien'], ['Danke, alles gut erhalten', 'rien'], ['Gracias, recibido', 'rien'],
  ['Ok d’accord', 'rien'], ['Parfait 👍', 'rien'], ['😊', 'rien'],
  ['Vérifie ta commande avant le 31 déc. et confirme que tout va bien.', 'rien'], ['Ton colis a été expédié.', 'rien'], ['Check your order before 31 Dec.', 'rien'], ['Il tuo pacco è stato consegnato.', 'rien'], ['Dein Paket wurde zugestellt.', 'rien'],
  ['Taille 42 parfait pour moi', 'vendeur'], ['Elles sont en très bon état, je confirme', 'vendeur'], ['Je les ai payées 50 € l’an dernier', 'vendeur'],
  ['Super paire, j’adore la couleur', 'vendeur'], ['Je reviens vers toi ce soir', 'vendeur'], ['Size 42 perfect for me', 'vendeur'], ['Me encantan, son preciosas', 'vendeur'],
];
// oui : [texte, doitPartir] — passent la porte ; doitPartir = l'annonce sait répondre ⇒ un envoi automatique (comme avant).
const OUI = [
  ['Bonjour, toujours dispo ?', true], ['Toujours disponible', true], ['Is it still available?', true], ['¿Sigue disponible?', true], ['È ancora disponibile?', true], ['Sind die noch verfügbar?', true],
  ['Quelle taille ?', true], ['Est-ce qu’elles sont en bon état', true], ['Elle taille comment ?', true], ['What size is it', true],
  ['Je vous en propose 50 €', true], ['Dernier prix ?', true], ['Would you accept 50 €?', true], ['Te propongo 50 €', true],
  ['Tu peux m’envoyer une photo de la semelle svp', false], ['Send me more photos please', false], ['Pourquoi ce prix ?', false], ['Wann kannst du sie verschicken?', false],
];

const BG = fs.readFileSync(argSrc, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
function charger(src) {
  const c = {};
  vm.runInNewContext([bloc(src, '// <plancher-prix-regle>', '// </plancher-prix-regle>'), bloc(src, '// <reponses-rapides-mots>', '// </reponses-rapides-mots>'), bloc(src, '// <reponses-rapides-regle>', '// </reponses-rapides-regle>'), bloc(src, '// <lot-relance-regle>', '// </lot-relance-regle>'), bloc(src, '// <agent-vrm-regle>', '// </agent-vrm-regle>'),
    bloc(src, '// <reponse-acheteur-langues>', '// </reponse-acheteur-langues>'), bloc(src, '// <reponse-acheteur-reglage>', '// </reponse-acheteur-reglage>'), bloc(src, '// <reponse-acheteur-regle>', '// </reponse-acheteur-regle>'),
    ';globalThis.__f = { raDecider, raFaits, raReglage, raAttendReponse: typeof raAttendReponse === "function" ? raAttendReponse : null };'].join('\n'), c);
  return c.__f;
}
const part = (d) => !!d && (d.geste === 'repondre' || d.geste === 'negocier' || (d.geste === 'au_vendeur' && d.verifier === true));
function juger(F, quiet) {
  let rouges = 0; const note = (c, m, d) => { if (!quiet) dit(c, m, d); if (!c) rouges++; };
  const fx = F.raFaits({ titre: 'Nike Dunk Low Panda', taille: '42', etat: 'Très bon état', prix: 60, description: 'Taille normalement. Portées deux fois.' });
  const dec = (texte, x = {}) => F.raDecider(Object.assign({ mode: 'auto', conv: '7', messages: [{ deMoi: false, texte }], faits: fx, plancherC: 4500, enLigne: true, reglage: F.raReglage({ tours: 4 }) }, x));
  const envoyes = NON.filter(([t]) => part(dec(t)));
  note(!envoyes.length, `B1 ${NON.length} messages sans question (bonjour, merci, plateforme, constats, 5 langues) : rien ne part`, envoyes.map((x) => x[0] + ' ⇒ ' + JSON.stringify(dec(x[0]).geste)).join(' · '));
  const derange = NON.filter(([t, a]) => a === 'rien' && dec(t).geste !== 'rien');
  note(!derange.length, `B1 salutations, merci, accusés, plateforme : personne n’est dérangé (rien), jamais « à toi »`, derange.map((x) => x[0] + ' ⇒ ' + dec(x[0]).geste).join(' · '));
  const pasLui = NON.filter(([t, a]) => a === 'vendeur' && dec(t).geste !== 'au_vendeur');
  note(!pasLui.length, `B1 un constat pas sûr (« taille 42 parfait », « payées 50 € ») : à toi de répondre, rien ne part`, pasLui.map((x) => x[0] + ' ⇒ ' + JSON.stringify(dec(x[0]))).join(' · '));
  const bloquees = OUI.filter(([t]) => { const d = dec(t); return d.geste === 'rien' || /^pas_de_question/.test(String(d.raison || '')); });
  note(!bloquees.length, `B2 ${OUI.length} vraies questions ou demandes (avec ou sans « ? », 5 langues) passent la porte`, bloquees.map((x) => x[0] + ' ⇒ ' + JSON.stringify(dec(x[0]))).join(' · '));
  const ratees = OUI.filter(([t, p]) => p && !part(dec(t)));
  note(!ratees.length, `B2 celles que l’annonce sait (dispo, taille, état, coupe, offre) partent comme avant`, ratees.map((x) => x[0] + ' ⇒ ' + JSON.stringify(dec(x[0]))).join(' · '));
  if (F.raAttendReponse) {
    const faux = [...NON.filter(([t]) => F.raAttendReponse(t).oui), ...OUI.filter(([t]) => !F.raAttendReponse(t).oui)];
    note(!faux.length, 'B2 la règle seule (raAttendReponse) : chaque message du corpus jugé juste', faux.map((x) => x[0] + ' ⇒ ' + JSON.stringify(F.raAttendReponse(x[0]))).join(' · '));
  } else note(false, 'B2 la règle « attend une réponse » existe (raAttendReponse)');
  const d3 = dec('Toujours dispo ?', { messages: [{ deMoi: false, texte: 'Toujours dispo ?' }, { deMoi: true, texte: 'Oui' }] });
  note(d3.geste === 'rien', 'B3 le dernier message est le mien ⇒ rien');
  note(dec('Merci beaucoup !', { mode: 'manuel' }).geste === 'repondre' && dec('Quelle taille ?', { mode: 'manuel' }).geste === 'repondre', 'B3 à la main : proposé comme avant (son toucher décide)');
  return rouges;
}
let F;
try { F = charger(BG); } catch (e) { console.log('❌ B0 bloc absent ou cassé : ' + e.message); process.exit(1); }
juger(F, false);

// ── --prouve : la porte affaiblie dans une copie ⇒ au moins un rouge ──
if (process.argv.includes('--prouve')) {
  const MUT = [
    ['porte retirée', /if \(auto\) \{ const B = raAttendReponse\(question\);/, 'if (false) { const B = raAttendReponse(question);'],
    ['salutation avec « ? » acceptée', /return politesse \? \{ oui: false, raison: 'salutation' \} : \{ oui: true/, "return false ? { oui: false, raison: 'salutation' } : { oui: true"],
    ['plateforme non reconnue', /if \(RAC_SYSTEME\.some\(\(m\) => rrContient\(n, m\)\)\) return/, 'if (false) return'],
    ['pas sûr ⇒ oui', /return \{ oui: false, raison: 'pas_sur' \};/, "return { oui: true, raison: 'pas_sur' };"],
  ];
  for (const [nom, re, par] of MUT) {
    if (!re.test(BG)) { dit(false, `--prouve « ${nom} » : motif introuvable`); continue; }
    let r = 0; try { r = juger(charger(BG.replace(re, par)), true); } catch (_) { r = 1; }
    dit(r > 0, `--prouve « ${nom} » ⇒ ${r} rouge(s)`);
  }
}

// ── B5 (30 déc., photo de Julien : « Colis envoyé à l'acheteur. » · « Vérifie ta commande avant le 01 jan… » marqués « À répondre ») ──
//    le DERNIER message est de Vinted ⇒ jamais « à répondre » : les champs machine (entity_type, user_id) d'abord, l'aperçu ensuite.
function chargerRl(src) {
  const c = {};
  // (1er janv.) Les mots de Vinted par langue ont leur bloc à part, recopié lui aussi dans l'extension.
  const langues = src.includes('// <relances-langues>') ? bloc(src, '// <relances-langues>', '// </relances-langues>') + '\n' : '';
  vm.runInNewContext(langues + bloc(src, '// <relances-regle>', '// </relances-regle>') + '\n;globalThis.__r = { rlClasser, rlTexteSysteme: typeof rlTexteSysteme === "function" ? rlTexteSysteme : null };', c);
  return c.__r;
}
const SYS_TXT = ['Colis envoyé à l’acheteur.', 'Vérifie ta commande avant le 01 janv. et confirme que tout va bien.', 'Parcel sent to the buyer.', 'Check your order before 1 Jan.', 'Paquete enviado al comprador.', 'Revisa tu pedido antes del 1 de enero.', 'Pacco spedito all’acquirente.', 'Controlla il tuo ordine entro il 1 gennaio.', 'Paket an den Käufer gesendet.', 'Prüfe deine Bestellung bis zum 1. Januar.', 'Commande finalisée', 'Laisse une évaluation à ton acheteur'];
const ACH_TXT = ['Bonjour, le colis a été envoyé ?', 'Colis bien reçu, merci !', 'Je veux un remboursement', 'Bonjour, vérifie ta commande stp, il manque un lacet', 'Hello, parcel sent yet?', 'Tu peux faire 55 € ?'];
function jugerRl(R, quiet) {
  let rouges = 0; const note = (c, m, d) => { if (!quiet) dit(c, m, d); if (!c) rouges++; };
  const T0 = 1767000000;
  const ach = (t, s = 0) => ({ entity_type: 'message', created_at_ts: T0 + s, entity: { user_id: 999, body: t } });
  const etat = (t, s, type = 'status_message') => ({ entity_type: type, created_at_ts: T0 + s, entity: { title: t, subtitle: '' } });
  const cl = (msgs) => R.rlClasser({ conv: '1', msgs, opp: '999', uid: '111', txStatus: 300, complete: false, offre: null, venteStatut: 'Colis envoyé', auRelais: false }, (T0 + 3600) * 1000);
  const cas = [
    ['question puis « Colis envoyé à l’acheteur. » (status_message)', [ach('Tu envoies quand ?'), etat('Colis envoyé à l’acheteur.', 60)]],
    ['question puis « Vérifie ta commande… » (action_message)', [ach('Bien reçu ?'), etat('Vérifie ta commande avant le 01 janv.', 60, 'action_message')]],
    ['question puis un message de l’équipe Vinted (portal_message)', [ach('Bonjour ?'), { entity_type: 'portal_message', created_at_ts: T0 + 60, entity: { body: 'Ton colis a été déposé.' } }]],
    ['question puis un message SANS auteur (user_id absent)', [ach('Alors ?'), { entity_type: 'message', created_at_ts: T0 + 60, entity: { body: 'Paiement reçu.' } }]],
  ];
  const faux = cas.filter(([, m]) => cl(m).groupe === 'repondre');
  note(!faux.length, `B5 le dernier message est de Vinted (${cas.length} formes réelles) : jamais « à répondre »`, faux.map((x) => x[0] + ' ⇒ ' + JSON.stringify(cl(x[1]))).join(' · '));
  note(cl([etat('Colis envoyé à l’acheteur.', 0), ach('Merci, il arrive quand ?', 60)]).groupe === 'repondre', 'B5 Vinted d’abord, puis l’acheteur écrit : « à répondre » comme avant');
  if (R.rlTexteSysteme) {
    const pas = SYS_TXT.filter((t) => !R.rlTexteSysteme(t)), trop = ACH_TXT.filter((t) => R.rlTexteSysteme(t));
    note(!pas.length, `B5 l’aperçu seul : ${SYS_TXT.length} phrases de Vinted reconnues (5 langues)`, pas.join(' · '));
    note(!trop.length, `B5 l’aperçu seul : ${ACH_TXT.length} phrases d’acheteur JAMAIS prises pour Vinted (« le colis a été envoyé ? », « remboursement »…)`, trop.join(' · '));
  } else note(false, 'B5 la règle de l’aperçu existe (rlTexteSysteme)');
  return rouges;
}
let RL = null; try { RL = chargerRl(BG); } catch (e) { dit(false, 'B5 bloc <relances-regle> absent : ' + e.message); }
if (RL) jugerRl(RL, false);
if (RL && process.argv.includes('--prouve')) {
  const re = /rlDernierSysteme\(x\.msgs\) !== true/;
  if (!re.test(BG)) dit(false, '--prouve « dernier de Vinted ignoré » : motif introuvable');
  else { let r = 0; try { r = jugerRl(chargerRl(BG.replace(re, 'true')), true); } catch (_) { r = 1; } dit(r > 0, `--prouve « dernier de Vinted ignoré » ⇒ ${r} rouge(s)`); }
}

// ── B4 : le fond ──
(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111', T = Date.now();
  const msgA = (t) => ({ entity_type: 'message', created_at_ts: Math.floor(T / 1000) - 60, entity: { user_id: 999, body: t } });
  const lignes = (sect, convs) => {
    const L = { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] }, vinted_annonce_numeros: { '7001': { min: '45' } } }, vinted_listing_dates: {},
      ['harvest_' + UID + '_listings']: { capturedAt: new Date(T - 3600000).toISOString(), payload: { items: [{ id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }] } },
      ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((c) => ({ id: Number(c) })) } },
      vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: { repondreAcheteurs: sect } } } } } };
    for (const [c, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + c] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(c), opposite_user: { id: 999, login: x.login || 'lea_33' }, transaction: { id: x.tx || 55, item_id: 7001 }, messages: x.msgs } } };
    return L;
  };
  const monter = (convs) => {
    const Fd = faireFond({ src: argSrc, lignes: lignes({ actif: true, essai: false, allumeAt: 1, tours: 4 }, convs), connecte: UID });
    const gestes = [], c = Fd.ctx;
    c.garde = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false;
    c.compterAction = async () => ({ ok: true }); c.secuGeste = async () => null; c.gardePrixEcriture = async () => ({ ok: true, ticket: 't' });
    c.interfaceVinted = async (acc, g, dd) => { gestes.push({ g, conv: dd.conv, texte: dd.texte, prix: dd.prix }); return { ok: true, status: 200, vu: true }; };
    c.compterLecture = async () => ({ ok: true });
    c.vintedPage = async (acc, meth, chemin) => { const k = String(chemin).match(/conversations\/(\d+)/); const L = k && Fd.lignes ? Fd.lignes['harvest_' + UID + '_conv_' + k[1]] : null; return L ? { ok: true, status: 200, json: { conversation: L.payload.conversation } } : { ok: false, status: 404 }; };
    return { Fd, gestes };
  };
  const tick = async (m, n = 1) => { for (let i = 0; i < n; i++) await m.Fd.ctx.raTick(UID); };
  const J = async (m) => (await m.Fd.ctx.raJournal(UID)) || [];
  try {
    const m = monter({ 88001: { login: 'camille.b', msgs: [msgA('Bonjour !')] }, 88002: { login: 'tom_92', tx: 57, msgs: [msgA('Vérifie ta commande avant le 31 déc. et confirme que tout va bien.')] }, 88003: { login: 'lea_33', tx: 58, msgs: [msgA('Taille 42 parfait pour moi')] } });
    await tick(m, 4);
    const j = await J(m);
    dit(m.gestes.length === 0, 'B4 « Bonjour ! », un message de la plateforme, un constat : AUCUN geste (6 passages)', JSON.stringify(m.gestes));
    const s1 = j.filter((e) => String(e.conv) === '88001');
    dit(s1.length === 1 && s1[0].etat === 'saute' && /^pas_de_question/.test(s1[0].raison) && s1[0].question === 'Bonjour !', 'B4 « Bonjour ! » : noté UNE fois « sauté · pas de vraie question », avec SA phrase', JSON.stringify(s1));
    const s3 = j.filter((e) => String(e.conv) === '88003');
    dit(s3.length === 1 && s3[0].etat === 'au_vendeur' && s3[0].raison === 'pas_de_question' && !s3[0].texte, 'B4 un constat : à toi de répondre, aucun texte préparé', JSON.stringify(s3));
    const m2 = monter({ 88010: { login: 'nina', msgs: [msgA('Bonjour, toujours dispo ?')] } });
    await tick(m2, 4);
    const j2 = await J(m2), e2 = j2.find((e) => String(e.conv) === '88010');
    dit(m2.gestes.filter((x) => x.g === 'message').length === 1 && e2 && e2.etat === 'fait' && e2.question === 'Bonjour, toujours dispo ?' && !!e2.texte, 'B4 « Bonjour, toujours dispo ? » : une réponse partie, notée avec SA question et la réponse', JSON.stringify({ g: m2.gestes, e2 }));
    // B6 : une vraie question, puis Vinted écrit « Colis envoyé à l'acheteur. » : l'IA ne répond pas (le fil rangé, forme de Vinted).
    const m3 = monter({ 88020: { login: 'kelineee', tx: 60, msgs: [Object.assign(msgA('Bonjour, toujours dispo ?'), { created_at_ts: Math.floor(T / 1000) - 120 }), { entity_type: 'status_message', created_at_ts: Math.floor(T / 1000) - 60, entity: { title: 'Colis envoyé à l’acheteur.', subtitle: '' } }] } });
    await tick(m3, 4);
    dit(m3.gestes.length === 0, 'B6 question puis « Colis envoyé à l’acheteur. » : l’IA n’envoie RIEN (4 passages)', JSON.stringify(m3.gestes));
  } catch (e) { dit(false, 'B4 le fond a planté : ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-besoin-reponse : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
