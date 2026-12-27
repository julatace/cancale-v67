// UNE CONVERSATION VINTED A DEUX NOMS (27 déc. 2026, audit) : son n° d'avant, et l'uuid de la nouvelle messagerie — depuis décembre, les conversations
// neuves n'ont plus que l'uuid. Le serveur n'acceptait que les n° : ni message ni offre d'un nouvel acheteur ne sonnait. Une identité, jamais une ressemblance.
const str = (v) => String(v == null ? '' : v).trim();
const RE_N = /^\d{1,20}$/, RE_U = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const estConv = (v) => RE_N.test(str(v)) || RE_U.test(str(v));
export const nomConv = (v) => str(v).toLowerCase();
// La clé d'un registre rangé en JSON (`push_serveur_vu.c`) : « k… », sans tiret (un tiret casse un chemin `->`).
export const cleRegistreConv = (v) => 'k' + nomConv(v).replace(/-/g, '_');
// Le fil rangé de CETTE conversation : par sa ligne (n°), ou par l'uuid qu'il porte (il peut être rangé sous son n°).
export const filtreFil = (compte, conv) => (RE_U.test(str(conv)) ? `id=like.harvest_${compte}_conv_*&data->payload->conversation->>uuid=eq.${nomConv(conv)}` : `id=eq.harvest_${compte}_conv_${str(conv)}`);
// La ligne lue est-elle bien CETTE conversation ? (`cid` = son id, `uu` = son uuid)
export const memeConv = (r, conv) => !!r && [r.cid, r.uu].some((x) => x != null && nomConv(x) === nomConv(conv));
