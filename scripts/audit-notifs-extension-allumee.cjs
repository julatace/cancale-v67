#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES NOTIFICATIONS QUAND L'EXTENSION EST (OU N'EST PAS) ALLUMÉE (19 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je ne fais que recevoir des notifications comme quoi mon extension n'est pas allumée […] pas forcément
// exceptionnel » ; « mettre le temps » ; « si l'extension est allumée, ça sert à rien d'envoyer le mail en double ».
// EXÉCUTE (§4.10) la vraie route des e-mails (api/email-inbound.js) et le vrai émetteur « Compte Vinted déconnecté »
// (api/_lib/verification-vinted.js → api/_lib/deco-notif.js → la vraie porte `sendPushToAll`), sur la fausse base de
// `_faux-inbound.cjs` (forme app_data, projections, `meta->>`, comparer-et-échanger) et un faux Web Push. Rien de réel.
//   E1–E9  l'e-mail d'une offre / d'un message : se tait quand l'extension allumée sur CE compte le sonne (présence < 4 min
//          portant SON uid + SON réglage « Sur mon téléphone »), ou l'a déjà sonné (même conversation) ; sonne sinon,
//          et toujours quand la présence est « pas sue » ; l'e-mail est TOUJOURS rangé.
//   D1–D7  « déconnecté » : une fois par panne, sonne seulement si quelque chose attend, jamais la nuit, SON interrupteur
//          par compte, mémo illisible ⇒ rien ; le texte dit depuis quand et ce qui attend ; le captcha inchangé.
//   --sur <dossier> : juge un autre arbre (origin/main ⇒ rouge) · --mutations : chaque règle réaffaiblie ⇒ rouge.
'use strict';
require('./bancs/_garde-reseau.cjs');
require('./_horloge-notif.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const iSur = process.argv.indexOf('--sur');
const R = process.env.AUDIT_RACINE || (iSur > 0 ? path.resolve(process.argv[iSur + 1]) : path.join(__dirname, '..'));
const NM = path.join(__dirname, '..', 'node_modules');

const MUTATIONS = {
  'presence-ignoree': ['api/_lib/extension-allumee.js', "  if (porte !== true) return { sonner: true,", "  if (true) return { sonner: true,"],
  'identite-ignoree': ['api/_lib/extension-allumee.js', "  if (at > 0 && maintenant - at < IDENTITE_FENETRE_MS && at <= maintenant + 60000) return { sonner: false,", "  if (false) return { sonner: false,"],
  'passu-avale': ['api/_lib/extension-allumee.js', "  if (!Array.isArray(presences)) return null;", "  if (!Array.isArray(presences)) return true;"],
  'tout-compte': ['api/_lib/extension-allumee.js', "&& String(c.id) === u);", ");"],
  'reglage-ignore': ['api/_lib/extension-allumee.js', "  if (!capteActif(prefs, SORTE_CAPTE[sorte])) return { sonner: true,", "  if (false) return { sonner: true,"],
  'route-offre': ['api/email-inbound.js', "if (!dejaServeurOffre && (!decisionOffre || decisionOffre.sonner)) try {", "if (!dejaServeurOffre) try {"],
  'meme-panne': ['api/_lib/deco-notif.js', "  if (diteAt > 0 && !(Number(lu) > diteAt)) return { dire: false,", "  if (false) return { dire: false,"],
  'sonne-sans-attente': ['api/_lib/deco-notif.js', "const sonner = Number.isInteger(attente) && attente > 0 && !estNuitParis(maintenant);", "const sonner = !estNuitParis(maintenant);"],
  'sonne-la-nuit': ['api/_lib/deco-notif.js', "const sonner = Number.isInteger(attente) && attente > 0 && !estNuitParis(maintenant);", "const sonner = Number.isInteger(attente) && attente > 0;"],
  'interrupteur': ['api/_lib/deco-notif.js', "  if (!decoCompteAllume(prefs, uid)) return { dire: false,", "  if (false) return { dire: false,"],
  'sans-duree': ['api/_lib/notif-redaction.js', "    const duree = dureeLangue(d.depuisMs, ctx.langue) || str(d.depuis).slice(0, 12);", "    const duree = '';"],
  'jour-francais': ['api/_lib/notif-redaction.js', "  return `${Math.round(x / 86400000)} ${JOUR_COURT[langue] || 'j'}`;", "  return `${Math.round(x / 86400000)} j`;"],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0;
  for (const [nom, [fic, avant, apres]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ext-allumee-'));
    try {
      for (const x of ['api', 'src', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
      fs.symlinkSync(NM, path.join(t, 'node_modules'), 'dir');
      const p = path.join(t, fic); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${fic}`); continue; }
      fs.writeFileSync(p, s.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
      const sortie = r.stdout || '';
      const fini = /\d+ vert\(s\), \d+ rouge\(s\)/.test(sortie) && !/a levé/.test(sortie);
      const rouge = r.status !== 0 && fini;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}${rouge ? '  · ' + (sortie.split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 140) : ''}`);
      if (rouge) rouges++;
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rendent le banc rouge`);
  process.exit(rouges === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const { fauxInbound, A } = require(path.join(__dirname, '_faux-inbound.cjs'));

(async () => {
  const F = fauxInbound(R);
  F.filtresMeta(true);
  process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
  process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BNbanc';
  const webpush = require(path.join(NM, 'web-push'));
  const pushes = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };
  let panne = new Set();
  const notreFetch = async (url, o = {}) => {
    const u = new URL(String(url));
    if (u.pathname.startsWith('/auth/v1/admin/users/')) return new Response(JSON.stringify({ id: A, user_metadata: { langue: 'fr' } }), { status: 200 });
    if (u.pathname === '/rest/v1/app_data' && (o.method || 'GET') === 'GET' && [...panne].some((p) => (u.searchParams.get('id') || '').includes(p))) return new Response('<html>522</html>', { status: 522 });
    return F.fauxFetch(url, o);
  };
  global.fetch = notreFetch;
  await F.charger(); global.fetch = notreFetch;
  // La vraie route, appelée avec NOTRE fetch (les pannes de lecture) : `F.recoit` remet la fausse base nue.
  const route = await F.charger(); global.fetch = notreFetch;
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.send = () => r; r.end = () => r; return r; };
  const recoit = async (m) => {
    pushes.length = 0; try { P && P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} global.fetch = notreFetch;
    const res = faireRes();
    await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-inbound' }, body: { to: 'boite@banc.test', html: '', attachments: [], ...m } }, res);
    return res;
  };
  let P = null; try { P = await import('file://' + path.join(R, 'api', '_lib', 'push.js')); } catch (_) {}
  const set = (id, d) => F.base.set(`${A}|${id}`, JSON.parse(JSON.stringify(d)));
  const get = (id) => F.base.get(`${A}|${id}`);
  const NOW = Date.now();
  const prepare = () => {
    F.vider(); panne = new Set(); pushes.length = 0;
    F.comptes.length = 0; F.comptes.push({ vinted_user_id: '111', login: 'shop_a' }, { vinted_user_id: '112', login: 'shop_b' });
    set('main', { vinted_account_emails: { 111: 'boite@banc.test' } });
    set('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc', keys: { p256dh: 'x', auth: 'y' } }] });
  };
  const presence = (uid, age = 30000) => set('presence_aaaaaaaaaaaaaaaa', { atMs: NOW - age, ver: '5.706.0', comptes: [{ site: 'vinted', id: uid, nom: 'shop' }] });
  let n = 0;
  const offre = (conv = '7002') => ({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Nouvelle offre sur Adidas Samba', text: `Bonjour shop_a,\n\njulie_92 t'a fait une offre de 45,00 € pour Adidas Samba.\n\nRéponds ici : https://www.vinted.fr/inbox/${conv}`, messageId: `<offre-${++n}@vinted.banc>` });
  const message = (conv = '7001') => ({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Nouveau message à propos de Adidas Samba', text: `Bonjour shop_a,\n\nleo_x t'a envoyé un message\n\n« La paire est toujours là ? »\n\nRéponds ici : https://www.vinted.fr/inbox/${conv}`, messageId: `<msg-${++n}@vinted.banc>` });
  const offresRangees = () => F.ids(/^email_offer_/).length;
  const sonneOffre = () => pushes.filter((p) => /^offer-/.test(p.tag || '')).length;
  const sonneMsg = () => pushes.filter((p) => /^msg-/.test(p.tag || '')).length;

  // ── E · l'e-mail qui suit l'extension ───────────────────────────────────────────────────────────────────────────
  await essaie('E1', async () => {
    prepare();
    const r = await recoit(offre());
    dit(r.code === 200 && sonneOffre() === 1 && offresRangees() === 1, 'E1 extension éteinte (aucune présence) : l’e-mail d’offre SONNE (le repli), rangé', JSON.stringify([r.code, pushes.map((p) => p.tag)]));
  });
  await essaie('E2', async () => {
    prepare(); presence('111');
    const r = await recoit(offre());
    dit(r.code === 200 && sonneOffre() === 0, 'E2 extension allumée sur CE compte (présence de 30 s) : l’e-mail ne sonne pas en double', JSON.stringify([r.code, pushes.map((p) => p.tag)]));
    dit(offresRangees() === 1, 'E2 … et l’e-mail est quand même RANGÉ (on ne jette aucun e-mail, §5)', String(offresRangees()));
  });
  await essaie('E3', async () => {
    prepare(); presence('111', 10 * 60000);
    await recoit(offre());
    dit(sonneOffre() === 1, 'E3 présence vieille de 10 min (ordinateur éteint) : l’e-mail sonne', pushes.map((p) => p.tag).join(' '));
  });
  await essaie('E4', async () => {
    prepare(); presence('111'); panne.add('presence_');
    const r = await recoit(offre());
    dit(r.code === 200 && sonneOffre() === 1, 'E4 présences illisibles (pas su) : l’e-mail SONNE, jamais avalé', JSON.stringify([r.code, pushes.map((p) => p.tag)]));
  });
  await essaie('E5', async () => {
    prepare(); presence('112');
    await recoit(offre());
    dit(sonneOffre() === 1, 'E5 l’extension allumée sur un AUTRE compte (shop_b) : l’e-mail de shop_a sonne (par identité, jamais par ressemblance)', pushes.map((p) => p.tag).join(' '));
  });
  await essaie('E6', async () => {
    prepare(); presence('111'); set('push_prefs', { capte: { offres: false } });
    await recoit(offre());
    dit(sonneOffre() === 1, 'E6 il a coupé « offres » côté extension : l’e-mail reste SA notification', pushes.map((p) => p.tag).join(' '));
  });
  await essaie('E7', async () => {
    prepare(); set('push_serveur_vu', { c: { k7002: { capteOffreAt: NOW - 5 * 60000 } } });
    await recoit(offre('7002'));
    dit(sonneOffre() === 0, 'E7 l’extension a DÉJÀ sonné cette offre (même conversation, il y a 5 min) : l’e-mail se tait', pushes.map((p) => p.tag).join(' '));
    await recoit(offre('7999'));
    dit(sonneOffre() === 1, 'E7 … l’offre d’une AUTRE conversation sonne toujours', pushes.map((p) => p.tag).join(' '));
  });
  await essaie('E8', async () => {
    prepare(); presence('111');
    await recoit(message());
    dit(sonneMsg() === 1, 'E8 message, extension allumée mais « messages » éteint côté extension (défaut) : l’e-mail sonne', pushes.map((p) => p.tag).join(' '));
  });
  await essaie('E9', async () => {
    prepare(); presence('111'); set('push_prefs', { capte: { messages: true } });
    const r = await recoit(message());
    dit(r.code === 200 && sonneMsg() === 0, 'E9 message, extension allumée ET « messages » allumé : l’extension le dit, l’e-mail se tait', JSON.stringify([r.code, pushes.map((p) => p.tag)]));
  });

  // ── D · « Compte Vinted déconnecté » ───────────────────────────────────────────────────────────────────────────
  const { contexteVendeur } = await import('file://' + path.join(R, 'api', '_lib', 'owner.js'));
  const V = await import('file://' + path.join(R, 'api', '_lib', 'verification-vinted.js'));
  const MIDI = Date.parse(process.env.VRM_NOTIF_HORLOGE);
  const journal = () => { const j = get('push_journal'); return j && Array.isArray(j.entrees) ? j.entrees : j && Array.isArray(j.liste) ? j.liste : j && Array.isArray(j.items) ? j.items : []; };
  const nJournal = () => { const j = get('push_journal'); if (!j) return 0; for (const v of Object.values(j)) if (Array.isArray(v)) return v.length; return 0; };
  const coupure = (t) => set('actions_compte_111_0123456789abcdef', { captcha: t, arret: 'deconnecte' });
  const deco = async (t) => { pushes.length = 0; try { P && P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} global.fetch = notreFetch; return contexteVendeur.run({ owner: A }, () => V.notifierVerificationVinted('111', { maintenant: t })); };
  const prepareDeco = () => { prepare(); set('harvest_111_listings', { capturedAt: new Date(MIDI - 3 * 3600000).toISOString(), nItems: 4 }); };
  await essaie('D1', async () => {
    prepareDeco(); set('cmd_dist_aaa', { compte: '111', etat: 'attente' }); set('cmd_dist_bbb', { compte: '111', etat: 'pris' }); set('cmd_dist_ccc', { compte: '112', etat: 'attente' });
    coupure(MIDI - 60000);
    const r = await deco(MIDI);
    const p = pushes[0] || {};
    dit(r.envoye === true && pushes.length === 1, 'D1 midi, 2 actions attendent sur ce compte : « déconnecté » SONNE une fois', JSON.stringify(r));
    dit(/pas relu depuis 3 h/i.test(p.body || '') && /2 actions en attente/.test(p.body || '') && /shop_a/.test(`${p.title} ${p.body}`) && /déconnecté/.test(p.title || ''), 'D1 le texte dit le CONCRET : le compte, « pas relu depuis 3 h · 2 actions en attente », le geste', `${p.title} / ${p.body}`);
    dit(/tab=/.test(p.url || ''), 'D1 le toucher ouvre ses comptes', p.url);
    coupure(MIDI + 25 * 3600000 - 60000);
    const r2 = await deco(MIDI + 25 * 3600000);
    const memoD2 = get('vrm_deco_dit');
    dit(pushes.length === 0 && r2.envoye === false && memoD2 && memoD2.comptes && Number(memoD2.comptes['111'].at) === MIDI, 'D2 le lendemain, une NOUVELLE coupure sans aucune lecture du compte depuis : la même panne ⇒ rien, ni sonnerie, ni nouvelle panne notée', JSON.stringify([r2, memoD2]));
  });
  await essaie('D3', async () => {
    prepareDeco();
    set('vrm_deco_dit', { comptes: { 111: { at: MIDI - 5 * 3600000 } } });   // une panne dite il y a 5 h, relu depuis (il y a 3 h)
    coupure(MIDI - 60000);
    const avant = nJournal();
    const r = await deco(MIDI);
    dit(pushes.length === 0 && r.sonne === false && nJournal() === avant + 1, 'D3 relu depuis la dernière panne, RIEN n’attend : rangée dans la cloche, le téléphone ne sonne pas', JSON.stringify([r, pushes.length, avant, nJournal()]));
  });
  await essaie('D4', async () => {
    prepareDeco(); set('cmd_dist_aaa', { compte: '111', etat: 'attente' });
    const nuit = Date.parse(new Date(MIDI).toISOString().slice(0, 10) + 'T22:30:00Z');   // 23 h 30 l'hiver à Paris
    coupure(nuit - 60000);
    const r = await deco(nuit);
    dit(pushes.length === 0 && r.sonne === false, 'D4 23 h 30 à Paris, même avec une action en attente : jamais la nuit (rangée sans sonner)', JSON.stringify(r));
  });
  await essaie('D5', async () => {
    prepareDeco(); set('cmd_dist_aaa', { compte: '111', etat: 'attente' }); set('push_prefs', { decoComptes: { 111: false } });
    coupure(MIDI - 60000);
    const avant = nJournal();
    const r = await deco(MIDI);
    dit(pushes.length === 0 && nJournal() === avant && r.envoye === false, 'D5 SON interrupteur pour ce compte coupé : rien, ni sonnerie ni cloche', JSON.stringify(r));
  });
  await essaie('D6', async () => {
    prepareDeco(); set('cmd_dist_aaa', { compte: '111', etat: 'attente' }); panne.add('vrm_deco_dit');
    coupure(MIDI - 60000);
    const r = await deco(MIDI);
    dit(pushes.length === 0 && r.envoye === false, 'D6 mémo des pannes illisible (pas su) : rien n’est envoyé (une panne d’extension n’est pas une urgence)', JSON.stringify(r));
  });
  await essaie('D7', async () => {
    prepareDeco();
    set('actions_compte_111_0123456789abcdef', { captcha: MIDI - 60000, arret: 'captcha' });
    const r = await deco(MIDI);
    dit(r.envoye === true && pushes.length === 1, 'D7 un CAPTCHA (Vinted demande une vérification) sonne toujours, tel quel', JSON.stringify(r));
  });
  await essaie('D8', async () => {
    const NR = await import('file://' + path.join(R, 'api', '_lib', 'notif-redaction.js'));
    const x = NR.rediger({ sorte: 'verification', compte: 'shop_a', quoi: 'deconnecte', depuis: '2 j', depuisMs: 2 * 86400000, attente: 1 }, { langue: 'en' });
    dit(!!x && /2 d\b/.test(x.body) && !/ j\b/.test(x.body) && /1 action waiting/.test(x.body), 'D8 en anglais : « not read for 2 d · 1 action waiting » (jamais l’unité française)', x && x.body);
  });
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  console.log(ko ? '❌ audit-notifs-extension-allumee : rouge' : '✅ audit-notifs-extension-allumee : tout est vert');
  process.exit(ko ? 1 : 0);
})();
