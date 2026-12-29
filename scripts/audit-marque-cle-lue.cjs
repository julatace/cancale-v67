// ════════════════════════════════════════════════════════════════════════════
//  L'EXTENSION LIT LA MARQUE À CLÉ DU VENDEUR (1er déc., lot marque-cle-extension, extension 5.482.0 `marquecle`)
//
//  Julien (1er déc.) : « la reconnaissance d'image doit être fiable, les dossiers avec N° doivent être reconnus quand
//  ils sont publiés ». L'app pose sur les photos d'un dossier la marque À CLÉ (src/enAttente/filigraneCle.js : signal
//  tiré de SA clé `vrm_cle_marque`, contenu = identifiant opaque du dossier). L'EXTENSION la lit sur ses annonces Vinted,
//  Leboncoin et Vestiaire et range « k » + l'identifiant dans `photo_marque_*` ; l'app relie par `marqueId`.
//
//  Ce banc EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) sur des photos INVENTÉES (aucune donnée réelle) marquées
//  par la VRAIE règle de l'app, servies comme images1.vinted.net / img.leboncoin.fr / images.vestiairecollective.com :
//    C1  le bloc <filigrane-cle-regle> de background.js est la copie EXACTE de src/enAttente/filigraneCle.js ;
//    C2  la copie est enfermée : ses noms (`formeDe`…) ne remplacent pas ceux du fond ;
//    K1  photo marquée avec SA clé ⇒ « k » + SON identifiant (annonce en ligne ET vendue) ;
//    K2  photo sans marque ⇒ rien ; photo marquée par la clé d'un AUTRE vendeur ⇒ rien ;
//    K3  l'ancienne marque (le N°, 29 nov.) se lit toujours ; sans clé posée, elle seule ;
//    K4  50 photos IDENTIQUES marquées de 50 identifiants ⇒ chacune le sien ;
//    K5  Leboncoin et Vestiaire ⇒ `photo_marque_lbc` / `photo_marque_vc` ;
//    K6  la clé est lue par une PROJECTION de `main` (jamais `select=data`) ; lecture ratée ⇒ aucune image lue ni
//        notée (la photo est lue au tour suivant, une fois la clé relue) ;
//    K7  une image par tour, sans cookie, sur le budget de LECTURE ;
//    P1  les photos d'un dossier : la ligne `studio_photos_{N°}` puis ses pages `_s2`, `_s3`… dans l'ordre ; le N°120
//        jamais mêlé au N°12 ; une page pas lue ⇒ null (rien ne part) ; un dépôt prend jusqu'à 20 photos, SON ordre ;
//    P2  aucun lecteur des photos d'un dossier ne lit encore la seule première ligne ;
//    K9  (9 déc., 5.584 `marquev2`) eBay : la photo de SON annonce (`ebay_listings`) lue sur `i.ebayimg.com` (la plus grande,
//        s-l1600), sans cookie, sur un budget de LECTURE à part ⇒ `photo_marque_ebay` ; sans marque ⇒ rien ;
//    K10 (9 déc.) une photo marquée en VERSION 1 (avant le 9 déc.) se lit toujours ; une marquée en version 2 aussi (K1).
//  `--recopie` : recopie le bloc. `--mutation` : trois mutations (dans des COPIES de background.js) — clé ignorée à la
//  lecture, pages ignorées, clé pas lue prise pour « aucune clé » — chacune doit ROUGIR le banc ; rend 0 seulement si
//  toutes rougissent.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const REGLE = path.join(RACINE, 'src', 'enAttente', 'filigraneCle.js');
const ANCIENNE = path.join(RACINE, 'src', 'enAttente', 'filigrane.js');
const BLOC_RE = /\/\/ <filigrane-cle-regle>[^\n]*\n([\s\S]*?)\/\/ <\/filigrane-cle-regle>/;
const ENTETE = '// <filigrane-cle-regle> — COPIE de src/enAttente/filigraneCle.js (scripts/audit-marque-cle-lue.cjs --recopie). Ne pas modifier ici.\n';
const sansExport = (t) => t.replace(/^export /gm, '');
const blocAttendu = () => ENTETE + sansExport(fs.readFileSync(REGLE, 'utf8')).replace(/\s+$/, '') + '\n// </filigrane-cle-regle>';

