// ════════════════════════════════════════════════════════════════════════════
//  TRÈS AIMÉES, PAS VENDUES (13 nov., lot 31, point 31 de Julien) — EXÉCUTÉ
//
//  La règle PURE (src/favorisSansVente.js) tourne sur des annonces INVENTÉES :
//    A  par compte : seules les annonces EN LIGNE du compte ; un autre compte, une
//       vendue (preuve partagée), une réservée : absentes ;
//    B  ≥ N favoris LUS (3 par défaut, N réglable) ; favoris pas lus ⇒ pas listée et
//       la raison comptée (jamais 0 deviné) ; « à confirmer » (> 24 h) ⇒ comptée ;
//    C  ≥ 14 j en ligne LUS ; date pas lue ⇒ pas listée, comptée ; prix pas lu ⇒ comptée ;
//    D  tri : favoris décroissants (puis la plus ancienne) ; lecture KO ⇒ « pas su » ;
//    E  à qui écrire : les favoris cochables de CETTE annonce, une personne une fois,
//       jamais un déjà contacté (même par une autre de ses lignes) ;
//    F  l'offre : prix − x % (x le sien), la fonction de l'extension (prixOffreFavori) ;
//       prix mini (ou règle) ⇒ jamais dessous (balayage) ; ni l'un ni l'autre et rien
//       tapé ⇒ rien proposé ; tapé ⇒ proposé ; x invalide ⇒ rien ;
//    G  le garde-fou d'envoi : une annonce venue d'ici dont l'offre retouchée tombe sous
//       le prix mini ⇒ refusée ;
//    H  le câblage : FavorisVinted rend la liste, le geste pré-remplit SANS lancer
//       (aucun appel à `lancer` dans proposerSv), « Envoyer » est refusé sous le plancher.
//  `--prouve` : chaque mutation doit faire rougir au moins un contrôle.
//  `--racine <dir>` : jouer l'audit sur un autre arbre (branche de départ).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();   // (22 nov., intégration finale) Comptabilite vit dans src/ecrans/ : la lecture d'App.jsx rend le texte entier
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const R = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

const acc = (u) => ({ vinted_user_id: u });
const U = '4242', V = '5151';
const ITEMS = [
  { id: '1', _acc: acc(U), favourites: 12, price: '60.0' },
  { id: '2', _acc: acc(U), favourites: 3, price: '40.0' },
  { id: '3', _acc: acc(U), favourites: 2, price: '40.0' },        // sous le seuil
  { id: '4', _acc: acc(U), favourites: 30, price: '80.0' },       // vendue
  { id: '5', _acc: acc(U), favourites: 9, price: '50.0', reserved: true },
  { id: '6', _acc: acc(U), favourites: null, price: '50.0' },     // favoris pas lus
  { id: '7', _acc: acc(U), favourites: 7, price: '50.0' },        // date pas lue
  { id: '8', _acc: acc(U), favourites: 8, price: '50.0' },        // 10 j en ligne
  { id: '9', _acc: acc(V), favourites: 40, price: '90.0' },       // autre compte
  { id: '10', _acc: acc(U), favourites: 12, price: '55.0' },      // même favoris que 1, plus ancienne
  { id: '11', _acc: acc(U), favourites: 5, price: null },         // prix pas lu
];
const INFOS = { 1: { jours: 20, achat: 30 }, 2: { jours: 14 }, 3: { jours: 40 }, 4: { jours: 40 }, 5: { jours: 40 }, 6: { jours: 40 }, 7: { jours: null }, 8: { jours: 10 }, 9: { jours: 40 }, 10: { jours: 60 }, 11: { jours: 30 } };
const LISTINGS = { items: ITEMS, aConfirmer: [{ id: '12', _acc: acc(U), favourites: 6 }], error: false };

