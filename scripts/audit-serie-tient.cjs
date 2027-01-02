#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UNE SÉRIE DE REPUBLICATION TIENT (<serie-tient-regle>, <session-recharge-regle>, <arret-net-regle>, 31 déc.)
//  Julien : « l'extension fait que de couper pendant les republications, c'est pas possible » ; sa photo de 18:59 : série à 2 sur 7,
//  l'onglet de travail voilé par VRM, « Recharge l'onglet Vinted : VRM reprend seul ».
//  On EXÉCUTE le vrai background.js face à un faux Vinted À ÉTAT, une série de 10 articles, et UNE coupure à chaque étape :
//  le fond tué (avant / après que Vinted ait reçu), la page rechargée (réponse perdue), le réseau, 500, l'onglet fermé, la session
//  expirée, 429, 403, un autre compte, l'ordinateur en veille, « Tout arrêter » puis « Reprendre », un article refusé.
//  Pour CHACUNE : la série va au bout SEULE (sauf arrêt voulu : un seul geste), 10 articles en ligne UNE fois, jamais deux annonces d'un
//  même article en ligne à la fois, jamais zéro à la fin, un seul brouillon, une seule suppression, une seule mise en ligne par article.
//  Données inventées. `--src <background.js>` : une autre copie (le code d'avant : rouge). `--prouve` : mutations. `--seul=<cas>`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (k) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const iS = process.argv.indexOf('--src');
const BG0 = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'interrompue-arrete': ["return atelierInterrompue(a, id, maintenant);", "{ a.etat = 'arretee'; a.finLe = maintenant; a.arret = { id, code: 'interrompue', raison: '' }; await chrome.storage.local.set({ [ATELIER_CLE]: a }); return { etat: 'interrompue' }; }"],
  'session-jamais': ['try { await chrome.tabs.reload(t.id); } catch (_) {', 'if (1) return false; try {} catch (_) {'],
  'brouillon-aveugle': ["if (rt.draftId) {", "if (false) {"],
  'verrou-reste': ["try { await leverVerrouRecreer('b' + job.draftId); } catch (_) {}   // 31 déc.", "// 31 déc."],
  'de-cote-arrete': ["!ARRETS_DE_SERIE.has(codeS) && (Number(a2.deCote)", "false && (Number(a2.deCote)"],
  'prevue-pour-toujours': ["if ((g[REPUB_ATTENTE] || {})[k]) continue;", 'continue;'],
  'refus-en-ligne-sans-fin': ["&& a.refusEnLigne < 2)", ')'],
  'photos-refaites': ['const dejaPh = await photosGardees(clePh, signePh);', 'const dejaPh = null;'],
  'retenue-prise-pour-pause': ["...(pz ? [] : ['vinted-pause', 'pause']), 'onglet',", "'onglet',"],
  'arretee-par-pause-reste': ["pret = !(await pauseVinted());   // <favoris", "pret = false;   // <favoris"],
  'favoris-coupent-l-article': ["  if (republieMaintenant()) return false;", "  if (false) return false;"],
  'eteindre-coupe-tout': ["  if (!v.actif) await rfNoter(String(uid), { quoi: 'eteint' });", "  if (!v.actif) await arreterToutPartout(null);"],
  'arret-pas-net': ["return debut <= at;", "return false;"],
  'arret-perd-le-job': ["if (n) plancher = 30000;\n          if (!seul) break;", "for (const k of Object.keys(await chrome.storage.local.get('x'))) void k; await modifierAttente((cur) => { for (const k of Object.keys(cur)) delete cur[k]; }); break;"],
};
const CIBLES = { 'retenue-prise-pour-pause': 'F2', 'arretee-par-pause-reste': 'F3', 'favoris-coupent-l-article': 'F4', 'eteindre-coupe-tout': 'F5 favoris automatiques éteints · photo', 'interrompue-arrete': 'avant Vinted · photo', 'session-jamais': 'expirée · photo', 'brouillon-aveugle': 'perdue · brouillon', 'verrou-reste': 'tué avant Vinted · mise', 'de-cote-arrete': 'P1', 'prevue-pour-toujours': 'Q1', 'refus-en-ligne-sans-fin': 'P3', 'arret-pas-net': 'R1', 'arret-perd-le-job': 'arrêter » · attente', 'photos-refaites': 'avant Vinted · photo' };
if (process.argv.includes('--prouve')) {
  let rates = 0; const src = fs.readFileSync(BG0, 'utf8');
  for (const [m, [a, b]] of Object.entries(MUTATIONS)) {   // chaque mutation : seulement les cas qui la jugent (`CIBLES`)
    if (!src.includes(a)) { console.log('❌ mutation introuvable : ' + m); rates++; continue; }
    const f = path.join(os.tmpdir(), `bg-serie-${m}-${process.pid}.js`); fs.writeFileSync(f, src.replace(a, () => b));
    let rouge = false; try { execFileSync(process.execPath, [__filename, '--src', f, '--seul=' + CIBLES[m]], { stdio: 'pipe', timeout: 900000 }); } catch (e) { rouge = e.status === 1; } fs.unlinkSync(f);
    console.log(`${rouge ? '✅' : '❌'} mutation ${m}${rouge ? ' ⇒ rouge' : ' PAS attrapée'}`); if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 900) : '')); } };
