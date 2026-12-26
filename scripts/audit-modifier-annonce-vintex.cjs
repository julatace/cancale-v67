#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  MODIFIER UNE ANNONCE « COMME VINTEX » PAR LES REQUÊTES DE LA PAGE (ext. 5.569, `modifannonce`)
//
//  Julien, 7 déc. : « tu fais tout pareil », « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire ». Observé chez
//  lui (VRM Observateur, onglet vinted.fr, tout depuis la PAGE) : GET item_upload/items/{id} → POST item_upload/attributes
//  {attributes:[{code:"category", value:[catalog_id]}]} → (saisie) GET item_upload/items/{id} → PUT item_upload/items/{id}
//  {item:{…20 champs…}, parcel:null, push_up:false, upload_session_id}. On EXÉCUTE le vrai background.js (_fond-vm.cjs) :
//   M1  l'ordre de Vintex, tout depuis la page (origine « page », cookies, aucun Authorization), aucun clic
//   M2  le corps : les clés de Vintex, `price` en texte, parcel null, push_up false, upload_session_id = temp_uuid ; bâti sur
//       l'annonce RELUE (étape 3), pas sur la première lecture ; les champs qu'il n'a pas changés = ceux de Vinted
//   M3  « fait » seulement RELU ; Vinted montre autre chose ⇒ « écart », jamais « fait »
//   M4  le prix a changé chez Vinted depuis qu'il l'a vu ⇒ aucun PUT
//   M5  PUT refusé (403) ⇒ « échec », pause posée, la suivante n'envoie rien
//   M6  la liste blanche : `vintedPageModif` refuse supprimer, masquer, créer, une autre méthode — rien ne part ; `vintedPage`
//       refuse toujours toute écriture (toutinterface)
//   M7  `vrmModifChemin: 'interface'` ⇒ pas de requête d'écriture fabriquée : le formulaire (réserve)
//   M8  sans onglet vinted.fr du compte ⇒ rien ne part ; sans jeton de la page ⇒ aucun PUT
//   M9  sans confirmation ⇒ rien ; un prix sans billet de la garde ⇒ aucun PUT
//   M10 la baisse de prix en série (`baisserPrixVinted`) suit la même séquence par défaut
//   M11 taille : seulement une taille de la grille que Vinted a rendue (réponse des attributs) ; hors grille ⇒ aucun PUT ;
//       la grille est publiée pour l'app (`vinted_tailles_{cat}`)
//   M12 forme pas reconnue (pas de catégorie) ⇒ aucune écriture par requête ; la baisse prend le formulaire (réserve)
//   M13 la file « À distance » : `modifier` exige SA confirmation et un prix vu ; exécutée par `modifierAnnonceVinted`
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--prouve` : chaque mutation doit rougir.
//  Données inventées (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'jeton-fond-dabord': ["        const differe = !!(csrf && RE_J.test(String(csrfFond || '')) && String(csrfFond) !== csrf);\n        if (!csrf && RE_J.test(String(csrfFond || ''))) { csrf = String(csrfFond); source = 'entete'; }\n        // </jeton-page-modif-regle>", "        const differe = false; if (RE_J.test(String(csrfFond || ''))) { csrf = String(csrfFond); source = 'entete'; }\n        // </jeton-page-modif-regle>"],
  // Les DEUX portes (le fond ET la page, défense en profondeur) ouvertes : une seule ouverte ne suffit pas à rougir.
  'porte-ouverte': [["function ecritureModifPermise(methode, adresse) { const m = String(methode || '').toUpperCase(), a = String(adresse || ''); return ECRITURES_MODIF.some((e) => e.m === m && e.re.test(a)); }", "function ecritureModifPermise(methode, adresse) { return true; }"],
    ["if (!permis) return { status: 0, ok: false, json: null, refuseePage: true, origine };", ""]],
  'corps-premiere-lecture': ["const b = corpsModifPage(it2, id, ch, uuid,", "const b = corpsModifPage(it1, id, ch, uuid,"],
  'sans-relecture-prix': ["if (o.prixAvantC != null && lue2 && !lue2.autreDevise && Math.round(lue2.prix * 100) !== Number(o.prixAvantC))", "if (false)"],
  'fait-sans-relu': ["if (m.ecarts.length) { noterDiag('modif_page_ecart');", "if (false) {"],
  'sans-attributs': ["  const ra = await vintedPageModif(acc, 'POST', '/api/v2/item_upload/attributes', { attributes: [{ code: 'category', value: [Number(ch.categorie || it1.catalog_id)] }] }, { timeoutMs: 20000, itemId: id, sorte: sorteModif, num: o.num });", "  const ra = { ok: true, json: null };"],
  'taille-devinee': ["if (grille !== undefined && !(Array.isArray(grille) && grille.some((o) => o && Number(o.id) === c.taille))) return { refus: 'taille' };", ""],
  'sans-billet': ["if (b.apres.prix != null && !ticketGardeValide(o.garde, 'vinted', Math.round(b.apres.prix * 100)))", "if (false)"],
  'chemin-ignore': ["async function cheminModif() { try { const v = (await chrome.storage.local.get('vrmModifChemin')).vrmModifChemin; return v === 'interface' ? 'interface' : 'requetes'; } catch (_) { return 'requetes'; } }", "async function cheminModif() { return 'requetes'; }"],
  'sans-confirmation': ["if (msg.confirme !== true) return { accepte: false, code: 'confirmation', raison: 'modifier une annonce sur Vinted demande ta confirmation — rien n’est parti' };", ""],
  'push-up': ["return { corps: { item, parcel: null, push_up: false, upload_session_id: tu }", "return { corps: { item, parcel: null, push_up: true, upload_session_id: tu }"],
  'sans-jeton-part': ["if (!csrf) return { status: 0, ok: false, json: null, sansJeton: true, origine };\n        let anon = '';\n        try { const mm = typeof document !== 'undefined' && /(?:^|;\\s*)anon_id=([^;]+)/.exec(document.cookie || ''); anon = mm ? decodeURIComponent(mm[1]) : ''; } catch (_) {}\n        const h = { accept: ['application/json', 'text/plain', '*' + '/' + '*'].join(', '), 'content-type': 'application/json', 'x-csrf-token': csrf };\n        if (anon) h['x-anon-id'] = anon;\n        try {\n          const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;\n          const t = ctl ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, delai || 30000) : null;\n          const r = await fetch(adr, { method: m,", "let anon = '';\n        try { const mm = typeof document !== 'undefined' && /(?:^|;\\s*)anon_id=([^;]+)/.exec(document.cookie || ''); anon = mm ? decodeURIComponent(mm[1]) : ''; } catch (_) {}\n        const h = { accept: ['application/json', 'text/plain', '*' + '/' + '*'].join(', '), 'content-type': 'application/json', 'x-csrf-token': csrf };\n        if (anon) h['x-anon-id'] = anon;\n        try {\n          const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;\n          const t = ctl ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, delai || 30000) : null;\n          const r = await fetch(adr, { method: m,"],
  // (#1843) les écritures HORS de la file des gestes (la requête part sans `auPassageFile`).
  'hors-file': ["return auPassageFile({ sorte: options.sorte === 'prix' ? 'prix' : 'autre', site: 'vinted', uid: String((acc && acc.vinted_user_id) || ''), itemId: idM, num: String(options.num || '') }, () => requeteVinted('api', async () => {", "return ((_m, fn) => fn())(null, () => requeteVinted('api', async () => {"],
  'jeton-sans-repli': ["if (m && m.rienParti && m.repli === 'jeton') noterDiag('baisse_repli_formulaire');", "if (false) noterDiag('baisse_repli_formulaire');"],
  'baisse-formulaire': ["if (cheminM === 'requetes' && corpsModifPage(itemModifLu(rl.json), id, { prix: voulu / 100 }, UUID_ESSAI_MODIF).corps) {", "if (false) {"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status === 1 && /❌ M\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${r.status === 2 ? ' (' + (r.stdout || '').trim() + ')' : ''}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  let s = fs.readFileSync(BG, 'utf8');
  for (const [a, b] of Array.isArray(M[0]) ? M : [M]) { if (!s.includes(a)) { console.log('mutation introuvable : ' + argMut); process.exit(2); } s = s.split(a).join(b); }
  const dest = path.join(os.tmpdir(), `bg-modif-vintex-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const UID = '111', ID = '91010001', CAT = 1242, TU = '6b0f3c2e-1d2a-4c55-9a77-0123456789ab';
const ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const CHEMIN = `/api/v2/item_upload/items/${ID}`;
const VINTEX = ['id', 'title', 'description', 'price', 'currency', 'brand', 'brand_id', 'catalog_id', 'color_ids', 'item_attributes', 'package_size_id', 'assigned_photos', 'shipment_prices', 'temp_uuid', 'ai_photo', 'isbn', 'manufacturer', 'manufacturer_labelling', 'measurement_length', 'measurement_width'];
function annonce(et, n) {
  return { id: Number(ID), title: et.title, description: et.description, price: { amount: et.price, currency_code: 'EUR' }, currency: 'EUR', brand: 'Nike', brand_id: 53, catalog_id: et.cat, color_ids: [1, 12],
    item_attributes: [{ code: 'size', ids: [et.size] }, { code: 'status', ids: [2] }], package_size_id: 3, isbn: null, measurement_length: null, measurement_width: null, manufacturer: null, manufacturer_labelling: null,
    shipment_prices: { domestic: null, international: null }, ai_photo: false, temp_uuid: TU,
    // La 1re lecture : deux photos ; dès la 2e (« relue juste avant l'envoi ») : trois — le corps doit porter les trois.
    photos: (n >= 2 ? [501, 502, 503] : [501, 502]).map((id) => ({ id, orientation: 0, url: 'https://images1.vinted.net/x.jpg' })) };
}
function monter(o = {}) {
  const et = { title: 'Nike Air Max 1 blanche', description: 'Très bon état, boîte d’origine.', price: '60.0', size: 206, cat: o.sansCategorie ? null : CAT };
  let nGet = 0;
  const store = { ...(o.chemin ? { vrmModifChemin: o.chemin } : { __modifRequetes: true }), ...(o.filePause ? { vrmFile: { v: 1, pause: 'oui', pauseAt: 1, entrees: [], faites: [] } } : {}) };
  const lignes = { [`coffre_${UID}_${ID}`]: { id: ID, photos: ['a', 'b'] } };
  if (o.modele) lignes.vrm_vinted_modele = { [ID]: { corps: JSON.stringify({ item: { id: Number(ID), title: et.title, description: et.description, price: { amount: '60.0', currency_code: 'EUR' }, catalog_id: CAT, assigned_photos: [{ id: 501, orientation: 0 }, { id: 502, orientation: 0 }] } }), at: new Date().toISOString(), uid: UID } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store, ...(o.onglets ? { onglets: o.onglets } : {}),
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin === CHEMIN) { nGet++; if (o.prixChangeAvantEnvoi && nGet === 2) et.price = '58.0'; return { status: 200, body: { item: annonce(et, nGet) } }; }
      if (e.methode === 'POST' && e.chemin === '/api/v2/item_upload/attributes') return o.attributs || { status: 200, body: { attributes: [{ code: 'size', configuration: { options: [{ id: 206, title: '42' }, { id: 207, title: '43' }] } }, { code: 'status', configuration: { options: [{ id: 2, title: 'Très bon état' }] } }] } };
      if (e.methode === 'PUT' && e.chemin === CHEMIN) {
        if (o.putStatus) return { status: o.putStatus, body: { message: 'refus' } };
        if (!o.ignorePut) { try { const b = JSON.parse(e.corps).item; et.title = b.title; et.description = b.description; et.price = b.price; const s = (b.item_attributes || []).find((x) => x.code === 'size'); if (s) et.size = s.ids[0]; } catch (_) {} }
        return { status: 200, body: { item: { id: Number(ID) } } };
      }
      return { status: 404, body: {} };
    } });
  const JETON = 'jeton-de-la-page-0123456789abcdef';
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (!o.sansJeton && !o.jetonConfig && q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null),
    // 18 déc. : la page sans meta tient son jeton dans sa config CSRF_TOKEN (mesuré chez Julien : la meta n'existe plus).
    scripts: o.jetonConfig ? [{ textContent: 'self.__next_f.push([1,"{\\"CSRF_TOKEN\\":\\"' + JETON + '\\",\\"X\\":1}"])' }] : [] };
  f.JETON = JETON;
  if (o.sansOnglet) f.ctx.pageVintedPour = async () => ({ refus: 'onglet' });
  f.clics = [];
  const bg = f.ctx.interfaceVinted;
  f.ctx.interfaceVinted = async (acc, geste, d, op) => { f.clics.push(geste); return bg(acc, geste, d, op); };
  return f;
}
const modifier = (f, extra = {}) => f.ctx.modifierAnnonceVinted
  ? f.ctx.modifierAnnonceVinted({ uid: UID, id: ID, confirme: true, prixAvant: 60, ...extra }).catch((e) => ({ erreur: String(e && e.stack || e) }))
  : Promise.resolve({ absent: true });
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const puts = (f) => f.j.vinted.filter((v) => v.methode === 'PUT');
const corpsDe = (x) => { try { return JSON.parse(x.corps); } catch (_) { return null; } };
const court = (f, r) => JSON.stringify({ r, v: f.j.vinted.map((x) => x.methode + ' ' + x.chemin + ' ' + x.origine) }).slice(0, 900);
(async () => {
  // ── M1 / M2 / M3
  { const f = monter(); const r = await modifier(f, { prix: 54, titre: 'Nike Air Max 1 blanche 42', description: 'Très bon état, boîte d’origine. Envoi rapide.' });
    const v = f.j.vinted.map((x) => x.methode + ' ' + x.chemin);
    const ordre = [`GET ${CHEMIN}`, 'POST /api/v2/item_upload/attributes', `GET ${CHEMIN}`, `PUT ${CHEMIN}`, `GET ${CHEMIN}`];
    const sansAuth = f.j.vinted.every((x) => x.origine === 'page' && !Object.keys(x.entetes || {}).some((k) => /^authorization$/i.test(k)));
    const W = ecr(f);
    dit(JSON.stringify(v) === JSON.stringify(ordre) && sansAuth && W.every((x) => x.credentials === 'include') && !f.clics.length, 'M1 l’ordre de Vintex (lu → attributs → relu → PUT → relu), tout depuis la page, cookies, aucun Authorization, aucun clic', court(f, r));
    const a = corpsDe(W[0]);
    dit(a && JSON.stringify(a) === JSON.stringify({ attributes: [{ code: 'category', value: [CAT] }] }), 'M1b les attributs : {attributes:[{code:"category", value:[catalog_id]}]}', JSON.stringify(a));
    const b = corpsDe(puts(f)[0]); const it = b && b.item;
    const cles = it ? Object.keys(it) : [];
    dit(it && JSON.stringify(cles) === JSON.stringify(VINTEX) && b.parcel === null && b.push_up === false && b.upload_session_id === it.temp_uuid && it.temp_uuid === TU && JSON.stringify(Object.keys(b)) === JSON.stringify(['item', 'parcel', 'push_up', 'upload_session_id']), 'M2 le corps de Vintex : ses 20 clés dans son ordre, parcel null, push_up false, upload_session_id = temp_uuid', JSON.stringify(b).slice(0, 600));
    dit(it && it.price === '54' && it.title === 'Nike Air Max 1 blanche 42' && /Envoi rapide/.test(it.description) && it.id === Number(ID), 'M2b ce qu’il a changé : prix (texte), titre, description', JSON.stringify(it && { p: it.price, t: it.title, d: it.description }));
    dit(it && it.assigned_photos.length === 3 && it.assigned_photos.every((p) => Object.keys(p).join() === 'id,orientation') && it.brand_id === 53 && it.catalog_id === CAT && JSON.stringify(it.color_ids) === '[1,12]' && JSON.stringify(it.item_attributes) === JSON.stringify([{ code: 'size', ids: [206] }, { code: 'status', ids: [2] }]) && it.package_size_id === 3 && it.currency === 'EUR',
      'M2c bâti sur l’annonce RELUE juste avant l’envoi (3 photos {id, orientation}) ; marque, catégorie, couleurs, taille, état, colis = ceux de Vinted', JSON.stringify(it).slice(0, 500));
    dit(r && r.accepte === true && r.etape === 'fait' && r.apres && r.apres.prix === 54 && r.relu && r.relu.prix === 54, 'M3 « fait » avec ce que Vinted MONTRE après', JSON.stringify(r)); }
  { const f = monter({ ignorePut: true }); const r = await modifier(f, { titre: 'Autre titre' });
    dit(r && r.etape === 'ecart' && r.etape !== 'fait', 'M3b Vinted ne montre pas le changement ⇒ « écart », jamais « fait »', JSON.stringify(r)); }
  // ── M4
  { const f = monter({ prixChangeAvantEnvoi: true }); const r = await modifier(f, { prix: 54 });
    dit(!puts(f).length && r && r.accepte === false && r.code === 'prix-change', 'M4 le prix a changé chez Vinted depuis qu’il l’a vu ⇒ aucun PUT', court(f, r)); }
  // ── M5
  { const f = monter({ putStatus: 403 }); const r = await modifier(f, { titre: 'Nouveau titre' });
    const pause = f.store.vrmPauseVinted;
    dit(r && r.etape === 'echec' && pause && Number(pause.jusqua) > Date.now(), 'M5 PUT refusé (403) ⇒ « échec », pause posée', JSON.stringify({ r, pause }));
    const n0 = f.j.vinted.length; const r2 = await modifier(f, { titre: 'Encore' });
    dit(f.j.vinted.length === n0 && r2.accepte === false, 'M5b pendant la pause, la suivante n’envoie RIEN', JSON.stringify(r2)); }
  // ── M6
  { const f = monter();
    const essais = [['POST', `/api/v2/items/${ID}/delete`], ['PUT', `/api/v2/items/${ID}/is_hidden`], ['POST', '/api/v2/item_upload/items'], ['POST', CHEMIN], ['DELETE', CHEMIN], ['PUT', '/api/v2/item_upload/attributes'], ['POST', '/api/v2/item_upload/drafts']];
    const rs = typeof f.ctx.vintedPageModif === 'function' ? await Promise.all(essais.map(([m, c]) => f.ctx.vintedPageModif(ACC, m, c, {}))) : [];
    const rp = await f.ctx.vintedPage(ACC, 'PUT', CHEMIN, { item: {} });
    dit(rs.length === essais.length && rs.every((x) => x && x.rienParti === true) && rp.rienParti === true && !ecr(f).length, 'M6 liste blanche : supprimer, masquer, créer, une autre méthode ⇒ rien ne part ; vintedPage refuse toujours l’écriture', JSON.stringify({ rs: rs.map((x) => x && x.sansPage), v: ecr(f) })); }
  // ── M7
  { const f = monter({ chemin: 'interface', modele: true }); const r = await modifier(f, { titre: 'Titre par le formulaire' });
    const fab = f.j.vinted.filter((x) => x.methode === 'POST' && /attributes$/.test(x.chemin));
    dit(!fab.length && f.clics.includes('prix'), 'M7 `vrmModifChemin: interface` ⇒ le formulaire (réserve), aucune requête des attributs fabriquée', court(f, r)); }
  // ── M8
  { const f = monter({ sansOnglet: true }); const r = await modifier(f, { titre: 'X titre' });
    dit(!puts(f).length && r.accepte === false, 'M8 sans onglet vinted.fr du compte ⇒ aucun PUT', court(f, r)); }
  { const f = monter({ sansJeton: true }); const r = await modifier(f, { titre: 'X titre' });
    dit(!ecr(f).length && r.accepte === false, 'M8b sans jeton de la page ⇒ aucune écriture', court(f, r)); }
  // ── M8c (#1843) : les écritures passent par LA file des gestes (`auPassageFile`) — file en pause ⇒ aucune écriture ;
  //    file libre ⇒ la modification y laisse sa ligne (finie), N° compris.
  { const f = monter({ filePause: true }); const r = await modifier(f, { titre: 'En pause' });
    dit(!ecr(f).length && r.accepte === false, 'M8c file des gestes en pause ⇒ aucune écriture', court(f, r)); }
  { const f = monter(); const r = await modifier(f, { titre: 'Par la file', num: '42' });
    const fl = (await f.ctx.chrome.storage.local.get('vrmFile')).vrmFile || {};
    const faites = (fl.faites || []).filter((e) => e.site === 'vinted' && e.itemId === ID);
    dit(r.accepte === true && faites.length >= 1 && faites.every((e) => e.num === '42'), 'M8d la modification passe par la file des gestes (sa ligne, son N°)', JSON.stringify(faites).slice(0, 200) + ' ' + court(f, r)); }
  // ── M9
  { const f = monter(); const r = await modifier(f, { confirme: false, titre: 'Sans clic' });
    dit(!f.j.vinted.length && r.accepte === false && r.code === 'confirmation', 'M9 sans SA confirmation ⇒ rien', JSON.stringify(r)); }
  { const f = monter(); const m = f.ctx.modifEnPlacePage ? await f.ctx.modifEnPlacePage(ACC, ID, { prix: 40 }, { prixAvantC: 6000, garde: null, saisieMs: 0 }) : null;
    dit(m && m.rienParti === true && !puts(f).length, 'M9b un prix sans billet de la garde ⇒ aucun PUT', JSON.stringify(m)); }
  // ── M10
  { const f = monter(); const r = f.ctx.baisserPrixVinted ? await f.ctx.baisserPrixVinted({ cmd: 'baisserPrixVinted', uid: UID, id: ID, prix: 54, prixAvant: 60, confirme: true }) : null;
    const v = f.j.vinted.map((x) => x.methode + ' ' + x.chemin);
    dit(r && r.etape === 'fait' && r.prixVu === 54 && v.includes('POST /api/v2/item_upload/attributes') && puts(f).length === 1 && !f.clics.length, 'M10 la baisse en série suit la séquence de Vintex (sans format appris), « fait » relu', court(f, r)); }
  // ── M11
  { const f = monter(); const r = await modifier(f, { taille: 207 });
    const it = (corpsDe(puts(f)[0]) || {}).item;
    const pub = f.lignes && f.lignes[`vinted_tailles_${CAT}`];
    dit(r && r.etape === 'fait' && it && JSON.stringify(it.item_attributes) === JSON.stringify([{ code: 'status', ids: [2] }, { code: 'size', ids: [207] }]), 'M11 taille de la grille rendue par Vinted ⇒ posée (le reste des attributs gardé)', court(f, r));
    dit(pub && Array.isArray(pub.options) && pub.options.some((o) => o.id === 207 && o.t === '43'), 'M11b la grille est publiée pour l’app (vinted_tailles_{cat})', JSON.stringify(pub)); }
  { const f = monter(); const r = await modifier(f, { taille: 999 });
    dit(!puts(f).length && r.accepte === false, 'M11c taille hors de la grille de Vinted ⇒ aucun PUT', court(f, r)); }
  // ── M12
  { const f = monter({ sansCategorie: true }); const r = await modifier(f, { titre: 'Sans catégorie' });
    dit(!ecr(f).length && r.accepte === false, 'M12 forme pas reconnue (pas de catégorie) ⇒ aucune écriture par requête', court(f, r)); }
  { const f = monter({ sansCategorie: true, modele: true }); const r = f.ctx.baisserPrixVinted ? await f.ctx.baisserPrixVinted({ cmd: 'baisserPrixVinted', uid: UID, id: ID, prix: 54, prixAvant: 60, confirme: true }) : null;
    dit(f.clics.includes('prix') && !f.j.vinted.some((x) => /attributes$/.test(x.chemin)), 'M12b … la baisse prend alors le formulaire (réserve)', court(f, r)); }
  // 5.575 (e2e-extension §4) : la page sans jeton ⇒ rien n'est parti par requête, la BAISSE prend le formulaire (la page
  //    envoie SA requête) ; une modification d'un autre champ reste refusée et dite (M8b).
  { const f = monter({ sansJeton: true, modele: true }); const r = f.ctx.baisserPrixVinted ? await f.ctx.baisserPrixVinted({ cmd: 'baisserPrixVinted', uid: UID, id: ID, prix: 54, prixAvant: 60, confirme: true }) : null;
    dit(f.clics.includes('prix') && !f.j.vinted.some((x) => x.methode !== 'GET' && !x.parPage), 'M12c page sans jeton ⇒ la baisse prend le formulaire (rien par requête)', court(f, r) + ' clics=' + f.clics.join()); }
  // ── M13
  { const f = monter();
    const c = f.ctx.adistCommande;
    const base = { v: 1, geste: 'modifier', site: 'vinted', compte: UID, pour: 'aaaaaaaa-0000', demandeLe: '2026-12-07T18:00:00Z', args: { id: ID, prixAvant: 60, titre: 'Nouveau' } };
    const sans = Object.assign({}, base); sans.empreinte = f.ctx.adistEmpreinte(sans);
    const avec = Object.assign({}, base, { confirme: true }); avec.empreinte = f.ctx.adistEmpreinte(avec);
    const pasVu = Object.assign({}, base, { confirme: true, args: { id: ID, titre: 'Nouveau' } }); pasVu.empreinte = f.ctx.adistEmpreinte(pasVu);
    const r1 = c(sans), r2 = c(avec), r3 = c(pasVu);
    dit(r1.refus === 'confirmation' && !r2.refus && r2.args.titre === 'Nouveau' && r3.refus === 'arguments', 'M13 file « À distance » : `modifier` exige SA confirmation et le prix vu', JSON.stringify({ r1, r2, r3 }));
    const ex = await f.ctx.distanceExecuter(r2, { confirme: true, num: '' }).catch((e) => ({ erreur: String(e) }));
    dit(ex && ex.etat === 'fait' && puts(f).length === 1, 'M13b exécutée par `modifierAnnonceVinted` (la séquence de Vintex)', JSON.stringify(ex)); }
  // ── M14 (18 déc.) le jeton que la PAGE tient maintenant (sa config) passe avant celui gardé par le fond (peut-être périmé) :
  //    le 403 ACCESS_DENIED des favoris du 8 déc. venait de là ; la modification gardait l'ancien ordre (meta, fond, config).
  { const f = monter({ jetonConfig: true });
    await f.envoyer({ from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur', kind: 'csrf', csrf: 'jeton-perime-d-une-session-d-avant-0000' }, { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 });
    const r = await modifier(f, { prix: 54 }); const W = ecr(f); const jetons = W.map((x) => (x.entetes || {})['x-csrf-token']);
    dit(r && r.etape === 'fait' && W.length === 2 && jetons.every((t) => t === f.JETON) && f.j.diags.includes('modif_csrf_config') && f.j.diags.includes('modif_csrf_fond_perime'), 'M14 sans meta : attributs et PUT portent le jeton de la config de la PAGE, jamais l’en-tête périmé du fond', JSON.stringify({ jetons, d: f.j.diags.filter((k) => /csrf/.test(k)) })); }
  console.log(`\n${ko ? '❌' : '✅'} audit-modifier-annonce-vintex : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
