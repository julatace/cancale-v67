// ════════════════════════════════════════════════════════════════════════════
//  MOTIF `like` EXACT — le `_` de LIKE est un JOKER (n'importe quel caractère)
// ════════════════════════════════════════════════════════════════════════════
// (4 déc., chantier R9) `id=like.email_bord_*` attrapait aussi `email_bordretour_…`
// et `email_bordebay_…` (le `_` après « bord » valait « r » ou « e ») ; `plantage_*`
// attrapait `plantages_terrain_…` ; `coffre_35_*` attrapait le coffre du compte « 352 ».
// Un préfixe se donne donc ÉCHAPPÉ : `\_` (barre oblique inverse BRUTE dans l'URL —
// le navigateur et Node la gardent telle quelle, PostgREST la passe à Postgres, dont
// LIKE l'entend comme « le caractère suivant, littéral »). Un `%` littéral devient
// `\%25`. Une seule règle, partagée par l'app et le serveur (api/ l'importe) ;
// l'extension en porte une copie (`prefixeLike` de background.js) tenue identique par
// scripts/audit-like-joker.cjs, qui vérifie aussi qu'AUCUN motif du code n'attrape une
// autre famille de lignes.
export const echapperLike = (t) => String(t).replace(/[\\%_]/g, (c) => '\\' + c);
export const prefixeLike = (prefixe) => echapperLike(prefixe).replace(/%/g, '%25') + '*';
