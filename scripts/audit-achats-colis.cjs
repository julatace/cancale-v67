#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-achats-colis.cjs — Achats : le point relais EXACT, le transporteur jamais deviné, « pas su » dit « — »,
// le regroupement par point exact, les filtres comptés par le calcul de la liste (1er déc., lot achats-colis).
// ═══════════════════════════════════════════════════════════════════════════
// Exécute les VRAIS modules (src/achatsColis.js, src/filtresArticles.js, src/relaisColis.js) et lit le source de l'écran.
//   node scripts/audit-achats-colis.cjs            les contrôles
//   node scripts/audit-achats-colis.cjs --prouve   chaque mutation de la règle doit faire rougir au moins un contrôle
//   node scripts/audit-achats-colis.cjs --racine <arbre>   les contrôles sur un autre arbre (le code d'avant : tout doit rougir)
// Données INVENTÉES (dépôt public) : aucun vrai nom, adresse, pseudo ni code.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const PROUVE = args.includes('--prouve');
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };

// Charge les modules (éventuellement mutés) dans un dossier temporaire qui garde les chemins relatifs.
async function charger(mutations = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-achats-colis-'));
  fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
  for (const f of ['achatsColis.js', 'filtresArticles.js', 'relaisColis.js']) {
    let t = lire('src/' + f);
    for (const [a, b] of (mutations[f] || [])) { if (!t.includes(a)) throw new Error('mutation introuvable dans ' + f + ' : ' + a.slice(0, 60)); t = t.split(a).join(b); }
    fs.writeFileSync(path.join(tmp, 'src', f), t);
  }
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const m = {};
  try { m.ac = await import(pathToFileURL(path.join(tmp, 'src', 'achatsColis.js')).href); } catch (e) { m.ac = null; m.err = e; }
  try { m.fa = await import(pathToFileURL(path.join(tmp, 'src', 'filtresArticles.js')).href); } catch (e) { m.fa = null; }
  return m;
}

