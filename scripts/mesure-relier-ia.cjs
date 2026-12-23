// ════════════════════════════════════════════════════════════════════════════
//  MESURE « RELIER LES ACHATS » SUR DES DONNÉES FICTIVES (22 déc. 2026, lot achats-ia)
//  node scripts/mesure-relier-ia.cjs [--avant <dossier src d'avant>] [--json]
// ════════════════════════════════════════════════════════════════════════════
// Aucune donnée réelle : un jeu INVENTÉ (graine fixe) de paires physiques, chacune achetée (titre d'achat court, taille et
// couleur pas toujours écrites, date de retrait lue ou non) puis mise en ligne (titre d'annonce plus complet), plus des achats
// qui ne sont pas encore en ligne (des leurres du même modèle). Les PHOTOS sont des images inventées dessinées en pixels
// (couleur de la paire, une marque d'usure propre à CHAQUE paire, fond et cadrage différents entre l'achat et l'annonce) et
// passées dans la VRAIE empreinte (src/empreintePhoto.js).
// Ce que la mesure dit, pour chaque annonce, en exécutant src/relier/feuilleRelier.js (`sectionsRelier`, ce que la feuille
// montre) puis src/relier/departageAchat.js (`departager`, la cascade) :
//   · le bon achat est-il le 1er de la liste ? dans les 5 ?
//   · une proposition est-elle mise EN AVANT (le « duel ») ? et quand elle l'est, est-ce la bonne ?
//   · à quelle étape la cascade s'arrête : règles · image · IA de Chrome (atteinte : on compte les cas, l'IA n'est pas simulée)
//     · aucune (les photos ne tranchent pas, ou ne sont pas lues) ;
//   · le cas « 50 identiques » : rien de mis en avant.
// Il relie le jour de la mise en ligne ou jusqu'à six semaines plus tard (`relierApres`) : la fraîcheur par rapport à
// AUJOURD'HUI ne dit alors plus rien, l'écart retrait → mise en ligne, si.
// `--avant <dossier>` : rejoue les règles d'un autre arbre (ex. `git archive origin/main src | tar -x -C /tmp/avant`).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };

function lecture(SRC) {
  const APP = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  const bout = (debut, fin) => { const a = APP.indexOf(debut); const b = APP.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('introuvable : ' + debut); return APP.slice(a, b + fin.length); };
  const ctx = {};
  vm.runInNewContext([bout('const KNOWN_BRANDS=[', '];'), bout('function extractBrand(text){', '\n}'), bout('const COULEURS = {', '\n};'),
    bout('function extractColors(text){', '\n}'), bout('const KNOWN_MODELS = [', '];'), bout('function extractModel(text){', '\n}'), bout('function contientModele(t,k){', '\n}'),
    'this.extractBrand=extractBrand; this.extractColors=extractColors; this.extractModel=extractModel;'].join('\n'), ctx);
  return { marqueDe: ctx.extractBrand, couleursDe: ctx.extractColors, modeleDe: ctx.extractModel };
}

// ── Le jeu inventé ──────────────────────────────────────────────────────────
const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const MODELES = [['Nike', 'Air Force 1'], ['Nike', 'Dunk Low'], ['Adidas', 'Spezial'], ['Adidas', 'Samba OG'], ['New Balance', '550'], ['Asics', 'Gel Kayano 14'], ['Puma', 'Suede Classic'], ['Salomon', 'XT-6']];
const COUL = { noir: [28, 28, 30], blanc: [236, 236, 232], bleu: [40, 70, 160], vert: [50, 130, 70], rouge: [170, 30, 40], beige: [210, 190, 150], rose: [230, 120, 160], gris: [140, 140, 145] };
const NOMS_C = Object.keys(COUL);
const DEFAUTS = ['légère tache', 'semelle usée', 'petite rayure', ''];
const J = 86400e3, T0 = Date.parse('2026-09-01T10:00:00');

