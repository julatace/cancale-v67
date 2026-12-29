// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — VITESSE DE VENTES, D'ACHATS ET DE MESSAGES SANS CHANGER UN CHIFFRE (28 déc., lot vitesse-ventes)
//  Récit : docs/passation/2026-12-28-vitesse-ventes.md. EXÉCUTE les vraies règles de src/ contre la règle d'AVANT (recopiée ici,
//  telle quelle, comme oracle) sur des milliers de cas tirés au hasard (graine fixe) :
//   A `memeContenu` (src/calculParesseux.js) : la comparaison sans textes (`egalCommeJson`) rend EXACTEMENT la réponse des deux
//     textes (`JSON.stringify(a) === JSON.stringify(b)`) — valeurs piégées comprises (−0, NaN, `undefined`, dates, clés rangées autrement) ;
//   B `jumellesEnvoi` / `avecAlertesEnvoi` (src/envoiAlertes.js) : le stock rangé par taille rend les MÊMES N° de jumelles, dans le même
//     ordre, que la boucle d'avant sur tout le stock (avec la vraie règle `memeModele`) ;
//   C `jourParis` (src/versementReleve.js) : la réponse gardée par texte est celle de `formatToParts`, à chaque appel, même répété ;
//   D Ventes : « À envoyer » et « En route » sont gardés par version des données (la liste des lectures : audit-calcul-par-version).
//  `--mutations` : chaque règle réaffaiblie dans une copie voisine doit rendre l'audit ROUGE.
//  `RACINE_AUDIT=<dossier>` : lancer sur un autre arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE_AUDIT ? path.resolve(process.env.RACINE_AUDIT) : path.join(__dirname, '..');

async function charger(rel, mut) {
  const abs = path.join(RACINE, rel);
  if (!fs.existsSync(abs)) throw new Error('absent : ' + rel);
  if (mut && mut.fichier === rel) {
    const src = fs.readFileSync(abs, 'utf8');
    if (!src.includes(mut.avant)) throw new Error('mutation introuvable dans ' + rel + ' : ' + mut.avant.slice(0, 60));
    const voisin = path.join(path.dirname(abs), '.mut-' + Math.random().toString(36).slice(2) + '-' + path.basename(abs));
    fs.writeFileSync(voisin, src.split(mut.avant).join(mut.apres));
    try { return await import(pathToFileURL(voisin).href); } finally { try { fs.unlinkSync(voisin); } catch (_) {} }
  }
  return import(pathToFileURL(abs).href + '?v=' + Math.random());
}

