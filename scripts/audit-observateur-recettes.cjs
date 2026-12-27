// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  L'OBSERVATEUR QUI VÉRIFIE LES RECETTES (14 déc., ext. 5.647.0, `obsrecettes`)
//
//  Julien : « une extension de test spéciale, un observateur qui teste tout sur le site : la publication et les messages
//  aux favoris ». Le mode « Observer Vinted » (lecture seule) note la FORME des requêtes de la page quand Julien publie ou
//  écrit à un favori LUI-MÊME ; le fond la compare à la recette de VRM (bâtie par ses VRAIES fonctions de corps) et range
//  le verdict dans la ligne `observation_vinted_*` (`conformite`) ; l'app le dit en une phrase.
//  Ce banc :
//   A. sert une page vinted.fr, charge le VRAI content.js + le VRAI inject.js (Chromium), joue SES gestes à la main
//      (demande, offre, message ; photo, brouillon, mise en ligne) avec la forme de VRM, et une écriture « de VRM » ;
//   B. passe la frise au VRAI background.js (`_fond-vm.cjs`) jusqu'à la ligne : favoris ET publication « conformes »,
//      l'écriture de VRM jamais prise pour la sienne, aucune requête envoyée à Vinted, aucune valeur dans la ligne ;
//   C. juge la comparaison sur des frises de la forme rendue par la page : un type différent, un champ en plus ou en
//      moins, un geste refusé, une publication directe, les champs de l'annonce comparés à la trace réelle de VRM ;
//   D. les corps de la recette sont ceux que VRM ENVOIE (les portes appellent les mêmes fonctions ; la photo a les parties
//      de la fonction injectée) ;
//   E. VRM le dit (src/observationVinted.js, la vraie règle, en français).
//  Mutations (§6.1) : `--mutation nom` (`?` pour la liste) — chacune réaffaiblit UNE règle ⇒ rouge.
//  Données INVENTÉES (dépôt public).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
let INJ = fs.readFileSync(path.join(EXT, 'inject.js'), 'utf8');
const REL = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');
let BG = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');

const MUTATIONS = {
  // l'écriture de VRM pendant l'observation est prise pour celle de Julien
  'vrm-pris': [['bg', `  const deVrm = (e) => mm.some(`, `  const deVrm = (e) => false && mm.some(`]],
  // un geste REFUSÉ par Vinted sert de modèle
  'refus-modele': [['bg', `      const ok = siens.filter((e) => Number(e.st) >= 200 && Number(e.st) < 300);`, `      const ok = siens;`]],
  // les types ne sont plus comparés
  'sans-types': [['bg', `  const types = [...mv.keys()].filter((k) => mw.has(k) && mv.get(k) !== mw.get(k))`, `  const types = [...mv.keys()].filter((k) => false)`]],
  // un champ envoyé par Vinted et pas par VRM n'est plus dit
  'sans-manquants': [['bg', `  const manquants = [...mv.keys()].filter((k) => !mw.has(k)).sort().slice(0, 20);`, `  const manquants = [];`]],
  // la recette de la demande n'est plus celle de la porte (un corps écrit à la main, différent)
  'recette-main': [['bg', `corps: obsCorpsFond(corpsDemandeFavori(id, id)) },`, `corps: ['item_id:string', 'receiver_id:string'] },`]],
  // la porte n'enregistre plus l'écriture de VRM
  'porte-muette': [['bg', `  const finObs = debutEcritureVrmObs('POST', adresse);\n  return requeteVinted(`, `  const finObs = () => {};\n  return requeteVinted(`]],
  // la ligne ne porte plus le verdict
  'sans-verdict': [['bg', `ev: e2, conformite: await conformiteObservation(e2) };`, `ev: e2 };`]],
};
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  if (!MUTATIONS[MUT]) { console.log(`mutations : ${Object.keys(MUTATIONS).join(', ')}`); process.exit(MUT === '?' ? 0 : 2); }
  const F = { inject: INJ, bg: BG };
  for (const [f, de, vers] of MUTATIONS[MUT]) { const n = F[f].split(de).length - 1; if (n !== 1) { console.log(`❌ mutation ${MUT} : ancre trouvée ${n} fois dans ${f}`); process.exit(2); } F[f] = F[f].replace(de, vers); }
  INJ = F.inject; BG = F.bg;
  console.log(`(mutation « ${MUT} »)`);
}