function jeu(graine = 7, nPaires = 160, nLeurres = 120) {
  const r = rnd(graine), pick = (l) => l[Math.floor(r() * l.length)];
  const paires = [];
  for (let i = 0; i < nPaires + nLeurres; i++) {
    const [marque, modele] = pick(MODELES), couleur = pick(NOMS_C), taille = String(38 + Math.floor(r() * 8));
    const commande = T0 + Math.floor(r() * 90) * J, recu = commande + (3 + Math.floor(r() * 6)) * J;
    const recuLu = r() < 0.8, prix = 30 + Math.floor(r() * 60), defaut = r() < 0.25 ? pick(DEFAUTS) : '';
    const achatTitre = [marque, modele, r() < 0.7 ? taille : '', r() < 0.5 ? couleur : '', defaut && r() < 0.5 ? defaut : ''].filter(Boolean).join(' ');
    const enLigne = recu + Math.floor(r() * 20) * J + 3600e3;
    const annonceTitre = [marque, modele, r() < 0.85 ? couleur : '', defaut && r() < 0.7 ? defaut : ''].filter(Boolean).join(' ');
    paires.push({ id: 'p' + i, marque, modele, couleur, taille, commande, recu, recuLu, prix, achatTitre, annonceTitre, enLigne, prixVente: Math.round(prix * (1.2 + r())),
      enVente: i < nPaires, relierApres: Math.floor(r() * 45) * J, tache: { x: 20 + Math.floor(r() * 50), y: 34 + Math.floor(r() * 20), c: pick([[90, 60, 40], [20, 20, 20], [200, 200, 60]]) } });
  }
  return paires;
}

// Une photo inventée : fond, la paire (sa couleur, une semelle claire), SA marque d'usure ; `v` = l'achat ou l'annonce
// (fond, cadrage, lumière différents).
function photo(p, v) {
  const W = 96, H = 96, px = new Uint8ClampedArray(W * H * 4), r = rnd(p.id.length * 97 + Number(p.id.slice(1)) * 13 + (v === 'a' ? 1 : 2));
  const fond = v === 'a' ? [200, 196, 188] : [120, 130, 140], dx = v === 'a' ? 0 : 5, dy = v === 'a' ? 0 : -3, k = v === 'a' ? 1 : 0.9;
  const c = COUL[p.couleur];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let col = fond;
    const cx = (x - 48 - dx) / 36, cy = (y - 52 - dy) / 18;
    if (cx * cx + cy * cy <= 1) col = y - dy > 62 ? [245, 245, 240] : c;
    const t = p.tache; if (Math.abs(x - t.x - dx) < 5 && Math.abs(y - t.y - dy) < 4 && cx * cx + cy * cy <= 1) col = t.c;
    const i = (y * W + x) * 4, n = (r() - 0.5) * 16;
    px[i] = col[0] * k + n; px[i + 1] = col[1] * k + n; px[i + 2] = col[2] * k + n; px[i + 3] = 255;
  }
  return { px, w: W, h: H };
}

