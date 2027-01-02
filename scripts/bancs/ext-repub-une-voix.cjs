// ════════════════════════════════════════════════════════════════════════
//  BANC « UNE SEULE VOIX POUR LA REPUBLICATION » (30 déc., <repub-une-voix>)
//  Julien, après la carte refaite : « Il faut qu'il y en ait qu'un et qui annonce vraiment les republications. Parce que
//  tout ce qu'on contredit dans l'extension, tout à l'heure, c'était pas ouf. » Le même après-midi, la carte disait un état,
//  le pop-up « Session expirée » un autre, un pop-up « supprimée » un troisième, le robot et la pastille de la page le leur.
//  On EXÉCUTE le vrai background.js (le moteur de l'atelier, `_fond-vm.cjs`) face à un faux Vinted à état, et la VRAIE page :
//  le panneau (vrm-badge.js), l'écran sur Vinted (vrm-action.js), la boîte Tâches (vrm-taches.js), le robot et ses bulles
//  (vrm-capte.js). Une série de 2 articles inventés : l'ancienne du premier est SUPPRIMÉE, sa mise en ligne bute sur une
//  session expirée (401), la série attend, IL touche « Reprendre » après avoir rechargé, puis le second, puis la fin.
//  À CHAQUE étape, panneau fermé ET panneau ouvert (Annonces, puis Accueil) :
//   V1 · exactement UNE surface visible parle de la republication (la carte du panneau ouvert ; panneau fermé : la pastille
//        de la page, qui ouvre la carte) — ni bulle du robot, ni pop-up de retour, ni Tâches, ni bande du panneau ;
//        (31 déc., Julien : « un pop-up à côté de DF35 ») panneau ouvert, la voix est la PASTILLE à côté du compte (`vrm-pilule.js`) ;
//        sur Annonces on la touche : la carte est dans SON pop-up (même règle, même texte) ; sur l'Accueil, la pastille seule ;
//   V2 · son texte est celui de l'état de la série (« N sur M », l'article en cours, la phrase de SON état) ;
//   V3 · la fin : la carte dit « M articles republiés » ; au plus UNE notification (fermé), aucune bulle ;
//   V4 · les garde-fous : CE brouillon accepté UNE fois, aucun onglet OUVERT par VRM. Depuis le 31 déc. (<session-recharge-regle>) VRM
//        recharge lui-même SON onglet de travail : UNE fois, jamais un autre onglet ; Vinted refuse encore ⇒ « Connecte-toi à
//        Vinted », et PLUS RIEN ne part tant que la session n'est pas revenue (un second tour n'envoie ni ne recharge rien).
//  Données INVENTÉES (dépôt public). `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (V1).
//  Captures : $BANC_CAPTURES/ext-repub-une-voix/ (sinon le dossier temporaire).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const P = require('./_pont-panneau.cjs');
const EXT = P.EXT;
const lire = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-repub-une-voix') : path.join(require('os').tmpdir(), 'banc-ext-repub-une-voix');
fs.mkdirSync(SORTIE, { recursive: true });
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`); } };
const attendre = (ms) => new Promise((o) => setTimeout(o, ms));
const FOND = lire('background.js');
const FP = (() => { const m = /const FICHIERS_PANNEAU = (\[[^\]]*\])/.exec(FOND); return m ? JSON.parse(m[1]) : []; })();
const APRES = ['vrm-taches.js', 'vrm-action.js'].concat(FP.filter((f) => f !== 'vrm-depot.js'));
const UID = P.UID;
const IDS = ['111000', '111001'];
const TITRES = { 111000: 'Nike Air Max 90 blanches 39', 111001: 'Adidas Samba OG noires 40' };
const NUMS = { 111000: '120', 111001: '121' };
const NOUV = { 111000: '88001', 111001: '88002' };
const JETON = 'jeton-page-banc-0123456789';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (acc, expMs, n) => `${b64({ alg: 'HS256' })}.${b64({ account_id: Number(acc), exp: Math.floor(expMs / 1000), n })}.sig${n}`;
const REP_401 = { status: 401, body: { code: 100, message: 'Token expired', message_code: 'invalid_authentication_token' } };
const PHOTOS = (id) => [`https://images1.vinted.net/t/01_0121e_test${id}A1/f800/1.jpeg`, `https://images1.vinted.net/t/02_02248_test${id}B2/f800/2.jpeg`];
const MODELE = (id) => ({ item: { id: Number(id), title: TITRES[id], description: 'Très bon état, peu portées', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1],
  item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1, orientation: 0 }], photos: [{ id: 1, url: PHOTOS(id)[0], full_size_url: PHOTOS(id)[0] }], is_draft: false } });

