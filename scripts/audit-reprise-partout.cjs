#!/usr/bin/env node
// ── audit-reprise-partout — TOUTES LES FEUILLES ET TOUS LES PARCOURS REVIENNENT APRÈS UN RECHARGEMENT (15 déc.) ───────────
// Julien : « Si l'application se recharge, ça doit plutôt la rouvrir là où elle a quitté… si on est en train de republier,
// ça doit remettre ici. Un peu comme pour tous les cas. »
// Exécute la VRAIE règle (src/reprise/feuilles.js) sur des stockages INVENTÉS, puis lit le câblage (commentaires retirés).
//   P1 chaque feuille de l'inventaire est dans la liste blanche ; son identité ne garde QUE ses champs (ni titre, ni prix,
//      ni montant, ni code de retrait, ni texte) ; aucun champ n'accepte une phrase ;
//   P2 le LIEU : une feuille notée dans une instance (Colis sous Ventes) n'est pas consommée par une autre (Colis sous Achats) ;
//   P3 « Compléter » ne garde jamais `lot` (la règle en lot ne repart pas seule) ; la sélection d'annonces est par compte:id ;
//   P4 30 min, une fois par chargement, un lien `?tab=` gagne : la règle d'hier vaut pour chaque nouvelle feuille ;
//   C1 câblage : chaque feuille est notée ET rouverte dans SON écran (`useFeuilleEtat('<nom>'` ou les deux crochets) ;
//   C2 aucun rejeu : les ouvreurs ne déposent, n'envoient, ne suppriment rien (pas d'`envoyerGeste`, `envoyerSerie`,
//      `republierAgir`, `ouvrirPanneau`, `lancerActionSel` dans un ouvreur).
//   node scripts/audit-reprise-partout.cjs [--mutation=accepte|lot|titre|cablage|rejeu|lien]
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && !c ? ' — ' + JSON.stringify(d) : '')); };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
class Stock { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } key(i) { return [...this.m.keys()][i]; } get length() { return this.m.size; } }

// L'INVENTAIRE : chaque feuille / parcours repris, son fichier, une identité d'exemple (inventée).
const INVENTAIRE = {
  'repub-main': ['ecrans/Comptabilite.jsx', { uid: '111', id: '9210' }],
  'publier-main': ['ecrans/Comptabilite.jsx', { id: 'f_1' }],
  fiche: ['App.jsx', { num: '127' }],
  publier: ['App.jsx', { num: '127', site: 'ebay' }],
  'prix-partout': ['App.jsx', { num: '127' }],
  calculette: ['App.jsx', {}],
  'stats-achats': ['App.jsx', {}],
  'publier-partout': ['App.jsx', { nums: '127,B12' }],
  studio: ['App.jsx', { num: '127' }],
  seance: ['App.jsx', {}],
  'atelier-vente': ['App.jsx', { mode: 'publier' }],
  'en-attente': ['App.jsx', {}],
  sneakers: ['App.jsx', { vue: 'masse' }],
  completer: ['App.jsx', { sujet: 'relier-serie', genre: 'vente' }],
  conversation: ['ecrans/Comptabilite.jsx', { lieu: 'messages', uid: '111', conv: '5551234' }],
  scanner: ['ecrans/Comptabilite.jsx', { lieu: 'bordereaux.ventes', mode: 'envoi' }],
  'saisie-prix': ['ecrans/Comptabilite.jsx', { lieu: 'annonces' }],
  'relier-serie': ['ecrans/Comptabilite.jsx', { lieu: 'completer', genre: 'vente', cur: 'v:778899' }],
  'relier-achats': ['ecrans/Comptabilite.jsx', { lieu: 'achats', cur: '778899' }],
  'relier-glisser': ['ecrans/Comptabilite.jsx', { lieu: 'achats', achat: '778899', cible: 'a:9210' }],
  'studio-photo': ['ecrans/Comptabilite.jsx', { lieu: 'annonces' }],
  'colis-preparer': ['ecrans/Comptabilite.jsx', { lieu: 'bordereaux.ventes' }],
  'colis-depot': ['ecrans/Comptabilite.jsx', { lieu: 'bordereaux.ventes' }],
  'annonces-action': ['ecrans/Comptabilite.jsx', { k: 'modifier', ids: '111:9210,222:9301' }],
  reglages: ['ecrans/Reglages.jsx', { cat: 'compte', sous: 'langue' }],
  'stock-fiche': ['ecrans/Stock.jsx', { cle: '127' }],
  'stock-placer': ['ecrans/Stock.jsx', { m: 'mabc', i: '3' }],
  'stock-inventaire': ['ecrans/Stock.jsx', {}],
  organisation: ['operations/Operations.jsx', { section: 'lots' }],
  favoris: ['favorisPilote/PiloteFavoris.jsx', { uid: '111', cmd: 'cmd_dist_abcdefgh12' }],
  'argent-vue': ['natif/ecrans/ArgentMois.jsx', { v: 'annee' }],
  'facture-pas-a-pas': ['ecrans/Compta.jsx', {}],
};

