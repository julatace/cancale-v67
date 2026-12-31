// ── src/natif/RelierAchatFiche.jsx — « RELIER À UNE VENTE OU UNE ANNONCE » DANS LA FICHE D'UN ACHAT (31 déc., v18-lotapp3) ──────────
// Posé UNE fois sous la liste d'Achats (comme `ArriveAFiche`) : la fiche d'un achat arrivé et LIBRE (la règle `peutRelier` d'Achats,
// celle du menu de ligne de l'ordinateur) porte UN bouton qui ouvre LE tableau, CET achat choisi (son n° de transaction — une
// identité). Rien n'est relié ici : c'est SON toucher sur le tableau, puis « Oui ». Au téléphone, il n'y avait plus aucune entrée.
import React from 'react';
import DansFiche, { useFicheOuverte } from '../DansFiche.jsx';
import { cleLigne } from '../ficheLigne.js';
import { Bouton } from './Bouton.jsx';
import { tr } from '../i18n/index.js';

const cleDe = (x) => cleLigne({ contexte: 'achat', site: 'vinted', cle: 'b' + x.cle });

export function RelierAchatFiche({ lignes, peutRelier, onRelier }) {
  const { l } = useFicheOuverte();
  const ligne = React.useMemo(() => {
    if (!l || !Array.isArray(lignes)) return null;
    return lignes.find((x) => x && x.cle && cleDe(x) === l.cle) || null;
  }, [l, lignes]);
  // La fiche SANS article (src/FichePaire.jsx, « Pas encore relié ») porte déjà SON bouton : jamais deux fois le même geste.
  const ref = React.useRef(null);
  const [deja, setDeja] = React.useState(false);
  React.useLayoutEffect(() => {
    const fiche = ref.current && ref.current.closest ? ref.current.closest('[data-fiche-paire]') : null;
    const d = !!(fiche && fiche.querySelector('[data-fiche-pas-relie]'));
    setDeja((x) => (x === d ? x : d));
  }, [l, ligne]);
  if (!ligne || !ligne.o || ligne.o.transaction_id == null || typeof peutRelier !== 'function' || typeof onRelier !== 'function' || !peutRelier(ligne)) return null;
  const tx = String(ligne.o.transaction_id);
  return (
    <DansFiche cle={cleDe(ligne)} place="contexte" seulementFiche>
      <span ref={ref} data-fiche-relier-place="" style={{ display: 'contents' }}>
        {deja ? null : <Bouton variante="plein" large onClick={() => onRelier(ligne)} attrs={{ 'data-fiche-relier-achat': tx }}>{tr('fiche.relierAchat')}</Bouton>}
      </span>
    </DansFiche>
  );
}
export default RelierAchatFiche;
