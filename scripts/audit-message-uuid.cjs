#!/usr/bin/env node
// audit-message-uuid (27 déc., Julien : « rien n'est parti : la page de Vinted ne montre pas la bonne conversation ») — répondre dans une
// conversation dont l'uuid n'est PAS su (base muette, fil jamais ouvert) : la boîte de la nouvelle messagerie le dit (`core_id_deprecated`),
// UNE lecture, puis la requête mesurée. On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs). Données inventées. `--mutation`.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'); const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), BG = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'); let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const UID = '111', ACC = { vinted_user_id: 111, domain: 'www.vinted.fr' }, U = 'aaaaaaaa-1111-4111-8111-111111111111', U2 = 'bbbbbbbb-2222-4222-8222-222222222222';
const fil = (id, core) => ({ id, core_id_deprecated: core, opposite_users: [{ type: 'user', data: { id: 900 + core, login_name: 'acheteuse_' + core } }], last_message: { created_at: '2026-12-27T10:00:00Z', data: { entity: { body: 'Bonjour' } } }, is_unread_by_current_user: true });
function monter(o = {}) {
  const j = { boite: 0, envoi: [], page: 0 }, f = faireFond({ src: BG, lignes: {}, vinted: () => ({ status: 200, body: {} }) }), c = f.ctx;
  c.filVintedRange = async () => { if (o.base === 'panne') return null; return null; };
  c.auPassageFile = async (_, g) => g();
  c.vintedPage = async (acc, m, adr) => { if (/messaging\/main\/inbox/.test(String(adr))) { j.boite++; return o.boite === 'panne' ? { ok: false, status: 0 } : { ok: true, status: 200, json: { conversations: o.boite === 'sans' ? [fil(U2, 78)] : [fil(U2, 78), fil(U, 77)] } }; } return { ok: true, status: 200, json: { conversation: { id: U, allow_reply: true, opposite_users: [], messages: [] } } }; };
  c.messageParRequete = async (acc, uid, conv, uuid, texte) => { j.envoi.push([conv, uuid, texte]); return { ok: true, status: 200, vu: true }; };
  c.requeteVinted = async () => { j.page++; return { ok: false, rienParti: true, sansPage: 'identite' }; };
  return { c, j };
}
(async () => {
  let m = monter(), r = await m.c.interfaceVinted(ACC, 'message', { conv: '77', texte: 'Bonjour, du 38.' });
  dit(r && r.ok && m.j.boite === 1 && m.j.envoi.length === 1 && m.j.envoi[0][1] === U && m.j.page === 0, 'U1 uuid pas su : la boîte le dit, le message part dans CETTE conversation (une lecture)', m.j);
  await m.c.interfaceVinted(ACC, 'message', { conv: '77', texte: 'Autre' });
  dit(m.j.boite === 1 && m.j.envoi.length === 2 && m.j.envoi[1][1] === U, 'U2 retenu : la fois d’après, aucune lecture de plus', m.j);
  m = monter({ boite: 'sans' }); await m.c.interfaceVinted(ACC, 'message', { conv: '77', texte: 'x' });
  dit(m.j.envoi.length === 0 && m.j.page === 1, 'U3 pas dans la boîte : jamais une autre conversation, la page comme avant', m.j);
  m = monter({ boite: 'panne' }); await m.c.interfaceVinted(ACC, 'message', { conv: '77', texte: 'x' });
  dit(m.j.envoi.length === 0 && m.j.page === 1, 'U4 boîte pas lue : rien d’inventé, la page comme avant', m.j);
  // La page de Vinted renvoie l'ancien n° vers son uuid : relu, prouvé, alors seulement le message part (une fois).
  for (const [nom, core, lu, envois] of [['U5 la page est arrivée sur l’uuid et Vinted dit « c’est elle » : le message part, une fois', 77, true, 1], ['U6 l’uuid de la page est une AUTRE conversation : rien ne part', 78, true, 0], ['U7 uuid pas relu : rien ne part', 77, false, 0]]) {
    m = monter({ boite: 'sans' }); const vp = m.c.vintedPage;
    m.c.requeteVinted = async () => { m.j.page++; return { ok: false, rienParti: true, sansPage: 'identite', pageUuid: U }; };
    m.c.vintedPage = async (acc, me, adr) => /main\/inbox/.test(String(adr)) ? vp(acc, me, adr) : lu ? { ok: true, status: 200, json: { conversation: { id: U, core_id_deprecated: core } } } : { ok: false, status: 0 };
    r = await m.c.interfaceVinted(ACC, 'message', { conv: '77', texte: 'Bonjour' });
    dit(m.j.envoi.length === envois && m.j.page === 1 && !!(r && r.ok) === !!envois && (!envois || m.j.envoi[0][1] === U), nom, m.j);
  }
  if (process.argv.includes('--mutation')) { const src = fs.readFileSync(BG, 'utf8');
    for (const [n, a, b] of [['sans la boîte', 'await uuidDuFilSur(acc, uid, x.conv)', 'await uuidDuFil(uid, x.conv)'], ['pas d’identité', 'String(x.id) === c && RE_UUID_CONV', 'RE_UUID_CONV'], ['uuid de la page cru sans preuve', '!f || String(f.core_id_deprecated) !== c', 'false']]) {
      if (!src.includes(a)) { ko++; console.log('  ❌ mutation introuvable : ' + n); continue; }
      const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'uuid-')), 'background.js'); fs.writeFileSync(p, src.split(a).join(b));
      const x = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { AUDIT_BG: p }), encoding: 'utf8' }); dit(x.status === 1, `mutation « ${n} » ⇒ rouge`); } }
  console.log(ko ? `\n❌ audit-message-uuid : ${ko} rouge(s)` : '\n✅ audit-message-uuid : tout est vert'); process.exit(ko ? 1 : 0);
})();
