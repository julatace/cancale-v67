// (13 déc., Julien : « les transporteurs à chaque fois et le point de relais dans lequel le colis va arriver … Kops le fait …
// tu mets le point d'arrivée à côté du colis ») LE POINT RELAIS D'ARRIVÉE D'UNE VENTE — la ligne `vrm_ventes_relais` écrite par
// l'extension (5.644, `noterRelaisVente`) : { relais: { 'uid:tx': { nom, rue, cp, ville, transporteur, at } } }. Une vente se
// relie à SON point par SON n° de transaction et le compte (une identité, §5) — jamais par un titre. Domicile ou point pas encore
// choisi : aucune entrée, rien montré (jamais « — » sur chaque rangée).
import React from 'react';

export const REQ_VENTES_RELAIS = '/rest/v1/app_data?id=eq.vrm_ventes_relais&select=r:data->relais';
const txt = (x, n) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');

// La réponse de la base → la table { 'uid:tx': { nom, ville, cp, transporteur } } ; illisible ⇒ null (« pas su »), aucune ligne ⇒ {}.
export function tableVentesRelais(j) {
  if (!Array.isArray(j)) return null;
  const r = j[0] && j[0].r && typeof j[0].r === 'object' && !Array.isArray(j[0].r) ? j[0].r : {};
  const out = {};
  for (const [k, v] of Object.entries(r)) {
    if (!/^\d{1,20}:\d{4,20}$/.test(k) || !v || typeof v !== 'object') continue;
    const nom = txt(v.nom, 80);
    if (!nom) continue;
    out[k] = { nom, ville: txt(v.ville, 60), cp: txt(v.cp, 10), transporteur: txt(v.transporteur, 60) };
  }
  return out;
}
export function relaisDeVente(table, uid, tx) {
  if (!table || uid == null || tx == null) return null;
  return table[String(uid) + ':' + String(tx)] || null;
}

let cache = undefined, enVol = null;
const abonnes = new Set();
async function lire(base, auth) {
  if (enVol) return enVol;
  enVol = (async () => {
    try { const r = await fetch(base + REQ_VENTES_RELAIS, { headers: auth() }); cache = r.ok ? tableVentesRelais(await r.json()) : (cache || null); }
    catch (_) { cache = cache || null; }
    enVol = null; abonnes.forEach((f) => f(cache));
    return cache;
  })();
  return enVol;
}
// La table, lue une fois puis relue quand l'extension dit « ventes » ; `undefined` tant qu'elle lit.
export function useVentesRelais(base, auth) {
  const [t, setT] = React.useState(cache);
  React.useEffect(() => {
    abonnes.add(setT);
    if (cache === undefined && base) lire(base, auth);
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'ventes' && base) lire(base, auth); };
    window.addEventListener('vrm:ext', f);
    return () => { abonnes.delete(setT); window.removeEventListener('vrm:ext', f); };
  }, [base]);   // eslint-disable-line react-hooks/exhaustive-deps
  return t;
}
