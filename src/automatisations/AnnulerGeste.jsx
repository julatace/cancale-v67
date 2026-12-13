// ── src/automatisations/AnnulerGeste.jsx — « Annuler » sur une ligne de « Ce que VRM a fait » (13 déc., apercu-annuler) ──
// La règle : src/automatisations/annuler.js (`annulation`). Réversible ⇒ un bouton, SA confirmation, puis le chemin existant
// (`envoyerGeste` : la porte `peutAgir`, la file, l'extension et ses gardes) ; l'issue RELUE de la commande sous la ligne.
// Irréversible ⇒ aucun bouton, « ne s'annule pas » sous « Pourquoi ? ». Rien d'autre n'est envoyé d'ici.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton, Feuille, Pourquoi } from '../natif/index.js';
import { BoutonAgir, IssueOuSuivi, LigneSuivi } from '../agir/Agir.jsx';
import { envoyerGeste } from '../agir/porte.js';
import { annulation, cleEntree, avecAnnulation } from './annuler.js';

const eurC = (c) => (Number.isInteger(c) ? (c / 100).toLocaleString(undefined, { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 }) : '—');

// `entree` : la ligne du journal ; `tous` : tout le journal lu ; `annulations` : le registre `vrm_annulations` ;
// `poser(reg)` : range le registre (ligne `main`) ; `article` : « N°12 » (sa fiche), sinon null.
export function AnnulerGeste({ entree, tous, annulations, poser, article = null }) {
  const [confirmer, setConfirmer] = React.useState(false);
  const [issue, setIssue] = React.useState(null);
  const a = annulation(entree, tous, annulations);
  if (!a) return null;
  if (a.non === 'irreversible') return <Pourquoi attrs={{ 'data-annuler': 'irreversible' }}><p>{tr('annuler.irreversible')}</p><p>{tr('annuler.irreversiblePq')}</p></Pourquoi>;
  if (a.non === 'a-bouge') return <span className="vrm-sec-sous" data-annuler="a-bouge">{tr('annuler.aBouge')}</span>;
  if (a.non) return null;   // déjà annulée (sa ligne « Annulé par toi » le dit) ; entrée incomplète : rien de deviné
  const nom = article || tr('annuler.annonce');
  const partir = async () => {
    setConfirmer(false);
    const r = await envoyerGeste({ site: 'vinted', compte: a.compte, geste: a.geste, distGeste: a.distGeste, args: a.args, confirme: true, num: String(article || '').replace(/^N°/, '') });
    setIssue(r);
    if (r && r.ok && r.id) poser(avecAnnulation(annulations, cleEntree(entree), { at: Date.now(), cmd: r.id, type: entree.type, id: a.id, compte: a.compte }));
  };
  return (
    <span className="vrm-annuler" data-annuler={a.distGeste}>
      {!issue || !issue.ok ? <BoutonAgir site="vinted" compte={a.compte} geste={a.geste} par="file" taille="compact" onClick={() => setConfirmer(true)}
        attrs={{ 'data-annuler-bouton': a.id }}>{tr('annuler.bouton')}</BoutonAgir> : null}
      <IssueOuSuivi issue={issue} onVue={null}/>
      {confirmer ? <Feuille ouverte titre={tr('annuler.titre')} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={partir} attrs={{ 'data-annuler-oui': a.id }}>{tr('annuler.oui')}</Bouton>}>
        {a.distGeste === 'modifier'
          ? <><p className="vrm-agir-feuille-p" data-annuler-prix={`${a.versC}>${a.deC}`}><b>{tr('annuler.prix', { num: nom, de: eurC(a.deC) })}</b></p>
              <p className="vrm-agir-feuille-p">{tr('annuler.prixGarde', { vers: eurC(a.versC) })}</p></>
          : <p className="vrm-agir-feuille-p" data-annuler-afficher={a.id}><b>{tr('annuler.afficher', { num: nom })}</b></p>}
      </Feuille> : null}
    </span>
  );
}

// La ligne de SON annulation dans le journal : l'issue relue de SA commande (jamais « fait » sur un simple dépôt).
export function SuiviAnnulation({ cmd }) {
  return cmd ? <LigneSuivi id={cmd}/> : null;
}
