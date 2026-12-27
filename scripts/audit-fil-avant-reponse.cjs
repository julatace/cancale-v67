#!/usr/bin/env node
// audit-fil-avant-reponse — Julien, 27 déc. : « ça ne répond pas aux messages ». La réponse écrite était bloquée au moment de partir
// (`fil_pas_relu`) : la conversation relue à l'ancienne adresse de Vinted, et le budget des ventes déjà plein (20/20). On EXÉCUTE le vrai
// background.js. Tout est inventé. `--mutation` : chaque règle remise comme avant ⇒ rouge.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'); const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), BG = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'); let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
const UID = '111', CONV = '502000000001', U = '01a2b838-0000-7000-8000-0b4c358ea167', AUTRE = '01a2b838-0000-7000-8000-0b4c358ea168', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };
const fil = (uuid, core) => ({ conversation: { id: uuid, core_id_deprecated: core, opposite_users: [{ id: 999, login: 'lea' }], messages: [{ data: { entity_type: 'message', created_at_ts: Math.floor(Date.now() / 1000) - 60, entity: { id: 1, body: 'Bonjour, toujours disponible ?', user_id: 999 } } }], data: { transaction_id: 55, items: [{ id: 7001, title: 'Blazer banc' }] } } });
(async () => {
  const monter = async (o = {}) => { const f = faireFond({ src: BG, lignes: { main: {} }, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) });
    const c = f.ctx, dem = []; c.vintedPage = async (a, m, ch) => { dem.push(String(ch)); return /messaging\/main\/conversations\//.test(ch) ? { ok: true, status: 200, json: o.rend || fil(U, Number(CONV)) } : { ok: false, status: 404, json: null }; };
    await c.chrome.storage.local.set({ vrmFilsVinted: { [UID]: { [CONV]: { a: 1, u: U } } }, vrmLectures: { [UID]: o.plein ? Array.from({ length: 20 }, () => Date.now() - 60000) : [], ['env' + UID]: o.filPlein ? Array.from({ length: 120 }, () => Date.now() - 60000) : [] } });
    return { c, dem }; };
  { const { c, dem } = await monter(); const r = await c.raFilFrais(UID, ACC, CONV, 0); dit(r && r.messages && r.messages.length === 1 && dem.length === 1 && dem[0].includes(U), 'F1 la conversation se relit à la nouvelle adresse, une seule requête', { r, dem }); }
  { const { c } = await monter({ plein: true }); const r = await c.raFilFrais(UID, ACC, CONV, 0); dit(r && r.messages && r.messages.length === 1, 'F2 budget des ventes plein : la réponse à une cliente part quand même', r); }
  { const { c, dem } = await monter({ filPlein: true }); const r = await c.raFilFrais(UID, ACC, CONV, 0); dit(r && r.budget === true && !dem.length, 'F3 réserve des relectures d’envoi pleine (120/h, 27 déc.) : dit, aucune requête, aucun essai perdu', { r, dem }); }
  { const { c } = await monter({ rend: fil(AUTRE, 502000000009) }); const r = await c.raFilFrais(UID, ACC, CONV, 0); dit(r === null, 'F4 une AUTRE conversation rendue : rien ne part', r); }
  { const { c, dem } = await monter({ plein: true }); const r = await c.relireOffre(ACC, { conv: CONV, oid: '1', tx: '55', prix: 20 }); dit(dem.length === 1 && dem[0].includes(U) && !r.budget && r.r && r.r.ok, 'F5 une offre se relit pareil avant d’y répondre', { r, dem }); }
  { const { c } = await monter(), f = (id, raison, at) => ({ id, etat: 'au_vendeur', raison, sorte: 'message', at }), t = Date.now(), L = [f('a', 'fil_pas_relu', t - 60000), f('b', 'filtre_prix', t), f('c', 'fil_pas_relu', t - 864e5)]; let d = { v: 1, j: L };
    c.modifierLigneCas = async (id, faire) => { const n = faire(d); if (n !== undefined) d = n; return true; };
    const r1 = await c.raReprendre(UID, d.j); d.j = d.j.concat([f('a', 'fil_pas_relu', t)]); const r2 = await c.raReprendre(UID, d.j);
    dit(r1.map((e) => e.id).join() === 'b,c' && r2.map((e) => e.id).join() === 'b,c,a', 'F6 une question bloquée à tort est reprise UNE fois, jamais en boucle', [r1, r2]); }
  { const X = await import('file://' + path.join(R, 'src/iaContexte.js')), m = (t, d) => JSON.stringify((X.construireContexte({ annonce: { titre: t, description: d || '' }, messages: [] }).faits || []).filter((x) => x.cle === 'matiere'));
    dit(m('Blazer noir – Doublure en soie – Taille 36') === '[]' && /cuir/.test(m('Bottes en cuir', 'Semelle gomme')) && /laine/.test(m('Manteau en laine, doublure soie')) && !/soie/.test(m('Manteau en laine, doublure soie')), 'M1 « doublure en soie » n’est pas « en soie »', [m('Blazer noir – Doublure en soie – Taille 36'), m('Bottes en cuir', 'Semelle gomme')]); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ fil avant réponse : tout est vert');
  if (process.argv.includes('--mutation')) { const src = fs.readFileSync(BG, 'utf8'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'far-'));
    for (const [n, a, b] of [['l’ancienne adresse seule', "(u && adresseMessagerieVinted((acc && acc.domain) || 'www.vinted.fr', u)) || `/api/v2", "`/api/v2"], ['le budget des ventes', "const cl = await compterLecture('env' + String(uid)); if (!cl || !cl.ok) { noterDiag('ra_fil_budget')", "const cl = await compterLecture(String(uid)); if (!cl || !cl.ok) { noterDiag('ra_fil_budget')"], ['l’identité pas vérifiée', "{ noterDiag('fil_page_autre'); return", "if (false) { return"]]) {
      if (src.split(a).length !== 2) { ko++; console.log('  ❌ mutation introuvable : ' + n); continue; } const p = path.join(d, 'm.js'); fs.writeFileSync(p, src.replace(a, () => b)); const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { AUDIT_BG: p }), timeout: 50000 }); dit(r.status === 1, 'mutation rouge : ' + n); }
    fs.rmSync(d, { recursive: true, force: true }); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌', e); process.exit(1); });