// Hasard reproductible.
function hasard(graine) { let x = graine >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

// ── A. Valeurs JSON piégées ─────────────────────────────────────────────────
function valeur(r, prof = 0) {
  const k = r();
  if (prof > 3 || k < 0.45) {
    const p = [() => Math.floor(r() * 5), () => -0, () => 0, () => NaN, () => Infinity, () => null, () => undefined, () => 'a', () => 'b', () => '1', () => true, () => false,
      () => r() * 10, () => new Date(1767225600000 + Math.floor(r() * 3) * 1000), () => () => 1, () => 1e21];
    return p[Math.floor(r() * p.length)]();
  }
  if (k < 0.7) { const n = Math.floor(r() * 4); const L = []; for (let i = 0; i < n; i++) L.push(valeur(r, prof + 1)); return L; }
  const n = Math.floor(r() * 4); const o = {}; const cles = ['x', 'y', 'z', 'w'];
  for (let i = 0; i < n; i++) o[cles[Math.floor(r() * cles.length)]] = valeur(r, prof + 1);
  return o;
}
function copieVoisine(v, r) {   // une copie (souvent égale), parfois retouchée, parfois clés réordonnées
  if (v === null || typeof v !== 'object' || v instanceof Date) { if (r() < 0.12) return valeur(r, 3); return v instanceof Date ? new Date(v.getTime()) : v; }
  if (Array.isArray(v)) { const L = v.map((x) => copieVoisine(x, r)); if (r() < 0.06) L.push(valeur(r, 3)); return L; }
  let cles = Object.keys(v); if (r() < 0.1) cles = cles.slice().reverse();
  const o = {}; for (const k of cles) o[k] = copieVoisine(v[k], r);
  if (r() < 0.05) o.q = valeur(r, 3);
  return o;
}
const texteEgal = (a, b) => { try { return JSON.stringify(a) === JSON.stringify(b); } catch (_) { return false; } };

// ── B. La boucle d'AVANT (src/envoiAlertes.js du 24 déc., recopiée telle quelle) ─────────────────────────────────────
function jumellesAvant(vente, stock, { marqueDe, modeleDe = null, couleursDe = null, cleNum = (x) => String(x == null ? '' : x).trim().toUpperCase() } = {}, { memeModele, tailleDe }) {
  const str = (v) => String(v == null ? '' : v).trim();
  if (!vente || typeof marqueDe !== 'function' || !Array.isArray(stock)) return [];
  const kV = str(vente.num) ? cleNum(vente.num) : '';
  const tV = tailleDe(vente);
  if (!kV || !tV) return [];
  const out = new Map();
  for (const s of stock) {
    if (!s || !str(s.num)) continue;
    const kS = cleNum(s.num);
    if (!kS || kS === kV || out.has(kS)) continue;
    const tS = tailleDe(s);
    if (!tS || tS !== tV) continue;
    if (!memeModele(vente, s, { marqueDe, modeleDe, couleursDe })) continue;
    out.set(kS, str(s.num));
  }
  return [...out.values()].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
}

async function verifier(mut = null, muet = false) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300) : ''}`); };

  // A ────────────────────────────────────────────────────────────────────────
  const CP = await charger('src/calculParesseux.js', mut);
  CP.nuageCharge();
  {
    const r = hasard(7); let n = 0, ecarts = [], tranches = 0, egaux = 0;
    for (let i = 0; i < 40000; i++) {
      const a = { ...(i % 3 ? {} : { racine: 1 }), v: valeur(r), w: valeur(r) };
      const b = r() < 0.5 ? copieVoisine(a, r) : { ...(i % 3 ? {} : { racine: 1 }), v: valeur(r), w: valeur(r) };
      const attendu = Object.keys(a).length !== Object.keys(b).length ? false : texteEgal(a, b);
      const vu = CP.memeContenu(a, b);
      n++; if (vu !== attendu && ecarts.length < 3) ecarts.push({ a: String(JSON.stringify(a)), b: String(JSON.stringify(b)), attendu, vu });
      if (vu !== attendu) ecarts.n = (ecarts.n || 0) + 1;
      const t = CP.egalCommeJson ? CP.egalCommeJson(a, b) : undefined; if (t !== undefined) { tranches++; if (t !== texteEgal(a, b)) { ecarts.n = (ecarts.n || 0) + 1; if (ecarts.length < 3) ecarts.push({ egalCommeJson: t, a: JSON.stringify(a), b: JSON.stringify(b) }); } }
      if (attendu) egaux++;
    }
    dit(!ecarts.n, `A1 memeContenu = les deux textes sur ${n} paires d'objets (${egaux} égales), valeurs piégées comprises`, ecarts);
    dit(tranches > n * 0.4, `A2 la comparaison sans textes tranche seule ${tranches}/${n} paires (les autres repassent par les textes)`);
    const cas = [
      [{ a: -0 }, { a: 0 }, true], [{ a: NaN }, { a: null }, true], [{ a: [undefined] }, { a: [null] }, true], [{ a: 1, b: 2 }, { b: 2, a: 1 }, false],
      [{ a: undefined, b: 1 }, { c: undefined, b: 1 }, true], [{ a: [1, 2] }, { a: [1, 2, 3] }, false], [{ a: new Date(0) }, { a: '1970-01-01T00:00:00.000Z' }, true],
      [{ a: { toJSON: () => 5 } }, { a: 5 }, true], [{ a: 1e21 }, { a: 1e21 }, true], [{ a: Infinity }, { a: -Infinity }, true], [{ a: 'x' }, { a: 'y' }, false],
    ];
    const ratesC = cas.filter(([a, b, att]) => CP.memeContenu(a, b) !== att);
    dit(!ratesC.length, `A3 ${cas.length} cas piégés (−0, NaN, undefined, date, toJSON, ordre des clés) : la réponse des textes`, ratesC.map(([a, b]) => [JSON.stringify(a), JSON.stringify(b)]));
    const T = { a: [1, 2, 3], m: 'x' };
    dit(CP.memeContenu(T, T) === true && CP.memeContenu([T], [T]) === true && CP.memeContenu([T], [{ ...T }]) === false, 'A4 tableau : mêmes éléments = mêmes OBJETS (règle d\'avant, inchangée)');
  }

  // B ────────────────────────────────────────────────────────────────────────
  {
    const E = await charger('src/envoiAlertes.js', mut);
    const { memeModele } = await import(pathToFileURL(path.join(RACINE, 'src', 'dejaEnStock.js')).href);
    const { tailleNorm, tailleDuTitre } = await import(pathToFileURL(path.join(RACINE, 'src', 'suggestionsAchat.js')).href);
    const tailleDe = (x) => (x && x.taille ? tailleNorm(x.taille) : '') || tailleDuTitre((x && x.titre) || '');
    const r = hasard(11);
    const marques = ['Nike', 'Adidas', 'New Balance', 'Asics', ''];
    const modeles = ['Air Max 90', 'Air Force 1', 'Dunk Low', 'Samba OG', 'Gazelle', '550', '2002R', 'Gel Kayano 14', 'Stan Smith', 'Jordan 1 Mid'];
    const tailles = ['42', '43', '44', '42.5', '44 2/3', 'EU 43', '', '41'];
    const nums = () => { const k = r(); return k < 0.05 ? '' : k < 0.1 ? 'B' + Math.floor(r() * 40) : k < 0.15 ? '0' + Math.floor(r() * 40) : String(Math.floor(r() * 400)); };
    const art = () => { const m = marques[Math.floor(r() * marques.length)], mo = modeles[Math.floor(r() * modeles.length)], t = tailles[Math.floor(r() * tailles.length)];
      return { id: Math.floor(r() * 1e9), num: nums(), titre: `${m} ${mo}${r() < 0.3 ? ' taille ' + (t || '43') : ''}`.trim(), marque: r() < 0.5 ? m : undefined, taille: r() < 0.7 ? t : undefined, depose: r() < 0.1 }; };
    const stock = []; for (let i = 0; i < 1600; i++) stock.push(r() < 0.01 ? null : art());
    const ventes = []; for (let i = 0; i < 400; i++) ventes.push({ ...art(), cle: 'v:' + i, site: 'vinted', compte: 'c' + (i % 3), acheteur: 'a' + (i % 37) });
    const marqueDe = (t) => { const m = /nike|adidas|new balance|asics/i.exec(String(t)); return m ? m[0].replace(/\b\w/g, (c) => c.toUpperCase()) : ''; };
    const cleNum = (x) => { const s = String(x == null ? '' : x).trim().toUpperCase().replace(/\s+/g, ''); const m = /^([A-Z]*)0*(\d+)$/.exec(s); return m ? m[1] + m[2] : s; };
    const o = { marqueDe, modeleDe: null, couleursDe: null, cleNum };
    let ecarts = 0, avecJum = 0, premier = null;
    for (const v of ventes) {
      const a = jumellesAvant(v, stock, o, { memeModele, tailleDe }), b = E.jumellesEnvoi(v, stock, o);
      if (a.length) avecJum++;
      if (JSON.stringify(a) !== JSON.stringify(b)) { ecarts++; if (!premier) premier = { vente: v, avant: a, apres: b }; }
    }
    dit(!ecarts && avecJum > 40, `B1 jumellesEnvoi : ${ventes.length} ventes × ${stock.length} annonces, les mêmes N° dans le même ordre (${avecJum} ventes ont des jumelles)`, premier || { avecJum });
    // Sans cleNum (la clé par défaut) : la même chose.
    let ecarts2 = 0; for (const v of ventes.slice(0, 120)) { const a = jumellesAvant(v, stock, { marqueDe }, { memeModele, tailleDe }), b = E.jumellesEnvoi(v, stock, { marqueDe }); if (JSON.stringify(a) !== JSON.stringify(b)) ecarts2++; }
    dit(!ecarts2, 'B2 la clé de N° par défaut : les mêmes jumelles', ecarts2);
    // La rangée entière (notes, jumelles, même acheteur) : identique à celle bâtie avec la boucle d'avant.
    const textes = { jumelle: (n, p) => 'J:' + n.join(',') + (p ? '+' + p : ''), memeAcheteur: (n) => 'M:' + n };
    const R = E.avecAlertesEnvoi(ventes, { stock, ...o, textes });
    const meme = E.memeAcheteurEnvois(ventes);
    const attendu = ventes.map((rg) => { const jum = !rg.depose ? jumellesAvant(rg, stock, o, { memeModele, tailleDe }) : []; const n = meme.get(String(rg.cle)) || 0; if (!jum.length && !n) return rg;
      const notes = []; const vus = jum.slice(0, E.JUMELLES_MAX), plus = jum.length - vus.length; if (jum.length) notes.push({ cle: 'jumelle', texte: textes.jumelle(vus, plus) }); if (n) notes.push({ cle: 'meme-acheteur', texte: textes.memeAcheteur(n) });
      return { ...rg, jumelles: jum, memeAcheteur: n || 0, notes }; });
    dit(JSON.stringify(R) === JSON.stringify(attendu) && R.every((x, i) => (x === ventes[i]) === (attendu[i] === ventes[i])), `B3 avecAlertesEnvoi : les ${ventes.length} rangées identiques (texte et identité d'une rangée sans alerte)`);
    dit(E.avecAlertesEnvoi(ventes, { stock: null, ...o, textes }).every((x) => !x.jumelles || !x.jumelles.length), 'B4 annonces pas lues (stock null) ⇒ aucune jumelle dite');
  }

  // C ────────────────────────────────────────────────────────────────────────
  {
    const V = await charger('src/versementReleve.js', mut);
    const F = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
    const oracle = (d) => { const t = Date.parse(String(d == null ? '' : d)); if (!Number.isFinite(t)) return null; const p = {}; for (const x of F.formatToParts(t)) p[x.type] = x.value; return p.year && p.month && p.day ? `${p.year}-${p.month}-${p.day}` : null; };
    const r = hasard(5); const entrees = [];
    for (let i = 0; i < 6000; i++) { const t = 1700000000000 + Math.floor(r() * 9e10); const k = r();
      entrees.push(k < 0.3 ? new Date(t).toISOString() : k < 0.45 ? t : k < 0.55 ? new Date(t) : k < 0.6 ? 'pas une date' : k < 0.63 ? null : k < 0.66 ? '' : k < 0.7 ? new Date(t).toISOString().slice(0, 10) : new Date(t).toISOString().replace('Z', '+02:00')); }
    // Les heures autour de minuit à Paris (le jour change) et des changements d'heure.
    for (const s of ['2026-03-28T23:30:00Z', '2026-03-29T00:30:00Z', '2026-03-29T01:30:00Z', '2026-10-24T22:30:00Z', '2026-10-24T23:30:00Z', '2026-10-25T00:30:00Z', '2026-12-31T23:00:00Z', '2026-12-31T22:59:59.999Z']) entrees.push(s);
    let ecarts = 0, premier = null;
    for (let tour = 0; tour < 3; tour++) for (const d of entrees) { const a = oracle(d), b = V.jourParis(d); if (a !== b) { ecarts++; if (!premier) premier = { d: String(d), attendu: a, vu: b }; } }
    dit(!ecarts, `C1 jourParis : ${entrees.length} dates × 3 tours (gardée par texte) = formatToParts à chaque appel`, premier);
  }

  // D ────────────────────────────────────────────────────────────────────────
  {
    const C = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
    dit(/const rangsEnvoyerGardes = useCalculParVersion\(\(\) => rangsEnvoyerNatifCalc\(\)/.test(C) && /const routeNatif = useCalculParVersion\(\(\) => routeNatifCalc\(\)/.test(C),
      'D1 « À envoyer » et « En route » sont gardés par version des données (useCalculParVersion)');
    dit(/const rangsNV = rangsEnvoyerNatif\(\);/.test(C) && /imprimerPret: v/.test(C) && /pretPour\(sigLigne\(lp\)\)/.test(C), 'D2 « prêt d\'avance » (PDF préparé, une ref) est relu à chaque rendu, hors de la garde');
    const A = require('child_process').spawnSync(process.execPath, [path.join(RACINE, 'scripts', 'audit-calcul-par-version.cjs')], { encoding: 'utf8' });
    dit(A.status === 0, 'D3 audit-calcul-par-version : chaque donnée lue par les deux calculs est dans leur clé', (A.stdout || '').split('\n').filter((l) => /❌|absent/.test(l)).join(' | '));
  }
  return ko;
}

const MUTATIONS = [
  { nom: 'A : égales dès que les deux sont des textes', fichier: 'src/calculParesseux.js', avant: '    return a === b;\n  }\n  const aa', apres: '    return true;\n  }\n  const aa' },
  { nom: 'A : longueurs différentes = égales', fichier: 'src/calculParesseux.js', avant: 'if (a.length !== b.length) return false;', apres: 'if (a.length !== b.length) return true;' },
  { nom: 'A : l\'ordre des clés oublié', fichier: 'src/calculParesseux.js', avant: 'if (ka[i] !== kb[i]) memes = false;', apres: 'if (!kb.includes(ka[i])) memes = false;' },
  { nom: 'A : −0 / NaN tranchés sans les textes', fichier: 'src/calculParesseux.js', avant: "(t === 'number' && Number.isFinite(x))", apres: "t === 'number'" },
  { nom: 'B : les tiroirs sans le N° de la vente exclu', fichier: 'src/envoiAlertes.js', avant: 'if (kS === kV || out.has(kS)) continue;', apres: 'if (out.has(kS)) continue;' },
  { nom: 'B : le dernier N° d\'une clé gagne', fichier: 'src/envoiAlertes.js', avant: 'if (kS === kV || out.has(kS)) continue;', apres: 'if (kS === kV) continue;' },
  { nom: 'B : les tiroirs rangés par taille du titre seul', fichier: 'src/envoiAlertes.js', avant: 'const tS = tailleDe(s); if (!tS) continue;', apres: 'const tS = tailleDuTitre(s.titre || \'\'); if (!tS) continue;' },
  { nom: 'C : gardée par les 10 premiers caractères', fichier: 'src/versementReleve.js', avant: "const k = String(d == null ? '' : d);", apres: "const k = String(d == null ? '' : d).slice(0, 10);" },
  { nom: 'C : un texte illisible gardé comme le précédent', fichier: 'src/versementReleve.js', avant: 'if (deja !== undefined) return deja;', apres: 'if (deja !== undefined || JOURS_PARIS.size) return deja === undefined ? [...JOURS_PARIS.values()].pop() : deja;' },
];

(async () => {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const m of MUTATIONS) { let ko = 0; try { ko = await verifier(m, true); } catch (e) { ko = 1; console.log('   (' + String(e.message || e).slice(0, 120) + ')'); } console.log(`${ko ? 'ROUGE' : 'VERT ✗'}  mutation « ${m.nom} »`); if (ko) rouges++; }
    console.log(`\naudit-vitesse-ventes --mutations : ${rouges}/${MUTATIONS.length} mutation(s) rouges`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const ko = await verifier();
  console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