if (process.argv.includes('--recopie')) {
  const bg = fs.readFileSync(BG, 'utf8');
  if (!BLOC_RE.test(bg)) { console.log('❌ marques <filigrane-cle-regle> introuvables dans background.js'); process.exit(1); }
  fs.writeFileSync(BG, bg.replace(BLOC_RE, () => blocAttendu()));
  console.log('✅ bloc <filigrane-cle-regle> recopié dans background.js');
  process.exit(0);
}

const MUTATIONS = {
  'cle-ignoree': ['    if (FILIGRANE_CLE.cleValide(cle)) {', '    if (false) {'],
  'pages-ignorees': ['...pages.flatMap((x) => x.photos)]', ']'],
  'accord-ignore': ['    if (ent.l.length >= ent.nb) {', '    if (ent.l.length >= 1) {'],
  'ebay-sans-budget': ["    const lu = await compterLecture('ebay:images', EMPREINTES_SITES_MAX_HEURE);", "    const lu = { ok: true };"],
  'cle-pas-lue': ["  if (!Array.isArray(r)) return null;\n  const c = r[0] && typeof r[0].cle", "  if (!Array.isArray(r)) return '';\n  const c = r[0] && typeof r[0].cle"],
};

// (27 déc.) QUATRE PARTIES EN MÊME TEMPS (`--partie=n`, un processus chacune) : 7 à 11 minutes d'affilée faisaient dépasser le temps du
// lot sur une machine lente. Mêmes scènes, mêmes contrôles : une partie qui meurt, qui ne juge rien ou qui rougit ⇒ ROUGE.
const PARTIES = 4, partieLue = Number((process.argv.find((a) => a.startsWith('--partie=')) || '').slice(9)) || 0;
const PARTIE = (n) => !partieLue || partieLue === n;
async function banc(src, titre) {
  let ok = 0, ko = 0;
  const dit = (v, t, d = '') => { if (v) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log('  ❌ ' + t + (d ? '  — ' + String(d).slice(0, 300) : '')); } };
  console.log('audit-marque-cle-lue — l’extension lit la marque à clé' + (titre ? ` (MUTATION : ${titre})` : ''));
  const bgTexte = fs.readFileSync(src, 'utf8');
  const b = BLOC_RE.exec(bgTexte);
  dit(b && ('// <filigrane-cle-regle>' + b[0].slice('// <filigrane-cle-regle>'.length)) === blocAttendu(), 'C1 · le bloc <filigrane-cle-regle> de background.js est la copie exacte de src/enAttente/filigraneCle.js', b ? 'différent : lancer --recopie' : 'absent');

  const K = await import(require('url').pathToFileURL(REGLE).href);
  const F = await import(require('url').pathToFileURL(ANCIENNE).href);
  const rnd = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function photo(seed, w = 480, h = 600) {
    const r = rnd(seed), d = new Uint8ClampedArray(w * h * 4);
    const cx = w * (0.3 + 0.4 * r()), cy = h * (0.3 + 0.4 * r()), rr = Math.min(w, h) * (0.2 + 0.15 * r());
    const c1 = [80 + 120 * r(), 80 + 120 * r(), 80 + 120 * r()];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, dans = (x - cx) ** 2 + (y - cy) ** 2 < rr * rr;
      const fond = 200 + 30 * Math.sin(x / 37 + seed) * Math.cos(y / 53);
      for (let c = 0; c < 3; c++) d[i + c] = (dans ? c1[c] + 25 * Math.sin((x + y) / 9) : fond) + (r() - 0.5) * 14;
      d[i + 3] = 255;
    }
    return { w, h, data: d };
  }
  // Deux clés INVENTÉES : celle du vendeur, celle d'un autre vendeur.
  const CLE = Array.from({ length: 32 }, (_, i) => ((i * 37 + 11) & 255).toString(16).padStart(2, '0')).join('');
  const AUTRE = Array.from({ length: 32 }, (_, i) => ((i * 91 + 200) & 255).toString(16).padStart(2, '0')).join('');
  const aCle = (p, id, cle = CLE) => { const q = { w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) }; if (!K.poserMarqueCle(q.data, q.w, q.h, { cle, id })) throw new Error('pose'); return q; };
  const aCleV1 = (p, id, cle = CLE) => { const q = { w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) }; if (!K.poserMarqueCle(q.data, q.w, q.h, { cle, id, version: 1 })) throw new Error('pose v1'); return q; };
  const aNum = (p, n) => { const q = { w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) }; if (!F.poserFiligrane(q.data, q.w, q.h, String(n))) throw new Error('pose'); return q; };
  const IMAGES = new Map();
  const servir = (nom, img) => { IMAGES.set(nom, img); return nom; };
  const uV = (nom) => `https://images1.vinted.net/tc/inv/${nom}.jpeg?s=sig`;
  const uL = (nom) => `https://img.leboncoin.fr/api/v1/lbcpb1/images/inv/${nom}.jpg?rule=ad-image`;
  const uE = (nom) => `https://i.ebayimg.com/images/g/${nom}/s-l500.jpg`;
  const uC = (nom) => `https://images.vestiairecollective.com/images/resized/w=256,q=75/produit/${nom}.jpg`;
  const base1 = photo(1), base2 = photo(2), base3 = photo(3);
  servir('a1', aCle(base1, 4242)); servir('s1', aCle(base2, 90001));
  servir('n1', base3); servir('o1', aCle(base1, 4243, AUTRE)); servir('v1', aNum(base2, 217));
  servir('l1', aCle(photo(5), 51000)); servir('l2', photo(6)); servir('c1', aCle(photo(7), 52000));
  const maintenant = Date.now(), sec = (ms) => Math.floor(ms / 1000);
  const mainDe = (o) => Object.assign({ vrm_fiches_neuves: { f1: { id: 'f1', numero: '12', origine: 'en-attente', marquees: true, marqueId: 4242, creeAt: new Date(maintenant - 3 * 864e5).toISOString() } } },
    o.sansCle ? {} : { vrm_cle_marque: { v: 1, cle: CLE, at: new Date(maintenant - 4 * 864e5).toISOString() } });
  const item = (id, nom, extra = {}) => Object.assign({ id, title: 'Nike', photo: { url: uV(nom), high_resolution: { timestamp: sec(maintenant - 864e5) } } }, extra);
  const lignesDe = (o = {}) => Object.assign({
    main: mainDe(o),
    harvest_111_listings: { payload: { items: o.items || [item(1001, 'a1'), item(1002, 's1', { is_closed: true, item_closing_action: 'sold' }), item(1003, 'n1'), item(1004, 'o1'), item(1005, 'v1')] } },
    vinted_item_details: {},
    lbc_listings: { items: o.lbc || {} }, vc_listings: { items: o.vc || {} }, ebay_listings: { items: o.ebay || [] },
  }, o.lignes || {});
  const { faireFond } = require('./_fond-vm.cjs');
  const nouveau = (o = {}) => {
    const f = faireFond({ src, lignes: lignesDe(o), connecte: '111', lectureKO: o.lectureKO,
      comptes: [{ vinted_user_id: '111', login: 'a', domain: 'www.vinted.fr', access_token: 'j' }],
      store: Object.assign({ vrmLbcTransport: o.lbcTab ? { 21: { source: 'prive', compte: 'lbc-account:987', at: Date.now() } } : {}, vrmVcOnglets: o.vcTab ? { 22: { compte: 'vcmoi' } } : {} }, o.store || {}),
      onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 21, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', status: 'complete' }, { id: 22, url: 'https://fr.vestiairecollective.com/', status: 'complete' }] });
    f.ctx.createImageBitmap = async (blob) => { const nom = await blob.text(); const im = IMAGES.get(nom); if (!im) throw new Error('illisible'); return { nom, width: im.w, height: im.h, close() {} }; };
    f.ctx.OffscreenCanvas = function (w, h) { this.width = w; this.height = h; let bm = null; this.getContext = () => ({ drawImage(x) { bm = x; }, getImageData: () => ({ data: new Uint8ClampedArray(IMAGES.get(bm.nom).data) }), set imageSmoothingQuality(_) {} }); };
    const fetch0 = f.ctx.fetch; f.images = []; f.base = [];
    f.ctx.fetch = async (u, opts) => {
      const s = String(u);
      const m = /^https:\/\/(images1\.vinted\.net|img\.leboncoin\.fr|images\.vestiairecollective\.com)\/.*\/([^/?]+)\.jpe?g/.exec(s);
      const me = /^https:\/\/i\.ebayimg\.com\/images\/g\/([^/]+)\/s-l\d+\.jpg$/.exec(s);
      if (me) { f.images.push({ u: s, cred: opts && opts.credentials, nom: me[1] }); return { ok: true, status: 200, headers: { get: (k) => (/content-type/i.test(k) ? 'image/jpeg' : null) }, blob: async () => new Blob([me[1]]) }; }
      if (m) { f.images.push({ u: s, cred: opts && opts.credentials, nom: m[2] }); return { ok: true, status: 200, headers: { get: (k) => (/content-type/i.test(k) ? 'image/jpeg' : null) }, blob: async () => new Blob([m[2]]) }; }
      if (/\/rest\/v1\//.test(s)) f.base.push(decodeURIComponent(s));
      return fetch0(u, opts);
    };
    return f;
  };
  const libre = (f) => { delete f.store.vrmMarquesDerniere; delete f.store.vrmEmpreintesDerniere; delete f.store.vrmEmpreintesSitesDerniere; delete f.store.vrmLectures; delete f.store.vrmEmpreintesTour; delete f.store.vrmActiviteVinted; };
  const tours = async (f, n) => { for (let i = 0; i < n; i++) { libre(f); await f.ctx.marquesUnTour(); } };
  const marques = (f, id) => { const l = f.lignes[id]; return (l && l.payload && l.payload.marques) || {}; };

  if (typeof faireFond !== 'function') { dit(false, 'banc absent'); return { ok, ko }; }
  const f0 = nouveau();
  if (typeof f0.ctx.marquesUnTour !== 'function' || typeof f0.ctx.cleMarqueVendeurLue !== 'function') {
    dit(false, 'K0 · `marquesUnTour` et `cleMarqueVendeurLue` existent dans le fond');
  } else if (PARTIE(1)) {
    // C2 · enfermée : `formeDe` du fond reste celle du fond (un argument « data » → une liste), pas celle de la règle.
    { let r; try { r = f0.ctx.formeDe(CLE); } catch (e) { r = 'erreur'; }
      dit(Array.isArray(r) && typeof f0.ctx.lireMarqueCle === 'undefined' && typeof f0.ctx.poserMarqueCle === 'undefined', 'C2 · la copie est enfermée : `formeDe` du fond intact, rien de la règle à la racine', JSON.stringify(r).slice(0, 80)); }
    // K7 · une image par tour, sans cookie
    await f0.ctx.marquesUnTour();
    dit(f0.images.length === 1 && f0.images[0].cred === 'omit', 'K7 · UNE image par tour, SANS cookie', JSON.stringify(f0.images));
    // L'heure de la 1re image est VÉRIFIÉE, puis ramenée à maintenant : sur une machine lente (356 s, 27 déc.) les 45 s passaient
    // pour de vrai entre les deux tours, et le contrôle jugeait la machine. 45 s d'attente ⇒ une image part de nouveau.
    const notee = Number(f0.store.vrmMarquesDerniere) || 0;
    if (notee) f0.store.vrmMarquesDerniere = Date.now();
    await f0.ctx.marquesUnTour();
    dit(f0.images.length === 1 && notee >= maintenant, 'K7 · l’écart entre deux images tenu', `${f0.images.length} · notée ${notee}`);
    await tours(f0, 8);
    const m = marques(f0, 'photo_marque_111');
    dit(m['1001'] === 'k4242' && m['1002'] === 'k90001', 'K1 · marque à clé lue ⇒ « k » + SON identifiant (en ligne : k4242, VENDUE : k90001)', JSON.stringify(m));
    dit(!('1003' in m) && !('1004' in m), 'K2 · photo sans marque ⇒ rien ; marquée par la clé d’un AUTRE vendeur ⇒ rien', JSON.stringify(m));
    dit(m['1005'] === '217', 'K3 · l’ancienne marque (le N°) se lit toujours', JSON.stringify(m));
    dit(['a1', 's1', 'n1', 'o1', 'v1'].every((x) => f0.images.some((i) => i.nom === x)) && f0.images.length === 5, 'K7 · chaque photo lue une fois, jamais relue', f0.images.map((x) => x.nom).join(','));
    // K6 · projection de `main`
    const mains = f0.base.filter((u) => /id=eq\.main\b/.test(u));
    const selData = mains.filter((u) => { const s = (/[?&]select=([^&]*)/.exec(u) || [])[1] || ''; return !s || s.split(',').some((c) => /^(\w+:)?data$/.test(c.trim())); });
    dit(mains.some((u) => /select=cle:data->vrm_cle_marque->>cle/.test(u)) && !selData.length, 'K6 · la clé est lue par une PROJECTION de `main` (`data->vrm_cle_marque->>cle`), jamais `select=data`', JSON.stringify(selData.concat(mains)).slice(0, 300));
    // K7 · budget de lecture
    { const g = nouveau(); await g.ctx.marquesUnTour(); const n = Object.keys(g.store.vrmLectures || {}).reduce((s, k) => s + (g.store.vrmLectures[k] || []).length, 0);
      dit(g.images.length === 1 && n >= 1 && !g.store.vrmActions, 'K7 · chaque image compte sur le budget de LECTURE (aucune action)', JSON.stringify({ img: g.images.length, lectures: g.store.vrmLectures })); }
  }
  // K6 · la clé pas lue ⇒ aucune image, rien noté ; relue ⇒ la photo est lue
  if (PARTIE(2)) { let panne = true;
    const g = nouveau({ items: [item(1001, 'a1')], lectureKO: (u) => panne && /vrm_cle_marque/.test(u) });
    await tours(g, 3);
    const rien = g.images.length === 0 && !Object.keys(g.store.vrmMarquesMemo || {}).length && !Object.keys(marques(g, 'photo_marque_111')).length;
    // 5.818 : après plusieurs réponses ratées, les lectures de confort se taisent le temps d'une pause (5 s à 2 min) : elle est écoulée ici.
    panne = false; require('vm').runInContext("if (typeof _base === 'object') { _base.jusqua = 0; _base.essai = 0; }", g.ctx); await tours(g, 2);
    dit(rien && marques(g, 'photo_marque_111')['1001'] === 'k4242', 'K6 · clé pas lue ⇒ aucune image lue ni notée ; clé relue ⇒ la photo est lue (k4242)', JSON.stringify({ rien, img: g.images.length, m: marques(g, 'photo_marque_111') })); }
  // K3 · sans clé posée : l'ancienne marque seule
  if (PARTIE(2)) { const g = nouveau({ sansCle: true, items: [item(1001, 'a1'), item(1005, 'v1')] }); await tours(g, 4);
    const m = marques(g, 'photo_marque_111');
    dit(m['1005'] === '217' && !('1001' in m), 'K3 · aucune clé posée ⇒ l’ancienne marque seule (217), rien d’inventé pour la marque à clé', JSON.stringify(m)); }
  // K4 · 50 photos identiques, 50 identifiants
  if (PARTIE(3)) { const items = [], ids = [];
    for (let i = 0; i < 50; i++) { const id = 100000 + i * 7919; ids.push(id); servir('z' + i, aCle(base1, id)); items.push(item(5000 + i, 'z' + i)); }
    const g = nouveau({ items }); await tours(g, 52);
    const m = marques(g, 'photo_marque_111');
    const justes = items.filter((it, i) => m[String(it.id)] === 'k' + ids[i]).length;
    dit(justes === 50 && Object.keys(m).length === 50, 'K4 · 50 photos IDENTIQUES marquées de 50 identifiants ⇒ chacune LE SIEN', `${justes}/50 · ${Object.keys(m).length} rangées`); }
  // K5 · Leboncoin et Vestiaire
  if (PARTIE(2)) { const g = nouveau({ items: [], lbcTab: true, vcTab: true,
      lbc: { 77001: { id: 77001, account: 'lbc-account:987', subject: 'Paire', status: 'active', images: [uL('l1')] }, 77002: { id: 77002, account: 'lbc-account:987', subject: 'Autre', status: 'active', images: [uL('l2')] } },
      vc: { 41234567: { compte: 'vcmoi', titre: 'Paire V', statut: 'en vente', photo: uC('c1') } } });
    await tours(g, 6);
    const ml = marques(g, 'photo_marque_lbc'), mc = marques(g, 'photo_marque_vc');
    dit(ml['77001'] === 'k51000' && !('77002' in ml), 'K5 · Leboncoin : marque à clé ⇒ `photo_marque_lbc` k51000 ; sans marque ⇒ rien', JSON.stringify(ml));
    dit(mc['41234567'] === 'k52000', 'K5 · Vestiaire : marque à clé ⇒ `photo_marque_vc` k52000', JSON.stringify(mc)); }
  // K8 · (5.603, `marquetoutes` — décision de Julien du 11 déc. : « filigrane = cet article à 100 %, jamais de doute ») : la
  //      PREMIÈRE photo filigranée de l'annonce, dans SON ordre, décide, dès que toutes les photos d'AVANT elle sont lues
  //      (une photo sans marque devant elle n'empêche rien, une photo pas encore lue devant elle ATTEND). Avant (5.484) deux
  //      identifiants différents ne rangeaient rien : c'était le « doute » retiré. Aucune marque sur toutes ⇒ rien rangé.
  if (PARTIE(4)) { servir('d1', aCle(photo(11), 7001)); servir('d2', aCle(photo(12), 7001));
    servir('e1', aCle(photo(13), 7002)); servir('e2', aCle(photo(14), 7003));
    servir('h1', aCle(photo(15), 7004)); servir('h2', photo(16));
    servir('f1', photo(17)); servir('f2', aCle(photo(18), 7005));
    servir('n1', photo(19)); servir('n2', photo(20));
    const g = nouveau({ items: [item(2001, 'd1'), item(2002, 'e1'), item(2003, 'h1'), item(2004, 'f1'), item(2005, 'n1')],
      lignes: { vinted_item_details: { 2001: { photos: [uV('d2')] }, 2002: { photos: [uV('e2')] }, 2003: { photos: [uV('h2')] }, 2004: { photos: [uV('f2')] }, 2005: { photos: [uV('n2')] } } } });
    await tours(g, 5);
    const m5 = Object.assign({}, marques(g, 'photo_marque_111'));
    await tours(g, 10);
    const m = marques(g, 'photo_marque_111');
    dit(m5['2001'] === 'k7001' && m5['2002'] === 'k7002' && m5['2003'] === 'k7004' && !('2004' in m5) && !('2005' in m5)
      && m['2001'] === 'k7001' && m['2002'] === 'k7002' && m['2003'] === 'k7004' && m['2004'] === 'k7005' && !('2005' in m) && g.images.length === 7,
      'K8 · la 1re photo filigranée décide (SON ordre) : k7001, k7002 (la 2e photo ne la contredit pas), k7004 ; une 1re sans marque ⇒ la 2e décide (k7005) une fois lue ; aucune marque ⇒ rien ; une annonce décidée ne relit plus ses autres photos (7 images, pas 10)', JSON.stringify({ apres5: m5, m, img: g.images.length })); }
  // K9 · eBay (5.584) : la photo de SON annonce, la plus grande, sans cookie, budget de LECTURE à part.
  if (PARTIE(2)) { servir('b1', aCle(photo(21), 53000)); servir('b2', photo(22));
    const g = nouveau({ items: [], ebay: [{ itemId: '123456789012', photo: uE('b1'), depuis: new Date(maintenant - 864e5).toISOString() }, { itemId: '123456789013', photo: uE('b2'), depuis: new Date(maintenant - 864e5).toISOString() }] });
    await tours(g, 1);
    const lect = ((g.store.vrmLectures || {})['ebay:images'] || []).slice();   // (`libre` vide le budget à chaque tour : lu après UN tour)
    await tours(g, 3);
    const me = marques(g, 'photo_marque_ebay');
    dit(me['123456789012'] === 'k53000' && !('123456789013' in me) && g.images.length === 2 && g.images.every((i) => i.cred === 'omit' && /\/s-l1600\.jpg$/.test(i.u)) && lect.length === 1,
      'K9 · eBay : marque ⇒ `photo_marque_ebay` k53000 ; sans marque ⇒ rien ; la plus grande image (s-l1600), sans cookie, budget de LECTURE à part', JSON.stringify({ me, img: g.images.map((i) => i.u), lect: lect.length })); }
  // K10 · compatibilité : une photo marquée en version 1 (avant le 9 déc.) se lit toujours.
  if (PARTIE(2)) { servir('w1', aCleV1(photo(23), 61000));
    const g = nouveau({ items: [item(3001, 'w1')] }); await tours(g, 2);
    const m = marques(g, 'photo_marque_111');
    dit(m['3001'] === 'k61000', 'K10 · une photo marquée en VERSION 1 se lit toujours (k61000)', JSON.stringify(m)); }
  // P1 · les pages du dossier
  if (PARTIE(2)) { const ph = (n, k) => Array.from({ length: n }, (_, i) => ({ id: `${k}-${i}`, img: 'data:image/jpeg;base64,QUFB' }));
    const lignes = { studio_photos_12: { photos: ph(12, 'a') }, studio_photos_12_s2: { photos: ph(12, 'b') }, studio_photos_12_s3: { photos: ph(1, 'c') }, studio_photos_120: { photos: ph(3, 'x') }, studio_photos_120_s2: { photos: ph(2, 'y') } };
    let panne = false;
    const g = faireFond({ src, lignes, lectureKO: (u) => panne && /_s\*/.test(u) });
    const fx = g.ctx.photosStudioToutes;
    if (typeof fx !== 'function') dit(false, 'P1 · `photosStudioToutes` existe dans le fond');
    else {
      const t = await fx('12'), t120 = await fx('120');
      const ordre = t && t.map((p) => p.id).join(',') === [...ph(12, 'a'), ...ph(12, 'b'), ...ph(1, 'c')].map((p) => p.id).join(',');
      dit(Array.isArray(t) && t.length === 25 && ordre, 'P1 · la ligne du N° puis ses pages _s2, _s3, dans l’ordre (25 photos)', t ? t.length : String(t));
      dit(Array.isArray(t120) && t120.length === 5 && !t.some((p) => /^[xy]-/.test(p.id)) && !t120.some((p) => /^[abc]-/.test(p.id)), 'P1 · le N°120 jamais mêlé au N°12', JSON.stringify((t120 || []).map((p) => p.id)));
      panne = true; const k = await fx('12'); panne = false;
      dit(k === null, 'P1 · une page pas lue ⇒ null (rien ne part)', JSON.stringify(k).slice(0, 80));
      const ga = g.ctx.__gardesApp;
      const ordreVoulu = [...ph(12, 'b'), ...ph(12, 'a'), ...ph(1, 'c')].map((p) => p.id);
      const d = ga && ga.photosDepot ? ga.photosDepot({ depot: { photos: ordreVoulu, couverture: 'c-0' } }, t) : null;
      dit(d && !d.erreur && d.photos.length === 20 && d.photos[0].id === 'c-0' && d.photos[1].id === 'b-0' && d.photos[13].id === 'a-0' && d.photos[19].id === 'a-6', 'P1 · un dépôt prend 20 photos (le maximum de Vinted), SON ordre, la couverture en 1re — une photo de la 2e page n’est plus « absente »', JSON.stringify(d && { n: d.photos.length, e: d.erreur, ids: d.photos.slice(0, 3).map((p) => p.id) }));
    }
  }
  // P2 · plus aucun lecteur de la seule première ligne
  if (PARTIE(2)) { const code = bgTexte;
    const seuls = (code.match(/sbGet\([^)]*studio_photos_'\s*\+\s*cleNum\(/g) || []).length;
    // (18 déc., 5.690) photosStudioFiche passe par photosStudioFicheDet (version détourée choisie) : le corps lu est celui des deux.
    const corps = ((code.match(/async function photosStudioFiche\([\s\S]*?\n}\n/) || [''])[0]) + ((code.match(/async function photosStudioFicheDet\([\s\S]*?\n}\n/) || [''])[0]);
    dit(seuls === 0 && /photosStudioToutes\(/.test(corps), 'P2 · dépôt, « Autres sites » et Vestiaire lisent TOUTES les pages du dossier', `${seuls} lecture(s) de la seule 1re ligne`); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  return { ok, ko };
}

(async () => {
  if (process.argv.includes('--mutation')) {
    const bg = fs.readFileSync(BG, 'utf8'); let rougies = 0;
    for (const [nom, [avant, apres]] of Object.entries(MUTATIONS)) {
      if (!bg.includes(avant)) { console.log(`❌ mutation « ${nom} » introuvable`); process.exit(1); }
      const src = path.join(os.tmpdir(), `bg-marque-cle-${nom}-${process.pid}.js`);
      fs.writeFileSync(src, bg.replace(avant, apres));
      const r = await banc(src, nom);
      try { fs.unlinkSync(src); } catch (_) {}
      if (r.ko) rougies++; else console.log(`❌ la mutation « ${nom} » passe : le banc ne la voit pas`);
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(rougies === n ? `\n✅ les ${n} mutations ROUGISSENT le banc (il sait échouer)` : `\n❌ ${n - rougies} mutation(s) passent`);
    process.exit(rougies === n ? 0 : 1);
  }
  if (!partieLue && !process.argv.includes('--une')) {
    const { spawn } = require('child_process');
    const R = await Promise.all(Array.from({ length: PARTIES }, (_, k) => new Promise((fini) => {
      const c = spawn(process.execPath, [__filename, ...process.argv.slice(2), `--partie=${k + 1}`]); let t = '';
      c.stdout.on('data', (d) => { t += d; }); c.stderr.on('data', (d) => { t += d; });
      c.on('close', (code) => { const m = /(\d+) vert\(s\), (\d+) rouge\(s\)/.exec(t); console.log(`── partie ${k + 1}\n${t.trim()}`); fini({ code, ok: m ? Number(m[1]) : 0, ko: m ? Number(m[2]) : 1 }); });
    })));
    const ok = R.reduce((s, r) => s + r.ok, 0), ko = R.reduce((s, r) => s + r.ko, 0), mortes = R.filter((r) => r.code !== 0 || r.ok < 2).length;
    console.log(`\n${ko || mortes ? '❌' : '✅'} audit-marque-cle-lue : ${ok} vert(s), ${ko} rouge(s), ${mortes} partie(s) sans conclusion`);
    process.exit(ko || mortes ? 1 : 0);
  }
  const i = process.argv.indexOf('--src');
  const r = await banc(i > 0 ? path.resolve(process.argv[i + 1]) : BG, '');
  process.exit(r.ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
