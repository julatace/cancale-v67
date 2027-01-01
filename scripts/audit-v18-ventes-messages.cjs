#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT v18 — LES DÉFAUTS DE VENTES ET DE MESSAGES (relevés le 27 déc. : docs/passation/audit-2026-12-27/app-ventes.json et
//  app-messages.json ; V1–V17 et M1–M12, dans l'ordre des fichiers). Banc des feuilles : scripts/bancs/v18-ventes-feuilles.cjs.
//  Les règles pures et les fonctions sorties des écrans sont EXÉCUTÉES (jsc de la vraie source) ; le reste (un branchement dans un
//  écran) est lu, commentaires retirés. `--mutation` : chaque règle retirée ⇒ SON contrôle rouge. Aucune donnée réelle.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const brut = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const nu = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
// Une source, éventuellement mutée (`mut` : { fichier: [[avant, après]…] }).
const lecteur = (mut = {}) => (f) => { let s = brut(f); for (const [a, b] of mut[f] || []) { if (!s.includes(a)) throw new Error('mutation introuvable : ' + f + ' « ' + a.slice(0, 60) + ' »'); s = s.split(a).join(b); } return s; };
// Un module pur (ses imports relatifs suivis), dans un dossier temporaire.
async function moduleDe(lire, f) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-v18-')); const fait = new Set();
  const poser = (x) => { if (fait.has(x)) return; fait.add(x); const s = lire(x); const d = path.join(dir, x); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, s);
    for (const m of s.matchAll(/from '(\.[^']+\.js)'/g)) poser(path.normalize(path.join(path.dirname(x), m[1]))); };
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); poser(f);
  try { return await import(pathToFileURL(path.join(dir, f)).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// Le corps d'une déclaration `const nom = …;` ou `function nom…{}` : de son début à la fermeture équilibrée.
function morceau(s, debut) {
  const i = s.indexOf(debut); if (i < 0) throw new Error('introuvable : ' + debut);
  let p = 0, vu = false;
  for (let k = i; k < s.length; k++) { const c = s[k];
    if (c === '/' && s[k + 1] === '/') { k = s.indexOf('\n', k); continue; }
    if (c === "'" || c === '"' || c === '`') { let j = k + 1; while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; j++; } k = j; continue; }
    if (c === '{' || c === '(' || c === '[') { p++; if (c === '{') vu = true; } else if (c === '}' || c === ')' || c === ']') { p--; if (!p && vu && c === '}' && s[k + 1] !== ')' && !/^\s*(=|\))/.test(s.slice(k + 1, k + 6))) return s.slice(i, k + 1); } }
  throw new Error('fin introuvable : ' + debut);
}
const C = 'src/ecrans/Comptabilite.jsx', V = 'src/natif/ecrans/Ventes.jsx', A = 'src/agir/Agir.jsx';
const attendre = () => new Promise((r) => setTimeout(r, 0));

