// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — AUCUN ARTICLE SANS N°, PARTOUT (14 déc. 2026, lot numeros-partout)
//
//  Julien, 14 déc. : « on ne doit pas retrouver une annonce sans numéro, ce n'est pas possible.
//  Même si on publie… qu'on change d'extension, c'est totalement nouveau. Mais il faut quand même
//  attribuer un numéro, même si l'article est déjà vendu. »
//
//  Base INVENTÉE (dépôt public : aucune donnée réelle). On EXÉCUTE, avec le VRAI `prochainLibre`
//  d'App.jsx et les vrais modules :
//   Z1  le passage de numérotation des annonces Vinted (Comptabilite, <numerotation-passage>, tel
//       quel dans une vm, scripts/_numerotation-vm.cjs) et la VRAIE `annonceNumerotable` :
//       50 annonces au même titre, une annonce d'avant la coupure, une sans date, une publiée par
//       un autre outil, une lue sur un dressing partiel, une à la photo de deux fiches (ambiguë),
//       une à la photo d'une fiche « B230 », une republiée ⇒ chacune a SON N° ; la republiée garde
//       le sien (12) ; aucun N° du pool, aucun N° d'un trou (4…9), aucun « B… » ; une question
//       d'identité garde 24 h, pas plus ;
//   Z2  les ventes Vinted : une vente vue déjà vendue après la coupure (hors des 60 jours) reçoit un
//       N° ; l'historique d'avant la coupure et une vente annulée, non ; la règle est branchée ;
//   Z3  Leboncoin et eBay : en ligne, « à confirmer », vendue, « à relier » (vendeur qui a Vinted)
//       ⇒ un N° ; retirée ⇒ aucun ; la même paire reliée par IDENTITÉ (référence VRM-34, SKU VRM-34)
//       garde le N° 34 (un seul) ; un sosie au même titre sans identité ⇒ SON N° ; la numérotée
//       « à relier » reste proposée à la liaison (`annonceLue` : son N° comme N° du site) ;
//   Z4  Vestiaire : une vente déjà partie (pas « à expédier ») dont l'annonce n'a jamais été lue
//       reçoit le N° de son produit ; une vente annulée, non ;
//   Z5  tous les N° donnés (Z1, Z3, Z4 enchaînés sur le même pool) : distincts, après le plus haut.
//  `--mutation=<nom>|toutes` : chaque règle réaffaiblie doit rougir. ⚠️ Ne meurt pas : il rapporte.
//  `--racine=<dossier>` : l'arbre jugé (une copie mutée ; ou copier ce fichier et
//  scripts/_numerotation-vm.cjs dans un `git archive` du code d'avant, §6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const SA = require('./_source-app.cjs'); try { SA.brancher(); } catch (_) {}
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const RACINE = (process.argv.find((a) => a.startsWith('--racine=')) || '').slice(9) || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const MUTATIONS = {
  coupure: ['src/ecrans/Comptabilite.jsx', 'const annonceNumerotable = () => annonceNumerotablePartout();', 'const annonceNumerotable = (it, dates, coupure = coupureNumerotation()) => { if (coupure == null) return true; const t = dateMiseEnLigneMs(it, dates); return t != null && t >= coupure; };'],
  attenteSansFin: ['src/numeroPartout.js', 'return maintenant - t >= delai;', 'return false;'],
  sansDateAttend: ['src/numeroPartout.js', "if (!(Number.isFinite(t) && t > 0)) return true;", "if (!(Number.isFinite(t) && t > 0)) return false;"],
  pasDeDelai: ['src/numeroPartout.js', 'return maintenant - t >= delai;', 'return true;'],
  venteHistorique: ['src/numeroPartout.js', 'return !!(aEnvoyer || recente || apresCoupure);', 'return !!(aEnvoyer || recente);'],
  venteBranchee: ['src/ecrans/Comptabilite.jsx', 'apresCoupure: venteApresCoupure(o),', 'apresCoupure: false,'],
  aRelier: ['src/articles/numerosSites.js', '    ids.push({ site: a.site, id: String(a.id), aRelier: !a.propre && aVinted !== false });', "    if (a.propre || aVinted === false) ids.push({ site: a.site, id: String(a.id) }); else attendent.push({ site: a.site, id: String(a.id), raison: 'a-relier' });"],
  siteVendue: ['src/articles/numerosSites.js', "export const ETATS_NUMEROTES = ['enligne', 'aconfirmer', 'pause', 'vendue'];", "export const ETATS_NUMEROTES = ['enligne'];"],
  vcPartie: ['src/numerosVestiaire.js', '    if (!objet(v) || venteAnnulee(v)) continue;', '    if (!objet(v) || v.aExpedier !== true || venteAnnulee(v)) continue;'],
  identiteSite: ['src/articles/numerosSites.js', "if (cle(a.numero || '') || String(a.vintedId || '').trim()) continue;", ''],
  trou: ['src/App.jsx', 'for (const x of prisInt) { const n = Number(x); if (Number.isFinite(n) && n >= c) c = n + 1; }', 'while (prisInt.has(c)) c++;'],
};

