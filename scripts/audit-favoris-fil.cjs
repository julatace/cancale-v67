#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE FIL DES FAVORIS AU TÉLÉPHONE » (31 déc., lot favoris-iphone) — EXÉCUTE src/messages/favorisFil.js et
//  src/favorisPilote/copieFavoris.js sur un monde inventé (aucune donnée réelle, aucun réseau).
//   F1 une personne (n° de membre) = une rangée, chaque article une fois ; jamais regroupée par pseudo ; numéro pas lu ⇒ seule ;
//   F2 le plus récent d'abord, date pas lue à la fin, un seul groupe par jour ;
//   F3 « a acheté », « a répondu », « offre » : seulement prouvés (article ET membre) ;
//   F4 « Part à » : seulement le favori désigné par le serveur, automatique en marche, heure à venir ;
//   F5 le même article déjà écrit puis aimé de nouveau n'est plus « à écrire » ;
//   F6 filtres et recherche : l'article montré est celui qui répond au filtre ; les nombres comptent des personnes ;
//   F7 choisir : un favori par personne, jamais un non-cochable, 15 au plus, la 16e refusée ;
//   F8 la copie : clé et valeur portent les DEUX comptes, rien qui agit (envoi, prochain, lot), trois comptes au plus ;
//   F9 l'écran : les gestes d'offre sont ceux du fil, aucun envoi ni fetch dans FilFavoris.jsx ; les cinq langues disent chaque état.
//    node scripts/audit-favoris-fil.cjs            les contrôles
//    node scripts/audit-favoris-fil.cjs --mutation chaque règle réaffaiblie doit faire rougir SON contrôle
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
process.env.TZ = 'Europe/Paris';
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const FIL = 'src/messages/favorisFil.js', COPIE = 'src/favorisPilote/copieFavoris.js', ECRAN = 'src/messages/FilFavoris.jsx';

const T = new Date('2026-06-17T15:00:00+02:00').getTime(), H = 3600e3, J = 864e5;
const P = (id, membre, itemId, il, x = {}) => ({ cle: 'vinted:1:' + id, id, uid: '1', itemId, acheteurId: membre, pseudo: 'p' + membre, titre: 'Article ' + itemId, num: '', recu: il == null ? null : T - il, etat: 'choisir', cochable: true, heure: null, vers: null, resultat: '', ...x });
const faux = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

