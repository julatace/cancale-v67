#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LA VITESSE DE VENTE D'UN MODÈLE, SITE PAR SITE (15 déc., lot vitesse-par-site)
//         node scripts/audit-vitesse-sites.cjs [--mutation=…] [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// EXÉCUTE src/vitesseSites.js (et la vraie médiane `delaisPar` de src/statsVentes.js) sur des ventes INVENTÉES
// (le dépôt est public), puis lit les écrans :
//   V. la règle : médiane par site, SEUIL (moins de 3 ventes datées ⇒ « — »), échantillon dit, « pas su » ≠ 0 (jamais
//      « 0 vente » pour un site pas lu), eBay pris de ses annonces (jamais deux fois), une vente sans date de mise en
//      ligne comptée mais pas datée, le regroupement par modèle seulement (une statistique), aucun prix produit ;
//   I. 50 articles identiques : rien n'est relié, rien n'est écrit, aucune identité ne sort de la règle ;
//   E. les écrans : la fiche, « Publier ailleurs », Argent → Statistiques ; textes par tr() en 5 langues ; aucun prix.
// `--mutation=…` réaffaiblit une règle dans une copie de src/ : rouge exigé. `--prouve` les joue toutes.
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUTS = {
  'seuil-1': ['export const SEUIL_VITESSE = 3;', 'export const SEUIL_VITESSE = 1;'],
  'mediane-sous-seuil': ['mediane: assez ? D.mediane : null', 'mediane: D.mediane'],
  'moyenne': ['mediane: assez ? D.mediane : null', 'mediane: assez ? D.moyenne : null'],
  'releve-pas-lu-vide': ['Vinted: Array.isArray(releve) && datesSu.Vinted !== false,', 'Vinted: datesSu.Vinted !== false,'],
  'passu-zero': ["if (!su) return { site, su: false, n: null, nDelai: null, mediane: null, assez: false };", "if (!su) return { site, su: true, n: 0, nDelai: 0, mediane: null, assez: false };"],
  'ebay-deux-fois': ["if (l && l.plateforme !== 'eBay' && SITES_VITESSE.includes(l.plateforme))", 'if (l && SITES_VITESSE.includes(l.plateforme))'],
  'dates-lbc-ignorees': ['Leboncoin: Array.isArray(releve) && datesSu.Leboncoin !== false,', 'Leboncoin: Array.isArray(releve),'],
  'tous-modeles': ['const L = src.lignes.filter((l) => cleModele(l.modele) === k);', 'const L = src.lignes;'],
  'vue-sous-seuil': [".filter((r) => r && r.etat === 'ok');", ".filter((r) => r && r.etat !== 'inconnu');"],
  'fiche-retiree': ['<VitesseModeleCoque titre=', '<VitesseModeleCoqueX titre=', 'App.jsx'],
  'publier-retire': ['<VitesseModele titre={paire.title', '<span hidden data-x={paire.title', 'PublierAilleurs.jsx'],
  'argent-retire': ['      <VitesseParSiteCarte/>', '', 'ecrans/Stats.jsx'],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
let SRC = path.join(R, 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
if (MUT) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vitesse-'));
  fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true });
  fs.cpSync(path.join(R, 'api'), path.join(d, 'api'), { recursive: true });
  const c = MUTS[MUT][2] || 'vitesseSites.js';
  const f = path.join(d, 'src', c); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(MUTS[MUT][0])) { console.log('motif introuvable : ' + MUT); process.exit(2); }
  fs.writeFileSync(f, s.replace(MUTS[MUT][0], MUTS[MUT][1]));
  SRC = path.join(d, 'src');
  console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir');
}
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 400))); };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const lire = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const url = (f) => require('url').pathToFileURL(path.join(SRC, f)).href;