if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
  let attrapees = 0;
  for (const nom of noms) {
    const m = MUTATIONS[nom]; if (!m) { console.log(`❌ mutation inconnue : ${nom}`); continue; }
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-partout-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(t, 'src'), { recursive: true });
    if (fs.existsSync(path.join(RACINE, 'package.json'))) fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, m[0]); const src = fs.readFileSync(p, 'utf8');
    if (!src.includes(m[1])) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${m[0]}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, src.replace(m[1], m[2]));
    const r = spawnSync(process.execPath, [__filename, '--racine=' + t], { encoding: 'utf8', timeout: 240000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0; if (ok) attrapees++;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${ok ? rouges + ' rouge(s)' : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(attrapees === noms.length ? `\n✅ ${attrapees}/${noms.length} mutations attrapées` : `\n❌ ${noms.length - attrapees} mutation(s) non attrapée(s)`);
  process.exit(attrapees === noms.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); return !!c; };
const imp = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href); } catch (e) { dit(false, f + ' se charge', String((e && e.message) || e).slice(0, 200)); return null; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
const fin = () => { console.log(ko ? `\n❌ Numéros partout : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ Numéros partout : ${ok} contrôles verts`); process.exit(ko ? 1 : 0); };

(async () => {
  const { charger, passageAvec } = require('./_numerotation-vm.cjs');
  const L = await charger(RACINE);
  const APP = SA.sourceAppDe(path.join(RACINE, 'src', 'App.jsx'));
  const CODE = sansCommentaires(APP);
  const cleNum = L.A && L.A.cleNum;
  const prochainLibre = L.A && L.A.prochainLibre;
  if (!L.corps || !cleNum || !prochainLibre) { dit(false, 'le passage de numérotation et ses règles se chargent', L.manque); return fin(); }
  const P = await imp('src/numeroPartout.js');
  const N = await imp('src/articles/numerosSites.js');
  const LS = await imp('src/liaisonSites.js');
  const V = await imp('src/numerosVestiaire.js');

  const MAINT = Date.parse('2026-12-14T12:00:00.000Z');
  const COUPURE = Date.parse('2026-10-09T00:00:00.000Z');
  const H = 3600e3, J = 24 * H;
  const archive = (n) => /^B\d/i.test(String(n));
  const servis0 = [1, 2, 3, 10, 12, 20, 21, 'B230'];          // un TROU (4…9), le plus haut 21, une archive
  const PLUS_HAUT = 21;

  // ── Z1 · Vinted ───────────────────────────────────────────────────────────
  // La VRAIE `annonceNumerotable` (une ligne de Comptabilite), avec la coupure de la 013.
  const ligneAN = (/\nconst annonceNumerotable = [^\n]*\n/.exec(APP) || [''])[0];
  let annonceNumerotable = null;
  try { annonceNumerotable = vm.runInNewContext(ligneAN + ';annonceNumerotable', { coupureNumerotation: () => COUPURE, dateMiseEnLigneMs: (it) => (it && it.t) || null, annonceNumerotablePartout: P && P.annonceNumerotablePartout }); } catch (_) {}
  dit(typeof annonceNumerotable === 'function', 'la règle `annonceNumerotable` se lit dans l’app');
  const U1 = '111', U2 = '222';
  const photo = (id) => `https://images1.vinted.net/t/03_${id}/f800/${id}.jpeg`;
  const ann = (id, o = {}) => ({ id: String(id), title: 'Nike Dunk Low Panda 42', photo: photo(id), _acc: { vinted_user_id: U1 }, t: MAINT - 2 * H, ...o });
  const memes = Array.from({ length: 50 }, (_, i) => ann(10900000000 + i));
  const photoDeux = photo(10950000001), photoArch = photo(10950000002);
  const speciales = {
    avantCoupure: ann(10960000001, { t: COUPURE - 30 * J }),
    sansDate: ann(10960000002, { t: 0 }),
    autreOutil: ann(10960000003, { title: 'Publiée par un autre outil', t: MAINT - 3 * J }),
    partielle: ann(10960000004, { _acc: { vinted_user_id: U2 }, t: MAINT - 3 * J }),
    ambigueVieille: ann(10960000005, { photo: photoDeux, t: MAINT - 3 * J }),
    ambigueFraiche: ann(10960000006, { photo: photoDeux, t: MAINT - 1 * H }),
    ambigueSansDate: ann(10960000009, { photo: photoDeux, t: 0 }),   // une question qu'on ne saura jamais dater : pas d'attente
    photoArchive: ann(10960000007, { photo: photoArch, t: MAINT - 3 * J }),
    republiee: ann(10960000008, { t: MAINT - 3 * H }),
  };
  const fiches = {
    // deux paires PARTIES (fermées) à la même photo exacte, aux N° différents : la photo ne désigne personne
    10800000020: { numero: '20', photo: photoDeux, photoK: null, accountId: U1 },
    10800000021: { numero: '21', photo: photoDeux, photoK: null, accountId: U1 },
    10800000230: { numero: 'B230', photo: photoArch, photoK: null, accountId: U1 },
    10800000012: { numero: '12', photo: photo(10800000012), accountId: U1 },   // l'ANCIENNE de la republiée (supprimée)
  };
  for (const f of Object.values(fiches)) f.photoK = null;
  const items = [...memes, ...Object.values(speciales)];
  const z1 = passageAvec(L, {
    maintenant: MAINT, items, fiches, pool: servis0.slice(), complets: { [U1]: true, [U2]: false },
    recrees: { [speciales.republiee.id]: '10800000012' },
    ctx: annonceNumerotable ? { annonceNumerotable } : {},
  });
  if (z1.erreur) { dit(false, 'le passage Vinted s’exécute', z1.erreur); return fin(); }
  const numDe = (id) => String(((z1.fiches || {})[String(id)] || {}).numero || '');
  dit(memes.every((it) => numDe(it.id)), '50 annonces au MÊME titre ⇒ chacune a un N°', memes.filter((it) => !numDe(it.id)).length + ' sans');
  dit(new Set(memes.map((it) => numDe(it.id))).size === 50, '… 50 N° différents (jamais par le titre)');
  for (const [nom, it] of Object.entries(speciales)) {
    if (nom === 'ambigueFraiche') continue;
    dit(!!numDe(it.id), `Vinted « ${nom} » ⇒ un N°`, (z1.fiches || {})[it.id] || null);
  }
  dit(numDe(speciales.republiee.id) === '12', 'la republiée GARDE le N° de l’ancienne (12), par identité (`recrees`)', numDe(speciales.republiee.id));
  dit(!['20', '21'].includes(numDe(speciales.ambigueVieille.id)), 'la photo de deux fiches (20, 21) ne désigne personne : un N° NEUF, ni 20 ni 21', numDe(speciales.ambigueVieille.id));
  dit(!numDe(speciales.ambigueFraiche.id), '… mise en ligne il y a 1 h : la question garde 24 h (aucun N° encore)', numDe(speciales.ambigueFraiche.id));
  dit(!archive(numDe(speciales.photoArchive.id)) && numDe(speciales.photoArchive.id) !== '', 'la photo d’une fiche « B230 » ⇒ un N° NEUF, jamais B230', numDe(speciales.photoArchive.id));
  const neufsV = items.filter((it) => it !== speciales.republiee && numDe(it.id)).map((it) => numDe(it.id));
  dit(neufsV.every((n) => /^\d+$/.test(n) && Number(n) > PLUS_HAUT), 'chaque N° neuf vient APRÈS le plus haut (21) : jamais un trou (4…9), jamais un N° servi, jamais « B… »', neufsV.filter((n) => !(Number(n) > PLUS_HAUT)));
  dit(new Set(neufsV).size === neufsV.length, 'aucun N° donné deux fois');
  // Le passage d'après, 25 h plus tard : l'ambiguë fraîche reçoit le sien ; personne n'est renuméroté.
  const z1b = passageAvec(L, { maintenant: MAINT + 25 * H, items, fiches: z1.fiches, pool: z1.pool, complets: { [U1]: true, [U2]: false }, recrees: { [speciales.republiee.id]: '10800000012' }, ctx: annonceNumerotable ? { annonceNumerotable } : {} });
  const numB = (id) => String(((z1b.fiches || {})[String(id)] || {}).numero || '');
  dit(!z1b.erreur && !!numB(speciales.ambigueFraiche.id) && !['20', '21'].includes(numB(speciales.ambigueFraiche.id)), '… 25 h plus tard : elle reçoit SON N° (neuf, ni 20 ni 21)', numB(speciales.ambigueFraiche.id));
  dit(!z1b.erreur && items.every((it) => !numDe(it.id) || numB(it.id) === numDe(it.id)), 'le passage d’après ne change AUCUN N° déjà donné');

  // ── Z2 · ventes Vinted ───────────────────────────────────────────────────
  if (P) {
    dit(P.venteNumerotable({ apresCoupure: true }) === true, 'une vente vue déjà vendue après la coupure, hors des 60 jours ⇒ un N° (« même si l’article est déjà vendu »)');
    dit(P.venteNumerotable({}) === false, 'une vente d’avant la coupure, ni récente ni à envoyer ⇒ aucun N° neuf (son historique est en « B… »)');
    dit(P.venteNumerotable({ aEnvoyer: true, apresCoupure: true, annulee: true }) === false, 'une vente annulée ⇒ jamais un N° neuf');
  } else dit(false, 'src/numeroPartout.js : la règle des ventes');
  dit(/venteNumerotable\(\{\s*aEnvoyer: needsBordereau\(o\.status\), recente: venteRecente\(o\), apresCoupure: venteApresCoupure\(o\),/.test(CODE), 'la passe des ventes (Comptabilite) applique cette règle, la coupure comprise');

  // ── Z3 · Leboncoin, eBay ─────────────────────────────────────────────────
  const prisSites = new Set(), prisSitesK = new Set();
  for (const n of z1b.pool || []) { const c = cleNum(n); prisSitesK.add(c); if (/^\d+$/.test(c)) prisSites.add(Number(c)); }
  prisSitesK.add('34'); prisSites.add(34);   // la fiche Vinted N°34 (sa paire sur eBay et Leboncoin)
  const plusHautAvantSites = Math.max(...prisSites);
  const A = (site, id, o = {}) => ({ site, id: String(id), titre: 'Adidas Samba OG 43', etat: 'enligne', numero: '', vintedId: '', propre: false, depuis: MAINT - 5 * J, ...o });
  const annSites = [
    A('leboncoin', 3001), A('leboncoin', 3002, { etat: 'vendue' }), A('leboncoin', 3003, { etat: 'aconfirmer' }), A('leboncoin', 3004, { etat: 'retiree' }),
    A('leboncoin', 3005, { numero: '34' }), A('ebay', 4001, { numero: '34' }), A('ebay', 4002), A('ebay', 4003, { etat: 'vendue' }),
  ];
  let z3 = null;
  if (N) {
    const sel = N.annoncesSitesANumeroter({ annonces: annSites, mode: 'vrm', aVinted: true, cle: cleNum });
    z3 = N.attribuerNumerosSites({ ids: sel.ids, pris: prisSites, prisCles: prisSitesK, prochainLibre, cle: cleNum, cartes: { lbc: {}, ebay: {}, faits: {} }, maintenant: new Date(MAINT).toISOString() });
    const n = (site, id) => ((z3.nouveaux || []).find((x) => x.site === site && x.id === String(id)) || {}).numero || '';
    dit(!!n('leboncoin', 3001), 'Leboncoin en ligne, vendeur qui a AUSSI Vinted, sans identité (« à relier ») ⇒ SON N°', sel);
    dit(!!n('leboncoin', 3002) && !!n('ebay', 4003), 'Leboncoin et eBay VENDUES ⇒ un N° chacune');
    dit(!!n('leboncoin', 3003), 'Leboncoin « à confirmer » ⇒ un N°');
    dit(!n('leboncoin', 3004), 'Leboncoin retirée sans vente ⇒ aucun N° (aucune place)');
    dit(!n('leboncoin', 3005) && !n('ebay', 4001), 'la même paire reliée par IDENTITÉ (référence VRM-34, SKU VRM-34) garde le N°34 : un seul N° pour l’article');
    dit(!!n('ebay', 4002) && n('ebay', 4002) !== '34', 'un sosie au même titre sur eBay, sans identité ⇒ SON N°, jamais 34', n('ebay', 4002));
    const neufsS = (z3.nouveaux || []).map((x) => String(x.numero));
    dit(neufsS.every((x) => /^\d+$/.test(x) && Number(x) > plusHautAvantSites) && new Set(neufsS).size === neufsS.length, 'les N° des sites : après le plus haut (Vinted compris), aucun deux fois', neufsS);
    if (LS && LS.annonceLue) {
      const faits = {}; for (const op of z3.ops || []) if (op.k === 'vrm_articles_sites') faits[op.id] = op.apres;
      const lu = LS.annonceLue({ plateforme: 'Leboncoin', id: '3001', relie: true, numero: n('leboncoin', 3001) }, {}, cleNum, faits);
      dit(lu && lu.relie === false && cleNum(lu.numeroSite || '') === cleNum(n('leboncoin', 3001)), '… la numérotée « à relier » reste proposée à la liaison (son N° = le N° du site, jamais un lien deviné)', lu);
    }
  }

  // ── Z4 · Vestiaire ───────────────────────────────────────────────────────
  let z4 = null;
  if (V) {
    const ids = V.produitsANumeroter({ items: { 7001: { titre: 'Sac' } }, ventes: { a: { productId: '7002', aExpedier: false }, b: { productId: '7003', aExpedier: true }, c: { productId: '7004', aExpedier: false, annulee: true } },
      liens: {}, auto: {}, cleNum, venteAnnulee: (v) => !!v.annulee });
    dit(ids.includes('7002'), 'Vestiaire : une vente déjà partie dont l’annonce n’a jamais été lue ⇒ le N° de son produit', ids);
    dit(ids.includes('7001') && ids.includes('7003') && !ids.includes('7004'), '… l’annonce et la vente à expédier aussi ; la vente annulée, non', ids);
    const pris = new Set(prisSites), prisK = new Set(prisSitesK);
    z4 = V.attribuerNumerosVc({ ids, auto: {}, pris, prisCles: prisK, pref: '', prochainLibre, cleNum });
  }

  // ── Z5 · tous les N° donnés ──────────────────────────────────────────────
  const tous = [...items.map((it) => numB(it.id)).filter((n) => n && n !== '12'), ...((z3 && z3.nouveaux) || []).map((x) => String(x.numero)), ...((z4 && z4.nouveaux) || []).map((x) => String(x.numero))];
  dit(tous.length >= 60 && new Set(tous).size === tous.length, 'tous sites confondus : aucun N° donné deux fois', tous.length);
  dit(tous.every((x) => !archive(x) && !(Number(x) >= 4 && Number(x) <= 9) && !servis0.map(String).includes(x)), '… aucun N° d’un trou, de l’archive, ni déjà servi');
  fin();
})().catch((e) => { dit(false, 'l’audit s’exécute', String((e && e.stack) || e).slice(0, 400)); fin(); });
