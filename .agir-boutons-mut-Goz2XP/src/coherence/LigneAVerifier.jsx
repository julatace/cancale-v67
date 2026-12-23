// ══════════════════════════════════════════════════════════════════════════════
//  « À VÉRIFIER » — UNE LIGNE DISCRÈTE À L'ENDROIT CONCERNÉ (11 déc., lot coherence-donnees)
//  La garde (src/coherence/invariants.js) a trouvé des données qui se contredisent
//  pour CET écran (`famille`) : une seule rangée sobre (v4), le nombre, la première
//  raison, le reste sous « Pourquoi ? », un geste qui MÈNE quelque part. Jamais une
//  carte de reproche (§2.10) : rien n'est dit quand tout se tient. Textes par tr().
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { Actions, Pourquoi } from '../natif/Actions.jsx';
import { aVerifierDe } from './invariants.js';
import { lireJournal, suivreJournal } from './journal.js';

const aller = (u) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: String(u || '').replace(/^\//, '') })); } catch (_) {} };

export function useJournalCoherence() {
  const [j, setJ] = React.useState(() => lireJournal());
  React.useEffect(() => suivreJournal(setJ), []);
  return j;
}

export default function LigneAVerifier({ famille, Icon = null }) {
  const j = useJournalCoherence();
  const familles = Array.isArray(famille) ? famille : [famille];
  const liste = familles.flatMap((f) => aVerifierDe(j && j.resultat, f));
  if (!liste.length) return null;
  const n = liste.reduce((t, x) => t + x.n, 0);
  const x = liste[0];
  const titre = tr('coherence.ligne', { n });
  const sous = tr(`coherence.r.${x.cle}`, { n: x.n });
  return (
    <Groupe attrs={{ 'data-coherence-a-verifier': familles.join(' '), 'data-coherence-n': String(n), 'data-coherence-cles': liste.map((y) => y.cle).join(' ') }}>
      <Rangee icone={Icon ? <Icon name="alert" size={22}/> : null} titre={titre} sousTitre={sous} sousLignes={2} ton="neutre"
        attrs={{ 'data-coherence-rangee': '', 'aria-label': [titre, sous].join(' · ') }}/>
      <Pourquoi attrs={{ 'data-coherence-pourquoi': '' }}>
        <p>{tr('coherence.pourquoi')}</p>
        {liste.map((y) => <p key={y.cle} data-coherence-cle={y.cle} data-coherence-cle-n={String(y.n)}>{tr(`coherence.r.${y.cle}`, { n: y.n })} — {tr(`coherence.d.${y.cle}`)}</p>)}
      </Pourquoi>
      <Actions className="n-actions-cible" elements={[{ cle: 'voir', icone: Icon ? <Icon name="search" size={18}/> : null, libelle: tr('coherence.voir'), onClick: () => aller(x.aller), attrs: { 'data-coherence-voir': x.cle } }]}/>
    </Groupe>
  );
}
