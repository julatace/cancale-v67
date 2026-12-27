// (26 déc. 2026, lot ro-relier) Le registre des liens figés vu par un écran : la chaîne se complète toute seule quand l'identité
// est certaine, et un lien perdu (jamais délié) revient. Règle : ./lienFige.js · rangement : ./lienFigeStore.js.
import React from 'react';
import { abonnerLiens, liensFiges, modifierLiens, lectureLiens } from './lienFigeStore.js';
import { completerChaines, liensAReposer, lireRegistre, estActif } from './lienFige.js';

export function useRegistreLiens() {
  const [reg, setReg] = React.useState(liensFiges);
  React.useEffect(() => { const f = () => setReg(liensFiges()); f(); return abonnerLiens(f); }, []);
  return reg;
}

// Une minute entre deux lectures de la base qui disent toutes les deux « relié » : pendant qu'un « Délier » fait sur un autre
// appareil voyage encore, rien n'est remis.
const ECART_PERDU_MS = 60000;
const perdusVus = new Map();   // clé d'entrée → heure de la première lecture qui la dit reliée alors que rien ne la porte
export function confirmerPerdu(cle, maintenant = Date.now(), lu = lectureLiens()) {
  if (!lu.luA) return false;
  if (!perdusVus.has(cle)) { perdusVus.set(cle, maintenant); return false; }
  return lu.luA - perdusVus.get(cle) >= ECART_PERDU_MS;
}

// ventes : la liste LUE (ou null) ; idfDe(o) : l'annonce que Vinted donne à cette vente (transaction → item_id) ; etatDe(o) :
// 'ok' | 'annulee' ; annonces : { id: item } ; reprises : { nouvelle: ancienne } ; reposer(l) : écrit dans les anciens registres.
export function useLiensFiges({ actif = true, ventes, idfDe, etatDe, copieVente, annonces, reprises, fiches, ventesOv, reposer }) {
  const reg = useRegistreLiens();
  React.useEffect(() => {
    if (!actif || !Array.isArray(ventes)) return undefined;
    const t = setTimeout(() => {
      const l = Object.values(lireRegistre(reg).l).filter(estActif); if (!l.length) return;
      // Seulement les ventes qui touchent une chaîne : des milliers de ventes lues, quelques dizaines de liens.
      const an = new Set(), tx = new Set(); for (const x of l) for (const p of Object.keys(x.p || {})) (p[0] === 'a' ? an : tx).add(p.slice(2));
      const suite = Object.entries(reprises || {}); for (let i = 0, n = -1; i < 20 && n !== an.size; i++) { n = an.size; for (const [b, a] of suite) if (an.has(String(a))) an.add(String(b)); }
      const utiles = [], lues = {}; const lire = (id) => { const it = annonces && annonces[id]; if (it) lues[id] = it; };
      for (const o of ventes) { if (!o || o.transaction_id == null) continue; const k = String(o.transaction_id), idf = idfDe(o); if (!tx.has(k) && !(idf && an.has(String(idf)))) continue;
        utiles.push({ tx: k, idf: idf || '', etat: etatDe(o), ...copieVente(o) }); if (idf) lire(String(idf)); }
      for (const id of an) lire(id);
      modifierLiens((r) => completerChaines(r, { ventes: utiles, annonces: lues, reprises: reprises || {} }));
      const aPoser = liensAReposer(reg, { fiches, ventesOv, sur: (cle) => confirmerPerdu(cle) });
      if (aPoser.length && typeof reposer === 'function') reposer(aPoser);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, reg, ventes, annonces, reprises, fiches, ventesOv]);
  return reg;
}
