// ── VESTIAIRE · « ONT AIMÉ TES ARTICLES » (15 nov., lot favoris-sites, extension 5.392) ──
// Vestiaire NOMME chaque personne qui aime un article (« … vient d'aimer votre pièce,
// envoyez-lui un message ! ») et permet au vendeur de lui faire la première offre. Ici : par
// article, combien de personnes (des NOMBRES : l'extension garde les personnes dans CE
// navigateur), et UN geste, sur SON clic : « Faire une offre » — aperçu (photo, prix,
// montant), « Envoyer l'offre de 237 € à 3 personnes », une fois par personne, relue par
// Vestiaire. Sans recette apprise de SON propre geste : rien ne part, et on dit comment.
// Règle : src/aimesVestiaire.js ; envoi : `offrirAuxAimesVc` (background.js).
import { BoutonExtension } from './BoutonExtension.jsx';
import { BoutonAgir, issueTexte } from './agir/Agir.jsx';   // (24 nov., lot agir-tout)
import { usePeutAgir, agirOuPanneau } from './agir/porte.js';
import { Pourquoi } from './natif/Actions.jsx';
// (24 nov., lot agir-tout) L'offre aux personnes qui aiment, DEPUIS VRM : SON choix de remise (arrondie à l'euro, toujours
// sous le prix), UNE commande `aimes` au nom du compte de l'article (la file ; recette APPRISE, sinon l'extension refuse et le
// dit). Sans extension sur ce compte : le panneau, gardé.
// (7 déc., revue textes/boutons) UN toucher envoyait l'offre à TOUTES les personnes, sans question : la pastille passe
// maintenant par `agirOuPanneau` avec SA confirmation (le prix et le nombre de personnes, `aimesVc.envoyer`) ; sans son
// « Envoyer », rien ne part. Pendant la question et l'envoi, les pastilles de la rangée sont éteintes (un seul envoi).
function OffreAimesAgir({ x, confirmer = null }) {
  const [issue, setIssue] = React.useState(null);
  const [envoi, setEnvoi] = React.useState(false);
  const enVol = React.useRef(false);
  const ok = usePeutAgir('vestiaire', x.compte || '', 'favoris', 'file').ok;
  if (!ok) return <BoutonExtension className="sb-touche avc-geste" action="favoris" site="vestiaire" compte={x.compte || '*'} ids={[String(x.produit)]} attrs={{ 'data-aimes-vc-ouvrir': x.produit }}/>;
  const nPersonnes = Math.min(x.aPrevenir, PAR_TOUCHER);
  const offrir = async (r) => {
    if (enVol.current) return;
    enVol.current = true; setEnvoi(true); setIssue(null);
    try {
      const res = await agirOuPanneau({ site: 'vestiaire', compte: x.compte || '', geste: 'favoris', distGeste: 'aimes', args: { produit: String(x.produit), prix: r.cents / 100, prixAvant: x.prixCents / 100 }, num: x.numero || '',
        confirmer: () => (typeof confirmer === 'function'
          ? confirmer({ title: tr('aimesVc.envoyer', { prix: euros(r.cents), n: nPersonnes }), desc: tr('aimesVc.confirmeDesc'), ok: tr('aimesVc.confirmeOui'), cancel: tr('aimesVc.confirmeNon') })
          : Promise.resolve(false)) });
      if (res && !res.annule) setIssue(res);
    } finally { enVol.current = false; setEnvoi(false); }
  };
  return (
    <span className="avc-gestes" data-aimes-vc-app={x.produit} data-aimes-vc-envoi={envoi ? '1' : '0'} style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
      {remises(x.prixCents).slice(0, 3).map((r) => (
        <BoutonAgir key={r.p} site="vestiaire" compte={x.compte || ''} geste="favoris" par="file" taille="compact" bloque={envoi} attrs={{ 'data-aimes-vc-remise': r.p }}
          onClick={() => offrir(r)}>
          {tr('aimesVc.remise', { p: r.p, prix: euros(r.cents) })}</BoutonAgir>))}
      {issue ? <small className="vrm-agir-issue" role="status" data-agir-issue={issue.ok ? 'ok' : issue.raison || 'non'}>{issueTexte(issue)}</small> : null}
    </span>
  );
}   // (20 nov.) l'offre aux personnes qui aiment : dans l'extension
import React from 'react';
import { tr, monnaie, heure } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { montantOffre, remises, PAR_TOUCHER } from './aimesVestiaire.js';
import './styles-aimes-vestiaire.css';

