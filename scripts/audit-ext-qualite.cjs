#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  LA QUALITÉ DES ANNONCES (23 déc., ext-qualite, extension 5.782) — idées 4 à 7 validées par Julien (« vas-y fais tout »)
//
//  Cet audit EXÉCUTE le VRAI `background.js` (scripts/_fond-vm.cjs : fausse base à état, projections appliquées) et les
//  VRAIES règles qu'il embarque (GARDES_APP = src/qualite/annonces.js + src/qualitePhoto.js, recopiées par esbuild).
//   A. « Ne plaisent pas » : seuils écrits (≥ 150 vues, ≤ 1 favori, ≥ 7 j) ; vues, favoris ou date pas lus ⇒ pas su, rien signalé.
//   B. Photos : calibrage sur des images FABRIQUÉES (nette et claire ⇒ rien ; sombre ; floue) ; « petite » sous 600 px de
//      côté court (1080 × 1440 et 640 × 640 ne le sont pas ; 480 × 640 et 300 × 300 le sont) ; conseil nommé par photo.
//   C. « Publiée deux fois » par IDENTITÉ seulement : 50 annonces identiques (titre, marque, taille, prix) aux photos
//      différentes ⇒ AUCUN doublon ; le même N° sur deux photos différentes ⇒ aucun ; la même photo exacte ⇒ un groupe.
//   D. Le ZIP : valide (signatures, CRC-32 recalculé indépendamment, noms UTF-8), CSV avec BOM et « ; ».
//   E. Le panneau (`carteListes`) : `froides` et `deuxFois` du compte de l'onglet ; dressing « à confirmer » ⇒ null (pas su).
//   F. L'export dans le fond : SON toucher ⇒ zip téléchargé (CSV, JSON, LISEZMOI, photos) ; manques comptés ; photos par
//      la file Vinted UNE à la fois, sans cookie ; 429 ⇒ « coupé » (frein), rien relancé seul ; « Reprendre » ne refait pas
//      les photos déjà là ; pause Vinted ⇒ aucune image demandée ; worker tué ⇒ « coupé » ; photos rangées effacées à la fin.
//   G. « Tes photos » de la fiche À publier : le fond nomme la photo sombre et la petite, une photo illisible n'est pas jugée.
//  `--prouve` : chaque mutation de la règle ⇒ rouge, et le code d'avant (`--avant <ref>`, défaut origin/claude/ext-mesure-23dec) ⇒ rouge.
//  Données inventées (dépôt public).
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : null; })();
const SRC = argSrc || path.join(RACINE, 'vinted-sync-extension', 'background.js');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — a levé', e && (e.stack || e.message)); } };
const H = 3600000, J = 86400000, T0 = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const G = (f) => { try { return vm.runInContext('typeof GARDES_APP === "object" ? GARDES_APP : null', f.ctx); } catch (_) { return null; } };

// ── Images fabriquées (RGBA) ───────────────────────────────────────────────────────────────────────────────────────
function image(w, h, genre) {
  const p = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v;
    // nette : damier fin + bruit, lumineux ; sombre : le même, très bas ; floue : un dégradé lent, sans arête.
    const damier = (((x >> 3) + (y >> 3)) & 1) ? 230 : 60;
    const bruit = ((x * 7919 + y * 104729) % 37) - 18;
    if (genre === 'nette') v = damier + bruit;
    else if (genre === 'sombre') v = Math.round((damier + bruit) * 0.12);
    else v = 90 + Math.round(80 * Math.sin(x / w * Math.PI) * Math.cos(y / h * Math.PI / 2));   // floue
    const i = (y * w + x) * 4; p[i] = p[i + 1] = p[i + 2] = Math.max(0, Math.min(255, v)); p[i + 3] = 255;
  }
  return p;
}

