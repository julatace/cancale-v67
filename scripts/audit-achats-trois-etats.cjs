#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — ACHATS EN TROIS ÉTATS (10 déc. 2026). Julien : « je veux un achat finalisé, achat en cours et achat annulé. Ce n'est
//  pas encore le cas, il y a des achats annulés dans les achats à retirer ».
//  EXÉCUTE la vraie règle : src/achats/troisEtats.js, `achatAnnule` (src/registres.js), `finDeCommandeAchat`
//  (api/_lib/suivi-colis.js), `categorieAchat` (src/achatsColis.js) et le VRAI `etapeAchat` / `isAtRelayStatus` d'App.jsx (vm).
//  Achats INVENTÉS aux formes mesurées sur sa base (lecture seule, projections : `status`, `transaction_user_status`) :
//    R1 50 achats IDENTIQUES (même titre, taille, photo) au même point relais ; UN annulé (« Canceled. Refund processed. »,
//       `failed` — la forme anglaise mesurée) porte un colis « disponible » et SON code ⇒ il est dans Annulés, son colis n'est
//       JAMAIS à retirer ; les 49 autres restent à retirer (aucune ressemblance ne les entraîne) ;
//    R2 annulé par SON n° seulement (le bloc « Annulés et retours ») alors que SA ligne dit encore « au point relais » ⇒ Annulés ;
//    R3 un colis SANS identité au même point reste à retirer (jamais caché) ; un colis « à vérifier » reste dit, jamais compté
//       « à retirer », et compte dans En cours ;
//    R4 chaque achat dans UNE case, la somme des trois = le total ; arrivé ⇒ Finalisés ; litige ⇒ En cours ; à renvoyer ⇒ Annulés ;
//       un autre site porte SA case ;
//    R5 la reconnaissance d'un annulé : anglais, champ machine `failed`, outil d'achat ; jamais « finalisée » ni « livrée » ;
//    R6 la fin d'un colis : une commande annulée le fait sortir (« reparti »), même quand la phrase dit « au point relais » ;
//    R7 la case par défaut : « En cours », ou SON dernier choix ; une valeur illisible ⇒ « En cours » ;
//    R9 (après-midi) QUATRE cases : retour par SON n° ⇒ Retours et litiges (le retour prime), annulé arrivé au point ⇒ Annulés,
//       un litige seul au point reste à retirer (une fois), un retour remboursé reste un retour, aucun achat dans deux cases ;
//    B  le branchement : la case de départ ne dépend d'AUCUN nombre (plus de saut), la vitrine partage par `troisCases`,
//       Achats donne l'annulation à la fin du colis et retire les annulés du point relais.
//  `node scripts/audit-achats-trois-etats.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());

function appVm(nr) {
  const parser = require('@babel/parser');
  const app = require('./_source-app.cjs').sourceApp(RACINE);
  const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const code = {};
  for (const n of ast.program.body) {
    if (n.type === 'FunctionDeclaration' && ['etapeAchat', 'phaseAchat'].includes(n.id && n.id.name)) code[n.id.name] = app.slice(n.start, n.end);
    if (n.type === 'VariableDeclaration') for (const dd of n.declarations) if (dd.id && ['isAtRelayStatus', 'tusDe'].includes(dd.id.name)) code[dd.id.name] = 'const ' + app.slice(dd.start, dd.end) + ';';
  }
  const ctx = vm.createContext({ C: { muted: 'm', warn: 'w', danger: 'd', accent: 'a', blue: 'b' }, etatColisNonRetire: nr.etatColisNonRetire, ACHAT_A_RENVOYER: /retour\s*initi|retour\s+en\s+cours|retour\s+demand/i });
  vm.runInContext(Object.values(code).join('\n') + '\nthis.etapeAchat = etapeAchat; this.phaseAchat = phaseAchat; this.isAtRelayStatus = isAtRelayStatus;', ctx);
  return ctx;
}

