// (1er janv. 2027) Un banc qui juge des sommes « DU MOIS » avec des ventes datées « il y a N jours » n'a rien à juger les premiers jours d'un
// mois : 0 vente, 0 €, aucune porte (c'est juste, et le banc rougissait). Chargé AVANT playwright, ce fichier pose node et le navigateur au
// 15 décembre 2026, 14 h UTC (comme voir-comme) ; FAUSSE_HEURE rejoue une autre date. Aucune règle n'est changée.
'use strict';
process.env.FAUSSE_HEURE = process.env.FAUSSE_HEURE || '2026-12-15T14:00:00Z';
require('./_horloge-fausse.cjs');
