// ════════════════════════════════════════════════════════════════════════════
//  LE MAGASIN DE DONNÉES — UNE LIGNE, UN ENDROIT (30 nov., lot S1a « magasin local »)
// ════════════════════════════════════════════════════════════════════════════
//  Diagnostic (docs/passation/2026-11-30-structure-donnees.md §1.3) : à l'ouverture, la MÊME ligne `app_data`
//  partait 5 à 8 fois sur le réseau sous des PROJECTIONS différentes (`vc_listings` ×7–8, `vc_ventes` ×5–6),
//  chaque lecteur gardant SA copie dans SON état. Ici, un seul endroit, sans React, tient chaque ligne lue :
//
//    { etat, source, lu, seq }
//      etat   : undefined jamais lu · null le serveur dit « pas de ligne » · objet `{ id, owner, data }`
//      source : 'serveur' (relue) · 'appareil' (gardée sur l'appareil, PAS relue)
//      lu     : l'heure de la lecture (serveur) ou de la dernière confirmation (appareil)
//      seq    : l'ordre de DÉPART de la lecture serveur qui l'a posée
//
//  ⚠️ LA RÈGLE D'ÉCRITURE DU MAGASIN, UNIQUE (`plusRiche`) — chaque lecteur en avait une version à lui :
//    · une lecture ratée n'écrit RIEN (`etat === undefined` refusé) : « rien lu ne vaut pas rien » (§4.1, §5) ;
//    · une copie de l'appareil ne remplace JAMAIS une valeur relue du serveur ; le serveur remplace toujours la copie ;
//    · entre deux lectures du serveur, celle partie la PREMIÈRE ne remplace pas celle partie après (une réponse
//      lente arrivée en retard porterait un état plus vieux) — c'est la forme « partiel n'écrase pas complet » du
//      magasin : le magasin ne garde que la projection LARGE de la famille (src/magasin/familles.js), jamais une
//      projection plus pauvre, et la liste elle-même n'est écrite en base que par l'extension, sous SON
//      `listePlusRiche` (§4.2) ; ce que le serveur rend après cette garde fait foi.
//  Une valeur `source:'appareil'` n'est servie à AUCUNE lecture réseau (src/magasin/servir.js) : seuls les écrans
//  qui l'affichent marquée « relu il y a… » (`useLigne`) la voient, jamais un total sûr ni un geste qui écrit.
// ════════════════════════════════════════════════════════════════════════════

const VIDE = Object.freeze({ etat: undefined, source: null, lu: null, seq: 0 });

export function plusRiche(avant, nouvelle) {
  if (!nouvelle || nouvelle.etat === undefined) return false;
  if (nouvelle.source !== 'serveur' && nouvelle.source !== 'appareil') return false;
  if (nouvelle.source === 'appareil' && nouvelle.etat === null) return false;   // une copie n'est jamais « pas de ligne »
  if (!avant || avant.etat === undefined) return true;
  if (nouvelle.source === 'appareil') return avant.source === 'appareil' && Number(nouvelle.lu) > Number(avant.lu);
  if (avant.source === 'appareil') return true;
  return Number(nouvelle.seq) >= Number(avant.seq);
}

export function creerMagasin() {
  const lignes = new Map();
  const ecoutes = new Map();
  const tous = new Set();
  const prevenir = (id) => {
    for (const f of [...(ecoutes.get(id) || [])]) { try { f(); } catch (_) {} }
    for (const f of [...tous]) { try { f(id); } catch (_) {} }
  };
  return {
    lire(id) { return lignes.get(String(id)) || VIDE; },
    // Rend true si la valeur est posée (règle `plusRiche`). Une valeur identique (même texte) ne change pas
    // l'identité de l'entrée : un écran abonné ne se re-rend pas pour rien (« mêmes valeurs ⇒ même identité »).
    poser(id, etat, { source, lu, seq = 0 } = {}) {
      const k = String(id);
      const avant = lignes.get(k);
      const nouvelle = { etat, source, lu: Number.isFinite(lu) ? lu : Date.now(), seq };
      if (!plusRiche(avant, nouvelle)) return false;
      if (avant && avant.source === source) {
        let pareil = false;
        try { pareil = JSON.stringify(avant.etat) === JSON.stringify(etat); } catch (_) { pareil = false; }
        if (pareil) { avant.lu = nouvelle.lu; avant.seq = Math.max(avant.seq, seq); return true; }
      }
      lignes.set(k, nouvelle);
      prevenir(k);
      return true;
    },
    // Changement de compte VRM, déconnexion : tout part.
    oublier() { const ids = [...lignes.keys()]; lignes.clear(); for (const id of ids) prevenir(id); },
    ecouter(id, f) {
      const k = String(id);
      if (!ecoutes.has(k)) ecoutes.set(k, new Set());
      ecoutes.get(k).add(f);
      return () => { const s = ecoutes.get(k); if (s) { s.delete(f); if (!s.size) ecoutes.delete(k); } };
    },
    ecouterTout(f) { tous.add(f); return () => tous.delete(f); },
    ids() { return [...lignes.keys()]; },
  };
}

// L'instance de l'app (une par page).
let _m = null;
export function magasinApp() { if (!_m) _m = creerMagasin(); return _m; }
