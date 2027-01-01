// (1er janv. 2027) L'OFFRE SERVIE aux bancs écrits avant l'abonnement. Sans réponse à `/api/compte?mode=abonnement`, l'app dit
// « VRM n'a pas pu lire ton offre » et n'ouvre ni Factures ni Registres : ces bancs attendaient 30 s un écran fermé, sans rien mesurer.
// La réponse est celle de design-passe.cjs (le propriétaire de l'installation : tout est ouvert). `corpsApi(url, autre)` : l'offre
// pour cette route, `autre` pour les autres.
'use strict';
const OFFRE = { ok: true, proprietaire: true, acces: true };
const corpsApi = (url, autre = '{"pret":true}') => (/[?&]mode=abonnement/.test(String(url)) ? JSON.stringify(OFFRE) : autre);
module.exports = { OFFRE, corpsApi };