const N = Number(arg('n')) || 10, UID = '111', AUTRE = '222';
const IDS = Array.from({ length: N }, (_, i) => String(9101 + i));
const photo = (i, k) => `https://images1.vinted.net/t/0${k}_0121e_test${String.fromCharCode(65 + i)}AAA000${k}/f800/${k}.jpeg`;
const item = (id) => ({ id: Number(id), user_id: Number(UID), title: 'Article test ' + id, description: 'Très bon état, peu porté', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, is_draft: false, is_closed: false, is_hidden: false, is_reserved: false,
  photos: [1, 2, 3].map((k) => ({ id: Number(id) * 10 + k, orientation: 0, url: photo(Number(id) - 9101, k), full_size_url: photo(Number(id) - 9101, k) })) });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function monde() {
  const m = { dec: 0, lignes: { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: {} }, vinted_item_details: {}, vrm_vinted_modele: {} }, pas: [], pire: '', fermes: 0, compte: UID, nJeton: 1, rechargements: 0,
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111-shop', status: 'complete', active: true, windowId: 1 }],
    v: { anciennes: {}, brouillons: {}, nPhoto: 500, nDraft: 88000, crees: {}, suppr: {}, publ: {} } };
  IDS.forEach((id, i) => { m.v.anciennes[id] = 'en-ligne'; m.lignes.main.vinted_annonce_numeros[id] = { numero: String(400 + i) };
    m.lignes[`coffre_${UID}_${id}`] = { id, uid: UID, title: 'Article test ' + id, price: 60, desc: 'Très bon état, peu porté', photos: [1, 2, 3].map((k) => photo(i, k)) };
    m.lignes.vrm_vinted_modele[id] = { corps: JSON.stringify({ item: item(id) }), at: new Date().toISOString(), uid: UID }; });
  const jeton = (uid, n) => `${b64({ alg: 'HS256' })}.${b64({ account_id: Number(uid), exp: Math.floor((Date.now() + m.dec + 2 * 3600000) / 1000), n })}.s${n}`;
  m.neuf = () => { m.jeton = jeton(m.compte, ++m.nJeton); m.expire = false; }; m.neuf();
  m.store = { __repubRequetes: true, vrmAtelierRepub: { v: 1, uid: UID, ids: IDS.slice(), i: 0, espacement: { mode: 'fixe', min: 1, max: 1 }, photo: null, options: { photos: false, titre: null, prix: null, cloud: true, publier: true, delai: 2 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 1000, paires: {}, noms: {} } };
  return m;
}
const enLigne = (m, id) => (m.v.anciennes[id] === 'en-ligne' ? 1 : 0) + Object.values(m.v.brouillons).filter((b) => b.de === id && b.etat === 'en-ligne').length;
// Les étapes telles que Vinted les voit.
const ETAPE = (e) => (e.methode === 'POST' ? (/\/attributes$/.test(e.chemin) ? 'attributs' : /\/api\/v2\/photos$/.test(e.chemin) ? 'photo' : /\/drafts$/.test(e.chemin) ? 'brouillon' : /\/delete$/.test(e.chemin) ? 'suppression' : /\/completion$/.test(e.chemin) ? 'mise-en-ligne' : '') : /\/item_upload\/items\/9\d+$/.test(e.chemin) ? 'lecture' : /\/wardrobe\//.test(e.chemin) ? 'dressing' : 'autre');
function appliquer(m, e) {
  const v = m.v, t = ETAPE(e);
  let x;
  if (t === 'attributs') return { status: 200, body: { attributes: [] } };
  if (t === 'photo') return { status: 200, body: { id: ++v.nPhoto, orientation: 0, ai_detected: false } };
  if (t === 'brouillon') { const d = JSON.parse(e.corps).draft, de = String(d.title).slice(13), id = ++v.nDraft; v.brouillons[id] = { de, etat: 'brouillon', photos: (d.assigned_photos || []).map((p) => p.id) }; v.crees[de] = (v.crees[de] || 0) + 1; return { status: 200, body: { draft: { id } } }; }
  if (t === 'suppression') { const id = /items\/(\d+)\/delete/.exec(e.chemin)[1]; if (v.anciennes[id] !== 'en-ligne') return { status: 404, body: {} }; v.anciennes[id] = 'partie'; v.suppr[id] = (v.suppr[id] || 0) + 1; return { status: 200, body: { code: 0 } }; }
  if (t === 'mise-en-ligne') { const id = /drafts\/(\d+)\/completion/.exec(e.chemin)[1], b = v.brouillons[id]; if (!b) return { status: 404, body: {} }; if (b.etat === 'en-ligne') return { status: 400, body: { message: 'déjà' } }; b.etat = 'en-ligne'; v.publ[b.de] = (v.publ[b.de] || 0) + 1; for (const i of IDS) if (enLigne(m, i) > 1) m.pire = 'deux en ligne : ' + i; return { status: 200, body: { item: { id: Number(id) } } }; }
  if ((x = /\/item_upload\/items\/(\d+)$/.exec(e.chemin))) { if (v.anciennes[x[1]] === 'en-ligne') return { status: 200, body: { item: item(x[1]) } }; const b = v.brouillons[x[1]]; return b ? { status: 200, body: { item: Object.assign(item(b.de), { id: Number(x[1]), is_draft: b.etat !== 'en-ligne', photos: b.photos.map((p) => ({ id: p, orientation: 0 })) }) } } : { status: 404, body: {} }; }
  if (t === 'dressing') { const l = [...Object.entries(v.brouillons).map(([id, b]) => ({ id: Number(id), title: 'Article test ' + b.de, is_draft: b.etat !== 'en-ligne', is_closed: false, is_hidden: false, price: { amount: '60.0', currency_code: 'EUR' }, url: 'https://www.vinted.fr/items/' + id, photos: b.photos.slice(0, 1).map((p) => ({ id: p })) })).reverse(), ...IDS.filter((i) => v.anciennes[i] === 'en-ligne').map((i) => ({ id: Number(i), title: 'Article test ' + i, is_draft: false, is_closed: false, is_hidden: false, price: { amount: '60.0', currency_code: 'EUR' }, url: 'https://www.vinted.fr/items/' + i, photos: [{ id: Number(i) * 10 + 1 }] }))]; return { status: 200, body: { items: l.slice(0, 20), pagination: { total_entries: l.length } } }; }
  return { status: 404, body: {} };
}
const BLOQUE = () => new Promise(() => {});
// Un fond neuf sur le même monde (Chrome qui relance le service worker, ⟳, navigateur rouvert).
function fond(m) {
  let mort = false; m.store.__repubRequetes = true;   // chaque fond neuf : le chemin par défaut (les requêtes de la page), jamais le formulaire de réserve du banc
  const f = faireFond({ src: BG0, lignes: m.lignes, connecte: UID, store: m.store, onglets: m.onglets, cdn: () => ({ status: 200 }), comptes: [{ vinted_user_id: UID, login: 'shop_banc', domain: 'www.vinted.fr' }],
    lectureKO: () => !!m.baseMuette, ecritureKO: () => !!m.baseMuette,
    vinted: async (e) => {
      const t = ETAPE(e), id = (/items\/(9\d+)/.exec(e.chemin) || [])[1] || '';
      m.pas.push({ t: t === 'autre' ? e.chemin.slice(0, 60) : t, id, at: Date.now() + m.dec, methode: e.methode });
      if (m.expire) return { status: 401, body: { code: 100, message_code: 'invalid_authentication_token' } };
      if (m.coup) { const r = await m.coup(t, e, m); if (r !== undefined) return r; }
      return appliquer(m, e);
    } });
  m.tuer = () => { mort = true; };
  f.vif = () => !mort;
  const c = f.ctx;
  c.__dec = () => m.dec;
  vm.runInContext('{ const D0 = Date; const D = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + __dec()); } static now() { return D0.now() + __dec(); } }; globalThis.Date = D; }', c);
  c.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-page-banc-0123456789' } : null), scripts: [] };
  c.getCookie = async (dom, nom) => (nom === 'access_token_web' && dom === 'www.vinted.fr' ? m.cookieParti ? null : m.jeton : null);
  c.activeUidForDomain = async (dom) => (dom === 'www.vinted.fr' && !m.cookieParti ? m.compte : null); c.activeAccountId = c.activeUidForDomain;
  c.compteDuPays = async (h) => (/vinted\.fr$/.test(String(h)) && !m.cookieParti ? m.compte : null);
  c.chrome.tabs.reload = async (id) => { m.rechargements++; m.rechargesQui = (m.rechargesQui || []).concat(id); if (m.renouvelle !== false) { m.cookieParti = false; m.neuf(); } };
  const es = c.chrome.scripting.executeScript;
  c.chrome.scripting.executeScript = async (o) => { if (!m.onglets.length) throw new Error('No tab with id: 7'); return es(o); };
  c.atelierVerifAvantSuite = async () => null;
  // Le fond tué : plus rien de ce qu'il fait n'a d'effet (son stockage et ses requêtes restent suspendus).
  const st = c.chrome.storage.local, get = st.get, set = st.set, fe = c.fetch;
  st.get = (...a) => (mort ? BLOQUE() : get.apply(st, a)); st.set = (...a) => (mort ? BLOQUE() : set.apply(st, a)); c.fetch = (...a) => (mort ? BLOQUE() : fe(...a));
  return f;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const avec = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), wait(ms)]);
