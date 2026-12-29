// La règle de LIKE de Postgres pour les faux PostgREST des audits et des bancs (4 déc., R9) :
// `*` (PostgREST) et `%` = une suite quelconque, `_` = UN caractère quelconque, `\x` = x à la lettre.
// Depuis `prefixeLike` (src/motifLike.js) un préfixe arrive échappé (`email\_bord\_*`) : un faux serveur
// qui échappait la barre oblique ne rendait plus rien.
'use strict';
function likeRegex(motif, flags = '') {
  let s = '^';
  const m = String(motif);
  for (let i = 0; i < m.length; i++) {
    const c = m[i];
    if (c === '\\' && i + 1 < m.length) { s += m[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; }
    if (c === '*' || c === '%') s += '.*';
    else if (c === '_') s += '.';
    else s += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(s + '$', flags);
}
// (28 déc., 5.818) L'adresse telle qu'un audit la nomme : `harvest\\_35\\_txn\\_*` et `harvest_35_txn_*` désignent la même famille. Sans quoi
// une panne simulée (« les détails sont illisibles ») ne touche plus la lecture qu'elle vise, et l'audit juge une base saine.
const nomLisible = (u) => String(u).replace(/(?:\\|%5C)_/gi, '_');
module.exports = { likeRegex, nomLisible };