// ── Un monde : le compte 111 dans l'onglet, son dressing, les détails captés ─────────────────────────────────────────────
const PH = (n) => `https://images1.vinted.net/t/01_${n}/f800/${n}.jpeg?s=abc`;
function itemV(id, o = {}) {
  return Object.assign({ id, title: 'Nike Air Max 90 blanc 42', price: { amount: '60.0', currency_code: 'EUR' }, brand: 'Nike', size: '42', status: 'Très bon état',
    view_count: 20, favourite_count: 3, is_draft: false, is_hidden: false, is_closed: false, is_reserved: false, url: `https://www.vinted.fr/items/${id}-nike`,
    photo: { url: PH(id), high_resolution: { timestamp: Math.floor((T0 - 30 * J) / 1000) } }, nPhotos: 1 }, o);
}
function monde({ cap = 20 * 60000, cdn = null, coffres = null } = {}) {
  const items = [
    itemV(111001, { view_count: 400, favourite_count: 0, nPhotos: 2 }),                       // ne plaît pas
    itemV(111002, { photo: { url: PH(111001), high_resolution: { timestamp: Math.floor((T0 - 10 * J) / 1000) } } }),   // même photo EXACTE que 111001
    itemV(111003, { nPhotos: 3, view_count: 149, favourite_count: 0 }),                       // 149 vues : pas signalée ; 2 photos sans adresse
    itemV(111004, { view_count: 900, favourite_count: 1, photo: { url: PH(111004), high_resolution: { timestamp: Math.floor((T0 - 3 * J) / 1000) } } }),   // 3 jours : trop tôt
    itemV(111005, { is_closed: true, item_closing_action: 'sold', view_count: 999, favourite_count: 0 }),                    // vendue : ni froide ni doublon
    itemV(111006, { view_count: 500, favourite_count: 2 }),                                    // 2 favoris : pas signalée
  ];
  const lignes = {
    main: { vinted_annonce_numeros: { 111001: { numero: '124', accountId: '111' }, 111003: { numero: '124', accountId: '111' } }, vinted_buyprice_by_num: {} },
    vinted_listing_dates: {},
    harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - cap), nItems: items.length, payload: { items } },
    vinted_item_details: {
      111001: { photos: [PH(111001), PH('111001b')], description: 'Très propres ; « boîte » d’origine\nTaille 42', readAt: T0 - J },
      111002: { photos: [PH(111001)], description: 'Doublon', readAt: T0 - J },
      111003: { photos: [PH(111003)], description: 'Trois photos', readAt: T0 - J },
      111005: { photos: [PH(111005)], description: 'Vendue', readAt: T0 - J },
      111006: { photos: [PH(111006), PH('404')], description: 'Une photo perdue', readAt: T0 - J },
      // 111004 : description jamais captée ⇒ vide, comptée
    },
    studio_photos_124: { photos: [{ img: 'data:image/jpeg;base64,TkVUVEU=' }, { img: 'data:image/jpeg;base64,U09NQlJF' }] },
    studio_photos_124_s2: { photos: [{ img: 'data:image/jpeg;base64,UEVUSVRF' }, { img: 'data:image/jpeg;base64,Q0FTU0VF' }, { img: 'pas-une-image' }] },
  };
  // (28 déc., v18-ebay) Les annonces ENREGISTRÉES (`coffre_{compte}_{id}`, toutes leurs photos), seulement pour le cas F6.
  if (coffres) for (const [id, ph] of Object.entries(coffres)) lignes[`coffre_111_${id}`] = { id, uid: '111', photos: ph };
  const f = faireFond({ src: SRC, connecte: '111', lignes, comptes: [{ vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr' }] });
  f.ctx.compteConnecte = async () => '111';
  f.ctx.retourSurVinted = async () => ({ ok: true });
  // Les images de Vinted : de VRAIS octets (une copie propre), chaque demande notée avec ses options.
  f.images = []; f.imagesEnVol = 0; f.imagesMaxEnVol = 0;
  const fetch0 = f.ctx.fetch;
  f.ctx.fetch = async (url, opts) => {
    const u = String(url);
    if (/^https:\/\/images\d*\.vinted\.net\//.test(u)) {
      f.images.push({ url: u, credentials: opts && opts.credentials });
      f.imagesEnVol++; f.imagesMaxEnVol = Math.max(f.imagesMaxEnVol, f.imagesEnVol);
      await attendre(1);
      f.imagesEnVol--;
      const r = cdn ? cdn(u) : (/404/.test(u) ? { status: 404 } : { status: 200 });
      const corps = Buffer.from('JPEG:' + u);
      const ab = corps.buffer.slice(corps.byteOffset, corps.byteOffset + corps.length);
      return { ok: r.status >= 200 && r.status < 300, status: r.status, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? (r.status === 200 ? 'image/jpeg' : 'text/html') : null) }, arrayBuffer: async () => ab };
    }
    if (u.startsWith('data:')) return { ok: true, status: 200, blob: async () => ({ tag: u }) };
    return fetch0(url, opts);
  };
  f.telecharges = [];
  try { f.ctx.chrome.downloads.download = (o, cb) => { f.telecharges.push(o); cb(f.telecharges.length); }; } catch (_) {}
  return f;
}
const etatExport = (f) => f.store.vrmExportAnnonces || null;
async function jusquA(f, fn, ms = 8000) { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await attendre(5); } return false; }

// Le ZIP lu par un lecteur À PART (répertoire central, CRC-32 recalculé par une autre table).
function crcRef(buf) { let c = ~0; for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return (~c) >>> 0; }
function lireZip(buf) {
  const b = Buffer.from(buf);
  const fin = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fin < 0) return null;
  const n = b.readUInt16LE(fin + 10), posC = b.readUInt32LE(fin + 16);
  const out = []; let p = posC;
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) return null;
    const drap = b.readUInt16LE(p + 8), crc = b.readUInt32LE(p + 16), taille = b.readUInt32LE(p + 20), ln = b.readUInt16LE(p + 28), pl = b.readUInt32LE(p + 42);
    const nom = b.slice(p + 46, p + 46 + ln).toString('utf8');
    if (b.readUInt32LE(pl) !== 0x04034b50) return null;
    const lnL = b.readUInt16LE(pl + 26), exL = b.readUInt16LE(pl + 28);
    const data = b.slice(pl + 30 + lnL + exL, pl + 30 + lnL + exL + taille);
    out.push({ nom, data, crcOk: crcRef(data) === crc, utf8: !!(drap & 0x0800) });
    p += 46 + ln + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
