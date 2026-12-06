#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UN FAVORI « À VÉRIFIER » SE RÉSOUT SEUL (ext. 5.552.0, `averifierseul`)
//
//  Le 5 déc. : aucune rangée de favori ne doit rester « À vérifier » pour que Julien la vérifie à la main. Après un envoi par
//  les REQUÊTES de la page (5.549, « comme Vintex ») dont l'issue n'est pas sûre (message parti, pas relu), l'extension relit
//  ELLE-MÊME la conversation, la pause de Vinted passée, par la même lecture que la relecture d'après l'envoi (GET de la
//  conversation depuis l'onglet vinted.fr), dans le budget de lecture. On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs)
//  devant un faux Vinted :
//   S1  pendant une pause de Vinted : rien n'est relu, rien n'est tranché ; la pause finie : relu ;
//   S2  SON texte (ou l'id rendu par `replies`) dans la conversation ⇒ « Envoyé » (trancher parti) ;
//   S3  la conversation lue en entier, aucun message de lui ⇒ « Pas parti » (trancher pas parti), registre `m` effacé ;
//   S4  pas sûr (autres pages, un message sans auteur, conversation pas servie) ⇒ RIEN n'est conclu, la relecture comptée ;
//   S5  au plus 5 relectures, puis plus rien n'est lu et la rangée dit POURQUOI (`verifFin.pourquoi`) ;
//   S6  un 403 pendant la relecture ⇒ la pause posée, rien n'est conclu, plus rien n'est lu pendant la pause ;
//   S7  de bout en bout : un envoi « à vérifier » par les requêtes garde sa conversation, puis la relecture seule dit « Envoyé » ;
//   S8  la relecture n'écrit jamais rien chez Vinted (des GET seulement).
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque mutation
//  doit rendre l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'relu-pendant-pause': [["    if (await pauseVinted().catch(() => null)) return null;\n    if ((await toutArreteDepuis(null)) > 0) return null;\n    const actif = await compteConnecte(st.dom", "    if ((await toutArreteDepuis(null)) > 0) return null;\n    const actif = await compteConnecte(st.dom"], ["    if (await gardeLecture(String(st.uid), acc, 'enligne').catch(() => ({ ok: false }))) return null;\n    const avant = memoAVerifier", "    const avant = memoAVerifier"]],
  'trouve-ignore': [["  if (messageFavoriDans(c, uid, texte, idMsg)) return true;\n", ""]],
  'registre-garde': [["      if (/^[1-9]\\d{0,19}$/.test(String(e.item || '')) && /^[1-9]\\d{0,19}$/.test(String(e.qui || ''))) await effacerRegistreFavori(st.uid, e.item, e.qui, 'm');\n    }", "    }"]],
  'conclut-sans-auteur': [["  if (ms.some((m) => !m || typeof m !== 'object' || (estEcritFavori(m) && texteMessageFavori(m).trim() && !auteurMessageFavori(m)))) return { pourquoi: 'auteur' };\n", ""]],
  'conclut-incomplete': [["  if (c.has_more === true || c.has_more_messages === true || Number(c.pagination && c.pagination.total_pages) > 1 || (c.pagination && c.pagination.has_next === true)) return { pourquoi: 'incomplete' };\n", ""]],
  'sans-borne': [["const aVerifierDu = (mv, maintenant) => mv.n < AVERIFIER_MAX && ", "const aVerifierDu = (mv, maintenant) => "]],
  'sans-pourquoi': [["{ verif: { n: essai.n, at: essai.at, pourquoi }, verifFin: { n: essai.n, at: essai.at, pourquoi } }", "{ verif: { n: essai.n, at: essai.at, pourquoi } }"]],
  'sans-envoi-req': [["    await noterFaitFavori(uid,body.notificationId,{envoi:{conv:uuid,req:1,", "    if(0)await noterFaitFavori(uid,body.notificationId,{envoi:{conv:uuid,req:1,"]],
  'pas-su-conclu': [["      if (iss === true || iss === false) parti = iss;\n      else return pasSu(iss.pourquoi);", "      parti = iss === true;"]],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ S\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${rouge ? '' : '  ' + (r.stdout || '').split('\n').filter((l) => /introuvable|❌/.test(l)).slice(0, 2).join(' | ')}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  let s = fs.readFileSync(BG, 'utf8');
  for (const [a, b] of M) { if (!s.includes(a)) { console.log('mutation introuvable : ' + argMut); process.exit(2); } s = s.split(a).join(b); }
  const dest = path.join(os.tmpdir(), `bg-averifier-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };

const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'shop_banc' };
const UUID = '0a1b2c3d-1111-4222-8333-944455556666', NID = 'n-banc', TEXTE = 'Bonjour pseudo_banc, une offre rien que pour toi !';
const JETON = '0a1b2c3d-2222-4333-8444-955566667777';
// `o.messages` : ce que la conversation porte ; `o.conv` : champs de plus ; `o.reponseGet` : une réponse forcée (404, 403).
function monter(o = {}) {
  const etat = { messages: o.messages || [], envoyes: [], montrer: o.montrer !== false, conv: o.conv || {}, reponseGet: o.reponseGet || null };
  const conv = () => Object.assign({ id: UUID, core_id_deprecated: 301, allow_reply: true, opposite_users: [{ id: 201, login: 'pseudo_banc' }], data: { transaction_id: 5001 } }, etat.conv,
    { messages: etat.messages.concat(etat.montrer ? etat.envoyes : []) });
  const store = Object.assign({ __commeBleamDefaut: true, __favorisVintex: true, __favorisRequetes: true }, o.store || {});
  const lignes = { main: { vinted_annonce_numeros: { '101': { numero: '41', min: '40' } } } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store,
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin.split('?')[0] === `/messaging/main/conversations/${UUID}`) { if (etat.reponseGet) return etat.reponseGet; return { status: 200, body: { conversation: conv() } }; }
      if (e.methode === 'POST' && e.chemin === '/messaging/main/inquiries') return { status: 201, body: { conversation_id: UUID, transaction_id: 5001 } };
      if (e.methode === 'GET' && /^\/api\/v2\/transactions\/\d+$/.test(e.chemin)) return { status: 200, body: { transaction: { id: 5001, item_id: 101, buyer_id: 201, item_title: 'Baskets banc', item: { id: 101, price: { amount: '50.0', currency_code: 'EUR' } } } } };
      if (e.methode === 'POST' && /\/offers$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'GET' && e.chemin === '/api/v2/authorization/check/phone_verification') return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && e.chemin === `/messaging/main/conversations/${UUID}/replies`) { let c = ''; try { c = JSON.parse(e.corps || '{}').content || ''; } catch (_) {} etat.envoyes.push({ id: 'm-rendu-1', entity_type: 'message', user_id: Number(UID), content: c }); return { status: 201, body: { conversation_id: UUID } }; }
      return { status: 404, body: {} };
    } });
  f.vrm = [];
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = op.body ? JSON.parse(op.body) : { action: null };
      f.vrm.push(c);
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: { notificationId: NID, itemId: '101', recipientId: '201', initiator: 'native-fixture', aimes: 1, message: 'Bonjour {pseudo}, une offre rien que pour toi !' } } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  f.etat = etat;
  return f;
}
const carte = () => ({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: false, jobs: [[NID, 'incertain', 'reponse_inconnue', 0]], sel: [NID] });
const envoi = (x = {}) => ({ [UID]: { [NID]: { envoi: Object.assign({ conv: UUID, req: 1, t: TEXTE, at: Date.now() - 10 * 60000, item: '101', qui: '201' }, x) } } });
const base = (x = {}) => Object.assign({ vrmFavorisCarte: carte(), vrmFavorisFaitsN: envoi(), vrmFavorisFaits: { [UID]: { '101:201': { m: Date.now() - 600000 } } } }, x);
const lectures = (f) => f.j.vinted.filter((v) => v.methode === 'GET' && v.chemin.split('?')[0] === `/messaging/main/conversations/${UUID}`).length;
const ecritures = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const tranches = (f) => f.vrm.filter((c) => c.action === 'trancher');
const faitsDe = (f) => ((f.store.vrmFavorisFaitsN || {})[UID] || {})[NID] || {};
const registre = (f) => ((f.store.vrmFavorisFaits || {})[UID] || {})['101:201'] || {};
const memo = (f) => (f.store.vrmFavorisAVerifierVus || {})[NID];
// Le temps passe : les lectures comptées dans l'heure (budget `vrmLectures`) vieillissent de 3 h.
const vieillirBudget = (f) => { const b = f.store.vrmLectures || {}; for (const k of Object.keys(b)) if (Array.isArray(b[k])) b[k] = b[k].map((t) => (typeof t === 'number' ? t - 3 * 3600000 : t)); };
const verifier = (f) => f.ctx.verifierFavorisAVerifier().catch((e) => ({ erreur: String(e && e.stack || e) }));
const lui = (t = TEXTE) => ({ id: 'm1', entity_type: 'message', user_id: Number(UID), content: t });
const acheteur = { id: 'm0', entity_type: 'message', user_id: 201, content: 'Elle est toujours dispo ?' };
const PAUSE = (dans) => ({ vrmPauseVinted: { jusqua: Date.now() + dans, niveau: 1, statut: 429, depuis: Date.now() - 60000, quoi: 'api' } });

(async () => {
  console.log('S1. Pendant une pause de Vinted : rien ; la pause finie : relu');
  { const f = monter({ messages: [lui()], store: base(PAUSE(10 * 60000)) }); const v = await verifier(f);
    dit(v === null && lectures(f) === 0 && !tranches(f).length && !memo(f), 'S1 pendant la pause : aucune relecture, rien de tranché, aucune relecture comptée', JSON.stringify({ v, n: lectures(f), memo: memo(f) })); }
  { const f = monter({ messages: [lui()], store: base(PAUSE(-60000)) }); const v = await verifier(f);
    dit(v && v.verdict === 'parti' && lectures(f) === 1, 'S1 la pause finie : la conversation est relue (une lecture) et tranchée', JSON.stringify({ v, n: lectures(f) })); }

  console.log('\nS2. SON message retrouvé ⇒ « Envoyé »');
  { const f = monter({ messages: [acheteur, lui()], store: base() }); const v = await verifier(f); const t = tranches(f)[0];
    dit(v && v.verdict === 'parti' && t && t.parti === true && t.notificationId === NID && Number(faitsDe(f).m) > 0, 'S2 le texte envoyé dans la conversation ⇒ trancher « parti », la rangée « Envoyé »', JSON.stringify({ v, t, f: faitsDe(f) })); }
  { const f = monter({ messages: [{ id: 'm-rendu-9', entity_type: 'message', content: 'x' }], store: base({ vrmFavorisFaitsN: envoi({ idm: 'm-rendu-9', t: 'un texte que Vinted a réécrit' }) }) }); const v = await verifier(f); const t = tranches(f)[0];
    dit(v && v.verdict === 'parti' && t && t.parti === true, 'S2 l’id rendu par `replies` retrouvé ⇒ « Envoyé »', JSON.stringify({ v, t })); }

  console.log('\nS3. Lue en entier, aucun message de lui ⇒ « Pas parti », le registre effacé');
  { const f = monter({ messages: [acheteur], store: base() }); const v = await verifier(f); const t = tranches(f)[0];
    dit(v && v.verdict === 'pas_parti' && t && t.parti === false && !registre(f).m && Number(faitsDe(f).pasParti) > 0, 'S3 aucun message de lui ⇒ trancher « pas parti », registre « jamais deux fois » effacé (il redevient envoyable)', JSON.stringify({ v, t, reg: registre(f) })); }
  { const f = monter({ messages: [], store: base() }); const v = await verifier(f);
    dit(v && v.verdict === 'pas_parti' && !registre(f).m, 'S3 conversation vide ⇒ « Pas parti », registre effacé', JSON.stringify({ v, reg: registre(f) })); }

  console.log('\nS4. Pas sûr ⇒ rien n’est conclu');
  const pasConclu = (f, v, pq) => v && v.verdict === null && v.pourquoi === pq && !tranches(f).length && !!registre(f).m && memo(f) && memo(f).n === 1 && faitsDe(f).verif && Number(faitsDe(f).verif.prochain) > Date.now() && !faitsDe(f).verifFin;
  { const f = monter({ messages: [acheteur], conv: { has_more: true }, store: base() }); const v = await verifier(f);
    dit(pasConclu(f, v, 'incomplete'), 'S4 la conversation a d’autres pages ⇒ rien de conclu (« incomplete »), relecture 1 comptée, la prochaine dite', JSON.stringify({ v, memo: memo(f), f: faitsDe(f) })); }
  { const f = monter({ messages: [{ id: 'mx', entity_type: 'message', content: 'Bonjour, voici un texte' }], store: base() }); const v = await verifier(f);
    dit(pasConclu(f, v, 'auteur'), 'S4 un message écrit sans auteur lisible ⇒ rien de conclu (« auteur »), jamais « pas parti »', JSON.stringify({ v, f: faitsDe(f) })); }
  { const f = monter({ reponseGet: { status: 404, body: { code: 404 } }, store: base() }); const v = await verifier(f);
    dit(pasConclu(f, v, 'illisible'), 'S4 conversation pas servie (404) ⇒ rien de conclu (« illisible »)', JSON.stringify({ v, f: faitsDe(f) })); }
  { const f = monter({ messages: [lui('Un autre message écrit à la main')], store: base() }); const v = await verifier(f);
    dit(pasConclu(f, v, 'autre_texte'), 'S4 un AUTRE message de lui (pas ce texte) ⇒ rien de conclu (« autre_texte »)', JSON.stringify({ v, f: faitsDe(f) })); }

  console.log('\nS5. Au plus 5 relectures, puis la raison en clair');
  { const f = monter({ messages: [acheteur], conv: { has_more: true }, store: base() }); const vs = [];
    for (let k = 0; k < 8; k++) { vs.push(await verifier(f)); const m = f.store.vrmFavorisAVerifierVus || {}; if (m[NID] && typeof m[NID] === 'object') m[NID].at = Date.now() - 3 * 3600000; else if (m[NID]) m[NID] = Date.now() - 3 * 3600000; vieillirBudget(f); }
    const fin = faitsDe(f).verifFin;
    dit(lectures(f) === 5 && !tranches(f).length && vs.slice(5).every((v) => v === null), `S5 5 relectures, pas une de plus (${lectures(f)} lues sur 8 passages), rien de tranché`, JSON.stringify({ n: lectures(f), vs: vs.map((v) => v && (v.essai || v.verdict)) }));
    dit(fin && fin.n === 5 && fin.pourquoi === 'incomplete' && vs[4] && vs[4].fin === true, 'S5 après la 5ᵉ : la rangée garde POURQUOI ce n’est pas confirmé (`verifFin.pourquoi`)', JSON.stringify({ fin, v4: vs[4] })); }
  { const f = monter({ messages: [acheteur], conv: { has_more: true }, store: base() }); await verifier(f); const v2 = await verifier(f);
    dit(lectures(f) === 1 && v2 === null, 'S5 deux passages de suite : la 2ᵉ relecture attend son délai (une seule lecture)', JSON.stringify({ n: lectures(f), v2 })); }

  { const f = monter({ messages: [lui()], store: base({ vrmLectures: { [UID]: Array.from({ length: 40 }, () => Date.now() - 60000) } }) }); const v = await verifier(f);
    dit(v === null && lectures(f) === 0 && !memo(f), 'S5 le budget de lecture de l’heure épuisé ⇒ rien n’est relu, rien n’est compté', JSON.stringify({ v, n: lectures(f) })); }

  console.log('\nS6. Un 403 pendant la relecture ⇒ la pause, rien de conclu');
  { const f = monter({ reponseGet: { status: 403, body: { code: 403 } }, store: base() }); const v = await verifier(f);
    const p = f.store.vrmPauseVinted; const n1 = lectures(f);
    const m = f.store.vrmFavorisAVerifierVus || {}; if (m[NID]) m[NID].at = Date.now() - 3 * 3600000;
    f.etat.reponseGet = null; f.etat.messages = [lui()]; const v2 = await verifier(f);
    dit(v && v.verdict === null && p && Number(p.jusqua) > Date.now() && !tranches(f).length && n1 === 1 && v2 === null && lectures(f) === 1, 'S6 403 ⇒ pause posée, rien de tranché ; pendant la pause, plus aucune relecture', JSON.stringify({ v, p, v2, n: lectures(f) })); }

  console.log('\nS7. De bout en bout : envoi « à vérifier » par les requêtes, puis relu seul ⇒ « Envoyé »');
  { const f = monter({ montrer: false });
    const r = await f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON }).catch((e) => ({ erreur: String(e && e.stack || e) }));
    const res = (r && r.json) || {}; const e = faitsDe(f).envoi;
    dit(res.resultat === 'incertain' && e && e.req === 1 && e.conv === UUID && String(e.t || '').length > 10 && e.item === '101' && e.qui === '201', 'S7 le message parti mais pas relu ⇒ « à vérifier », la conversation de CE favori gardée (uuid, texte, article, acheteur)', JSON.stringify({ r: res, e, err: r && r.erreur }));
    f.store.vrmFavorisCarte = carte(); f.store.vrmFavorisFaitsN[UID][NID].envoi.at = Date.now() - 10 * 60000;
    f.etat.montrer = true; const w0 = ecritures(f).length; const n0 = lectures(f);
    const v = await verifier(f); const t = tranches(f)[0];
    dit(v && v.verdict === 'parti' && t && t.parti === true && lectures(f) === n0 + 1, 'S7 relu seul plus tard : le message est là ⇒ « Envoyé »', JSON.stringify({ v, t }));
    console.log('\nS8. La relecture n’écrit rien chez Vinted');
    dit(ecritures(f).length === w0, 'S8 la relecture seule : des GET seulement, aucune écriture chez Vinted', JSON.stringify(ecritures(f).slice(w0))); }

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
