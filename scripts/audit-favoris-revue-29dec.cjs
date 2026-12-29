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

  console.log(`\n${ko ? '❌' : '✅'} audit-favoris-revue-29dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
