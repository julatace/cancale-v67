#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : LA SESSION VINTED QUI EXPIRE ENTRE LA SUPPRESSION ET LA MISE EN LIGNE (30 déc., <session-attente-regle>)
//
//  Photo de Julien (série, 8/10, onglet vinted.com, compte shop_…) : la carte du N°400 disait « Arrêtée après : suppression ·
//  Session Vinted expirée : le brouillon est rangé mais pas encore en ligne. Recharge l'onglet … puis « Reprendre » » et, EN MÊME
//  TEMPS, un pop-up disait « … n'a pas abouti. Le site n'a pas répondu. Ton annonce est toujours en ligne. Rien n'a changé. »
//  Ses décisions : l'article ne reste JAMAIS hors ligne à attendre un humain — la série reprend SEULE dès que la session de
//  l'onglet est neuve (VRM n'ouvre ni ne recharge jamais un onglet Vinted) ; UNE phrase pour le seul geste (« Recharge l'onglet
//  Vinted ») ; « Reprendre » répond tout de suite ; le brouillon gardé n'est mis en ligne qu'UNE fois ; un seul message, jamais
//  « toujours en ligne » quand l'ancienne est supprimée ; le pays de SON onglet (vinted.com) compte.
//
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) face à un faux Vinted à état. Données inventées (dépôt public).
//  La réponse de Vinted servie au 401 est sa vraie forme (`{ code: 100, message: …, message_code: 'invalid_authentication_token' }`).
//   A1  suppression acceptée, mise en ligne 401 : la série n'est PAS arrêtée, l'article attend la session avec CE brouillon (rangé)
//   A2  UN message pour l'événement : « Recharge l'onglet Vinted : VRM reprend seul » + « l'ancienne est supprimée » ; aucun bouton ;
//       le pop-up d'avant (« toujours en ligne », pas encore supprimée) est retiré ; aucun message ne dit « toujours en ligne »
//   A3  la carte (panneau) : la même phrase, l'article nommé, « Reprendre » — jamais « Arrêtée », jamais « ne touche à rien »
//   A4  la session pas neuve (le même jeton, ou aucun) : AUCUNE requête chez Vinted, ni de la mise en ligne ni de la série
//   A5  « Reprendre » pendant ce temps : la réponse en moins de 100 ms, rien n'est envoyé, la même phrase revient
//   A6  l'onglet vinted.com rechargé (jeton neuf DU MÊME compte sur vinted.com, arrêt levé) : repris SEUL (signe de l'onglet, délai tiré
//       au hasard), CE brouillon mis en ligne UNE fois (un seul POST /drafts, deux completions au total : le 401 et la bonne)
//   A7  après : l'article est fait, plus aucun message d'échec à l'écran
//   B1  la série elle-même (401 dès la relecture des attributs, rien de créé) : elle ATTEND, ne relance rien tant que la session n'est
//       pas neuve, puis repart seule et publie
//   B2  « Reprendre » sur une carte arrêtée (avant ce correctif) qui bute sur le 401 : « session », jamais « le site a refusé » ; l'article
//       rejoint la série qui attend la session
//   G1  la règle des messages : « toujours en ligne » seulement si l'ancienne est PROUVÉE en ligne ; supprimée ⇒ jamais
//  `--src <background.js>` : juge une autre copie (le code d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { faireFond } = require('./_fond-vm.cjs');
const BG = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'); })();
const DIR = path.dirname(BG);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const attendre = (ms) => new Promise((o) => setTimeout(o, ms));
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (acc, expMs, n) => `${b64({ alg: 'HS256' })}.${b64({ account_id: Number(acc), exp: Math.floor(expMs / 1000), n })}.sig${n}`;
const MODELE = { item: { id: 9101, title: 'Pantalon test 400', description: 'Très bon état, peu porté', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_testBBBB0002/f800/2.jpeg'];
const REP_401 = { status: 401, body: { code: 100, message: 'Token expired', message_code: 'invalid_authentication_token' } };
const ATL = () => ({ v: 1, uid: '111', ids: ['9101'], i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: {}, noms: { '9101': { titre: 'Pantalon test 400', numero: '400' } } });

// Un faux Vinted À ÉTAT ; `o.session` : 'ok' | '401' décide de chaque requête ; le jeton de la page (cookie) est `f.jeton[hote]`.
function monter(o = {}) {
  const v = { ancienne: 'en-ligne', brouillon: 'absent', nDrafts: 0, nPhotos: 500, session: o.session || 'ok', attr401: !!o.attr401 };
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '400' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', uid: '111', title: 'Pantalon test 400', price: 60, desc: 'Très bon état, peu porté', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } };
  const store = Object.assign({ __repubRequetes: true, vrmAtelierRepub: ATL() }, o.store || {});
  const onglet = { id: 7, url: 'https://www.vinted.com/member/111-shop', status: 'complete', active: true, windowId: 1 };
  const f = faireFond({ src: BG, lignes, store, cdn: () => ({ status: 200 }), onglets: [onglet],
    comptes: [{ vinted_user_id: '111', login: 'shop_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    vinted: (e) => {
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) { if (v.attr401) return REP_401; return { status: 200, body: { attributes: [] } }; }
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return v.ancienne === 'en-ligne' ? { status: 200, body: MODELE } : { status: 404, body: {} };
      if (e.methode === 'GET' && /\/item_upload\/items\/88001$/.test(e.chemin)) return v.brouillon === 'absent' ? { status: 404, body: {} } : { status: 200, body: { item: { id: 88001, is_draft: v.brouillon !== 'en-ligne', photos: [{ id: 701, orientation: 0 }, { id: 702, orientation: 0 }] } } };
      if (e.methode === 'GET' && /\/item_upload\/(colors)$/.test(e.chemin)) return { status: 404, body: {} };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: ++v.nPhotos, orientation: 0, ai_detected: false, c2pa_read_error: false, digital_source_type: null } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(e.chemin)) { v.nDrafts++; v.brouillon = 'brouillon'; return { status: 200, body: { draft: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { if (v.session === '401') return REP_401; v.brouillon = 'en-ligne'; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) { v.ancienne = 'partie'; return { status: 200, body: {} }; }
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: v.brouillon === 'en-ligne' ? [{ id: 88001, is_draft: false }] : [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.ctx.atelierVerifAvantSuite = async () => null;
  // Le cookie de la page : SEULEMENT sur vinted.com (son onglet) — jamais sur vinted.fr, le pays rangé du compte.
  f.jeton = { 'www.vinted.com': jwt('111', Date.now() + 2 * 3600000, 1) };
  f.ctx.getCookie = async (dom, nom) => (nom === 'access_token_web' ? f.jeton[dom] || null : null);
  f.v = v; f.onglet = onglet;
  return f;
}
const n = (f, re, m = 'POST') => f.j.vinted.filter((x) => x.methode === m && re.test(x.chemin)).length;
const DRAFTS = /\/item_upload\/drafts\/?$/, MEL = /\/completion$/;
const ecrits = (f) => f.j.vinted.filter((x) => x.methode !== 'GET').length;
const tous = (f) => f.j.vinted.length;
const echecs = (f, id = '9101') => (f.store.vrmRetours || []).filter((x) => x.cible === id && x.issue === 'echec');
const visibles = (f) => echecs(f).filter((x) => !x.resolu);
const forcerDus = (f) => { const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1; };
const ATT = (f) => (f.store.vrmRepubAttente || {})['9101'] || null;
const P = (f) => ((f.store.vrmAtelierRepub || {}).paires || {})['9101'] || {};
const ui = fs.readFileSync(path.join(DIR, 'vrm-ui.js'), 'utf8');
const texteFr = (cle) => { const m = new RegExp(`\\b${cle}: \\{ fr: "([^"]+)"`).exec(ui); return m ? m[1] : ''; };

(async () => {
  console.log('A — suppression acceptée, puis la mise en ligne répond 401 (session de la page expirée)');
  const f = monter();
  // le pop-up d'AVANT (vrai à son heure : rien n'était parti) — c'est lui qui contredisait la carte sur la photo
  await f.ctx.publierRetour(f.ctx.echecRassurant('republier', { code: 'sans-reponse', etape: 'coffre', lu: { enLigne: true } }), { origine: 'clic', uid: '111', cible: '9101', titre: 'N°400' });
  await f.ctx.atelierRepubTick(Date.now()).catch((e) => console.log('tick', e && e.message));
  f.v.session = '401';
  forcerDus(f);
  await f.ctx.miseEnLigneTick().catch((e) => console.log('mel', e && e.message));
  await attendre(250);
  const a1 = f.store.vrmAtelierRepub || {}, j1 = ATT(f);
  dit(f.v.ancienne === 'partie' && n(f, MEL) === 1 && a1.etat !== 'arretee' && P(f).etape !== 'arret' && !!j1 && j1.draftId === '88001' && j1.attendSession === true,
    'A1 la série n’est PAS arrêtée : la mise en ligne de CE brouillon (88001) reste rangée et attend la session', JSON.stringify({ anc: f.v.ancienne, mel: n(f, MEL), etat: a1.etat, p: P(f), job: j1 && { d: j1.draftId, s: j1.attendSession } }));
  const vis = visibles(f), un = vis[0] || {};
  const tg = ui.length ? (() => { try { return f.ctx.echecRassurant ? un : null; } catch (_) { return null; } })() : null;
  dit(vis.length === 1 && un.cause === 'session_attend' && un.phrase === 'change_supprimee_seul' && un.geste === 'aucun',
    'A2 UN message : la cause « session » (le geste en une phrase), « l’ancienne est supprimée », aucun bouton', JSON.stringify(vis.map((x) => ({ c: x.cause, p: x.phrase, g: x.geste }))));
  dit(echecs(f).filter((x) => /^intact/.test(String(x.phrase))).every((x) => x.resolu === true) && !vis.some((x) => /^intact/.test(String(x.phrase))),
    'A2 le pop-up d’avant (« toujours en ligne ») est retiré, et aucun message à l’écran ne dit « toujours en ligne »', JSON.stringify(echecs(f).map((x) => ({ p: x.phrase, r: !!x.resolu }))));
  dit(/^VRM renouvelle la session Vinted et reprend seul\.$/.test(texteFr('rt_c_session_attend')) && /^Connecte-toi à Vinted : VRM reprend seul\.$/.test(texteFr('rt_c_session_toi')) && ['en', 'es', 'it', 'de'].every((l) => new RegExp(`rt_c_session_attend: \\{[^}]*\\b${l}: "[^"]{8,}"`).test(ui))
    && !/vinted\.fr/.test(texteFr('rt_c_session_vinted')) && /recharge l’onglet Vinted/.test(texteFr('rt_c_session_vinted')),
    'A2 la phrase (31 déc. au soir, sa photo) : VRM renouvelle la session lui-même, ou « Connecte-toi à Vinted » — jamais « Recharge l’onglet » (5 langues), sans « vinted.fr » écrit en dur', texteFr('rt_c_session_attend') + ' | ' + texteFr('rt_c_session_vinted'));
  { const badge = fs.readFileSync(path.join(DIR, 'vrm-badge.js'), 'utf8');
    const p = P(f);
    dit(p.etape === 'planifiee' && p.session === true && /if \(p\.session === true\) \{[\s\S]{0,400}?k: 'pause'[\s\S]{0,200}?data-sr30-session-geste>\$\{esc\(TU\(p\.sessionToi \? 'rt_c_session_toi' : 'rt_c_session_attend'\)\)\}[\s\S]{0,300}?act: boutonSession6\(p, id\)/.test(badge) && /p && p\.sessionToi \? `<button[^`]*data-sr30-ouvrir-vinted>[\s\S]{0,120}: boutonReprendre6\(id, true\)/.test(badge),
      'A3 la carte : l’article attend la session (pas « Arrêtée ») et dit la même phrase, avec « Reprendre » (ou « Ouvrir Vinted » quand il doit se connecter)', JSON.stringify(p)); }

  console.log('\nA4 — la session pas neuve : rien ne part');
  { const avant = tous(f);
    forcerDus(f); await f.ctx.miseEnLigneTick().catch(() => {});
    const a = f.store.vrmAtelierRepub; a.prochain = 0; f.store.vrmAtelierRepub = a;
    await f.ctx.atelierRepubTick(Date.now()).catch(() => {});
    delete f.jeton['www.vinted.com'];               // et sans aucun jeton
    forcerDus(f); await f.ctx.miseEnLigneTick().catch(() => {});
    await attendre(50);
    dit(tous(f) === avant && !!ATT(f) && Number(ATT(f).du) > Date.now() + 20000, 'A4 le même jeton (puis aucun) : AUCUNE requête chez Vinted ; la mise en ligne reste rangée, relue dans 30–90 s', JSON.stringify({ avant, apres: tous(f), du: ATT(f) && ATT(f).du - Date.now() }));
    f.jeton['www.vinted.com'] = jwt('111', Date.now() + 2 * 3600000, 1); }

  console.log('\nA5 — « Reprendre » pendant l’attente');
  { const avant = tous(f), t0 = Date.now();
    const r = await f.envoyer({ from: 'vrm-badge', action: 'atelierReprendre', id: '9101', confirme: true }, { tab: { id: 7, url: f.onglet.url }, id: 'x' });
    const ms = Date.now() - t0;
    dit(ms < 100 && r && r.ok === false && r.code === 'session-vinted' && /^(VRM renouvelle la session Vinted|Connecte-toi à Vinted)/.test(String(r.raison)) && !/[Rr]echarge/.test(String(r.raison)) && tous(f) === avant,
      `A5 réponse en ${ms} ms : rien n’est envoyé, et VRM dit ce qu’il fait (jamais « Recharge l’onglet »)`, JSON.stringify({ ms, r: r && { ok: r.ok, code: r.code, raison: r.raison }, req: tous(f) - avant })); }

  console.log('\nA6 — il recharge l’onglet vinted.com : la session est neuve, VRM reprend seul');
  { f.jeton['www.vinted.com'] = jwt('111', Date.now() + 2 * 3600000, 2);   // la page a renouvelé SA session (même compte)
    delete (f.store.vrmCaptcha || {})['111'];                                // l'arrêt « déconnecté » levé par la lecture normale de la page
    f.v.session = 'ok';
    const t0 = Date.now();
    f.ongletMaj(7, { status: 'complete' }, Object.assign({}, f.onglet));     // le signe de l'onglet (chargé)
    await attendre(1800);
    const j = ATT(f), d = j ? Number(j.du) - t0 : -1;
    dit(!!j && d >= 4000 && d <= 23000, 'A6 le signe de l’onglet suffit : la mise en ligne est avancée à « dans 5–20 s » (tiré au hasard), sans geste', JSON.stringify({ d, job: j && { s: j.attendSession } }));
    forcerDus(f); await f.ctx.miseEnLigneTick().catch(() => {});
    await attendre(250);
    dit(n(f, DRAFTS) === 1 && n(f, MEL) === 2 && f.v.brouillon === 'en-ligne' && !ATT(f), 'A6 CE brouillon mis en ligne, UNE fois (1 brouillon, 2 completions : le 401 et la bonne)', JSON.stringify({ drafts: n(f, DRAFTS), mel: n(f, MEL), br: f.v.brouillon, job: ATT(f) }));
    dit(['fait'].includes(P(f).etape) && !P(f).session && visibles(f).length === 0, 'A7 l’article est fait ; plus aucun message d’échec à l’écran', JSON.stringify({ p: P(f), vis: visibles(f).map((x) => x.phrase) })); }

  console.log('\nB1 — la série bute sur la session dès la relecture (rien de créé) : elle attend, puis repart seule');
  { const g = monter({ attr401: true });
    await g.ctx.atelierRepubTick(Date.now()).catch(() => {});
    await attendre(150);
    const a = g.store.vrmAtelierRepub || {}, p = P(g);
    dit(a.etat === 'cours' && p.etape === 'attente' && p.session === true && n(g, DRAFTS) === 0, 'B1 401 avant tout envoi : la série ATTEND la session (pas arrêtée), rien de créé', JSON.stringify({ etat: a.etat, p }));
    const vis = visibles(g);
    dit(vis.length === 1 && vis[0].cause === 'session_attend' && vis[0].phrase === 'intact_rien_article' && vis[0].geste === 'aucun', 'B1 UN message : « Recharge l’onglet Vinted : VRM reprend seul », rien n’est parti pour cet article', JSON.stringify(vis.map((x) => ({ c: x.cause, p: x.phrase, g: x.geste }))));
    const avant = tous(g); a.prochain = 0; g.store.vrmAtelierRepub = a;
    await g.ctx.atelierRepubTick(Date.now()).catch(() => {});
    dit(tous(g) === avant, 'B1 même jeton : le tour suivant n’envoie RIEN', `${tous(g) - avant} requête(s)`);
    g.jeton['www.vinted.com'] = jwt('111', Date.now() + 2 * 3600000, 2); delete (g.store.vrmCaptcha || {})['111']; g.v.attr401 = false;
    const a2 = g.store.vrmAtelierRepub; a2.prochain = 0; g.store.vrmAtelierRepub = a2;
    await g.ctx.atelierRepubTick(Date.now()).catch(() => {});
    forcerDus(g); await g.ctx.miseEnLigneTick().catch(() => {}); await attendre(200);
    dit(n(g, DRAFTS) === 1 && n(g, MEL) === 1 && g.v.brouillon === 'en-ligne' && P(g).etape === 'fait' && visibles(g).length === 0, 'B1 session neuve : la série repart SEULE, l’article publié une fois, le message retiré', JSON.stringify({ drafts: n(g, DRAFTS), mel: n(g, MEL), p: P(g).etape, vis: visibles(g).length })); }

  console.log('\nB2 — « Reprendre » sur une carte arrêtée (version d’avant) qui bute sur le 401');
  { const CORPS = JSON.stringify({ draft: Object.assign({}, MODELE.item, { id: 88001, assigned_photos: [{ id: 701, orientation: 0 }] }) });
    const VB = { etat: 'a-publier', draftId: '88001', supprime: true, publier: true, uid: '111', cause: 'session-401', corps: CORPS, at: new Date(Date.now() - 20 * 60000).toISOString() };
    const g = monter({ session: '401', store: { vrmAtelierRepub: Object.assign(ATL(), { etat: 'arretee', paires: { '9101': { etape: 'arret', at: Date.now() - 60000, code: 'session-vinted', derniere: 'supprimee', cachee: true } } }) } });
    g.lignes.coffre_111_9101.versBrouillon = VB; g.v.ancienne = 'partie'; g.v.brouillon = 'brouillon';
    g.lignes.vinted_brouillon_88001 = { id: '88001', uid: '111', parVRM: true, ancienId: '9101', etat: 'brouillon', corps: CORPS, titre: 'Pantalon test 400', prix: 54, nPhotos: 1 };
    const r = await g.envoyer({ from: 'vrm-badge', action: 'atelierReprendre', id: '9101', confirme: true }, { tab: { id: 7, url: g.onglet.url }, id: 'x' });
    await attendre(200);
    const p = P(g), ret = (r && r.retour) || {}, vis = visibles(g);
    dit(r && r.code === 'session-vinted' && !vis.some((x) => x.cause === 'refus') && ret.cause === 'session_attend' && ret.geste === 'aucun' && vis.length === 1, 'B2 la cause est la session (« Recharge l’onglet Vinted : VRM reprend seul »), jamais « le site a refusé » ; un seul message', JSON.stringify({ code: r && r.code, retour: ret, vis: vis.map((x) => x.cause) }));
    dit(p.etape === 'attente' && p.session === true && (g.store.vrmAtelierRepub || {}).etat === 'cours' && n(g, DRAFTS) === 0, 'B2 l’article rejoint la série, qui attend la session (aucun nouveau brouillon)', JSON.stringify({ p, etat: (g.store.vrmAtelierRepub || {}).etat })); }

  console.log('\nG — la règle des messages');
  { const e = (x) => f.ctx.echecRassurant('republier', x);
    const s1 = e({ code: 'sans-reponse', etape: 'supprimee', lu: { enLigne: true } }), s2 = e({ code: 'session-vinted', etape: 'supprimee', attendSession: true });
    dit(!/^intact/.test(s1.phrase) && !/^intact/.test(s2.phrase) && s2.phrase === 'change_supprimee_seul', 'G1 l’ancienne supprimée ⇒ jamais « toujours en ligne · rien n’a changé »', JSON.stringify([s1.phrase, s2.phrase]));
    const s3 = e({ code: 'sans-reponse', etape: 'coffre', lu: { enLigne: true } }), s4 = e({ code: 'sans-reponse', etape: 'coffre', lu: null });
    dit(s3.phrase === 'intact_enligne' && s4.phrase !== 'intact_enligne', 'G1 « toujours en ligne » seulement relu en ligne chez Vinted', JSON.stringify([s3.phrase, s4.phrase]));
    const h = monter();
    await h.ctx.publierRetour(h.ctx.echecRassurant('republier', { code: 'sans-reponse', etape: 'coffre', lu: { enLigne: true } }), { origine: 'clic', uid: '111', cible: '9101' });
    h.lignes.coffre_111_9101.versBrouillon = { etat: 'brouillon-range', draftId: '88001', publier: true, at: nowISO() };
    await h.ctx.majVersBrouillon('111', '9101', { supprime: true, draftId: '88001', etat: 'supprime' });
    dit(visibles(h).length === 0, 'G1 la suppression prouvée retire aussitôt tout pop-up d’avant sur cet article', JSON.stringify(echecs(h).map((x) => ({ p: x.phrase, r: x.resolu }))));
    const k = monter();
    await k.ctx.publierRetour(k.ctx.echecRassurant('republier', { code: 'sans-reponse', etape: 'coffre', lu: { enLigne: true } }), { origine: 'clic', uid: '111', cible: '9101' });
    await k.ctx.publierRetour(k.ctx.echecRassurant('republier', { code: 'session-vinted', etape: 'supprimee', attendSession: true }), { origine: 'clic', uid: '111', cible: '9101' });
    const vk = visibles(k);
    dit(vk.length === 1 && vk[0].phrase === 'change_supprimee_seul', 'G2 un nouveau message sur CET article remplace celui d’avant (jamais deux états à l’écran)', JSON.stringify(echecs(k).map((x) => ({ p: x.phrase, r: !!x.resolu })))); }

  console.log(`\n${ko ? '❌' : '✅'} audit-repub-session-attente : ${ok} ✅, ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