async function main() {
  let T, REG, SC, AC, NR;
  try { T = await imp('src/achats/troisEtats.js'); } catch (e) { dit(false, 'le module src/achats/troisEtats.js se charge', e.message); return; }
  REG = await imp('src/registres.js'); SC = await imp('api/_lib/suivi-colis.js'); AC = await imp('src/achatsColis.js'); NR = await imp('api/_lib/colis-non-retire.js');
  let A; try { A = appVm(NR); } catch (e) { dit(false, 'etapeAchat d’App.jsx s’exécute', e.message); return; }

  const RELAIS = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
  const FINAL = "Transaction finalisée - L'acheteur a validé la commande";
  const ANG = 'Canceled. Refund processed.';
  const achat = (tx, status, tus) => ({ transaction_id: tx, title: 'Nike Air Max 90 · 42', status, transaction_user_status: tus, photo: { url: 'https://exemple.invalid/meme.jpg' } });
  // La ligne d'achat telle que l'écran la fabrique : SON étape (le vrai `etapeAchat`), SA catégorie.
  const ligne = (o, tk = null) => { const e = A.etapeAchat(o, tk, {}); return { cle: String(o.transaction_id), titre: o.title, statut: AC.categorieAchat(e), etape: e }; };
  const tuile = (l) => ({ cle: l.cle, site: 'vinted', cat: l.statut === 'route' ? 'route' : l.statut === 'retirer' ? 'confirmer' : 'autre', titre: l.titre, ligne: l });
  const dispo = { status: 'available', code: '482913' };

  // ── R1 ──
  {
    const os_ = []; for (let i = 0; i < 50; i++) os_.push(i === 23 ? achat(9100023, ANG, 'failed') : achat(9100000 + i, RELAIS, 'needs_action'));
    const lignes = os_.map((o) => ligne(o, dispo));
    const colis = os_.map((o, i) => ({ cle: 'c' + i, tx: String(o.transaction_id), compte: true, code: '48291' + (i % 10), titre: o.title }));
    const P = T.troisCases({ tuiles: lignes.map(tuile), colis, annulesTx: new Set() });
    const ann = lignes[23];
    dit(ann.statut === 'annule', 'R1 l’achat « Canceled. Refund processed. » (failed) est « annulé » par SA ligne, même avec un colis « disponible »', ann);
    dit(P.annules.length === 1 && P.annules[0].cle === '9100023', 'R1 il est dans Annulés, seul', P.annules.map((t) => t.cle));
    dit(!P.retirer.some((c) => c.tx === '9100023') && !P.verif.some((c) => c.tx === '9100023'), 'R1 son colis n’est JAMAIS à retirer (ni à vérifier)', P.retirer.map((c) => c.tx));
    dit(P.retirer.length === 49 && P.n.cours === 49, 'R1 les 49 autres paires identiques restent à retirer (aucune ressemblance)', { r: P.retirer.length, n: P.n });
    dit(P.total === 50 && P.n.cours + P.n.finalises + P.n.annules + P.n.retours === 50, 'R1 la somme des quatre cases = les 50 achats', P.n);
    dit(!P.cours.some((t) => t.cle === '9100023'), 'R1 l’annulé n’est pas dans En cours', P.cours.map((t) => t.cle));
  }
  // ── R2 ──
  {
    const o = achat(9200001, RELAIS, 'needs_action'), l = ligne(o, dispo);
    dit(l.statut === 'retirer', 'R2 (prémisse) la ligne seule dit « à retirer »', l);
    const P = T.troisCases({ tuiles: [tuile(l)], colis: [{ cle: 'k', tx: '9200001', compte: true }], annulesTx: new Set(['9200001']) });
    dit(P.n.annules === 1 && P.retirer.length === 0 && P.n.cours === 0, 'R2 annulé par SON n° (bloc « Annulés et retours ») ⇒ Annulés, jamais à retirer', P.n);
  }
  // ── R3 ──
  {
    const P = T.troisCases({ tuiles: [], colis: [{ cle: 'x', tx: '', compte: true }, { cle: 'y', tx: '9300001', compte: false }], annulesTx: new Set(['9300002']) });
    dit(P.retirer.length === 1 && P.retirer[0].cle === 'x', 'R3 un colis sans identité reste à retirer (jamais caché)', P.retirer);
    dit(P.verif.length === 1 && !P.retirer.some((c) => c.cle === 'y') && P.n.cours === 2, 'R3 un colis « à vérifier » reste dit, jamais « à retirer », compté dans En cours', P);
  }
  // ── R4 ──
  {
    const lt = (tx, s, tus) => tuile(ligne(achat(tx, s, tus)));
    const L = [lt(1, FINAL, 'completed'), lt(2, 'Commande livrée ! ', 'needs_action'), lt(3, "Commande expédiée et en cours d'acheminement ! ", 'waiting'), lt(4, 'Paiement validé', 'waiting'),
      lt(5, 'Remboursement validé', 'failed'), lt(6, 'Retour initié', 'waiting'), lt(7, "Commande non réclamée - Retournée à l'expéditeur.rice", 'failed')];
    const lit = { cle: '8', site: 'vinted', cat: 'autre', ligne: { cle: '8', statut: 'renvoyer', etape: { retour: true, litige: true } } };
    const autres = [{ cle: 'leboncoin:1', site: 'leboncoin', cat: 'autre', etat3: 'finalises' }, { cle: 'ebay:2', site: 'ebay', cat: 'route' }, { cle: 'vestiaire:3', site: 'vestiaire', cat: 'autre', etat3: 'annules' }];
    const P = T.troisCases({ tuiles: [...L, lit, ...autres], colis: [], annulesTx: null });
    const ou = (k) => (P.cours.some((t) => t.cle === k) ? 'cours' : P.finalises.some((t) => t.cle === k) ? 'finalises' : P.annules.some((t) => t.cle === k) ? 'annules' : P.retours.some((t) => t.cle === k) ? 'retours' : '');
    // (10 déc. après-midi, quatre cases) à renvoyer, reparti chez le vendeur, litige ⇒ Retours et litiges ; remboursé sans retour ⇒ Annulés.
    const att = { 1: 'finalises', 2: 'finalises', 3: 'cours', 4: 'cours', 5: 'annules', 6: 'retours', 7: 'retours', 8: 'retours', 'leboncoin:1': 'finalises', 'ebay:2': 'cours', 'vestiaire:3': 'annules' };
    const faux = Object.entries(att).filter(([k, v]) => ou(String(k)) !== v).map(([k, v]) => k + ' ⇒ ' + ou(String(k)) + ' (attendu ' + v + ')');
    dit(!faux.length, 'R4 chaque état dans SA case (arrivé ⇒ Finalisés, remboursé ⇒ Annulés, à renvoyer / reparti / litige ⇒ Retours et litiges, autres sites)', faux);
    const tous = [...P.cours, ...P.finalises, ...P.annules, ...P.retours].map((t) => t.cle);
    dit(tous.length === 11 && new Set(tous).size === 11 && P.total === 11, 'R4 chaque achat dans UNE case, la somme = le total', P.n);
  }
  // ── R9 (10 déc. après-midi) : Retours et litiges, une case à part ; chaque achat dans UNE case ──
  {
    // 50 achats identiques au point relais ; le n° 9900007 est en RETOUR par SON n° (bloc : sorte « retour »), le 9900011 annulé
    // par SON n°, le 9900013 en retour ET annulé (le retour prime) ; un litige SEUL (9900017) garde son colis au point.
    const os_ = []; for (let i = 0; i < 50; i++) os_.push(achat(9900000 + i, RELAIS, 'needs_action'));
    const lignes = os_.map((o) => ligne(o, dispo));
    lignes[17] = { ...lignes[17], etape: { ...lignes[17].etape, litige: true } };
    lignes[19] = { ...lignes[19], statut: 'renvoyer', etape: { ...lignes[19].etape, retour: true } };   // retour dit par SA ligne seulement
    const colis = os_.map((o, i) => ({ cle: 'r' + i, tx: String(o.transaction_id), compte: true, code: '7730' + (i % 10) }));
    const P = T.troisCases({ tuiles: lignes.map(tuile), colis, annulesTx: new Set(['9900011', '9900013']), retoursTx: new Set(['9900007', '9900013']) });
    const ou = (k) => ['cours', 'finalises', 'annules', 'retours'].filter((c) => P[c].some((t) => t.cle === k));
    dit(JSON.stringify(ou('9900007')) === '["retours"]' && !P.retirer.some((c) => c.tx === '9900007'), 'R9 retour par SON n° ⇒ Retours et litiges, son colis n’est plus à retirer', ou('9900007'));
    dit(JSON.stringify(ou('9900011')) === '["annules"]' && !P.retirer.some((c) => c.tx === '9900011'), 'R9 annulé arrivé au point relais ⇒ Annulés, jamais à retirer', ou('9900011'));
    dit(JSON.stringify(ou('9900013')) === '["retours"]', 'R9 retour ET annulé : le retour prime (Retours et litiges, une seule case)', ou('9900013'));
    // Un litige SEUL dont le colis attend au point : il faut encore aller le chercher ⇒ montré UNE fois, par son colis, sous En cours.
    dit(!ou('9900017').length && P.retirer.some((c) => c.tx === '9900017'), 'R9 un litige SEUL au point : son colis reste à retirer (une fois, jamais caché)', { ou: ou('9900017') });
    dit(JSON.stringify(ou('9900019')) === '["retours"]' && !P.retirer.some((c) => c.tx === '9900019'), 'R9 retour dit par SA ligne (à renvoyer) ⇒ Retours et litiges, son colis n’est plus à retirer', ou('9900019'));
    dit(!P.annulesTx.has('9900013') && P.retoursTx.has('9900013'), 'R9 un n° en retour n’est jamais aussi compté annulé');
    dit(P.retirer.length === 46 && P.n.annules === 1 && P.n.retours === 3 && P.n.cours === 46, 'R9 les autres paires identiques restent à retirer, rien ne les entraîne', { r: P.retirer.length, n: P.n });
    const vus = [...P.cours, ...P.finalises, ...P.annules, ...P.retours].map((t) => t.cle).filter((k) => !P.retirer.some((c) => c.tx === k));
    dit(new Set(vus).size === vus.length && P.total === P.n.cours + P.n.finalises + P.n.annules + P.n.retours, 'R9 aucun achat dans deux cases, la somme des quatre = le total', P.n);
    // L'annulé dont le colis, arrivé au point, est reparti (le bloc le dit « retour ») : SA ligne dit annulé ⇒ Annulés (mesuré au banc).
    const an = ligne(achat(9900099, ANG, 'failed'), dispo);
    const Pa = T.troisCases({ tuiles: [tuile(an)], colis: [{ cle: 'z', tx: '9900099', compte: true }], annulesTx: new Set(['9900099']), retoursTx: new Set(['9900099']) });
    dit(Pa.n.annules === 1 && Pa.n.retours === 0 && !Pa.retirer.length, 'R9 annulé arrivé au point relais, colis reparti (bloc « retour ») ⇒ Annulés : SA ligne prime', Pa.n);
    const tv = { cle: 'vinted-reparti', site: 'vinted', cat: 'autre', ligne: { cle: 'x', statut: 'rembourse', etape: { nonRetire: true } } };
    dit(T.caseDeTuile(tv) === 'retours', 'R9 un colis reparti, remboursement pas prouvé (nonRetire true), reste dans Retours et litiges', T.caseDeTuile(tv));
    // (14 déc., Julien : « si c'est marqué remboursé tu les classes dans achat annulé ») remboursé PROUVÉ ⇒ plus un retour.
    const tr2 = { cle: 'vinted-reparti', site: 'vinted', cat: 'autre', ligne: { cle: 'x', statut: 'rembourse', etape: { nonRetire: 'rembourse' } } };
    dit(T.caseDeTuile(tr2) !== 'retours', 'R9 un reparti REMBOURSÉ (prouvé) quitte Retours et litiges', T.caseDeTuile(tr2));
    const tr3 = { cle: 'vinted-reparti', site: 'vinted', cat: 'autre', ligne: { cle: 'x', statut: 'retour', etape: { nonRetire: 'retourne' } } };
    dit(T.caseDeTuile(tr3) === 'retours', 'R9 un reparti pas encore remboursé reste dans Retours et litiges', T.caseDeTuile(tr3));
    dit(T.caseDeTuile({ cle: 'vestiaire:9', site: 'vestiaire', etat3: 'retours' }) === 'retours', 'R9 un autre site peut publier « retours »');
  }
  // ── R5 ──
  {
    const oui = [achat(1, ANG, 'failed'), achat(10, ANG, ''), achat(2, 'Commande annulée', ''), achat(3, 'Remboursement effectué', ''), achat(4, 'Paiement validé', 'failed'), { ...achat(5, '', ''), _etatKops: 'rembourse' }];
    const non = [achat(6, FINAL, 'completed'), achat(7, 'Commande livrée ! ', 'needs_action'), achat(8, 'Order completed!', 'completed'), achat(9, RELAIS, 'needs_action')];
    dit(oui.every(REG.achatAnnule) && !non.some(REG.achatAnnule), 'R5 `achatAnnule` : anglais, `failed`, outil d’achat oui ; finalisée, livrée, au point relais non', [oui.map(REG.achatAnnule), non.map(REG.achatAnnule)]);
    dit(A.phaseAchat(ANG) === 'cancelled' && !A.isAtRelayStatus(ANG), 'R5 « Canceled. Refund processed. » : phase annulée, jamais « au point relais »');
  }
  // ── R6 ──
  {
    dit(SC.finDeCommandeAchat({ statut: ANG }) === 'reparti', 'R6 la commande « Canceled. Refund processed. » fait sortir son colis', SC.finDeCommandeAchat({ statut: ANG }));
    dit(SC.finDeCommandeAchat({ statut: RELAIS, auRelais: true, annule: true }) === 'reparti' && SC.finDeCommandeAchat({ statut: RELAIS, auRelais: true }) === null, 'R6 annulée par SON champ machine ⇒ sortie, même « au point relais » ; sans lui, rien ne change');
    dit(SC.finDeCommandeAchat({ statut: RELAIS, etat: { s: 450 }, annule: true }) === 'retire', 'R6 la transaction finalisée (450, plus fraîche) gagne toujours');
  }
  // ── R6b : un achat annulé dont le colis est reparti est REMBOURSÉ, jamais « à revenir » ──
  {
    const AR = await imp('src/argentARevenir.js');
    const x = AR.suiviRetourAchat(achat(9600001, ANG, 'failed'), { paye: 30, prouve: 'vinted' });
    dit(x && x.etat === 'rembourse' && x.attenduC === 0, 'R6b « Canceled. Refund processed. » reparti : remboursé, 0 € à revenir', x);
  }
  // ── R7 ──
  {
    const mem = {}; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
    dit(T.lireCaseAchats() === 'cours' && T.CASE_DEFAUT === 'cours', 'R7 sans choix posé : « En cours »');
    T.ecrireCaseAchats('annules'); dit(T.lireCaseAchats() === 'annules', 'R7 SON dernier choix est repris');
    mem.vrm_achats_case = 'retirer'; dit(T.lireCaseAchats() === 'cours', 'R7 une valeur illisible ⇒ « En cours »');
    global.localStorage = { getItem: () => { throw new Error('bloqué'); }, setItem: () => { throw new Error('bloqué'); } };
    let b = ''; try { T.ecrireCaseAchats('finalises'); b = T.lireCaseAchats(); } catch (e) { b = 'jette'; }
    dit(b === 'cours', 'R7 stockage bloqué : rien ne casse, « En cours »', b);
    delete global.localStorage;
  }
  {
    const mem = { vrm_achats_case: 'annules' }; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: () => {} };
    const c = (v) => ({ html: '<section data-av3="' + v + '" data-av3-page="' + v + '"></section>' });
    dit(T.copieDAutreCase(c('cours'), 'achats') && !T.copieDAutreCase(c('annules'), 'achats') && !T.copieDAutreCase(c('cours'), 'ventes') && !T.copieDAutreCase({ html: '<div></div>' }, 'achats'), 'R8 copie d’Achats sur une autre case que SON choix ⇒ refusée ; même case, autre écran, sans case ⇒ gardée');
    const tl = (etat3) => ({ cle: 'leboncoin:1', site: 'leboncoin', cat: 'autre', ligne: null, etat3 });
    dit(T.caseDeTuile(tl('finalises')) === 'finalises' && T.caseDeTuile(tl('annules')) === 'annules' && T.caseDeTuile(tl(undefined)) === 'cours', 'R8 un autre site : SA case lue, sinon En cours (« pas su » n’est jamais finalisé)');
    delete global.localStorage;
  }
  // ── B ──
  {
    const V3 = lire('src/natif/ecrans/AchatsV3.jsx'), VI = lire('src/natif/ecrans/AchatsVitrine.jsx'), C = lire('src/ecrans/Comptabilite.jsx');
    const sans = (s) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    // (19 déc. soir, mis à jour : Julien veut « À retirer » ouvert d'abord dès que quelque chose attend — src/achats/ongletsAchats.js
    // `ongletOuvert`, exécuté par audit-onglets-achats) : l'onglet de départ = SON choix de la visite, sinon la règle ; jamais gardé.
    dit(/const vue = (?:ongletOuvert\(choixVisite, O\.n\)|choixVisite \|\| \(nCours == null \? 'retirer' : ongletOuvert\(null, O\.n\)\))/.test(sans(V3)) && !/ecrireCaseAchats\(/.test(sans(V3)) && !/const auto = /.test(sans(V3)), 'B1 l’onglet de départ = SON choix de la visite, sinon « À retirer » quand quelque chose attend (ongletOuvert)');
    // (19 déc. soir, mis à jour : les quatre cases deviennent les onglets coupés dans les MÊMES cases, `partagerOnglets`.)
    dit(/troisCases\(\{/.test(sans(VI)) && /partagerOnglets\(P\)/.test(sans(V3)) && (sans(V3).match(/options=\{(?:ONGLETS\.map|\[\.\.\.CASES_DEVANT, \.\.\.ONGLETS\.filter)\(/g) || []).length >= 2, 'B2 la vitrine partage par `troisCases` puis `partagerOnglets`, les onglets sont dessinés à 390 et à 1512');
    dit(/annule: achatAnnule\(o\)/.test(sans(C)) && /isAtRelayStatus\(o\.status\) && !achatAnnule\(o\)/.test(sans(C)), 'B3 Achats donne l’annulation à la fin du colis, et un annulé n’est jamais « au point relais »');
    const AS = sans(lire('src/achats/AchatsSite.jsx'));
    dit(/\? 'retours' : annule \? 'annules' : recu \? 'finalises' : 'cours'/.test(AS) && /etat3: enRetour\(v\.etat\) \? 'retours' : annuleVc\(v\) \? 'annules' : recuVc\(v\) \? 'finalises' : 'cours'/.test(AS) && /MOTIFS_RETOUR\.includes\(motifDuMot\(mot\)\)/.test(AS), 'B4 Leboncoin et Vestiaire publient SA case (retour ⇒ Retours et litiges, par la règle des motifs ; reçu ⇒ Finalisés ; annulé ⇒ Annulés)');
    dit(/CASES_ACHATS = Object\.freeze\(\['cours', 'finalises', 'annules', 'retours'\]\)/.test(sans(lire('src/achats/caseAchats.js'))) && /vue === 'retours' \? contenuRetours/.test(sans(V3)), 'B6 quatre cases dessinées, « Retours et litiges » a SON contenu');
    dit(/retoursTx: txRetours/.test(sans(VI)) && /txRetours=\{baseKO \? null : new Set\(\[\.\.\.\(annulesRetoursD \? annulesRetoursD\.lignes\.filter\(\(l\) => l\.sorte === 'retour' && l\.etat !== 'rembourse'\s*\)/.test(sans(C)) && /txRetourAchat/.test(sans(C).split('txRetours={')[1] || ''), 'B7 Achats donne les retours PAR SON N° (bloc « retour » pas remboursé + retours demandés) à la vitrine');
    dit(/&& !\(achatAnnule\(o\) && pickupUnion\.txRepartis\.get\(String\(o\.transaction_id\)\) === 'vinted' && !statutRetourneExpediteur\(String\(o\.status \|\| ''\)\)\) \? pickupUnion\.txRepartis\.get/.test(sans(C)), 'B8 un colis « reparti » que seule l’annulation dit n’est pas un retour : l’achat reste Annulé');
    const AP = sans(lire('src/App.jsx')), OI = sans(lire('src/OuvertureInstantanee.jsx'));
    dit(/copieAutreCase = copieDAutreCase\(copieBrute, tab\)/.test(AP) && /copieIci = copieAutreCase \? null : copieBrute/.test(AP) && /if \(copieDAutreCase\(copie, d\.ecran\)\)/.test(OI), 'B5 une copie d’Achats prise sur une AUTRE case n’est jamais peinte (ni avant React, ni dans la coque)');

  }
}

function prouver() {
  const MUT = [
    ['src/achats/troisEtats.js', 'const retirer = (colis || []).filter((c) => c && c.compte && horsFerme(c));', 'const retirer = (colis || []).filter((c) => c && c.compte);'],
    ['src/achats/troisEtats.js', "    if (l.statut === 'arrive') return 'finalises';", "    if (l.statut === 'arrive') return 'cours';"],
    ['src/achats/troisEtats.js', "    if (retoursTx && retoursTx.has(String(t.cle))) return 'retours';\n", ''],
    ['src/achats/troisEtats.js', "    if (ligneEnRetour(l)) return 'retours';\n    if (l.statut", "    if (l.statut"],
    ['src/achats/troisEtats.js', "    if (l.statut === 'annule') return 'annules';\n    if (retoursTx && retoursTx.has(String(t.cle))) return 'retours';", "    if (retoursTx && retoursTx.has(String(t.cle))) return 'retours';\n    if (l.statut === 'annule') return 'annules';"],
    ['src/achats/troisEtats.js', "const annules = new Set(annulesTx ? [...annulesTx].map(String).filter((x) => !retours.has(x)) : []);", "const annules = new Set(annulesTx ? [...annulesTx].map(String) : []);"],
    ['src/achats/troisEtats.js', "else if (c === 'retours') { if (retours.has(k) || !litigeSeul(t.ligne)) fermes.add(k); retours.add(k); }", "else if (c === 'retours') { retours.add(k); }"],
    ['src/achats/AchatsSite.jsx', "etat3: enRetour(v.etat) ? 'retours' : annuleVc(v)", "etat3: annuleVc(v)"],
    ['src/achats/troisEtats.js', "    if (annulesTx && annulesTx.has(String(t.cle))) return 'annules';", ''],
    ['src/achats/troisEtats.js', '  for (const [t, c] of cases) { if (t.ligne && txColis.has(String(t.cle))) continue; out[c].push(t); }', '  for (const [t, c] of cases) out[c].push(t);'],
    ['src/achats/caseAchats.js', 'return CASES_ACHATS.includes(v) ? v : CASE_DEFAUT;', "return CASES_ACHATS.includes(v) ? v : 'finalises';"],
    ['src/registres.js', 'export const RE_ACHAT_ANNULE = /annul|rembours|refus|cancel|refund/i;', 'export const RE_ACHAT_ANNULE = /annul|rembours|refus/i;'],
    ['src/registres.js', " || String(o.transaction_user_status || '') === 'failed'", ''],
    ['api/_lib/suivi-colis.js', "  if (annule === true) return 'reparti';\n", ''],
    ['api/_lib/suivi-colis.js', "/rembours|annul|cancel|refund/i.test(st)) return 'reparti';", "/rembours|annul/i.test(st)) return 'reparti';"],
    ['src/App.jsx', "  if (/annul|rembours|refus|cancel|refund/i.test(s) || tusDe(o) === 'failed') return { label: 'Annulé'", "  if (/annul|rembours|refus/i.test(s)) return { label: 'Annulé'"],
    ['src/argentARevenir.js', "const remboursement = o._rembourse || achatAnnule(o) ? 'rembourse' : null;", "const remboursement = o._rembourse || /annul|rembours|refus/i.test(str(o.status)) ? 'rembourse' : null;"],
    ['src/natif/ecrans/AchatsV3.jsx', 'const [vue, setVue] = React.useState(lireCaseAchats);', "const [vue, setVue] = React.useState(lireCaseAchats);\n  const auto = P.n.cours ? 'cours' : 'finalises';"],
    ['src/achats/AchatsSite.jsx', "? 'retours' : annule ? 'annules' : recu ? 'finalises' : 'cours'", "? 'retours' : 'cours'"],
    ['src/achats/caseAchats.js', "  return !!m && m[1] !== lireCaseAchats();", '  return false;'],
    ['src/ecrans/Comptabilite.jsx', "&& !(achatAnnule(o) && pickupUnion.txRepartis.get(String(o.transaction_id)) === 'vinted' && !statutRetourneExpediteur(String(o.status || ''))) ?", '?'],
    ['src/OuvertureInstantanee.jsx', "  if (copieDAutreCase(copie, d.ecran)) {", "  if (false) {"],
  ];
  let bon = 0;
  for (const [f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'a3-mut-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + a.slice(0, 80)); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log((rouge ? '✅ rougit : ' : '❌ reste vert : ') + f + ' · ' + a.slice(0, 70));
    if (rouge) bon++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(bon === MUT.length ? `\n✅ ${bon}/${MUT.length} mutations rougissent` : `\n❌ ${bon}/${MUT.length} mutations rougissent`);
  process.exit(bon === MUT.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouver();
else main().then(() => { console.log(ko ? `\n❌ ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ${ok} vert(s)`); process.exit(ko ? 1 : 0); }).catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
