#!/usr/bin/env node
// audit-favoris-revue-29dec — la revue de l'écran Favoris du 29 déc. : chaque défaut corrigé a son contrôle ici, qui EXÉCUTE la vraie
// règle (import ESM) ou lit la source quand le défaut est un câblage d'écran. Rouge sur le code d'avant (prouvé à la livraison).
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (rel) => fs.readFileSync(path.join(R, rel), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
const essaie = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — exception', String(e && e.stack).slice(0, 400)); } };

(async () => {
  console.log('── A. Archivés (au-delà de 400) : la raison est gardée, jamais inventée');
  await essaie('A', async () => {
    const F = await import(pathToFileURL(path.join(R, 'api/_lib/favoris-file.js')));
    const E = await import(pathToFileURL(path.join(R, 'src/favorisEcran.js')));
    const T0 = Date.now() - 40 * 864e5;
    const jobs = [
      { id: '1:a', notificationId: 'n1', etat: 'ignore', raison: 'destinataire_different', traiteLe: T0 },
      { id: '2:b', notificationId: 'n2', etat: 'refuse', ecrits: 1, raison: 'vinted_refus', traiteLe: T0 },
      { id: '3:c', notificationId: 'n3', etat: 'ignore', traiteLe: T0 },
    ].concat(Array.from({ length: 5 }, (_, i) => ({ id: 'x' + i + ':z', etat: 'attente' })));
    const g = { jobs };
    F.archiverTraites(g, 5, Date.now());
    const d = { groupes: { o: g } };
    const v = F.vueFile(d, 'o').jobs.filter((j) => j.lot === 'archive');
    const par = Object.fromEntries(v.map((j) => [j.id, j]));
    dit(par['1:a'] && par['1:a'].raison === 'destinataire_different', 'A1 un sauté archivé garde SA raison (destinataire_different)', par['1:a']);
    const e1 = E.etatFavori({ job: par['1:a'] });
    dit(e1.code === 'pas_envoye' && e1.raison !== 'conversation', 'A2 archivé « autre personne » : jamais « déjà une conversation »', e1);
    const e2 = E.etatFavori({ job: par['2:b'] });
    dit(e2.code === 'a_verifier', 'A3 refus archivé APRÈS une écriture : « à vérifier », jamais « interrompu avant l’envoi »', e2);
    const e3 = E.etatFavori({ job: par['3:c'] });
    dit(e3.code === 'pas_envoye' && e3.raison === 'deja_traite', 'A4 archivé sans raison gardée : « déjà traité », jamais une conversation inventée', e3);
  });

  console.log('\n── B. « Vendu » se prouve : en pause, fermée, absente ne sont jamais « Vendu / réservé »');
  await essaie('B', async () => {
    const E = await import(pathToFileURL(path.join(R, 'src/favorisEcran.js')));
    const mal = ['en_pause', 'fermee', 'annonce_absente'].filter((r) => /vendu/i.test(E.puceRaison(r)));
    dit(!mal.length && /vendu/i.test(E.puceRaison('vendue')), 'B1 puce : vendu pour vendue seulement', mal);
    const A = lire('src/favorisAvance.js');
    dit(!/(fermee|en_pause|annonce_absente): 'vendu'/.test(sansCommentaires(A)), 'B2 favorisAvance : ni en_pause, ni fermée, ni absente rangées sous « vendu »');
  });

  console.log('\n── C. Le centre et le pilote : les gestes et les chiffres disent vrai');
  await essaie('C', async () => {
    const M = await import(pathToFileURL(path.join(R, 'src/messages/favorisMessages.js')));
    const prog = { at: Date.now() - 1000, cibles: [{ id: 'f1' }, { id: 'f2' }], texte: null };
    const r = await M.passerProgramme({ programme: prog, conversations: [], cochables: new Set(['f1', 'f2']), deposer: async () => ({ ok: false, raison: 'deja', id: 'cmd1' }) });
    dit(r.suite && r.suite.cibles.length === 2 && !(r.issues || []).some((x) => x.cle === 'parti'), 'C1 programme : `deja` (un envoi aux mêmes personnes attend) n’est pas « parti », les personnes restent', r);
    const PF = sansCommentaires(lire('src/favorisPilote/PiloteFavoris.jsx'));
    dit(!/r\.raison === 'deja' && r\.id\)\)\s*\{\s*poserChoixC/.test(PF) && /raison: 'deja_attente'/.test(PF), 'C2 « Écrire » : `deja` dit comme un refus (la sélection gardée), jamais une réussite');
    dit(/'&section=annonces'/.test(PF), 'C3 « Ouvrir Leboncoin / eBay » mène aux ANNONCES du site');
    dit(/n !== seqFile\.current/.test(PF) && /n !== seqApercu\.current/.test(PF), 'C4 file et aperçu : une réponse plus ancienne qu’une autre est jetée (jeton de lecture)');
    dit(/p\.lecture \|\| p\.pasSu \|\|/.test(PF) && /dernierUidLu\.pour === String\(uidInitial/.test(PF), 'C5 lecture ratée ≠ « aucun favori » : pas de bascule de compte ; le compte retenu ne vaut que pour le même onglet');
    dit(/if \(ecrire && choisisC\.length === 0\) setEcrire\(false\)/.test(PF), 'C6 sélection vidée feuille ouverte : « Écrire » remis à faux');
    dit(/p\.porte && !\(vueMessages && !toutVoir\) \? <span className="vfp-pilule vfp-raison"/.test(PF), 'C7 Messages → Favoris : la raison de la porte une seule fois (le bandeau)');
    const C = sansCommentaires(lire('src/favorisPilote/Centre.jsx'));
    dit(/if \(ouvert && !ouvertP && !ouvertA && !lecture\) setOuvert\(''\)/.test(C), 'C8 centre : une rangée ouverte disparue remet `ouvert` à zéro');
    dit(!/vfc-barre-texte">\{tr\('fc\.sel\.plein'/.test(C) && /nChoisis >= FC_MAX && !avis \? tr\('fc\.sel\.plein'/.test(C), 'C9 « 15 au plus par envoi » dit une fois, seulement quand la limite est atteinte');
    dit(/filtrerArticles\(tousArticles\.filter\(\(a\) => a\.site !== 'vinted'\), \{ \.\.\.f, site: 'tous', article: '' \}\)/.test(C) && /poser\(\{ site: s, article: '' \}\)/.test(C), 'C10 « Autres sites » : le nombre compte ce que la liste ouverte contiendra');
    dit(/const zero = !v && lu && chiffresLus\[s\] > 0/.test(C) && !/: lu \? '0' : '—'/.test(C), 'C11 « 0 » seulement si des nombres ont été lus ; aucun nombre lu ⇒ « — »');
  });

  console.log('\n── D. Les portes d’entrée (Ma journée, Messages) mènent à ce qu’elles annoncent');
  await essaie('D', async () => {
    const RF = await import(pathToFileURL(path.join(R, 'src/relanceFavoris.js')));
    const T = Date.now();
    const annonces = [{ plateforme: 'vinted', id: '11', uid: 'B', favoris: 5, age: 20 }, { plateforme: 'vinted', id: '12', uid: 'A', favoris: 5, age: 20 }];
    const r = RF.cartesRelance({ annonces, datesFavoris: {}, clochesLues: new Set(['A']), maintenant: T });
    dit(r && r.cartes.length === 1 && r.cartes[0].id === '12' && r.ecartees.pasLu === 1, 'D1 « Relancer au bon moment » : une annonce d’un compte dont la cloche n’est pas lue n’a pas de carte (jamais « depuis 20 j » sans ses favoris)', r && { c: r.cartes.map((x) => x.id), e: r.ecartees });
    const CO = lire('src/ecrans/Comptabilite.jsx');
    dit(/clochesLues: new Set\(/.test(CO), 'D2 Ma journée passe les comptes dont la cloche est lue');
    const PF = sansCommentaires(lire('src/favorisPilote/PiloteFavoris.jsx'));
    dit(/sessionStorage\.getItem\(CLE_PREPARE\)/.test(PF) && /sessionStorage\.removeItem\(CLE_PREPARE\)/.test(PF), 'D3 « Envoyer une offre » (Ma journée) : la sélection préparée est LUE (et effacée) par la liste des favoris');
    dit(/prendreVue\('favoris'\)\) \{ setZoneMessages\('favoris'\); setZoneFav\('favoris'\); \}/.test(CO), 'D4 « N annonces ont de nouveaux favoris › » : le segment Favoris, jamais celui laissé sur « Offres »');
    const n = (CO.match(/<FavorisDansExtension[\s\S]{0,900}?\/>/g) || []).filter((b) => /feuilleV4=\{feuilleFavV4\}/.test(b)).length;
    const tous = (CO.match(/<FavorisDansExtension/g) || []).length;
    dit(tous >= 2 && n === tous, 'D5 chaque FavorisDansExtension reçoit la feuille « ⋯ » (le bouton de la barre n’est jamais mort)', { n, tous });
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-favoris-revue-29dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