async function controles(mutations) {
  const res = [];
  const dit = (ok, quoi) => res.push({ ok: !!ok, quoi });
  const { ac, fa } = await charger(mutations);
  const essai = (quoi, f) => { try { dit(f(), quoi); } catch (e) { dit(false, quoi + ' (' + (e && e.message ? e.message.slice(0, 80) : e) + ')'); } };

  // ── A. L'identité du point : jamais le nom seul ─────────────────────────────────────────────────────────────────
  essai('A1 trois « Super U » au même code postal, à trois rues : trois points', () => {
    const p = ac.pointsDesAchats([
      { id: 't1', nom: 'Super U', adresse: '1 Rue des Essais, 99001 Villetest', transporteur: 'mondialrelay' },
      { id: 't2', nom: 'SUPER U', adresse: '45 Avenue du Banc, 99001 Villetest', transporteur: 'mondialrelay' },
      { id: 't3', nom: 'Super U', adresse: '7 Place Fictive, 99001 Villetest', transporteur: 'chronopost' }]);
    return new Set(['t1', 't2', 't3'].map((k) => p.get(k).cle)).size === 3;
  });
  essai('A2 le même point écrit deux fois (casse, accents) : un point', () => {
    const p = ac.pointsDesAchats([
      { id: 'a', nom: 'Tabac de l’Essai', adresse: '12 Rue de la Démo, 99002 Bourgfictif' },
      { id: 'b', nom: 'TABAC DE L’ESSAI', adresse: '12 RUE DE LA DEMO, 99002 BOURGFICTIF' }]);
    return p.get('a').cle === p.get('b').cle;
  });
  essai('A3 même nom, même adresse, deux identifiants de point : deux points', () => {
    const p = ac.pointsDesAchats([
      { id: 'x', nom: 'Consigne Exemple', adresse: '3 Rue du Test, 99003 Essaiville', pointId: '111111', transporteur: 'vinted' },
      { id: 'y', nom: 'Consigne Exemple', adresse: '3 Rue du Test, 99003 Essaiville', pointId: '222222', transporteur: 'vinted' }]);
    return p.get('x').cle !== p.get('y').cle && p.get('x').pointId === '111111' && p.get('y').pointId === '222222';
  });
  essai('A4 un nom SANS adresse ne rejoint pas un point du même nom ailleurs', () => {
    const p = ac.pointsDesAchats([
      { id: 'n1', nom: 'Super U', adresse: '1 Rue des Essais, 99001 Villetest' },
      { id: 'n2', nom: 'Super U', adresse: '' }]);
    return p.get('n1').cle !== p.get('n2').cle && p.get('n2').adresse === '';
  });
  essai('A5 l’adresse ENTIÈRE est rendue (rue, code postal, ville)', () => {
    const p = ac.pointsDesAchats([{ id: 'z', nom: 'Super U', adresse: '45 Avenue du Banc, 99001 Villetest' }]).get('z');
    return /45 Avenue du Banc/.test(p.adresse) && /99001/.test(p.adresse) && /Villetest/.test(p.adresse) && p.cp === '99001';
  });
  essai('A6 un identifiant de point qui n’est pas un nombre n’est pas une identité', () => {
    const p = ac.pointsDesAchats([{ id: 'w', nom: 'Point Démo', adresse: '2 Rue Zéro, 99004 Nullepart', pointId: 'Super U' }]).get('w');
    return p.pointId === '';
  });

  // ── B. Le transporteur : écrit par une source reliée, jamais deviné ───────────────────────────────────────────────
  essai('B1 « autre » (l’e-mail de Vinted) n’est pas un transporteur', () => ac.transporteurDAchat([{ carrier: 'autre' }]) === '');
  essai('B2 rien de lu ⇒ rien (jamais un transporteur par défaut)', () => ac.transporteurDAchat([]) === '' && ac.transporteurDAchat([{ carrier: '' }, { carrier: null }]) === '');
  essai('B3 la première source qui NOMME gagne (colis relié, puis suivi lu, puis forme du n°)', () => ac.transporteurDAchat([{ carrier: 'autre' }, { carrier: 'chronopost' }, { carrier: 'mondialrelay' }]) === 'chronopost');
  essai('B4 le nom du point n’entre pas dans le transporteur (aucun paramètre ne le reçoit)', () => typeof ac.transporteurDAchat === 'function' && !/nom|lieu|point/i.test(String(ac.transporteurDAchat).split(')')[0]));

  // ── C. Le rangement : À retirer par point EXACT, puis À renvoyer, En route, Historique ─────────────────────────────
  essai('C1 l’ordre des sections', () => {
    const L = ac.rangerAchats([{ cle: 'h', statut: 'arrive', t: 5 }, { cle: 'r', statut: 'route', t: 4 }, { cle: 'v', statut: 'renvoyer', t: 3 }, { cle: 'p', statut: 'retirer', t: 1, point: { cle: 'P1', nom: 'X' } }]);
    return L.map((l) => l.cle).join('') === 'pvrh' && L.map((l) => l.groupe.sorte).join(',') === 'point,renvoyer,route,histo';
  });
  essai('C1b (4 déc., Julien) un colis RETOURNÉ à l’expéditeur n’est jamais sous « À renvoyer » (le retour que TU postes) : son groupe « Renvoyé à l’expéditeur »', () => {
    const L = ac.rangerAchats([{ cle: 'v', statut: 'renvoyer', t: 3 }, { cle: 'x', statut: 'retourne', t: 2 }]);
    const fr = require('fs').readFileSync(require('path').join(__dirname, '..', 'src/i18n/langues/fr/achatsColis.js'), 'utf8');
    return L.find((l) => l.cle === 'x').groupe.sorte === 'retourne' && L.find((l) => l.cle === 'v').groupe.sorte === 'renvoyer' && /"ac\.section\.retourne": "Renvoyé à l’expéditeur"/.test(fr);
  });
  essai('C2 deux points du même nom (deux identités) : deux groupes', () => {
    const L = ac.rangerAchats([{ cle: 'a', statut: 'retirer', point: { cle: 'superu|99001|1ruedesessais', nom: 'Super U' } }, { cle: 'b', statut: 'retirer', point: { cle: 'superu|99001|45avenuedubanc', nom: 'Super U' } }]);
    return L[0].groupe.cle !== L[1].groupe.cle;
  });
  essai('C3 le point dont la date limite LUE est la plus proche en tête ; sans point lu, à la fin du bloc', () => {
    const L = ac.rangerAchats([{ cle: 'sans', statut: 'retirer', limite: '2099-01-01' }, { cle: 'tard', statut: 'retirer', limite: '2099-01-20', point: { cle: 'B', nom: 'B' } }, { cle: 'tot', statut: 'retirer', limite: '2099-01-02', point: { cle: 'A', nom: 'A' } }]);
    return L.map((l) => l.cle).join(',') === 'tot,tard,sans' && L[2].groupe.inconnu === true;
  });
  essai('C4 aucun colis caché : autant de lignes rendues que reçues', () => {
    const E = Array.from({ length: 50 }, (_, i) => ({ cle: 'k' + i, statut: ['retirer', 'route', 'arrive', 'annule', 'renvoyer', 'retourne', 'paye'][i % 7], t: i, point: i % 3 ? { cle: 'P' + (i % 4), nom: 'Même nom' } : null }));
    const L = ac.rangerAchats(E); return L.length === 50 && new Set(L.map((l) => l.cle)).size === 50;
  });
  essai('C5 « 50 paires identiques » : 50 achats au même nom de point, 50 adresses ⇒ 50 points', () => {
    const p = ac.pointsDesAchats(Array.from({ length: 50 }, (_, i) => ({ id: 'q' + i, nom: 'Super U', adresse: (i + 1) + ' Rue des Essais, 99001 Villetest' })));
    return new Set([...p.values()].map((x) => x.cle)).size === 50;
  });

  // ── D. Les filtres : compteurs = la liste ; couleur du titre seulement pour filtrer ; « pas lu » à part ─────────────
  const F = [
    { cle: '1', champs: { marque: 'Nike', taille: '42', couleurs: ['Noir'], prix: 30, transporteur: 'mondialrelay', point: 'P1' } },
    { cle: '2', champs: { marque: 'nike', taille: '43', couleurs: ['Blanc', 'Noir'], prix: 60, transporteur: 'chronopost', point: 'P2' } },
    { cle: '3', champs: { marque: 'Adidas', taille: '', couleurs: [], prix: null, transporteur: '', point: '' } },
    { cle: '4', champs: { marque: 'Adidas', taille: '42', couleurs: ['Noir'], prix: 120, transporteur: 'mondialrelay', point: 'P1' } },
  ];
  essai('D1 le compteur de chaque option = la longueur de la liste qu’elle montre', () => fa.FILTRES_ARTICLES.every((k) => {
    const choix = { marque: 'Nike' }; const opts = fa.optionsFiltre(F, choix, k);
    return opts.every((o) => fa.filtrerArticles(F, { ...choix, [k]: o.valeur }).length === o.n);
  }));
  essai('D2 « pas lu » est une option à part (une ligne sans valeur n’est rangée sous aucune autre)', () => {
    const o = fa.optionsFiltre(F, {}, 'taille'); const vide = o.find((x) => x.valeur === fa.VIDE);
    return vide && vide.n === 1 && fa.filtrerArticles(F, { taille: fa.VIDE }).map((l) => l.cle).join() === '3' && !o.some((x) => x.valeur === '');
  });
  essai('D3 la marque se compare sans casse ni accent (Nike = nike), jamais par ressemblance', () => fa.filtrerArticles(F, { marque: 'NIKE' }).length === 2 && fa.filtrerArticles(F, { marque: 'Nik' }).length === 0);
  essai('D4 le point se filtre par SON identité, pas par son nom', () => fa.filtrerArticles(F, { point: 'P1' }).map((l) => l.cle).join() === '1,4');
  essai('D5 tri : « pas su » toujours en bas, dans les deux sens', () => {
    const a = fa.trierArticles(F, { cle: 'prix', sens: 'asc' }).map((l) => l.cle).join(); const d = fa.trierArticles(F, { cle: 'prix', sens: 'desc' }).map((l) => l.cle).join();
    return a === '1,2,4,3' && d === '4,2,1,3';
  });
  essai('D6 le module de filtres ne relie rien (aucune identité rendue, aucune écriture)', () => { const t = lire('src/filtresArticles.js').replace(/\/\/.*$/gm, ''); return t.length > 500 && !/relier|ecritureRelier|withOwner|sbAuth|fetch\(/.test(t); });

  // ── E. L'écran : le point entier, « pas su » = « — » avec sa raison, colonnes vides repliées sur ce qui est montré ──
  const TAB = lire('src/natif/ecrans/AchatsTableau.jsx').replace(/\/\/.*$/gm, '');
  const TT = lire('src/natif/TableauTravail.jsx').replace(/\/\/.*$/gm, '');
  const CPT = lire('src/ecrans/Comptabilite.jsx');
  // (24 déc., train app 7) `PointEntier` (qui portait data-achat-adresse) n'était rendu nulle part : retiré par le nettoyage. La règle se
  // juge sur la cellule RENDUE : l'adresse, sinon « Adresse pas lue » (`ac.adresseManque`).
  dit(/p\.adresse \|\| tr\('ac\.adresseManque'\)/.test(TAB), 'E1 la cellule du point écrit l’ADRESSE (ou « Adresse pas lue »), plus seulement le nom');
  dit(/data-achat-manque=\{l\.manque\}[^>]*>—</.test(TAB), 'E2 « pas su » s’écrit « — » avec sa raison (`data-achat-manque`)');
  dit(/const baseVide = videVisibles \? filtrees : liste/.test(TT) && /videVisibles/.test(TAB), 'E3 une colonne vide sur les lignes MONTRÉES se replie');
  dit(/pointsDesAchats\(/.test(CPT) && /rangerAchats\(/.test(CPT) && /transporteurDAchat\(/.test(CPT), 'E4 l’écran prend le point, l’ordre et le transporteur des règles (aucune copie)');
  dit(/data-ac-point=\{p\.cle\}/.test(TAB) && /data-ac-point-inconnu/.test(TAB), 'E5 un intertitre par point (son identité), « Point pas encore lu » à part');
  dit(/statutTitre/.test(TAB) && /titre=\{l\.statutTitre/.test(TT), 'E6 l’étiquette longue (« Retourné à l’expéditeur · … ») est courte, le libellé entier en infobulle');
  return res;
}

(async () => {
  const res = await controles({});
  const rouges = res.filter((r) => !r.ok);
  for (const r of res) console.log((r.ok ? '✅ ' : '❌ ') + r.quoi);
  console.log(`\naudit-achats-colis : ${res.length - rouges.length} ✅ · ${rouges.length} ❌`);
  if (!PROUVE) process.exit(rouges.length ? 1 : 0);
  if (rouges.length) { console.log('--prouve : la règle doit d’abord être verte.'); process.exit(1); }
  // Chaque mutation affaiblit UNE règle ; au moins un contrôle doit rougir.
  const MUT = [
    ['autre accepté comme transporteur', { 'achatsColis.js': [["k === 'autre' || ", '']] }],
    ['identifiant de point ignoré', { 'achatsColis.js': [["ids.length > 1 && c.pointId ? p.cle + '#' + c.pointId : p.cle", 'p.cle']] }],
    ['regroupé par NOM seul', { 'achatsColis.js': [["const cle = p.inconnu ? CLE_INCONNU :", "const cle = p.inconnu ? CLE_INCONNU : String(p.nom || '').toLowerCase() || "]] }],
    ['rue retirée de l’identité du point', { 'relaisColis.js': [["+ '|' + cp + '|' + rueCle +", "+ '|' + cp + '|' +"]] }],
    ['« sans point » mélangé aux points', { 'achatsColis.js': [["(a[0] === CLE_INCONNU) - (b[0] === CLE_INCONNU) || ", '']] }],
    ['section En route avant À retirer', { 'achatsColis.js': [["  for (const [k, g] of groupes) {", "  for (const l of route) out.push({ ...l, groupe: { cle: 'route0', sorte: 'route' } });\n  for (const [k, g] of groupes) {"]] }],
    ['compteur sans les autres filtres', { 'filtresArticles.js': [['const base = filtrerArticles(lignes, choix, cle);', 'const base = Array.isArray(lignes) ? lignes : [];']] }],
    ['« pas lu » rangé sous une valeur vide', { 'filtresArticles.js': [["if (!vs.length) { vides += 1; continue; }", "if (!vs.length) { const e = n.get(''); if (e) e.n += 1; else n.set('', { valeur: '', n: 1 }); vides += 0; continue; }"]] }],
    ['« pas su » trié en tête', { 'filtresArticles.js': [['if (an || bn) return an && bn ? a.i - b.i : an ? 1 : -1;', 'if (an || bn) return an && bn ? a.i - b.i : an ? -1 : 1;']] }],
    ['marque comparée par début de mot', { 'filtresArticles.js': [['return vs.some((v) => egal(v, choix[k]));', 'return vs.some((v) => sansAccent(v).startsWith(sansAccent(choix[k])));']] }],
  ];
  let ok = 0;
  for (const [nom, m] of MUT) {
    let r; try { r = await controles(m); } catch (e) { console.log('⚠️  ' + nom + ' : ' + e.message); continue; }
    const rg = r.filter((x) => !x.ok);
    console.log((rg.length ? '✅ rouge' : '❌ VERT ') + ' · ' + nom + (rg.length ? ' — ' + rg.map((x) => x.quoi.split(' ')[0]).join(', ') : ''));
    if (rg.length) ok++;
  }
  console.log(`\n--prouve : ${ok}/${MUT.length} mutations rouges`);
  process.exit(ok === MUT.length ? 0 : 1);
})();
