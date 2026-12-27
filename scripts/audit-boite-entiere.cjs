#!/usr/bin/env node
// audit-boite-entiere — Julien, 27 déc. : « j'ai l'impression qu'il y a une limite de 20 conversations » ; « 1790 dates de versement… tu peux
// l'enlever ». Mesuré : 300 conversations rangées (7 jours), le panneau, la réponse et les moteurs n'en lisaient que 40 (15 pour l'IA), 20 suivies.
// On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) sur 450 conversations inventées. `AUDIT_BG=`, `AUDIT_UI=` : d'autres fichiers ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), UI = process.env.AUDIT_UI || path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const uu = (i) => `0b2c3d4e-5f60-4a1b-9c2d-${String(i).padStart(12, '0')}`, iso = (ms) => new Date(Date.now() + ms).toISOString();
const conv = (i, x = {}) => Object.assign({ id: uu(i), uuid: uu(i), unread: false, updated_at: iso(-i * 6e5 - 6e4), opposite_user: { id: 9000 + i, login: 'membre_' + i } }, x);
const fil = (i) => ({ capturedAt: iso(0), payload: { conversation: { id: uu(i), uuid: uu(i), opposite_user: { id: 9000 + i, login: 'membre_' + i }, messages: [{ entity_type: 'message', created_at_ts: Math.floor(Date.now() / 1000) - i * 600 - 60, entity: { id: i + 1, user_id: 9000 + i, body: 'Texte ' + i } }] } } });
function monter({ n = 300, archive = 150, casse = null, fils = 0 } = {}) {
  const lus = [];
  const lignes = { main: { capturedAt: iso(0) }, [`harvest_${UID}_profile`]: { capturedAt: iso(0), payload: { user: { id: 111, login: 'banc' } } },
    [`harvest_${UID}_inbox`]: { capturedAt: iso(0), payload: { conversations: Array.from({ length: n }, (_, i) => conv(i, i === 60 ? { unread: true } : {})) } },
    [`harvest_${UID}_inbox_archive`]: { capturedAt: iso(0), conversations: Array.from({ length: archive }, (_, i) => conv(300 + i)) } };
  for (let i = 0; i < fils; i++) lignes[`harvest_${UID}_conv_${uu(i)}`] = fil(i);
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
    vinted: (e) => { const m = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})$/.exec(e.chemin); if (!m) return { status: 404, body: {} }; lus.push(m[1]);
      const i = Number(m[1].slice(-12)); return { status: 200, body: { conversation: { id: m[1], core_id_deprecated: null, allow_reply: true, opposite_users: [{ type: 'user', data: { id: String(9000 + i), login_name: 'membre_' + i } }], data: { subject: 'x', items: [] }, messages: [{ id: 'm', data: fil(i).payload.conversation.messages[0] }] } } }; } });
  const c = f.ctx; c.document = { cookie: 'anon_id=banc', querySelector: () => null, scripts: [] };
  c.wait = async () => {}; c.gardeLecture = async () => null; c.setTimeout = (g) => { Promise.resolve().then(() => { try { g(); } catch (_) {} }); return 1; };
  if (casse) { const vrai = c.sbGet; c.sbGet = async (q) => (casse(String(q)) ? null : vrai(q)); }
  return Object.assign(f, { lus });
}
const S = { tab: { id: 7, url: 'https://www.vinted.fr/' } };
(async () => {
  const lire = async (f, p) => { try { const r = await f.ctx.carteListes(p || {}, S); return r && r.messages; } catch (e) { return { err: String(e && e.stack).slice(0, 300), liste: [] }; } };
  { const f = monter({ fils: 90 }); const m = await lire(f);
    dit(m && m.liste.length === 100 && m.suite === true, 'A1 le panneau ouvre sur 100 conversations, et sait qu’il y en a d’autres', m && { n: m.liste.length, suite: m.suite, err: m.err });
    dit(m && m.liste[0].conv === uu(0) && m.liste.every((x, i, l) => !i || l[i - 1].at >= x.at), 'A2 les plus récentes d’abord');
    dit(m && m.liste.slice(0, 90).every((x) => /^Texte \d+$/.test(x.texte)), 'A3 chacune montre son dernier message rangé (au-delà des 40 premières)', m && m.liste.filter((x) => x.texte).length);
    const m3 = await lire(f, { nMsg: 300 }), m5 = await lire(f, { nMsg: 500 });
    dit(m3 && m3.liste.length === 300, 'A4 « Voir plus » ⇒ les 300 rangées', m3 && m3.liste.length);
    dit(m5 && m5.liste.length === 450 && m5.suite === false && new Set(m5.liste.map((x) => x.conv)).size === 450, 'A5 au-delà de 300 : l’archive, sans doublon, puis plus de « Voir plus »', m5 && { n: m5.liste.length, s: m5.suite }); }
  { const f = monter({ casse: (q) => /conversations->150\b/.test(q) }); const m = await lire(f, { nMsg: 300 }); dit(m === null, 'A6 une part qui n’a pas répondu ⇒ « pas su », jamais une liste à trous', m && m.liste && m.liste.length); }
  { const f = monter({ fils: 45 }); const t = await f.ctx.triConversationsCarte({ nMsg: 100 }, S).catch((e) => String(e)); const x = t && t.lignes && t.lignes.find((y) => y.conv === uu(60));
    dit(t && t.ok && t.lignes.length === 100 && x && x.groupe === 'repondre', 'B1 une non lue en 61e position est « à répondre »', { n: t && t.lignes && t.lignes.length, x }); }
  { const f = monter({}); const vus = []; f.ctx.filVintedRange = async (u, c) => { vus.push(c); return null; }; f.ctx.prendreVerrouStock = async () => true; f.ctx.absenceSejourLu = async () => ({ parti: 1 });
    await f.ctx.absenceTick(UID).catch(() => 0); dit(vus.length === 40 && vus[0] === uu(0), 'B2 un moteur regarde les 40 plus récentes (15 avant)', vus.length); }
  { const f = monter({}); await f.ctx.noterFilsBoite(UID, { conversations: Array.from({ length: 300 }, (_, i) => conv(i, i === 200 ? { unread: true } : {})) });
    let n = 0; for (let k = 0; k < 4; k++) n += await f.ctx.lireFilsNonLus(UID); const l = [...new Set(f.lus)];
    dit(l[0] === uu(200), 'C1 la non lue se lit d’abord, même en 201e position', l.slice(0, 2)); dit(n === 80 && l.length === 80 && l.includes(uu(70)), 'C2 visite après visite, la lecture continue au-delà des 20 premières', { n, l: l.length }); }
  const src = fs.readFileSync(SRC, 'utf8'), v = src.slice(src.indexOf('await capterPreuvesVente(uid);')), p = (x) => v.indexOf(x);
  dit(p('await lireFilsNonLus(uid)') > 0 && p('await lireFilsNonLus(uid)') < Math.min(p('await autoAccepterOffres(uid)'), p('await agentTick(uid)'), p('await raTick(uid)')), 'C3 une visite lit les conversations AVANT les offres, l’agent et l’IA');
  const ui = fs.readFileSync(UI, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  dit(!/data-dates-versement|Dates de versement :/.test(ui), 'D1 le panneau ne montre plus « Dates de versement : N restantes · environ X h »');
  dit(/data-msg-plus/.test(ui) && /nMsg: msgN/.test(ui), 'D2 « Voir plus de conversations » est là et demande la suite');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ boîte entière : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    let mal = 0; const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'be-'));
    for (const [n, a, b] of [['limite 40', 'const veut = Math.max(1,', 'const veut = 40 || Math.max(1,'], ['liste à trous', 'if (rs.some((x) => !Array.isArray(x))) return null;', 'for (let i = 0; i < rs.length; i++) if (!Array.isArray(rs[i])) rs[i] = [];'],
      ['20 suivies', '.filter((k) => !f[k].t));   // 5.810', '.sort((a, b) => f[b].a - f[a].a).slice(0, 20).filter((k) => !f[k].t));   // 5.810'], ['textes des 40', 'for (let i = 0; i < tous.length; i += 40) lots', 'for (let i = 0; i < 40; i += 40) lots']]) {
      if (!src.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; }
      const p2 = path.join(d, 'background.js'); fs.writeFileSync(p2, src.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_BG: p2 }, encoding: 'utf8' });
      const rouge = x.status !== 0 && /❌/.test(x.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne voit rien)'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