// Une alarme toutes les 30 s (virtuelles) : les tours de la série et des mises en ligne ; le fond mort est remplacé au réveil suivant.
async function derouler(m, { minutes = 240, geste } = {}) {
  let f = fond(m); await wait(5);
  for (let t = 0; t < minutes * 2; t++) {
    if (!f.vif()) { f = fond(m); await wait(5); }
    if (geste) await geste(f, m, t);
    const vie = () => (f.vif() ? null : 'mort');
    const course = async (p) => { let fini = false; Promise.resolve(p).then(() => { fini = true; }, () => { fini = true; }); for (let k = 0; k < 4000 && !fini && !vie(); k++) await wait(2); };
    await course(f.ctx.atelierRepubTick()); if (f.vif()) await course(f.ctx.miseEnLigneTick());
    m.dec += 30000;
    const a = m.store.vrmAtelierRepub, att = Object.keys(m.store.vrmRepubAttente || {}).length;
    if (a && a.etat !== 'cours' && !att && !(m.encore && m.encore())) break;
  }
  return f;
}
function verdict(m, { deCote = [] } = {}) {
  const v = m.v, a = m.store.vrmAtelierRepub, pb = [];
  for (const id of IDS) {
    const n = enLigne(m, id), c = v.crees[id] || 0, s = v.suppr[id] || 0, p = v.publ[id] || 0;
    if (deCote.includes(id)) { if (n !== 1) pb.push(`${id} en ligne ${n}`); continue; }
    if (n !== 1 || c !== 1 || s !== 1 || p !== 1) pb.push(`${id} en ligne ${n} · brouillons ${c} · suppressions ${s} · publiés ${p} · ${JSON.stringify((a.paires || {})[id] || {}).slice(0, 220)}`);
  }
  if (m.pire) pb.push(m.pire);
  return { ok: !pb.length && a.etat === 'finie', pb: `${a.etat} ${a.i}/${N} ${JSON.stringify(a.arret || '')} ${pb.slice(0, 2).join(' | ')}` };
}
// Une coupure, UNE fois, au 3ᵉ article, à l'étape `quand` (la 2ᵉ photo pour « photo »).
const uneFois = (quand, faire) => { let vu = 0, n = 0, fait = false; return (t, e, m) => { if (fait || t !== quand) return undefined; if (t === 'photo') { vu++; if (vu < 3 * 2 + 2) return undefined; } else { n++; if (n < (t === 'dressing' ? 1 : 3)) return undefined; } fait = true; m.coupe = true; return faire(t, e, m); }; };
const PERDUE = async () => { throw new TypeError('Failed to fetch'); };
const ETAPES = ['lecture', 'attributs', 'photo', 'brouillon', 'suppression', 'mise-en-ligne'];
const COUPS = {
  'fond tué avant Vinted': (t, e, m) => { m.tuer(); return BLOQUE(); },
  'fond tué après Vinted': (t, e, m) => { appliquer(m, e); m.tuer(); return BLOQUE(); },
  'réseau coupé': () => PERDUE(),
  'page rechargée, réponse perdue': (t, e, m) => { appliquer(m, e); return PERDUE(); },
  'Vinted 500': () => ({ status: 500, body: {} }),
  'session expirée': (t, e, m) => { m.expire = true; return { status: 401, body: { code: 100, message_code: 'invalid_authentication_token' } }; },
  '429': () => ({ status: 429, body: {}, headers: { 'retry-after': '60' } }),
  'onglet fermé 12 min': (t, e, m) => { const g = m.onglets.splice(0); m.rouvre = Date.now() + m.dec + 12 * 60000; m.garde = g; return PERDUE(); },
};
(async () => {
  const seul = arg('seul');
  const cas = async (nom, fn) => { if (seul && !nom.includes(seul)) return; const t0 = Date.now(); try { await fn(nom); } catch (e) { dit(false, nom, e && e.stack); } if (seul) console.log('    ' + (Date.now() - t0) + ' ms'); };
  await cas('T0 sans coupure', async (nom) => { const m = monde(); await derouler(m); if (process.env.VOIR) console.log(JSON.stringify(Object.fromEntries(Object.entries(m.store).filter(([k]) => /igie|orme/.test(k)))).slice(0, 1500)); const r = verdict(m); dit(r.ok, `${nom} : 10 articles republiés, une fois chacun`, r.pb); });
  for (const [k, faire] of Object.entries(COUPS)) for (const e of ETAPES) await cas(`C ${k} · ${e}`, async (nom) => {
    const m = monde(); m.coup = uneFois(e, faire);
    await derouler(m, { minutes: 420, geste: (f) => { if (m.rouvre && Date.now() + m.dec > m.rouvre && !m.onglets.length) { m.onglets.push(...m.garde); m.rouvre = 0; } } });
    const r = verdict(m);
    dit(m.coupe && r.ok, `${nom} : reprise seule, 10 en ligne une fois chacun`, (m.coupe ? '' : 'PAS COUPÉ ') + r.pb);
    if (e === 'photo' && /^fond tué/.test(k)) dit(m.pas.filter((p) => p.t === 'photo').length <= 3 * N + 1, `${nom} : les photos déjà envoyées ne le sont pas deux fois`, m.pas.filter((p) => p.t === 'photo').length);
    if (k === 'session expirée') dit(m.rechargements === 1 && !m.pire, `${nom} : VRM a rechargé SON onglet une fois, sans rien demander`, m.rechargements);
  });
  await cas('S1 cookie de session disparu (2 h)', async (nom) => { const m = monde(); m.coup = uneFois('suppression', (t, e, mm) => { const r = appliquer(mm, e); mm.cookieParti = true; return r; }); await derouler(m); const r = verdict(m); dit(m.coupe && r.ok, `${nom} : renouvelé par le rechargement, série finie`, r.pb); });
  await cas('S2 Vinted veut une connexion', async (nom) => {
    const m = monde(); m.renouvelle = false; m.coup = uneFois('mise-en-ligne', (t, e, mm) => { mm.expire = true; return { status: 401, body: {} }; });
    let dite = false; m.encore = () => m.expire;
    await derouler(m, { minutes: 300, geste: (f, mm, t) => { const p = Object.values(mm.store.vrmAtelierRepub.paires || {}).some((x) => x && x.sessionToi === true); if (p) dite = true; if (t === 300) { mm.neuf(); } } });
    const r = verdict(m); dit(dite && m.rechargements <= 3 && r.ok, `${nom} : 3 rechargements au plus, « Connecte-toi » dit, repart seule à la connexion`, `${m.rechargements} ${dite} ${r.pb}`); });
  await cas('V1 ordinateur en veille 5 h', async (nom) => { const m = monde(); await derouler(m, { minutes: 700, geste: (f, mm, t) => { if (t === 12) { mm.tuer(); mm.dec += 5 * 3600000; } } }); const r = verdict(m); dit(r.ok, `${nom} : repart au réveil`, r.pb); });
  await cas('B1 base VRM muette 20 min', async (nom) => { const m = monde(); await derouler(m, { minutes: 420, geste: (f, mm, t) => { mm.baseMuette = t > 8 && t < 48; } }); const r = verdict(m); dit(r.ok, `${nom} : la série attend et finit`, r.pb); });
  await cas('A1 autre compte 30 min', async (nom) => { const m = monde(); let horsCompte = 0; m.encore = () => m.compte === AUTRE;
    await derouler(m, { minutes: 420, geste: (f, mm, t) => { if (t === 10) { mm.compte = AUTRE; mm.neuf(); mm.n0 = mm.pas.length; } if (t === 70) { horsCompte = mm.pas.length - mm.n0; mm.compte = UID; mm.neuf(); } } });
    const r = verdict(m); dit(r.ok && horsCompte === 0, `${nom} : AUCUNE requête sur l’autre compte, repart seule au retour du compte`, horsCompte + ' ' + r.pb); });
  await cas('Q1 mise en ligne finie pendant l’article suivant, fond arrêté avant de la noter', async (nom) => {
    const m = monde(); let fige = false;
    // La note de l'atelier (`atelierApresMiseEnLigne`) n'arrive jamais pour le 1ᵉʳ article : c'est exactement ce que laisse un fond arrêté à ce moment.
    await derouler(m, { minutes: 420, geste: (f) => { if (!fige) { const vrai = f.ctx.atelierApresMiseEnLigne; f.ctx.atelierApresMiseEnLigne = async (j, r) => { if (String(j.id) === '9101') { fige = true; return; } return vrai(j, r); }; } } });
    const r = verdict(m); dit(fige && r.ok && m.store.vrmAtelierRepub.paires['9101'].etape === 'fait', `${nom} : rattrapée, la série se dit finie`, r.pb + JSON.stringify(m.store.vrmAtelierRepub.paires['9101'])); });
  await cas('P1 un article refusé', async (nom) => { const m = monde(); m.coup = (t, e) => (t === 'brouillon' && /Article test 9103/.test(String(e.corps)) ? { status: 400, body: { errors: [{ field: 'title', value: 'non' }] } } : undefined);
    await derouler(m, { minutes: 420 }); const r = verdict(m, { deCote: ['9103'] }), p = m.store.vrmAtelierRepub.paires['9103'] || {}; dit(r.ok && p.etape === 'arret' && p.deCote === true && m.v.anciennes['9103'] === 'en-ligne', `${nom} : mis de côté, resté en ligne, les 9 autres finis`, r.pb + JSON.stringify(p)); });
  await cas('P2 trois refus de suite', async (nom) => { const m = monde(); m.coup = (t) => (t === 'brouillon' ? { status: 400, body: { errors: [{ field: 'title', value: 'non' }] } } : undefined); await derouler(m, { minutes: 420 }); const a = m.store.vrmAtelierRepub; dit(a.etat === 'arretee' && m.pas.filter((p) => p.t === 'brouillon').length === 3 && IDS.every((i) => m.v.anciennes[i] === 'en-ligne'), `${nom} : la série s’arrête, rien de supprimé`, a.etat + m.pas.filter((p) => p.t === 'brouillon').length); });
  await cas('P3 mises en ligne refusées', async (nom) => { const m = monde(); m.coup = (t) => (t === 'mise-en-ligne' ? { status: 422, body: { code: 99, message: 'non' } } : undefined); await derouler(m, { minutes: 420 }); const a = m.store.vrmAtelierRepub, hors = IDS.filter((i) => enLigne(m, i) === 0); dit(a.etat === 'arretee' && hors.length <= 3 && !m.pire && m.pas.filter((p) => p.t === 'suppression').length <= 3, `${nom} : aucune annonce de plus n’est retirée après le premier refus, puis la série s’arrête`, a.etat + ' ' + hors.join()); });
  // <favoris-et-republier-regle> 2 janv. (Julien : 11 articles, 0 republié) : SES favoris automatiques tournent PENDANT la série. VRM leur réservait Vinted
  //    et prenait sa propre retenue pour une pause de Vinted : « vinted-pause », série arrêtée à 0 sur 11.
  const favActifs = (m) => { const t = Date.now() + m.dec; m.store.vrmFavorisCarte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: t - 60000, majAt: t, total: 20, sel: [], items: [], attente: null, prochain: t + 30000, enCours: null, fin: null }; };
  await cas('F1 favoris automatiques allumés pendant toute la série', async (nom) => { const m = monde(); await derouler(m, { minutes: 420, geste: (f, mm) => { f.ctx.tickFavorisCarte = async () => {}; favActifs(mm); } }); const r = verdict(m); dit(r.ok, `${nom} : 10 articles en ligne, la série ne s’arrête pas`, r.pb); });
  await cas('F2 un favori en vol au milieu d’un article', async (nom) => { const m = monde(); let n = 0;
    await derouler(m, { minutes: 420, geste: (f, mm, t) => { if ((mm.store.vrmAtelierRepub || {}).etat === 'arretee') mm.arretVu = (mm.store.vrmAtelierRepub.arret || {}).code || 'oui'; m.coup = (e) => { if (e === 'photo' && ++n === 8) { vm.runInContext("globalThis.__b = { jeton: 'x', debut: Date.now(), ok: Date.now() }; _bailsFavori.add(__b)", f.ctx); mm.finBail = t + 3; } return undefined; }; if (mm.finBail && t >= mm.finBail) { vm.runInContext('_bailsFavori.clear()', f.ctx); mm.finBail = 0; mm.coupe = true; } } });
    const r = verdict(m); dit(m.coupe && r.ok && !m.arretVu, `${nom} : l’article attend son tour, la série ne s’arrête jamais et finit`, r.pb || m.arretVu); });
  await cas('F3 série déjà arrêtée par ce défaut (0 sur 10)', async (nom) => { const m = monde(); const a = m.store.vrmAtelierRepub, t = Date.now(); Object.assign(a, { etat: 'arretee', finLe: t - 60000, arret: { id: IDS[0], code: 'vinted-pause', raison: '' }, paires: { [IDS[0]]: { etape: 'arret', at: t - 60000, code: 'vinted-pause', derniere: 'coffre' } } });
    m.encore = () => Date.now() + m.dec < t + 5 * 60000; await derouler(m, { minutes: 420 }); const r = verdict(m); dit(r.ok, `${nom} : elle repart seule et finit`, r.pb); });
  await cas('F4 le favori suivant attend l’article en main', async (nom) => { const m = monde(); const f = fond(m); await wait(5); favActifs(m); m.store.vrmFavorisCarte.prochain = 1;
    const sas = await vm.runInContext('sasFavorisActif()', f.ctx), pendant = await vm.runInContext('avecTemoinRepub(async () => { const s = await sasFavorisActif(); await tickFavorisCarte(); return s; })', f.ctx), st = m.store.vrmFavorisCarte;
    dit(sas === true && pendant === false && st.apresRepub > 0 && st.actif === true && !st.attente && m.pas.length === 0, `${nom} : rien ne part des favoris, l’article garde Vinted, et c’est dit`, JSON.stringify([sas, pendant, st.apresRepub, st.attente, m.pas.length])); });
  // 2 janv. (Julien : « j'ai arrêté les messages de favoris en automatique et ça a coupé les republications, je crois ») : ÉTEINDRE, mettre en pause
  //    ou rallumer l'envoi automatique, à chaque étape d'un article, ne touche ni la série, ni « Tout arrêter », ni la file.
  for (const e of [...ETAPES, 'attente']) await cas(`F5 favoris automatiques éteints · ${e}`, async (nom) => { const m = monde(); let f0 = null, n = 0, codes = [];
    const eteindre = async () => { m.coupe = true; const C = f0.ctx; let actif = true;
      C.ongletCarte = () => ({ id: 7 }); C.compteVintedDeLOnglet = async () => ({ uid: UID, tab: { id: 7 } });
      C.apiFavorisCarte = async (u, q, c) => { if (q === 'auto_regler') actif = c.reglages.actif; n++; return { ok: true, json: { vue: { auto: { reglages: { actif } } } } }; };
      const de = { tab: { id: 7, url: 'https://www.vinted.fr/' } }, r = [await C.favorisAutoCarte({ actif: false }, de), await C.agentFavorisGeste({ quoi: 'pause' }, de), await C.distFavorisPilote(UID, 'relire'), await C.agentFavorisGeste({ quoi: 'reprendre' }, de), await C.favorisAutoCarte({ actif: false }, de)];
      codes = r.map((x) => (x.ok === true || x.etat === 'fait' ? 'ok' : x.code)); };
    if (e !== 'attente') m.coup = uneFois(e, async (t, req, mm) => { await eteindre(); return appliquer(mm, req); });
    await derouler(m, { minutes: 420, geste: async (f, mm) => { f0 = f; if (e === 'attente' && !m.coupe && Object.keys(mm.store.vrmRepubAttente || {}).length) await eteindre(); } });
    const r = verdict(m); dit(m.coupe && n >= 4 && codes.every((x) => x === 'ok') && r.ok && !(m.store.vrmToutArrete || {}).on && !(m.store.vrmFile || {}).pause, `${nom} : la série va au bout, rien d’autre n’est arrêté`, JSON.stringify(codes) + r.pb); });
  // <tableau-bord-regle> 2 janv. (Julien : « on pouvait plus reprendre les republications ») : la série reste « en cours » sans avancer (file en
  //    pause) ; SON « Relancer » du tableau de bord la fait repartir et finir. Et rien ne part avant ce toucher.
  await cas('M1 série muette, file en pause 3 h', async (nom) => { const m = monde(); let avant = -1, apres = -1, rep = null;
    await derouler(m, { minutes: 700, geste: async (f, mm, t) => { if (t === 14) await f.ctx.fileGeste({ quoi: 'pause' }); if (t === 60) avant = mm.pas.length; if (t === 374) { apres = mm.pas.length; rep = await f.ctx.serieRepartir({ confirme: true }); } } });
    const r = verdict(m); dit(avant >= 0 && apres === avant && rep && rep.ok && r.ok, `${nom} : rien ne part pendant la pause, « Relancer » la fait finir, 10 en ligne une fois chacun`, JSON.stringify([avant, apres, rep]) + r.pb); });
  // « TOUT ARRÊTER » pendant chaque étape : la requête en vol finit, plus AUCUNE autre ; puis « Reprendre » ⇒ la série finit.
  for (const e of [...ETAPES, 'attente']) await cas(`R1 « Tout arrêter » · ${e}`, async (nom) => {
    const m = monde(); let f0 = null, apres = -1, repris = false, zero = null;
    const arreter = async () => { m.coupe = true; await f0.ctx.arreterToutPartout(null); apres = m.pas.length; m.arretT = Date.now() + m.dec; };
    if (e !== 'attente') m.coup = uneFois(e, async (t, req, mm) => { await arreter(); return appliquer(mm, req); });
    m.encore = () => !repris;
    await derouler(m, { minutes: 420, geste: async (f, mm, t) => { f0 = f; if (e === 'attente' && !m.coupe && Object.keys(mm.store.vrmRepubAttente || {}).length) await arreter();
      if (m.coupe && !repris && Date.now() + mm.dec - m.arretT > 40 * 60000) { zero = mm.pas.length - apres; repris = true; await f.ctx.poserToutArrete(false); await wait(30); } } });
    const r = verdict(m); dit(m.coupe && zero === 0 && r.ok, `${nom} : 0 requête en 40 min, « Reprendre » finit la série`, `apres=${zero} ${JSON.stringify(m.pas.slice(apres, apres + 3).map((x) => [x.t, x.id, x.at - m.arretT]))} ` + r.pb); });
  await cas('R2 « Remettre en ligne » pendant « Tout arrêter »', async (nom) => { const m = monde(); let fait = null; m.encore = () => false;
    await derouler(m, { minutes: 60, geste: async (f, mm) => { const k = Object.keys(mm.store.vrmRepubAttente || {})[0]; if (k && !fait) { await f.ctx.arreterToutPartout(null); await f.ctx.miseEnLigneTick(); const tenu = mm.v.publ[k] || 0; fait = { k, tenu, r: typeof f.ctx.remettreEnLigne === 'function' ? await f.ctx.remettreEnLigne({ id: k, confirme: true }) : null }; for (let i = 0; i < 4000 && !mm.v.publ[k]; i++) { await wait(5); mm.dec += 1000; } fait.publ = mm.v.publ[k] || 0; } } });
    dit(fait && fait.tenu === 0 && fait.publ === 1 && enLigne(m, fait.k) === 1, `${nom} : CET article seul remis en ligne, sur son toucher`, JSON.stringify(fait)); });
  console.log(ko ? `\n❌ audit-serie-tient : ${ok} ✅, ${ko} ❌` : `\n✅ audit-serie-tient : ${ok} vert(s)`); process.exit(ko ? 1 : 0);
})();