async function verifier(mut = {}) {
  const lire = lecteur(mut); const res = []; const dit = (id, ok, quoi, d) => res.push({ id, ok: !!ok, quoi, d: d === undefined ? '' : JSON.stringify(d) });
  const essai = async (id, quoi, f) => { try { const r = await f(); dit(id, r === true, quoi, r); } catch (e) { dit(id, false, quoi, String(e.message || e)); } };
  const c = lire(C), v = nu(lire(V)), a = lire(A), cn = nu(c);

  // ── VENTES ──
  await essai('V1', 'le bordereau s’ouvre DEVANT la fiche et son « ⋯ », sous la visionneuse et les confirmations', async () => {
    const z = await moduleDe(lire, 'src/impression/couches.js'); const css = lire('src/natif/natif.css');
    const zF = +/\.n-poussee \{[^}]*z-index: (\d+)/.exec(css)[1], zP = +/\.n-feuille-couche \{[^}]*z-index: (\d+)/.exec(css)[1], zV = +/const Z_VISIONNEUSE = (\d+)/.exec(lire('src/Visionneuse.jsx'))[1];
    const zPdf = +/data-visionneuse-pdf=[\s\S]{0,500}?zIndex:(\d+)/.exec(lire('src/App.jsx'))[1];
    return (zF < zP && zP < z.Z_BORD_PRET && z.Z_BORD_PRET < z.Z_APERCU_IMPRESSION && z.Z_APERCU_IMPRESSION < zPdf && zPdf < z.Z_AIDE_RECTO && z.Z_AIDE_RECTO < zV && zV < 20000) || [zF, zP, z.Z_BORD_PRET, z.Z_APERCU_IMPRESSION, zPdf, z.Z_AIDE_RECTO, zV]; });
  await essai('V2', '« ⋯ » d’une vente : chaque geste qui ouvre un autre écran ferme d’abord la feuille ; choisir la vente au-dessus de la fiche', () => {
    const b = v.slice(v.indexOf('function DetailVentePlusV4('), v.indexOf('function DetailVenteV4('));
    const manque = ['G.relier', 'G.jaiLePdf', 'G.poserNum', 'g.saisieSerie', '() => g.fiche(r)', 'a.ouvrir', '(ev) => G.imprimer(ev)'].filter((x) => !b.includes('puis(' + x));
    const z = +/\{linkPickFor && \(\(\)=>\{[\s\S]{0,2500}?zIndex: ?(\d+)/.exec(c)[1];
    return (!manque.length && /onFermer=\{\(\) => setPlus\(false\)\}/.test(v) && z > 18000) || { manque, z }; });
  await essai('V3', 'une étiquette eBay imprimée est notée par n° de commande, synchronisée, et ne repart plus dans le lot', async () => {
    const m = await moduleDe(lire, 'src/lotSelection.js');
    const x = { __autre: 'eb', key: 'eb:1', etiquette: true, etiquetteId: 'e', x: { orderId: '11-22' } };
    const L = (imprimesEbay) => [m.ligneLotAutre(x, 0, { imprimesEbay })];
    const avant = m.cochesParDefaut(L({})).size, apres = m.cochesParDefaut(L({ '11-22': 1 })).size, autre = m.cochesParDefaut(L({ '99-22': 1 })).size;
    const ecrit = /it\.site === 'ebay'[^\n]*marquerVc\('vrm_ebay_imprimes', it\.ligne\.orderId, true\)/.test(cn), app = nu(lire('src/App.jsx'));
    return (avant === 1 && apres === 0 && autre === 1 && ecrit && (app.match(/'vrm_ebay_imprimes'/g) || []).length >= 2) || { avant, apres, autre, ecrit }; });
  await essai('V4', 'partage annulé ⇒ pas « imprimé » ; partage abouti ⇒ imprimé ; fenêtre bloquée ⇒ pas imprimé', async () => {
    const src = morceau(c, 'const ouvrirPdfLot = ');
    const jouer = async (share, open, voie, aide) => { const vu = []; const ctx = { estIOS: () => voie === 'partage', estAndroid: () => voie === 'onglet', fichierPdf: () => ({}), partagePdfPossible: () => true, voieOuverture: () => voie, aideRectoDue: () => !!aide, avantImpression: (f) => f(), navigator: { share }, window: { open }, _poserVisionneuse: () => {}, Date };
      vm.createContext(ctx); vm.runInContext(src + ';this.f = ouvrirPdfLot;', ctx); const r = ctx.f({ url: 'blob:x' }, { surIssue: (ok, e) => vu.push([ok, e && e.name]) }); await attendre(); await attendre(); return { r, vu }; };
    const abort = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' }));
    const annule = await jouer(abort, null, 'partage'), ok = await jouer(() => Promise.resolve(), null, 'partage'), bloque = await jouer(null, () => null, 'onglet'), aide = await jouer(abort, null, 'partage', true);
    const note = /if \(voie !== 'bouton' && voie !== 'partage'\) marquerImprimes\(res\)/.test(cn) && /surIssue: \(ok, err\) => \{\s*if \(ok\) \{ marquerImprimes\(res\); return; \}/.test(cn) && /if \(voie !== 'bouton' && voie !== 'partage'\) marquerImprimes\(s\.res\)/.test(cn);
    return (annule.r === 'partage' && annule.vu.length === 1 && annule.vu[0][0] === false && ok.vu[0][0] === true && bloque.r === 'bouton' && aide.r === 'partage' && aide.vu[0][0] === false && note) || { annule, ok, bloque, aide, note }; });
  await essai('V5', '« Imprimer » d’une rangée : annulée depuis ⇒ rien ne s’imprime (relue d’avance, et avant d’ouvrir)', () => {
    const b = nu(morceau(c, 'const imprimerLigne = '));
    const i = b.indexOf("connu.annulee) return refuser()"), o = b.indexOf('ouvrirPuisNoter('), l = b.indexOf('relireEtatVentes([l]); noterRelues'), s = b.indexOf('attendrePuisOuvrir(');
    const autres = (cn.match(/confirmerSiDejaParti\(e && e\.txn\)\)\) return; if \(await estAnnuleeDepuis\(e\)\) return;/g) || []).length;
    return (i > 0 && i < o && l > 0 && l < s && /if \(v\.annulees\.length\) \{ refuser\(\); return; \}/.test(b) && autres === 3) || { i, o, l, s, autres }; });
  await essai('V6', '« Autres en cours » : chaque ligne s’ouvre (identité site:n°), « Rien à envoyer » se tait quand il y en a', () => {
    const t = nu(lire('src/ecrans/VentesToutes.jsx'));
    return (/onClick=\{g\.onglet \? \(\) => ouvrirAutre\(x\) : null\}/.test(v) && /__vrmVenteAOuvrir = \{ cle: x\.cle,/.test(v) && (v.match(/autresV\.length \? null/g) || []).length === 4 && !/: !(E|R)\.rangs\.length \? <Vide/.test(v) && /ouvrirRef\.current\(l\)/.test(t) && /ouvrirRef\.current = ouvrirToutes/.test(t)) || 'branchement'; });
  await essai('V7', 'fiche d’une vente eBay : la date de la commande et le pseudo de l’acheteur (à expédier et en route)', () => (/vendueLe: \(x\.ordre && x\.ordre\.creationDate\) \|\| null, acheteur: String\(\(x\.ordre && x\.ordre\.buyer && x\.ordre\.buyer\.username\)/.test(cn)
    && /acheteur: x\.site === 'ebay' \? String\(\(x\.ordre && x\.ordre\.buyer/.test(cn) && /vendueLe: \(o && o\.date\) \|\| \(x\.ordre && x\.ordre\.creationDate\)/.test(cn)) || 'pas passés');
  await essai('V8', '« Messages » de la fiche ouvre LA conversation de cette vente ; sans n° ou sans compte, pas de bouton', async () => {
    const m = await moduleDe(lire, 'src/ventes/modeleVentes.js');
    const l = [m.lienConvVente({ conv: '9001', compteCle: 'vinted:111' }), m.lienConvVente({ conv: '', compteCle: 'vinted:111' }), m.lienConvVente({ conv: '9001', compteCle: 'ebay:x' })];
    const { lireCible } = await moduleDe(lire, 'src/cibleNotif.js'); const cible = lireCible(new URLSearchParams(l[0].slice(1)));
    return (l[1] === '' && l[2] === '' && cible && cible.conv === '9001' && cible.compte === '111' && /lienConvVente\(r\) \? <BoutonIcone/.test(v) && !/detail: 'messages'/.test(v)) || { l, cible }; });
  await essai('V9', '« En route » : le prix et le compte de Vestiaire et de Leboncoin, lus comme dans « Toutes »', () => {
    const b = cn.slice(cn.indexOf('const rangsRouteNatif = '), cn.indexOf('return rangeeRoute({')); const f = /const prix = ([\s\S]*?);\n\s*const compteR = ([\s\S]*?);\n/.exec(b);
    const ctx = { montant: (n) => (typeof n === 'object' ? n.amount : n) + ' €', prixVenteEbay: () => 'E', montantRecuVc: (x) => ({ eur: x.p }), identiteCompteVente: (s, x) => x.c || '' }; vm.createContext(ctx);
    const P = (x) => { ctx.x = x; ctx.o = null; return [vm.runInContext(f[1], ctx), vm.runInContext(f[2], ctx)]; };
    const r = [P({ site: 'vestiaire', v: { p: 180.5, c: 'u1' } }), P({ site: 'leboncoin', lo: { price: 4500, c: 'u2' } }), P({ site: 'vestiaire', v: { p: null } }), P({ site: 'leboncoin', lo: {} })];
    return JSON.stringify(r) === JSON.stringify([['180.5 €', 'u1'], ['45 €', 'u2'], ['', ''], ['', '']]) || r; });
  await essai('V10', 'un 2e « Imprimer » pendant une préparation : dit, et le bouton est rendu', () => { const b = nu(morceau(c, 'const imprimerLigne = '));
    /* (31 déc.) `lu` : la reprise de CE toucher après sa propre attente, jamais un 2e toucher */ return (/if \(imprBusy(?: && lu !== true)?\) \{[^\n]*libererBouton\([^\n]*toast\(tr\('impr\.occupe'\)\); return 'occupe'; \}/.test(b) && /libererBoutonsImprime\(\); setChoixPapier/.test(b) && (!/lu !== true/.test(b) || (/\(cle, ev, lu = false\)/.test(b) && (c.match(/imprimerLigne(?:Ref\.current)?\([^()]*, true\)/g) || []).length === 1))) || 'silence'; });
  const geo = async (pos, ouvre) => { const s = lire('src/colis/envoyerRetrait.js').replace(/^import .*$/gm, '').replace(/export /g, ''); const ordre = [];
    const ctx = { ordreTrajet: (p, q) => ({ p, q }), urlTrajet: (x) => 'https://maps.example/' + (x.q ? 'moi' : 'sans'), window: { open: (u) => { ordre.push('open ' + u); return ouvre ? {} : null; } }, navigator: { geolocation: { getCurrentPosition: (ok, ko) => { ordre.push('position'); (pos ? () => ok({ coords: { latitude: 1, longitude: 2 } }) : ko)(); } } }, setTimeout: () => 0, Date, Promise };
    vm.createContext(ctx); vm.runInContext(s + ';this.t = ouvrirTrajet;', ctx); return { ordre, r1: await ctx.t([]), r2: await ctx.t([]) }; };
  await essai('V11', '« Trajet » : la position d’abord, dans VRM ; jamais une page vide ; bloqué ⇒ un lien ; un refus est retenu', async () => { const x = await geo(true, true), y = await geo(false, false);
    return (x.ordre.join() === 'position,open https://maps.example/moi,open https://maps.example/moi' && !x.r1.bloque && y.r1.bloque && y.r1.url.endsWith('sans') && y.ordre.filter((o) => o === 'position').length === 1 && /data-av-trajet-lien/.test(lire('src/natif/ecrans/CarteRetraitsOrdi.jsx'))) || { x, y }; });
  await essai('V12', 'photos sur iPhone : toucher expiré ⇒ « touche encore » (aucun téléchargement en rafale), puis partage immédiat', async () => {
    const s = lire('src/enAttente/photos.js'); const bout = s.slice(s.indexOf('const partageable = '), s.indexOf('// (11 déc., lot studio-photo-11dec)')).replace(/export /g, '');
    let actif = false, marques = 0; const j = [];
    const ctx = { CLE_MARQUER: 'k', File: class { constructor(b, n) { this.name = n; } }, fetch: async () => ({ blob: async () => ({}) }), navigator: { get userActivation() { return { isActive: actif }; }, canShare: () => true, share: async () => { j.push('share'); } }, document: { createElement: () => { j.push('download'); return { click() {}, remove() {} }; }, body: { appendChild() {} } }, URL: { createObjectURL: () => '', revokeObjectURL() {} }, setTimeout: () => 0, Date, JSON, String, Array };
    vm.createContext(ctx); vm.runInContext(bout + ';this.f = sortirPhotosMarquees;', ctx);
    const M = { load: () => null, marquerSortiesDossier: async (n, i) => { marques++; return { ok: true, imgs: i, marquee: true }; } };
    const r1 = await ctx.f(M, ['a', 'b'], '7'); actif = true; const r2 = await ctx.f(M, ['a', 'b'], '7'); const r3 = await ctx.f(M, ['a', 'c'], '8');
    const dits = ['src/enAttente/EnAttente.jsx', 'src/publier/PublierMain.jsx', 'src/atelier/Atelier.jsx'].filter((f) => !/'pretes' \?[^\n]*ea\.photosTouche/.test(lire(f)));
    return (r1.sortie === 'pretes' && r2.sortie === 'partage' && marques === 2 && r3.sortie === 'partage' && !j.includes('download') && !dits.length) || { r1: r1.sortie, r2: r2.sortie, marques, j, dits }; });
  await essai('V13', 'certificat : une photo dans la visionneuse, un PDF en UN onglet, sinon un lien', () => { const s = nu(lire('src/AtelierPaire.jsx')); const b = morceau(s, 'const voir = ');
    return (/ouvrirVisionneuse\(\[c\.b64\]/.test(b) && !/noopener'/.test(b) && /if \(w\) setTimeout[^\n]*else setLien\(u\)/.test(b) && /data-atelier-certificat-lien/.test(s)) || b; });
  await essai('V14', '« Le plus proche » : position expirée ⇒ redemandée, l’ordre tient ; introuvable ⇒ le tri affiché change', () => { const s = nu(lire('src/natif/ecrans/AchatsV3.jsx'));
    return (/triR === 'proche' && dernierePosition\(\) \? dernierePosition\(\)\.p : null/.test(s) && /if \(p\) tourPos\([^\n]*else setTriR0\('limite'\)/.test(s)) || 'tri'; });
  // (28 déc., lot ventes) Deux restes des constats « réfutés » de audit-app.json (ventes 10, safari 2) : le cas étroit qui reste.
  await essai('V18', 'liste vide sans recherche : « Aucun colis avec ce filtre » (jamais « pour «  » »), « Tout voir » si filtré', () => {
    const b = morceau(v, 'const videListe = ');
    return (/q\.trim\(\) \? <Vide phrase=\{tr\('v2v\.vide\.recherche'/.test(b) && /tr\('v2v\.vide\.filtre'\)/.test(b) && /filtreP && !nCaches \? <Bouton[^>]*onClick=\{toutVoir\}/.test(b)
      && !/<Vide phrase=\{tr\('v2v\.vide\.recherche'/.test(v.replace(b, '')) && (v.match(/\? videListe\(\) : null/g) || []).length === 4) || b; });
  await essai('V19', '« Le plus proche » : la recherche de position se dit, un refus aussi (jamais un autre tri en silence)', () => { const s = nu(lire('src/natif/ecrans/AchatsV3.jsx'));
    const b = morceau(s, 'const setTriR = ');
    return (/direTri\(tr\('gt\.trajetCherche'\)/.test(b) && /if \(!\(await maPosition\(\)\)\) \{ direTri\(tr\('gt\.procheSansPosition'\), 'err'\); return false; \}/.test(b) && /'vrm:toast'/.test(s)) || b; });
  // (28 déc., Julien : « Donc là, il y a pas encore de bordereau ») Une vente sans bordereau le DIT en clair, une fois, sans bouton mort.
  await essai('V20', 'vente sans bordereau : « Bordereau pas encore généré » écrit sur la rangée (une fois), la fiche le dit, aucun « Imprimer » éteint', () => {
    const rg = v.slice(v.indexOf('function RangeeV3Vente('), v.indexOf('function RangeeRoute('));
    const fi = v.slice(v.indexOf('function DetailVenteV4('), v.indexOf('export default function VentesNatif('));
    const ecrit = /<span className="n-vn-a-generer" data-vn-pas-encore-bord="">\{tr\(genIci \? 'vt\.st\.attente' : 'v2\.pt\.sansBordereau'\)\}<\/span>/.test(rg) && /const genIci = [^\n]*genererDeLigne\(r\);/.test(rg);
    const uneFois = /const ditParTransport = [^\n]*sel\.raison === 'attente' && !r\.bordExiste && !trNom;/.test(rg) && /const etatChoix = cleMot && !sel\.rond && !ditParTransport \?/.test(rg);
    const fiche = /: <p className="n-v4-lab" data-vn-v4-imprimer="0" data-vn-v4-sans-bordereau="">\{tr\('v4v\.sansBordereau'\)\}<\/p>/.test(fi) && !/disabled/.test(fi);
    const boutonSiPdf = /if \(!f\) return null;/.test(morceau(v, 'export function BoutonImprimerLigne('));
    return (ecrit && uneFois && fiche && boutonSiPdf) || { ecrit, uneFois, fiche, boutonSiPdf }; });
  await essai('V15', 'Studio photo : « Galerie » sans `capture`, plusieurs photos', () => { const s = lire('src/StudioPhoto.jsx'); const i = /<input ref=\{galerieRef\}[^>]*>/.exec(s);
    return (i && !/capture/.test(i[0]) && /multiple/.test(i[0]) && /data-studio-galerie className/.test(s) && /for \(const f of L\) await ranger/.test(s)) || String(i); });
  await essai('V16', 'étiquettes : réussite dite APRÈS l’appel réel à l’impression ; échec dit', async () => { const s = lire('src/etiquetage/impression.js'); const src = s.slice(s.indexOf('export function imprimerEtiquettes')).replace('export ', '');
    const jouer = async (print) => { let f; const ctx = { pageEtiquettes: () => '', document: { querySelector: () => null, createElement: () => (f = { style: {}, setAttribute() {}, contentWindow: { focus() {}, print } }), body: { appendChild() {} } }, setTimeout: () => 0, Promise, String, Array };
      vm.createContext(ctx); vm.runInContext(src + ';this.f = imprimerEtiquettes;', ctx); let r = 'attend'; const p = ctx.f([]); if (!p || !p.then) return 'pas une promesse'; p.then((x) => { r = x; }); await attendre(); const avant = r; f.onload(); await attendre(); return [avant, r]; };
    const ok = await jouer(() => {}), ko = await jouer(() => { throw new Error('x'); });
    return (JSON.stringify([ok, ko]) === '[["attend",true],["attend",false]]' && /sm\.imprimeRate/.test(lire('src/ecrans/Stock.jsx'))) || { ok, ko }; });
  await essai('V17', 'un fichier téléchargé n’est jamais effacé avant 60 s (toute l’app)', () => { const trop = []; const tour = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const f = d + '/' + e.name; if (e.isDirectory()) tour(f); else if (/\.jsx?$/.test(f) && f !== 'src/messages/photoMessage.js') { for (const m of (mut[f] ? lire(f) : brut(f)).matchAll(/setTimeout\([^\n]{0,70}?revokeObjectURL\([^)]*\)[^\n]{0,30}?,\s*(\d+)\)/g)) if (+m[1] > 0 && +m[1] < 60000) trop.push(f + ' ' + m[1]); } } }; tour('src');
    return !trop.length || trop; });

  // ── MESSAGES ──
  await essai('M1', 'litige : le brouillon va dans le champ OUVERT ; aucun champ ⇒ copié, jamais « Dans ta réponse »', () => { const f = morceau(a, 'export const remplirReponse').replace('export ', '');
    const jouer = (pris) => { const ctx = { window: { dispatchEvent: (e) => { if (pris) e.detail.pris = true; } }, CustomEvent: class { constructor(t, o) { this.detail = o.detail; } }, String }; vm.createContext(ctx); vm.runInContext(f + ';this.f = remplirReponse;', ctx); return ctx.f('vinted', 1, 't'); };
    const i = nu(lire('src/iaConseils/IaConseils.jsx'));
    return (jouer(true) === true && jouer(false) === false && /onUtiliser=\{\(t\)=>remplirReponse\('vinted'/.test(cn) && /champ\.current\) \{ d\.pris = true;/.test(a) && /if \(onUtiliser\(b\.texte\) === true\) \{ setPose\('pose'\)/.test(i)) || 'branchement'; });
  await essai('M2', 'un second message part pendant que le premier attend (bloqué le temps du dépôt seulement)', () => { const b = nu(a.slice(a.indexOf('export function ComposerReponse'), a.indexOf('const reessayer = (e)')));
    return (!/suiviTermine/.test(b) && (b.match(/(?<!if \(!r\.ok\) )setEnCours\(false\);\s*if \(r\.ok\) \{/g) || []).length === 2) || 'encore bloqué'; });
  await essai('M3', 'offre puis message : refusée ⇒ le message ne part pas ; faite ⇒ il part ; message raté ⇒ dit, sans 2e offre', async () => {
    const jouer = async (etat, msgOk = true) => { const m = await moduleDe(lire, 'src/messages/offrePuisMessage.js'); const parti = []; let vue; let n = 0;
      await m.lancerOffrePuisMessage('c', { offre: { g: 'offre' }, message: { g: 'message' }, envoyer: async (x) => { parti.push(x.g); return x.g === 'offre' || msgOk || n++ ? { ok: true, id: 'i' } : { ok: false, raison: 'base' }; }, suivre: (id, f) => { vue = f; return () => {}; }, minuteur: () => 1, annuler: () => {} });
      const enFile = parti.join(); vue({ etat: 'pris' }); vue({ etat }); await attendre(); const e = m.etatOffrePuisMessage('c').etat; await m.reessayerMessage('c'); return { enFile, parti: parti.join(), e, fin: m.etatOffrePuisMessage('c').etat }; };
    const f = await jouer('fait'), r = await jouer('refuse'), s = await jouer('fait', false);
    return (f.enFile === 'offre' && f.parti === 'offre,message' && f.e === 'ok' && r.parti === 'offre' && r.e === 'refus' && s.e === 'sansMessage' && s.parti === 'offre,message,message' && s.fin === 'ok' && /lancerOffrePuisMessage\(cleCourse/.test(lire('src/messages/ReponseProposee.jsx'))) || { f, r, s }; });
  await essai('M4', 'la ligne d’une conversation (n° ou uuid) relit le fil OUVERT, celle d’un autre fil non ; aperçus retardés, pas sautés', async () => { const m = await moduleDe(lire, 'src/tempsReel.js');
    const q = m.quoiDe('harvest_111_conv_9001'), t = (ids, noms = ['9001', 'ab-cd']) => m.filTouche({ ids }, '111', noms);
    return (q && q.quoi === 'conversation' && q.uid === '111' && t(['harvest_111_conv_9001']) === '111' && t(['harvest_111_conv_AB-CD']) === '111' && t(['harvest_111_inbox']) === '111' && t(['harvest_111_conv_9002']) === null && t(['harvest_222_conv_9001']) === null
      && /addEventListener\('vrm:neuf',ecouteNeuf\)/.test(cn) && /setResumesTick\(x => x \+ 1\), resteRes/.test(cn)) || q; });
  const T0 = Date.parse('2026-12-28T12:00:00Z'), j = (n) => T0 - n * 864e5, F = await moduleDe(lire, 'src/messages/aRepondre.js').catch(() => ({}));
  const fil = (x) => { const e = { plateforme: 'vinted', at: j(1), deMoi: false, attend: true, nonLu: true, ...x }; return { convs: [e], dernier: e, nonLu: e.nonLu }; };
  await essai('M5', '« Non lues » : 7 jours, comme Aujourd’hui ; les anciennes sont dites à part', () => (F.filNonLu(fil({}), T0) && !F.filNonLu(fil({ at: j(8) }), T0) && F.filNonLuAncien(fil({ at: j(8) }), T0) && !F.filNonLuAncien(fil({}), T0) && F.filNonLuAncien(fil({ at: null }), T0) && /filNonLu\(f\)\)\.length/.test(lire('src/ecrans/FilsTous.jsx')) && /data-msg-anciennes/.test(lire('src/ecrans/FilsTous.jsx'))) || 'règle');
  await essai('M6', '« À répondre » : ni achats, ni ventes terminées, ni offres closes, ni vieux échanges ; une question eBay reste', () => { const at = F.attendVinted;
    return (at({ cote: 'seller', etat: 'question' }) && at({ cote: null }) && at({ cote: 'seller', etat: 'vendue' }) && at({ cote: 'seller', etat: 'retour' }) && !at({ cote: 'buyer' }) && !at({ cote: 'seller', etat: 'finalisee' }) && !at({ cote: 'seller', etat: 'annulee' }) && !at({ cote: 'seller', offreClose: true })
      && F.filARepondre(fil({}), false, T0) && !F.filARepondre(fil({ attend: false }), false, T0) && !F.filARepondre(fil({ deMoi: true }), false, T0) && !F.filARepondre(fil({ at: j(9) }), false, T0) && F.filARepondre(fil({ plateforme: 'vestiaire', attend: undefined }), false, T0) && F.filARepondre(fil({ at: j(30), plateforme: 'ebay' }), true, T0) && /attendVinted\(\{ cote:/.test(cn)) || 'règle'; });
  await essai('M7', 'conversation masquée : « Annuler », puis « Remettre dans la liste » sous la liste', () => { const f = nu(lire('src/ecrans/FilsTous.jsx'));
    return (/data-conv-annuler-masquer/.test(f) && /onRemettre \? <BoutonNatif/.test(f) && /onRemettre=\{\(\)=>remettreConvs\(masqueesIci\)\}/.test(cn) && /setMasqueeIci\(cleConversation\(uid, oc\.convId\)\)/.test(cn)) || 'aucun retour'; });
  await essai('M8', 'favoris programmés : partent VRM ouvert, porte ouverte, sans l’écran Favoris ; pas su ⇒ attend', async () => { const m = await moduleDe(lire, 'src/favorisPilote/programmesFond.js');
    const P = { 111: { cibles: [{ id: 'a' }, { id: 'b' }] }, 222: { cibles: [{ id: 'c' }] } }; let B = JSON.parse(JSON.stringify(P)); const vus = [];
    const o = { load: () => B, save: (k, x) => { B = JSON.parse(JSON.stringify(x)); }, ouverte: (u) => u === '111', passer: async (u) => { vus.push(u); return { suite: {}, partis: ['a'] }; } };
    await m.tourProgrammes({ ...o, maintenant: 1e12 }); await m.tourProgrammes({ ...o, maintenant: 1e12 + 60000 }); const r1 = JSON.stringify(B);
    await m.tourProgrammes({ ...o, passer: async () => null, maintenant: 1e12 + 6 * 60000 }); m.tenirProgramme('111', true); await m.tourProgrammes({ ...o, maintenant: 1e12 + 20 * 60000 });
    return (vus.join() === '111' && r1 === '{"111":{"cibles":[{"id":"b"}]},"222":{"cibles":[{"id":"c"}]}}' && JSON.stringify(B) === r1 && /<ProgrammesFond load=\{load\} save=\{save\}\/>/.test(lire('src/App.jsx'))) || { vus, r1, B }; });
  await essai('M9', 'favoris : chaque personne garde SON texte (une commande par texte ; « mes modèles » reste « mes modèles »)', async () => { const m = await moduleDe(lire, 'src/messages/favorisMessages.js');
    const p = (id, texte, t) => m.programmer({ uid: '111', texte, choisis: [{ id, cochable: true, acheteurId: '9' + id.length }], maintenant: t });
    const x = m.fusionnerProgrammes(m.fusionnerProgrammes(m.fusionnerProgrammes(undefined, p('a', 'Salut A', T0)), p('bb', 'Bonjour B', T0 + 1)), p('ccc', '', T0 + 2)); const envois = [];
    const r = await m.passerProgramme({ programme: x, conversations: { lueA: T0 + 5, liste: [] }, cochables: ['a', 'bb', 'ccc'], maintenant: T0 + 10, deposer: async (y) => { envois.push([y.ids.join(), y.texte || null]); return { ok: y.ids[0] !== 'bb' }; } });
    return (JSON.stringify(envois) === '[["a","Salut A"],["bb","Bonjour B"],["ccc",null]]' && r.suite && r.suite.cibles.map((c2) => c2.id).join() === 'bb' && /passerProgramme\(\{ programme/.test(lire('src/favorisPilote/PiloteFavoris.jsx'))) || { envois, r }; });
  await essai('M10', 'brouillon à valider : un dépôt raté est dit ; un refus rend le bouton', () => { const s = nu(lire('src/agir/BrouillonsAValider.jsx'));
    return (/issueTexte\(\{ ok: false, raison: \(a && a\.raison\) \|\| 'base' \}\)/.test(s) && /rendu: true/.test(s) && /envoye=\{!!i && !i\.rendu\}/.test(s) && /<SuiviAValider issue=\{i\.issue\}/.test(s)) || 'pas suivi'; });
  await essai('M11', 'Leboncoin : offre acceptée ou refusée (lue « fait ») ⇒ plus de boutons', () => { const b = nu(a.slice(a.indexOf('export function GestesOffreLbc'), a.indexOf('export const compteLbcDe')));
    return (/if \(v\.etat === 'fait'\) setFini\(true\)/.test(b) && /\{fini \? null : <><div className="vrm-mp-gestes-l">/.test(b) && /poserOffreTranchee\(offre, dernier\)/.test(b)) || 'boutons'; });
  await essai('M12', 'favoris au téléphone : à 15, « 15 au plus » est dit, et rappelé au 16e toucher', () => { const s = nu(lire('src/messages/FavorisMessages.jsx'));
    return (/n && n >= PROGRAMME_MAX \? tr\('fc\.sel\.plein'/.test(s) && /else \{ setRefusee\(true\); return; \}/.test(s)) || 'silence'; });
  // Les textes ajoutés : cinq langues.
  await essai('T', 'chaque texte ajouté existe en cinq langues', () => { const K = { iaTroisIdees: ['ia3.lit.copie', 'ia3.lit.rate'], reponsesIA: ['rac.prop.offreFile', 'rac.prop.offreSansMsg', 'rac.prop.offreAttente'], verre2: ['ms.msg.anciennes', 'ms.msg.masquee', 'ms.msg.masquees', 'ms.msg.remettre'], propositions101: ['impr.relu.annuleeLigne', 'impr.occupe'], ongletsV3: ['gt.trajetCherche', 'gt.trajetOuvrir', 'gt.procheSansPosition'], v2ventes: ['v2v.vide.filtre'], enAttente: ['ea.photosTouche'], atelier: ['atelier.certificat.ouvrir'], stockEtiquetage: ['sm.imprimeRate'] };
    const manque = []; for (const l of ['fr', 'en', 'es', 'it', 'de']) for (const [m, ks] of Object.entries(K)) { const s = lire(`src/i18n/langues/${l}/${m}.js`); for (const k of ks) if (!s.includes(`"${k}":`)) manque.push(l + ' ' + k); } return !manque.length || manque; });
  return res;
}

const MUTATIONS = [
  ['V1', 'src/impression/couches.js', 'Z_BORD_PRET = 19200', 'Z_BORD_PRET = 9200'],
  ['V2', V, 'onClick: puis(G.relier)', 'onClick: G.relier'],
  ['V3', 'src/lotSelection.js', "imprime: (imprimesEbay || {})[String(e.orderId || '')] || null,", 'imprime: null,'],
  ['V4', C, '(e) => issue(false, e)', '() => issue(true)'],
  ['V4', C, "if (voie !== 'bouton' && voie !== 'partage') marquerImprimes(res);", "if (voie !== 'bouton') marquerImprimes(res);"],
  ['V5', C, 'if (connu && connu.annulee) return refuser();', ''],
  ['V6', V, 'onClick={g.onglet ? () => ouvrirAutre(x) : null}', ''],
  ['V7', C, 'vendueLe: (x.ordre && x.ordre.creationDate) || null, acheteur', 'acheteur'],
  ['V8', 'src/ventes/modeleVentes.js', "return conv && m ? ", 'return conv ? '],
  ['V9', C, "x.site === 'vestiaire' && x.v ? (() => { const n = montantRecuVc(x.v).eur; return n != null ? montant(n) : ''; })()", "x.site === 'vestiaire' ? ''"],
  ['V10', C, "toast(tr('impr.occupe')); return 'occupe';", "return 'occupe';"],
  ['V11', 'src/colis/envoyerRetrait.js', 'if (!p) ECHEC_POS = Date.now();', ''],
  ['V12', 'src/enAttente/photos.js', "if (!actif) return 'pretes';", 'if (!actif) return null;'],
  ['V13', 'src/AtelierPaire.jsx', 'else setLien(u);', ''],
  ['V14', 'src/natif/ecrans/AchatsV3.jsx', "else setTriR0('limite')", ''],
  ['V18', V, "<Vide phrase={tr('v2v.vide.filtre')}", "<Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}"],
  ['V18', V, '{!liste.length ? videListe() : null}', "{!liste.length ? <Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}/> : null}"],
  ['V19', 'src/natif/ecrans/AchatsV3.jsx', "{ direTri(tr('gt.procheSansPosition'), 'err'); return false; }", '{ return false; }'],
  ['V20', V, "data-vn-pas-encore-bord=\"\">{tr(genIci ? 'vt.st.attente' : 'v2.pt.sansBordereau')}", "data-vn-pas-encore-bord=\"\">{tr('envoi.aGenerer')}"],
  ['V20', V, 'cleMot && !sel.rond && !ditParTransport ?', 'cleMot && !sel.rond ?'],
  ['V15', 'src/StudioPhoto.jsx', 'accept="image/*" multiple data-studio-galerie-fichier', 'accept="image/*" capture="environment" data-studio-galerie-fichier'],
  ['V16', 'src/etiquetage/impression.js', 'catch (_) { rendre(false); } };', 'catch (_) { rendre(true); } };'],
  ['V17', 'src/InventaireAnnuel.jsx', '60000)', '3000)'],
  ['M1', A, 'return d.pris === true;', 'return true;'],
  ['M2', A, 'setEnCours(false);\n    if (r.ok) {', 'if (!r.ok) setEnCours(false);\n    if (r.ok) {'],
  ['M3', 'src/messages/offrePuisMessage.js', "if (v.etat === 'fait') deposerMessage(c); else", 'deposerMessage(c); if (0)'],
  ['M4', 'src/tempsReel.js', "&& N.has(s.slice(p.length).toLowerCase())", ''],
  ['M5', 'src/messages/aRepondre.js', 'c.nonLu === true && recent(c.at, now)', 'c.nonLu === true'],
  ['M6', 'src/messages/aRepondre.js', "['achat', 'finalisee', 'annulee', 'paiement-echoue']", "['achat']"],
  ['M7', C, 'onRemettre={()=>remettreConvs(masqueesIci)}', ''],
  ['M8', 'src/favorisPilote/programmesFond.js', '&& ouverte(u) === true', ''],
  ['M9', 'src/messages/favorisMessages.js', '(c && c.texte !== undefined ? c.texte : (programme && programme.texte) || null)', '((programme && programme.texte) || null)'],
  ['M10', 'src/agir/BrouillonsAValider.jsx', 'rendu: true', 'rendu: false'],
  ['M11', A, "if (v.etat === 'fait') setFini(true); }, []);\n  React.useEffect(() => { if (fini) poserOffreTranchee(offre", "}, []);\n  React.useEffect(() => { if (fini) poserOffreTranchee(offre"],
  ['M12', 'src/messages/FavorisMessages.jsx', 'n && n >= PROGRAMME_MAX ?', 'n && false ?'],
];
(async () => {
  let rouges = 0;
  for (const r of await verifier()) { console.log(`${r.ok ? '✅' : '❌'} ${r.id} ${r.quoi}${r.ok ? '' : '  → ' + r.d.slice(0, 600)}`); if (!r.ok) rouges++; }
  if (process.argv.includes('--mutation')) for (const [id, f, x, y] of MUTATIONS) {
    let r; try { r = (await verifier({ [f]: [[x, y]] })).find((q) => q.id === id); } catch (e) { console.log(`❌ mutation ${id} : ${e.message}`); rouges++; continue; }
    const ok = r && !r.ok; console.log(`${ok ? '✅' : '❌'} mutation ${id} (${path.basename(f)}) ⇒ ${ok ? 'rouge' : 'reste vert'}`); if (!ok) rouges++;
  }
  console.log(rouges ? `\n❌ audit-v18-ventes-messages : ${rouges} rouge(s)` : '\n✅ audit-v18-ventes-messages : tout est vert');
  process.exit(rouges ? 1 : 0);
})();
