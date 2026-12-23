// (19 déc., lot onglets-sites, audit design §7 « Annonces eBay → Promotion ») « Pas lu » se dit UNE fois en tête.
// L'écran Promotion empile cinq lectures eBay (réglage, frais, publicité, promotion, remises) : une panne d'eBay les faisait
// toutes écrire leur « pas lu » (4 fois sur un écran). Chaque bloc SIGNALE ici sa lecture ratée ; à partir de DEUX, une seule
// rangée en tête dit « Pas lu chez eBay » (la raison du premier, « Réessayer » qui relit tout) et chaque bloc ne garde qu'un « — »
// (ses attributs `data-pas-su`, « Reconnecter eBay » restent). Un seul bloc en panne le dit lui-même, comme avant.
// « Pas su » ne vaut pas « rien » : aucun chiffre n'est posé à la place du « — ».
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';

const Ctx = createContext(null);

export function PasLuUneFois({ children }) {
  const [pannes, setPannes] = useState({});        // { cle: raison|'' } — les blocs dont la lecture a raté
  const [tour, setTour] = useState(0);
  const signaler = useCallback((cle, oui, raison) => setPannes((p) => {
    if (!oui) { if (!(cle in p)) return p; const n = { ...p }; delete n[cle]; return n; }
    return p[cle] === (raison || '') ? p : { ...p, [cle]: raison || '' };
  }), []);
  const cles = Object.keys(pannes);
  const groupe = cles.length >= 2;
  return (
    <Ctx.Provider value={{ signaler, groupe }}>
      {groupe ? (
        <Groupe attrs={{ 'data-pas-lu-tete': String(cles.length) }}>
          <Rangee titre={tr('plu.titre')} sousTitre={cles.map((c) => pannes[c]).find(Boolean) || ''} sousLignes={2} valeur="—"
            fin={<Bouton variante="teinte" onClick={() => { setPannes({}); setTour((t) => t + 1); }} attrs={{ 'data-pas-lu-reessayer': '' }}>{tr('plu.reessayer')}</Bouton>}/>
        </Groupe>
      ) : null}
      <React.Fragment key={tour}>{children}</React.Fragment>
    </Ctx.Provider>
  );
}

// Un bloc dit sa lecture : `oui` = ratée. Rend vrai quand la tête le dit déjà (le bloc ne garde alors qu'un « — »).
export function usePasLu(cle, oui, raison) {
  const c = useContext(Ctx);
  const signaler = c && c.signaler;
  useEffect(() => {
    if (!signaler) return undefined;
    signaler(cle, !!oui, raison);
    return () => signaler(cle, false);
  }, [signaler, cle, oui, raison]);
  return !!(c && c.groupe && oui);
}
