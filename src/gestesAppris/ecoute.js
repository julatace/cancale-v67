// ── LES GESTES APPRIS PAR « VRM APPRENTIE » (19 déc. 2026, Julien : « une extension à part qui va apprendre tous les
//    faits et gestes pour publier une annonce sur Le Bon Coin et sur Vestiaire Collective ») ──
// L'extension apprentie (vrm-apprentie-extension/) n'a AUCUNE session VRM : son pont (pont-vrm.js) poste dans CETTE page
// les gestes appris, déjà rebâtis sans aucune valeur ; ici, avec la session du vendeur, on les rebâtit UNE SECONDE FOIS
// par la MÊME règle (vrm-apprentie-extension/regle.js, `ficheSure` : liste blanche, rien qui n'a pas la forme attendue),
// puis on les écrit dans la ligne dédiée `vrm_gestes_appris` (comparer-et-échanger, jamais `main`), et on répond
// « rangés » avec les identifiants ÉCRITS. Une lecture ratée n'écrit rien et ne répond rien (le pont redemande).
// Forme de la ligne : { v: 1, sites: { leboncoin: <fiche>, vestiaire: <fiche> }, anciens: [<résumé>…10] } — la fiche la
// plus récente d'un site est celle que l'extension principale rejouera (docs/passation/2026-12-19-extension-apprentie.md).
import '../../vrm-apprentie-extension/regle.js';
import { modifierLigne } from '../ligneCas.js';

export const LIGNE_GESTES = 'vrm_gestes_appris';
const R = () => globalThis.VrmApprentieRegle;

// Pur : la ligne d'après, une fois les fiches posées (la plus récente par site gagne ; l'ancienne va dans `anciens`).
export function poserGestes(data, fiches) {
  const d = data && typeof data === 'object' ? JSON.parse(JSON.stringify(data)) : {};
  const sites = d.sites && typeof d.sites === 'object' ? d.sites : {};
  const anciens = Array.isArray(d.anciens) ? d.anciens : [];
  let change = false;
  for (const f of fiches) {
    const cur = sites[f.site];
    if (cur && cur.id === f.id) continue;
    if (cur && Date.parse(cur.appris) > Date.parse(f.appris)) { anciens.unshift({ site: f.site, id: f.id, appris: f.appris, etapes: f.resume.etapes }); change = true; continue; }
    if (cur) anciens.unshift({ site: cur.site, id: cur.id, appris: cur.appris, etapes: cur.resume && cur.resume.etapes });
    sites[f.site] = f; change = true;
  }
  if (!change) return undefined;
  return { ...d, v: 1, sites, anciens: anciens.slice(0, 10), at: new Date().toISOString() };
}

export function ecouterGestesAppris(ctx) {
  if (typeof window === 'undefined') return () => {};
  let occupe = false;
  const surMessage = async (ev) => {
    if (ev.source !== window || ev.origin !== window.location.origin || !ev.data || ev.data.__vrmApprentie !== 'gestes' || occupe) return;
    const reqId = typeof ev.data.reqId === 'string' ? ev.data.reqId.slice(0, 40) : '';
    const regle = R();
    if (!regle || !reqId) return;
    const fiches = (Array.isArray(ev.data.gestes) ? ev.data.gestes : []).slice(0, 20).map((g) => regle.ficheSure(g)).filter(Boolean);
    if (!fiches.length) return;
    occupe = true;
    try {
      const c = typeof ctx === 'function' ? ctx() : ctx;
      const r = await modifierLigne(LIGNE_GESTES, (d) => poserGestes(d, fiches), c);
      if (!r) return;                       // pas su : rien d'écrit, rien de répondu
      const ids = fiches.map((f) => f.id);  // écrits, ou déjà là (rien à écrire)
      window.postMessage({ __vrmApprentie: 'gestes:ranges', reqId, ids }, window.location.origin);
    } finally { occupe = false; }
  };
  window.addEventListener('message', surMessage);
  return () => window.removeEventListener('message', surMessage);
}