const zipDe = (o) => lireZip(Buffer.from(String(o.url).replace(/^data:application\/zip;base64,/, ''), 'base64'));

async function tout() {
  console.log('A. « Ne plaisent pas » : seuils écrits, pas su ⇒ rien');
  await essai('A', async () => {
    const f = monde(); const g = G(f);
    dit(!!(g && g.annoncesFroides && g.FROIDE), 'la règle est embarquée dans le fond (GARDES_APP.annoncesFroides)');
    if (!g || !g.annoncesFroides) return;
    dit(g.FROIDE.VUES_MIN === 150 && g.FROIDE.FAVORIS_MAX === 1 && g.FROIDE.AGE_MIN_J === 7, 'seuils écrits : 150 vues, 1 favori, 7 jours', g.FROIDE);
    const d = T0 - 10 * J;
    const r = g.annoncesFroides([
      { id: 1, vues: 150, favoris: 1, depuis: d }, { id: 2, vues: 149, favoris: 0, depuis: d }, { id: 3, vues: 500, favoris: 2, depuis: d },
      { id: 4, vues: 500, favoris: 0, depuis: T0 - 6 * J }, { id: 5, vues: null, favoris: 0, depuis: d }, { id: 6, vues: 500, favoris: '', depuis: d },
      { id: 7, vues: 300, favoris: 0, depuis: null }, { id: 8, vues: 900, favoris: 0, depuis: Math.floor(d / 1000) }, { id: 9, vues: true, favoris: 0, depuis: d },
    ], T0);
    dit(JSON.stringify(r.liste.map((x) => x.id)) === '["8","1"]', 'signalées : 150 vues/1 favori/10 j et 900 vues (date en secondes), les plus vues d’abord', r.liste.map((x) => x.id));
    dit(r.pasSu === 4 && r.jugees === 5, 'vues, favoris ou date pas lus (null, texte vide, booléen) ⇒ pas jugée, comptée « pas su »', { pasSu: r.pasSu, jugees: r.jugees });
    dit(r.liste.every((x) => x.conseil === 'photo-prix' && !('prixConseille' in x) && !Object.keys(x).some((k) => /conseill|suggest/i.test(k))), 'le conseil est « photo ou prix », jamais un prix chiffré (refus du 11 oct.)');
  });

  console.log('B. Photos : sombre, floue, petite — calibrage sur des images fabriquées');
  await essai('B', async () => {
    const f = monde(); const g = G(f);
    dit(!!(g && g.qualiteDePixels && g.jugerTaille && g.avisPhotos), 'les règles photo sont embarquées dans le fond');
    if (!g || !g.qualiteDePixels) return;
    const q = (genre, w = 512, h = 512) => g.qualiteDePixels(image(w, h, genre), w, h);
    const n = q('nette'), s = q('sombre'), fl = q('floue');
    dit(n && !n.flou && !n.sombre, 'une photo nette et claire n’est pas signalée', n && n.mesures);
    dit(s && s.sombre, 'une photo sombre est dite « sombre »', s && s.mesures);
    dit(fl && fl.flou, 'une photo sans arête est dite « floue »', fl && fl.mesures);
    const t = (w, h) => (g.jugerTaille(w, h) || {}).petite;
    dit(t(1080, 1440) === false && t(640, 640) === false && t(1440, 1080) === false, '1080 × 1440, 1440 × 1080 et 640 × 640 ne sont pas « petites »');
    dit(t(480, 640) === true && t(300, 300) === true && t(599, 2000) === true, '480 × 640, 300 × 300 et 599 × 2000 sont « petites » (côté court < 600 px)');
    dit(g.jugerTaille(0, 100) === null && g.jugerTaille(undefined, 3) === null, 'taille pas lue ⇒ null (rien dit)');
    const a = g.avisPhotos([Object.assign({}, n, { taille: g.jugerTaille(1080, 1440) }), Object.assign({}, s, { taille: g.jugerTaille(300, 300) }), null, undefined, fl]);
    dit(a.mesurees === 3 && a.pasSu === 1 && a.enCours === 1 && a.aRevoir.length === 2 && a.aRevoir[0].i === 1 && a.aRevoir[0].mots.join() === 'sombre,petite' && a.aRevoir[1].mots.join() === 'floue',
      'avis nommé par photo : la 2e « sombre, petite », la 5e « floue » ; pas su et en cours ne disent rien', a);
  });

  console.log('C. « Publiée deux fois » : par identité (photo exacte), jamais par ressemblance');
  await essai('C', async () => {
    const f = monde(); const g = G(f);
    if (!g || !g.deuxFoisDuCompte) { dit(false, 'deuxFoisDuCompte embarqué dans le fond'); return; }
    const cle = (v) => String(v || '').toUpperCase().replace(/\s+/g, '');
    const cinquante = Array.from({ length: 50 }, (_, i) => ({ id: String(900000 + i), titre: 'Nike Air Max 90 blanc 42', marque: 'Nike', taille: '42', prix: 60, photo: PH(900000 + i) }));
    const r50 = g.deuxFoisDuCompte({ annonces: cinquante, uid: '111', fiches: {}, cle });
    dit(r50.groupes.length === 0, '50 annonces identiques (titre, marque, taille, prix) aux photos différentes ⇒ aucune désignée', r50.groupes.length);
    const memeN = [{ id: '1', titre: 'A', photo: PH(1), numero: '124' }, { id: '2', titre: 'B', photo: PH(2), numero: '124' }];
    dit(g.deuxFoisDuCompte({ annonces: memeN, uid: '111', fiches: { 1: { numero: '124', accountId: '111' }, 2: { numero: '124', accountId: '111' } }, cle }).groupes.length === 0,
      'le même N° sur deux photos différentes n’est PAS « publiée deux fois » (c’est « deux articles sous un N° », §5)');
    const avec = [...cinquante, { id: '999', titre: 'autre chose', photo: PH(900007) }];
    const r = g.deuxFoisDuCompte({ annonces: avec, uid: '111', fiches: {}, cle });
    dit(r.groupes.length === 1 && r.groupes[0].annonces.map((a) => a.id).sort().join() === '900007,999', 'la même photo EXACTE (même fichier) ⇒ un groupe de deux, quel que soit le titre', r.groupes.map((x) => x.annonces.map((a) => a.id)));
    const autreCompte = g.deuxFoisDuCompte({ annonces: [{ id: '1', photo: PH(5), compte: '111' }, { id: '2', photo: PH(5), compte: '222' }], uid: '111', cle });
    dit(autreCompte.groupes.length === 0, 'une annonce d’un AUTRE compte n’entre pas dans le groupe du compte');
    const refus = g.deuxFoisDuCompte({ annonces: avec, uid: '111', fiches: {}, cle, refus: Object.fromEntries(r.groupes.map((x) => [x.cle, { at: T0 }])) });
    dit(refus.groupes.length === 0 || refus.ecartes >= 1, 'SON « ce n’est pas un doublon » (vrm_photo_double_non) est respecté', refus);
  });

  console.log('D. Le ZIP et le CSV');
  await essai('D', async () => {
    const f = monde(); const g = G(f);
    if (!g || !g.zipStocke) { dit(false, 'zipStocke embarqué dans le fond'); return; }
    const z = g.zipStocke([{ nom: 'annonces.csv', octets: 'é;"x"\r\n' }, { nom: 'photos/N124_1_Été/01.jpg', octets: new Uint8Array([255, 216, 255, 0, 1, 2]) }]);
    const L = lireZip(z);
    dit(!!L && L.length === 2 && L.every((x) => x.crcOk && x.utf8), 'zip valide : 2 fichiers, CRC-32 justes (recalculés à part), noms UTF-8', L && L.map((x) => [x.nom, x.crcOk, x.utf8]));
    dit(!!L && L[1].nom === 'photos/N124_1_Été/01.jpg' && L[0].data.toString('utf8') === 'é;"x"\r\n', 'noms et contenus relus à l’identique');
    let unzip = null; try { const t = path.join(os.tmpdir(), 'q6-' + process.pid + '.zip'); fs.writeFileSync(t, Buffer.from(z)); unzip = cp.spawnSync('unzip', ['-tq', t], { encoding: 'utf8' }); fs.unlinkSync(t); } catch (_) { unzip = null; }
    if (unzip && unzip.status !== null && !unzip.error) dit(unzip.status === 0, 'unzip -t : « No errors »', unzip.stdout + unzip.stderr);
    const prepa = g.lignesExport([{ id: 7, titre: 'A;B "c"', description: null, price: { amount: '12.5' }, nPhotos: 3, photos: [PH(7)] }], 'vinted');
    const lignes = g.lignesFinales(prepa, new Set([prepa[0].photos[0].fichier]));
    const csv = g.csvExport(lignes);
    dit(csv.charCodeAt(0) === 0xFEFF && csv.slice(1).split('\r\n')[0].split(';')[0] === 'plateforme' && /"A;B ""c"""/.test(csv) && /;12,5;/.test(csv), 'CSV : BOM, « ; », guillemets échappés, 12,5 (virgule)');
    const b = g.bilanExport(lignes);
    dit(b.photos === 1 && b.photosManquantes === 2 && b.sansDescription === 1, 'manques COMPTÉS : 2 photos (3 annoncées, 1 adresse connue), 1 description pas lue', b);
    const parts = g.decouperParties([{ nom: 'a', octets: new Uint8Array(6) }, { nom: 'b', octets: new Uint8Array(6) }, { nom: 'c', octets: new Uint8Array(6) }], 12);
    dit(parts.length === 2 && parts[0].length === 2 && parts[1].length === 1, 'découpe en parties d’au plus N octets (un téléchargement chacune)');
  });

  console.log('E. Le panneau (carteListes) : « Ne plaisent pas » et « Publiée deux fois » du compte de l’onglet');
  await essai('E', async () => {
    // 29 déc. (<relu-a-l-ouverture>) : un dressing lu il y a plus de 15 min est relu à l'ouverture du panneau (gardes et budget de
    //    lecture) — c'est la relecture, pas ces deux listes. Ici le dressing est lu il y a 5 min : les deux listes seules sont jugées.
    const f = monde({ cap: 5 * 60000 });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    const a = r && r.annonces;
    dit(!!(a && a.froides && Array.isArray(a.froides.liste)), 'annonces.froides rendu au panneau', a && Object.keys(a));
    if (a && a.froides) dit(a.froides.liste.map((x) => x.id).join() === '111001' && a.froides.liste[0].vues === 400 && a.froides.liste[0].num === '124', 'seule 111001 (400 vues, 0 favori, 30 j) ; 149 vues, 3 jours, 2 favoris et la vendue écartées', a.froides);
    dit(!!(a && a.deuxFois && a.deuxFois.groupes && a.deuxFois.groupes.length === 1 && a.deuxFois.groupes[0].annonces.map((x) => x.id).sort().join() === '111001,111002'), 'deuxFois : 111001 et 111002 (même photo exacte) ; 111001 et 111003 (même N°, photos différentes) NON', a && a.deuxFois);
    const f2 = monde({ cap: 30 * H });
    const r2 = await f2.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    dit(!!(r2 && r2.annonces) && r2.annonces.aConfirmer === true && r2.annonces.froides === null && r2.annonces.deuxFois === null, 'dressing lu il y a plus de 24 h (« à confirmer ») ⇒ froides et deuxFois null : rien signalé', r2 && r2.annonces && { aC: r2.annonces.aConfirmer, fr: r2.annonces.froides, df: r2.annonces.deuxFois });
    dit(f.j.vinted.length === 0 && f.images.length === 0, 'aucune requête Vinted ni image pour ces deux listes (le dressing rangé)', f.j.vinted.length);
    const f3 = monde();   // lu il y a 20 min (> 15) : UNE relecture du dressing, en lecture seule, dite au panneau ; aucune image
    const r3 = await f3.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET); await new Promise((ok) => setTimeout(ok, 300));
    dit(!!(r3 && r3.annonces) && r3.annonces.relecture === true && f3.j.vinted.length >= 1 && f3.j.vinted.every((v) => v.methode === 'GET') && f3.images.length === 0, 'dressing lu il y a plus de 15 min ⇒ relu à l’ouverture (GET seulement, « relecture » dite), aucune image', { rel: r3 && r3.annonces && r3.annonces.relecture, v: f3.j.vinted.map((v) => v.methode + ' ' + v.chemin) });
  });

  console.log('F. Exporter mes annonces (fond) : zip, manques, file, 429, reprise, pause');
  await essai('F1', async () => {
    const f = monde();
    const e0 = await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'etat' }, ONGLET);
    dit(!!e0 && e0.ok && e0.etat === 'rien' && f.images.length === 0, 'rien ne part sans SON toucher (état « rien », aucune image demandée)', e0);
    const d = await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'demarrer' }, ONGLET);
    dit(!!d && d.ok && d.etat === 'cours' && d.annonces === 6, 'SON toucher : l’export démarre sur les 6 annonces du compte de l’onglet', d);
    const fini = await jusquA(f, () => (etatExport(f) || {}).etat === 'fait');
    dit(fini, 'l’export se termine (« fait »)', etatExport(f));
    const st = etatExport(f) || {};
    dit(f.telecharges.length === 1 && /^data:application\/zip;base64,/.test(f.telecharges[0].url || '') && /^VRM-annonces-\d{4}-\d{2}-\d{2}\.zip$/.test(f.telecharges[0].filename || ''), 'UN zip téléchargé par le navigateur (VRM-annonces-AAAA-MM-JJ.zip)', f.telecharges.map((x) => x.filename));
    const Z = f.telecharges[0] ? zipDe(f.telecharges[0]) : null;
    const noms = Z ? Z.map((x) => x.nom) : [];
    dit(!!Z && Z.every((x) => x.crcOk) && ['annonces.csv', 'annonces.json', 'LISEZMOI.txt'].every((n) => noms.includes(n)), 'le zip contient annonces.csv, annonces.json, LISEZMOI.txt, CRC justes', noms);
    const photos = noms.filter((n) => n.startsWith('photos/'));
    // 6 adresses distinctes par annonce : 111001 (2), 111002 (1), 111003 (1), 111005 (1), 111006 (2 dont une 404), 111004 (la couverture du dressing)
    dit(photos.length === 7 && photos.some((n) => /^photos\/N124_111001_Nike_Air_Max_90_blanc_42\/01\.jpg$/.test(n)), '7 photos rangées, un dossier par annonce (N° · id · titre)', photos);
    const p1 = Z && Z.find((x) => /111001_.*\/02\.jpg$/.test(x.nom));
    dit(!!p1 && p1.data.toString() === 'JPEG:' + PH('111001b'), 'les octets de chaque photo sont ceux reçus de Vinted, dans l’ordre');
    const json = Z && Z.find((x) => x.nom === 'annonces.json');
    const J0 = json ? JSON.parse(json.data.toString('utf8')) : null;
    const l1 = J0 && J0.annonces.find((x) => x.id === '111001'), l4 = J0 && J0.annonces.find((x) => x.id === '111004'), l3 = J0 && J0.annonces.find((x) => x.id === '111003'), l5 = J0 && J0.annonces.find((x) => x.id === '111005'), l6 = J0 && J0.annonces.find((x) => x.id === '111006');
    dit(!!l1 && l1.numero === '124' && l1.prix === 60 && l1.marque === 'Nike' && l1.taille === '42' && l1.etat === 'Très bon état' && l1.statut === 'en_vente' && /^https:\/\/www\.vinted\.fr\/items\/111001/.test(l1.lien) && /^\d{4}-/.test(l1.mise_en_ligne) && /boîte/.test(l1.description),
      'une ligne complète : N°, prix, marque, taille, état, statut, lien, mise en ligne, description', l1);
    dit(!!l4 && l4.description === null && !!l3 && l3.photos === 3 && l3.photos_manquantes === 2 && !!l5 && l5.statut === 'vendue' && !!l6 && l6.photos_manquantes === 1,
      'rien d’inventé : description pas captée ⇒ vide ; 3 photos annoncées, 1 adresse ⇒ 2 manquantes ; la 404 ⇒ manquante ; la vendue dite « vendue »', { l3: l3 && [l3.photos, l3.photos_manquantes], l4: l4 && l4.description, l6: l6 && l6.photos_manquantes });
    dit(st.bilan && st.bilan.photosManquantes === 3 && st.bilan.sansDescription === 1, 'le bilan dit « 3 photos pas récupérées, 1 description pas lue »', st.bilan);
    const csv = Z && Z.find((x) => x.nom === 'annonces.csv');
    dit(!!csv && csv.data.toString('utf8').charCodeAt(0) === 0xFEFF && csv.data.toString('utf8').split('\r\n').length === 8, 'CSV : en-tête + 6 lignes');
    dit(f.imagesMaxEnVol === 1 && f.images.every((x) => x.credentials === 'omit'), 'les photos partent UNE à la fois, sans cookie', { max: f.imagesMaxEnVol, cred: [...new Set(f.images.map((x) => x.credentials))] });
    dit(f.j.vinted.length === 0, 'aucune page ni API Vinted relue pour l’export (le dressing rangé)', f.j.vinted.length);
    dit(f.images.filter((x) => x.url === PH(111001)).length === 1 && photos.filter((n) => /\/01\.jpg$/.test(n) && /11100[12]_/.test(n)).length === 2, 'la même photo sur deux annonces : demandée UNE fois, rangée dans les deux dossiers');
    dit(!Object.keys(f.store).some((k) => k.startsWith('vrmExportPh:')), 'les photos rangées pendant l’export sont effacées à la fin', Object.keys(f.store).filter((k) => k.startsWith('vrmExportPh:')).length);
    const lignesBase = Object.keys(f.lignes).filter((k) => /export/i.test(k));
    dit(lignesBase.length === 0, 'rien n’est écrit dans la base VRM', lignesBase);
  });
  await essai('F2', async () => {
    let frein = true;
    const f = monde({ cdn: (u) => (frein && /111003/.test(u) ? { status: 429 } : /404/.test(u) ? { status: 404 } : { status: 200 }) });
    await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'demarrer' }, ONGLET);
    await jusquA(f, () => (etatExport(f) || {}).etat !== 'cours');
    const st = etatExport(f) || {};
    dit(st.etat === 'coupe' && st.raison === 'frein' && f.telecharges.length === 0, 'un 429 des images ⇒ export « coupé » (frein), aucun zip partiel', { etat: st.etat, raison: st.raison });
    const n0 = f.images.length;
    await attendre(40);
    dit(f.images.length === n0 && (etatExport(f) || {}).etat === 'coupe', 'rien n’est relancé tout seul après le 429');
    const deja = Object.keys(st.faits || {}).length;
    frein = false;
    const rp = await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'reprendre' }, ONGLET);
    dit(!!rp && rp.etat === 'cours', '« Reprendre » (SON toucher) repart', rp);
    await jusquA(f, () => (etatExport(f) || {}).etat === 'fait');
    const urls = f.images.map((x) => x.url);
    const doublons = urls.filter((u, i) => urls.indexOf(u) !== i && !/111003/.test(u));   // la même adresse sur deux annonces : récupérée UNE fois
    dit((etatExport(f) || {}).etat === 'fait' && f.telecharges.length === 1 && deja > 0 && doublons.length === 0, 'la reprise finit l’export sans redemander les photos déjà récupérées', { deja, doublons });
  });
  await essai('F3', async () => {
    const f = monde();
    f.ctx.pauseVinted = async () => ({ jusqua: T0 + H, raison: '429' });
    f.ctx.raisonPauseVinted = () => 'Vinted en pause';
    await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'demarrer' }, ONGLET);
    await jusquA(f, () => (etatExport(f) || {}).etat !== 'cours');
    const st = etatExport(f) || {};
    dit(st.etat === 'coupe' && st.raison === 'pause' && f.images.length === 0, 'Vinted en pause ⇒ aucune image demandée, export « coupé » (pause)', { etat: st.etat, raison: st.raison, images: f.images.length });
  });
  await essai('F4', async () => {
    const f = monde();
    f.store.vrmExportAnnonces = { id: 'x', owner: (f.store.vrmSession || {}).user_id, uid: '111', at: T0 - H, maj: T0 - 5 * 60000, etat: 'cours', prepa: [], faits: {}, ko: {} };
    const e = await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'etat' }, ONGLET);
    dit(!!e && e.etat === 'coupe' && e.raison === 'interrompu', 'un export « en cours » sans nouvelle (worker arrêté) est dit « coupé » : la reprise est SON toucher', e);
    const an = await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'annuler' }, ONGLET);
    dit(!!an && an.etat === 'rien' && !f.store.vrmExportAnnonces, '« Annuler » efface l’export et ses photos', an);
    const f2 = monde(); f2.ctx.compteConnecte = async () => null;
    const r2 = await f2.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'demarrer' }, ONGLET);
    dit(!!r2 && r2.ok === false && r2.code === 'compte' && f2.images.length === 0, 'aucun compte Vinted dans l’onglet ⇒ rien ne part (code « compte »)', r2);
    const f3 = monde(); f3.ctx.sbGet = async () => null;
    const r3 = await f3.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'demarrer' }, ONGLET);
    dit(!!r3 && r3.ok === false && r3.code === 'lecture' && f3.images.length === 0, 'lecture de la base ratée ⇒ rien ne part (code « lecture »), jamais un export vide présenté comme complet', r3);
  });

  // (28 déc., v18-ebay — dossier : « photos manquantes dans l'export ZIP ») Une annonce jamais ouverte n'a que sa couverture dans
  // le dressing rangé : ses autres photos sont dans l'annonce enregistrée (coffre). Toutes partent, dans l'ordre ; un coffre qui
  // ne commence pas par la couverture de CETTE annonce n'est pas pris (identité par le fichier, jamais une ressemblance).
  await essai('F6', async () => {
    const f = monde({ coffres: {
      111004: [PH(111004), PH('111004b'), PH('111004c'), PH('111004d')],          // jamais ouverte : 4 photos enregistrées
      111003: [PH(111003), PH('111003b'), PH('111003c')],                          // la fiche captée n'en a qu'une
      111005: [PH('etrangere1'), PH('etrangere2'), PH('etrangere3')],              // ne commence pas par SA couverture : écarté
    } });
    await f.envoyer({ from: 'vrm-badge', action: 'exportAnnonces', quoi: 'demarrer' }, ONGLET);
    await jusquA(f, () => (etatExport(f) || {}).etat === 'fait');
    const Z = f.telecharges[0] ? zipDe(f.telecharges[0]) : null;
    const noms = Z ? Z.map((x) => x.nom) : [];
    const de = (id) => noms.filter((n) => new RegExp('^photos/(N\\w+_)?' + id + '_').test(n)).sort();
    const p4 = Z && Z.find((x) => /111004_.*\/02\.jpg$/.test(x.nom)), p44 = Z && Z.find((x) => /111004_.*\/04\.jpg$/.test(x.nom));
    dit(de(111004).length === 4 && !!p4 && p4.data.toString() === 'JPEG:' + PH('111004b') && !!p44 && p44.data.toString() === 'JPEG:' + PH('111004d'),
      'une annonce jamais ouverte : ses 4 photos enregistrées sont dans le zip, dans leur ordre (pas la couverture seule)', de(111004));
    dit(de(111003).length === 3, 'la fiche captée n’en a qu’une, l’annonce enregistrée trois : les trois', de(111003));
    dit(de(111005).length === 1 && !f.images.some((x) => /etrangere/.test(x.url)), 'un enregistrement qui ne commence pas par SA couverture n’est jamais pris', de(111005));
    const J0 = (() => { const j = Z && Z.find((x) => x.nom === 'annonces.json'); return j ? JSON.parse(j.data.toString('utf8')) : null; })();
    const l3 = J0 && J0.annonces.find((x) => x.id === '111003');
    dit(!!l3 && l3.photos === 3 && l3.photos_manquantes === 0, 'plus aucune photo dite « manquante » quand elle est connue', l3 && [l3.photos, l3.photos_manquantes]);
  });

  console.log('G. « Tes photos » dans la fiche À publier (le fond mesure le dossier studio)');
  await essai('G', async () => {
    const f = monde();
    const TAB = { 'data:image/jpeg;base64,TkVUVEU=': { w: 1080, h: 1440, g: 'nette' }, 'data:image/jpeg;base64,U09NQlJF': { w: 1080, h: 1440, g: 'sombre' },
      'data:image/jpeg;base64,UEVUSVRF': { w: 300, h: 400, g: 'nette' }, 'data:image/jpeg;base64,Q0FTU0VF': null };
    f.ctx.createImageBitmap = async (blob) => { const t = TAB[blob && blob.tag]; if (!t) throw new Error('illisible'); return { width: t.w, height: t.h, g: t.g, close() {} }; };
    f.ctx.OffscreenCanvas = function (w, h) { let src = null; return { getContext: () => ({ drawImage(b) { src = b; }, getImageData: () => ({ data: image(w, h, src.g) }) }) }; };
    const r = await f.envoyer({ from: 'vrm-badge', action: 'pretQualitePhotos', numero: '124' }, ONGLET);
    dit(!!r && r.ok && r.n === 5, 'les 5 photos du dossier studio du N° 124 (pages comprises) sont lues', r);
    if (r && r.ok) {
      const parI = Object.fromEntries(r.aRevoir.map((x) => [x.i, x.mots.join(',')]));
      dit(parI[1] === 'sombre' && parI[2] === 'petite' && !(0 in parI) && r.mesurees === 3 && r.pasSu === 2, 'la 2e est « sombre », la 3e « petite » ; la nette ne dit rien ; illisible ou pas une image ⇒ pas jugée', r);
    }
    dit(f.images.length === 0 && f.j.vinted.length === 0, 'aucune requête vers un site (les photos rangées par VRM)');
  });
}