function controler(F, C, src) {
  const L = [], dit = (cle, bon, quoi) => L.push({ cle, bon: !!bon, quoi });
  const essai = (cle, quoi, f) => { let b = false; try { b = f(); } catch (e) { b = false; } dit(cle, b, quoi); };
  const fil = (l, o = {}) => F.filFavoris(l, { maintenant: T, ...o });
  essai('F1', 'deux articles de la même personne : une rangée, deux articles ; même article deux fois : une ligne', () => {
    const r = fil([P('a', '7', '10', H), P('b', '7', '11', 2 * H), P('c', '7', '10', 5 * H), P('d', '8', '10', 3 * H)]);
    return r.groupes.length === 2 && r.groupes[0].articles.length === 2 && r.groupes[0].tete.id === 'a' && r.comptes.tous === 2; });
  essai('F1', 'même pseudo, numéros différents : deux rangées ; numéro pas lu : jamais regroupé', () => {
    const r = fil([P('a', '7', '10', H, { pseudo: 'x' }), P('b', '9', '11', H, { pseudo: 'x' }), P('c', '', '12', H, { pseudo: 'x' }), P('d', '', '13', H, { pseudo: 'x' })]);
    return r.groupes.length === 4; });
  essai('F2', 'le plus récent d\'abord, sans date à la fin, jours dans l\'ordre et une fois chacun', () => {
    const r = fil([P('v', '1', '1', 20 * J), P('s', '2', '2', null), P('n', '3', '3', H), P('h', '4', '4', 20 * H), P('q', '5', '5', 4 * J)]);
    return r.groupes.map((g) => g.tete.id).join() === 'n,h,q,v,s' && F.parJour(r.groupes, T).map((j) => j.jour).join() === 'auj,hier,semaine,avant,sans'; });
  essai('F3', 'a acheté : la vente de CET article à CE membre seulement (même vendu)', () => {
    const a = F.achatsProuves([{ itemId: '10', acheteur: '7' }, { itemId: '11', acheteur: null }]);
    const e = (m, i, x) => F.etatFavori(P('z', m, i, H, x), { achats: a, maintenant: T }).cle;
    return e('7', '10', { etat: 'indispo' }) === 'achete' && e('8', '10') === 'rien' && e('7', '11') === 'rien' && e('', '10') === 'rien' && a.size === 1; });
  essai('F3', 'répondu, son offre, offre acceptée : le résultat publié, sinon « Envoyé »', () => {
    const e = (r) => F.etatFavori(P('z', '7', '10', H, { etat: 'envoye', resultat: r }), { maintenant: T }).cle;
    return e('reponse') === 'repondu' && e('offreAcheteur') === 'offre' && e('offreAcceptee') === 'accepte' && e('') === 'envoye'; });
  essai('F4', '« Part à » : le favori désigné, heure à venir ; un autre, une heure passée, l\'automatique arrêté : non', () => {
    const e = (id, s) => F.etatFavori(P(id, '7', '10', H), { suivant: s, maintenant: T });
    const oui = e('a', { n: 'a', at: T + 60000 });
    return oui.cle === 'part' && oui.at === T + 60000 && e('b', { n: 'a', at: T + 60000 }).cle === 'rien' && e('a', { n: 'a', at: T - 1 }).cle === 'rien' && e('a', null).cle === 'rien'; });
  essai('F5', 'déjà écrit puis aimé de nouveau : plus à écrire', () => {
    const r = fil([P('neuf', '7', '10', H), P('vieux', '7', '10', 5 * J, { etat: 'envoye', cochable: false, heure: T - 5 * J })]);
    return r.groupes.length === 1 && r.groupes[0].tete.fil.cle === 'envoye' && r.groupes[0].achoisir === null && r.comptes.aecrire === 0 && r.groupes[0].recu === T - H; });
  essai('F6', 'filtre « Réponses » : l\'article qui a la réponse est montré ; « À écrire » : celui à écrire', () => {
    const l = [P('a', '7', '10', H), P('b', '7', '11', 2 * H, { etat: 'envoye', cochable: false, resultat: 'reponse' }), P('c', '8', '12', H)];
    const r = fil(l, { filtre: 'reponses' }), w = fil(l, { filtre: 'aecrire' });
    return r.groupes.length === 1 && r.groupes[0].tete.id === 'b' && w.groupes.length === 2 && r.comptes.tous === 2 && r.comptes.reponses === 1 && r.comptes.envoyes === 1 && r.comptes.aecrire === 2; });
  essai('F6', 'recherche : pseudo, titre, N° exact ; vendus comptés, pas montrés', () => {
    const l = [P('a', '7', '10', H, { num: '12' }), P('b', '8', '11', H, { num: '120', pseudo: 'Zoé' }), P('v', '9', '12', H, { etat: 'indispo', cochable: false })];
    return fil(l, { q: '12' }).groupes.length === 1 && fil(l, { q: 'zoé' }).groupes[0].tete.id === 'b' && fil(l, { q: 'article 10' }).groupes.length === 1 && fil(l).vendus === 1 && fil(l).groupes.length === 2; });
  essai('F7', 'choisir une personne : UN favori, le plus récent à écrire ; exclu ou envoyé : rien', () => {
    const r = fil([P('a', '7', '10', H, { etat: 'envoye', cochable: false }), P('b', '7', '11', 2 * H), P('c', '7', '12', 3 * H), P('x', '8', '10', H, { etat: 'exclu', cochable: false })]);
    const g = r.groupes.find((y) => y.membre === '7'), x = r.groupes.find((y) => y.membre === '8');
    const s = F.basculerPersonne(g, new Set()).choix;
    return s.size === 1 && s.has('vinted:1:b') && F.basculerPersonne(g, s).choix.size === 0 && F.basculerPersonne(x, new Set()).choix.size === 0; });
  essai('F7', '15 au plus, la 16e refusée et dite', () => {
    const l = Array.from({ length: 20 }, (_, i) => P('p' + i, String(100 + i), '10', (i + 1) * 60000)), r = fil(l), t = F.toutChoisir(r.groupes);
    const s = F.basculerPersonne(r.groupes[19], t);
    return t.size === 15 && s.plein === true && s.choix.size === 15; });
  essai('F7', 'un favori programmé ne se choisit plus', () => { const r = fil([P('a', '7', '10', H)], { programmes: new Set(['a']) }); return r.groupes[0].achoisir === null && r.groupes[0].tete.fil.cle === 'programme' && r.comptes.aecrire === 0; });
  const ap = { reglages: {}, tous: [{ id: 'f', pseudo: 'x', date: new Date(T).toISOString(), secret: 'non' }] };
  const vue = { active: true, lot: 'L', prochain: T + 9, jobs: [{ etat: 'attente', notificationId: 'q' }, { etat: 'envoye', notificationId: 'f' }], auto: { reglages: { actif: true }, suivant: { n: 'f', at: T + 9 }, aVenir: 4, journal: [] } };
  essai('F8', 'la copie n\'agit pas : ni envoi, ni prochain, ni lot ; champs connus seulement', () => { const c = C.copieDe({ owner: 'o', uid: '1', apercu: ap, vue, at: T });
    return c.vue.active === false && c.vue.lot === null && !c.vue.prochain && c.vue.auto.suivant === null && c.vue.auto.aVenir === null && c.vue.jobs.length === 1 && !('secret' in c.apercu.tous[0]); });
  essai('F8', 'un autre compte VRM ou Vinted ne la lit jamais, même sous sa clé', () => { const ls = faux(); C.ecrireCopie(C.copieDe({ owner: 'o', uid: '1', apercu: ap, at: T }), ls);
    const bon = C.lireCopie('o', '1', ls); ls.setItem(C.PREFIXE + 'z:1', ls.getItem(C.PREFIXE + 'o:1'));
    return !!bon && bon.at === T && !C.lireCopie('o', '2', ls) && !C.lireCopie('z', '1', ls); });
  essai('F8', 'trois comptes au plus, celles d\'un autre vendeur partent', () => { const ls = faux(); ls.setItem(C.PREFIXE + 'autre:9', '{"at":9e15}');
    for (let i = 1; i <= 5; i++) C.ecrireCopie(C.copieDe({ owner: 'o', uid: String(i), apercu: ap, at: T + i }), ls);
    return ls.length === 3 && !!C.lireCopie('o', '5', ls) && !C.lireCopie('o', '1', ls) && !ls.getItem(C.PREFIXE + 'autre:9'); });
  dit('F8', /const wipeLocalData[\s\S]{0,900}\/\^\(vinted_\|vrm_\|cancale\)\//.test(src.app) && C.PREFIXE.startsWith('vrm_'), 'la copie part avec les données locales (préfixe vrm_)');
  const nu = src.ecran.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  dit('F9', !/fetch\(|envoyerGeste|requeteJson|deposer\(/.test(nu), 'FilFavoris.jsx n\'envoie rien et ne lit rien');
  dit('F9', /offresFavTel[\s\S]{0,900}ligneOffreVinted\(/.test(src.compta), 'les offres : les gestes du fil (`ligneOffreVinted`)');
  const cles = ['rien', 'part', 'file', 'cours', 'envoye', 'deja', 'repondu', 'offre', 'accepte', 'achete', 'pas', 'verifier', 'exclu', 'programme', 'vendu'].map((k) => 'vfi.e.' + k).concat(F.CLES_FILTRES.map((k) => 'vfi.f.' + k), ['auj', 'hier', 'semaine', 'avant', 'sans'].map((k) => 'vfi.j.' + k));
  dit('F9', src.langues.every((s) => cles.every((k) => s.includes(`"${k}"`))), 'cinq langues : chaque état, chaque filtre, chaque jour');
  return L;
}

const MUT = [
  ['F1', FIL, "ID.test(str(x.acheteurId)) ? 'm:' + x.acheteurId : 'f:' + x.id", "'m:' + (x.pseudo || x.acheteurId)"],
  ['F1', FIL, "const k = x.itemId || 'f:' + x.id, d = m.get(k);", "const k = x.id, d = m.get(k);"],
  ['F2', FIL, "groupes.sort((a, b) => recent(a, b) || (a.cle < b.cle ? -1 : 1));", ''],
  ['F3', FIL, "achats.has(str(x.itemId) + ':' + str(x.acheteurId))", "[...achats].some((k) => k.startsWith(str(x.itemId) + ':'))"],
  ['F3', FIL, "if (x.resultat === 'reponse') return { cle: 'repondu', at: 0 };", "if (x.etat === 'envoye') return { cle: 'repondu', at: 0 };"],
  ['F4', FIL, "str(suivant.n) === str(x.id) && ", ''],
  ['F4', FIL, "&& Number(suivant.at) > maintenant ? { cle: 'part', at: Number(suivant.at) }", "? { cle: 'part', at: Number(suivant.at) }"],
  ['F5', FIL, "RANG[x.fil.cle] > RANG[d.fil.cle] || (RANG[x.fil.cle] === RANG[d.fil.cle] && recent(x, d) < 0)", 'recent(x, d) < 0'],
  ['F6', FIL, 'articles.find((x) => F(x) && trouve(x))', 'articles.some((x) => F(x) && trouve(x)) ? articles[0] : null'],
  ['F6', FIL, "|| str(x.num).toLowerCase() === cherche", "|| str(x.num).toLowerCase().includes(cherche)"],
  ['F7', FIL, 'if (s.size >= max) return { choix: s, plein: true };', ''],
  ['F7', FIL, "if (!g.achoisir) return { choix: s, plein: false };", "if (!g.achoisir) { s.add(g.tete.cle); return { choix: s, plein: false }; }"],
  ['F8', COPIE, 'suivant: null } : null', 'suivant: a.suivant } : null'],
  ['F8', COPIE, "c.owner === owner && ", ''],
  ['F8', COPIE, 'i >= MAX_COMPTES - 1 || !d.at', 'false'],
];
let nImp = 0;
async function charger(src) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-fil-')); const m = [];
  for (const [f, t] of [[FIL, src.fil], [COPIE, src.copie]]) { const p = path.join(d, `m${nImp++}.mjs`); fs.writeFileSync(p, t.replace("from './favorisMessages.js'", `from '${pathToFileURL(path.join(R, 'src/messages/favorisMessages.js')).href}'`)); m.push(await import(pathToFileURL(p).href)); }
  fs.rmSync(d, { recursive: true, force: true }); return m;
}
(async () => {
  const src = { fil: lire(FIL), copie: lire(COPIE), ecran: lire(ECRAN), app: lire('src/App.jsx'), compta: lire('src/ecrans/Comptabilite.jsx'), langues: ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/messagesFavoris.js`)) };
  const [F, C] = await charger(src); let ko = 0;
  for (const x of controler(F, C, src)) { if (!x.bon) ko++; console.log(`  ${x.bon ? '✅' : '❌'} ${x.cle} ${x.quoi}`); }
  if (process.argv.includes('--mutation')) for (const [cle, f, a, b] of MUT) {
    const k = f === FIL ? 'fil' : 'copie'; if (!src[k].includes(a)) { ko++; console.log(`  ❌ mutation ${cle} : texte introuvable (${a.slice(0, 50)})`); continue; }
    const [F2, C2] = await charger({ ...src, [k]: src[k].replace(a, () => b) }); const r = controler(F2, C2, src).some((x) => x.cle === cle && !x.bon);
    if (!r) ko++; console.log(`  ${r ? '✅' : '❌'} mutation ${cle} ${r ? 'rougit' : 'passe inaperçue'} · ${a.slice(0, 60)}`);
  }
  console.log(ko ? `\n${ko} rouge(s).` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();