async function controles(fichier, parler) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (parler) console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? '  → ' + String(d).slice(0, 300) : '')); };
  let M = null;
  try { M = await import(pathToFileURL(fichier).href + '?v=' + Math.random()); } catch (e) { dit(false, 'src/favorisSansVente.js se charge', e.message); }
  if (M && typeof M.annoncesSansVente === 'function') {
    const res = M.annoncesSansVente({ uid: U, listings: LISTINGS, vendus: new Set(['4']), infosDe: (id) => INFOS[id] || null });
    const ids = res.annonces.map((a) => a.itemId);
    dit(res.lecture === 'ok', 'A0 la lecture du dressing est lue');
    dit(!ids.includes('9'), 'A1 une annonce d’un AUTRE compte n’est pas listée', ids);
    dit(!ids.includes('4'), 'A2 une annonce VENDUE (preuve partagée) n’est pas listée', ids);
    dit(!ids.includes('5') && res.ecartees.reservee === 1, 'A3 une annonce réservée : pas listée, dite', JSON.stringify(res.ecartees));
    dit(!ids.includes('3') && ids.includes('2'), 'B1 ≥ 3 favoris par défaut (3 listée, 2 non)', ids);
    dit(!ids.includes('6') && res.ecartees.favoris === 1, 'B2 favoris pas lus ⇒ pas listée, la raison comptée (jamais 0 deviné)', JSON.stringify(res.ecartees));
    dit(res.ecartees.lecture === 1, 'B3 une annonce « à confirmer » (dressing > 24 h) est comptée', JSON.stringify(res.ecartees));
    const r10 = M.annoncesSansVente({ uid: U, listings: LISTINGS, vendus: new Set(['4']), infosDe: (id) => INFOS[id] || null, seuil: 10 });
    dit(JSON.stringify(r10.annonces.map((a) => a.itemId)) === JSON.stringify(['10', '1']), 'B4 N réglable : ≥ 10 favoris ⇒ 10, 1', JSON.stringify(r10.annonces.map((a) => a.itemId)));
    dit(!ids.includes('7') && res.ecartees.date === 1, 'C1 date de mise en ligne pas lue ⇒ pas listée, comptée', JSON.stringify(res.ecartees));
    dit(!ids.includes('8'), 'C2 10 j en ligne ⇒ pas listée (14 j au moins)', ids);
    dit(ids.includes('2'), 'C3 14 j pile ⇒ listée', ids);
    dit(!ids.includes('11') && res.ecartees.prix === 1, 'C4 prix pas lu ⇒ pas listée, comptée', JSON.stringify(res.ecartees));
    dit(JSON.stringify(ids) === JSON.stringify(['10', '1', '2']), 'D1 tri : favoris décroissants, à égalité la plus ancienne', ids);
    const ko1 = M.annoncesSansVente({ uid: U, listings: { error: 'x', items: [] }, vendus: new Set(), infosDe: () => null });
    dit(ko1.lecture === 'passu' && !ko1.annonces.length, 'D2 lecture du dressing en erreur ⇒ « pas su », rien listé');
    dit(M.annoncesSansVente({ uid: U, listings: null }).lecture === 'passu', 'D3 aucune lecture ⇒ « pas su »');
    // E
    const rows = [
      { id: 'a', itemId: '1', cochable: true, envoi: 'a_envoyer', date: 5 },
      { id: 'b', itemId: '1', cochable: true, envoi: 'a_envoyer', date: 4 },
      { id: 'c', itemId: '1', cochable: false, envoi: 'envoye', date: 3 },
      { id: 'd', itemId: '1', cochable: true, envoi: 'a_envoyer', date: 2 },   // même personne que c
      { id: 'e', itemId: '1', cochable: true, envoi: 'a_envoyer', date: 1 },   // même personne que a
      { id: 'f', itemId: '2', cochable: true, envoi: 'a_envoyer', date: 9 },
      { id: 'g', itemId: '1', cochable: false, envoi: 'pas_envoye', date: 0 },
    ];
    const perso = { a: '1:p1', b: '1:p2', c: '1:p3', d: '1:p3', e: '1:p1', f: '2:p1', g: '1:p4' };
    const c1 = M.favorisAContacter(rows, '1', (id) => perso[id]);
    dit(JSON.stringify(c1.ids) === JSON.stringify(['a', 'b']), 'E1 à qui écrire : les cochables de CETTE annonce, une personne une fois', JSON.stringify(c1));
    dit(!c1.ids.includes('d') && c1.deja === 1, 'E2 une personne déjà contactée (par une autre ligne) n’est pas recontactée', JSON.stringify(c1));
    dit(!c1.ids.includes('f') && !c1.ids.includes('g'), 'E3 ni l’autre annonce, ni une ligne « pas envoyée »', JSON.stringify(c1));
    // F
    const o1 = M.offreSansVente({ prix: 60, mini: 33, remise: '' });
    dit(o1.etat === 'ok' && o1.pct === 10 && o1.apres === 54, 'F1 prix mini 33 €, rien tapé ⇒ −10 % proposé (60 € ⇒ 54 €)', JSON.stringify(o1));
    const o2 = M.offreSansVente({ prix: 60, mini: 55, remise: '20' });
    dit(o2.etat === 'ok' && o2.apres >= 55 && o2.limitee === true && o2.pct === 8, 'F2 prix mini 55 € : −20 % demandé ⇒ limité à −8 % (55,20 € ≥ 55 €)', JSON.stringify(o2));
    dit(M.offreSansVente({ prix: 60, mini: 61.6, remise: '5' }).etat === 'plancher', 'F3 prix mini 61,60 € sur 60 € ⇒ aucune remise possible');
    dit(M.offreSansVente({ prix: 60, achat: 30, remise: '' }).etat === 'saisir' && M.offreSansVente({ prix: 60, mini: null, regle: null, remise: '' }).etat === 'saisir', 'F4 (23 déc.) ni prix mini ni règle — même avec un prix d’achat connu — rien tapé ⇒ rien proposé');
    const oR = M.offreSansVente({ prix: 60, regle: { v: 1, pct: 95 }, remise: '20' });
    dit(oR.etat === 'ok' && oR.apres >= 57, 'F4b sans prix mini, SA règle générale (95 % de 60 € = 57 €) ⇒ jamais dessous', JSON.stringify(oR));
    const o5 = M.offreSansVente({ prix: 60, mini: null, remise: '25' });
    dit(o5.etat === 'ok' && o5.apres === 45 && o5.plancher == null, 'F5 achat inconnu, sa saisie −25 % ⇒ 45 €', JSON.stringify(o5));
    dit(['0', '100', 'abc', '5.5'].every((x) => M.offreSansVente({ prix: 60, mini: 33, remise: x }).etat === 'invalide'), 'F6 x invalide (0, 100, texte, décimal) ⇒ rien');
    const fautes = []; let n = 0;
    let prixOffre = null; try { prixOffre = (await import(pathToFileURL(path.join(path.dirname(fichier), 'favorisMessage.js')).href)).prixOffreFavori; } catch (_) {}
    for (let pc = 500; pc <= 40000; pc += 173) for (const r of [0.2, 0.5, 0.8, 0.9, 0.95]) for (const x of ['', '5', '10', '30', '60']) {
      const prix = pc / 100, mini = Math.ceil(Math.round(prix * r * 100) * 1.1) / 100;
      const o = M.offreSansVente({ prix, mini, remise: x });
      if (o.etat !== 'ok') continue; n++;
      if (o.apres < Math.ceil(mini)) fautes.push(`${prix}/${mini}/${x}: ${o.apres}`);
      if (prixOffre && Number(prixOffre(prix, { mode: 'pct', valeur: o.pct })) !== o.apres) fautes.push(`${prix}: pas le prix de l’extension`);
      if (o.apres >= prix) fautes.push(`${prix}: pas une baisse`);
    }
    dit(n > 500 && !fautes.length, `F7 balayage (${n} offres) : jamais sous le prix mini, le prix que l’extension calculera, toujours une baisse`, fautes.slice(0, 4).join(' | '));
    // G
    const org = new Map([['1', { mini: 55 }]]);
    dit(M.sousPlancherAchat([{ itemId: '1', offre: { apres: 50 } }], org).length === 1, 'G1 offre retouchée à 50 € (prix mini 55 €) ⇒ refusée à l’envoi');
    dit(M.sousPlancherAchat([{ itemId: '1', offre: { apres: 56 } }], org).length === 0, 'G2 offre à 56 € (plancher 55 €) ⇒ acceptée');
    dit(M.sousPlancherAchat([{ itemId: '2', offre: { apres: 1 } }], org).length === 0, 'G3 une annonce qui ne vient pas d’ici : la règle d’avant (garde de marge) seule');
  } else if (M) dit(false, 'la règle existe (annoncesSansVente)');
  return ko;
}

