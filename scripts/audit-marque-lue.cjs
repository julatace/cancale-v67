// ════════════════════════════════════════════════════════════════════════════
//  L'EXTENSION LIT LA MARQUE INVISIBLE DES PHOTOS (30 nov., lot marque-lue, extension 5.469.0 `marquelue`)
//
//  Julien (30 nov.) : « ça modifie la photo pour que ça puisse reconnaître sur Vinted et sur toutes les
//  plateformes ». L'app pose le filigrane (src/enAttente/filigrane.js) ; l'EXTENSION lit les pixels des photos des
//  annonces (la page ne peut pas : CORS) et range `photo_marque_{uid}` / `photo_marque_lbc` / `photo_marque_vc`.
//
//  Ce banc EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) sur des photos INVENTÉES (aucune donnée réelle),
//  marquées par la VRAIE règle de l'app, servies comme images1.vinted.net / img.leboncoin.fr /
//  images.vestiairecollective.com :
//    C1  le bloc <filigrane-regle> de background.js est la copie EXACTE de src/enAttente/filigrane.js ;
//    M1  aucune fiche marquée ⇒ aucune image lue (rien à reconnaître) ;
//    M2  N° lu = SON N° (en ligne ET vendue) ; non marquée = rien ; brouillon, retirée, photo d'avant ⇒ jamais lues ;
//    M3  une photo déjà lue ne se relit jamais (mémo par adresse) ; une annonce lue n'est plus lue ;
//    M4  50 photos IDENTIQUES marquées de 50 N° ⇒ chacune le sien ;
//    M5  compte de l'onglet seulement ; budget de LECTURE ; sans cookie ; une image par tour ;
//    M6  lecture ratée de la ligne ⇒ RIEN écrit, le N° lu reste en file ;
//    M7  Leboncoin et Vestiaire ⇒ `photo_marque_lbc` / `photo_marque_vc` ;
//    M8  l'app lit les marques Vinted sans prendre celles de Leboncoin / Vestiaire (ids numériques des deux côtés).
//  `--recopie` : recopie le bloc. `--mutation` : la somme de contrôle retirée (dans une COPIE de background.js) ⇒ le
//  banc doit ROUGIR (une photo sans marque lue comme un N°) — il rend 0 seulement s'il a rougi.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const REGLE = path.join(RACINE, 'src', 'enAttente', 'filigrane.js');
const BLOC_RE = /\/\/ <filigrane-regle>[^\n]*\n([\s\S]*?)\/\/ <\/filigrane-regle>/;
const ENTETE = '// <filigrane-regle> — COPIE de src/enAttente/filigrane.js (scripts/audit-marque-lue.cjs --recopie). Ne pas modifier ici.\n';
const sansExport = (t) => t.replace(/^export /gm, '');
const blocAttendu = () => ENTETE + sansExport(fs.readFileSync(REGLE, 'utf8')).replace(/\s+$/, '') + '\n// </filigrane-regle>';

if (process.argv.includes('--recopie')) {
  const bg = fs.readFileSync(BG, 'utf8');
  const marque = /\/\/ <filigrane-regle>[^\n]*\n\/\/@@BLOC@@\n\/\/ <\/filigrane-regle>/;
  if (!BLOC_RE.test(bg)) { console.log('❌ marques <filigrane-regle> introuvables dans background.js'); process.exit(1); }
  fs.writeFileSync(BG, bg.replace(marque.test(bg) ? marque : BLOC_RE, () => blocAttendu()));
  console.log('✅ bloc <filigrane-regle> recopié dans background.js');
  process.exit(0);
}

const MUTATION = process.argv.includes('--mutation');
let ok = 0, ko = 0;
const dit = (v, t, d = '') => { if (v) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log('  ❌ ' + t + (d ? '  — ' + String(d).slice(0, 300) : '')); } };

