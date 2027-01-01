#!/usr/bin/env node
// audit-ia-conv-recentes — Julien, 27 déc. : « je veux que l'on voie lorsque l'IA est activée et qu'elle va répondre aux messages… il faut qu'on puisse
// activer ça… et les boutons pour accepter les offres. Tout doit être vraiment parfait. » Mesuré ce jour-là : depuis le 14 déc., TOUTES les
// conversations de Vinted n'ont plus de n° (un uuid) ; les moteurs ne gardaient que les n° ⇒ ni réponse, ni acceptation. On EXÉCUTE le vrai
// background.js (scripts/_fond-vm.cjs) sur une conversation à uuid (données inventées, aucun appel réel). `AUDIT_BG=` un autre fichier ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), UI = process.env.AUDIT_UI || path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UID = '111', U = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d', IT = 7001, ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700))); };
const iso = (ms) => new Date(Date.now() + ms).toISOString();
function monter({ sect = {}, main = {}, offre = null, question = 'Bonjour, toujours disponible ?', cles = {}, inboxNum = false } = {}) {
  const ecrits = []; let etatOffre = 10;
  const m1 = { entity_type: 'message', created_at_ts: Math.floor(Date.now() / 1000) - 600, entity: { id: 1, user_id: 999, body: question } };
  const mO = () => ({ entity_type: 'offer_request_message', created_at_ts: Math.floor(Date.now() / 1000) - 300, entity: { user_id: 999, status: etatOffre, current: true, price: { amount: String(offre), currency_code: 'EUR' }, offer_request_id: 9, transaction_id: 55 } });
  const fil = () => [m1, ...(offre ? [mO()] : []), ...ecrits];
  const conv = { id: U, uuid: U, opposite_user: { id: 999, login: 'lea_banc', feedback_reputation: 1, review_count: 30 }, transaction: { id: 55, item_id: IT, item_title: 'Baskets banc' }, messages: fil() };
  const page = () => ({ conversation: { id: U, core_id_deprecated: null, allow_reply: true, opposite_users: [{ type: 'user', data: { id: '999', login_name: 'lea_banc' } }], transaction: { id: 55 },
    data: { subject: 'Baskets banc', transaction_id: '55', items: [{ title: 'Baskets banc', inventory_item_id: String(IT) }] }, messages: fil().map((x, i) => ({ id: 'm' + i, message_type: 'x', data: Object.assign({}, x, { entity: x.entity }) })) } });
  const lignes = { main: Object.assign({ capturedAt: iso(0), vinted_annonce_numeros: { [IT]: { num: '12', min: '45' } }, vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } }, vinted_offres_garde: { at: Date.now(), items: {}, vendues: {} } }, main), vinted_listing_dates: {},
    [`harvest_${UID}_listings`]: { capturedAt: iso(-6e4), payload: { items: [{ id: IT, title: 'Baskets banc', brand_title: 'Banc', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }] } },
    [`harvest_${UID}_profile`]: { capturedAt: iso(0), payload: { user: { id: 111, login: 'banc' } } },
    [`harvest_${UID}_inbox`]: { capturedAt: iso(0), payload: { conversations: [{ id: U, updated_at: iso(-6e5) }] } }, [`harvest_${UID}_conv_${U}`]: { capturedAt: iso(0), payload: { conversation: conv } },
    vrm_reglages_auto: { v: 1, cles: Object.assign({ vinted_bleam: { v: 1, comptes: { [UID]: sect } } }, cles) } };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin === `/messaging/main/conversations/${U}`) return { status: 200, body: page() };
      if (e.methode === 'POST' && e.chemin === `/messaging/main/conversations/${U}/replies`) { let c = {}; try { c = JSON.parse(e.corps); } catch (_) {} ecrits.push({ entity_type: 'message', created_at_ts: Math.floor(Date.now() / 1000), entity: { id: 2, user_id: 111, body: c.content } }); return { status: 201, body: { conversation_id: U } }; }
      if (e.methode === 'PUT' && /\/transactions\/55\/offer_requests\/9\/(accept|reject)$/.test(e.chemin)) { etatOffre = /accept$/.test(e.chemin) ? 20 : 30; return { status: 200, body: { code: 0 } }; }
      return { status: 404, body: {} }; } });
  const c = f.ctx; c.document = { cookie: 'anon_id=banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  c.garde = async () => null; c.gardeStricte = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false; c.compterAction = async () => ({ ok: true }); c.compterLecture = async () => ({ ok: true });
  c.gardePrixEcriture = async () => ({ ok: true, ticket: null }); c.membreExclu = async () => false; c.wait = async () => {}; c.setTimeout = (g) => { Promise.resolve().then(() => { try { g(); } catch (_) {} }); return 1; }; c.iaDansOffre = async () => (f.offre || 'oui'); c.notifierApp = async () => {};
  return Object.assign(f, { ecrits });
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET').map((v) => v.methode + ' ' + v.chemin);
(async () => {
  const reel = { repondreAcheteurs: { actif: true, allumeAt: 1 } };
  { const f = monter({ sect: reel }); for (let i = 0; i < 3; i++) await f.ctx.raTick(UID).catch((e) => console.log(String(e && e.stack).slice(0, 400))); const j = await f.ctx.raJournal(UID);
    dit(ecr(f).filter((x) => x === `POST /messaging/main/conversations/${U}/replies`).length === 1, 'A1 allumée : une conversation récente (uuid) reçoit SA réponse, une seule fois', { e: ecr(f), j });
    dit((j || []).some((e) => e.conv === U && e.etat === 'fait' && e.texte), 'A2 le journal dit « fait », avec le texte parti', j);
    const v = await f.ctx.raCarte({ quoi: 'lire' }, { tab: { id: 7, url: 'https://www.vinted.fr/' } }).catch((e) => String(e)); dit(v && v.ok && v.decisions.some((x) => x.conv === U && x.etat === 'fait' && 'du' in x) && typeof v.enLigne === 'boolean' && v.porte === 'oui', 'A3 le panneau reçoit la décision de CETTE conversation, son heure et l’état de l’IA', v); }
  // (27 déc. soir, Julien : « là ça répond pas ») un moment calme : la décision est notée tout de suite, l'envoi attend, sans user d'essai.
  { const f = monter({ sect: reel }); let calme = true; f.ctx.garde = async () => (calme ? { ok: false, code: 'discretion', quoi: 'calme', attendreMs: 90000, error: 'Moment calme' } : null); await f.ctx.raTick(UID); await f.ctx.raTick(UID); let j = (await f.ctx.raJournal(UID)) || [];
    dit(!ecr(f).length && j.length === 1 && j[0].etat === 'prevu' && !(Number(j[0].essais) > 0) && Number(j[0].du) > Date.now(), 'A5 moment calme : réponse préparée et vue, rien ne part, aucun essai usé', { j, e: ecr(f) });
    calme = false; f.lignes['vrm_ra_' + UID].j[0].du = Date.now() - 1; await f.ctx.raTick(UID); dit(ecr(f).filter((x) => /replies$/.test(x)).length === 1, 'A6 le moment calme fini : elle part', ecr(f));
    const e = f.ctx.raEcheance, t = Date.now(), q = (m) => ({ messages: [{ deMoi: false, at: t - m * 60000 }] }); dit(e(q(0), t, 6e5) >= t + 6e5 - 5 && e(q(9), t, 6e5) <= t + 90000 && e(q(9), t, 6e5) >= t + 30000 && e(q(60), t, 6e5) > t, 'A7 le délai compte à partir de SA question, jamais tout de suite', [e(q(0), t, 6e5) - t, e(q(9), t, 6e5) - t]); }
  { const f = monter({}); await f.ctx.raTick(UID); dit(!ecr(f).length, 'A4 éteinte (défaut) : rien ne part', ecr(f));
    const S = { tab: { id: 7, url: 'https://www.vinted.fr/' } }; let r = await f.ctx.raCarte({ quoi: 'regler', actif: true }, S); dit(r && r.code === 'confirmation' && !((f.lignes.vrm_reglages_auto.cles.vinted_bleam.comptes[UID] || {}).repondreAcheteurs || {}).actif, 'B1 allumer sans SA confirmation : rien n’est écrit', r);
    r = await f.ctx.raCarte({ quoi: 'regler', actif: true, confirme: true }, S); const R1 = (f.lignes.vrm_reglages_auto.cles.vinted_bleam.comptes[UID] || {}).repondreAcheteurs; dit(r && r.ok && r.reglage.actif === true && R1 && R1.actif === true && R1.essai === true /* 30 déc. (Julien, demande 93) : « une phase d'essai puis on valide » — allumer commence par l'essai */ && Number(R1.allumeAt) > 0, 'B2 l’interrupteur du panneau allume pour de vrai (écrit, relu, daté)', [r, R1]);
    r = await f.ctx.raCarte({ quoi: 'regler', actif: false, confirme: true }, S); dit(r && r.ok && r.reglage.actif === false, 'B3 il éteint', r && r.reglage);
    f.offre = 'non'; r = await f.ctx.raCarte({ quoi: 'regler', actif: true, confirme: true }, S); dit(r && r.ok === false && r.code === 'horsoffre', 'B4 hors de son offre : refusé, dit', r); }
  { const f = monter({ sect: { repondreAcheteurs: { actif: true, allumeAt: 5 } } }); const S = { tab: { id: 7, url: 'https://www.vinted.fr/' } }; await f.ctx.raArreter(UID, 'pause'); let v = await f.ctx.raCarte({ quoi: 'lire' }, S); const a = !!v.arrete; await new Promise((ok) => setImmediate(() => setTimeout(ok, 5))); v = await f.ctx.raCarte({ quoi: 'regler', actif: true, confirme: true }, S);
    dit(a && v && v.ok && !v.arrete && v.reglage.actif === true, 'B5 arrêtée par un frein : « Reprendre » la relance', v && { arrete: v.arrete, r: v.reglage }); }
  { const f = monter({ offre: 50, main: { vinted_offres_auto: true } });
    const l = await f.ctx.offresEnAttente(UID); dit(l.length === 1 && l[0].conv === U, 'C1 l’offre d’une conversation récente est vue', l);
    const r = await f.ctx.relireOffre(ACC, l[0]); dit(r.etat === 'attend', 'C2 elle se relit chez Vinted par son uuid', r.etat);
    const g = await f.ctx.repondreOffre({ uid: UID, tx: '55', oid: '9', item: String(IT), quoi: 'accept', conv: U, prix: 50, relue: true, pseudo: 'lea', article: 'x', msg: null }); dit(g && g.ok === true && ecr(f).includes('PUT /api/v2/transactions/55/offer_requests/9/accept'), 'C3 accepter part, une fois', [g, ecr(f)]); }
  { const f = monter({ offre: 50 }); const g = await f.ctx.repondreOffreInterface(ACC, { conv: U, tx: '55', oid: '9', accepter: false }); dit(g && g.ok === true && ecr(f).join() === 'PUT /api/v2/transactions/55/offer_requests/9/reject', 'C4 SON bouton « Refuser » marche aussi (fil relu d’abord)', [g, ecr(f)]); }
  { const f = monter({ offre: 50 }); let n = 0; for (const v of ['pas-un-id', '', '12 34', 'Baskets banc']) { const g = await f.ctx.repondreOffreInterface(ACC, { conv: v, tx: '55', oid: '9', accepter: true }); if (g && g.rienParti) n++; } dit(n === 4 && !ecr(f).length, 'D1 une conversation = un n° ou un uuid ; un titre ne fait jamais rien partir', [n, ecr(f)]); }
  // (27 déc., revue) La boîte passe de l'uuid au n° d'une visite à l'autre : la MÊME conversation, jamais une deuxième réponse à la même question.
  { const f = monter({ sect: reel }); await f.ctx.raTick(UID); const n1 = ecr(f).length; const l = f.lignes[`harvest_${UID}_conv_${U}`], c0 = l.payload.conversation, N = 4242;
    delete f.lignes[`harvest_${UID}_conv_${U}`]; f.lignes[`harvest_${UID}_conv_${N}`] = { capturedAt: iso(0), payload: { conversation: Object.assign({}, c0, { id: N, uuid: U, messages: c0.messages.slice(0, 1) }) } }; f.lignes[`harvest_${UID}_inbox`].payload.conversations = [{ id: N, updated_at: iso(0) }];
    for (let i = 0; i < 3; i++) await f.ctx.raTick(UID); const j = await f.ctx.raJournal(UID); dit(n1 === 1 && ecr(f).length === 1 && j.filter((e) => e.sorte === 'message').length === 1, 'D2 uuid puis n° : une seule décision, une seule réponse', { n1, e: ecr(f), j }); }
  { const f = monter(), AG = { agent: { actif: true, allumeAt: 1, repondre: true, negocier: false } }; const vF = f.ctx.filVintedRange ? await f.ctx.raFilFrais(UID, ACC, U, Date.now() + 5000) : null; void AG; dit(vF && vF.conv === U && vF.alias.includes(U) && vF.messages.length === 1, 'D3 un fil nommé par son uuid se relit frais chez Vinted', vF); }
  dit(/const f = await raFilFrais\(uid, acc, du\.conv, Number\(du\.at\) \|\| 0\);\s*(?:if \(f && f\.budget\) \{[^\n]*\n\s*)?if \(!f\) \{ const n/.test(fs.readFileSync(SRC, 'utf8')), 'D4 l’agent relit le fil plus récent que sa décision avant d’envoyer');
  const ui = fs.readFileSync(UI, 'utf8');
  dit(/\$\{iaMessagesHtml9\(\)\}\$\{aDroite14(?: \|\| choisie)? \? '' : page14\}/.test(ui) && /pucesIa9\(x\)\)\}/.test(ui) && /convIaHtml9\(x\)/.test(ui) && /<div data-activite9>\$\{iaTroisHtml9\(\)\}/.test(ui), 'E1 le panneau : bandeau dans Messages, mot sur chaque conversation, les trois interrupteurs dans Activité');
  const sv = fs.readFileSync(path.join(R, 'api/_lib/ia-en-ligne.js'), 'utf8'); const M = await import('file://' + path.join(R, 'api/_lib/ia-en-ligne.js')); dit(M.lireIdentite('conv:' + U, 'reponse') && M.lireIdentite('conv:' + U, 'reponse').valeur === U && M.lireIdentite('conv:abc', 'reponse') === null && !!sv, 'E2 le serveur reconnaît la conversation par son uuid');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ conversations récentes : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'); let mal = 0; const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'iacr-'));
    for (const [n, a, b] of [['un seul nom', "const clesConv = (cle, f) => {", "const clesConv = (cle, f) => { f = null;"], ['filtre des n°', "if (!estIdConv(id) || vus.has(id)) continue;", "if (!/^[1-9]\\d{0,19}$/.test(id) || vus.has(id)) continue;"], ['geste par n° seul', "const ID_CONV = { test: (v) => estIdConv(v) };", 'const ID_CONV = ID_INTERFACE;'], ['relecture par n° seul', 'if (parU && vF && vF.conversation.uuid === uF) vF.conversation.id = uF;', 'if (parU) return { ok: false, json: null };'], ['sans confirmation', "if (actif && msg.confirme !== true) return { ok: false, code: 'confirmation' };", 'msg.confirme = true;'], ['sans porte', "['offresIA', 'repondreAcheteurs'].includes(msg.valeur.section)", "msg.valeur.section === 'offresIA'"]]) {
      if (!s.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; } const p = path.join(d, 'background.js'); fs.writeFileSync(p, s.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_BG: p }, encoding: 'utf8' }); if (x.status === 0) mal++; console.log(`  ${x.status ? '✅' : '❌'} mutation « ${n} » ⇒ ${x.status ? 'rouge' : 'PASSE'}`); }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