// ── --prouve : mutations et code d'avant ──────────────────────────────────────────────────────────────────────────────
function lancer(src) { const r = cp.spawnSync(process.execPath, [__filename, '--src', src], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); return { rouge: r.status !== 0, sortie: (r.stdout || '') + (r.stderr || '') }; }
async function prouver() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'q6-prouve-'));
  const base = fs.readFileSync(SRC, 'utf8');
  const MUT = [
    ['seuil des vues abaissé à 100', (s) => s.replace(/VUES_MIN: 150/g, 'VUES_MIN: 100')],
    ['pas su compté comme 0 vue', (s) => s.replace(/(var compteurLu = \((\w+)\) => \{\s*)if \(\2 == null \|\| /, '$1if (')],
    ['doublon par TITRE (clé = titre)', (s) => s.replace(/return photosEnDouble\(\{ annonces: A, fiches, clePhoto,/, 'return photosEnDouble({ annonces: A, fiches, clePhoto: () => "T",')],
    ['le 429 ne coupe plus', (s) => s.replace("if (rep && Number(rep.http) === 429) return 'frein';", '')],
    ['les photos sans la file Vinted', (s) => s.replace(/(async function exportUnePhoto\(st\) \{[\s\S]*?)const rep = await requeteVinted\('image', async \(\) => \{/, '$1const rep = await (async (f) => f())(async () => {')],
    ['la reprise refait tout', (s) => s.replace("st.etat = 'cours'; st.raison = ''; st.maj = Date.now(); await exportPoser(st);", "st.etat = 'cours'; st.raison = ''; st.faits = {}; st.ko = {}; st.maj = Date.now(); await exportPoser(st);")],
    ['les photos rangées ne sont plus effacées', (s) => s.replace('  await exportEffacerPhotos(st);\n  await exportPoser({ etat: \'fait\',', '  await exportPoser({ etat: \'fait\',')],
    ['« à confirmer » juge quand même', (s) => s.replace('    annonces.froides = null; annonces.deuxFois = null;\n    if (!aConfirmer) {', '    annonces.froides = null; annonces.deuxFois = null;\n    if (true) {')],
    ['seuil « petite » à 300 px', (s) => s.replace(/var TAILLE_MIN = 600;/g, 'var TAILLE_MIN = 300;')],
    ['l’export oublie l’annonce enregistrée', (s) => s.replace('if (c.length > l.length && (', 'if (false && (')],
    ['l’export prend un enregistrement étranger', (s) => s.replace('(!couv || !c.length || fichierPh(c[0]) === fichierPh(couv) ||', '(true ||')],
  ];
  let bons = 0;
  for (const [nom, fn] of MUT) {
    const m = fn(base);
    if (m === base) { console.log('  ❌ mutation sans effet (motif introuvable) : ' + nom); ko++; continue; }
    const p = path.join(dossier, 'bg.js'); fs.writeFileSync(p, m);
    const r = lancer(p);
    if (r.rouge) { bons++; console.log('  ✅ rouge sous la mutation : ' + nom); } else { ko++; console.log('  ❌ reste vert sous la mutation : ' + nom); }
  }
  const iAv = process.argv.indexOf('--avant');
  const ref = iAv > 0 ? process.argv[iAv + 1] : 'origin/claude/ext-mesure-23dec';
  try {
    const ancien = cp.execSync(`git -C ${JSON.stringify(RACINE)} show ${ref}:vinted-sync-extension/background.js`, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    const p = path.join(dossier, 'avant.js'); fs.writeFileSync(p, ancien);
    const r = lancer(p);
    if (r.rouge) { bons++; console.log(`  ✅ rouge sur le code d’avant (${ref})`); } else { ko++; console.log(`  ❌ vert sur le code d’avant (${ref})`); }
  } catch (e) { ko++; console.log('  ❌ code d’avant introuvable : ' + ref); }
  fs.rmSync(dossier, { recursive: true, force: true });
  ok += bons;
}

(async () => {
  await tout();
  if (process.argv.includes('--prouve') && !argSrc) { console.log('\n--prouve'); await prouver(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