const MUTATIONS = {
  accepte: ['feuilles.js', "  if (typeof accepte === 'function') {", "  if (false) {"],
  lot: ['feuilles.js', "genre: [false, enumere('vente', 'annonce')], num: [false, RE_NUM] },", "genre: [false, enumere('vente', 'annonce')], num: [false, RE_NUM], lot: [false, /^(true|false)$/] },"],
  titre: ['feuilles.js', "conversation: { lieu: LIEU, uid: [true, RE_COMPTE], conv: [true, RE_CONV] },", "conversation: { lieu: LIEU, uid: [true, RE_COMPTE], conv: [true, RE_CONV], texte: [false, /^[\\s\\S]{1,500}$/] },"],
  lien: ['feuilles.js', 'instant = deps.lien ? {} : lireCarte(o);', 'instant = lireCarte(o);'],
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reprise-partout-'));
fs.mkdirSync(path.join(tmp, 'reprise'));
fs.copyFileSync(path.join(SRC, 'parcoursQuotidien.js'), path.join(tmp, 'parcoursQuotidien.js'));
{
  let s = fs.readFileSync(path.join(SRC, 'reprise', 'feuilles.js'), 'utf8');
  const m = MUTATIONS[MUT];
  if (m) { if (!s.includes(m[1])) { console.log('mutation introuvable : ' + MUT); process.exit(2); } s = s.replace(m[1], m[2]); }
  fs.writeFileSync(path.join(tmp, 'reprise', 'feuilles.js'), s);
}
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');

(async () => {
  const F = await import(pathToFileURL(path.join(tmp, 'reprise', 'feuilles.js')).href);
  const T = 1_800_000_000_000;
  // P1
  const manquent = Object.keys(INVENTAIRE).filter((n) => !F.FEUILLES_REPRENABLES[n]);
  dit(!manquent.length, `P1 les ${Object.keys(INVENTAIRE).length} feuilles de l’inventaire sont dans la liste blanche`, manquent);
  const sales = { titre: 'Nike Air Max 90', prix: 79, montant: '52,00', code: '123456', texte: 'Bonjour, toujours dispo ?', photo: 'https://x/y.jpg', lot: true };
  const fautes = [];
  for (const [nom, [, ex]] of Object.entries(INVENTAIRE)) {
    const id = F.identiteFeuille(nom, { ...ex, ...sales });
    if (!id || JSON.stringify(id) !== JSON.stringify(F.identiteFeuille(nom, ex))) fautes.push(nom);
    else if (Object.keys(id).some((k) => k in sales)) fautes.push(nom + ':' + Object.keys(id).join(','));
  }
  dit(!fautes.length, 'P1 chaque identité ne garde QUE ses champs (ni titre, prix, montant, code, texte, photo, lot)', fautes);
  const phrase = 'Nike Air Max 90 blanc taille 42';
  const ouvertes = [];
  for (const [nom, champs] of Object.entries(F.FEUILLES_REPRENABLES)) for (const [k, [, re]] of Object.entries(champs)) if (re.test(phrase) || re.test('52,00 €') || re.test('a'.repeat(300))) ouvertes.push(nom + '.' + k);
  dit(!ouvertes.length, 'P1 aucun champ n’accepte une phrase, un montant ou un texte long', ouvertes);
  // P2 le lieu
  const ss = new Stock(), ls = new Stock();
  globalThis.sessionStorage = ss; globalThis.localStorage = ls;
  F.poserRepriseDeps({ owner: () => 'u1', pret: (f) => { f(); return () => {}; }, lien: false });
  F._oublierInstantane();
  F.noterFeuille('scanner', { lieu: 'bordereaux.ventes', mode: 'envoi' });
  F._oublierInstantane();
  const autre = F.prendreFeuille('scanner', (p) => p.lieu === 'bordereaux.achats');
  const bon = F.prendreFeuille('scanner', (p) => p.lieu === 'bordereaux.ventes');
  dit(autre === null && bon && bon.p.mode === 'envoi', 'P2 Colis sous Achats ne prend pas le scanner de Colis sous Ventes ; Colis sous Ventes le reprend', { autre, bon });
  dit(F.prendreFeuille('scanner', () => true) === null, 'P2 une fois par chargement, même par une autre instance');
  // P3
  dit(!('lot' in (F.identiteFeuille('completer', { sujet: 'mini', lot: true }) || { lot: 1 })), 'P3 « Compléter » ne garde jamais `lot`');
  dit(F.identiteFeuille('annonces-action', { k: 'modifier', ids: '9210,9301' }) === null && !!F.identiteFeuille('annonces-action', { k: 'modifier', ids: '111:9210' }) && F.identiteFeuille('annonces-action', { k: 'supprimer', ids: '111:9210' }) === null,
    'P3 une sélection d’annonces : compte:id seulement, et seulement modifier / baisser / mini (jamais supprimer)');
  // P4 la règle d'hier vaut pour les nouvelles feuilles
  const c = F.noterFeuilleDans({}, 'conversation', INVENTAIRE.conversation[1], T);
  dit(!!F.carteFeuilles(c, T + 29 * 60000).conversation && !F.carteFeuilles(c, T + 31 * 60000).conversation, 'P4 30 min au plus');
  F._oublierInstantane(); F.poserRepriseDeps({ lien: true }); F.noterFeuille('calculette', {}); F._oublierInstantane();
  dit(F.prendreFeuille('calculette') === null, 'P4 un lien `?tab=` au chargement ⇒ rien n’est repris');
  F.poserRepriseDeps({ lien: false }); F._oublierInstantane();
  dit(!!F.prendreFeuille('calculette'), 'P4 sans lien : la calculette revient');
  // C1 le câblage
  const lus = new Map();
  const lire = (f) => { if (!lus.has(f)) { let s = sansCom(fs.readFileSync(path.join(SRC, f), 'utf8')); if (MUT === 'cablage' && f === 'ecrans/Comptabilite.jsx') s = s.replace(/useFeuilleEtat\('scanner'/, "useFeuilleEtat_('scanner'"); if (MUT === 'rejeu' && f === 'ecrans/Comptabilite.jsx') s = s.replace("if (p.k === 'mini') { setMiniSel(choisies); return true; }", "if (p.k === 'mini') { lancerActionSel('mini', choisies); return true; }"); lus.set(f, s); } return lus.get(f); };
  const pasCables = [];
  for (const [nom, [f]] of Object.entries(INVENTAIRE)) {
    const s = lire(f); const n = nom.replace(/[-]/g, '\\-');
    const ok = new RegExp(`useFeuilleEtat\\('${n}'`).test(s) || (new RegExp(`useFeuilleReprise\\('${n}'`).test(s) && new RegExp(`useReprendreFeuille\\('${n}'`).test(s));
    if (!ok) pasCables.push(nom + ' (' + f + ')');
  }
  dit(!pasCables.length, 'C1 chaque feuille est notée ET rouverte dans SON écran', pasCables);
  // C2 aucun rejeu : le corps de chaque ouvreur `useFeuilleEtat('…', …, (p) => { … })`.
  const rejeux = [];
  for (const f of new Set(Object.values(INVENTAIRE).map((x) => x[0]))) {
    const s = lire(f); let i = 0;
    while ((i = s.indexOf('useFeuilleEtat(', i)) >= 0) {
      let j = i + 15, prof = 1; while (j < s.length && prof) { const ch = s[j]; if (ch === '(') prof++; else if (ch === ')') prof--; j++; }
      const corps = s.slice(i, j);
      if (/envoyerGeste|envoyerSerie|republierAgir|ouvrirPanneau|lancerActionSel|deposer\(|supprimer\w*\(|fetch\(/.test(corps)) rejeux.push(f + ':' + corps.slice(0, 50));
      i = j;
    }
  }
  dit(!rejeux.length, 'C2 aucun ouvreur ne dépose, n’envoie, ne supprime ni n’ouvre le panneau de l’extension (rien n’est rejoué)', rejeux);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ko ? `\n❌ audit-reprise-partout : ${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\n✅ audit-reprise-partout : tout est vert');
  process.exit(ko ? 1 : 0);
})();