function cablage(parler) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (parler) console.log((c ? '✅ ' : '❌ ') + m); };
  // (20 nov., décision de Julien) Les messages aux favoris (« très aimées, pas vendues » compris) se font dans le PANNEAU de
  // l'extension : l'écran de l'app (FavorisVinted, FavorisSansVente, FavorisEtapes) est retiré ; la RÈGLE reste
  // (src/favorisSansVente.js, jugée plus haut) pour l'extension. L'app : un bloc qui ouvre le panneau, rien n'est envoyé.
  const fs2 = require('fs'), p2 = require('path');
  const app = lire('src/App.jsx');
  dit(!fs2.existsSync(p2.join(__dirname, '..', 'src', 'FavorisVinted.jsx')) && !fs2.existsSync(p2.join(__dirname, '..', 'src', 'FavorisSansVente.jsx')), 'H1 (20 nov.) l’écran des favoris de l’app est retiré');
  // (5 déc., ext. 5.560 `favorispilote`) la zone Favoris PILOTE l'envoi que fait l'extension (src/favorisPilote/) : chaque geste
  //    est une commande pour l'extension ; les réglages automatiques restent dans le panneau.
  dit(/<FavorisDansExtension nomCompte=/.test(app) && /<PiloteFavoris comptes=/.test(app) && /<RangeeExtension action="automatisations" ids=\{\['favoris'\]\}/.test(app), 'H2 (5 déc.) la zone Favoris : l’envoi piloté depuis VRM (par l’extension), les réglages automatiques dans le panneau');
  dit(!/endpoint:'\/vrm\/favoris'/.test(app), 'H3 (20 nov.) l’app n’envoie aucun message aux favoris');
  return ko;
}