let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + String(det).slice(0, 700) : ''}`); } };
const PSEUDO = 'lea_du_92', MSG = 'Bonjour Léa ta paire est toujours dispo', ITEM = '91847362', USER = '48213377', TX = '15077788899';
const UUID = '3c9d7e1a-5b2f-4c8d-9e0a-7f6b5c4d3e2a', TEMP = '7d1e2f3a-4b5c-4d6e-8f70-1a2b3c4d5e6f', DRAFT = '5512345678', TITRE = 'Nike Air Max 90 taille 42 neuves';
const SECRETS = [PSEUDO, MSG, ITEM, USER, TX, UUID, TEMP, DRAFT, TITRE, '45.0'];

function fond(store = {}) {
  const BGF = path.join(os.tmpdir(), `vrm-obsrc-bg-${process.pid}-${Math.random().toString(36).slice(2)}.js`); fs.writeFileSync(BGF, BG);
  const F = faireFond({ src: BGF, store: Object.assign({ vrmIdNavigateur: '0123456789abcdef' }, store) });
  try { fs.unlinkSync(BGF); } catch (_) {}
  F.ctx.compteConnecte = async () => '111';
  return F;
}

(async () => {
  // ── D d'abord : la recette est celle que VRM envoie ─────────────────────────────────────────────────────────────────
  console.log('── D. la recette = les corps que VRM envoie');
  {
    const sansCom = BG.replace(/\/\/[^\n]*/g, '');
    dit(/vintedPageFavori\(acc,adrQ,corpsDemandeFavori\(body\.itemId,body\.recipientId\)\)/.test(sansCom) && !/vintedPageFavori\([^)]*\{\s*item_ids\s*:/.test(sansCom), 'la demande part avec `corpsDemandeFavori` (aucun corps écrit à côté)');
    dit(/vintedPageFavori\(acc,`\/api\/v2\/transactions\/\$\{tx\}\/offers`,corpsOffreFavori\(op\.prix\)\)/.test(sansCom), 'l’offre aux favoris part avec `corpsOffreFavori`');
    dit(/vintedPageFavori\(acc,adresseMessagerieApi\(acc\.domain,`conversations\/\$\{uuid\}\/replies`\),corpsReplyFavori\(/.test(sansCom), 'le message aux favoris part avec `corpsReplyFavori`');
    dit(/const corpsBV = corpsBrouillonRepub\(built\.item, longues, temp\)/.test(sansCom) && /vintedPageRepub\(acc, `\/api\/v2\/item_upload\/drafts\/\$\{draftId\}\/completion`, corpsCompletion\(/.test(sansCom), 'brouillon et mise en ligne partent avec `corpsBrouillonRepub` / `corpsCompletion`');
    // (23 déc., 5.784) la photo d'un MESSAGE (`vintedPagePhotoMsg`) pose les mêmes parties : la recette jugée ici est celle de la
    // publication, donc les parties posées DANS `vintedPageRepub` (sa porte), et elles seules.
    const iR = sansCom.search(/async function vintedPageRepub\s*\(/), fR = iR < 0 ? -1 : sansCom.indexOf('\n}\n', iR);
    const parts = iR < 0 ? [] : [...sansCom.slice(iR, fR).matchAll(/fd\.append\('(photo\[[a-z_]+\])'/g)].map((m) => m[1]);
    const F = fond();
    const rec = F.ctx.recettesVrm();
    const photo = rec.find((r) => r.etape === 'photo');
    dit(JSON.stringify(parts) === JSON.stringify(photo && photo.corps.map((c) => c.replace(/:form$/, ''))), 'la photo : les parties que la page de VRM pose, dans l’ordre', `${JSON.stringify(parts)} · ${JSON.stringify(photo && photo.corps)}`);
    // Les adresses permises aux portes ⇒ la même étape de la recette (aucune étape qui ne serait jamais comparée).
    const adr = { demande: 'https://api.vinted.fr/messaging/main/inquiries', offre: `/api/v2/transactions/${TX}/offers`, message: `https://api.vinted.fr/messaging/main/conversations/${UUID}/replies`, photo: '/api/v2/photos', brouillon: '/api/v2/item_upload/drafts', mise_en_ligne: `/api/v2/item_upload/drafts/${DRAFT}/completion` };
    for (const r of rec) {
      const a = adr[r.etape];
      const permis = r.geste === 'favori' ? F.ctx.ecritureFavoriPermise(a) : F.ctx.ecritureRepubPermise(a);
      dit(!!a && permis && r.re.test(F.ctx.routeObs(a)), `étape « ${r.etape} » : adresse permise par la porte ET reconnue dans la frise`, `${a} → ${F.ctx.routeObs(a)}`);
    }
  }

  // ── A–B : la page, ses gestes, le vrai fond ─────────────────────────────────────────────────────────────────────────
  let chromium = null;
  try { ({ chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'))); } catch (_) { chromium = null; }
  if (!chromium) { dit(false, 'playwright absent : la page ne peut pas être jouée (npm ci)'); }
  else {
    console.log('\n── A. ses gestes à la main sur la page (vrai inject.js)');
    const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
    const pg = await (await nav.newContext()).newPage();
    const requetes = [];
    const json = (o, st = 200) => ({ status: st, contentType: 'application/json; charset=utf-8', body: JSON.stringify(o) });
    await pg.route('**/*', (r) => {
      const u = r.request().url(), m = r.request().method();
      requetes.push(m + ' ' + u);
      if (/\/messaging\/main\/inquiries$/.test(u)) return r.fulfill(json({ conversation_id: UUID, transaction_id: Number(TX) }, 201));
      if (/\/transactions\/\d+\/offers$/.test(u)) return r.fulfill(json({ offer: { id: 1, price: '45.0' } }));
      if (/\/replies$/.test(u)) return r.fulfill(json({ id: 'm1', conversation_id: UUID }, 201));
      if (/\/api\/v2\/photos$/.test(u)) return r.fulfill(json({ id: 9911, temp_uuid: TEMP }));
      if (/\/item_upload\/drafts$/.test(u)) return r.fulfill(json({ draft: { id: Number(DRAFT), title: TITRE } }));
      if (/\/completion$/.test(u)) return r.fulfill(json({ item: { id: Number(DRAFT), is_draft: false } }));
      return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><body><main>Vendre</main></body></html>' });
    });
    await pg.goto('https://www.vinted.fr/items/new', { waitUntil: 'domcontentloaded' });
    const FIN = Date.now() + 600000;
    await pg.evaluate((FIN) => {
      window.__recu = []; const store = { vrmObservation: { actif: true, debut: Date.now() - 1000, fin: FIN } };
      window.chrome = { runtime: { id: 'x', getURL: (f) => 'about:blank#' + f, sendMessage: (m, cb) => { window.__recu.push(m); if (typeof cb === 'function') cb(undefined); }, onMessage: { addListener() {} }, lastError: null },
        storage: { local: { get: (k, cb) => { const o = {}; for (const c of [].concat(k)) if (store[c] !== undefined) o[c] = store[c]; if (cb) cb(o); return Promise.resolve(o); }, set: (o, cb) => { Object.assign(store, o); if (cb) cb(); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    }, FIN);
    await pg.addScriptTag({ content: REL });
    await pg.addScriptTag({ content: INJ });
    await pg.waitForTimeout(600);
    const avant = requetes.length;
    // SES gestes : la page de Vinted envoie, avec la forme que VRM envoie aussi.
    const tVrm = await pg.evaluate(async ({ ITEM, USER, TX, UUID, TEMP, DRAFT, TITRE, MSG }) => {
      const H = { 'Content-Type': 'application/json', 'X-CSRF-Token': 'jeton-page' };
      const post = (u, b) => fetch(u, { method: 'POST', headers: H, body: JSON.stringify(b) }).then((r) => r.text());
      await post('https://api.vinted.fr/messaging/main/inquiries', { item_ids: [ITEM], receiver_id: USER });
      await post(`/api/v2/transactions/${TX}/offers`, { offer: { currency: 'EUR', price: '45.0' } });
      await post(`https://api.vinted.fr/messaging/main/conversations/${UUID}/replies`, { content: MSG, is_personal_data_sharing_check_skipped: false, photo_temp_uuids: null });   // (26 déc.) la forme mesurée : 12 réponses sur 12
      const fd = new FormData(); fd.append('photo[type]', 'item'); fd.append('photo[file]', new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' }), 'p.jpg'); fd.append('photo[temp_uuid]', TEMP);
      await fetch('/api/v2/photos', { method: 'POST', body: fd }).then((r) => r.text());
      const ph = { id: 9911, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] };
      await post('/api/v2/item_upload/drafts', { draft: { id: null, title: TITRE, assigned_photos: [ph], temp_uuid: TEMP }, parcel: null, upload_session_id: TEMP });
      await post(`/api/v2/item_upload/drafts/${DRAFT}/completion`, { draft: { id: Number(DRAFT), title: TITRE, assigned_photos: [{ id: 9911, orientation: 0 }], temp_uuid: TEMP }, parcel: null, push_up: false, upload_session_id: TEMP });
      // Puis une écriture « de VRM » (une demande d'une AUTRE forme, partie par la page : l'observation la voit aussi).
      await new Promise((r) => setTimeout(r, 700));
      const t0 = Date.now();
      await post('https://api.vinted.fr/messaging/main/inquiries', { item_id: ITEM, receiver_id: Number(USER), vrm: true });
      return [t0, Date.now()];
    }, { ITEM, USER, TX, UUID, TEMP, DRAFT, TITRE, MSG });
    await pg.waitForTimeout(2500);
    const relaye = (await pg.evaluate(() => window.__recu)).filter((m) => m && m.kind === 'observation');
    const ev = relaye.flatMap((m) => m.ev || []);
    const reqs = ev.filter((e) => e.k === 'req' && e.m === 'POST');
    dit(reqs.length === 7, 'la page relaie ses 7 écritures (6 de lui, 1 de VRM)', JSON.stringify(reqs.map((e) => [e.p, e.st])));
    dit(requetes.length - avant === 7, 'la page n’a envoyé que ses propres requêtes (l’observation n’en ajoute aucune)', requetes.slice(avant).join(' | '));

    console.log('\n── B. le vrai fond compare et range le verdict');
    const F = fond({ vrmTraceRepub: [] });
    const dem = await F.ctx.commandeObservation({ quoi: 'demarrer' });
    dit(dem && dem.actif === true, 'observation allumée', JSON.stringify(dem));
    const s = F.store.vrmObservation; s.debut = Math.min(...ev.map((e) => e.t)) - 1000; F.store.vrmObservation = s;
    // L'écriture de VRM, notée par la VRAIE porte : `vintedPageFavori` sur la même adresse (l'onglet de banc n'a pas de page :
    // rien ne part chez Vinted — seule compte la note de la porte, faite au début et à la fin).
    const acc = { vinted_user_id: '111', domain: 'www.vinted.fr', login: 'compte_banc' };
    const rp = await Promise.race([F.ctx.vintedPageFavori(acc, 'https://api.vinted.fr/messaging/main/inquiries', F.ctx.corpsDemandeFavori(ITEM, USER)), new Promise((r) => setTimeout(() => r('delai'), 4000))]);
    await new Promise((r) => setTimeout(r, 50));
    dit(rp !== 'delai', 'la vraie porte `vintedPageFavori` a rendu (le banc n’a pas de page : rien ne part)', JSON.stringify(rp).slice(0, 200));
    const miens = F.store.vrmObservationMiens || [];
    for (const x of miens) { x.debut = tVrm[0]; x.fin = tVrm[1]; }
    F.store.vrmObservationMiens = miens;
    const vinted0 = F.j && F.j.vinted ? F.j.vinted.length : 0;
    const sender = { tab: { id: 7, url: 'https://www.vinted.fr/items/new' }, url: 'https://www.vinted.fr/items/new', frameId: 0, id: 'x' };
    for (const m of relaye) await F.envoyer(Object.assign({}, m, { from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur' }), sender);
    await new Promise((r) => setTimeout(r, 50));
    await F.ctx.envoyerObservation();
    const id = Object.keys(F.lignes).find((k) => /^observation_vinted_111_0123456789abcdef$/.test(k));
    const d = id && F.lignes[id];
    const c = d && d.conformite;
    const g = (n) => c && Array.isArray(c.gestes) ? c.gestes.find((x) => x.geste === n) : null;
    dit(miens.length === 1, 'la porte a noté l’écriture de VRM (une)', JSON.stringify(miens));
    dit(!!g('favori') && g('favori').etat === 'conforme' && g('favori').etapes.every((e) => e.etat === 'conforme'), 'Messages aux favoris : demande, offre, message — recette conforme', JSON.stringify(g('favori')));
    dit(!!g('publication') && g('publication').etat === 'conforme' && ['photo', 'brouillon', 'mise_en_ligne'].every((n) => (g('publication').etapes.find((e) => e.etape === n) || {}).etat === 'conforme'), 'Publication : photo, brouillon, mise en ligne — recette conforme', JSON.stringify(g('publication')));
    dit(!!c && c.vrmExclus === 1, 'l’écriture de VRM n’est jamais prise pour la sienne (1 écartée — sinon la demande serait « différente »)', JSON.stringify(c && c.vrmExclus));
    dit(!!g('publication') && (g('publication').etapes.find((e) => e.etape === 'brouillon') || {}).annonce && g('publication').etapes.find((e) => e.etape === 'brouillon').annonce.pasVu === true, 'sans trace de VRM dans ce Chrome : les champs de l’annonce sont « pas encore vus » (jamais « conformes »)');
    const brut = JSON.stringify(d || {});
    const fuites = SECRETS.filter((x) => brut.includes(x));
    dit(!fuites.length, 'aucune valeur dans la ligne (titre, message, pseudo, identifiants, uuid, prix)', fuites.join(' | '));
    dit((F.j && F.j.vinted ? F.j.vinted.length : 0) === vinted0, 'le fond n’a envoyé AUCUNE requête à Vinted pour comparer');
    const fic = await F.ctx.commandeObservation({ quoi: 'fichier' });
    dit(!!(fic && fic.fichier && fic.fichier.conformite && fic.fichier.conformite.gestes.length === 2), '« Enregistrer dans un fichier » porte aussi le verdict');
    await nav.close();
  }

  // ── C. la comparaison, sur des frises de la forme rendue par la page ───────────────────────────────────────────────
  console.log('\n── C. les différences dites, champ par champ');
  {
    const F = fond();
    const t = 1795000000000;
    const req = (p, corps, st = 200, h = '') => ({ t: t + Math.floor(Math.random() * 1000), k: 'req', m: 'POST', h, p, st, corps });
    const ph = ['draft.assigned_photos[].id:number', 'draft.assigned_photos[].orientation:number', 'draft.assigned_photos[].ai_detected:boolean', 'draft.assigned_photos[].c2pa_read_error:string', 'draft.assigned_photos[].digital_source_type:array'];
    const fav = (inq) => [req('/messaging/main/inquiries', inq, 201, 'api.vinted.fr')];
    const C = (ev, miens = [], trace = []) => JSON.parse(JSON.stringify(F.ctx.comparerRecettes(ev, miens, trace)));
    const G = (r, n) => r.gestes.find((x) => x.geste === n);
    let r = C(fav(['item_ids[]:string', 'receiver_id:number']));
    const e1 = G(r, 'favori').etapes[0];
    dit(G(r, 'favori').etat === 'differente' && e1.types.length === 1 && e1.types[0].champ === 'receiver_id' && e1.types[0].vinted === 'number' && e1.types[0].vrm === 'string', 'un type différent : « receiver_id : number chez Vinted, string chez VRM »', JSON.stringify(e1));
    r = C(fav(['item_ids[]:string', 'receiver_id:string', 'source:string']));
    dit(G(r, 'favori').etat === 'differente' && JSON.stringify(G(r, 'favori').etapes[0].manquants) === '["source"]', 'un champ envoyé par Vinted et pas par VRM est nommé', JSON.stringify(G(r, 'favori').etapes[0]));
    r = C(fav(['item_ids[]:string']));
    dit(G(r, 'favori').etat === 'differente' && JSON.stringify(G(r, 'favori').etapes[0].enTrop) === '["receiver_id"]', 'un champ envoyé par VRM et pas par Vinted est nommé', JSON.stringify(G(r, 'favori').etapes[0]));
    r = C(fav(['item_ids[]:string', 'receiver_id:string']).map((e) => Object.assign(e, { st: 403 })));
    dit(G(r, 'favori').etat === 'refusee' && G(r, 'favori').etapes[0].etat === 'refusee', 'un geste REFUSÉ par Vinted ne sert jamais de modèle (« refusée », jamais « conforme »)', JSON.stringify(G(r, 'favori')));
    r = C([]);
    dit(G(r, 'favori').etat === 'pas-observe' && G(r, 'publication').etat === 'pas-observe', 'rien observé ⇒ « pas observée » (jamais « conforme »)');
    r = C([req('/api/v2/item_upload/items', ['item.id:null', 'item.title:string'], 200)]);
    dit(G(r, 'publication').etat === 'autre-chemin', 'une publication directe (formulaire « Vendre ») : « autre chemin », jamais jugée', JSON.stringify(G(r, 'publication')));
    const brouillon = ['draft.id:null', 'draft.title:string', 'draft.brand_id:number', ...ph, 'draft.temp_uuid:string', 'parcel:null', 'upload_session_id:string'];
    r = C([req('/api/v2/item_upload/drafts', brouillon)], [], [{ quoi: 'brouillon', req: { dCles: ['assigned_photos', 'id', 'temp_uuid', 'title'] } }]);
    const eb = G(r, 'publication').etapes.find((e) => e.etape === 'brouillon');
    dit(eb.etat === 'differente' && JSON.stringify(eb.annonce.manquants) === '["draft.brand_id"]', 'champs de l’annonce : comparés à la dernière trace RÉELLE de VRM (draft.brand_id manque chez VRM)', JSON.stringify(eb));
    r = C([req('/api/v2/item_upload/drafts', brouillon)], [], [{ quoi: 'brouillon', req: { dCles: ['assigned_photos', 'brand_id', 'id', 'temp_uuid', 'title'] } }]);
    dit(G(r, 'publication').etapes.find((e) => e.etape === 'brouillon').etat === 'conforme', 'la même trace ⇒ conforme');
    r = C([req('/api/v2/item_upload/drafts', brouillon.filter((x) => x !== 'upload_session_id:string'))]);
    dit(G(r, 'publication').etat === 'differente' && JSON.stringify(G(r, 'publication').etapes.find((e) => e.etape === 'brouillon').enTrop) === '["upload_session_id"]', 'un champ que VRM pose lui-même (upload_session_id) et pas Vinted ⇒ différente', JSON.stringify(G(r, 'publication')));
    const m1 = req('/messaging/main/inquiries', ['item_id:string'], 201, 'api.vinted.fr');
    r = C([m1], [{ m: 'POST', p: '/messaging/main/inquiries', debut: m1.t - 200, fin: m1.t - 100 }]);
    dit(G(r, 'favori').etapes[0].etat === 'vrm' && G(r, 'favori').etat === 'pas-observe', 'seule l’écriture de VRM vue ⇒ « pas observée » (VRM n’est jamais comparé à lui-même)', JSON.stringify(G(r, 'favori')));
  }

  // ── E. VRM le dit ──────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n── E. VRM le dit (src/observationVinted.js)');
  {
    const { pathToFileURL } = require('url');
    const R = path.join(__dirname, '..');
    const I = await import(pathToFileURL(path.join(R, 'src', 'i18n', 'index.js')).href);
    I.ajouterSourceApp((await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr.js')).href)).default);
    const O = await import(pathToFileURL(path.join(R, 'src', 'observationVinted.js')).href);
    const p = O.phrasesConformite({ v: 1, gestes: [
      { geste: 'publication', etat: 'conforme', etapes: [{ etape: 'photo', etat: 'conforme' }, { etape: 'brouillon', etat: 'conforme', annonce: { pasVu: true } }] },
      { geste: 'favori', etat: 'differente', etapes: [{ etape: 'demande', etat: 'differente', manquants: ['source'], enTrop: [], types: [{ champ: 'receiver_id', vinted: 'number', vrm: 'string' }] }] },
    ] });
    dit(p.length === 2 && p[0].titre === 'Publication Vinted · recette conforme ✓', 'Publication Vinted · recette conforme ✓', JSON.stringify(p[0]));
    dit(p[1].titre === 'Messages aux favoris · recette différente' && p[1].detail.some((x) => /receiver_id/.test(x) && /number chez Vinted/.test(x)) && p[1].detail.some((x) => /champ source envoyé par Vinted, pas par VRM/.test(x)), 'différente : chaque champ nommé', JSON.stringify(p[1]));
    dit(/pas encore vus/.test(p[0].sous), 'les champs de l’annonce pas encore vus : dit', p[0].sous);
    dit(O.phrasesConformite(null).length === 0 && O.phrasesConformite({}).length === 0, 'une ligne sans verdict (extension plus ancienne) : rien n’est dit');
    const src = fs.readFileSync(path.join(R, 'src', 'extension', 'ObservationVinted.jsx'), 'utf8');
    dit(/conf:data->conformite/.test(src) && /phrasesConformite\(l\.conf\)/.test(src), 'l’écran Extension lit le verdict (projection scalaire) et le dit sous chaque observation');
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-observateur-recettes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