// Le faux Vinted À ÉTAT : `v.session` décide de la mise en ligne ; l'ancienne et le brouillon de chaque article.
function vintedDe(v) {
  return (e) => {
    const m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin);
    if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
    if (e.methode === 'GET' && m && IDS.includes(m[1])) return v.ancienne[m[1]] === 'en-ligne' ? { status: 200, body: MODELE(m[1]) } : { status: 404, body: {} };
    if (e.methode === 'GET' && m && Object.values(NOUV).includes(m[1])) { const a = IDS.find((x) => NOUV[x] === m[1]); const b = v.brouillon[a]; return !b ? { status: 404, body: {} } : { status: 200, body: { item: { id: Number(m[1]), is_draft: b !== 'en-ligne', is_hidden: false, title: TITRES[a], photos: [{ id: 701, orientation: 0 }] } } }; }
    if (e.methode === 'GET' && /\/item_upload\/(colors)$/.test(e.chemin)) return { status: 404, body: {} };
    if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: ++v.nPhotos, orientation: 0, ai_detected: false, c2pa_read_error: false, digital_source_type: null } };
    if (e.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(e.chemin)) { const a = v.courant; v.brouillon[a] = 'brouillon'; v.nDrafts++; return { status: 200, body: { draft: { id: Number(NOUV[a]) } } }; }
    const c = /\/item_upload\/drafts\/(\d+)\/completion$/.exec(e.chemin);
    if (e.methode === 'POST' && c) { const a = IDS.find((x) => NOUV[x] === c[1]); (v.mel[a] = v.mel[a] || []).push(v.session === '401' ? 401 : 200); if (v.session === '401') return REP_401; v.brouillon[a] = 'en-ligne'; return { status: 200, body: { item: { id: Number(c[1]) } } }; }
    const d = /\/items\/(\d+)\/delete$/.exec(e.chemin);
    if (e.methode === 'POST' && d) { v.ancienne[d[1]] = 'partie'; v.supp[d[1]] = (v.supp[d[1]] || 0) + 1; return { status: 200, body: {} }; }
    if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: IDS.filter((a) => v.brouillon[a] === 'en-ligne').map((a) => ({ id: Number(NOUV[a]), is_draft: false })) } };
    return { status: 404, body: {} };
  };
}
const ATL = () => ({ v: 1, uid: UID, ids: IDS.slice(), i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 },
  reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: {}, noms: Object.fromEntries(IDS.map((id) => [id, { titre: TITRES[id], num: NUMS[id] }])) });

