#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : « LE SITE DEMANDE UNE VÉRIFICATION » SEULEMENT SUR UN DÉFI PROUVÉ (<verif-prouvee-regle>) ; CHAQUE AUTRE CAUSE DITE
//  POUR CE QU'ELLE EST ; UN ARRÊT RESTÉ POSÉ TOMBE À LA PREMIÈRE RÉPONSE NORMALE ; « REPRENDRE » RELANCE LA SÉRIE
//
//  Julien, 31 déc. (extension 5.822.1, des BD, écart 8 min) : « Les republications se sont arrêtées, ça met que le site demande une
//  vérification alors que c'est totalement faux. Il n'y a rien du tout. »
//  MESURÉ chez lui (lecture seule) : `actions_compte_…` `ev: deconnecte` (09:46 UTC), `repub_trace` 401 « Authorization failed. »
//  (09:51), journal `repub_serie r: code:verification` : la session de SA page avait expiré (un 401), la porte rendait l'arrêt
//  « deconnecte » sous le code du captcha (`verification`) et la carte disait « Le site demande une vérification ».
//  Jugé sur le VRAI background.js (scripts/_fond-vm.cjs, faux Vinted, données inventées) :
//   V1  la règle du défi (`secuDefi`, `estCaptchaVinted`, `refusDeVinted`) : un 403 sans défi (même `x-datadome: protected`), un 400 /
//       422 / 404 « protégé », une page HTML qui porte la balise DataDome et un cadre reCAPTCHA, un 401, une coupure réseau (0) ne
//       sont JAMAIS une vérification ; un vrai refus DataDome (403 + `x-dd-b` + l'adresse captcha-delivery) l'est TOUJOURS ;
//   V2  un 422 « protégé » sur le brouillon : aucun arrêt « vérification » (ni `vrmSecu.robot`, ni `vrmCaptcha`), la carte ne dit pas
//       « captcha » ;
//   V3  un VRAI DataDome sur le brouillon : la série s'arrête, cause « captcha » (la garde reste) ;
//   V4  l'arrêt « deconnecte » (401 de SA page) : la série ATTEND la session (cause `session`, `session: true`), jamais « captcha » ;
//   V5  un arrêt de vérification resté posé (stale) et le robot de la couche de sécurité tombent à la première réponse NORMALE (2xx,
//       JSON) de SA page — un 401, un 403, une réponse sans JSON ne lèvent rien ;
//   V6  un 403 SANS défi sur la SUPPRESSION d'une annonce que Vinted ne sert plus en ligne (vendue, fermée) : aucune pause globale,
//       cause « annonce plus en ligne » ; la même suppression refusée sur une annonce TOUJOURS en ligne : la pause 403 tient ;
//   V7  la série arrêtée par « Tout arrêter » (rien de parti pour l'article) repart sur SON « Reprendre », dans 20 à 60 s ;
//   V8  le journal du robot nomme la raison (`rjRaisonRefus`) : session, réseau, frein, 403, annonce plus en ligne — « pas sue »
//       seulement pour un code inconnu.
//  `AUDIT_BG=<background.js>` `AUDIT_RJ=<robotJournal.js>` jugent une autre copie (le code d'avant : rouge). `--prouve` : chaque
//  mutation rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
const BG0 = process.env.AUDIT_BG || path.join(EXT, 'background.js');
const RJ0 = process.env.AUDIT_RJ || path.join(__dirname, '..', 'src', 'robotJournal.js');
const MUTATIONS = {
  protege: ['bg', "if (refusDD && (/blocked/i.test(String(e['x-datadome'] || ''))", "if (st >= 400 && (/protected|blocked/i.test(String(e['x-datadome'] || ''))"],
  texte: ['bg', "if (refusDD && /captcha-delivery", "if (/captcha-delivery"],
  html: ['bg', "return RE_DEFI_VINTED.test(t) || /too many requests", "return /captcha|datadome/i.test(t) || /too many requests"],
  session: ['bg', "if (p && sorte === 'republier' && p.code === 'verification' && p.arret === 'deconnecte')", 'if (false)'],
  stale: ['bg', "if (u && /^\\d{1,20}$/.test(String(u))) { await noterLuNormal(String(u))", "if (false) { await noterLuNormal(String(u))"],
  absente: ['bg', "if (l && (l.etat === 'partie' || (l.etat === 'la' && l.fermee === true))) { noterDiag('repub_suppression_403_absente'); return { absente: true }; }", ''],
  differe: ['bg', "if (r && r.freinDiffere === true && Number(r.status) === 403) { noterDiag('frein_differe_suppression'); return; }", ''],
  reprise: ['bg', "if (!a || a.etat !== 'arretee' || !a.arret || String(a.arret.code || '') !== 'tout-arrete') return false;", 'return false;'],
  vraiDD: ['bg', "if (refusDD && (/blocked/i.test(String(e['x-datadome'] || '')) || /^\\d+$/.test(String(e['x-dd-b'] || '').trim()))) return 'robot';", ''],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let BG = BG0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [, a, b] = MUTATIONS[mut]; const s = fs.readFileSync(BG0, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  BG = path.join(os.tmpdir(), `repub-verif-${mut}-${process.pid}.js`); fs.writeFileSync(BG, s.split(a).join(b));
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const MIN = 60000, UID = '111';
const JETON = 'jeton-page-banc-0123456789';
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg'];
const IDS = ['9101', '9102', '9103'];
const DD = { status: 403, headers: { 'x-datadome': 'protected', 'x-dd-b': '1', 'content-type': 'application/json' }, body: { url: 'https://geo.captcha-delivery.com/captcha/?initialCid=banc&hash=banc' } };
const PROTEGE = { 'x-datadome': 'protected' };
const PAGE_HTML = '<!doctype html><html><head><script src="https://js.datadome.co/tags.js"></script></head><body><iframe src="https://www.google.com/recaptcha/api2/anchor"></iframe>Page introuvable</body></html>';
// o.brouillon / o.suppression / o.item : la réponse de Vinted à ce geste (sinon la normale).
function monter(o = {}) {
  const lignes = { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: {} }, vinted_item_details: {} };
  for (const id of IDS) lignes[`coffre_${UID}_${id}`] = { id, title: 'BD inventée ' + id, price: 12, desc: 'Album en très bon état.', photos: PHOTOS };
  // <fermee-revenue-regle> (31 déc., release) : les transactions de CE compte (forme de la base : `data.payload.transaction`).
  for (const [tx, t] of Object.entries(o.txs || {})) lignes[`harvest_${UID}_txn_${tx}`] = { capturedAt: new Date().toISOString(), payload: { transaction: { id: Number(tx), item_id: Number(t.item), status: t.status || 0, status_title: t.titre } } };
  let n = 500, d = 88000;
  const etat = { supprimee: false };
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true, ...(o.store || {}) }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      const m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (e.methode === 'GET' && m && IDS.includes(m[1])) {
        if (o.item && etat.supprimee) return o.item(m[1]);
        return { status: 200, body: { item: { id: Number(m[1]), title: 'BD inventée ' + m[1], description: 'Album en très bon état.', price: '12.0', currency: 'EUR', catalog_id: 2320, package_size_id: 1, is_draft: false, photos: [{ id: 1, url: PHOTOS[0], full_size_url: PHOTOS[0] }], item_attributes: [] } } };
      }
      if (e.methode === 'GET' && m) return { status: 200, body: { item: { id: Number(m[1]), is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0 } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { if (o.brouillon) return o.brouillon; d++; return { status: 200, body: { draft: { id: d } } }; }
      if (e.methode === 'POST' && /completion$/.test(e.chemin)) return { status: 200, body: { item: { id: d } } };
      if (e.methode === 'POST' && /\/delete$/.test(e.chemin)) { if (o.suppression) { etat.supprimee = true; return o.suppression; } return { status: 200, body: {} }; }
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
async function lancer(f, espacement = { mode: 'fixe', min: 8, max: 8 }) {
  const r = await f.ctx.atelierDemarrer(UID, { ids: IDS.slice(), espacement, photo: null, options: {}, reponses: {} });
  if (!(r && r.ok)) throw new Error('atelierDemarrer : ' + JSON.stringify(r));
  for (let k = 0; k < 400; k++) { const t = await f.ctx.atelierRepubTick(Date.now()); if (t && t.etat !== 'en-vol') return t; await new Promise((ok) => setTimeout(ok, 20)); }
  throw new Error('le premier tour ne finit pas');
}
const lireA = (f) => JSON.parse(JSON.stringify(f.store.vrmAtelierRepub || null));
const robotSecu = (f) => { const s = f.store.vrmSecu; const c = s && s.comptes && s.comptes['vinted:' + UID]; return !!(c && c.robot); };
const arretVerif = (f) => { const m = f.store.vrmCaptcha || {}; return m[UID] && Number(m[UID].depuis) > 0 ? String(m[UID].quoi || 'captcha') : ''; };
const calme = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 5)); };
(async () => {
  console.log('V1 · la règle du défi : seulement un défi PROUVÉ');
  { const f = monter(); const C = f.ctx;
    const cas = [
      ['403 sans défi (x-datadome: protected)', { status: 403, entetes: PROTEGE, json: { code: 106, message: 'Accès refusé' } }],
      ['400 « protégé »', { status: 400, entetes: PROTEGE, json: { code: 99, errors: [{ field: 'price' }] } }],
      ['422 « protégé »', { status: 422, entetes: PROTEGE, json: { message: 'Validation failed' } }],
      ['404 page HTML (balise DataDome, cadre reCAPTCHA)', { status: 404, entetes: { ...PROTEGE, 'content-type': 'text/html' }, texte: PAGE_HTML, text: PAGE_HTML }],
      ['401 session expirée', { status: 401, entetes: PROTEGE, json: { code: 'UNAUTHORIZED', message: 'Authorization failed.' } }],
      ['coupure réseau (0)', { status: 0, json: null }],
      ['200 normal « protégé »', { status: 200, entetes: PROTEGE, json: { item: { id: 1 } } }],
      ['404 page HTML qui charge un script captcha-delivery', { status: 404, entetes: PROTEGE, texte: PAGE_HTML.replace('</head>', '<script src="https://ct.captcha-delivery.com/c.js"></script></head>') }],
    ];
    for (const [nom, r] of cas) dit(!C.secuDefi(r) && !C.estCaptchaVinted(r), `${nom} : jamais « vérification »`, JSON.stringify({ d: C.secuDefi(r), c: C.estCaptchaVinted(r) }));
    dit(!C.refusDeVinted({ status: 404, text: PAGE_HTML }), '404 HTML : ni refus ni prudence (les mots « datadome » / « captcha » ne prouvent rien)');
    const vrai = { status: 403, entetes: { 'x-datadome': 'protected', 'x-dd-b': '1' }, json: DD.body };
    dit(C.secuDefi(vrai) === 'robot' && C.estCaptchaVinted(vrai), 'un VRAI refus DataDome (403 + x-dd-b + captcha-delivery) : vérification', JSON.stringify({ d: C.secuDefi(vrai), c: C.estCaptchaVinted(vrai) }));
    dit(C.secuDefi({ status: 403, json: DD.body }) === 'robot', 'un 403 qui porte l’adresse du défi : vérification');
    dit(C.secuDefi({ status: 403, entetes: { 'x-dd-b': '2' }, json: {} }) === 'robot', 'un 403 qui porte l’en-tête de blocage DataDome (`x-dd-b`) : vérification');
    dit(C.secuDefi({ status: 200, defi: true }) === 'robot', 'un défi VU par la page (`defi`) : vérification');
    dit(C.refusDeVinted({ status: 403 }) === true, 'un 403 reste un refus (la pause 403/429 ne change pas)'); }
  console.log('V2 · un 422 « protégé » sur le brouillon : aucun arrêt « vérification »');
  { const f = monter({ brouillon: { status: 422, headers: PROTEGE, body: { code: 99, message: 'Validation failed', errors: [{ field: 'title', value: 'trop court' }] } } });
    await lancer(f); await calme(); const a = lireA(f), p = a && a.paires && a.paires[IDS[0]];
    dit(!robotSecu(f) && !arretVerif(f), 'ni robot de sécurité ni arrêt « captcha » posés', JSON.stringify({ secu: f.store.vrmSecu && f.store.vrmSecu.comptes, cap: f.store.vrmCaptcha }));
    dit(p && p.cause !== 'captcha' && !(a.attente && /captcha|verif/.test(String(a.attente.cause || a.attente.code || ''))), 'la carte ne dit pas « vérification »', JSON.stringify({ p, att: a && a.attente })); }
  console.log('V3 · un VRAI DataDome sur le brouillon : l’arrêt tient');
  { const f = monter({ brouillon: DD });
    await lancer(f); await calme(); const a = lireA(f), p = a && a.paires && a.paires[IDS[0]];
    dit(robotSecu(f) || arretVerif(f) === 'captcha', 'l’arrêt « vérification » est posé', JSON.stringify({ secu: f.store.vrmSecu && f.store.vrmSecu.comptes, cap: f.store.vrmCaptcha }));
    const r2 = await f.ctx.atelierRepubTick(Date.now() + 10 * MIN); await calme(); const a2 = lireA(f);
    const p2 = a2 && a2.paires && a2.paires[IDS[0]];
    dit(f.j.vinted.filter((v) => v.methode === 'POST' && /drafts$/.test(v.chemin)).length === 1, 'rien ne repart chez Vinted après le défi', JSON.stringify(r2));
    dit((p && p.cause === 'captcha') || (p2 && p2.cause === 'captcha') || (a2 && a2.etat === 'arretee'), 'la série s’arrête sur la vérification', JSON.stringify({ p, p2, etat: a2 && a2.etat })); }
  console.log('V4 · l’arrêt « deconnecte » (401 de SA page) : la série attend la session, jamais « vérification »');
  { // La PORTE d'une republication, telle que la série l'appelle (le cas mesuré chez Julien : `repub_serie r: code:verification`).
    const f = monter({ store: { vrmCaptcha: { [UID]: { depuis: Date.now() - MIN, statut: 401, quoi: 'deconnecte' } } } });
    const acc = { vinted_user_id: UID, domain: 'www.vinted.fr' };
    await f.ctx.chrome.storage.local.set({ vrmAtelierRepub: { v: 1, uid: UID, ids: IDS.slice(), i: 0, etat: 'cours', prochain: Date.now(), lanceLe: Date.now(), paires: {}, espacement: { mode: 'fixe', min: 8, max: 8 } } });
    const g = await f.ctx.gardeStricte(UID, acc, { reserve: 5, actions: 3, recu: {}, sorte: 'republier', cle: 'repub:' + IDS[0], secu: { sorte: 'republication', mode: 'serie' } });
    dit(g && g.code === 'session-vinted' && g.rienParti === true, 'la porte rend « session Vinted » (rien n’est parti), jamais `verification`', JSON.stringify(g));
    dit(g && f.ctx.causeRepubDe(g.code, 0) === 'session_vinted', 'la carte dit « Session Vinted expirée », jamais « Le site demande une vérification »', g && f.ctx.causeRepubDe(g.code, 0));
    const vrai = monter({ store: { vrmCaptcha: { [UID]: { depuis: Date.now() - MIN, statut: 403, quoi: 'captcha' } } } });
    const g2 = await vrai.ctx.gardeStricte(UID, acc, { reserve: 5, actions: 3, recu: {}, sorte: 'republier', cle: 'repub:' + IDS[0], secu: { sorte: 'republication', mode: 'serie' } });
    dit(g2 && g2.code === 'verification', 'un VRAI arrêt « captcha » reste la vérification (la garde ne change pas)', JSON.stringify(g2)); }
  { // De bout en bout : SA page répond 401 à chaque lecture (session expirée).
    const f = monter({ store: { vrmCaptcha: { [UID]: { depuis: Date.now() - MIN, statut: 401, quoi: 'deconnecte' } } } });
    f.ctx.renouvelerSessionPage = async () => false;
    const v0 = f.ctx.__vintedOrig;
    await lancer(f).catch(() => null); await calme(); const a = lireA(f), p = a && a.paires && a.paires[IDS[0]];
    dit(!(p && p.cause === 'captcha') && !(a && a.arret && /verification|captcha/.test(String(a.arret.code))), 'la série ne dit jamais « vérification »', JSON.stringify({ etat: a && a.etat, p, arret: a && a.arret })); void v0; }
  console.log('V5 · un arrêt resté posé tombe à la première réponse NORMALE de SA page');
  { const vieux = Date.now() - 10 * MIN;
    const f = monter({ store: { vrmCaptcha: { [UID]: { depuis: vieux, statut: 403, quoi: 'captcha' } }, vrmSecu: { v: 1, comptes: { ['vinted:' + UID]: { robot: { depuis: vieux }, gestes: [], jours: {} } }, evts: [] } } });
    const acc = { vinted_user_id: UID, domain: 'www.vinted.fr' };
    await f.ctx.freinsReponseVinted({ status: 401, ok: false, json: { code: 'UNAUTHORIZED' }, viaPage: true }, 'page', acc, null);
    await f.ctx.freinsReponseVinted({ status: 200, ok: true, json: null, viaPage: true }, 'page', acc, null); await calme();
    dit(arretVerif(f) === 'captcha' && robotSecu(f), 'un 401, une réponse sans JSON ne lèvent rien', JSON.stringify({ cap: f.store.vrmCaptcha }));
    await f.ctx.freinsReponseVinted({ status: 200, ok: true, json: { item: { id: 1 } }, viaPage: true }, 'page', acc, null); await calme();
    dit(!arretVerif(f), 'l’arrêt « vérification » resté posé tombe', JSON.stringify(f.store.vrmCaptcha));
    dit(!robotSecu(f), 'le robot de la couche de sécurité tombe aussi', JSON.stringify(f.store.vrmSecu && f.store.vrmSecu.comptes)); }
  console.log('V6 · 403 sur la suppression d’une annonce plus en ligne : aucun frein global');
  // (31 déc., release — <fermee-revenue-regle>) fermée = un RETOUR prouvé par SA transaction (le cas de Julien : vendue puis en retour) ;
  //    fermée sans retour lu = vendue entre la lecture et la suppression : V6b.
  const RETOURS = Object.fromEntries(IDS.map((id, i) => [String(7200 + i), { item: Number(id), titre: 'Retour confirmé, remboursement effectué', status: 440 }]));
  { const f = monter({ txs: RETOURS, suppression: { status: 403, headers: PROTEGE, body: { code: 106, message: 'Forbidden' } }, item: (id) => ({ status: 200, body: { item: { id: Number(id), is_draft: false, is_closed: true } } }) });
    await lancer(f); await calme(); const a = lireA(f), p = a && a.paires && a.paires[IDS[0]];
    dit(!f.store.vrmPauseVinted, 'aucune pause « Vinted freine »', JSON.stringify(f.store.vrmPauseVinted));
    dit(!robotSecu(f) && !arretVerif(f), 'aucune vérification', JSON.stringify(f.store.vrmCaptcha));
    // (31 déc., Julien : « ça demande à Vinted de supprimer l'annonce et elle n'existe pas, ça arrête tout ») <absente-publie-regle> :
    //    rien à retirer ⇒ la série CONTINUE vers la mise en ligne (jamais un échec, jamais « le site n'a pas répondu »).
    dit(p && /^(planifiee|faite|fait|enligne|publiee)$/.test(String(p.etape)) && p.cause !== 'reseau' && p.cause !== 'absente_ligne', 'la série continue : le brouillon part en ligne (rien n’arrête tout)', JSON.stringify(p));
    }
  console.log('V6b · 403 sur la suppression, relue FERMÉE sans retour lu (vendue entre-temps) : le brouillon n’est jamais mis en ligne');
  { const f = monter({ suppression: { status: 403, headers: PROTEGE, body: { code: 106, message: 'Forbidden' } }, item: (id) => ({ status: 200, body: { item: { id: Number(id), is_draft: false, is_closed: true } } }) });
    await lancer(f); await calme(); const a = lireA(f), p = a && a.paires && a.paires[IDS[0]];
    const mel = f.j.vinted.filter((v) => v.methode === 'POST' && /completion$/.test(v.chemin)).length;
    dit(mel === 0 && p && p.code === 'indispo-vendue' && p.ecartee === true && /vendue/.test(String(p.raison || '')), 'V6b aucune mise en ligne, mise de côté, « vendue entre-temps » dit', JSON.stringify({ mel, p }));
    dit(!f.store.vrmPauseVinted && !robotSecu(f), 'V6b aucune pause, aucune vérification (le 403 était la vente)', JSON.stringify(f.store.vrmPauseVinted));
    dit(a && a.etat !== 'arretee', 'V6b la série continue (cet article seul est mis de côté)', a && a.etat); }
  { const f = monter({ suppression: { status: 403, headers: PROTEGE, body: { code: 106, message: 'Forbidden' } } });
    await lancer(f); await calme(); const a = lireA(f), p = a && a.paires && a.paires[IDS[0]];
    dit(!!f.store.vrmPauseVinted && Number(f.store.vrmPauseVinted.statut || f.store.vrmPauseVinted.status) === 403, 'annonce TOUJOURS en ligne : la pause 403 tient (la garde reste)', JSON.stringify(f.store.vrmPauseVinted));
    dit(!(p && p.cause === 'reseau'), 'et la cause n’est jamais « le site n’a pas répondu »', JSON.stringify(p || a && a.attente)); }
  console.log('V7 · « Reprendre » relance la série arrêtée par « Tout arrêter »');
  { const f = monter({ store: { vrmToutArrete: { on: true, at: Date.now() - MIN } } });
    await lancer(f); await calme(); const a = lireA(f);
    dit(a && a.etat === 'arretee' && a.arret && a.arret.code === 'tout-arrete', 'la série s’arrête avant de commencer (rien n’est parti)', JSON.stringify(a && { etat: a.etat, arret: a.arret }));
    await f.ctx.poserToutArrete(false); for (let i = 0; i < 20; i++) await calme();
    const a2 = lireA(f), reste = a2 ? a2.prochain - Date.now() : NaN;
    dit(a2 && a2.etat === 'cours' && !a2.arret && reste > 15000 && reste <= 61000, 'SON « Reprendre » : la série repart de CET article dans 20 à 60 s', JSON.stringify(a2 && { etat: a2.etat, arret: a2.arret, reste })); }
  console.log('V8 · le journal du robot nomme la raison');
  { const RJ = await import(pathToFileURL(RJ0).href);
    const vu = (c) => { const f = RJ.rjFait ? RJ.rjFait({ id: 'banc1', k: 'action', at: Date.now(), p: 'vinted', c: UID, v: { s: 'republier', i: 'refusee', r: RJ.rjRaisonRefus(c, false) || '?' } }) : null; return f && f.v ? f.v.r : null; };
    for (const [c, r] of [['session-vinted', 'session-vinted'], ['photo-401', 'session-vinted'], ['reseau', 'reseau'], ['sans-reponse', 'reseau'], ['frein-refus', 'frein'], ['photo-403', 'bloque'], ['annonce-absente', 'annonce-absente'], ['refus', 'refus-vinted'], ['verification', 'verification']]) dit(vu(c) === r, `« ${c} » ⇒ ${r}`, vu(c));
    dit(vu('xyz-inconnu') === '?', 'un code inconnu ⇒ « pas sue » (seulement lui)', vu('xyz-inconnu'));
    dit(RJ.rjRaisonRefus('session-vinted', true) === 'session-vinted', 'pendant une pause, la session reste la session', RJ.rjRaisonRefus('session-vinted', true)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-repub-verif-prouvee : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
