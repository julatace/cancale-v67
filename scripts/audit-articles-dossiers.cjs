// ═══════════════════════════════════════════════════════════
//  AUDIT — « MES ARTICLES » (14 déc. 2026, lot filigrane-dossiers) : src/atelier/articles.js EXÉCUTÉ
//  Julien : « un dossier où on peut voir les articles qu'on a publiés ». La règle (identité §5, trois états) :
//   A1 seulement les dossiers du studio (origine « en-attente »), pas retirés, avec un N° ; le plus récent d'abord ;
//   A2 50 dossiers au MÊME titre : chacun prend l'état de SON N° seulement (jamais le titre) — une annonce au même titre
//      sans le N° ne rend AUCUN dossier « en ligne » ;
//   A3 Vinted : vente + plus présent ⇒ « vendu » ; vente sans la liste des présents ⇒ « vente » (jamais « vendu ») ;
//      annonce + présent ⇒ « en ligne » ; annonce, présents pas sus ⇒ « publié » ; annonce, plus présent ⇒ « plus en ligne » ;
//   A4 les autres sites : un lien posé, site pas lu ⇒ « posté » (jamais « en ligne ») ; lu et présent ⇒ « en ligne » ;
//      lecture en cours ⇒ « lecture », ratée ⇒ « pas su » ;
//   A5 la marque d'un dossier déjà enregistré n'est dite « marquées » que si TOUTES ses photos se relisent avec SON identifiant ;
//   A6 l'écran (Articles.jsx) n'emploie aucun titre pour relier ; il passe par tr() ; il est branché (atelier + « + »).
//  `--prouve` : mutations de la règle ⇒ l'audit DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..');
const esbuild = require(path.join(RACINE, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');
const lire = (p) => fs.readFileSync(path.join(RACINE, p), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const MUTATIONS = {
  'titre-identite': ["const annonce = !!k && (index.annonces.get(k) || []).length > 0;", "const annonce = (!!k && (index.annonces.get(k) || []).length > 0) || (index.titres || new Set()).has(String(f.titre || ''));"],
  'vendu-sans-preuve': ["out.vinted = vente ? (present === false ? 'vendu' : 'vente')", "out.vinted = vente ? 'vendu'"],
  'lien-en-ligne': ["if (e !== 'a-publier') { out[s] = e; continue; }", "if (e === 'poste') { out[s] = 'en-ligne'; continue; } if (e !== 'a-publier') { out[s] = e; continue; }"],
  'marque-une-photo': ["return l.length > 0 && l.every((x) => x && x.etat === 'lu' && Number(x.id) === id);", "return l.some((x) => x && x.etat === 'lu' && Number(x.id) === id);"],
  'retirees-gardees': [".filter((f) => f && f.id && estEnAttente(f) && !f.retireeAt && str(f.numero))", ".filter((f) => f && f.id && estEnAttente(f) && str(f.numero))"],
};

async function charger(mutation) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-articles-'));
  const out = path.join(dossier, 'a.cjs');
  await esbuild.build({ entryPoints: [path.join(RACINE, 'src', 'atelier', 'articles.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error',
    plugins: [{ name: 'm', setup(b) { b.onLoad({ filter: /src[\\/]atelier[\\/]articles\.js$/ }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); if (mutation) { const [de, vers] = MUTATIONS[mutation]; if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); } return { contents: s, loader: 'js' }; }); } }] });
  const m = require(out); fs.rmSync(dossier, { recursive: true, force: true }); return m;
}

function controles(R, dit) {
  const { dossiersArticles, indexVinted, etatArticle, marqueProuvee } = R;
  // A1
  const neuves = {
    a: { id: 'a', numero: '12', origine: 'en-attente', creeAt: '2026-12-10T10:00:00Z' },
    b: { id: 'b', numero: '13', origine: 'en-attente', creeAt: '2026-12-12T10:00:00Z' },
    c: { id: 'c', numero: '14', origine: 'en-attente', creeAt: '2026-12-13T10:00:00Z', retireeAt: '2026-12-13T11:00:00Z' },
    d: { id: 'd', numero: '', origine: 'en-attente', creeAt: '2026-12-13T10:00:00Z' },
    e: { id: 'e', numero: '15', creeAt: '2026-12-14T10:00:00Z' },
  };
  const l = dossiersArticles(neuves).map((f) => f.id);
  dit(JSON.stringify(l) === '["b","a"]', 'A1 les dossiers du studio seulement (ni retiré, ni sans N°, ni hors studio), le plus récent d’abord', l);
  // A2 — 50 dossiers au même titre ; une annonce Vinted au même titre SANS N°, et UNE annonce portant le N° 107.
  const memes = {}; for (let i = 0; i < 50; i++) memes['f' + i] = { id: 'f' + i, numero: String(100 + i), origine: 'en-attente', titre: 'Nike Air Max 90 blanche 42', creeAt: '2026-12-01T00:00:' + String(i).padStart(2, '0') + 'Z' };
  const index = indexVinted({ annonces: { 9001: { titre: 'Nike Air Max 90 blanche 42' }, 9002: { numero: '107', titre: 'Nike Air Max 90 blanche 42' } }, ventes: {} });
  index.titres = new Set(['Nike Air Max 90 blanche 42']);
  const phys = new Set(['107']);
  const enLigne = dossiersArticles(memes).filter((f) => etatArticle(f, { index, physiques: phys, sites: {} }).sites.vinted === 'en-ligne').map((f) => f.numero);
  const touches = dossiersArticles(memes).filter((f) => etatArticle(f, { index, physiques: phys, sites: {} }).sites.vinted !== 'a-publier').map((f) => f.numero);
  dit(JSON.stringify(enLigne) === '["107"]' && JSON.stringify(touches) === '["107"]', 'A2 50 dossiers au même titre : seul le N° 107 (porté par SON annonce) a un état Vinted — « en ligne »', { enLigne, touches });
  // A3
  const f = { id: 'x', numero: '231', origine: 'en-attente' };
  const iv = indexVinted({ annonces: { 1: { numero: '231' } }, ventes: { t1: { numero: '231' } } });
  const ia = indexVinted({ annonces: { 1: { numero: '0231' } }, ventes: {} });
  const v = (ix, ph) => etatArticle(f, { index: ix, physiques: ph, sites: {} }).sites.vinted;
  dit(v(iv, new Set(['5'])) === 'vendu' && v(iv, null) === 'vente' && v(iv, new Set(['231'])) === 'vente', 'A3 vendu = vente ET plus présent ; sans la liste des présents ⇒ « vente reliée », jamais « vendu »', [v(iv, new Set(['5'])), v(iv, null), v(iv, new Set(['231']))]);
  dit(v(ia, new Set(['231'])) === 'en-ligne' && v(ia, null) === 'publie' && v(ia, new Set(['9'])) === 'parti', 'A3 annonce : présent ⇒ en ligne ; présents pas sus ⇒ publié ; plus présent ⇒ plus en ligne (N° « 0231 » = « 231 »)', [v(ia, new Set(['231'])), v(ia, null), v(ia, new Set(['9']))]);
  const e3 = etatArticle(f, { index: iv, physiques: new Set(['5']), sites: {} });
  dit(e3.etat === 'vendu' && e3.publies.join() === 'vinted', 'A3 le résumé : vendu, publié sur Vinted', e3);
  // A4
  const g = { id: 'y', numero: '232', origine: 'en-attente', lienLbc: { adId: 'L1' }, lienVc: { productId: 'V1' } };
  const vide = indexVinted({});
  const s1 = etatArticle(g, { index: vide, sites: { leboncoin: null, vestiaire: { ids: new Set(['V1']) }, ebay: new Set(), ebayIds: new Set() } }).sites;
  dit(s1.leboncoin === 'poste' && s1.vestiaire === 'en-ligne' && s1.ebay === 'a-publier', 'A4 lien posé + site pas lu ⇒ « posté » (jamais en ligne) ; lu et présent ⇒ en ligne', s1);
  const s2 = etatArticle({ id: 'z', numero: '233', origine: 'en-attente' }, { index: vide, sites: undefined }).sites;
  const s3 = etatArticle({ id: 'z', numero: '233', origine: 'en-attente' }, { index: vide, sites: null }).sites;
  dit(s2.leboncoin === 'lecture' && s2.ebay === 'lecture' && s3.vestiaire === 'pas-su' && s3.vinted === 'a-publier', 'A4 lecture en cours ⇒ « lecture » ; ratée ⇒ « pas su » (Vinted se lit sur les cartes de l’appareil)', { s2, s3 });
  // A5
  const fm = { id: 'm', numero: '316', marqueId: 4242 };
  const lu = (id) => ({ etat: 'lu', id });
  dit(marqueProuvee(fm, [lu(4242), lu(4242), lu(4242), lu(4242)]) === true, 'A5 4 photos relues avec SON identifiant ⇒ « marquées »');
  dit(!marqueProuvee(fm, [lu(4242), lu(4242), null, lu(4242)]) && !marqueProuvee(fm, [lu(4242), lu(99)]) && !marqueProuvee(fm, []) && !marqueProuvee({ id: 'n', numero: '1' }, [lu(1)]) && !marqueProuvee({ ...fm, marquees: true }, [lu(4242)]),
    'A5 une photo illisible, un autre identifiant, aucune photo, pas d’identifiant ⇒ rien n’est écrit');
}

(async () => {
  let rouges = 0;
  const dit = (ok, quoi, d) => { if (!ok) rouges++; if (!PROUVE) console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : '\n       ' + JSON.stringify(d).slice(0, 400))); };
  if (!PROUVE) {
    controles(await charger(''), dit);
    // A6 — l'écran.
    const ecran = sansCommentaires(lire('src/atelier/Articles.jsx'));
    dit(!/titre[\s\S]{0,40}(===|includes|indexOf|localeCompare)/.test(ecran.replace(/String\(f\.titre[^)]*\)/g, '')) && /etatArticle\(f, \{ index, physiques, sites, cle \}\)/.test(ecran), 'A6 l’écran relie par la règle (N°, identifiants), jamais par le titre');
    const textes = [...ecran.matchAll(/>([^<>{}\n]*[A-Za-zÀ-ÿ]{3,}[^<>{}\n]*)</g)].map((m) => m[1].trim()).filter(Boolean);
    dit(!textes.length, 'A6 aucun texte visible en dur (tout par tr())', textes);
    const at = sansCommentaires(lire('src/atelier/Atelier.jsx')), app = sansCommentaires(lire('src/App.jsx'));
    dit(/etape === 'articles'/.test(at) && /<MesArticles /.test(at) && /depart\.articles\) setEtape\('articles'\)/.test(at), 'A6 l’atelier monte « Mes articles »');
    dit(/articles: !!\(opts && opts\.articles\)/.test(sansCommentaires(lire('src/atelier/ouvrir.js'))), 'A6 l’ouverture transmet « articles » (sinon l’atelier s’ouvre sur Photos)');
    dit(/cle: 'articles'[\s\S]{0,200}ouvrirAtelierVente\(\{ articles: true \}\)/.test(app), 'A6 le « + » ouvre « Mes articles »');
    console.log(rouges ? `❌ audit-articles-dossiers : ${rouges} rouge(s)` : '✅ audit-articles-dossiers : tout est vert');
  } else {
    let attrapees = 0;
    for (const m of Object.keys(MUTATIONS)) { rouges = 0; try { controles(await charger(m), dit); } catch (e) { rouges++; } console.log((rouges ? '  ✅ rougit : ' : '  ❌ NE rougit PAS : ') + m); if (rouges) attrapees++; }
    rouges = attrapees === Object.keys(MUTATIONS).length ? 0 : 1;
    console.log(rouges ? '❌ --prouve : une mutation passe' : '✅ --prouve : chaque mutation rougit');
  }
  process.exit(rouges ? 1 : 0);
})();