(async () => {
  console.log('audit-marque-lue — l’extension lit la marque invisible' + (MUTATION ? ' (MUTATION : somme de contrôle retirée)' : ''));
  // C1 · la copie exacte
  const bgTexte = fs.readFileSync(BG, 'utf8');
  const b = BLOC_RE.exec(bgTexte);
  dit(b && ('// <filigrane-regle>' + b[0].slice('// <filigrane-regle>'.length)) === blocAttendu(), 'C1 · le bloc <filigrane-regle> de background.js est la copie exacte de src/enAttente/filigrane.js', b ? 'différent : lancer --recopie' : 'absent');
  let src = BG;
  if (MUTATION) {
    const avant = 'return n > 0 && sommeDe(n) === c ? n : null;';
    if (!bgTexte.includes(avant)) { console.log('❌ mutation introuvable'); process.exit(1); }
    src = path.join(os.tmpdir(), 'bg-marque-mutation-' + process.pid + '.js');
    fs.writeFileSync(src, bgTexte.replace(avant, 'return n > 0 ? n : null;'));
  }

  // Les photos INVENTÉES : un dégradé, des formes, du grain (seed) ; marquées par la VRAIE règle de l'app.
  const F = await import(require('url').pathToFileURL(REGLE).href);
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
  const marquee = (p, n) => { const q = { w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) }; if (!F.poserFiligrane(q.data, q.w, q.h, String(n))) throw new Error('pose'); return q; };
  // Une marque ABÎMÉE : le N° 222 avec une somme de contrôle FAUSSE (un bit inversé) — posée comme la règle (tuile répétée).
  const abimee = (p) => {
    const { sync, bits } = F.motifs(), bv = F.bitsDe(222); bv[F.BITS_NUM + 3] = -bv[F.BITS_NUM + 3];
    const D = F.GRILLE * F.GRILLE, t = new Float64Array(D);
    for (let i = 0; i < D; i++) { let v = F.POIDS_SYNC * sync[i]; for (let k = 0; k < F.NB_BITS; k++) v += bv[k] * bits[k][i]; t[i] = v; }
    let e = 0; for (let i = 0; i < D; i++) e += t[i] * t[i]; e = Math.sqrt(e / D);
    const q = { w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) }, pas = F.CASE * Math.min(p.w, p.h) / F.COTE_NORME;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const v = t[(Math.floor(y / pas) % F.GRILLE) * F.GRILLE + Math.floor(x / pas) % F.GRILLE] / e, i = (y * p.w + x) * 4; for (let c = 0; c < 3; c++) q.data[i + c] = q.data[i + c] + 3 * v; }
    return q;
  };
  const IMAGES = new Map();
  const servir = (nom, img) => { IMAGES.set(nom, img); return nom; };
  const uV = (nom) => `https://images1.vinted.net/tc/inv/${nom}.jpeg?s=sig`;
  const uL = (nom) => `https://img.leboncoin.fr/api/v1/lbcpb1/images/inv/${nom}.jpg?rule=ad-image`;
  const uC = (nom) => `https://images.vestiairecollective.com/images/resized/w=256,q=75/produit/${nom}.jpg`;

  const base1 = photo(1), base2 = photo(2), base3 = photo(3);
  servir('a1', marquee(base1, 217)); servir('a2', marquee(base2, 217));
  servir('b1', base2); servir('b2', base3); servir('b3', photo(4));
  servir('c1', marquee(base3, 218));
  servir('d1', marquee(base1, 219)); servir('g1', abimee(photo(8))); servir('e1', marquee(base2, 220)); servir('x1', marquee(base1, 221));
  servir('l1', marquee(photo(5), 231)); servir('l2', photo(6)); servir('v1', marquee(photo(7), 232));
  const maintenant = Date.now(), sec = (ms) => Math.floor(ms / 1000);
  const fiches = (marquees = true) => ({ f1: { id: 'f1', numero: '217', origine: 'en-attente', marquees, creeAt: new Date(maintenant - 3 * 864e5).toISOString() } });
  const item = (id, nom, extra = {}, t = maintenant - 864e5) => Object.assign({ id, title: 'Nike', photo: { url: uV(nom), high_resolution: { timestamp: sec(t) } } }, extra);
  const lignesDe = (o = {}) => Object.assign({
    main: { vrm_fiches_neuves: fiches(o.marquees !== false) },
    harvest_111_listings: { payload: { items: o.items || [
      item(1001, 'a1'), item(1002, 'b1'), item(1003, 'c1', { is_closed: true, item_closing_action: 'sold' }),
      item(1004, 'd1', { is_draft: true }), item(1005, 'e1', { is_closed: true, item_closing_action: 'removed' }),
      item(1006, 'x1', {}, maintenant - 40 * 864e5), item(1007, 'g1')] } },
    harvest_222_listings: { payload: { items: o.items222 || [] } },
    vinted_item_details: { 1001: { photos: [uV('a1'), uV('a2')] }, 1002: { photos: [uV('b1'), uV('b2'), uV('b3')] } },
    lbc_listings: { items: o.lbc || {} }, vc_listings: { items: o.vc || {} },
  }, o.lignes || {});
  const { faireFond } = require('./_fond-vm.cjs');
  const nouveau = (o = {}) => {
    const f = faireFond({ src, lignes: lignesDe(o), connecte: o.connecte || '111', lectureKO: o.lectureKO,
      comptes: [{ vinted_user_id: '111', login: 'a', domain: 'www.vinted.fr', access_token: 'j' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr', access_token: 'k' }],
      store: Object.assign({ vrmLbcTransport: o.lbcTab ? { 21: { source: 'prive', compte: 'lbc-account:987', at: Date.now() } } : {}, vrmVcOnglets: o.vcTab ? { 22: { compte: 'vcmoi' } } : {} }, o.store || {}),
      onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 21, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', status: 'complete' }, { id: 22, url: 'https://fr.vestiairecollective.com/', status: 'complete' }] });
    f.ctx.createImageBitmap = async (blob) => { const nom = await blob.text(); const im = IMAGES.get(nom); if (!im) throw new Error('illisible'); return { nom, width: im.w, height: im.h, close() {} }; };
    f.ctx.OffscreenCanvas = function (w, h) { this.width = w; this.height = h; let bm = null; this.getContext = () => ({ drawImage(x) { bm = x; }, getImageData: () => ({ data: new Uint8ClampedArray(IMAGES.get(bm.nom).data) }), set imageSmoothingQuality(_) {} }); };
    const fetch0 = f.ctx.fetch; f.images = [];
    f.ctx.fetch = async (u, opts) => {
      const s = String(u);
      const m = /^https:\/\/(images1\.vinted\.net|img\.leboncoin\.fr|images\.vestiairecollective\.com)\/.*\/([^/?]+)\.jpe?g/.exec(s);
      if (m) { f.images.push({ u: s, cred: opts && opts.credentials, nom: m[2] }); const st = o.statut || 200; return { ok: st < 300, status: st, headers: { get: (k) => (/content-type/i.test(k) ? 'image/jpeg' : null) }, blob: async () => new Blob([m[2]]) }; }
      return fetch0(u, opts);
    };
    return f;
  };
  const libre = (f) => { delete f.store.vrmMarquesDerniere; delete f.store.vrmEmpreintesDerniere; delete f.store.vrmEmpreintesSitesDerniere; delete f.store.vrmLectures; delete f.store.vrmEmpreintesTour; delete f.store.vrmActiviteVinted; };
  const tours = async (f, n) => { for (let i = 0; i < n; i++) { libre(f); await f.ctx.marquesUnTour(); } };
  const marques = (f, id) => { const l = f.lignes[id]; return l && l.payload && l.payload.marques; };

  if (typeof faireFond !== 'function') { dit(false, 'banc absent'); process.exit(1); }
  { const f = nouveau();
    if (typeof f.ctx.marquesUnTour !== 'function') { dit(false, 'M0 · `marquesUnTour` existe dans le fond'); }
    else {
      // M1
      { const g = nouveau({ marquees: false }); await tours(g, 5); dit(g.images.length === 0 && !marques(g, 'photo_marque_111'), 'M1 · aucune fiche marquée ⇒ aucune image lue', String(g.images.length)); }
      // M2 / M3 / M5
      await f.ctx.marquesUnTour();
      dit(f.images.length === 1 && f.images[0].cred === 'omit', 'M5 · UNE image par tour, SANS cookie', JSON.stringify(f.images));
      await f.ctx.marquesUnTour();
      dit(f.images.length === 1, 'M5 · 45 s entre deux images', String(f.images.length));
      await tours(f, 18);
      const m = marques(f, 'photo_marque_111') || {};
      const lus = f.images.map((x) => x.nom);
      dit(m['1001'] === '217' && m['1003'] === '218', 'M2 · N° lu = SON N° (en ligne : 217, VENDUE : 218)', JSON.stringify(m));
      dit(!('1002' in m) && Object.keys(m).length === 2, 'M2 · photo sans marque = rien (aucun N° deviné)', JSON.stringify(m));
      dit(!('1007' in m) && lus.includes('g1'), 'M2 · marque à la somme de contrôle FAUSSE = rien (lue, jamais prise)', JSON.stringify(m));
      dit(!lus.includes('d1') && !lus.includes('e1') && !lus.includes('x1'), 'M2 · brouillon, annonce retirée, photo d’avant la première fiche marquée ⇒ jamais lues', lus.join(','));
      dit(lus.filter((x) => /^b/.test(x)).length === 3 && !lus.includes('a2'), 'M3 · la 2e et 3e photo d’une annonce sans marque sont lues ; une annonce lue n’est plus lue', lus.join(','));
      const avant = f.images.length;
      delete f.store.vrmMarquesPlan; await tours(f, 6);
      dit(f.images.length === avant, 'M3 · une photo déjà lue ne se relit JAMAIS (plan refait, mémo par adresse)', `${avant} → ${f.images.length}`);
      const lec = f.store.vrmLectures; // effacées par libre : on rejoue une fois pour compter
      void lec;
    }
  }
  // M5 · budget de lecture : 20 lectures dans l'heure ⇒ rien ; compte de l'onglet seulement
  { const t = Date.now(); const g = nouveau({ store: { vrmLectures: { 111: Array.from({ length: 20 }, () => t) } } }); delete g.store.vrmMarquesDerniere; await g.ctx.marquesUnTour();
    dit(g.images.length === 0, 'M5 · budget de LECTURE du compte épuisé ⇒ aucune image', String(g.images.length)); }
  { const g = nouveau({ items: [], items222: [item(2001, 'a1')], connecte: '111' }); await tours(g, 3);
    dit(g.images.length === 0, 'M5 · une annonce d’un AUTRE compte que celui de l’onglet ⇒ jamais lue', JSON.stringify(g.images.map((x) => x.nom))); }
  { const g = nouveau(); await g.ctx.marquesUnTour(); const n = Object.keys((g.store.vrmLectures || {})).reduce((s, k) => s + (g.store.vrmLectures[k] || []).length, 0);
    dit(g.images.length === 1 && n >= 1 && !g.store.vrmActions, 'M5 · chaque image compte sur le budget de LECTURE (aucune action)', JSON.stringify({ img: g.images.length, lectures: g.store.vrmLectures })); }
  // M6 · lecture ratée de la ligne
  { const g = nouveau({ lectureKO: (u) => /id=eq\.photo_marque_111/.test(u) }); await tours(g, 3);
    dit(!g.lignes.photo_marque_111 && (g.store.vrmMarquesFile || []).some((e) => /^21[78]$/.test(e.n)), 'M6 · lecture ratée de la ligne ⇒ RIEN écrit, le N° lu reste en file', JSON.stringify({ ligne: g.lignes.photo_marque_111, file: g.store.vrmMarquesFile })); }
  // M4 · 50 photos identiques, 50 N°
  { const items = [];
    for (let i = 0; i < 50; i++) { servir('z' + i, marquee(base1, 300 + i)); items.push(item(5000 + i, 'z' + i)); }
    const g = nouveau({ items }); await tours(g, 52);
    const m = marques(g, 'photo_marque_111') || {};
    const justes = items.filter((it, i) => m[String(it.id)] === String(300 + i)).length;
    dit(justes === 50 && Object.keys(m).length === 50, 'M4 · 50 photos IDENTIQUES marquées de 50 N° ⇒ chacune SON N°', `${justes}/50 · ${Object.keys(m).length} rangées`); }
  // M7 · Leboncoin et Vestiaire
  { const g = nouveau({ items: [], lbcTab: true, vcTab: true,
      lbc: { 77001: { id: 77001, account: 'lbc-account:987', subject: 'Paire', status: 'active', images: [uL('l1')] }, 77002: { id: 77002, account: 'lbc-account:987', subject: 'Autre', status: 'active', images: [uL('l2')] }, 77003: { id: 77003, account: 'lbc-account:autre', status: 'active', images: [uL('l1')] } },
      vc: { 41234567: { compte: 'vcmoi', titre: 'Paire V', statut: 'en vente', photo: uC('v1') } } });
    await tours(g, 6);
    const ml = marques(g, 'photo_marque_lbc') || {}, mc = marques(g, 'photo_marque_vc') || {};
    dit(ml['77001'] === '231' && !('77002' in ml) && !('77003' in ml), 'M7 · Leboncoin : N° lu ⇒ `photo_marque_lbc` ; sans marque ⇒ rien ; un autre compte ⇒ jamais lu', JSON.stringify(ml));
    dit(mc['41234567'] === '232', 'M7 · Vestiaire : N° lu ⇒ `photo_marque_vc`', JSON.stringify(mc));
    dit(g.images.some((x) => /rule=ad-large/.test(x.u)) && g.images.some((x) => /w=1024/.test(x.u)), 'M7 · la plus grande image que le site donne (ad-large, w=1024)', JSON.stringify(g.images.map((x) => x.u))); }
  { const g = nouveau({ items: [], lbcTab: false, lbc: { 77001: { id: 77001, account: 'lbc-account:987', status: 'active', images: [uL('l1')] } } }); await tours(g, 3);
    dit(g.images.length === 0, 'M7 · aucun onglet leboncoin.fr de CE compte ⇒ rien', String(g.images.length)); }
  // M8 · l'app : marques Vinted seulement depuis `photo_marque_{uid}` ; Leboncoin / Vestiaire à part
  { const src = (n) => { try { return fs.readFileSync(path.join(RACINE, 'src', 'enAttente', n), 'utf8'); } catch (_) { return ''; } };
    const t = src('marquesLues.js') + src('marquesRegle.js');   // (27 déc.) la règle pure est partagée avec le serveur
    dit(/\^photo_marque_\\d\+\$/.test(t) && /photo_marque_lbc/.test(t) && /photo_marque_vc/.test(t), 'M8 · l’app sépare les marques Vinted (`photo_marque_{uid}`) de Leboncoin / Vestiaire', ''); }

  if (MUTATION) { try { fs.unlinkSync(src); } catch (_) {} }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (MUTATION) { console.log(ko ? '✅ la mutation ROUGIT le banc (il sait échouer)' : '❌ la mutation passe : le banc ne prouve rien'); process.exit(ko ? 0 : 1); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
