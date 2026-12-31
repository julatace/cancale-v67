#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER COMME VINTEX QUAND LA SESSION DE LA PAGE A EXPIRÉ (<relecture-annonce-regle>, 28 déc.)
//
//  Julien, 28 déc. au soir (extension 5.817) : six republications arrêtées, « la republication n'a pas abouti, le site a
//  refusé », l'écran disant « VRM ne connaît pas la description de cette annonce […] Ouvre-la sur Vinted → « Modifier » →
//  « Enregistrer » une fois » ; « normalement on est censé être comme Vintex ». Vintex relit l'annonce chez Vinted
//  (`GET /api/v2/item_upload/items/{id}`) et republie avec ce que Vinted rend. On EXÉCUTE le vrai `background.js`
//  (scripts/_fond-vm.cjs) face à un faux Vinted dont la session de la page expire (401) :
//   ⚠️ 29 déc. (Julien : « ça réouvre en boucle des pages Vinted ») : VRM n'ouvre ni ne recharge PLUS JAMAIS un onglet Vinted pour
//       renouveler la session. Une session expirée ⇒ rien de plus n'est écrit, RIEN n'est supprimé, le geste est dit (recharger).
//   S1  copie rangée SANS description, la relecture répond 200 ⇒ le brouillon porte la description de Vinted ⇒ au bout
//       (L A P P B S) ; la relecture répond 401 ⇒ AUCUN onglet ouvert, aucune écriture, `session-vinted`, le geste dit
//   S2  même chose, la session PAS renouvelée ⇒ rien n'est parti (aucune écriture), code `session-vinted`, la phrase dit la
//       session et le geste ; jamais « Ouvre-la sur Vinted → Modifier », jamais « la description »
//   S3  la relecture rend l'annonce sous une forme incomplète MAIS avec sa description ⇒ la description est gardée
//   S4  le brouillon répond 401 ⇒ aucun onglet ouvert, le brouillon envoyé UNE fois, aucune suppression, `session-vinted`
//   S5  le brouillon répond 401, session pas renouvelée ⇒ aucune suppression, `session-vinted`, pas retenu comme « refus de Vinted »
//   S6  la mise en ligne répond 401 ⇒ aucun onglet ouvert, « à reprendre » (sans en créer un autre), pas un refus
//   S7  un 400 nommant un champ au brouillon ⇒ l'étape et le champ dits, aucune suppression
//   S8  les mots du retour : `session-vinted` ⇒ « Session Vinted expirée… », `description-absente` ⇒ la description ; jamais
//       « Le site a refusé » pour un arrêt de VRM ; la limite de l'heure ⇒ « Limite de l'heure atteinte » + l'heure de reprise
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque mutation
//  doit rendre l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  // 29 déc. : l'onglet de renouvellement d'avant remis (ouvert en arrière-plan) ⇒ rouge. (Le rejeu après renouvellement ne peut plus
  //    se produire : sa mutation « sans-rejeu-ecriture » est retirée ; S4 exige le brouillon envoyé UNE fois.)
  'onglet-renouvellement': ["    let t = null;\n    if (!t || t.id == null) { noterDiag('session_renouv_sans_onglet'); return false; }", "    let t = null; try { t = await chrome.tabs.create({ url: `https://${domaine}/inbox`, active: false }); } catch (_) { t = null; }\n    if (!t || t.id == null) { noterDiag('session_renouv_sans_onglet'); return false; }"],
  'raison-perdue': ['      if (ar) { noterDiag(', '      if (false) { noterDiag('],
  'description-perdue': ["...(dLue ? { description: dLue } : {}), ...(fOk && fOk.codes", "...(fOk && fOk.codes"],
  'brouillon-401-refus': ["  if (sessionVintedMorte(rb)) { noterDiag('repub_req_brouillon_401');", "  if (false) { noterDiag('repub_req_brouillon_401');"],
  'mise-en-ligne-401-refus': ['    if (sessionVintedMorte(rcV)) {', '    if (false) {'],
  'cause-refus': ["  if (c === 'session-vinted') return 'session_vinted';", ''],
  'lecture-sans-code': ["return { raison: st === 401 ? RAISON_SESSION_VINTED : `Vinted n'a pas rendu l'annonce (${st || 'pas de réponse'}). Rien n'a été touché : relance dans un moment.`, status: st, code: st === 401 ? 'session-vinted' : 'lecture-annonce' };", "return { raison: 'x', status: st };"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ S\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-session-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const DESC_VINTED = 'Très bon état, portées deux fois, boîte d’origine';
const ANNONCE = { id: 9101, title: 'Nike Air Max 1', description: DESC_VINTED, price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
// Un jeton de session (forme JWT : en-tête.charge.signature) du compte 111, qui expire dans `dans` ms.
const jwt = (n, dans = 3600000) => ['eyJhbGciOiJub25lIn0', Buffer.from(JSON.stringify({ account_id: 111, exp: Math.floor((Date.now() + dans) / 1000), n })).toString('base64url'), 'sig'].join('.');

// `o.expire` : quelles requêtes répondent 401 tant que la session n'est pas renouvelée ('lecture', 'brouillon', 'completion') ;
// `o.renouvelle` : ouvrir un onglet vinted.fr renouvelle-t-il la session (le cookie change) ? `o.forme` : la relecture incomplète.
function monter(o = {}) {
  const coffre = { id: '9101', title: 'Nike Air Max 1', price: 60, photos: PHOTOS };
  if (o.descRangee) coffre.desc = o.descRangee;
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {}, coffre_111_9101: coffre };
  let n = 500, publiee = false, cookie = jwt(1), renouvelee = false;
  const ecrituresVues = { brouillon: 0, completion: 0, lecture: 0 };
  const expire = (quoi) => (o.expire || []).includes(quoi) && !renouvelee;
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) { ecrituresVues.lecture++; if (expire('lecture')) return { status: 401, body: { code: 100, message: 'invalid_authentication_token' } };
        return { status: 200, body: { item: o.forme ? { id: 9101, description: DESC_VINTED, title: 'Nike Air Max 1' } : ANNONCE } }; }
      if (e.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(e.chemin)) return { status: 200, body: { item: { ...ANNONCE, id: 88001, is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { ecrituresVues.brouillon++; if (expire('brouillon')) return { status: 401, body: { code: 100 } }; return o.brouillon || { status: 200, body: { draft: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { ecrituresVues.completion++; if (expire('completion')) return { status: 401, body: { code: 100 } }; publiee = true; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: publiee ? [{ id: 88001, is_draft: false }] : [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  // Le cookie de session de la page : la page de Vinted qui CHARGE (un onglet ouvert par VRM) le renouvelle — si `o.renouvelle`.
  f.ctx.chrome.cookies.get = (q, cb) => { const v = q && q.name === 'access_token_web' ? cookie : null; const c = v ? { value: v } : null; if (typeof cb === 'function') { cb(c); return; } return Promise.resolve(c); };
  const cre = f.ctx.chrome.tabs.create;
  f.ctx.chrome.tabs.create = async (x = {}) => { const t = await cre(x); if (o.renouvelle && /vinted\.fr\//.test(String(x.url || ''))) { cookie = jwt(2); renouvelee = true; } return t; };
  f.vus = ecrituresVues;
  return f;
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const seq = (f) => f.j.vinted.map((v) => v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'L' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : /wardrobe/.test(v.chemin) ? 'W' : '?').join('');
const corpsDe = (f, re) => { const l = f.j.vinted.filter((x) => x.methode === 'POST' && re.test(x.chemin)); const v = l[l.length - 1]; try { return JSON.parse(v.corps); } catch (_) { return null; } };
async function republier(f, extra = {}) {
  try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', prix: 54, titre: 'Nike Air Max 1', confirme: true, ...extra }); } catch (e) { return { erreur: String(e && e.message || e) }; }
}
async function publierMaintenant(f) {
  const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1;
  try { await f.ctx.miseEnLigneTick(); } catch (_) {}
  return (f.store.vrmRepubFins || {})['9101'] || null;
}
const sansGesteMain = (t) => !/Modifier\s*»\s*→|Enregistrer\s*»\s*une fois|l'extension l'apprend/i.test(String(t || ''));

(async () => {
  console.log('S1 · copie rangée sans description : relue chez Vinted ; session expirée ⇒ aucun onglet ouvert par VRM');
  { const f = monter(); const r = await republier(f); const d = (corpsDe(f, /item_upload\/drafts$/) || {}).draft || {};
    dit(r && r.accepte === true && r.etape === 'attente' && seq(f) === 'LAPPBS', 'S1 la relecture chez Vinted, puis la séquence de Vintex (L A P P B S), mise en ligne planifiée', `${seq(f)} ${JSON.stringify(r).slice(0, 300)}`);
    dit(d.description === DESC_VINTED, 'S1 le brouillon porte la description LUE chez Vinted', JSON.stringify(d.description)); }
  { const f = monter({ expire: ['lecture'], renouvelle: true }); const r = await republier(f);
    dit((f.j.ongletsCrees || []).length === 0 && ecr(f).length === 0 && r && r.accepte === false && r.code === 'session-vinted' && /recharge/i.test(String(r.raison || '')), 'S1 relecture 401 ⇒ AUCUN onglet Vinted ouvert par VRM, aucune écriture, `session-vinted` et le geste (recharger) dit', `${seq(f)} ${JSON.stringify(f.j.ongletsCrees)} ${JSON.stringify(r).slice(0, 200)}`); }

  console.log('S2 · session pas renouvelée : rien ne part, la vraie raison est dite');
  { const f = monter({ expire: ['lecture'], renouvelle: false }); const r = await republier(f); const t = String((r && r.raison) || '');
    dit(ecr(f).length === 0, 'S2 aucune écriture chez Vinted (ni brouillon ni suppression)', seq(f));
    dit(r && r.accepte === false && r.code === 'session-vinted', 'S2 code `session-vinted` (pas `description-absente`)', JSON.stringify(r));
    dit(/Session Vinted expirée/.test(t) && /recharge/i.test(t) && /Rien n'a été touché/.test(t) && sansGesteMain(t) && !/description/i.test(t), 'S2 la phrase : « Session Vinted expirée … recharge vinted.fr … Rien n’a été touché » ; jamais « Ouvre-la sur Vinted → Modifier », jamais « la description »', t);
    dit(f.vus.lecture <= 2, 'S2 relue au plus deux fois (la lecture, puis une après l’essai de renouvellement)', String(f.vus.lecture)); }

  console.log('S3 · relecture de forme incomplète : sa description reste');
  { const f = monter({ forme: true }); const r = await republier(f); const t = String((r && r.raison) || '');
    dit(r && r.code !== 'description-absente' && !/n'a pas de description|ne connaît pas la description/i.test(t), 'S3 une description rendue par Vinted n’est jamais dite « inconnue »', JSON.stringify(r).slice(0, 300)); }

  console.log('S4 · brouillon en 401 (la page renouvellerait si VRM ouvrait un onglet) : aucun onglet, rien supprimé');
  { const f = monter({ descRangee: 'Nickel, boîte', expire: ['brouillon'], renouvelle: true }); const r = await republier(f);
    dit(r && r.accepte === false && r.code === 'session-vinted' && !/S/.test(seq(f)) && f.vus.brouillon === 1 && (f.j.ongletsCrees || []).length === 0, 'S4 brouillon 401 ⇒ aucun onglet ouvert, le brouillon envoyé UNE fois, AUCUNE suppression, `session-vinted`', `${seq(f)} ${f.vus.brouillon} ${JSON.stringify(f.j.ongletsCrees)} ${JSON.stringify(r).slice(0, 200)}`); }

  console.log('S5 · brouillon en 401, session pas renouvelée : rien supprimé, pas un « refus »');
  { const f = monter({ descRangee: 'Nickel, boîte', expire: ['brouillon'], renouvelle: false }); const r = await republier(f); const t = String((r && r.raison) || '');
    dit(!/S/.test(seq(f)) && f.vus.brouillon === 1, 'S5 aucune suppression, le brouillon envoyé une seule fois', seq(f));
    dit(r && r.code === 'session-vinted' && /Session Vinted expirée/.test(t), 'S5 code `session-vinted`, la phrase dit la session', JSON.stringify(r).slice(0, 300));
    dit(!Object.keys(f.store).some((k) => /refus/i.test(k) && JSON.stringify(f.store[k] || '').includes('r9101')), 'S5 pas retenu comme « Vinted a déjà refusé ce brouillon »', Object.keys(f.store).filter((k) => /refus/i.test(k)).join(',')); }

  console.log('S6 · mise en ligne en 401');
  // 30 déc. (<session-attente-regle>, Julien : l'article ne reste jamais hors ligne à attendre un humain) : la mise en ligne en 401 n'est
  //    plus « finie à reprendre » — CE brouillon reste rangé et attend la session neuve de SA page (audit-repub-session-attente le rejoue).
  { const f = monter({ descRangee: 'Nickel, boîte', expire: ['completion'], renouvelle: true }); const r = await republier(f); const fin = await publierMaintenant(f); const j = (f.store.vrmRepubAttente || {})['9101'];
    dit(r && r.etape === 'attente' && f.vus.completion === 1 && !fin && j && j.draftId === '88001' && j.attendSession === true && (f.j.ongletsCrees || []).length === 0, 'S6 completion 401 ⇒ aucun onglet ouvert, envoyée UNE fois, CE brouillon gardé et la mise en ligne qui attend la session (jamais un humain)', `${seq(f)} ${JSON.stringify(f.j.ongletsCrees)} ${JSON.stringify(fin).slice(0, 200)} ${JSON.stringify(j && { d: j.draftId, s: j.attendSession })}`); }
  { const f = monter({ descRangee: 'Nickel, boîte', expire: ['completion'], renouvelle: false }); await republier(f); await publierMaintenant(f); await new Promise((o) => setTimeout(o, 150));
    const ret = (f.store.vrmRetours || []).filter((x) => x.cible === '9101' && x.issue === 'echec' && !x.resolu); const t = ret.map((x) => x.cause + ':' + x.phrase).join(',');
    await publierMaintenant(f);
    dit(ret.length === 1 && ret[0].cause === 'session_attend' && ret[0].phrase === 'change_supprimee_seul' && f.vus.completion === 1, 'S6 completion restée 401 ⇒ la session dite (« Recharge l’onglet Vinted : VRM reprend seul »), jamais « Vinted a refusé », rien de renvoyé tant qu’elle n’est pas neuve', `${t} completions=${f.vus.completion}`); }

  console.log('S7 · un 400 nommant un champ');
  { const f = monter({ descRangee: 'Nickel, boîte', brouillon: { status: 400, body: { code: 99, message: 'Validation error', errors: [{ field: 'size_id', value: 'La taille est obligatoire' }] } } }); const r = await republier(f); const t = String((r && r.raison) || '');
    dit(!/S/.test(seq(f)) && r && r.etape === 'echec' && /brouillon/i.test(t) && /taille|size/i.test(t), 'S7 400 ⇒ l’étape (le brouillon) et le champ (la taille) nommés, aucune suppression', `${seq(f)} ${t}`); }

  console.log('S8 · les mots du retour');
  { const f = monter(); const c = f.ctx;
    const mots = (code, extra = {}) => { const ret = c.echecRassurant('republier', Object.assign({ code }, extra)); const tx = c.VRM_UI ? c.VRM_UI.retour(ret) : null; return { ret, tx }; };
    const s1 = c.echecRassurant('republier', { code: 'session-vinted', etape: 'coffre' }), s2 = c.echecRassurant('republier', { code: 'description-absente' }), s3 = c.echecRassurant('republier', { code: 'plafond', reprise: Date.now() + 1800000 });
    dit(s1.cause === 'session_vinted' && s1.etat === 'intact', 'S8 `session-vinted` (étape datée : le coffre) ⇒ cause « session Vinted », rien n’a bougé', JSON.stringify(s1));
    dit(s2.cause === 'description' && s2.etat === 'intact', 'S8 `description-absente` ⇒ cause « description », jamais « refus »', JSON.stringify(s2));
    dit(s3.cause === 'plafond' && s3.phrase === 'intact_reprise' && Number(s3.vars.heure) > Date.now(), 'S8 la limite de VRM ⇒ « Limite de l’heure atteinte » + l’heure de reprise, jamais « le site a refusé »', JSON.stringify(s3));
    const ui = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-ui.js'), 'utf8');
    const m = /rt_c_session_vinted: \{ fr: "([^"]+)"/.exec(ui), m2 = /rt_c_description: \{ fr: "([^"]+)"/.exec(ui);
    dit(!!m && /Session Vinted expirée/.test(m[1]) && /recharge l’onglet Vinted/.test(m[1]) && !!m2 && /description/.test(m2[1]), 'S8 vrm-ui.js : « Session Vinted expirée : recharge l’onglet Vinted, puis relance. » (tout pays de Vinted) et la phrase de la description', m && m[1]);
    void mots; }

  console.log(`\n${ko ? '❌' : '✅'} republication et session de la page : ${ok} vérifications, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
