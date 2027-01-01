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
    const prog = { at: Date.now() - 1000, cibles: [{ id: 'f1', personne: 'p1' }, { id: 'f2', personne: 'p2' }], texte: null };
    let deposes = 0;
    const r = await M.passerProgramme({ programme: prog, conversations: { liste: [], lueA: Date.now() }, cochables: new Set(['f1', 'f2']), deposer: async () => { deposes++; return { ok: false, raison: 'deja', id: 'cmd1' }; } });
    dit(deposes > 0 && r.suite && r.suite.cibles.length === 2 && !(r.issues || []).some((x) => x.cle === 'parti'), 'C1 programme : `deja` (un envoi aux mêmes personnes attend) n’est pas « parti », les personnes restent', r);
    const PF = sansCommentaires(lire('src/favorisPilote/PiloteFavoris.jsx'));
    dit(!/r\.raison === 'deja' && r\.id\)\)\s*\{\s*poserChoixC/.test(PF) && /raison: 'deja_attente'/.test(PF), 'C2 « Écrire » : `deja` dit comme un refus (la sélection gardée), jamais une réussite');
    dit(/'&section=annonces'/.test(PF), 'C3 « Ouvrir Leboncoin / eBay » mène aux ANNONCES du site');
    dit(/n !== seqFile\.current/.test(PF) && /n !== seqApercu\.current/.test(PF), 'C4 file et aperçu : une réponse plus ancienne qu’une autre est jetée (jeton de lecture)');
    dit(/p\.lecture \|\| p\.pasSu \|\|/.test(PF) && /dernierUidLu\.pour === String\(uidInitial/.test(PF), 'C5 lecture ratée ≠ « aucun favori » : pas de bascule de compte ; le compte retenu ne vaut que pour le même onglet');
    dit(/if \(ecrire && choisisC\.length === 0\) setEcrire\(false\)/.test(PF), 'C6 sélection vidée feuille ouverte : « Écrire » remis à faux');
    dit(/p\.porte && !\(\(vueMessages \|\| \(v4 && !ordinateur\)\) && !toutVoir\) \? <span className="vfp-pilule vfp-raison"/.test(PF), 'C7 Messages → Favoris : la raison de la porte une seule fois (le bandeau)');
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

  console.log('\n── E. Messages → Favoris : la liste, la barre, les cibles, les couleurs');
  await essaie('E', async () => {
    const FM = sansCommentaires(lire('src/messages/FavorisMessages.jsx'));
    dit(/setArticle\(String\(a\.itemId/.test(FM) && !/setCherche\(String\(a\.titre/.test(FM) && /String\(x\.itemId \|\| ''\) === article/.test(FM), 'E1 « Les plus aimés » filtre par identifiant d’annonce, jamais par le titre (§5)');
    dit(/personnes=\{montrees\}/.test(FM), 'E2 les chiffres comptent les personnes montrées (hors indisponibles)');
    dit(!/poserChoix\(toutVuCoche \? new Set\(\) : new Set\(cochablesVus/.test(FM) && /for \(const x of cochablesVus\) s\.delete\(x\.cle\)/.test(FM), 'E3 « Tout cocher » (ordinateur) ajoute ou retire les visibles, jamais le choix caché par un filtre');
    const PF = sansCommentaires(lire('src/favorisPilote/PiloteFavoris.jsx'));
    dit(/avantSeul\.current = choixC/.test(PF) && /poserChoixC\(a\)/.test(PF), 'E4 « À cette personne seule » : la sélection d’avant rétablie si la feuille se ferme sans envoi');
    const CSS = lire('src/messages/favoris-messages.css');
    dit(/\.vmf-barre\[data-vmf-n="0"\] \.vmf-barre-sel:not\(:empty\), \.vmf-barre-sel\[data-vmf-plein\] \{ display: block/.test(CSS) && /barreEtat \|\| !n \? null : <Bouton variante="teinte"/.test(FM), 'E5 au téléphone : la limite et « Choisis… » se disent, plus de « Programmer » éteint sans raison');
    const RO = lire('src/natif/refonte-onglets.css');
    dit(/nJours=\{ordinateur \? 14 : 7\}/.test(FM) && /\.ro-fav\.ro-ts \.ro-cols\.is-petit\.is-choix \.ro-col \{ min-width: 44px; \}/.test(RO), 'E6 « Par jour » au téléphone : 7 jours sur toute la largeur, ≥ 44 px au doigt');
    const RM = lire('src/natif/refonte-modifier.css');
    dit(/@media \(pointer: coarse\) \{[\s\S]{0,200}\.vft-cherche/.test(RM) && /\.vft-menu > summary \{ width: 44px; height: 44px; \}/.test(RM), 'E7 tableau sur tablette tactile : cibles à 44 px');
    const PC = lire('src/favorisPilote/pilote.css');
    dit(!/#0B7A80|#5BC6CC/i.test(PC) && !/\.vmf-ton-teal \{[^}]*--n-teal/.test(CSS) && !/\.vmf-programme \{[^}]*--n-teal/.test(CSS), 'E8 aucun teal sur un état, un texte ou une carte (barre auto, « En file », programmé)');
    dit(/tr\('mf\.prog\.regleCourt'\)/.test(FM) && /<Pourquoi[^>]*>\{tr\('mf\.prog\.regle'\)\}<\/Pourquoi>/.test(FM), 'E9 « Programmer » : une phrase courte, la règle sous « Pourquoi ? »');
    const fr = lire('src/i18n/langues/fr/messagesFavoris.js');
    dit(!/\(!n && etatBouton !== 'envoye'\)/.test(FM), 'E11 « Envoyé » (2,4 s après un envoi) : un état, jamais un plein qui se touche sans rien faire');
    dit(/"mf\.envoyes": "Déjà contactés"/.test(fr), 'E10 la section qui mêle envoyés, déjà en conversation et à vérifier ne s’appelle plus « Message envoyé »');
  });

  console.log('\n── F. Les textes : justes, accordés, avec leur geste');
  await essaie('F', async () => {
    const P = await import(pathToFileURL(path.join(R, 'src/favorisPilote/pilote.js')));
    const m = ['nav-muette', 'nav-autre-vrm', 'passu'].map((r) => P.raisonPorte({ ok: false, raison: r }));
    dit(m[0] === 'muette' && m[1] === 'autreVrm' && m[2] === 'passu', 'F1 porte : une extension muette n’est pas « pas connectée », un autre VRM est dit', m);
    const fr = await import(pathToFileURL(path.join(R, 'src/i18n/langues/fr/favorisPilote.js')));
    dit(!/pas sue/.test(fr.default['fp.raison.passu'] || '') && /recharge/i.test(fr.default['fp.raison.muette'] || ''), 'F2 « Extension pas sue » (jargon) remplacé par une phrase avec le geste');
    const RB = await import(pathToFileURL(path.join(R, 'src/robotFavoris.js')));
    const src = sansCommentaires(lire('src/robotFavoris.js'));
    dit(/'fini_rien_1'/.test(src) && /'sautes_1'/.test(src), 'F3 robot : « 1 laissé », jamais « 1 laissés »');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const d = (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/robotFavoris15dec.js`)))).default;
      dit(d['robotfav.fini_rien_1'] && d['robotfav.sautes_1'], 'F3 ' + l + ' : les deux phrases au singulier existent');
      const c = (await import(pathToFileURL(path.join(R, `src/i18n/langues/${l}/favorisCentre.js`)))).default;
      dit(c['fc.e.remontee.mini'] && c['fc.e.remontee.regle'] && !/\b(au|al) (ta|tu|la tua) /.test(c['fc.e.remontee.regle']), 'F4 ' + l + ' : « remontée à ta règle générale » (jamais « au ta règle »)', c['fc.e.remontee.regle']);
    }
    void RB;
    dit(/tr\('fc\.e\.remontee\.' \+/.test(lire('src/favorisPilote/FeuilleEcrire.jsx')), 'F4 la feuille Écrire prend la phrase entière');
    // F5 (§4.4) les captures de la cloche lues PROJETÉES, jamais `select=owner,data` (l'archive porte creations et lecturesLiees).
    const FV = await import(pathToFileURL(path.join(R, 'src/favorisVinted.js')));
    const urls = [];
    await FV.lireFavorisVinted({ uid: '123', owner: 'o', ownerActuel: () => 'o', base: 'https://x', headers: {}, fetcher: async (u) => { urls.push(u); return { ok: true, json: async () => [] }; } });
    dit(urls.length === 2 && urls.every((u) => !/select=[^&]*\bdata\b(?!->)/.test(u) && !/creations|lecturesLiees/.test(u)), 'F5 cloche et archive : lecture projetée, jamais select=data', urls);
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-favoris-revue-29dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