async function mesurer(SRC, { bavard = true } = {}) {
  const lec = lecture(SRC);
  const { sectionsRelier } = await import(pathToFileURL(path.join(SRC, 'relier', 'feuilleRelier.js')).href + '?' + Math.random());
  let dep = null;
  try { dep = await import(pathToFileURL(path.join(SRC, 'relier', 'departageAchat.js')).href + '?' + Math.random()); } catch (_) { dep = null; }
  const ep = await import(pathToFileURL(path.join(R, 'src', 'empreintePhoto.js')).href);
  const paires = jeu();
  const parId = new Map(paires.map((p) => [p.id, p]));
  const achats = paires.map((p) => ({ cle: p.id, titre: p.achatTitre, photo: 'img:' + p.id + ':a', prix: p.prix, t: p.commande, tFrais: p.recuLu ? p.recu : p.commande,
    recuMs: p.recuLu ? p.recu : null, recuSource: p.recuLu ? 'clic' : '', lot: '' }));
  const memo = new Map();
  const empreinteDe = async (u) => { if (memo.has(u)) return memo.get(u); const [, id, v] = String(u).split(':'); const p = parId.get(id); const e = p ? ep.empreinteDePixels(photo(p, v).px, 96, 96) : null; memo.set(u, e); return e; };
  const st = { n: 0, top1: 0, top5: 0, vide: 0, duel: 0, duelJuste: 0, hesite: 0, etapes: { regles: 0, image: 0, iaChrome: 0, aucune: 0 }, top1Apres: 0, imageJuste: 0, imageN: 0, photosLues: 0 };
  for (const p of paires.filter((x) => x.enVente)) {
    st.n++;
    const cible = { titre: p.annonceTitre, marque: p.marque, taille: p.taille, photo: 'img:' + p.id + ':v', avantMs: p.enLigne, enLigneMs: p.enLigne, prix: p.prixVente, description: '' };
    const maint = p.enLigne + p.relierApres;   // il relie le jour même… ou six semaines plus tard
    const s = sectionsRelier({ elements: achats, cible, lecture: lec, maintenant: maint });
    const cles = s.suggestions.map((x) => x.el.cle);
    if (!cles.length) st.vide++;
    if (cles[0] === p.id) st.top1++;
    if (cles.includes(p.id)) st.top5++;
    const duel = !s.egalite && cles.length > 0;
    if (duel) { st.duel++; if (cles[0] === p.id) st.duelJuste++; }
    if (s.hesite) st.hesite++;
    let premier = cles[0];
    if (dep) {
      const iaAtteinte = { pret: async () => true, comparer: async () => null };   // on COMPTE les cas qui l'atteignent, sans la simuler
      const r = await dep.departager({ hesite: !!s.hesite, cible: { photo: cible.photo }, candidats: s.suggestions.map((x) => ({ cle: x.el.cle, photo: x.el.photo })), empreinteDe, similarite: ep.similarite, iaChrome: iaAtteinte });
      st.photosLues += r.appels.image;
      const etape = r.etape === 'aucune' && r.appels.iaChrome ? 'iaChrome' : r.etape;
      st.etapes[etape] = (st.etapes[etape] || 0) + 1;
      if (r.etape === 'image') { st.imageN++; if (r.tete === p.id) st.imageJuste++; premier = r.ordre[0]; }
    }
    if (premier === p.id) st.top1Apres++;
  }
  // 50 identiques : 50 achats de la même paire (même titre, même photo), une annonce.
  const id50 = Array.from({ length: 50 }, (_, i) => ({ cle: 'x' + i, titre: 'Adidas Spezial bleu 42', photo: 'img:p0:a', prix: 40, t: T0, tFrais: T0 + 5 * J, recuMs: T0 + 5 * J, recuSource: 'clic', lot: '' }));
  const s50 = sectionsRelier({ elements: id50, cible: { titre: 'Adidas Spezial bleu', marque: 'Adidas', taille: '42', photo: 'img:p0:v', avantMs: T0 + 10 * J, enLigneMs: T0 + 10 * J }, lecture: lec, maintenant: T0 + 11 * J });
  st.identiques = { suggestions: s50.suggestions.length, meilleure: s50.suggestions.filter((x) => x.meilleure).length, duel: !s50.egalite && s50.suggestions.length > 0 };
  if (bavard) {
    const pc = (a, b) => (b ? Math.round((a / b) * 100) + ' %' : '—');
    console.log(`Annonces mesurées : ${st.n} (achats : ${achats.length}, dont ${achats.length - st.n} leurres pas en ligne)`);
    console.log(`  bon achat 1er (règles) : ${st.top1} (${pc(st.top1, st.n)}) · dans les 5 : ${st.top5} (${pc(st.top5, st.n)}) · aucune suggestion : ${st.vide}`);
    console.log(`  proposition mise en avant (duel) : ${st.duel} — juste ${st.duelJuste}, FAUSSE ${st.duel - st.duelJuste}`);
    console.log(`  règles hésitent : ${st.hesite}`);
    if (dep) {
      console.log(`  cascade — règles : ${st.etapes.regles} · image locale : ${st.etapes.image} (juste ${st.imageJuste}/${st.imageN}) · IA de Chrome atteinte : ${st.etapes.iaChrome} · aucune : ${st.etapes.aucune}`);
      console.log(`  bon achat 1er après la photo : ${st.top1Apres} (${pc(st.top1Apres, st.n)}) · photos lues : ${st.photosLues}`);
    }
    console.log(`  50 identiques : ${st.identiques.suggestions} suggestions, ${st.identiques.meilleure} « meilleure », duel : ${st.identiques.duel ? 'OUI' : 'non'}`);
  }
  return st;
}

if (require.main === module) {
  const avant = arg('--avant');
  (async () => {
    if (avant) { console.log('── AVANT (' + avant + ')'); await mesurer(path.resolve(avant)); console.log('── APRÈS'); }
    const st = await mesurer(path.join(R, 'src'));
    if (process.argv.includes('--json')) console.log(JSON.stringify(st));
  })().catch((e) => { console.error(e); process.exitCode = 1; });
}
module.exports = { mesurer, jeu, photo };
