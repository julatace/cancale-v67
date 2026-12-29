// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ARGENT → DÉCLARER, REVUE DU 29 DÉC. »   node scripts/audit-declarer-revue.cjs
//  Les défauts vérifiés de la revue de l'écran Déclarer (src/natif/ecrans/DeclarerGuide.jsx, GuideDeclarerCompta de
//  src/ecrans/Compta.jsx, src/argent/reste.js), chacun jugé sur sa RÈGLE (rendu ou exécution, commentaires retirés) :
//   A · « Ce qu'il te reste » : les rangées rendues (data-r) s'additionnent au Reste (data-dg-reste) — frais, dépenses, cotisations.
//   B · « J'ai déclaré T4 » note les trois mois (la série), un bouton nommé d'après un mois n'ouvre que ce mois.
//   C · chaque « Ouvrir » de « Ce qui manque » mène aux ventes de SON site ; aucun site inconnu ne tombe sur Ventes · Vinted ;
//       Leboncoin « à dater » n'a plus de bouton mort (la saisie de date n'existe plus).
//   D · le détail par site, « à vérifier » et l'estimation se lisent sur les mois du montant (les mois notés retirés).
//   E · le taux écrit (étape 3, « Pourquoi ? », Argent) est celui de la période (`P.taux`), pas celui d'aujourd'hui.
//   F · l'historique « Mes déclarations » dit ce qui a été DÉCLARÉ (`montantAComparer`, le reste après précompte).
//   H · `cascadeDe` : un reste au centime seulement sur les MÊMES ventes (B.n = base.n) sans prix d'achat manquant dans B.
//   I · une étape sans bouton (5 « Déclarable à partir du … », 1 « Rien à recopier encore ») garde sa phrase VISIBLE dans le cadre.
//   J · Factures : un seul segmenté (les rangs) ; « Abonnement » est une rangée à chevron, plus une option qui navigue.
//   K · DAC7 : jamais « au moins » devant zéro (« — », le manque nommé dessous).
//   L · Ma journée : le rythme URSSAF n'est jamais deviné ; rappels URSSAF et DAC7 par tr(), la plateforme nommée.
//   M · « Nouvelle facture » et « Réglages des factures » s'ouvrent par un portail AU-DESSUS des feuilles (19000).
//   N · un événement « Vestiaire rangé » : dix lecteurs forcés en même temps ⇒ UNE lecture de vc_ventes (pas dix).
//   O · « Ce qui part vite » : la couverture k datées sur n ventes du modèle (plus « k/k »).
//   P · montant partiel ⇒ cotisations marquées partielles, leur « Pourquoi ? » le dit ; précompte « à vérifier » seul ⇒ pas « une partie pas encore récupérée ».
//   R · factures : ajout et suppression repartent de la liste COURANTE après l'attente (jamais celle d'avant l'await).
//   S · une vente non comptée d'une AUTRE période ne rend pas partiel le montant de celle-ci (et n'est pas listée à l'étape 2).
//   G · la barre du plafond et sa fraction portent le même seuil (au prorata l'année de création).
//  Chaque contrôle est prouvé rouge par mutation (MUTER=1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
const esbuild = require(path.join(RACINE, 'node_modules', 'esbuild'));
let ko = 0, ok = 0;
const dit = (b, quoi, detail) => { if (b) ok++; else ko++; console.log(`${b ? '✓' : '✗'} ${quoi}${!b && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 400) : ''}`); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger(entree, mut) {
  let touche = !mut;
  const r = await esbuild.build({ entryPoints: [path.join(RACINE, entree)], bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', logLevel: 'error',
    loader: { '.css': 'empty', '.svg': 'text', '.png': 'empty' }, define: { 'import.meta.env': '{}' }, external: ['react', 'react-dom', 'react/jsx-runtime'],
    plugins: [{ name: 'mut', setup(b) { if (!mut) return; b.onLoad({ filter: mut.fichier }, (a) => { const t = fs.readFileSync(a.path, 'utf8'); if (mut.re.test(t)) touche = true; return { contents: t.replace(mut.re, mut.par), loader: a.path.endsWith('x') ? 'jsx' : 'js' }; }); } }] });
  if (!touche) throw new Error('mutation sans prise : ' + mut.nom);
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}
const _err = console.error; console.error = (...a) => { if (/useLayoutEffect/.test(String(a[0]))) return; _err(...a); };
const React = require(path.join(RACINE, 'node_modules', 'react'));
const { renderToStaticMarkup } = require(path.join(RACINE, 'node_modules', 'react-dom', 'server'));
const montant = (v) => `${Number(v).toFixed(2).replace('.', ',')} €`;

async function controleReste(mut) {
  const G = await charger('src/natif/ecrans/DeclarerGuide.jsx', mut);
  const Guide = G.default;
  // Année complète, comptée à la main : reçu 3 000 €, achats vendus 1 500 €, frais 200 €, dépenses 100 €, cotisations 372 € ⇒ reste 828 €.
  const reste = { recu: 3000, n: 30, manque: 0, achats: 1500, frais: 200, charges: 100, cotisations: 372, sansCotis: false, reste: 828, complet: true, connus: 30, sur: { n: 30, v: 828 } };
  const D = { etat: 'avant', ca: 1000, tableau: { an: 2026, annees: { 2026: [] }, totaux: {}, reste, seuils: null, achatsAn: null } };
  let html = '';
  try { html = renderToStaticMarkup(React.createElement(Guide, { D, montant })); } catch (e) { html = 'ERREUR ' + e.message; }
  const lignes = [...html.matchAll(/<li data-r="([a-z]+)"[\s\S]*?<b>([^<]*)<\/b><\/li>/g)].map((m) => [m[1], m[2]]);
  const ct = (s) => { const neg = /^−/.test(s); const n = Math.round(Number(s.replace(/[^\d,]/g, '').replace(',', '.')) * 100); return neg ? -n : n; };
  const somme = lignes.filter(([k]) => k !== 'reste').reduce((t, [, v]) => t + ct(v), 0);
  const fin = Number((html.match(/data-dg-reste="(-?\d+)"/) || [])[1]);
  return { ok: lignes.length === 6 && somme === fin && fin === 82800 && lignes.map(([k]) => k).join(',') === 'recu,achats,frais,depenses,cotis,reste', lignes, somme, fin, err: html.startsWith('ERREUR') ? html : '' };
}

// ── Les règles de GuideDeclarerCompta (src/ecrans/Compta.jsx), lues sans commentaires.
const lireGuide = (mut) => {
  let t = fs.readFileSync(path.join(RACINE, 'src/ecrans/Compta.jsx'), 'utf8');
  if (mut && mut.fichier.test('Compta.jsx')) { if (!mut.re.test(t)) throw new Error('mutation sans prise : ' + mut.nom); t = t.replace(mut.re, mut.par); }
  const t0 = sansCommentaires(t), i = t0.indexOf('function GuideDeclarerCompta('), j = t0.indexOf('\nfunction ', i + 10);
  return { tout: t0, g: t0.slice(i, j > i ? j : undefined) };
};
const lireApp = () => sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8'));
function controlesGuide(mut) {
  const { tout, g } = lireGuide(mut), app = lireApp(), r = {};
  const decl = (g.match(/declarer: aNoter\.length \?[\s\S]*?: null,/) || [''])[0];
  r.B = /periodeCourt[\s\S]{0,80}demanderSerieDeclaration\(aNoter, onNav\)/.test(decl) && !/periodeCourt[^}]*demanderDeclaration\(aNoter\[0\]/.test(decl)
    && /nomMois\(aNoter\[0\]\)[\s\S]{0,60}demanderDeclaration\(aNoter\[0\], onNav\)/.test(decl);
  const cible = (g.match(/const CIBLE_SITE = (\{[^}]*\})/) || [])[1] || '';
  const map = (() => { try { return Function('return ' + cible)(); } catch (_) { return null; } })();
  const sitesOuvrir = (g.match(/const sitesOuvrir = [^\n]*/) || [''])[0];
  r.C = !!map && map.Leboncoin === 'leboncoin_ventes' && map.Vinted === 'cat_ventes' && map.eBay === 'ebay_ventes' && map.Vestiaire === 'vestiaire_ventes'
    && /CIBLE_SITE\[p\] && onNav\(CIBLE_SITE\[p\]\)/.test(sitesOuvrir) && !/'cat_ventes'\)/.test(sitesOuvrir)
    && /leboncoin_ventes: \['ventes', 'leboncoin'\]/.test(app)
    && /cle === 'prix-pas-lu' \? gesteSite\(g\.plateforme/.test(g) && !/cle === 'prix-pas-lu' \? \{[^}]*allerVentes/.test(g)
    && /const geste = site === 'Leboncoin' \? null/.test(g) && !/dg\.g\.dater/.test(g);
  r.D = /const moisMontant = mois\.filter\(\(ym\) => !\(Array\.isArray\(P\.declares\)/.test(g) && /sitesDeclarer\(\{ ligne, yms: moisMontant \}\)/.test(g)
    && /estimeSurMois\(ligne, moisMontant\)/.test(g) && /moisMontant\.includes\(m\.ym\) \? Number\(m\.nVerif\)/.test(g) && !/sitesDeclarer\(\{ ligne, yms: mois \}\)/.test(g);
  const tauxL = [...tout.matchAll(/const tauxTxt = ([^\n]*)/g)].map((m) => m[1]);
  r.E = tauxL.length >= 2 && tauxL.every((x) => /P\.taux != null/.test(x) && /\? P\.taux : tauxUrssaf\(\)/.test(x));
  r.F = /montantAComparer\(e\)/.test(g) && /import \{[^}]*montantAComparer[^}]*\} from '\.\.\/urssafPrecompte\.js'/.test(tout);
  r.G = /plafond: \{ pct: J\.plafond\.pct, max: J\.plafond\.seuil/.test(g);
  return r;
}
function controlesEcrans(mut) {
  const lit = (f) => { let t = fs.readFileSync(path.join(RACINE, f), 'utf8'); if (mut && mut.fichier.test(f)) { if (!mut.re.test(t)) throw new Error('mutation sans prise : ' + mut.nom); t = t.replace(mut.re, mut.par); } return sansCommentaires(t); };
  const av = lit('src/natif/ecrans/ArgentV4.jsx'), d7 = lit('src/Dac7Comptes.jsx'), app = lit('src/App.jsx');
  const r = {};
  r.J = !/cle: 'abonnement'/.test(av) && /<LigneListe icone=\{<IconeV3 nom="euro" taille=\{18\}\/>\} titre=\{tr\('v4a\.fac\.abonnement'\)\} fin="chevron" onClick=\{F\.abonnement\}/.test(av);
  r.K = /const ventesTxt = !lu \? '—' : k\.partiel && !\(k\.n > 0\) \? '—'/.test(d7) && /const montantNul = lu && k\.partiel && !\(k\.centimes > 0\)/.test(d7)
    && /\{ventesTxt\}/.test(d7) && /lu && !montantNul \?/.test(d7) && !/`\$\{am\}\$\{k\.n\} \/ \$\{DAC7\.ventes\}` : '—'/.test(d7.replace(/const ventesTxt[^\n]*/, ''));
  const bloc = (app.match(/const ligneU = lireLigneUrssaf\(\);[\s\S]*?job:'dac7'[^\n]*/) || [''])[0];
  r.L = !!bloc && !/vinted_urssaf_freq',\s*'trimestriel'/.test(bloc) && /load\('vinted_urssaf_freq', null\)/.test(bloc) && /tr\('dg\.nj\.rythme'\)/.test(bloc)
    && !/text:r\.text/.test(bloc) && !/Vinted te demandera/.test(bloc) && /tr\('dg\.nj\.dac7Sous', \{ n: d\.resteVentes[^}]*site: d\.plateforme/.test(bloc) && !/[Aa]u moins/.test(bloc);
  const co = lit('src/ecrans/Compta.jsx'), fn = (nom) => { const i = co.indexOf(`function ${nom}(`); return i < 0 ? '' : co.slice(i, co.indexOf('\nfunction ', i + 10)); };
  const z = Number((co.match(/const Z_REGISTRES = (\d+);/) || [])[1]);
  r.M = z > 19000 && ['InvoiceForm', 'InvoiceSettings'].every((n) => { const f = fn(n); return /return createPortal\(\(\s*<div ref=\{refModale\} role="dialog"[^\n]*zIndex:Z_REGISTRES/.test(f) && /\), document\.body\);/.test(f); });
  const sq = lit('src/natif/ecrans/StatsQuestions.jsx'), st = lit('src/ecrans/Stats.jsx'), dg = lit('src/natif/ecrans/DeclarerGuide.jsx'), pu = lit('src/previsionUrssaf.js');
  r.O = !/tr\('stq\.datees', \{ k: g\.nDelai, n: g\.nDelai \}\)/.test(sq) && /tr\('stq\.datees', \{ k: g\.nDelai, n: g\.n \}\)/.test(sq) && /const versRapide = \(g\) => \(\{[^\n]*n: Number\.isFinite\(g\.n\)/.test(st);
  r.P = /tr\(P\.partiel \? 'dg\.e3\.pqPartiel' : 'dg\.e3\.pq'/.test(co) && /D\.partiel && D\.cotis != null \? <p className="n-dg-couv" data-dg-cotis-couv/.test(dg)
    && /const partielVentes = !!partiel;/.test(pu) && /partiel, partielVentes,/.test(pu) && /P\.precompte && P\.precompte\.aVerifierC > 0 && P\.partielVentes === false \? '' : tr\('v4ns\.partiel'\)/.test(co);
  const fac = (nom) => (co.match(new RegExp(`const ${nom}=async[\\s\\S]*?\\n  \\};`)) || [''])[0];
  r.R = ['addInvoice', 'deleteInvoice'].every((n) => { const f = fac(n); return /setInvoices\(\(prev\)=>/.test(f) && !/const u=\[newInvoice,\.\.\.invoices\]|const u=invoices\.filter/.test(f); });
  return r;
}
const QUOI2 = { O: 'O · « Ce qui part vite » : k datées sur n ventes du modèle', P: 'P · cotisations partielles marquées, « Pourquoi ? » partiel ; précompte seul sans « une partie pas encore récupérée »', R: 'R · factures : la liste courante après l’attente (ajout, suppression)', M: 'M · Nouvelle facture / Réglages : portail au-dessus des feuilles (z > 19000)', J: 'J · Factures : une rangée de pilules (les rangs), « Abonnement » en rangée à chevron', K: 'K · DAC7 : « — » quand rien n’est compté, jamais « au moins 0 »', L: 'L · Ma journée : rythme jamais deviné, rappels URSSAF/DAC7 par tr(), plateforme nommée, sans « au moins »' };
const QUOI = { B: 'B · « J’ai déclaré T4 » ouvre la série des trois mois ; un mois nommé ouvre ce mois', C: 'C · chaque « Ouvrir » mène aux ventes de SON site, jamais Ventes · Vinted par défaut ; Leboncoin à dater sans bouton mort',
  D: 'D · détail par site, « à vérifier », estimation : les mois du montant (notés retirés)', E: 'E · le taux écrit est celui de la période (P.taux), aux deux endroits', F: 'F · l’historique dit le montant DÉCLARÉ (montantAComparer)', G: 'G · plafond : la fraction porte le seuil du pourcentage (prorata)' };

async function controlePhrases(mut) {
  const G = await charger('src/natif/ecrans/DeclarerGuide.jsx', mut && /DeclarerGuide/.test(String(mut.fichier)) ? mut : null);
  let css = fs.readFileSync(path.join(RACINE, 'src/graphes/graphes.css'), 'utf8'); if (mut && /graphes/.test(String(mut.fichier))) { if (!mut.re.test(css)) throw new Error('mutation sans prise'); css = css.replace(mut.re, mut.par); }
  const D = { etat: 'encours', ca: null, ouvreLe: '1 février', declarer: null, confirme: null, copier: null, manque: [], sites: [], cotis: null, taux: '12,4', historique: [] };
  let html = ''; try { html = renderToStaticMarkup(React.createElement(G.default, { D, montant })); } catch (e) { html = 'ERREUR ' + e.message; }
  const etape = (k) => (html.match(new RegExp(`data-dg-etape="${k}"[\\s\\S]*?</header>`)) || [''])[0];
  const garde = (k) => /class="n-dg-phrase is-garde"/.test(etape(k));
  const regle = (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*\.is-declarer \.n-dg-phrase[^{]*\{[^}]*display: none[^}]*\}/g) || []);
  return { ok: garde('declarer') && garde('montant') && /1 février|dg\.e5\.pasEncore/.test(etape("declarer")) && regle.length === 1 && /\.n-dg-phrase:not\(\.is-garde\)/.test(regle[0]), regle, e5: etape('declarer').slice(0, 300) };
}
async function controleVestiaire(mut) {
  let app = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  if (mut && mut.fichier.test('App.jsx')) { if (!mut.re.test(app)) throw new Error('mutation sans prise'); app = app.replace(mut.re, mut.par); }
  const i = app.indexOf('const _vcVentesLecture = '), j = app.indexOf('function useVentesVestiaire()', i);
  let appels = 0; const attente = [];
  const ctx = { SUPABASE_URL: 'https://x', lireBaseRelue: () => { appels++; return new Promise((ok) => attente.push(() => ok([{ id: 'vc_ventes', ventes: [] }]))); }, Date, Object };
  require('vm').runInNewContext(app.slice(i, j) + '\nthis.lire = lireVentesVestiaire;', ctx);
  const P = Array.from({ length: 10 }, () => ctx.lire(true));
  const meme = P.every((p) => p === P[0]), pendant = appels;
  attente.splice(0).forEach((f) => f()); await Promise.all(P);
  ctx.lire(false); const apresNonForce = appels;   // reprise de la lecture réussie (< 1 min)
  return { ok: meme && pendant === 1 && apresNonForce === 1, pendant, apresNonForce };
}
async function controleNonComptees(mut) {
  const U = await charger('api/_lib/urssaf-regle.js', mut && /urssaf-regle/.test(String(mut.fichier)) ? mut : null);
  const due = U.nextUrssafDeadline('mensuel', new Date(2027, 0, 10, 12));
  const base = { at: Date.parse('2027-01-05T10:00:00Z'), mois: [{ ym: '2026-12', n: 3, ca: 300 }] };
  const ailleurs = U.montantPeriodeUrssaf(due, { ...base, nonComptees: { n: 1, par: { 'eBay|x': 1 }, mois: { '2025-03': { par: { 'eBay|x': 1 }, parC: { 'eBay|x': null } } } } }, 12.4);
  const ici = U.montantPeriodeUrssaf(due, { ...base, nonComptees: { n: 1, par: { 'eBay|x': 1 }, mois: { '2026-12': { par: { 'eBay|x': 1 }, parC: {} } } } }, 12.4);
  const sansDate = U.montantPeriodeUrssaf(due, { ...base, nonComptees: { n: 1, par: { 'eBay|x': 1 }, mois: { '': { par: { 'eBay|x': 1 }, parC: {} } } } }, 12.4);
  const ancienne = U.montantPeriodeUrssaf(due, { ...base, nonComptees: { n: 1, par: { 'eBay|x': 1 } } }, 12.4);
  const co = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Compta.jsx'), 'utf8')), pub = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8'));
  const guide = /if \(!\(ym === '' \|\| moisMontant\.includes\(ym\)\)\) continue;/.test(co) && /const nc = ncSrc \? groupesNonComptees\(ncSrc\) : \[\];/.test(co) && /const nonComptees = \{ n: recuNonComptees\.length, par: ncP, parC: ncC, mois: ncM,/.test(pub);
  return { ok: ailleurs.ca === 300 && ailleurs.partiel === false && ici.partiel === true && sansDate.partiel === true && ancienne.partiel === true && guide, ailleurs, ici, sansDate, ancienne, guide };
}
async function controleCascade(mut) {
  const { cascadeDe } = await charger('src/argent/reste.js', mut);
  const B = (n, nCout) => ({ n, nCout, ca: 1000, caCouvert: 1000, cout: 400, net: 500, netConnu: 500, charges: 0, cotis: 124, sansCotis: false });
  const k1 = cascadeDe(B(12, 10), { ca: 1000, n: 10, cotis: 124 });   // 10 ventes au reçu, 12 au bénéfice dont 10 au prix connu
  const k2 = cascadeDe(B(10, 10), { ca: 1000, n: 10, cotis: 124 });   // les mêmes 10 ventes, toutes au prix connu
  const k3 = cascadeDe(B(10, 10), { ca: 1000, n: 12, cotis: 124 });   // 12 ventes au reçu, 10 au bénéfice
  const k4 = cascadeDe(B(12, 12), { ca: 1000, n: 10, cotis: 124 });   // 12 coûts retirés pour 10 ventes reçues : deux ventes absentes du reçu
  return { ok: k4 && k4.reste === null && k4.raison === 'ventes' && k1 && k1.reste === null && !k1.complet && k1.manque === 2 && k2 && k2.complet && k2.reste === 376 && k3 && k3.reste === null && k3.manque === 2, k1, k2, k3 };
}
const MUTATIONS = [
  { nom: 'S · toutes les non comptées, toutes périodes', fichier: /urssaf-regle\.js$/, re: /\(ym === '' \|\| yms\.includes\(ym\)\) \?/, par: 'true ?', ctl: controleNonComptees },
  { nom: 'O · k/k', fichier: /StatsQuestions\.jsx$/, re: /tr\('stq\.datees', \{ k: g\.nDelai, n: g\.n \}\)/, par: "tr('stq.datees', { k: g.nDelai, n: g.nDelai })", ctl: (m) => ({ ok: controlesEcrans(m).O }) },
  { nom: 'P · Pourquoi complet sur un partiel', fichier: /Compta\.jsx$/, re: /tr\(P\.partiel \? 'dg\.e3\.pqPartiel' : 'dg\.e3\.pq'/, par: "tr('dg.e3.pq'", ctl: (m) => ({ ok: controlesEcrans(m).P }) },
  { nom: 'R · ajout depuis la liste d’avant l’await', fichier: /Compta\.jsx$/, re: /setInvoices\(\(prev\)=>\{ const u=\[newInvoice,\.\.\.\(Array\.isArray\(prev\)\?prev:\[\]\)\]; save\('vinted_invoices',u\); return u; \}\);/, par: "const u=[newInvoice,...invoices]; setInvoices(u); save('vinted_invoices',u);", ctl: (m) => ({ ok: controlesEcrans(m).R }) },
  { nom: 'N · chaque lecteur forcé relit', fichier: /App\.jsx$/, re: /  if \(force && _vcVentesLecture\.p && _vcVentesLecture\.forceAt[^\n]*\n/, par: '', ctl: controleVestiaire },
  { nom: 'M · la fiche facture sous la feuille (zIndex 999)', fichier: /Compta\.jsx$/, re: /zIndex:Z_REGISTRES/, par: 'zIndex:999', ctl: (m) => ({ ok: controlesEcrans(m).M }) },
  { nom: 'J · Abonnement redevient une option du segmenté', fichier: /ArgentV4\.jsx$/, re: /\{F && F\.abonnement \? <LigneListe[^\n]*\n/, par: "<Segmente options={[{ cle: 'abonnement' }]}/>\n", ctl: (m) => ({ ok: controlesEcrans(m).J }) },
  { nom: 'K · au moins 0 / 30', fichier: /Dac7Comptes\.jsx$/, re: /<b data-dac7-ventes="">\{ventesTxt\}<\/b>/, par: '<b data-dac7-ventes="">{lu ? `${am}${k.n} / ${DAC7.ventes}` : \'—\'}</b>', ctl: (m) => ({ ok: controlesEcrans(m).K }) },
  { nom: 'L · le rythme deviné trimestriel', fichier: /App\.jsx$/, re: /const freqU = load\('vinted_urssaf_freq', null\);/, par: "const freqU = load('vinted_urssaf_freq','trimestriel');", ctl: (m) => ({ ok: controlesEcrans(m).L }) },
  { nom: 'L · « Vinted te demandera » pour toutes', fichier: /App\.jsx$/, re: /sub:tr\('dg\.nj\.dac7Sous'[^}]*\}\)/, par: "sub:`Vinted te demandera tes informations fiscales`", ctl: (m) => ({ ok: controlesEcrans(m).L }) },
  { nom: 'I · la règle cache toutes les phrases du cadre', fichier: /graphes\.css$/, re: /\.n-dg-phrase:not\(\.is-garde\) \{ display: none/, par: '.n-dg-phrase { display: none', ctl: controlePhrases },
  { nom: 'I · l’étape 5 sans bouton ne garde pas sa phrase', fichier: /DeclarerGuide\.jsx$/, re: /garde=\{!D\.declarer && !\(D\.confirme && !confTete\)\}/, par: 'garde={false}', ctl: controlePhrases },
  { nom: 'H · deux populations : manque sur la base seule', fichier: /reste\.js$/, re: /const manque = Math\.max\(0, n - B\.nCout, \(Number\(B\.n\) \|\| 0\) - B\.nCout\);/, par: 'const manque = Math.max(0, n - B.nCout);', ctl: controleCascade },
  { nom: 'H · complet sans exiger les mêmes ventes', fichier: /reste\.js$/, re: /manque === 0 && memes && /, par: 'manque === 0 && ', ctl: controleCascade },
  { nom: 'B · T4 ouvre un seul mois', fichier: /Compta\.jsx$/, re: /onClick: \(\) => demanderSerieDeclaration\(aNoter, onNav\) \}/, par: 'onClick: () => demanderDeclaration(aNoter[0], onNav) }', ctl: (m) => ({ ok: controlesGuide(m).B }) },
  { nom: 'C · un site inconnu retombe sur Ventes · Vinted', fichier: /Compta\.jsx$/, re: /const sitesOuvrir = \(p\) => onNav && CIBLE_SITE\[p\] && onNav\(CIBLE_SITE\[p\]\);/, par: "const sitesOuvrir = (p) => onNav && onNav(CIBLE_SITE[p] || 'cat_ventes');", ctl: (m) => ({ ok: controlesGuide(m).C }) },
  { nom: 'C · Leboncoin vers ses annonces', fichier: /Compta\.jsx$/, re: /Leboncoin: 'leboncoin_ventes'/, par: "Leboncoin: 'leboncoin'", ctl: (m) => ({ ok: controlesGuide(m).C }) },
  { nom: 'C · prix pas lu vers Ventes · Vinted', fichier: /Compta\.jsx$/, re: /cle === 'prix-pas-lu' \? gesteSite\(g\.plateforme, tr\('dg\.g\.ouvrirVentes'\)\)/, par: "cle === 'prix-pas-lu' ? { libelle: tr('dg.g.ouvrirVentes'), onClick: allerVentes }", ctl: (m) => ({ ok: controlesGuide(m).C }) },
  { nom: 'D · le détail par site sur tous les mois', fichier: /Compta\.jsx$/, re: /sitesDeclarer\(\{ ligne, yms: moisMontant \}\)/, par: 'sitesDeclarer({ ligne, yms: mois })', ctl: (m) => ({ ok: controlesGuide(m).D }) },
  { nom: 'E · le taux d’aujourd’hui', fichier: /Compta\.jsx$/, re: /const tauxTxt = String\(P\.taux != null[^\n]*/, par: "const tauxTxt = String(tauxUrssaf()).replace('.', ',');", ctl: (m) => ({ ok: controlesGuide(m).E }) },
  { nom: 'F · le CA brut noté', fichier: /Compta\.jsx$/, re: /\? montantAComparer\(e\) : null/, par: '? Number(e.ca) : null', ctl: (m) => ({ ok: controlesGuide(m).F }) },
  { nom: 'G · le plafond annuel sous une barre au prorata', fichier: /Compta\.jsx$/, re: /max: J\.plafond\.seuil != null \? J\.plafond\.seuil : J\.plafond\.annuel/, par: 'max: J.plafond.annuel', ctl: (m) => ({ ok: controlesGuide(m).G }) },
  { nom: 'A · les retraits frais/dépenses/cotisations retombent dans le commentaire', fichier: /DeclarerGuide\.jsx$/, re: /\n  moins\('frais'/, par: " // moins('frais'", ctl: controleReste },
];

(async () => {
  if (process.env.MUTER === '1') {
    for (const m of MUTATIONS) { const r = await m.ctl(m); dit(!r.ok, `mutation rougit : ${m.nom}`, r); }
  } else {
    const A = await controleReste(null);
    dit(A.ok, 'A · « Ce qu’il te reste » : Reçu, Achats, Frais, Dépenses, Cotisations, Reste — les rangées s’additionnent au Reste (828 €)', A);
    const I = await controlePhrases(null); dit(I.ok, 'I · étape sans bouton (5 « Déclarable à partir du … », 1 en cours) : sa phrase reste visible dans le cadre', I);
    const N = await controleVestiaire(null); dit(N.ok, 'N · dix lecteurs forcés au même instant ⇒ une seule lecture de vc_ventes', N);
    const S2 = await controleNonComptees(null); dit(S2.ok, 'S · une vente non comptée de mars 2025 ne rend pas partiel décembre 2026 ; celle du mois ou sans date, si', S2);
    const H = await controleCascade(null); dit(H.ok, 'H · « Ce qu’il te reste » : au centime seulement sur les mêmes ventes, aucun prix d’achat manquant (12 au bénéfice dont 10 connus ⇒ pas calculable)', H);
    const R = controlesGuide(null); for (const k of Object.keys(QUOI)) dit(R[k], QUOI[k]);
    const R2 = controlesEcrans(null); for (const k of Object.keys(QUOI2)) dit(R2[k], QUOI2[k]);
  }
  console.log(`\n${ok} ✓ · ${ko} ✗`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