(async () => {
  const M = await import(url('vitesseSites.js'));
  const T0 = Date.parse('2026-12-01T12:00:00Z'), J = 86400e3;
  // Une vente : { plateforme, ts, enLigne, modele } (la forme de `lignesDuReleve` / `lignesEbayVendues`). INVENTÉE.
  let k = 0;
  const v = (plateforme, jours, modele = 'Dunk Low', o = {}) => ({ plateforme, compte: 'shop_a', id: 'v' + (++k), ts: T0 - k * J, enLigne: jours == null ? null : T0 - k * J - jours * J, titre: 'Nike ' + modele + ' 42', modele, ...o });

  console.log('\n── V. La règle');
  const releve = [v('Vinted', 2), v('Vinted', 4), v('Vinted', 10), v('Vinted', null),
    v('Leboncoin', 11), v('Leboncoin', 12),
    v('Vestiaire', 20), v('Vestiaire', 30), v('Vestiaire', 25),
    v('eBay', null), v('eBay', null),             // eBay dans le relevé : sans date, et pris AILLEURS
    v('Vinted', 1, 'Samba OG'), v('Vinted', 1, 'Samba OG'), v('Vinted', 1, 'Samba OG')];
  const ebay = [v('eBay', 6), v('eBay', 8), v('eBay', 7), v('eBay', 9, 'Samba OG')];
  const src = M.lignesVitesse({ releve, ebay, datesSu: { Vinted: true, Leboncoin: true, Vestiaire: true } });
  const r = M.vitesseDuModele(src, 'Dunk Low');
  const S = (x, site) => x.sites.find((s) => s.site === site);
  dit(r.etat === 'ok' && S(r, 'Vinted').mediane === 4 && S(r, 'Vinted').nDelai === 3 && S(r, 'Vinted').n === 4, 'V1 Vinted : médiane de 2, 4, 10 j = 4 j, « sur 3 » ; la vente sans date comptée (4) mais pas datée', JSON.stringify(S(r, 'Vinted')));
  dit(S(r, 'Leboncoin').nDelai === 2 && S(r, 'Leboncoin').mediane === null && S(r, 'Leboncoin').assez === false, 'V2 Leboncoin : 2 ventes datées < 3 ⇒ « — » (jamais une médiane de 2 ventes)', JSON.stringify(S(r, 'Leboncoin')));
  dit(S(r, 'Vestiaire').mediane === 25 && S(r, 'Vestiaire').assez, 'V3 Vestiaire : 3 ventes ⇒ médiane 25 j', JSON.stringify(S(r, 'Vestiaire')));
  dit(S(r, 'eBay').n === 3 && S(r, 'eBay').nDelai === 3 && S(r, 'eBay').mediane === 7, 'V4 eBay : ses 3 ventes datées par ses annonces (6, 7, 8 j ⇒ 7 j) — celles du relevé jamais comptées en plus', JSON.stringify(S(r, 'eBay')));
  dit(r.nDelai === 11 && r.n === 12, 'V5 l’échantillon dit : 11 ventes datées sur 12 de ce modèle', JSON.stringify({ n: r.n, d: r.nDelai }));
  dit(M.vitesseDuModele(src, '  dunk   LOW ').nDelai === 11, 'V6 la clé du modèle ignore la casse et les espaces');
  dit(M.vitesseDuModele(src, '').etat === 'inconnu' && M.vitesseDuModele(src, null).etat === 'inconnu', 'V7 pas de modèle lu ⇒ rien à dire (« inconnu »)');
  const peu = M.vitesseDuModele(M.lignesVitesse({ releve: [v('Vinted', 3), v('Vinted', 5)], ebay: [] }), 'Dunk Low');
  dit(peu.etat === 'peu' && peu.sites.every((s) => s.mediane === null), 'V8 aucun site au seuil ⇒ « peu », aucun délai montré', JSON.stringify(peu));
  dit(M.vitesseDuModele(M.lignesVitesse({ releve: [], ebay: [] }), 'Dunk Low').etat === 'aucune', 'V9 aucune vente de ce modèle ⇒ « aucune »');
  const passu = M.lignesVitesse({ releve: null, ebay: [v('eBay', 2), v('eBay', 3), v('eBay', 4)] });
  const rp = M.vitesseDuModele(passu, 'Dunk Low');
  dit(['Vinted', 'Leboncoin', 'Vestiaire'].every((s) => S(rp, s).su === false && S(rp, s).n === null) && S(rp, 'eBay').su && rp.passu.join() === 'Vinted,Leboncoin,Vestiaire',
    'V10 relevé pas lu ⇒ Vinted, Leboncoin, Vestiaire « pas su » (n = null, jamais 0)', JSON.stringify(rp.sites));
  const sansEbay = M.vitesseDuModele(M.lignesVitesse({ releve, ebay: null }), 'Dunk Low');
  dit(S(sansEbay, 'eBay').su === false && S(sansEbay, 'eBay').n === null, 'V11 commandes eBay pas lues ⇒ eBay « pas su »', JSON.stringify(S(sansEbay, 'eBay')));
  const sansLbc = M.vitesseDuModele(M.lignesVitesse({ releve, ebay, datesSu: { Leboncoin: false } }), 'Dunk Low');
  dit(S(sansLbc, 'Leboncoin').su === false && S(sansLbc, 'Leboncoin').n === null, 'V12 dates Leboncoin pas lues ⇒ Leboncoin « pas su » (pas « 2 ventes, pas datées »)', JSON.stringify(S(sansLbc, 'Leboncoin')));
  dit(M.lignesVitesse({ releve: undefined, ebay: [] }) === undefined && M.lignesVitesse({ releve: [], ebay: undefined }) === undefined && M.vitesseDuModele(undefined, 'x') === undefined, 'V13 en cours ⇒ undefined (jamais un faux « rien »)');
  dit(M.lignesVitesse({ releve: null, ebay: null }) === null && M.vitesseDuModele(null, 'x') === null, 'V14 rien de lu ⇒ null');
  const apres = M.vitesseDuModele(M.lignesVitesse({ releve: [v('Vinted', 2), v('Vinted', 3), v('Vinted', 4), { ...v('Vinted', 1), enLigne: T0 + 9 * J }], ebay: [] }), 'Dunk Low');
  dit(S(apres, 'Vinted').nDelai === 3 && S(apres, 'Vinted').n === 4, 'V15 une mise en ligne APRÈS la vente n’est pas un délai (comptée, pas datée)', JSON.stringify(S(apres, 'Vinted')));
  const vue = M.vitessesParModele(src);
  dit(vue.modeles.length === 2 && vue.modeles[0].modele === 'Dunk Low' && vue.modeles[1].modele === 'Samba OG', 'V16 Argent : les modèles au seuil, les plus vendus (ventes datées) d’abord', JSON.stringify(vue.modeles.map((m) => [m.modele, m.nDelai])));
  const seuls = M.vitessesParModele(M.lignesVitesse({ releve: [v('Vinted', 2, 'Gazelle'), v('Vinted', 3, 'Gazelle')], ebay: [] }));
  dit(seuls.modeles.length === 0, 'V17 Argent : un modèle sous le seuil partout n’est pas montré');
  const beaucoup = []; for (let m = 0; m < 12; m++) for (let i = 0; i < 3 + m; i++) beaucoup.push(v('Vinted', 2 + i, 'Modele ' + m));
  const vb = M.vitessesParModele(M.lignesVitesse({ releve: beaucoup, ebay: [] }));
  dit(vb.modeles.length === M.MAX_MODELES && vb.total === 12 && vb.modeles[0].modele === 'Modele 11', 'V18 Argent : 8 modèles au plus, le reste compté', JSON.stringify({ n: vb.modeles.length, t: vb.total }));
  dit(JSON.stringify(vue.sitesVus) === JSON.stringify(['Vinted', 'Leboncoin', 'eBay', 'Vestiaire']) && M.vitessesParModele(M.lignesVitesse({ releve: [v('Vinted', 1), v('Vinted', 2), v('Vinted', 3)], ebay: [] })).sitesVus.join() === 'Vinted', 'V19 Argent : une colonne par site qui a vendu (ou pas lu), jamais une colonne vide');
  const tout = JSON.stringify([r, vue]);
  dit(!/"(prix|eur|price|conseil|prixConseille|montant)"/i.test(tout), 'V20 aucun prix produit (prix conseillé refusé, CLAUDE.md §3)');
  dit(M.joursArrondis(0.4) === 0 && M.joursArrondis(3.6) === 4 && M.joursArrondis(null) === null, 'V21 les jours arrondis (< 1 j, 4 j, « — »)');

  console.log('\n── I. 50 articles identiques');
  const cinquante = []; for (let i = 0; i < 50; i++) cinquante.push(v(['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'][i % 4], 3 + (i % 5), 'Dunk Low', { numero: String(100 + i), itemId: String(9000000 + i), titre: 'Nike Dunk Low Panda 42' }));
  const gele = JSON.stringify(cinquante);
  const r50 = M.vitesseDuModele(M.lignesVitesse({ releve: cinquante.filter((x) => x.plateforme !== 'eBay'), ebay: cinquante.filter((x) => x.plateforme === 'eBay') }), 'Dunk Low');
  dit(JSON.stringify(cinquante) === gele, 'I1 les ventes ne sont pas touchées (aucune écriture)');
  dit(!/"(id|numero|itemId|titre|transaction|lie|relie)"/.test(JSON.stringify(r50)), 'I2 aucune identité ne sort de la règle : aucun article désigné, rien de relié', JSON.stringify(r50).slice(0, 200));
  dit(r50.nDelai === 50, 'I3 un regroupement statistique : les 50 ventes comptent dans la médiane du modèle, aucune n’est « la » paire');

  console.log('\n── E. Les écrans');
  const app = sansCommentaires(lire('App.jsx')), pa = sansCommentaires(lire('PublierAilleurs.jsx')), st = sansCommentaires(lire('ecrans/Stats.jsx')), comp = sansCommentaires(lire('VitesseSites.jsx'));
  dit(/const VitesseModeleCoque = aLaDemandeDiscret\(\(\) => import\('\.\/VitesseSites\.jsx'\)/.test(app) && /<VitesseModeleCoque titre=\{\(rn\.annonces \|\| \[\]\)\.map\(\(x\) => x && x\.title\)/.test(app), 'E1 la fiche d’un article montre le délai de son modèle (titre de SON annonce)');
  dit(/<VitesseModele titre=\{paire\.title \|\| ''\}\/>/.test(pa), 'E2 « Publier ailleurs » le montre');
  dit(/import VitesseParSiteCarte from '\.\.\/VitesseSites\.jsx'/.test(st) && /<VitesseParSiteCarte\/>/.test(st), 'E3 Argent → Statistiques : la carte « Délai de vente par site »');
  dit(/vitesseDuModele\(src, modele\)/.test(comp) && /vitessesParModele\(src\)/.test(comp) && /lignesDuReleve\(releve, x,/.test(comp) && /lignesEbayVendues\(cmd\.items/.test(comp) && /lireAutresSitesStats\(\)/.test(comp), 'E4 une règle, une source : le relevé de Ventes, les dates Leboncoin/Vestiaire de Statistiques, les annonces eBay');
  dit(!/select=data[,&'`]/.test(comp), 'E5 lectures projetées (jamais `select=data`)');
  const enDur = (comp.match(/>([^<>{}\n]*[A-Za-zÀ-ÿ]{3,}[^<>{}\n]*)</g) || []).filter((m) => !/[?:&|]/.test(m));
  dit(!enDur.length && /tr\('vit\.titre'\)/.test(comp), 'E6 aucun texte en dur dans les écrans (tout par tr())', enDur.join(' | '));
  const cles = Object.keys((await import(url('i18n/langues/fr/vitesseSites.js'))).default);
  let manque = [];
  for (const l of ['en', 'es', 'it', 'de']) { const d = (await import(url(`i18n/langues/${l}/vitesseSites.js`))).default; for (const c of cles) if (!(c in d)) manque.push(l + ':' + c); }
  const usees = [...new Set((comp.match(/tr\('(vit\.[^']+)'/g) || []).map((x) => x.slice(4, -1)))];
  dit(!manque.length && usees.every((c) => cles.includes(c)), 'E7 chaque texte en 5 langues', manque.concat(usees.filter((c) => !cles.includes(c))).join(', '));
  const fr = (await import(url('i18n/langues/fr/vitesseSites.js'))).default;
  const visibles = ['vit.titre', 'vit.peuModele', 'vit.carte.titre', 'vit.carte.passu', 'vit.carte.peu'].map((c) => fr[c]);
  dit(visibles.every((t) => t.split(/\s+/).length <= 8), 'E8 une phrase visible ≤ 8 mots (le détail sous « Pourquoi ? »)', visibles.join(' | '));
  dit(!/\bpaires?\b/i.test(JSON.stringify(fr)) && !/€/.test(JSON.stringify(fr)) && /Aucun prix n’est conseillé/.test(fr['vit.pourquoi']) && /pas une identité/.test(fr['vit.pourquoi']), 'E9 « article » jamais « paire », aucun montant ; « Pourquoi ? » dit « une statistique, pas une identité » et « aucun prix »');
  const css = fs.readFileSync(path.join(SRC, 'vitesse-sites.css'), 'utf8');
  dit(!/#[0-9a-f]{3,8}\b/i.test(css) && !/uppercase/.test(css), 'E10 style sobre : jetons --n-* seulement, aucune couleur en dur, aucune capitale');

  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôles verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
