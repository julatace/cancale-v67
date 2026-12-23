// ── FICHE DEPUIS LA PHOTO (9 déc., lot modeles-fiche-photo) — règle : src/fichePhoto/regles.js ──────────────────────
// Dans « Préparer la fiche » : il touche UNE photo de l'article, puis « Proposer » ; l'IA du navigateur propose
// marque, type, couleur et titre. Chaque ligne porte « Proposé » et son bouton « Valider » : SON toucher pose la
// valeur dans la fiche (`onValider(patch)`), rien d'autre. Jamais de prix.
// Sans IA du navigateur : une phrase (« IA du navigateur absente sur cet appareil »), aucun bouton. Sur un téléphone :
// rien du tout (Julien, 9 déc. : sur iPhone, aucune mention d'IA). Chargé à la demande (lazySur, PreparerFiche).
import React from 'react';
import { Groupe, Rangee, Bouton, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { iaHorsOffre, BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc.) hors offre : visible, éteint, la raison
import { etatPhoto, proposerDepuisPhoto, enPropositions, valider, CHAMPS_PHOTO } from './regles.js';
// Styles : src/depot/preparer.css (la feuille qui l'accueille ; aucun fichier CSS de plus).

// `photos` : [{ id, img }] (les photos de l'article) ; `onValider(patch)` : la fiche reçoit le champ validé.
export default function FicheDepuisPhoto({ photos = [], onValider }) {
  const [etat, setEtat] = React.useState('inconnu');
  const [choisie, setChoisie] = React.useState('');
  const [props, setProps] = React.useState({});
  const [dit, setDit] = React.useState('');
  React.useEffect(() => { let vivant = true; etatPhoto().then((e) => { if (vivant) setEtat(e); }, () => { if (vivant) setEtat('absente'); }); return () => { vivant = false; }; }, []);
  if (etat === 'inconnu' || etat === 'mobile') return null;
  // (23 déc., parcours 9,99 €) L'offre ferme l'IA (sur un ordinateur) : le bouton reste, éteint, avec l'offre qui l'ouvre —
  // jamais « absente sur cet appareil » (ce n'est pas l'appareil).
  if (etat !== 'pret' && iaHorsOffre()) {
    return <Groupe titre={tr('fp.titre')} attrs={{ 'data-fp-etat': 'hors-offre' }}>
      <BoutonIaHorsOffre ecran="fiche-photo">{tr('iaHo.photo')}</BoutonIaHorsOffre>
    </Groupe>;
  }
  if (etat !== 'pret') {
    return <Groupe titre={tr('fp.titre')} attrs={{ 'data-fp-etat': 'absente' }}>
      <Rangee titre={tr('fp.absente')} attrs={{ 'data-fp-absente': '' }}/>
    </Groupe>;
  }
  const liste = (Array.isArray(photos) ? photos : []).filter((p) => p && p.id && typeof p.img === 'string').slice(0, 12);
  const photo = liste.find((p) => p.id === choisie) || null;
  const proposer = async () => {
    setDit('');
    if (!photo) { setDit(tr('fp.choisis')); return; }
    let image = null;
    try { image = await (await fetch(photo.img)).blob(); } catch (_) { image = null; }
    const r = await proposerDepuisPhoto({ image });
    if (!r.ok) { if (r.raison === 'absente') setEtat('absente'); setDit(tr(r.raison === 'photo' ? 'fp.photoIlisible' : 'fp.rien')); return; }
    setProps(enPropositions(r.proposition));
  };
  const toucherValider = (champ) => {
    const r = valider(props, champ);
    if (!Object.keys(r.patch).length) return;
    setProps(r.propositions);
    if (onValider) onValider(r.patch);
  };
  const champs = CHAMPS_PHOTO.filter((k) => props[k]);
  return (
    <Groupe titre={tr('fp.titre')} attrs={{ 'data-fp-etat': 'pret', 'data-fp-n': String(champs.length) }}>
      {!liste.length ? <Rangee titre={tr('fp.aucunePhoto')}/> : (
        <div className="fp-photos" role="radiogroup" aria-label={tr('fp.choisis')}>
          {liste.map((p, i) => (
            <button key={p.id} type="button" role="radio" aria-checked={p.id === choisie} aria-label={tr('fp.photoN', { n: i + 1 })}
              className="fp-photo" onClick={() => { setChoisie(p.id); setDit(''); }} data-fp-photo={p.id}>
              <img src={p.img} alt=""/>
            </button>))}
        </div>)}
      {liste.length ? <div className="fp-action"><Bouton variante="teinte" indisponible={!photo} raison={tr('fp.choisis')} onClick={proposer} attrs={{ 'data-fp-proposer': '' }}>{tr('fp.proposer')}</Bouton></div> : null}
      {dit ? <p className="fp-dit" role="status" data-fp-dit="">{dit}</p> : null}
      {champs.map((k) => {
        const p = props[k];
        return <Rangee key={k} titre={p.valeur} sousTitre={tr('fp.champ.' + k)} attrs={{ 'data-fp-champ': k, 'data-fp-statut': p.etat }}
          fin={p.etat === 'valide'
            ? <span className="fp-badge" data-fp-valide="">{tr('fp.valide')}</span>
            : <span className="fp-fin"><span className="fp-badge" data-fp-propose="">{tr('fp.propose')}</span>
                <Bouton variante="teinte" taille="compact" onClick={() => toucherValider(k)} attrs={{ 'data-fp-valider': k, 'aria-label': tr('fp.validerChamp', { c: tr('fp.champ.' + k) }) }}>{tr('fp.valider')}</Bouton></span>}/>;
      })}
      <Pourquoi>{tr('fp.pourquoi')}</Pourquoi>
    </Groupe>
  );
}
