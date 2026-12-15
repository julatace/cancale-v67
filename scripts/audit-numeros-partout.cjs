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
//   Z3  Leboncoin et eBay (vendeur SANS Vinted) : en ligne, « à confirmer » vue dans la lecture, vendue ⇒ un N° ;
//       retirée ⇒ aucun ; la même paire reliée par IDENTITÉ (référence VRM-34, SKU VRM-34) garde le N° 34 (un seul) ;
//       un sosie au même titre sans identité ⇒ SON N° ; (relecture du 14 déc.) vendeur qui a AUSSI Vinted : « à relier »
//       ATTEND sa liaison, aucun N° neuf ;
//   Z4  Vestiaire : une vente déjà partie (pas « à expédier ») dont l'annonce n'a jamais été lue
//       reçoit le N° de son produit ; une vente annulée, non ;
//   Z5  tous les N° donnés (Z1, Z3, Z4 enchaînés sur le même pool) : distincts, après le plus haut.
//   Z6  (14 déc., Julien : « j'ai 8 annonces » ; VRM en comptait 188 « à relier ») LEBONCOIN SERVI À LA VRAIE FORME
//       (`lbc_listings` : carte `items` { id, status, seenAt, account?, plusVueAt? }, `lectures[compte] = { at, total, n,
//       ids }`, `lbc_ventes`), INVENTÉE aux proportions mesurées (194 annonces dont 192 « active », 9 dans la dernière
//       lecture complète, 126 sans compte, 49 d'autres vendeurs) : une annonce ABSENTE de la dernière lecture complète de
//       SON compte n'est pas en ligne (marquée ou non `plusVueAt`), « jamais lue en entier » = pas su ; aucune n'est
//       numérotée ni proposée à relier, aucune n'est supprimée ; seules celles VUES (et les vendues) reçoivent un N° ;
//   Z7  ventes vues par E-MAIL (n° de transaction lu dans l'e-mail) : la passe des ventes les prend (`ventesListe`),
//       par SON n° ; sans n° (`_sansTx`) ⇒ rien ; sans photo ou avec un N° de marque ⇒ attend la lecture de Vinted.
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
  aRelierNumerote: ['src/articles/numerosSites.js', "    attendent.push({ site: a.site, id: String(a.id), raison: aVinted === true ? 'a-relier' : 'pas-su' });", '    ids.push({ site: a.site, id: String(a.id) });'],
  siteVendue: ['src/articles/numerosSites.js', "export const ETATS_NUMEROTES = ['enligne', 'aconfirmer', 'pause', 'vendue'];", "export const ETATS_NUMEROTES = ['enligne'];"],
  lectureIgnoree: ['src/enLigneLbc.js', '  return L.ids.has(String(ad.id));', '  return true;'],
  aconfirmerPasSu: ['src/articles/numerosSites.js', "    if (a.etat === 'aconfirmer' && a.site === 'leboncoin' && a.vue !== true) { attendent.push({ site: a.site, id: String(a.id), raison: 'pas-su' }); continue; }", ''],
  absenteNumerotee: ['src/articles/numerosSites.js', "    if (a.vue === false && (a.etat === 'enligne' || a.etat === 'aconfirmer')) { attendent.push({ site: a.site, id: String(a.id), raison: 'pas-en-ligne' }); continue; }", ''],
  vueNonPortee: ['src/articles/sources.js', "      vue: typeof vueDe === 'function' ? (vueDe(ad) === true ? true : vueDe(ad) === false ? false : null) : null });", '      vue: true });'],
  liaisonAbsente: ['src/App.jsx', '        if (vueDansLectureLbc(ad, ls.lectures || {}) === false) continue;\n', ''],
  numerotationSansLecture: ['src/App.jsx', "        vueDe: (ad) => vueDansLectureLbc(ad, ls.lectures || {}) });", ' });'],
  venteEmail: ['src/ecrans/Comptabilite.jsx', 'for (const o of (Array.isArray(ventesListe) ? ventesListe : sales.items)) {', 'for (const o of sales.items) {'],
  venteEmailSansTx: ['src/ecrans/Comptabilite.jsx', 'const tid = o.transaction_id != null && !o._sansTx ? String(o.transaction_id) : null;', 'const tid = o.transaction_id != null ? String(o.transaction_id) : null;'],
  venteEmailSansPhoto: ['src/ecrans/Comptabilite.jsx', "} else if (!(o._venteEmail && (!orderPhoto(o) || o._numeroMarque)) && venteNumerotable(", '} else if (venteNumerotable('],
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
    A('leboncoin', 3001), A('leboncoin', 3002, { etat: 'vendue' }), A('leboncoin', 3003, { etat: 'aconfirmer', vue: true }), A('leboncoin', 3004, { etat: 'retiree' }),
    A('leboncoin', 3006, { etat: 'aconfirmer', vue: null }), A('leboncoin', 3007, { etat: 'aconfirmer', vue: false }),
    A('leboncoin', 3008, { etat: 'enligne', vue: false }), A('leboncoin', 3009, { etat: 'pause', vue: false }),
    A('leboncoin', 3005, { numero: '34' }), A('ebay', 4001, { numero: '34' }), A('ebay', 4002), A('ebay', 4003, { etat: 'vendue' }),
  ];
  let z3 = null;
  if (N) {
    const sel = N.annoncesSitesANumeroter({ annonces: annSites, mode: 'vrm', aVinted: false, cle: cleNum });
    z3 = N.attribuerNumerosSites({ ids: sel.ids, pris: prisSites, prisCles: prisSitesK, prochainLibre, cle: cleNum, cartes: { lbc: {}, ebay: {}, faits: {} }, maintenant: new Date(MAINT).toISOString() });
    const n = (site, id) => ((z3.nouveaux || []).find((x) => x.site === site && x.id === String(id)) || {}).numero || '';
    dit(!!n('leboncoin', 3001), 'Leboncoin en ligne, vendeur SANS Vinted, sans identité ⇒ SON N°', sel);
    dit(!!n('leboncoin', 3002) && !!n('ebay', 4003), 'Leboncoin et eBay VENDUES ⇒ un N° chacune');
    dit(!!n('leboncoin', 3003), 'Leboncoin « à confirmer » VUE dans la dernière lecture complète ⇒ un N°');
    dit(!n('leboncoin', 3008) && !!n('leboncoin', 3009), 'Leboncoin dite en ligne mais ABSENTE de la lecture complète ⇒ aucun N° ; en pause (posée par VRM, hors de la liste publique) ⇒ son N°');
    dit(!n('leboncoin', 3006) && !n('leboncoin', 3007), 'Leboncoin « à confirmer » jamais lue en entier (pas su) ou ABSENTE de la lecture ⇒ aucun N°', sel.attendent.filter((x) => ['3006', '3007'].includes(x.id)));
    dit(!n('leboncoin', 3004), 'Leboncoin retirée sans vente ⇒ aucun N° (aucune place)');
    dit(!n('leboncoin', 3005) && !n('ebay', 4001), 'la même paire reliée par IDENTITÉ (référence VRM-34, SKU VRM-34) garde le N°34 : un seul N° pour l’article');
    dit(!!n('ebay', 4002) && n('ebay', 4002) !== '34', 'un sosie au même titre sur eBay, sans identité ⇒ SON N°, jamais 34', n('ebay', 4002));
    const neufsS = (z3.nouveaux || []).map((x) => String(x.numero));
    dit(neufsS.every((x) => /^\d+$/.test(x) && Number(x) > plusHautAvantSites) && new Set(neufsS).size === neufsS.length, 'les N° des sites : après le plus haut (Vinted compris), aucun deux fois', neufsS);
    // (relecture du 14 déc.) Vendeur qui a AUSSI Vinted : chaque annonce sans identité ATTEND sa liaison, sans N° neuf.
    const selV = N.annoncesSitesANumeroter({ annonces: annSites, mode: 'vrm', aVinted: true, cle: cleNum });
    const sansIdentite = annSites.filter((a) => !a.numero && !['retiree'].includes(a.etat) && a.vue !== false && !(a.etat === 'aconfirmer' && a.vue !== true));
    dit(selV.ids.length === 0 && sansIdentite.every((a) => selV.attendent.some((x) => x.id === a.id && x.raison === 'a-relier')), 'vendeur qui a AUSSI Vinted : « à relier » attend sa liaison, AUCUN N° neuf (numérotation immédiate retirée)', selV);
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

  // ── Z6 · Leboncoin, la VRAIE forme (inventée, proportions mesurées le 14 déc.) ───────────────────────────
  const ELL = await imp('src/enLigneLbc.js');
  const SRCS = await imp('src/articles/sources.js');
  const blocLbc = (/\/\/ <lbc-en-vente-regle>[\s\S]*?\/\/ <\/lbc-en-vente-regle>/.exec(APP) || [''])[0];
  const ligneALui = (/\nfunction annonceLbcALui\(ad, prouves\) \{[\s\S]*?\n\}/.exec(APP) || [''])[0];
  const ligneProuves = (/\nfunction comptesLbcProuves\(ventes, items\) \{[\s\S]*?\n\}/.exec(APP) || [''])[0];
  let R6 = null;
  try { R6 = vm.runInNewContext(blocLbc + ligneALui + ligneProuves + ';({ annonceLbcEnVente, annoncesLbcVendues, annonceLbcALui, comptesLbcProuves })', {}); } catch (e) { R6 = null; }
  dit(!!(R6 && ELL && ELL.etatEnLigneLbc && SRCS && SRCS.annoncesLeboncoin && N), 'Z6 les règles Leboncoin de l’app se chargent (`<lbc-en-vente-regle>`, `annonceLbcALui`, src/enLigneLbc.js)');
  if (R6 && ELL && SRCS && N) {
    const SIEN = '0000aaaa-1111-4222-8333-444455556666', LU_AT = '2026-11-23T12:51:53.144Z';
    const items = {}; let k = 3300000000;
    const pose = (o) => { const id = String(k++); items[id] = { id, status: 'active', seenAt: '2026-09-13T06:27:56.229Z', ...o }; return id; };
    for (let i = 0; i < 124; i++) pose({});                                                   // vues en naviguant, aucun compte
    pose({ status: 'deleted' }); pose({ status: 'inactive' });
    for (let i = 0; i < 48; i++) pose({ account: `9${String(i).padStart(7, '0')}-aaaa-4bbb-8ccc-dddddddddddd`, seenAt: '2026-09-19T22:20:04.881Z' });   // d'autres vendeurs
    const vues = Array.from({ length: 9 }, () => pose({ account: SIEN, seenAt: '2026-11-23T12:51:52.803Z' }));
    const marquees = Array.from({ length: 5 }, () => pose({ account: SIEN, seenAt: '2026-09-20T16:08:20.773Z', plusVueAt: '2026-11-09T04:57:32.181Z' }));
    const vendues = Array.from({ length: 3 }, () => pose({ account: SIEN, seenAt: '2026-09-20T16:08:20.773Z', plusVueAt: '2026-11-09T04:57:32.181Z' }));
    const absentes = Array.from({ length: 3 }, () => pose({ account: SIEN, seenAt: '2026-10-28T22:47:52.634Z' }));   // absentes de la lecture, SANS marque
    const lectures = { ['lbc-account:' + SIEN]: { at: LU_AT, total: 9, n: 9, ids: vues.slice() } };   // la clé préfixée (la source privée) : UN compte
    const ventes = {}; vendues.forEach((id, i) => { ventes['v' + i] = { isSeller: true, itemId: id, stepStatus: 'validation', stepLabel: 'Paiement effectué' }; });
    ventes.achat = { isSeller: false, itemId: '2694168314', stepStatus: 'done' };
    const actives = Object.values(items).filter((x) => x.status === 'active').length;
    const vd = R6.annoncesLbcVendues(ventes), prouves = R6.comptesLbcProuves(ventes, items);
    const MAINT6 = MAINT;
    const etatDe = (ad) => { if (!R6.annonceLbcEnVente(ad, vd)) return vd.has(String(ad.id)) ? 'vendue' : 'retiree';
      const e = ELL.etatEnLigneLbc(ad, { enVente: (x) => R6.annonceLbcEnVente(x, vd), lectures, maintenant: MAINT6 }); return e.etat === 'enligne' ? 'active' : e.etat === 'aconfirmer' ? 'aconfirmer' : 'retiree'; };
    const vueDe = typeof ELL.vueDansLectureLbc === 'function' ? (ad) => ELL.vueDansLectureLbc(ad, lectures) : undefined;
    const lbc = SRCS.annoncesLeboncoin(items, { aLui: (ad) => R6.annonceLbcALui(ad, prouves), etatDe, numeroDe: () => '', vueDe });
    const bilan = ELL.bilanEnLigneLbc(Object.values(items).filter((ad) => R6.annonceLbcALui(ad, prouves)), { enVente: (ad) => R6.annonceLbcEnVente(ad, vd), lectures, maintenant: MAINT6 });
    const enCompte = bilan.enLigne.length + bilan.aConfirmer.length;
    dit(Object.keys(items).length === 194 && actives === 192, 'Z6 la forme servie : 194 annonces, 192 « active »', { n: Object.keys(items).length, actives });
    dit(enCompte === 9 && bilan.aConfirmer.every((ad) => vues.includes(String(ad.id))), `Z6 en ligne ou à confirmer : les 9 de la dernière lecture, rien d'autre (${enCompte})`, { enLigne: bilan.enLigne.length, aConfirmer: bilan.aConfirmer.length });
    const parId = new Map(lbc.map((a) => [a.id, a]));
    dit(absentes.every((id) => parId.get(id) && parId.get(id).vue === false && parId.get(id).etat !== 'enligne'), 'Z6 absente de la dernière lecture complète de SON compte (même sans marque `plusVueAt`) ⇒ `vue: false`, pas en ligne', absentes.map((id) => parId.get(id) && { etat: parId.get(id).etat, vue: parId.get(id).vue }));
    dit(vues.every((id) => parId.get(id) && parId.get(id).vue === true && parId.get(id).etat === 'aconfirmer'), 'Z6 les 9 vues : « à confirmer » (lecture de plus de 24 h), présence PROUVÉE (`vue: true`)');
    dit(Object.keys(items).length === 194, 'Z6 rien n’est supprimé (les 194 restent dans la carte)');
    const selSans = N.annoncesSitesANumeroter({ annonces: lbc, mode: 'vrm', aVinted: false, cle: cleNum });
    const numerotees = new Set(selSans.ids.map((x) => x.id));
    dit(numerotees.size === 12 && vues.every((id) => numerotees.has(id)) && vendues.every((id) => numerotees.has(id)), `Z6 vendeur SANS Vinted : un N° pour les 9 vues et les 3 vendues, aucune autre (${numerotees.size})`, [...numerotees].filter((id) => !vues.includes(id) && !vendues.includes(id)).length + ' en trop');
    dit(![...absentes, ...marquees].some((id) => numerotees.has(id)), 'Z6 absente / marquée « plus vue » ⇒ jamais un N° neuf');
    const selAvec = N.annoncesSitesANumeroter({ annonces: lbc, mode: 'vrm', aVinted: true, cle: cleNum });
    dit(selAvec.ids.length === 0 && selAvec.attendent.filter((x) => x.raison === 'a-relier').length === 12, `Z6 vendeur qui a AUSSI Vinted : 12 « à relier » (pas 188), aucune numérotée (${selAvec.attendent.filter((x) => x.raison === 'a-relier').length})`, { ids: selAvec.ids.length });
    // La liaison et la fiche « en attente » ne proposent plus une annonce absente de la lecture (même règle).
    dit(/if \(vueDansLectureLbc\(ad, ls\.lectures \|\| \{\}\) === false\) continue;/.test(CODE) && /vueDe: \(ad\) => vueDansLectureLbc\(ad, ls\.lectures \|\| \{\}\) \}\);/.test(CODE), 'Z6 l’app : la liaison saute l’annonce absente ; la numérotation des sites lit la présence (`vueDe`)');
  }

  // ── Z7 · ventes vues par e-mail ──────────────────────────────────────────
  dit(/for \(const o of \(Array\.isArray\(ventesListe\) \? ventesListe : sales\.items\)\) \{/.test(CODE) && /\}, \[sales\.items, ventesListe, numeros,/.test(CODE), 'Z7 la passe des ventes prend aussi les ventes vues par e-mail (`ventesListe`), relancée quand elles arrivent');
  dit(/const tid = o\.transaction_id != null && !o\._sansTx \? String\(o\.transaction_id\) : null;\s*if \(!tid\) continue;/.test(CODE), 'Z7 sa clé : le n° de transaction (Vinted ou lu dans l’e-mail) ; sans n° (`_sansTx`) ⇒ rien n’est deviné');
  dit(/\} else if \(!\(o\._venteEmail && \(!orderPhoto\(o\) \|\| o\._numeroMarque\)\) && venteNumerotable\(/.test(CODE), 'Z7 une vente e-mail sans photo (identité 2 impossible) ou avec un N° de marque attend la lecture de Vinted');

  // ── Z5 · tous les N° donnés ──────────────────────────────────────────────
  const tous = [...items.map((it) => numB(it.id)).filter((n) => n && n !== '12'), ...((z3 && z3.nouveaux) || []).map((x) => String(x.numero)), ...((z4 && z4.nouveaux) || []).map((x) => String(x.numero))];
  dit(tous.length >= 60 && new Set(tous).size === tous.length, 'tous sites confondus : aucun N° donné deux fois', tous.length);
  dit(tous.every((x) => !archive(x) && !(Number(x) >= 4 && Number(x) <= 9) && !servis0.map(String).includes(x)), '… aucun N° d’un trou, de l’archive, ni déjà servi');
  fin();
})().catch((e) => { dit(false, 'l’audit s’exécute', String((e && e.stack) || e).slice(0, 400)); fin(); });
