#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UNE PHOTO, UNE FOIS — ET LA PLUS GRANDE (19 déc., filigrane-net)
// ════════════════════════════════════════════════════════════════════════════
//  Julien : « ça enregistre plusieurs fois les photos, je t'ai déjà dit », « la photo, quand je télécharge depuis VRM,
//  c'est une qualité de merde ». Mesuré (vraie base, lecture seule) : 103 coffres sur 975 portaient le même FICHIER Vinted
//  deux fois — sa pleine taille (`/tc/…`) et sa réduite (`/t/…/f800/…`, 600 × 800) —, la feuille les comptait comme deux
//  photos (doublon jugé sur l'ADRESSE), les enregistrait deux fois dans Photos, et la copie f800 était celle qu'il voyait floue.
//
//  Ce banc EXÉCUTE les règles (rien n'est lu dans un libellé) :
//   A. src/republierGuide.js — `photosDeLAnnonce` : une photo = un fichier, sa PLUS GRANDE adresse connue (toutes sources),
//      même nombre à chaque ouverture ; `empreinteDonnee` : mêmes octets = même photo, un octet de différence = deux ;
//      la galerie : ouvrir, enregistrer un lot, fermer, rouvrir… N fois ⇒ chaque fichier entre UNE fois dans Photos.
//   B. vinted-sync-extension/background.js — l'archivage du coffre (le VRAI code, dans un vm, base à état) : N passages du
//      dressing + de la fiche de la page ⇒ chaque fichier une fois, en pleine taille ; un coffre déjà doublé n'est pas
//      réécrit pour rien.
//   C. Les MUTATIONS : chaque règle réaffaiblie doit faire rougir le banc (un contrôle qui ne peut pas échouer est pire
//      qu'absent, §6.1).
//  `--src-guide <fichier>` / `--src-fond <fichier>` : lancer sur une autre copie (le code d'AVANT, `git archive`).
//  Aucune donnée réelle : adresses inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), url = require('url'), vm = require('vm');
const RAC = path.join(__dirname, '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? path.resolve(process.argv[i + 1]) : null; };
const SRC_GUIDE = arg('--src-guide') || path.join(RAC, 'src', 'republierGuide.js');
const SRC_FOND = arg('--src-fond') || path.join(RAC, 'vinted-sync-extension', 'background.js');
const RACINE_SRC = path.dirname(SRC_GUIDE);

const tc = (i, s = 'a') => `https://images1.vinted.net/tc/06_0${i}f3c_x${i}q/17${i}0000000.jpeg?s=${s}${i}tc`;
const f8 = (i, s = 'b') => `https://images1.vinted.net/t/06_0${i}f3c_x${i}q/f800/17${i}0000000.jpeg?s=${s}${i}f8`;
const fichier = (u) => String(u).split('?')[0].replace(/^https:\/\/[^/]+\/tc?\//, '').replace('/f800/', '/');

async function chargerGuide(src) {
  const f = path.join(os.tmpdir(), `guide-une-fois-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, src.replace(/from '\.\/([^']+)'/g, (_, m) => `from '${url.pathToFileURL(path.join(RACINE_SRC, m)).href}'`));
  try { return await import(f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

// ── A : la règle de l'app ───────────────────────────────────────────────────
async function partieA(G) {
  const r = [];
  const ok = (v, nom, d = '') => r.push({ ok: !!v, nom, d });
  if (typeof G.photosDeLAnnonce !== 'function') { ok(false, 'A0 photosDeLAnnonce existe'); return r; }
  // Le coffre de Julien, en forme : 16 fichiers en pleine taille, puis 4 copies f800 des 4 premiers (ajoutées par la fiche).
  const coffre = Array.from({ length: 16 }, (_, i) => tc(i + 1)).concat([1, 2, 3, 4].map((i) => f8(i)));
  const detail = Array.from({ length: 16 }, (_, i) => f8(i + 1));
  const ouvrir = () => G.photosDeLAnnonce({ coffre, detail, liste: [f8(1)], couverture: f8(1), attendu: 16 });
  const a = ouvrir();
  const fic = a.photos.map(fichier);
  ok(a.photos.length === 16 && new Set(fic).size === 16, 'A1 la même photo (pleine taille + f800) n’est comptée qu’une fois', `${a.photos.length} photos, ${new Set(fic).size} fichiers`);
  ok(a.photos.every((u) => /\/tc\//.test(u)), 'A2 chaque photo part de sa PLUS GRANDE adresse connue (pleine taille, jamais la f800)', a.photos.filter((u) => !/\/tc\//.test(u)).length + ' en f800');
  // La fiche lue sur la page (f800) porte le plus de photos, la pleine taille n'est connue que par le dressing : la plus grande gagne.
  const b = G.photosDeLAnnonce({ coffre: [], detail: [1, 2, 3, 4, 5].map((i) => f8(i)), liste: [1, 2, 3].map((i) => ({ url: f8(i), full_size_url: tc(i) })) });
  ok(b.photos.length === 5 && b.photos.slice(0, 3).every((u) => /\/tc\//.test(u)) && b.photos.slice(3).every((u) => /\/f800\//.test(u)), 'A3 toutes sources confondues : la pleine taille connue remplace la f800, sans adresse fabriquée', JSON.stringify(b.photos.map((u) => (/\/tc\//.test(u) ? 'tc' : 'f8'))));
  const n = [];
  for (let k = 0; k < 7; k++) n.push(ouvrir().photos.length);
  ok(n.every((x) => x === 16), 'A4 ouvrir la feuille 7 fois ⇒ exactement le même nombre de photos', n.join(','));
  // Les octets : mêmes ⇒ même empreinte ; un seul caractère change ⇒ autre empreinte.
  if (typeof G.empreinteDonnee !== 'function') ok(false, 'A5 empreinteDonnee existe');
  else {
    const x = 'data:image/jpeg;base64,' + 'A'.repeat(5000) + 'QUJD', y = x.slice(0, -1) + 'E';
    ok(G.empreinteDonnee(x) === G.empreinteDonnee(String(x)) && G.empreinteDonnee(x) !== G.empreinteDonnee(y), 'A5 mêmes octets = même photo (exact), un octet de différence = deux photos');
  }
  // La galerie : 20 photos, lots de 10 ; ouvrir → un lot → fermer → rouvrir … ⇒ chaque fichier entre UNE fois.
  if (typeof G.dejaEnvoyees !== 'function' || typeof G.lireGalerieDe !== 'function' || typeof G.garderGalerieDans !== 'function') ok(false, 'A6 la galerie se souvient de ce qui y est déjà (dejaEnvoyees, lireGalerieDe, garderGalerieDans)');
  else {
    const stock = { m: {}, getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); } };
    const cles = Array.from({ length: 20 }, (_, i) => fichier(tc(i + 1)));
    const prep = '{"rot":0}|k77', art = '123:4567';
    const recus = new Map();
    let ouvertures = 0;
    for (let o = 0; o < 6; o++) {
      ouvertures++;
      let env = G.dejaEnvoyees(G.lireGalerieDe(stock, art), prep, cles);
      // Le toucher « Enregistrer » d'une ouverture : le lot suivant s'il en reste (jamais depuis la photo 1).
      if (env < cles.length) { const lot = cles.slice(env, env + 10); for (const k of lot) recus.set(k, (recus.get(k) || 0) + 1); env += lot.length; G.garderGalerieDans(stock, art, prep, cles.slice(0, env), 'partage'); }
    }
    const fois = [...recus.values()];
    ok(recus.size === 20 && fois.every((x) => x === 1), `A6 ouvrir, enregistrer, fermer, rouvrir (${ouvertures} fois) ⇒ chaque photo UNE fois dans Photos`, `${recus.size} fichiers, max ${Math.max(0, ...fois)} fois`);
    ok(G.dejaEnvoyees(G.lireGalerieDe(stock, art), '{"rot":2}|k77', cles) === 0 && G.dejaEnvoyees(G.lireGalerieDe(stock, art), prep, cles.slice().reverse()) === 0, 'A7 réglage changé ou autres fichiers ⇒ d’autres photos : rien n’est tenu pour déjà enregistré');
  }
  return r;
}

// ── B : le coffre de l'extension (le vrai code, dans un vm) ─────────────────
function partieB(srcFond) {
  const r = [];
  const ok = (v, nom, d = '') => r.push({ ok: !!v, nom, d });
  const deb = srcFond.indexOf('function fichierPhotoCoffre(') >= 0 ? srcFond.indexOf('function fichierPhotoCoffre(') : srcFond.indexOf('function coffreRecord(');
  const fin = srcFond.indexOf('function archiverLot(');
  if (deb < 0 || fin < 0) { ok(false, 'B0 l’archivage du coffre se trouve dans background.js'); return Promise.resolve(r); }
  const base = {};
  const ctx = { console, Promise, JSON, Date, Number, String, Array, Set, Map, Math, Object, RegExp,
    sbGet: async (q) => { const m = /id=eq\.([^&]+)/.exec(q); const id = m && decodeURIComponent(m[1]); return id in base ? [{ data: JSON.parse(JSON.stringify(base[id])) }] : []; },
    supabaseUpsert: async (_t, rows) => { for (const x of rows) { base[x.id] = JSON.parse(JSON.stringify(x.data)); ctx.ecritures++; } return true; },
    ecritures: 0 };
  vm.createContext(ctx);
  vm.runInContext(srcFond.slice(deb, fin) + '\n;globalThis.__a = archiverAnnonce;', ctx);
  const it = { id: '5550001', title: 'Article inventé', price: { amount: '40.0' }, photos: Array.from({ length: 6 }, (_, i) => ({ url: f8(i + 1), full_size_url: tc(i + 1) })) };
  const ficheF800 = { id: '5550001', description: 'Une description inventée assez longue.', photos: Array.from({ length: 6 }, (_, i) => ({ url: f8(i + 1) })) };
  return (async () => {
    // Le dressing (pleine taille), puis la fiche de la page (f800), puis l'inverse, avec des signatures neuves à chaque passage.
    for (let k = 0; k < 6; k++) {
      const s = 'v' + k;
      const itK = { ...it, photos: it.photos.map((p, i) => ({ url: f8(i + 1, s), full_size_url: tc(i + 1, s) })) };
      const ficheK = { ...ficheF800, photos: ficheF800.photos.map((p, i) => ({ url: f8(i + 1, s) })) };
      await ctx.__a('999', k % 2 ? itK : { id: it.id, title: it.title, price: it.price }, k % 2 ? null : ficheK);
    }
    const ph = (base.coffre_999_5550001 || {}).photos || [];
    ok(ph.length === 6 && new Set(ph.map(fichier)).size === 6, 'B1 six passages (dressing + fiche de la page, signatures neuves) ⇒ chaque fichier une fois au coffre', `${ph.length} adresses, ${new Set(ph.map(fichier)).size} fichiers`);
    ok(ph.every((u) => /\/tc\//.test(u)), 'B2 le coffre garde la PLUS GRANDE adresse de chaque fichier (une f800 ne remplace jamais la pleine taille)', ph.filter((u) => !/\/tc\//.test(u)).length + ' en f800');
    return r;
  })();
}

// ── C : les mutations ───────────────────────────────────────────────────────
const MUTATIONS_GUIDE = [
  ['identité par adresse', (s) => s.replace("const fichierPhoto = (u) => clePhoto(u) || String(u);", 'const fichierPhoto = (u) => String(u);')],
  ['la plus petite gagne', (s) => s.replace('(largeurPhoto(u) || 0) > (largeurPhoto(a) || 0)', '(largeurPhoto(u) || 0) < (largeurPhoto(a) || 0)')],
  ['la galerie oublie', (s) => s.replace('if (!memo || memo.r !== r || !Array.isArray(cles)) return 0;', 'return 0;')],
  ['empreinte sur la longueur seule', (s) => s.replace('return `${t.length}:${a.toString(16)}:${b.toString(16)}`;', 'return `${t.length}`;')],
];
const MUTATIONS_FOND = [
  ['coffre : doublon par adresse', (s) => s.replace("const i = liste.findIndex((x) => fichierPhotoCoffre(x) === k);", 'const i = liste.indexOf(s);')],
  ['coffre : la f800 remplace', (s) => s.replace('largeurPhotoCoffre(s) > largeurPhotoCoffre(liste[i])', 'true')],
];

(async () => {
  const srcG = fs.readFileSync(SRC_GUIDE, 'utf8'), srcF = fs.readFileSync(SRC_FOND, 'utf8');
  const tous = [];
  let G = null; try { G = await chargerGuide(srcG); } catch (e) { tous.push({ ok: false, nom: 'A0 src/republierGuide.js se charge', d: e.message }); }
  if (G) tous.push(...await partieA(G));
  tous.push(...await partieB(srcF));
  const mut = [];
  if (!arg('--src-guide') && !arg('--src-fond')) {
    for (const [nom, m] of MUTATIONS_GUIDE) {
      const s2 = m(srcG); if (s2 === srcG) { mut.push({ ok: false, nom: `C mutation « ${nom} » introuvable (le banc ne suit plus le code)` }); continue; }
      let r2; try { r2 = await partieA(await chargerGuide(s2)); } catch (_) { r2 = [{ ok: false }]; }
      mut.push({ ok: r2.some((x) => !x.ok), nom: `C mutation « ${nom} » ⇒ rouge` });
    }
    for (const [nom, m] of MUTATIONS_FOND) {
      const s2 = m(srcF); if (s2 === srcF) { mut.push({ ok: false, nom: `C mutation « ${nom} » introuvable (le banc ne suit plus le code)` }); continue; }
      let r2; try { r2 = await partieB(s2); } catch (_) { r2 = [{ ok: false }]; }
      mut.push({ ok: r2.some((x) => !x.ok), nom: `C mutation « ${nom} » ⇒ rouge` });
    }
  }
  let rouges = 0;
  for (const x of [...tous, ...mut]) { if (!x.ok) rouges++; console.log(`${x.ok ? '✅' : '❌'} ${x.nom}${x.d && !x.ok ? ' — ' + x.d : ''}`); }
  console.log(rouges ? `\n❌ une photo, une fois : ${rouges} rouge(s)` : `\n✅ une photo, une fois, et la plus grande : ${tous.length + mut.length} contrôles verts`);
  process.exit(rouges ? 1 : 0);
})();
