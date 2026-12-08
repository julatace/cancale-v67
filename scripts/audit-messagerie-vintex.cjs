#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  UN MESSAGE DANS N'IMPORTE QUELLE CONVERSATION, COMME VINTEX (ext. 5.583, `messagerievintex`)
//
//  Observateur du 8 déc. : la page de Vinted (et Vintex) lit la boîte `messaging/main/inbox`, LA conversation, sa
//  transaction, le résumé des évaluations de l'autre personne, puis ~6 s plus tard POST `conversations/{uuid}/replies`
//  `{content, is_personal_data_sharing_check_skipped, photo_temp_uuids}` avec le jeton de la page, puis relit.
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) : `repondreCarte` sur une conversation uuid, depuis l'onglet.
//   M1  la chaîne dans l'ordre (inbox, conversation, transaction, évaluations, réponse), le corps exact, cookies de la page,
//       jamais d'`Authorization`, le jeton de la page ; « envoyé » seulement RELU (notre texte dans la conversation relue)
//   M2  réponse 201 jamais relue ⇒ « à vérifier » (code a_verifier), jamais « envoyé »
//   M3  un 403 à la réponse ⇒ pause posée, rien dit parti ; un 403 à la lecture ⇒ aucune écriture
//   M4  conversation non rendue par la session de l'onglet (404) ⇒ aucune écriture
//   M5  la porte des messages n'ouvre QUE la conversation choisie (une autre uuid, inquiries, offres : rien ne part)
//   M6  un autre compte connecté dans l'onglet ⇒ rien ne part
//   M7  plafond d'actions de l'heure atteint ⇒ rien ne part
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom`, `--prouve`. Données inventées.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'sans-relecture': ["if (par) { noterDiag('message_relu_' + par);", "if (true) { noterDiag('message_relu_' + par);"],
  'porte-ouverte': ["return !!c && ECRITURES_MESSAGE.some((re) => re.test(a)) && a.endsWith(`/conversations/${c}/replies`);", "return true;"],
  'porte-toute-conv': ["&& a.endsWith(`/conversations/${c}/replies`);", ";"],
  'sans-preuve-conv': ["if (!cv) { if (r2 && r2.ok && r2.json)", "if (false) { if (r2 && r2.ok && r2.json)"],
  'frein-ignore': ["if (st === 403 || st === 429) { noterDiag('message_req_frein_' + st); return pauseDit(r); }", ""],
  'sans-garde': ["const stop = await gardeStricte(String(uid), accD, { reserve: RESERVE_GESTES, secu: { sorte: 'reponse', mode: 'clic' } });", "const stop = null;"],
  'sans-lectures': ["if (tx) { const r3 = await lire(`/api/v2/transactions/${tx}`); if (frein(r3)) return pauseDit(r3); }", ""],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ M\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-messagerie-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const UID = '111', UUID = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d', AUTRE = '9f8e7d6c-5b4a-4321-8fed-cba987654321';
const ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const TEXTE = 'Bonjour, elle est toujours disponible, je peux l’envoyer demain.';
const SENDER = { tab: { id: 7, url: `https://www.vinted.fr/inbox/${UUID}` } };
function monter(o = {}) {
  const ecrits = [];
  const conv = () => ({ conversation: { id: UUID, opposite_users: [{ id: 201 }], transaction: { id: 5001 }, messages: [{ entity_type: 'message', entity: { body: 'Toujours dispo ?', user_id: 201 } }, ...ecrits] } });
  const plein = o.plafond ? { vrmActions: { [UID]: Array.from({ length: 100 }, (_, i) => Date.now() - 1000 - i * 1000) } } : {};
  const f = faireFond({ src: BG, connecte: o.autreCompte ? '999' : UID, comptes: [ACC], lignes: {}, store: plein,
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin === '/messaging/main/inbox') return o.inboxFrein ? { status: 403, body: {} } : { status: 200, body: { conversations: [{ id: UUID }] } };
      if (e.methode === 'GET' && e.chemin === `/messaging/main/conversations/${UUID}`) return o.conv404 ? { status: 404, body: { code: 404 } } : { status: 200, body: conv() };
      if (e.methode === 'GET' && e.chemin === '/api/v2/transactions/5001') return { status: 200, body: { transaction: { id: 5001, item_id: 101 } } };
      if (e.methode === 'GET' && e.chemin.startsWith('/api/v2/user_feedbacks/summary')) return { status: 200, body: { summary: {} } };
      if (e.methode === 'POST' && e.chemin === `/messaging/main/conversations/${UUID}/replies`) {
        if (o.reponse403) return { status: 403, body: {} };
        let c = {}; try { c = JSON.parse(e.corps); } catch (_) {}
        if (!o.jamaisRelu) ecrits.push({ entity_type: 'message', entity: { body: c.content, user_id: Number(UID) } });
        return { status: 201, body: { conversation_id: UUID } };
      }
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  f.ctx.notifierApp = async () => {};
  return f;
}
const jouer = (f, conv = UUID) => f.ctx.repondreCarte({ conv, texte: TEXTE, confirme: true }, SENDER).catch((e) => ({ erreur: String(e && e.stack || e) }));
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const court = (f, r) => JSON.stringify({ r, v: f.j.vinted.map((x) => x.methode + ' ' + x.chemin) });
(async () => {
  { const f = monter(); const r = await jouer(f);
    const v = f.j.vinted.map((x) => x.methode + ' ' + x.chemin.split('?')[0]);
    const ordre = ['GET /messaging/main/inbox', `GET /messaging/main/conversations/${UUID}`, 'GET /api/v2/transactions/5001', 'GET /api/v2/user_feedbacks/summary', `POST /messaging/main/conversations/${UUID}/replies`];
    const idx = ordre.map((x) => v.indexOf(x));
    const W = ecr(f); let c = null; try { c = JSON.parse(W[0] && W[0].corps); } catch (_) {}
    const relu = v.lastIndexOf(`GET /messaging/main/conversations/${UUID}`) > idx[4];
    const sansAuth = W.every((x) => !Object.keys(x.entetes || {}).some((k) => /^authorization$/i.test(k)) && x.credentials === 'include' && (x.entetes || {})['x-csrf-token'] === 'jeton-de-la-page-0123456789abcdef');
    dit(r && r.ok === true && r.relu === true && idx.every((k, i) => k >= 0 && (i === 0 || k > idx[i - 1])) && W.length === 1 && relu && sansAuth, 'M1 la chaîne de Vintex dans l’ordre, une seule écriture, cookies + jeton de la page, « envoyé » après relecture', court(f, r));
    dit(c && c.content === TEXTE && c.is_personal_data_sharing_check_skipped === false && c.photo_temp_uuids === null && Object.keys(c).length === 3, 'M1b le corps exact de Vintex (content, is_personal_data_sharing_check_skipped, photo_temp_uuids)', JSON.stringify(c)); }
  { const f = monter({ jamaisRelu: true }); const r = await jouer(f);
    dit(r && r.ok === false && r.code === 'a_verifier' && ecr(f).length === 1, 'M2 réponse 201 jamais relue ⇒ « à vérifier », jamais « envoyé », jamais renvoyée', court(f, r)); }
  { const f = monter({ reponse403: true }); const r = await jouer(f);
    const p = await f.ctx.pauseVinted().catch(() => null);
    dit(r && r.ok === false && r.code === 'vinted-pause' && !!p && ecr(f).length === 1, 'M3 un 403 à la réponse ⇒ pause posée, rien dit parti', court(f, r) + ' pause=' + JSON.stringify(p)); }
  { const f = monter({ inboxFrein: true }); const r = await jouer(f);
    dit(r && r.ok === false && ecr(f).length === 0, 'M3b un 403 à la lecture de la boîte ⇒ aucune écriture', court(f, r)); }
  { const f = monter({ conv404: true }); const r = await jouer(f);
    dit(r && r.ok === false && ecr(f).length === 0, 'M4 conversation non rendue par la session de l’onglet ⇒ aucune écriture', court(f, r)); }
  { const f = monter(); const n0 = f.j.vinted.length;
    const porte = f.ctx.vintedPageFavori;
    const a = porte ? await porte(ACC, `https://api.vinted.fr/messaging/main/conversations/${AUTRE}/replies`, { content: 'x' }, { message: true, conv: UUID }) : null;
    const b = porte ? await porte(ACC, 'https://api.vinted.fr/messaging/main/inquiries', {}, { message: true, conv: UUID }) : null;
    const c = porte ? await porte(ACC, '/api/v2/transactions/5001/offers', {}, { message: true, conv: UUID }) : null;
    dit(typeof f.ctx.ecritureMessagePermise === 'function' && [a, b, c].every((x) => x && x.rienParti === true) && f.j.vinted.length === n0, 'M5 la porte des messages n’ouvre que la conversation choisie', JSON.stringify([a, b, c])); }
  { const f = monter({ autreCompte: true }); const r = await jouer(f);
    dit(r && r.ok === false && ecr(f).length === 0, 'M6 un autre compte dans l’onglet ⇒ rien ne part', court(f, r)); }
  { const f = monter({ plafond: true }); const r = await jouer(f);
    dit(r && r.ok === false && ecr(f).length === 0, 'M7 plafond d’actions de l’heure atteint ⇒ rien ne part (la garde stricte avant l’écriture)', court(f, r)); }
  console.log(`\n${ko ? '❌' : '✅'} messagerie comme Vintex : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