const MUTATIONS = [
  ['vendu', 'if (vendu(id)) continue;', ''],
  ['favoris-devine', 'if (favoris == null) { ecartees.favoris++; continue; }', 'if (favoris == null) { }'],
  ['jours', 'if (jours < JOURS_MIN) continue;', ''],
  ['tri', 'out.sort((a, b) => b.favoris - a.favoris', 'out.sort((a, b) => a.favoris - b.favoris'],
  ['plancher', 'if (a != null && a >= plancher) break; pct--;', 'break;'],
  ['saisir', 'if (plancher == null) return { etat: \'saisir\' };', ''],
  ['deja', 'if (p && (contactees.has(p) || personnes.has(p))) continue;', ''],
  ['compte', "it._acc && chaine(it._acc.vinted_user_id) === u", 'it._acc'],
];

(async () => {
  const fichier = path.join(R, 'src', 'favorisSansVente.js');
  if (!PROUVE) {
    const ko = (await controles(fichier, true)) + cablage(true);
    console.log(`\naudit-favoris-sans-vente : ${ko ? ko + ' rouge(s)' : 'tout est vert'}`);
    process.exit(ko ? 1 : 0);
  }
  const src = fs.readFileSync(fichier, 'utf8');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sans-vente-'));
  for (const f of ['conseilPrix.js', 'favorisMessage.js']) fs.copyFileSync(path.join(R, 'src', f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  let rates = 0;
  for (const [nom, a, b] of MUTATIONS) {
    if (!src.includes(a)) { console.log('❌ mutation introuvable : ' + nom); rates++; continue; }
    const f = path.join(dir, `m-${nom}.js`);
    fs.writeFileSync(f, src.replace(a, b));
    const ko = await controles(f, false);
    console.log((ko ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${ko} rouge(s)`);
    if (!ko) rates++;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n--prouve : ${rates ? rates + ' mutation(s) NON vue(s)' : 'chaque mutation rougit'}`);
  process.exit(rates ? 1 : 0);
})();
