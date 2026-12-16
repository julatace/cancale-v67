#!/usr/bin/env node
// ── audit-reprise-rechargement — LA FEUILLE ET L'ACTION REVIENNENT APRÈS UN RECHARGEMENT (14 déc.) ─────────────────────
// Julien : « quand l'application recharge, je veux retourner au même endroit ou voir l'action en cours […] j'ai tout perdu ».
// Exécute la VRAIE règle (src/reprise/feuilles.js, src/reprise/actions.js) sur des stockages INVENTÉS, puis lit le câblage
// (commentaires retirés). Ce qu'il exige :
//   F1 une feuille n'est notée que par une identité de la liste blanche (jamais un titre, un prix, une photo) ;
//   F2 30 min au plus, PAR VENDEUR ; une entrée « du futur » ou périmée ⇒ rien ;
//   F3 un lien `?tab=` au chargement ⇒ aucune feuille reprise ; une feuille ne revient qu'UNE fois par chargement ;
//   F4 l'étape reprise n'est jamais avant une étape PROUVÉE ;
//   F5 sessionStorage ET localStorage : la plus récente gagne ; un stockage qui lève n'empêche rien ;
//   A1 une action notée : commande `cmd_dist_*` ou geste de la page, rien d'autre ;
//   A2 l'état dit vient de la commande RELUE (fait / refusé + raison / en cours / pas su) ; un geste de la page ⇒ « interrompu » ;
//   C1 câblage : App pose les dépendances (vendeur, `onCloudReady`, `lienRecu`), monte <RepriseActions/>, note fiche et publier ;
//      Annonces note et rouvre « Republier à la main » ; la feuille reprend SON étape ; rien dans src/reprise/ ne dépose ni
//      n'envoie (aucun rejeu).
//   node scripts/audit-reprise-rechargement.cjs [--mutation=NOM]
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && !c ? ' — ' + JSON.stringify(d) : '')); };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
class Stock { constructor(casse = false) { this.m = new Map(); this.casse = casse; } getItem(k) { if (this.casse) throw new Error('bloqué'); return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { if (this.casse) throw new Error('bloqué'); this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } key(i) { return [...this.m.keys()][i]; } get length() { return this.m.size; } }

// Une copie du dossier (et de parcoursQuotidien.js) dans un dossier temporaire, avec la mutation demandée.
const MUTATIONS = {
  titre: ['feuilles.js', "'repub-main': { uid: [true, RE_COMPTE], id: [true, RE_ID_VINTED], file: [false, RE_FILE] },", "'repub-main': { uid: [true, RE_COMPTE], id: [true, RE_ID_VINTED], file: [false, RE_FILE], titre: [false, /^.{1,200}$/] },"],
  duree: ['feuilles.js', 'export const DUREE_FEUILLE_MS = 30 * 60000;', 'export const DUREE_FEUILLE_MS = 30 * 86400000;'],
  lien: ['feuilles.js', 'instant = deps.lien ? {} : lireCarte(o);', 'instant = lireCarte(o);'],
  deuxfois: ['feuilles.js', '  if (pris.has(nom)) return null;\n', ''],
  attente: ['feuilles.js', 'return att && r[nom] && !r[nom].e && memeIdentite(r[nom].p, att.id) ? etapeDans(r, nom, att.id, att.e) : r;', 'return r;'],
  plancher: ['feuilles.js', 'const i = l.indexOf(plancher === undefined ? initiale : plancher);', 'const i = l.indexOf(initiale);'],
  remonte: ['feuilles.js', "  if (!pris.has(nom)) return null;\n  const x = instant && instant[nom]; const id", "  if (etapesPrises.has(nom) || !pris.has(nom)) return null;\n  const x = instant && instant[nom]; const id"],
  arriere: ['feuilles.js', 'return i >= 0 && l.indexOf(notee) < i ? initiale : notee;', 'return notee;'],
  invente: ['actions.js', "    case 'pris': return { etat: 'encours' };", "    case 'pris': return { etat: 'fait' };"],
  geste: ['actions.js', "if (entree.k === 'geste') return { etat: 'passu', interrompu: true };", "if (entree.k === 'geste') return { etat: 'encours' };"],
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reprise-'));
fs.mkdirSync(path.join(tmp, 'reprise'));
fs.copyFileSync(path.join(SRC, 'parcoursQuotidien.js'), path.join(tmp, 'parcoursQuotidien.js'));
for (const f of ['feuilles.js', 'actions.js']) {
  let s = fs.readFileSync(path.join(SRC, 'reprise', f), 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === f) { if (!s.includes(m[1])) { console.log('mutation introuvable : ' + MUT); process.exit(2); } s = s.replace(m[1], m[2]); }
  fs.writeFileSync(path.join(tmp, 'reprise', f), s);
}
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');

(async () => {
  const F = await import(pathToFileURL(path.join(tmp, 'reprise', 'feuilles.js')).href);
  const A = await import(pathToFileURL(path.join(tmp, 'reprise', 'actions.js')).href);
  const T = 1_800_000_000_000;
  // F1
  dit(JSON.stringify(F.identiteFeuille('repub-main', { uid: '111', id: '9210', titre: 'Nike Air Max', prix: 79, photo: 'x' })) === '{"uid":"111","id":"9210"}', 'F1 « Republier à la main » : seulement le compte et l’annonce (ni titre, ni prix, ni photo)');
  dit(F.identiteFeuille('repub-main', { uid: '111' }) === null && F.identiteFeuille('repub-main', { uid: 'abc', id: '9210' }) === null, 'F1 une identité incomplète ou d’une autre forme ⇒ rien');
  dit(F.identiteFeuille('inconnue', { id: '1' }) === null, 'F1 une feuille hors de la liste blanche ⇒ rien');
  // F2
  let c = F.noterFeuilleDans({}, 'fiche', { num: '127' }, T);
  dit(!!F.carteFeuilles(c, T + 29 * 60000).fiche && !F.carteFeuilles(c, T + 31 * 60000).fiche, 'F2 30 min au plus');
  dit(!F.carteFeuilles(c, T - 5 * 60000).fiche, 'F2 une entrée « du futur » ⇒ rien');
  // F5 + colle
  const ss = new Stock(), lsx = new Stock();
  globalThis.sessionStorage = ss; globalThis.localStorage = lsx;
  let owner = 'u1', lien = false;
  F.poserRepriseDeps({ owner: () => owner, pret: (f) => { f(); return () => {}; }, get lien() { return lien; } });
  F.noterFeuille('repub-main', { uid: '111', id: '9210' });
  F.noterEtapeFeuille('repub-main', { uid: '111', id: '9210' }, 'supprimer');
  const cles = [...lsx.m.keys()];
  dit(cles.length === 1 && /^vrm_parcours:u1:feuilles$/.test(cles[0]) && ss.m.size === 1, 'F5 rangé dans les DEUX mémoires, sous la clé du vendeur', cles);
  dit(!/Nike|titre|prix|photo/.test(lsx.m.get(cles[0])), 'F1 rien de lourd dans la mémoire', lsx.m.get(cles[0]));
  // Nouveau « chargement »
  F._oublierInstantane();
  const x = F.prendreFeuille('repub-main');
  dit(x && x.p.id === '9210' && x.e === 'supprimer', 'F3 au chargement suivant : la feuille et son étape', x);
  dit(F.prendreFeuille('repub-main') === null, 'F3 une seule fois par chargement');
  // 15 déc. : la feuille REMONTÉE dans le même chargement (file rebâtie, suivi relu) relit SON étape — celle où elle est
  // maintenant ; une autre identité n'en reçoit jamais.
  const eA = F.prendreEtape('repub-main', { uid: '111', id: '9210' }), e2 = F.prendreEtape('repub-main', { uid: '111', id: '9210' });
  F.noterEtapeFeuille('repub-main', { uid: '111', id: '9210' }, 'creer');
  const e3 = F.prendreEtape('repub-main', { uid: '111', id: '9210' }), eAutre = F.prendreEtape('repub-main', { uid: '111', id: '9299' });
  dit(eA === 'supprimer' && e2 === 'supprimer' && e3 === 'creer' && eAutre === null, 'F3 l’étape aussi : relue à chaque montée de la MÊME feuille, la dernière notée ; jamais pour une autre', { eA, e2, e3, eAutre });
  // 15 déc. : l'article suivant de la file note son étape AVANT que l'écran note l'article ⇒ l'étape n'est pas perdue.
  F.noterEtapeFeuille('repub-main', { uid: '111', id: '9220' }, 'photos');
  F.noterFeuille('repub-main', { uid: '111', id: '9220', file: '111:9210,111:9220' });
  F._oublierInstantane(); const xs = F.prendreFeuille('repub-main');
  dit(xs && xs.p.id === '9220' && xs.e === 'photos', 'F3 l’étape notée par l’article avant que l’écran le note : gardée au rechargement', xs);
  F._oublierInstantane(); owner = 'u2';
  dit(F.prendreFeuille('repub-main') === null, 'F2 un autre vendeur ne la lit pas');
  owner = 'u1'; F._oublierInstantane(); lien = true;
  F.poserRepriseDeps({ lien: true });
  dit(F.prendreFeuille('repub-main') === null, 'F3 un lien `?tab=` au chargement ⇒ aucune feuille reprise');
  F.poserRepriseDeps({ lien: false }); F._oublierInstantane();
  F.oublierFeuille('repub-main'); F._oublierInstantane();
  dit(F.prendreFeuille('repub-main') === null, 'F3 fermée ⇒ oubliée');
  // F5 la plus récente gagne, un stockage cassé n'empêche rien
  const a = F.noterFeuilleDans({}, 'fiche', { num: '12' }, T), b = F.noterFeuilleDans({}, 'fiche', { num: '13' }, T + 1000);
  dit(F.fusionFeuilles(a, b, T + 2000).fiche.p.num === '13', 'F5 la plus récente des deux mémoires gagne');
  globalThis.sessionStorage = new Stock(true); F._oublierInstantane();
  let jete = false; try { F.noterFeuille('fiche', { num: '44' }); F._oublierInstantane(); var y = F.prendreFeuille('fiche'); } catch (_) { jete = true; }
  dit(!jete && y && y.p.num === '44', 'F5 une mémoire bloquée (navigation privée) : rien ne lève, l’autre sert', { jete, y });
  globalThis.sessionStorage = ss;
  // F4
  const l = ['photos', 'supprimer', 'creer', 'fini'];
  dit(F.etapeAReprendre('supprimer', 'photos', l) === 'supprimer' && F.etapeAReprendre('photos', 'creer', l) === 'creer' && F.etapeAReprendre('autre', 'photos', l) === 'photos', 'F4 l’étape notée, jamais avant une étape prouvée, jamais une étape inconnue');
  // F4 plancher : « Créer » n'est qu'une supposition (photos faites) ; ce qui est PROUVÉ est le plancher.
  dit(F.etapeAReprendre('photos', 'creer', l, 'photos') === 'photos' && F.etapeAReprendre('supprimer', 'creer', l, 'photos') === 'supprimer' && F.etapeAReprendre('creer', 'fini', l, 'fini') === 'fini' && F.etapeAReprendre('fini', 'creer', l, 'photos') === 'fini', 'F4 avec un plancher prouvé : l’étape notée revient (« Photos », « Supprimer »), jamais avant « Fini » prouvé');
  // A1
  dit(!!A.entreeAction({ k: 'cmd', id: 'cmd_dist_abcdefgh12', g: 'republier', s: 'vinted', n: '127', at: T }, T) && !A.entreeAction({ k: 'cmd', id: 'x', g: 'republier', at: T }, T) && !A.entreeAction({ k: 'autre', id: 'cmd_dist_abcdefgh12', g: 'a', at: T }, T), 'A1 seulement une commande de la file ou un geste de la page');
  dit(A.listeActions([{ k: 'cmd', id: 'cmd_dist_abcdefgh12', g: 'republier', at: T - 31 * 60000 }], T).length === 0, 'A1 30 min au plus');
  const e1 = { k: 'cmd', id: 'cmd_dist_abcdefgh12', g: 'republier', at: T };
  // A2
  dit(A.etatReprise(e1, undefined).etat === 'lecture' && A.etatReprise(e1, null).etat === 'passu' && A.etatReprise(e1, { absente: true }).etat === 'passu', 'A2 pas encore relue ⇒ « je relis » ; lecture ratée ou absente ⇒ « pas su »');
  dit(A.etatReprise(e1, { etat: 'pris' }).etat === 'encours' && A.etatReprise(e1, { etat: 'attente' }).etat === 'attente' && A.etatReprise(e1, { etat: 'fait' }).etat === 'fait', 'A2 en cours / en file / fait : ce que dit la commande relue');
  const r = A.etatReprise(e1, { etat: 'refuse', raison: 'Captcha sur Vinted' });
  dit(r.etat === 'refuse' && r.raison === 'Captcha sur Vinted' && A.etatReprise(e1, { etat: 'incertain' }).etat === 'passu', 'A2 refusé + SA raison ; pas sûr ⇒ « pas su »');
  dit(A.etatReprise({ k: 'geste', id: 'g1-1800000000000', g: 'colis.imprimer', at: T }, undefined).interrompu === true, 'A2 un geste de la page ⇒ « interrompu, rien relancé »');
  dit(A.repriseFinie([{ etat: 'fait' }, { etat: 'refuse' }]) && !A.repriseFinie([{ etat: 'fait' }, { etat: 'encours' }]), 'A2 l’île reste tant qu’une action est en cours');
  // C1 câblage
  const app = sansCom(fs.readFileSync(path.join(SRC, 'App.jsx'), 'utf8'));
  dit(/poserRepriseDeps\(\{[^\n]*onCloudReady\(f\)[^\n]*lienRecu\(window\.location\.search\)/.test(app), 'C1 App : vendeur, `onCloudReady` (§5) et lien reçu posés');
  dit(/ecouterActions\(abonnerGestesAcc\)/.test(app) && /<RepriseActions\/>/.test(app), 'C1 App : les actions écoutées, l’île reprise montée');
  dit(/useFeuilleReprise\('fiche'/.test(app) && /useReprendreFeuille\('fiche'/.test(app) && /useFeuilleReprise\('publier'/.test(app) && /useReprendreFeuille\('publier'/.test(app), 'C1 App : la fiche et « Publier ailleurs » notées et rouvertes');
  const ann = sansCom(fs.readFileSync(path.join(SRC, 'ecrans', 'Comptabilite.jsx'), 'utf8'));
  dit(/useFeuilleReprise\('repub-main'/.test(ann) && /useReprendreFeuille\('repub-main'/.test(ann) && /useReprendreFeuille\('publier-main'/.test(ann), 'C1 Annonces : « Republier à la main » et « Publier à la main » notées et rouvertes');
  const rep = sansCom(fs.readFileSync(path.join(SRC, 'ecrans', 'Republier.jsx'), 'utf8'));
  dit(/useEtapeReprise\('repub-main'/.test(rep), 'C1 la feuille reprend SON étape');
  const dossier = fs.readdirSync(path.join(SRC, 'reprise')).map((f) => sansCom(fs.readFileSync(path.join(SRC, 'reprise', f), 'utf8'))).join('\n');
  dit(!/envoyerGeste|deposer|republierDansApp|envoyerSerie|fetch\(|method:\s*'POST'/.test(dossier), 'C1 rien dans src/reprise/ ne dépose, n’envoie ni n’écrit en base (aucun rejeu)');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ko ? `\n❌ audit-reprise-rechargement : ${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\n✅ audit-reprise-rechargement : tout est vert');
  process.exit(ko ? 1 : 0);
})();