const euros = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR', { maximumFractionDigits: c % 100 ? 2 : 0 }) : '—');

// (20 nov., décision de Julien) La feuille « Faire une offre » est retirée : l'offre part du panneau de l'extension.
export default function AimesVestiaire({ etat, recette, cap, versionExt = '', envoyer, Photo = null, Feuille, confirmer = null }) {
  useLangue();
  const [ouvert, setOuvert] = React.useState('');
  if (!etat || !etat.pret) return null;
  const l = etat.lignes;
  const choisie = l.find((x) => x.produit === ouvert) || null;
  return (
    <section className="avc" data-aimes-vc={l.length ? String(l.length) : etat.lu ? 'aucun' : 'pas-lu'}>
      <h3 className="avc-titre">{tr('aimesVc.titre')}{l.length ? <span className="avc-n">{etat.total}</span> : null}</h3>
      {!l.length ? (
        <p className="avc-note" data-aimes-vc-vide="">{cap === 'ok' ? tr('aimesVc.vide') : tr(cap === 'absente' ? 'aimesVc.extAbsente' : 'aimesVc.extRetard', { v: versionExt })}</p>
      ) : (
        <ul className="avc-liste">
          {l.slice(0, 30).map((x) => (
            <li key={x.produit} className="avc-ligne" data-aimes-vc-article={x.produit} data-aimes-vc-n={x.n} data-aimes-vc-prevenues={x.prevenues}>
              <span className="sb-vignette avc-photo">{x.photo && Photo ? <Photo src={x.photo}/> : null}</span>
              <span className="avc-ligne-txt">
                <b>{x.numero ? <span className="sb-plaque"><small>N°</small>{x.numero}</span> : null}{x.titre || tr('aimesVc.article')}</b>
                <small>{tr('aimesVc.personnes', { n: x.n })}{x.prevenues ? ` · ${tr('aimesVc.dejaPrevenues', { n: x.prevenues })}` : ''}</small>
              </span>
              {x.aPrevenir > 0 && Number.isInteger(x.prixCents)
                ? <OffreAimesAgir x={x} confirmer={confirmer}/>
                : <span className="avc-fait">{x.aPrevenir > 0 ? tr('aimesVc.prixPasLu') : tr('aimesVc.toutes')}</span>}
            </li>
          ))}
        </ul>
      )}
      {/* (28 nov., ext. 5.459) Les MESSAGES aux personnes qui ont aimé (et l'offre facultative) : dans le panneau de l'extension, sur SON clic. */}
      <div className="avc-ecrire" data-aimes-vc-ecrire="">
        <BoutonExtension action="favoris" site="vestiaire" libelle={tr('aimesVc.ecrire')} attrs={{ 'data-aimes-vc-ecrire-lien': '' }}/>
        {/* (7 déc., revue textes/boutons) UNE phrase courte ; les deux explications d'avant sous « Pourquoi ? ». */}
        <small className="avc-note">{tr('aimesVc.ecrireCourt')}</small>
      </div>
      <Pourquoi attrs={{ 'data-aimes-vc-pourquoi': '' }}><p className="avc-aide">{tr('aimesVc.ecrireNote')}</p><p className="avc-aide">{tr('aimesVc.aide')}</p></Pourquoi>
    </section>
  );
}
