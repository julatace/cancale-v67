// (27 déc. 2026, lot v18-iphone) VENTES, onglets « Retours » et « Litiges » : le même article était dessiné deux fois (sa carte de retour, avec ses
// gestes, puis sa rangée de vente). Les cartes du haut publient ici les ventes qu'elles MONTRENT, par leur n° de transaction (§5, jamais un
// titre) ; la liste dessous ne les redit pas. Une carte repliée ou partie ne publie plus rien : la rangée revient.
import React from 'react';
const par = new Map(), abonnes = new Set();
const prevenir = () => { for (const f of abonnes) { try { f(); } catch (_) { /* rien */ } } };
export function usePublierMontrees(txs) {
  const id = React.useId(), cle = [...new Set((txs || []).map((t) => String(t || '').trim()).filter((t) => /^(\d{4,24}|ebay:[\w!-]{4,60})$/.test(t)))].sort().join(',');
  React.useEffect(() => { if (!cle) return undefined; par.set(id, cle.split(',')); prevenir(); return () => { par.delete(id); prevenir(); }; }, [id, cle]);
}
export const montreesVentes = () => new Set([...par.values()].flat());
export function useMontreesVentes() { const [, maj] = React.useReducer((n) => n + 1, 0); React.useEffect(() => { abonnes.add(maj); return () => { abonnes.delete(maj); }; }, []); return montreesVentes(); }
