// ════════════════════════════════════════════════════════════════════════════
//  CE QUE VINTED PROPOSE D'APRÈS LES PHOTOS (2 janv. 2027) — Julien : « souvent Vinted maintenant arrive à trouver la catégorie et le
//  titre tout seul juste à base des photos ».
//  Aucune adresse de Vinted n'est connue pour cela : toutes celles d'ici (`/banc-…/`) sont INVENTÉES, comme les réponses. On prouve que
//  VRM reconnaît et apprend ce que la PAGE reçoit, jamais que la vraie réponse de Vinted a cette forme.
//   A. le VRAI inject.js + content.js (Chromium) : reconnue seulement si la demande cite une photo acceptée, sur la page de vente ;
//   B. le VRAI background.js : jugée contre la liste réelle, forme apprise sans identifiant ni jeton, par photo ;
//   C. le dépôt : la catégorie de Vinted avant celle de VRM, la SIENNE jamais, AUCUNE requête de plus, silence sinon ;
//   D. un brouillon sans catégorie (et sans titre) dont les photos ont eu une proposition.
//  Usage : node scripts/audit-suggestions-vinted.cjs [--src background.js] [--sans-navigateur] [--sans-mutation]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(), EXT = path.dirname(SRC), lire = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const jpeg = (s) => 'data:image/jpeg;base64,' + Buffer.from('JPEG' + s).toString('base64');
const H = 'Hommes > Chaussures > Baskets', F = 'Femmes > Chaussures > Baskets';
const CATALOGUE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 6, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets' }, { id: 1243, title: 'Bottes' }] }] }, { id: 7, title: 'Femmes', catalogs: [{ id: 8, title: 'Chaussures', catalogs: [{ id: 1234, title: 'Baskets' }] }] }] };
const grille = (t) => ({ options: t.map((x, i) => ({ id: 56 + i, t: x })), etats: [{ id: 2, t: 'Très bon état' }], requis: ['size', 'condition'], codes: ['size', 'condition'], at: Date.now() });
const FICHE = (o = {}) => ({ id: 'nab12', numero: '41', titre: 'Nike Air Max 90 blanches', description: 'Très bon état.', prix: 65, marque: 'Nike', taille: '42', etat: 'Très bon état', couleur: 'Blanc', photos: [jpeg('1'), jpeg('2')], ...o });
const MSG = (o = {}) => ({ from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur', kind: 'suggestionVinted', st: 200, photos: ['501', '502'], cats: [{ id: '1234', c: 'propositions[].catalog_id' }], couples: [], titre: '', titreC: '', titreSur: false, marque: null, forme: { m: 'POST', h: 'www.vinted.fr', p: '/banc-idees/v1/photo/{photo}', q: [], corps: ['photo_ids[]:number'] }, ...o });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// Un fond, son catalogue, ses photos 501, 502… `propose` : ce que la PAGE fait savoir juste après la dernière photo.
function monter({ src, propose = null, lignes = {}, sansListe = false, enLigne = null } = {}) {
  let n = 500; const X = { ia: 0 };
  X.f = faireFond({ src, connecte: '111', store: { __repubRequetes: true }, lignes: { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: {} }, ...(sansListe ? {} : { vinted_catalogue: { corps: JSON.stringify(CATALOGUE) } }), vrm_vinted_modele: { 9101: { uid: '111', corps: JSON.stringify({ item: { id: 9101, catalog_id: 1242, brand_id: 53, brand: 'Nike' } }) } }, panel_num_reserves: { attente: {}, items: {} }, ...lignes },
    vinted: async (e) => {
      if (enLigne) { const r = enLigne(e); if (r) return r; }
      if (/item_upload\/colors$/.test(e.chemin)) return { status: 200, body: { colors: [{ id: 1, title: 'Noir' }, { id: 12, title: 'Blanc' }, { id: 3, title: 'Gris' }] } };
      if (/\/api\/v2\/photos$/.test(e.chemin)) { const id = ++n; if (n === 502 && propose) await propose(X.f); return { status: 200, body: { id } }; }
      if (e.methode === 'POST' && /item_upload\/drafts\/?$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      return { status: 404, body: {} };
    } });
  X.f.ctx.document = { cookie: '', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-invente-du-banc-0001' } : null), scripts: [] };
  X.f.ctx.raAppelEnLigne = async () => { X.ia++; return { ok: true, actif: false }; };
  X.grilles = (g) => X.f.ctx.chrome.storage.local.set({ [X.cle]: g });
  X.cle = (/const TAILLES_VU = '([^']+)'/.exec(fs.readFileSync(src, 'utf8')) || [])[1];
  X.local = async (k) => (await X.f.ctx.chrome.storage.local.get(k))[k];
  X.brouillon = () => { const v = X.f.j.vinted.find((e) => e.methode === 'POST' && /item_upload\/drafts\/?$/.test(e.chemin)); return v ? JSON.parse(v.corps).draft : null; };
  X.envois = () => X.f.j.vinted.map((e) => e.methode + ' ' + e.chemin).filter((c) => !/colors$/.test(c)).join(' · ');
  return X;
}
const recevoir = async (f, m, sender = { tab: { id: 1, url: 'https://www.vinted.fr/items/new' }, frameId: 0 }) => { Promise.resolve(f.envoyer(m, sender)).catch(() => {}); await attendre(40); };
const creer = async (X, fiche = FICHE(), x = {}) => { try { return await X.f.ctx.creerVintedFiche({ cmd: 'creerVintedFiche', uid: '111', confirme: true, fiche, ...x }); } catch (e) { return { erreur: String(e && e.stack).slice(0, 300) }; } };

async function juger({ src = SRC, muet = false } = {}) {
  let ok = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (!muet) console.log('✅ ' + m); } else { rouges.push(m); if (!muet) console.log('❌ ' + m + (d === undefined ? '' : '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 420))); } };
  const DEUX = { 1242: grille(['41', '42']), 1234: grille(['40', '42']) };
  const ids = (d) => d && [d.catalog_id, ((d.item_attributes || []).find((a) => a.code === 'size') || { ids: [] }).ids[0]];

  // ── B. LA RÉCEPTION ──
  { const X = monter({ src }); await recevoir(X.f, MSG({ titre: 'Nike Air Max 90 blanches', titreC: 'propositions[].title', marque: { id: '53', nom: 'Nike' } }));
    const v = (await X.local('vrmSuggVinted')) || [], a = Object.values((await X.local('vrmSuggApprise')) || {})[0] || {};
    dit(v.length === 1 && v[0].cat === '1234' && v[0].chemin === F && v[0].titre === 'Nike Air Max 90 blanches', 'B1 une vraie feuille de Vinted : gardée pour CES photos', v);
    dit(a.m === 'POST' && a.adr === 'www.vinted.fr/banc-idees/v1/photo/{photo}' && a.lit && a.lit.categorie === 'propositions[].catalog_id' && a.lit.titre && !/50[12]|1234|Air Max|token|csrf/i.test(JSON.stringify(a)), 'B2 la forme est apprise : adresse sans identifiant, noms des champs, aucune valeur', a);
    dit(!X.f.j.vinted.length, 'B3 apprendre n’envoie rien à Vinted', X.envois()); }
  { const X = monter({ src }); await recevoir(X.f, MSG({ cats: [{ id: '999999', c: 'catalog_id' }] })); await recevoir(X.f, MSG({ cats: [{ id: '6', c: 'catalog_id' }], titre: 'Une idée', titreC: 'title' }));
    dit(!((await X.local('vrmSuggVinted')) || []).length && !(await X.local('vrmSuggApprise')), 'B4 hors de la liste, ou une famille et pas une feuille ⇒ rien gardé, rien appris'); }
  { const X = monter({ src }); await recevoir(X.f, MSG({ cats: [], couples: [{ id: '1243', t: 'Bottes', c: 'liste[].id' }], titre: 'Bottes', titreC: 'liste[].title' })); await recevoir(X.f, MSG({ photos: ['7'], cats: [], couples: [{ id: '1243', t: 'Nike', c: 'x[].id' }] }));
    const v = (await X.local('vrmSuggVinted')) || []; dit(v.length === 1 && v[0].cat === '1243' && !v[0].titre, 'B5 identifiant ET libellé d’une vraie feuille ⇒ prise ; l’identifiant seul, non ; le nom d’une catégorie n’est pas un titre', v); }
  { const X = monter({ src }); await recevoir(X.f, MSG({ forme: { m: 'GET', h: 'www.vinted.fr', p: '/banc/12345678/idees', q: ['session', 'julien_92'], corps: ['user.12345678:string'] } })); await recevoir(X.f, MSG({ canal: 'douteux', photos: ['9'] }));
    const a = JSON.stringify((await X.local('vrmSuggApprise')) || {}), v = (await X.local('vrmSuggVinted')) || [];
    dit(a.length > 5 && !/\d{4,}"|12345678|julien_92/.test(a.replace(/"at":\d+/g, '')) && v.length === 1, 'B6 identifiants et pseudo effacés de la forme ; canal pas sûr ⇒ ignoré', { a, v }); }
  { const X = monter({ src, sansListe: true }); await recevoir(X.f, MSG()); dit(!((await X.local('vrmSuggVinted')) || []).length, 'B7 liste des catégories pas lue ⇒ rien gardé'); }

  // ── C. LE DÉPÔT ──
  const temoin = monter({ src }); await temoin.grilles(DEUX); const r0 = await creer(temoin);
  dit(r0.etape === 'fait' && ids(temoin.brouillon())[0] === 1242, 'C0 sans proposition : la chaîne d’avant (VRM choisit), en silence', r0);
  { const X = monter({ src, propose: (f) => recevoir(f, MSG()) }); await X.grilles(DEUX); const r = await creer(X);
    dit(r.etape === 'fait' && JSON.stringify(ids(X.brouillon())) === '[1234,57]' && r.categorie && r.categorie.chemin === F, 'C1 la catégorie de VINTED passe avant celle de VRM, la taille relue dans SA grille, et c’est dit', { r: r.code || r.etape || r.erreur, d: ids(X.brouillon()), c: r.categorie });
    dit(X.envois() === temoin.envois(), 'C2 AUCUNE requête de plus qu’un dépôt sans proposition', X.envois());
    const c = ((await X.local('vrmCatSeule')) || {})['f:nab12'] || {}; dit(c.id === '1234' && c.par === 'vinted', 'C3 retenue « choisie par Vinted » pour cette fiche (à vérifier)', c);
    const d = X.brouillon() || {}; dit(Number(d.price) === 65 && d.title === FICHE().titre && !(r.aFinir || []).includes('la catégorie'), 'C4 le prix et SON titre ne bougent pas', d); }
  { const X = monter({ src, propose: (f) => recevoir(f, MSG({ titre: 'Autre titre', titreC: 'x.title' })) }); await X.grilles(DEUX); const r = await creer(X, FICHE({ categorie: H })); const Y = monter({ src, propose: (f) => recevoir(f, MSG()) }); await Y.grilles(DEUX); await creer(Y, FICHE({ remplisVRM: { categorie: 'verifier' } }), { reponses: { catalog_id: '1242' } });
    dit(r.etape === 'fait' && ids(X.brouillon())[0] === 1242 && ids(Y.brouillon())[0] === 1242 && X.brouillon().title === FICHE().titre, 'C5 SA catégorie (écrite, ou répondue) et SON titre ne sont jamais réécrits', [ids(X.brouillon()), ids(Y.brouillon())]); }
  { const X = monter({ src, propose: (f) => recevoir(f, MSG()) }); await X.grilles(DEUX); await creer(X, FICHE({ categorie: H, remplisVRM: { categorie: 'verifier' } })); dit((ids(X.brouillon()) || [])[0] === 1234, 'C6 une catégorie posée par VRM « à vérifier » cède à celle de Vinted', ids(X.brouillon())); }
  { const X = monter({ src, propose: (f) => recevoir(f, MSG()) }); await X.grilles({ 1242: grille(['42']), 1234: grille(['36', '37']) }); const r = await creer(X); dit(r.etape === 'fait' && JSON.stringify(ids(X.brouillon())) === '[1242,56]', 'C7 SA taille n’existe pas dans la catégorie proposée ⇒ celle de VRM reste, rien ne bloque', { r, d: ids(X.brouillon()) }); }
  { const X = monter({ src, propose: (f) => recevoir(f, MSG({ photos: ['501', '777'] })) }); await X.grilles(DEUX); await creer(X); dit((ids(X.brouillon()) || [])[0] === 1242, 'C8 la proposition d’autres photos (un autre article) n’est jamais prise', ids(X.brouillon())); }
  // Ce que le formulaire AFFICHE : Vinted a rempli « Catégorie » après les photos.
  for (const [nom, avant, apres, att] of [['C9 Vinted a déjà rempli le formulaire ⇒ lu, pas écrasé par VRM', '', 'Bottes', 1243], ['C10 un nom porté par deux catégories ⇒ rien n’est deviné', '', 'Baskets', 1242], ['C11 affiché AVANT les photos ⇒ pas une proposition', 'Bottes', 'Bottes', 1242]]) {
    const X = monter({ src }); await X.grilles({ ...DEUX, 1243: grille(['42']) }); const C = X.f.ctx, E = C.etapeFormulaire; let photos = false;
    C.etapeFormulaire = async (a, t, e, d) => { if (e === 'lireRempli') return { ok: true, categorie: photos ? apres : avant, titre: '', marque: '' }; const r = await E(a, t, e, d); if (e === 'photos') photos = true; return r; };
    const r = await creer(X); dit(r.etape === 'fait' && (ids(X.brouillon()) || [])[0] === att, nom, { r: r.code || r.etape, d: ids(X.brouillon()) }); }
  // La grille de la catégorie de Vinted n'est pas connue : la page la demande quand on choisit la catégorie ; VRM la lit.
  { const X = monter({ src, propose: (f) => recevoir(f, MSG()) }); await X.grilles({ 1242: grille(['42']) }); const C = X.f.ctx, E = C.etapeFormulaire, gestes = [];
    C.etapeFormulaire = async (a, t, e, d) => { const r = await E(a, t, e, d); if (e === 'champ') { gestes.push(d.quoi); if (d.quoi === 'categorie' && d.id === 1234) await X.grilles(DEUX); } return r; };
    await creer(X); dit(JSON.stringify(ids(X.brouillon())) === '[1234,57]' && gestes[0] === 'categorie' && gestes.filter((g) => g === 'categorie').length === gestes.filter((g) => g === 'prix').length, 'C12 grille pas connue : apprise de la page en y choisissant la catégorie, une seule fois', { d: ids(X.brouillon()), gestes }); }

  // ── D. UN BROUILLON DÉJÀ CHEZ VINTED ──
  const ID = '20432342904';
  const publier = async (o = {}, m = MSG({ titre: 'Nike Air Max 90 blanches', titreC: 'x.title' })) => {
    const draft = { id: null, currency: 'EUR', temp_uuid: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', title: 'Mes bottes', description: 'très bon état', brand_id: 53, brand: 'Nike', catalog_id: null, price: '65', package_size_id: 1, color_ids: [12], assigned_photos: [{ id: 501, orientation: 0 }, { id: 502, orientation: 0 }], item_attributes: [{ code: 'condition', ids: [2] }], ...o }; let fini = false;
    const at = new Date().toISOString(), X = monter({ src, lignes: { harvest_111_listings: { capturedAt: at, payload: { items: [{ id: ID, is_draft: true }] } }, ['vinted_brouillon_' + ID]: { id: ID, uid: '111', corps: JSON.stringify({ draft, feedback_id: null, parcel: null, push_up: false, upload_session_id: draft.temp_uuid }), etat: 'brouillon' } },
      enLigne: (e) => (e.methode === 'GET' && /item_upload\/items\/\d+$/.test(e.chemin) ? { status: 200, body: { item: { ...draft, id: Number(ID), user_id: 111, price: { amount: '65.0', currency_code: 'EUR' }, photos: [{ id: 501 }, { id: 502 }], is_draft: !fini } } } : /completion$/.test(e.chemin) ? (fini = true, { status: 200, body: { item: { id: Number(ID) } } }) : null) });
    if (m) await recevoir(X.f, m); let r; try { r = await X.f.ctx.publierBrouillon({ cmd: 'publierBrouillon', uid: '111', draftId: ID, confirme: true }); } catch (e) { r = { erreur: e.message }; }
    const c = X.f.j.vinted.find((e) => /completion$/.test(e.chemin)); return { r, X, d: c ? JSON.parse(c.corps).draft : null };
  };
  { const { r, d, X } = await publier(); dit(d && Number(d.catalog_id) === 1234 && [undefined, 'Mes bottes'].includes(d.title) && r.categorie && r.categorie.chemin === F && X.ia === 0 && !r.titreVinted, 'D1 sans catégorie : celle que Vinted avait proposée pour ses photos, dite, sans demander à l’IA ; SON titre reste', { r, d, ia: X.ia }); }
  { const { r, d } = await publier({ title: '' }); dit(d && d.title === 'Nike Air Max 90 blanches' && r.titreVinted === d.title, 'D2 sans titre : celui de Vinted, dit « à vérifier »', { r, d }); }
  { const { d } = await publier({ catalog_id: 1243 }); dit(d && [undefined, 1243].includes(d.catalog_id), 'D3 la catégorie déjà posée ne bouge pas', d); }
  { const { d } = await publier({}, null); dit(d && Number(d.catalog_id) !== 1234 && Number(d.catalog_id) > 0, 'D4 aucune proposition ⇒ la chaîne d’avant', d && d.catalog_id); }
  return { ok, rouges };
}

// ── A. LA PAGE ── (Chromium, aucun réseau : tout est servi ici)
async function jugerPage({ inject = lire(EXT, 'inject.js'), muet = false } = {}) {
  let ok = 0; const rouges = [], dit = (c, m, d) => { if (c) { ok++; if (!muet) console.log('✅ ' + m); } else { rouges.push(m); if (!muet) console.log('❌ ' + m + '  → ' + JSON.stringify(d === undefined ? null : d).slice(0, 420)); } };
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright')), U = '11111111-2222-3333-4444-555555555555';
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const json = (o) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  const essai = async (page, demandes, photo = true) => {
    const ctx = await nav.newContext(), pg = await ctx.newPage(), vus = [];
    await pg.route('**/*', (r) => { const u = new URL(r.request().url()); vus.push(r.request().method() + ' ' + u.pathname);
      if (/\/api\/v2\/photos$/.test(u.pathname)) return r.fulfill(json({ id: 70001, temp_uuid: U, url: 'https://images1.vinted.net/banc/70001.jpg' }));
      if (/banc-|\/drafts/.test(u.pathname)) return r.fulfill(json(/catalogue/.test(u.pathname) ? { liste: [{ id: 1243, title: 'Bottes' }] } : { propositions: [{ catalog_id: 1234, title: 'Nike Air Max 90', brand: { id: 53, title: 'Nike' }, price: 40 }] }));
      return r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>page</body></html>' }); });
    await pg.goto('https://www.vinted.fr' + page, { waitUntil: 'domcontentloaded' });
    await pg.evaluate(() => { window.__recu = []; window.chrome = { runtime: { getURL: (f) => 'about:blank#' + f, sendMessage: (m) => { window.__recu.push(m); }, id: 'banc' } }; });
    await pg.addScriptTag({ content: lire(EXT, 'content.js') }); await pg.addScriptTag({ content: inject });
    await pg.evaluate(async ({ demandes, photo, U }) => {
      if (photo) { const fd = new FormData(); fd.append('photo[type]', 'item'); fd.append('photo[file]', new Blob(['x'], { type: 'image/jpeg' }), 'p.jpg'); fd.append('photo[temp_uuid]', U); await (await fetch('/api/v2/photos', { method: 'POST', body: fd })).json(); await new Promise((r) => setTimeout(r, 60)); }
      for (const [m, u, b, xhr] of demandes) { if (xhr) await new Promise((res) => { const x = new XMLHttpRequest(); x.open(m, u); x.setRequestHeader('x-csrf-token', 'JETON-SECRET-DU-BANC'); x.onloadend = res; x.send(b ? JSON.stringify(b) : null); }); else await (await fetch(u, { method: m, headers: { 'x-csrf-token': 'JETON-SECRET-DU-BANC' }, ...(b ? { body: JSON.stringify(b) } : {}) })).text(); }
    }, { demandes, photo, U });
    await pg.waitForTimeout(350); const recu = (await pg.evaluate(() => window.__recu || [])).filter((m) => m && m.kind === 'suggestionVinted'); await ctx.close(); return { recu, vus };
  };
  try {
    const V = '/items/new', P = { photo_ids: [70001] };
    const a = await essai(V, [['POST', '/banc-idees/v1/idees', P], ['GET', '/banc-idees/v1/session/' + U, null, true]]);
    dit(a.recu.length === 2 && a.recu.every((m) => m.cats[0] && m.cats[0].id === '1234' && m.photos.join() === '70001' && m.from === 'cancale-content') && a.recu[0].titre === 'Nike Air Max 90' && a.recu[0].marque.id === '53', 'A1 la réponse à une demande qui cite sa photo est lue (fetch et XHR, identifiant ou session), et traverse content.js', a.recu);
    dit(a.recu.length && !/JETON|70001|11111111|"price"|:40\b/.test(JSON.stringify(a.recu.map((m) => ({ ...m, photos: 0 })))) && a.recu[0].forme.corps[0] === 'photo_ids[]:number', 'A2 ni jeton, ni identifiant, ni prix dans ce qui est transmis', a.recu.map((m) => m.forme));
    dit(a.recu.length && a.vus.filter((x) => /api|banc/.test(x)).length === 3, 'A3 aucune requête de plus que celles de la page', a.vus);
    const b = await essai(V, [['POST', '/banc-idees/v1/idees', { q: 'nike' }], ['POST', '/banc-idees/v1/idees', { ...P, catalog_id: 1242 }], ['POST', '/api/v2/item_upload/drafts', { draft: { assigned_photos: [{ id: 70001 }] } }], ['POST', '/banc-idees/v1/idees', { photo_ids: [700012] }]]);
    dit(a.recu.length && !b.recu.length, 'A4 photo pas citée, catégorie déjà dans la demande, brouillon enregistré, autre photo ⇒ rien', b.recu);
    const c = await essai('/catalog', [['POST', '/banc-idees/v1/idees', P]]), d = await essai(V, [['POST', '/banc-idees/v1/idees', P]], false);
    dit(a.recu.length && !c.recu.length && !d.recu.length, 'A5 hors de la page de vente, ou sans photo acceptée ⇒ rien', [c.recu, d.recu]);
    const e = await essai(V, [['POST', '/banc-catalogue/v1/choix', P]]); dit(e.recu.length === 1 && !e.recu[0].titre && e.recu[0].couples[0].t === 'Bottes', 'A6 une liste identifiant + libellé : transmise au juge, jamais prise pour un titre', e.recu);
    // Le VRAI vrm-formulaire.js : lire ce qui est affiché, sans cliquer.
    const ctx = await nav.newContext(), pg = await ctx.newPage(); await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<input id="category" value="Bottes"><input id="title"><input id="brand" value="Nike"><script>window.n=0;addEventListener("click",()=>n++,true)</script>' }));
    await pg.goto('https://www.vinted.fr' + V); await pg.addScriptTag({ content: lire(EXT, 'vrm-formulaire.js') }); const l = await pg.evaluate(async () => [await globalThis.__vrmFormulaire('lireRempli', {}), window.n]); await ctx.close();
    dit(l[0] && l[0].ok && l[0].categorie === 'Bottes' && l[0].titre === '' && l[0].marque === 'Nike' && l[1] === 0, 'A7 le vrai formulaire : ce qu’il affiche est lu, aucun clic', l);
  } finally { await nav.close(); }
  return { ok, rouges };
}

(async () => {
  const nav = !process.argv.includes('--sans-navigateur'), r = await juger(), p = nav ? await jugerPage() : { ok: 0, rouges: [] };
  const ko = r.rouges.length + p.rouges.length;
  console.log(`\n${ko ? '❌' : '✅'} audit-suggestions-vinted : ${r.ok + p.ok} vert(s), ${ko} rouge(s)`);
  if (ko) process.exit(1);
  if (process.argv.includes('--sans-mutation')) process.exit(0);
  const MUT = [
    ['une catégorie hors liste est prise', "find((x) => feuilles.has(String(x.id))) || l(msg.couples)", 'find((x) => x.id) || l(msg.couples)', /B4/],
    ['l’identifiant seul suffit', '&& libFiche(x.t) === libFiche(feuilleDe(x.id))', '', /B5/],
    ['la forme garde les identifiants', "(n ? obsCle(n) : '')", 'n', /B6/],
    ['la SIENNE est remplacée', 'let catParVRM = !!(f.remplisVRM && f.remplisVRM.categorie) && !(msg.reponses && msg.reponses.catalog_id != null);', 'let catParVRM = true;', /C5/],
    ['la taille n’est plus vérifiée', "(ta || !(eu.taille ||", '(true || !(eu.taille ||', /C7/],
    ['les photos d’un autre article suffisent', 'e.photos.every((p) => s.has(String(p)))', 'e.photos.some((p) => s.has(String(p)))', /C8/],
    ['ce qui était déjà affiché compte', 'avant && avant.ok && !avant.categorie ?', 'avant && avant.ok ?', /C11/],
    ['la proposition n’est plus lue pour un brouillon', 'const sv = avant ? null : await', 'const sv = true ? null : await', /D1/],
  ];
  const MUTP = [
    ['la photo citée n’est plus exigée', 'if (!cites.size) return;', "if (!cites.size) cites.add('1');", /A4/],
    ['une catégorie déjà choisie est prise pour une proposition', '(demande && proposeSugg(demande).cats.length)', 'false', /A4/],
    ['toute page compte', '|| !RE_PAGE_VENTE.test(location.pathname)', '', /A5/],
  ];
  let rate = 0; const DOS = fs.mkdtempSync(path.join(os.tmpdir(), 'sugg-'));
  const essayer = async (nom, s, de, vers, re, f) => { if (s.split(de).length !== 2) { rate++; console.log('❌ mutation introuvable : ' + nom); return; } const m = await f(s.replace(de, () => vers)), vu = m.rouges.some((x) => re.test(x)); if (!vu) rate++; console.log(`${vu ? '✅' : '❌'} mutation « ${nom} » ⇒ ${m.rouges.length} rouge(s)`); };
  for (const [n, de, vers, re] of MUT) await essayer(n, fs.readFileSync(SRC, 'utf8'), de, vers, re, (s) => { const c = path.join(DOS, 'background.js'); fs.writeFileSync(c, s); return juger({ src: c, muet: true }); });
  if (nav) for (const [n, de, vers, re] of MUTP) await essayer(n, lire(EXT, 'inject.js'), de, vers, re, (s) => jugerPage({ inject: s, muet: true }));
  fs.rmSync(DOS, { recursive: true, force: true });
  process.exit(rate ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
