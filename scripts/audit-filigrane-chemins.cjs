#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-filigrane-chemins (1er janv. 2027, lot v25-publier) — AUCUN CHEMIN N'OUBLIE LE FILIGRANE, AUCUNE PUBLICATION NE SUPPRIME
//  Julien : « Faut pas que tu oublies le filigrane dans n'importe quelle situation. » · « Il y a pas de suppression d'annonce à faire. »
//   I  L'INVENTAIRE : tout appelant qui crée un article avec ses photos, met un envoi en file, prépare eBay, ou (extension) prépare une
//      photo pour un site est dans la table CHEMINS ; un appelant INCONNU ⇒ rouge, tant qu'on n'a pas dit comment il tient le filigrane ;
//   P  LES PORTES : la file et eBay vérifient AVANT d'écrire ; la série, la reprise et le nouvel essai aussi ;
//   G  la garde EXÉCUTÉE (src/filigraneGarde.js) : posée une fois, jamais deux, jamais par-dessus celle d'un autre article, exception
//      tenue, chaque échec ⇒ RIEN ne part avec sa raison ;
//   V  le filigrane visible : extension trop ancienne, texte vide, exception inconnue de l'extension ⇒ arrêt dit ;
//   S  AUCUNE SUPPRESSION : ni l'app (série, vrac, file) ni le dépôt de l'extension ne savent retirer une annonce (témoin : la
//      republication, elle, le fait) — et `audit-ext-5429` D1/D11 EXÉCUTE le vrai dépôt : photos, brouillon, mise en ligne, rien d'autre.
//  Les pixels : scripts/bancs/filigrane-visible.cjs · la marque : scripts/audit-filigrane-v3.cjs. `--prouve` : mutations ⇒ rouge.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE ? path.resolve(process.env.VRM_RACINE) : path.join(__dirname, '..');
const NM = [path.join(R, 'node_modules'), path.join(__dirname, '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
const arg = (process.argv.find((x) => x.startsWith('--mutation=')) || '').slice(11);
const MUT = {
  'file-sans-garde': ['src/enAttente/fileAussiApp.js', "const g = await refusFiligraneFile(M, demandes); if (g) return g;", '', 'P1'],
  'ebay-sans-garde': ['src/enAttente/sites.js', 'await garantirMarque(', 'await ((x) => ({ ok: true }))(', 'P2'],
  'serie-ignore-reglage': ['src/serie/Serie.jsx', 'const marquer = marqueVoulueIci(M, art.filigrane);', 'const marquer = true;', 'P3'],
  'reprise-sans-garde': ['src/serie/Serie.jsx', "const rv = refusV(art); const g = rv ? { ok: false, raison: rv } : await garantirMarque({ M, fiche });", 'const g = { ok: true };', 'P4'],
  'chemin-oublie': ['src/masse/journal.js', 'export ', "const mettreEnFileAussi = () => 0; export const nouveauChemin = () => mettreEnFileAussi(1, []);\nexport ", 'I1'],
  'deux-marques': ['src/filigraneGarde.js', 'if (f.marquees) return { ok: true, deja: true };', '', 'G2'],
  'echec-silencieux': ['src/filigraneGarde.js', "return { ok: false, raison: 'marque' };", 'return { ok: true };', 'G4'],
  'marque-d-un-autre': ['src/filigraneGarde.js', "return { ok: false, raison: 'autre', id: Number(m.id) };", '{}', 'G6'],
  'exception-ignoree': ['src/filigraneRegle.js', "return e && e.reco ? e.reco === 'avec' : general !== false;", 'return general !== false;', 'G3'],
  'ext-ancienne': ['src/filigraneRegle.js', "if (veut && pose === 'retard') return 'ext-pose';", '', 'V1'],
  'ext-envoi-sans': ['vinted-sync-extension/background.js', "blob = await photoReglee(blob, reglagesPhotoSurs(null), fv); } catch (e) { return { erreur", "blob = await photoReglee(blob, reglagesPhotoSurs(null)); } catch (e) { return { erreur", 'I3'],
};
if (process.argv.includes('--prouve')) {
  let ko = 0;
  for (const [m, [, , , c]] of Object.entries(MUT)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); const bon = r.status === 1 && new RegExp('❌ ' + c + '\\b').test(r.stdout); if (!bon) ko++; console.log((bon ? '✅' : '❌') + ` mutation ${m} ⇒ ${bon ? c + ' rouge' : 'PAS VUE ' + r.stdout.slice(-300)}`); }
  process.exit(ko ? 1 : 0);
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : '  → ' + JSON.stringify(d).slice(0, 500)}`); };
const lire = (f) => { let s; try { s = fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } if (arg && MUT[arg][0] === f) { if (!s.includes(MUT[arg][1])) { console.log('mutation introuvable'); process.exit(2); } s = s.replace(MUT[arg][1], () => MUT[arg][2]); } return s; };
const nu = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const tous = (d, out = []) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'i18n') tous(p, out); } else if (/\.jsx?$/.test(e.name)) out.push(p); } return out; };

// ── LA TABLE : chaque chemin connu, et COMMENT il tient le filigrane (vérifié sur son code, jamais sur parole) ──
const CREER = {   // crée un article avec ses photos ⇒ la marque de reconnaissance
  'src/serie/Serie.jsx': { quoi: 'Publier en série, photos en vrac, programmé, reprise', tient: /marquer,/ },
  'src/publier/PublierDeuxSites.jsx': { quoi: 'Vinted et eBay d’un coup', tient: /marquer: marqueVoulueIci\(M\)/ },
  'src/atelier/Atelier.jsx': { quoi: 'préparer un article (atelier)', tient: /const marquer = marquerActif\(M\)[\s\S]*creerArticleEnAttente\(\{[^\n]*(?:\n[^\n]*){0,2}\bmarquer,/ },
  'src/enAttente/EnAttente.jsx': { quoi: 'dossier « À publier »', tient: /creerArticleEnAttente\(\{[^\n]*\bmarquer, photosDe/ },
  'src/App.jsx': { quoi: 'eBay : lier une annonce déjà en ligne (aucune photo)', tient: /site: 'ebay', marquer: false, photos: \[\]/ },
  'src/ecrans/GestesDifferes.js': { quoi: 'la création elle-même', tient: /marquer/ },
};
const FILE = {   // met un envoi en file : tous passent par la porte P1
  'src/enAttente/fileAussiApp.js': 1, 'src/enAttente/Publications.jsx': 1, 'src/enAttente/EnAttente.jsx': 1, 'src/atelier/Publier.jsx': 1, 'src/serie/Serie.jsx': 1, 'src/publier/PublierDeuxSites.jsx': 1,
  'src/vendrePartout/VendrePartout.jsx': 1, 'src/publier/FinPublication.jsx': 1,
};
const EBAY = { 'src/enAttente/sites.js': 1, 'src/enAttente/EnAttente.jsx': 1, 'src/atelier/Publier.jsx': 1, 'src/serie/Serie.jsx': 1, 'src/publier/PublierDeuxSites.jsx': 1, 'src/vendrePartout/VendrePartout.jsx': 1, 'src/publier/FinPublication.jsx': 1 };
const src = tous('src').map((f) => [f, nu(lire(f))]);
const qui = (re) => src.filter(([, s]) => re.test(s)).map(([f]) => f);

{ const c = qui(/\bcreerArticleEnAttente\s*\(/), m = qui(/\b(?:mettreEnFileAussi|FA\.mettre)\s*\(/), e = qui(/\bpreparerEbayEnAttente\s*\(/);
  const inconnus = [...c.filter((f) => !CREER[f]), ...m.filter((f) => !FILE[f]), ...e.filter((f) => !EBAY[f])];
  dit(c.length >= 5 && m.length >= 6 && e.length >= 4 && !inconnus.length, `I1 chaque appelant est connu (${c.length} créations, ${m.length} mises en file, ${e.length} eBay) ; un nouveau chemin doit dire comment il tient le filigrane`, inconnus.length ? inconnus : { c, m, e });
  const manque = c.filter((f) => CREER[f] && !CREER[f].tient.test(src.find((x) => x[0] === f)[1]));
  dit(!manque.length, 'I2 chaque création dit ce qu’elle fait de la marque', manque);
  // Écrire la ligne de la file sans passer par la porte : seul fileAussiApp.js le fait.
  const ecrit = src.filter(([f, s]) => /modifierLigneCas\s*\(/.test(s) && /\bFA_ID\b|'vrm_aussi_file'/.test(s)).map(([f]) => f);
  const S0 = nu(lire('src/enAttente/fileAussiApp.js'));
  dit(ecrit.every((f) => f === 'src/enAttente/fileAussiApp.js'), 'I2b la file ne s’écrit que par sa porte', ecrit);
  void S0;
}
const BG = lire('vinted-sync-extension/background.js'), BGn = BG.replace(/^\s*\/\/[^\n]*$/gm, '');   // les lignes de commentaire seules : ce fichier porte des expressions régulières qu'un nettoyage plus large couperait
{ // L'extension : chaque photo qui part d'une fiche ou d'une republication reçoit `fv`. Les exceptions sont nommées.
  const appels = []; const re = /\b(photoReglee|photoPourEnvoi|photoRetouchee|photosFicheFormulaire|photosPourFormulaire)\(/g; let m;
  while ((m = re.exec(BGn))) { let i = m.index + m[0].length, p = 1; while (p && i < BGn.length) { if (BGn[i] === '(') p++; else if (BGn[i] === ')') p--; i++; } const a = BGn.slice(m.index, i); if (/function\s*$/.test(BGn.slice(Math.max(0, m.index - 12), m.index))) continue; appels.push(a.replace(/\s+/g, ' ')); }
  const hors = appels.filter((a) => !/\bfv\)$|filigranePour\(uid\)\)$/.test(a) && !/type: ph\[i\]\.type/.test(a));   // `ph[i]` : la retouche d'une photo d'annonce en place, rendue sans filigrane neuf (modifier, pas publier)
  dit(appels.length >= 8 && !hors.length, `I3 extension : les ${appels.length} préparations de photo reçoivent le filigrane du compte`, hors.length ? hors : appels.length);
  const prets = (BGn.match(/await filigranePour\(uid\)/g) || []).length;
  dit(prets >= 3, 'I4 extension : publication, republication par requêtes et par formulaire lisent SON filigrane', prets);
}
// ── LES PORTES ──
{ const f = nu(lire('src/enAttente/fileAussiApp.js')); const b = f.slice(f.indexOf('export async function mettreEnFileAussi'), f.indexOf('export async function annulerFileAussi'));
  const g = b.search(/await refusFiligraneFile\(M, demandes\)/), w = b.search(/await modifierLigneCas\(/);
  dit(g > 0 && w > g, 'P1 la file : le filigrane vérifié AVANT l’écriture, pour tous les chemins', { g, w });
  const s = nu(lire('src/enAttente/sites.js')); const e = s.slice(s.indexOf('export async function preparerEbayEnAttente')); const ge = e.search(/await garantirMarque\(\{/), pe = e.search(/M\.photosDeFiche\(f\)/);
  dit(ge > 0 && /raison: 'filigrane'/.test(e) && ge < pe, 'P2 eBay : la marque vérifiée avant de préparer l’annonce', { ge, pe });
  const S = nu(lire('src/serie/Serie.jsx'));
  dit(/const marquer = marqueVoulueIci\(M, art\.filigrane\);/.test(S) && !/load\('vrm_marquer_photos', true\) !== false/.test(S), 'P3 série, vrac, programmé : le réglage ÉTEINT et l’exception de l’article sont lus');
  const rem = S.slice(S.indexOf('for (const art of remettre)') >= 0 ? S.indexOf('for (const art of remettre)') : 0); const ig = rem.search(/refusV\(art\)[\s\S]{0,120}garantirMarque\(\{ M, fiche \}\)/), id = rem.search(/demandes\.push\(/);
  dit(ig >= 0 && ig < id, 'P4 reprise et nouvel essai : vérifié comme au premier envoi', { ig, id });
  dit((S.match(/garantirMarque\(\{ M, fiche \}\)/g) || []).length === 2 && /dejaDansVrm\(M,/.test(S), 'P5 série : un marquage raté est retenté, sinon l’article s’arrête ; une photo d’un autre article aussi');
}
// ── LA GARDE EXÉCUTÉE ──
async function charger() {
  const esbuild = require(path.join(NM, 'esbuild')); const sortie = path.join(os.tmpdir(), 'audit-fili-' + process.pid + '.cjs');
  await esbuild.build({ entryPoints: [path.join(R, 'src', 'filigraneGarde.js')], bundle: true, format: 'cjs', outfile: sortie, platform: 'node', logLevel: 'silent', external: ['*/App.jsx'],
    plugins: [{ name: 'm', setup(b) { b.onLoad({ filter: /src[\\/]filigrane(Garde|Regle)\.js$/ }, (a) => ({ contents: lire(path.relative(R, a.path).split(path.sep).join('/')), loader: 'js', resolveDir: path.dirname(a.path) }));
      b.onResolve({ filter: /etatAbonnement\.js$/ }, () => ({ path: 'abo', namespace: 'abo' })); b.onLoad({ filter: /.*/, namespace: 'abo' }, () => ({ contents: "export const abonnementPublie = () => globalThis.__abo;", loader: 'js' }));
      b.onResolve({ filter: /(App\.jsx|studioPhoto\.js|enAttente\/photos\.js|filigraneCle\.js|marqueRapide\.js)$/ }, (a) => ({ path: a.path, external: true })); } }] });
  const m = require(sortie); fs.unlinkSync(sortie); return m;
}
const CLE = 'ab'.repeat(32);
function monde({ reglage, fiche = {}, autres = {}, lues = {}, photos = ['A', 'B'], cle = CLE, rate = '', fv = null, ext = 'ok', connues = [] } = {}) {
  const store = { vrm_marquer_photos: reglage, vrm_cle_marque: { cle: CLE }, vrm_filigrane_visible: fv, vrm_fiches_neuves: { f1: { id: 'f1', numero: '7', ...fiche }, ...autres } };
  const j = { marquees: [], ecrit: 0 };
  const M = { load: (k, d) => (k in store && store[k] !== undefined ? store[k] : d), save: (k, v) => { store[k] = v; }, cleNum: String, STUDIO_BASE: {}, extSait: () => ext, extConnait: (k) => connues.includes(k), modifierArticleEnAttente: (id, p) => { Object.assign(store.vrm_fiches_neuves[id], p); } };
  const outils = { lireDossier: async () => (rate === 'lecture' ? null : { photos: photos.map((img, i) => ({ id: 'p' + i, img })) }), reecrire: async (k, n, f) => { if (rate === 'ecriture') return { ok: false }; const r = f(photos.map((img, i) => ({ id: 'p' + i, img }))); if (!r) return { ok: false }; j.ecrit++; j.fin = r.map((p) => p.img); return { ok: true }; },
    marquer: async (l, { id }) => { if (rate === 'marque') return [null]; j.marquees.push(...l); return l.map((x) => x + '+' + id); }, lire: async (img) => (lues[img] ? { etat: 'lu', id: lues[img] } : { etat: 'rien' }), nouvelId: () => 500, cle: async () => (rate === 'cle' ? null : cle) };
  return { M, outils, j, store, fiche: store.vrm_fiches_neuves.f1 };
}
(async () => {
  let G = null; try { globalThis.__abo = { ok: true, plan: 'pro' }; G = await charger(); } catch (e) { dit(false, 'G0 la garde du filigrane existe (src/filigraneGarde.js)', String(e && e.message).slice(0, 120)); }
  if (G) {
    const jouer = async (o) => { const w = monde(o); const r = await G.garantirMarque({ M: w.M, fiche: w.fiche, outils: w.outils }); return { r, j: w.j, fiche: w.store.vrm_fiches_neuves.f1 }; };
    let x = await jouer({}); dit(x.r.ok && x.j.fin && x.j.fin.join() === 'A+500,B+500' && x.fiche.marquees === true && x.fiche.marqueId === 500, 'G1 réglage jamais touché (allumé) : chaque photo marquée, la fiche le dit', x);
    x = await jouer({ fiche: { marquees: true, marqueId: 9 } }); dit(x.r.ok && !x.j.marquees.length, 'G2 déjà marquées : jamais une seconde fois', x);
    x = await jouer({ fiche: { marqueId: 9 }, lues: { A: 9 } }); dit(x.r.ok && x.j.marquees.join() === 'B' && x.j.fin.join() === 'A,B+9', 'G2b coupé au milieu : seule la photo qui n’a pas la marque est marquée, avec le MÊME identifiant', x);
    const a = await jouer({ reglage: { actif: false } }), b = await jouer({ fiche: { filigrane: { reco: 'sans' } } }), c = await jouer({ reglage: { actif: false }, fiche: { filigrane: { reco: 'avec' } } });
    dit(a.r.sans && !a.j.marquees.length && b.r.sans && !b.j.marquees.length && c.r.ok && c.j.marquees.length === 2, 'G3 éteint ⇒ rien ; exception « sans » ⇒ rien ; éteint mais exception « avec » ⇒ marquée', { a: a.r, b: b.r, c: c.r });
    for (const [n, rate] of [['G4', 'marque'], ['G5', 'lecture'], ['G5b', 'cle'], ['G5c', 'ecriture']]) { const y = await jouer({ rate }); dit(y.r.ok === false && y.r.raison === rate && !y.fiche.marquees, `${n} ${rate} ratée ⇒ rien ne part, la raison rendue, la fiche ne ment pas`, y); }
    x = await jouer({ autres: { f2: { id: 'f2', numero: '3', marqueId: 77 } }, lues: { B: 77 } }); dit(x.r.ok === false && x.r.raison === 'autre' && !x.j.ecrit, 'G6 la marque d’un AUTRE article n’est jamais écrasée : arrêt dit', x);
    globalThis.__abo = null; x = await jouer({}); dit(x.r.ok === false && x.r.raison === 'offre', 'G7 offre pas encore lue ⇒ « pas su » n’est pas « non » : rien ne part', x.r);
    globalThis.__abo = { ok: true, plan: 'gratuit' }; x = await jouer({ fiche: { filigrane: { reco: 'avec' } } }); dit(x.r.ok && x.r.sans && !x.j.marquees.length, 'G8 une exception ne contourne jamais l’offre', x.r);
    globalThis.__abo = { ok: true, plan: 'pro' };
    { const w = monde({ rate: 'marque' }); const r = await G.refusFiligraneFile(w.M, [{ site: 'vinted', brouillon: 'f1', numero: '7', compte: '1' }], { outils: w.outils }); dit(r && r.raison === 'filigrane' && r.detail === 'marque' && r.numero === '7', 'G9 la file rend la raison et le N° de l’article', r); }
    { const w = monde({ autres: { f2: { id: 'f2', numero: '3', marqueId: 77 } } }); const r = await G.dejaDansVrm(w.M, ['x', 'B'], { lire: async (s) => (s === 'B' ? { etat: 'lu', id: 77 } : { etat: 'rien' }) }); const r2 = await G.dejaDansVrm(w.M, ['B'], { lire: async () => ({ etat: 'lu', id: 78 }) }); dit(r && r.numero === '3' && r2 === null, 'G10 des photos déjà filigranées sont RECONNUES (article N° 3) ; une marque inconnue ne bloque pas', { r, r2 }); }
    const FV = { comptes: { 1: { actif: true, texte: 'Atelier', mode: 'texte' } } };
    const V = (o, uid = '1', ex = null) => G.refusVisibleIci(monde(o).M, { uid, exception: ex });
    const mont = G.visibleDuCompte(monde({ fv: FV }).M, '1').general;
    dit(mont && V({ fv: FV, ext: 'retard' }) === 'ext-pose' && V({ fv: FV }) === '' && V({ fv: FV, ext: 'retard' }, '2') === '', 'V1 filigrane visible allumé, extension trop ancienne ⇒ arrêt dit ; un compte éteint n’est pas gêné', { mont, v: V({ fv: FV, ext: 'retard' }) });
    dit(V({ fv: FV }, '1', { visible: 'sans' }) === 'ext-article' && V({ fv: FV, connues: ['filigranearticle'] }, '1', { visible: 'sans' }) === '' && V({}, '1', { visible: 'avec' }) === 'vide' && V({ fv: { comptes: { 1: { actif: true, texte: '', mode: 'texte' } } } }) === 'vide', 'V2 exception que l’extension ne sait pas lire ⇒ arrêt ; connue ⇒ passe ; « avec » sans texte ⇒ « écris ton texte »');
  }
  // ── AUCUNE SUPPRESSION ──
  const SUPPR = /recreerVinted|republierVinted|supprimerAnnonce|supprimerVinted|\/delete['"`]|cmd:\s*['"]supprimer|geste=['"]supprimer|geste:\s*['"]supprimer/;
  const voie = [...tous('src/serie'), ...tous('src/masse'), 'src/enAttente/fileAussi.js', 'src/enAttente/fileAussiApp.js', 'src/enAttente/sites.js', 'src/filigraneGarde.js'];
  const mal = voie.filter((f) => SUPPR.test(nu(lire(f))));
  dit(voie.length > 15 && !mal.length, `S1 la série, le vrac et la file (${voie.length} fichiers) ne savent supprimer aucune annonce`, mal);
  const corps = (nom) => { const i = BGn.indexOf('async function ' + nom + '('); if (i < 0) return ''; const k = BGn.slice(i + 10).search(/\n(?:async )?function |\nconst [A-Za-z_$]+ = /); return BGn.slice(i, i + 10 + k); };
  const dep = corps('creerVintedFiche'), rep = BGn.match(/\/api\/v2\/items\/\$\{[^}]+\}\/delete/g) || [];
  dit(dep.length > 3000 && !/\/delete|supprimer[A-Z]\w*\(/.test(dep) && rep.length > 0, 'S2 le dépôt de l’extension ne contient aucune suppression (témoin : la republication, si)', { n: dep.length, temoin: rep.length });
  if (!arg && !process.env.VRM_RACINE) { const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'audit-ext-5429.cjs')], { encoding: 'utf8', timeout: 400000, maxBuffer: 1 << 26 }); dit(r.status === 0 && /✅ D1 /.test(r.stdout) && /✅ D11 /.test(r.stdout), 'S3 le VRAI dépôt exécuté : photos, brouillon, mise en ligne — rien d’autre (audit-ext-5429 D1, D11)', r.stdout && r.stdout.slice(-300)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-filigrane-chemins : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ interrompu ' + (e && e.stack || e)); process.exit(1); });