// Ce que montre la page, surface par surface : le texte VISIBLE de chaque bloc qui parle de la série.
const lirePage = (q) => {
  const vis = (e) => { if (!e || !e.getClientRects().length) return false; const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none' || Number(c.opacity) < 0.05) return false; const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
  const re = new RegExp(q.re, 'i');
  const ombre = (sel) => { const h = document.querySelector(sel); return h && h.shadowRoot; };
  const out = [];
  // Les blocs d'une ombre : le plus petit ancêtre « bloc » d'un texte qui en parle ; le plus haut gagne (un bloc = une surface).
  const blocs = (racine, nom, bloc, exclure) => {
    if (!racine) return;
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    const vus = new Set();
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = (n.textContent || '').trim(); if (!t || !re.test(t)) continue;
      const el = n.parentElement; if (!el || !vis(el) || (exclure && el.closest(exclure))) continue;
      if (el.closest('button:not([data-sr18-file]), select, option, [role="menuitem"], nav, [data-onglet-b]') && !el.closest('[role="status"], [role="alert"]')) continue;   // un verbe de bouton ou de menu n'annonce rien
      const b = (bloc && el.closest(bloc)) || el;
      if (!vus.has(b)) { vus.add(b); b.__vrmMot = t.slice(0, 60); }
    }
    const l = [...vus].filter((b) => ![...vus].some((o) => o !== b && o.contains(b)));
    for (const b of l) out.push({ ou: nom, mot: b.__vrmMot || '', texte: (b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240) });
  };
  const B = ombre('#vrm-badge');
  const carte = B && [...B.querySelectorAll('[data-sr18-carte]')].find(vis);
  const pil = B && [...B.querySelectorAll('[data-pl-b]')].find(vis), pop = B && B.querySelector('[data-pl-pop]:not([hidden])');
  if (pil && !(carte && pop && pop.contains(carte))) out.push({ ou: 'pilule', texte: (pil.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200) });
  if (carte) out.push({ ou: 'carte', texte: (carte.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 400), k: carte.getAttribute('data-sr18-carte') });
  blocs(B, 'panneau', 'section, [role="status"], [role="alert"], .ile7 > *, .ext6 > *, .geste6, .sec6, .note5, li, .rg6', '.sr18, [data-sr18-carte], .table6, [data-annonces], [data-annonce], [data-ann-bas], [data-ann-ligne], tr, [data-item-id]');
  blocs(ombre('#vrm-action'), 'ecran', '.pastille, .boite, [role="status"], [role="dialog"], section, div', null);
  blocs(ombre('#vrm-taches'), 'taches', '[data-tache], li, section, div', null);
  blocs(ombre('vrm-retour'), 'retour', '.bulle, [role="status"], div', null);
  blocs(ombre('vrm-robot'), 'robot', '.bulle, [role="status"], div', null);
  blocs(ombre('#vrm-ile'), 'ile', '.ile', null);
  // la file d'actions du panneau (« 1 action dans la file ») : le banc ne met dans la file QUE la série ⇒ une bande visible la redirait.
  { const fb = B && [...B.querySelectorAll('[data-file-bande]')].find(vis); if (fb) out.push({ ou: 'file', texte: (fb.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200) }); }
  return { surfaces: out, ouvert: !!(B && B.querySelector('.carte.on')) };
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const v = { ancienne: { 111000: 'en-ligne', 111001: 'en-ligne' }, brouillon: {}, mel: {}, supp: {}, nDrafts: 0, nPhotos: 500, session: 'ok', courant: '111000' };
  const lignes = {};
  for (const id of IDS) {
    lignes[`coffre_${UID}_${id}`] = { id, uid: UID, title: TITRES[id], price: 60, desc: 'Très bon état, peu portées', photos: PHOTOS(id) };
  }
  lignes.vrm_vinted_modele = Object.fromEntries(IDS.map((id) => [id, { corps: JSON.stringify(MODELE(id)), at: new Date().toISOString(), uid: UID }]));
  const m = await P.monde({ store: { __repubRequetes: true, vrmApparence: 'clair', vrmChoixComptes: { [UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } }, vrmAtelierRepub: ATL() }, lignes, vinted: vintedDe(v), cdn: () => ({ status: 200 }) });
  const f = m.f;
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (s) => (s === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.ctx.atelierVerifAvantSuite = async () => null;
  f.ctx.vigieEvenements = async () => null;   // la vigie de forme juge les réponses de ce faux Vinted (pas le sujet ici)
  const jeton = { 'www.vinted.fr': jwt(UID, Date.now() + 2 * 3600000, 1) };
  f.ctx.getCookie = async (dom, nom) => (nom === 'access_token_web' ? jeton[dom] || null : null);
  const notifs = []; f.ctx.chrome.notifications = { create(id, o, cb) { notifs.push({ id: String(id), t: String((o && o.title) || '') + ' ' + String((o && o.message) || '') }); if (typeof cb === 'function') cb(id); }, clear(id, cb) { if (typeof cb === 'function') cb(true); }, onClicked: { addListener() {} }, onButtonClicked: { addListener() {} }, onClosed: { addListener() {} } };
  const ouverts = []; { const cr = f.ctx.chrome.tabs.create; f.ctx.chrome.tabs.create = (o, cb) => { ouverts.push('create:' + (o && o.url)); return cr ? cr(o, cb) : undefined; }; const rl = f.ctx.chrome.tabs.reload; f.ctx.chrome.tabs.reload = (...a) => { ouverts.push('reload:' + a[0]); return rl ? rl(...a) : undefined; }; }
  const forcerDus = () => { const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1; };
  const A = () => f.store.vrmAtelierRepub || {};
  const PA = (id) => (A().paires || {})[id] || {};
  const RE = ['republi', 'session', 'supprim', 'en ligne à', 'recharge', ...IDS.map((id) => TITRES[id]), ...IDS.map((id) => 'N° ?' + NUMS[id] + '\\b')].join('|');

  // Une étape : panneau fermé, puis ouvert sur Annonces, puis sur Accueil — chaque vue doit avoir UNE voix.
  const etape = async (nom, attendu) => {
    if (process.env.SANS_PAGE) { console.log(nom, A().etat, JSON.stringify(IDS.map((id) => PA(id)))); return []; }
    console.log(`\n── ${nom}  (série : ${A().etat}, ${IDS.map((id) => id + '=' + (PA(id).etape || 'attente') + (PA(id).session ? '+session' : '')).join(' ')})`);
    const t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, mobile: false, scheme: 'light', robot: true });
    await t.pg.evaluate((l) => { for (const js of l) { if (!js) continue; const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, APRES.map(lire));
    await t.pg.waitForTimeout(1600);
    const vues = [];
    const mesure = async (vue) => { const r = await t.pg.evaluate(lirePage, { re: RE }); vues.push({ vue, r }); await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-${vue}.jpg`), type: 'jpeg', quality: 55 }); return r; };
    await mesure('ferme');
    await t.montrer(); await t.pg.waitForTimeout(900);
    await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('[data-onglet-b="annonces"]')).find((x) => x.getClientRects().length); if (b) b.click(); });
    await t.pg.waitForTimeout(1300);
    // la pastille à côté du compte : on la touche, la carte est dans son pop-up
    await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('[data-pl-b]')).find((x) => x.getClientRects().length); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); });
    await t.pg.waitForTimeout(500);
    await mesure('annonces');
    await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('[data-onglet-b="accueil"]')).find((x) => x.getClientRects().length); if (b) b.click(); });
    await t.pg.waitForTimeout(1100);
    await mesure('accueil');
    const sansCompte = (x) => String(x || '').replace(/dans \d+( min \d+| s| min)/g, 'dans ·').replace(/\d{1,2}:\d{2}/g, 'hh:mm');
    const carteTxt = ((vues.find((x) => x.vue === 'annonces') || { r: { surfaces: [] } }).r.surfaces.find((x) => x.ou === 'carte') || {}).texte || '';
    for (const { vue, r } of vues) {
      console.log(`   · ${vue} : ${r.surfaces.map((s) => `[${s.ou}${s.mot ? ' «' + s.mot + '»' : ''}] ${s.texte.slice(0, 140)}`).join('  |  ') || '(rien)'}`);
      if (attendu === null) continue;
      const voix = r.surfaces, fin = attendu.fin === true;
      // Pendant la série : UNE voix partout (panneau ouvert sur Annonces : la carte ; ailleurs : la pastille de la page). Finie : la carte
      //    seule (panneau ouvert), rien d'autre ailleurs.
      if (fin && vue === 'accueil') dit(voix.length <= 1 && voix.every((x) => x.ou === 'pilule' && /\b2\b/.test(x.texte)), `V1 ${nom} · ${vue} : série finie, au plus la pastille du compte (« 2 en ligne »), rien d'autre`, voix.map((s) => s.ou + ': ' + s.texte.slice(0, 160)).join(' ‖ '));
      else if (fin && vue !== 'annonces') dit(voix.length === 0, `V1 ${nom} · ${vue} : série finie, rien d'autre que la carte n'en parle`, voix.map((s) => s.ou + ': ' + s.texte.slice(0, 160)).join(' ‖ '));
      // 2 janv. 2027 (Julien : « il faut quand même avoir le petit tableau de bord qui explique ce que VRM est en train de faire ») : sur Annonces, le
      //    tableau de bord est là, TOUJOURS, et la carte détaillée dans le pop-up que le banc vient d'ouvrir. Deux surfaces, la même règle, le même mot.
      else if (vue === 'annonces') dit(voix.length === 2 && voix.map((x) => x.ou).sort().join() === 'carte,panneau' && ['Connecte-toi', 'En ligne à', 'republiés'].every((m) => voix[0].texte.includes(m) === voix[1].texte.includes(m)), `V1 ${nom} · ${vue} : le tableau de bord et la carte du pop-up, d'accord, et rien d'autre`, voix.map((s) => s.ou + ': ' + s.texte.slice(0, 160)).join(' ‖ '));
      else dit(voix.length === 1 && voix[0].ou === (vue === 'annonces' ? 'carte' : vue === 'accueil' ? 'pilule' : 'ecran'), `V1 ${nom} · ${vue} : UNE seule surface parle de la republication (${vue === 'annonces' ? 'la carte, dans le pop-up de la pastille' : vue === 'accueil' ? 'la pastille à côté du compte' : 'la pastille de la page'})`, voix.map((s) => s.ou + ': ' + s.texte.slice(0, 160)).join(' ‖ '));
      const s = voix[0];
      if (!s) continue;
      if (s.ou === 'pilule') {   // la pastille du compte : « Republie k/2 », « Pause · <phrase de la carte> » ou « 2 en ligne » ; sa phrase courte est celle de la carte
        const ph = sansCompte(s.texte.split(' · ').slice(1).join(' · ').replace(/\s*≈.*$/, ''));
        dit((fin ? /\b2\b/.test(s.texte) : /\b[12]\/2\b|^Pause · /.test(s.texte)) && (!ph || sansCompte(carteTxt).includes(ph)), `V2 ${nom} · ${vue} : la pastille du compte suit la série et dit ce que dit la carte`, `pastille: ${s.texte} ‖ carte: ${carteTxt}`);
        continue;
      }
      dit(attendu.re.every((x) => x.test(s.texte)), `V2 ${nom} · ${vue} : son texte suit l'état de la série (${attendu.re.map(String).join(' ')})`, s.ou + ': ' + s.texte);
      // La pastille dit ce que dit la carte (la même règle) : sa phrase est dans la carte, mot pour mot (comptes à rebours mis à part).
      if (s.ou === 'ecran' && carteTxt) { const ph = sansCompte(s.texte.split(' · ').slice(2).join(' · ')), num = (s.texte.match(/\d+ sur \d+/) || [''])[0];
        dit(ph && sansCompte(carteTxt).includes(ph) && carteTxt.includes(num), `V2 ${nom} · ${vue} : la pastille dit la MÊME chose que la carte (« ${num} », « ${ph} »)`, `pastille: ${s.texte} ‖ carte: ${carteTxt}`); }
    }
    if (t.erreurs.length) dit(false, `${nom} : aucune erreur de page`, t.erreurs.join(' | '));
    await t.fermer();
    return vues;
  };

  // 1. Le premier article : coffre → brouillon → l'ancienne SUPPRIMÉE → mise en ligne planifiée.
  v.courant = '111000';
  await f.ctx.atelierRepubTick(Date.now()).catch((e) => console.log('tick', e && e.message));
  await attendre(300);
  await etape('1-supprimee', { re: [/0 sur 2/, /En ligne à/] });
  // 2. La mise en ligne bute sur la session expirée (401) : la série attend.
  v.session = '401'; forcerDus();
  await f.ctx.miseEnLigneTick().catch((e) => console.log('mel', e && e.message));
  await attendre(300);
  await etape('2-session', { re: [/0 sur 2/, /Connecte-toi à Vinted : VRM reprend seul/] });
  const avant2 = JSON.stringify({ mel: v.mel, ouverts }); forcerDus(); await f.ctx.miseEnLigneTick().catch(() => null); await attendre(300);
  dit(JSON.stringify({ mel: v.mel, ouverts }) === avant2, 'V4 session absente : un second tour n’envoie ni ne recharge rien', avant2 + ' ⇒ ' + JSON.stringify({ mel: v.mel, ouverts }));
  // 3. Il recharge l'onglet (jeton neuf) et touche « Reprendre » ⇒ CE brouillon est mis en ligne.
  jeton['www.vinted.fr'] = jwt(UID, Date.now() + 2 * 3600000, 2); delete (f.store.vrmCaptcha || {})[UID]; v.session = 'ok';
  const r3 = await f.envoyer({ from: 'vrm-badge', action: 'atelierReprendre', id: '111000', confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, id: 'x' }).catch((e) => ({ leve: e && e.message }));
  console.log('   reprendre →', JSON.stringify(r3 && { ok: r3.ok, code: r3.code }));
  forcerDus(); await f.ctx.miseEnLigneTick().catch(() => {}); await attendre(300);
  await etape('3-reprise', { re: [/1 sur 2/] });
  // 4. Le second article, puis la fin.
  // (la page du banc vient d'ouvrir Vinted : la discrétion d'ouverture — un garde-fou — est passée, comme 3 min plus tard)
  v.courant = '111001'; { const a = A(); a.prochain = 0; delete a.attente; f.store.vrmAtelierRepub = a; const o = f.store.vrmOuverture || {}; for (const k of Object.keys(o)) if (o[k]) o[k].depuis = Date.now() - 3600000; }
  { const r4 = await f.ctx.atelierRepubTick(Date.now()).catch((e) => ({ leve: e && e.message })); if (process.env.DEBUG) console.log('   tick4', JSON.stringify(r4), JSON.stringify({ e: A().etat, i: A().i, pr: A().prochain, p: A().pauseJusqua, p2: PA('111001'), att: A().attente })); } await attendre(200);
  await etape('4-prevue', { re: [/1 sur 2/, /En ligne à/] });
  for (let k = 0; k < 4 && PA('111001').etape !== 'fait'; k++) { forcerDus(); await f.ctx.miseEnLigneTick().catch((e) => console.log('mel2', e && e.message)); await attendre(400); }
  if (process.env.DEBUG) console.log('   P2', JSON.stringify(PA('111001')), JSON.stringify(f.j.vinted.slice(-12).map((x) => x.methode + ' ' + x.chemin)));
  await etape('5-fin', { fin: true, re: [/2 articles republiés/] });
  console.log('\n   notifications :', JSON.stringify(notifs), ' onglets :', JSON.stringify(ouverts), ' mel :', JSON.stringify(v.mel));
  if (!process.env.SANS_PAGE) {
    dit(A().etat === 'finie' && IDS.every((id) => PA(id).etape === 'fait'), 'la série finit : les deux articles faits', JSON.stringify(A().etat));
    dit(notifs.length <= 1, 'V3 au plus UNE notification pour toute la série', JSON.stringify(notifs));
    const onglets = (await f.ctx.chrome.tabs.query({})) || [], vinted = onglets.filter((t) => /^https:\/\/www\.vinted\.fr\//.test(String(t.url || ''))).map((t) => 'reload:' + t.id);
    dit(ouverts.length === 1 && vinted.includes(ouverts[0]), 'V4 aucun onglet ouvert ; l’onglet Vinted de VRM rechargé une seule fois', JSON.stringify({ ouverts, vinted }));
    dit(JSON.stringify(v.mel) === JSON.stringify({ 111000: [401, 401, 200], 111001: [200] }) && v.nDrafts === 2, 'V4 garde-fous : un brouillon par article ; CE brouillon refusé, refusé après le rechargement, puis accepté UNE fois ; aucun doublon', JSON.stringify({ mel: v.mel, drafts: v.nDrafts }));
    dit(v.supp['111000'] === 1 && v.supp['111001'] === 1, 'V4 chaque ancienne annonce supprimée une seule fois', JSON.stringify(v.supp));
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} banc ext-repub-une-voix : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
