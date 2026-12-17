// ── src/natif/ecrans/LotAchete.jsx — « Suivi du lot » (17 déc. 2026, lot lots-achetes) ───────────────────────────────
// Julien : « Suivi des lots achetés » — un lot payé 300 € : « 210 € récupérés sur 300 € », combien d'articles vendus,
// en stock, pas encore en ligne. Le prix du lot n'est JAMAIS réparti par article (src/lotsAchetes.js, la règle).
// Une VUE chargée à la demande (`aLaDemande`, src/ecrans/Comptabilite.jsx) : elle ne lit rien, n'écrit rien ; elle appelle
// `onAjouter` (SON toucher : relier un article au lot), `onDiviser`, `onFiche`.
//
// Props :
//   ouverte, onFermer, Icon
//   lot          { tx, titre, photo, date, compte }
//   suivi        `suiviLot(...)` : { etat: 'encours' | 'passu' | 'lu', … }
//   prixSource   'recu' | 'commande' | null (le prix du lot n'est pas lu)
//   fichesLibres [{ cle, numero, titre, photo }] — ses articles numérotés sans achat (ce qu'il peut ajouter d'un toucher)
//   onAjouter(f) / onDiviser() / onDetails() (la fiche de l'achat) / onFiche(numero)
import React from 'react';
import { tr, monnaie } from '../../i18n/index.js';
import { Feuille, Groupe, Rangee, Vignette, Plaque, Actions, Pourquoi, Progression } from '../index.js';
import '../lot-achat.css';
import { pctRecupere } from '../../lotsAchetes.js';

const eur = (c) => (Number.isSafeInteger(c) ? monnaie(c / 100) : '—');

function texteLigne(l) {
  if (l.etat === 'vendu') return l.argent === 'recu' ? tr('lotsuivi.ligne.recu', { montant: eur(l.recuC) }) : l.argent === 'attente' ? tr('lotsuivi.ligne.attente') : tr('lotsuivi.ligne.sansMontant');
  if (l.etat === 'enLigne') return tr('lotsuivi.ligne.enLigne');
  if (l.etat === 'pasEnLigne') return tr('lotsuivi.ligne.pasEnLigne');
  return tr('lotsuivi.ligne.pasSu');
}

export default function LotAchete({ ouverte = false, onFermer, lot = null, suivi = null, prixSource = null, fichesLibres = [], onAjouter = null, onDiviser = null, onDetails = null, onFiche = null, Icon = null }) {
  const [vue, setVue] = React.useState('suivi');
  React.useEffect(() => { if (ouverte) setVue('suivi'); }, [ouverte, lot && lot.tx]);   // eslint-disable-line react-hooks/exhaustive-deps
  const s = suivi || { etat: 'encours' };
  const lu = s.etat === 'lu';
  const pct = pctRecupere(s);
  const ico = (n) => (Icon ? <Icon name={n} size={18}/> : null);
  const attrs = { 'data-lot-suivi': s.etat, 'data-lot-tx': lot ? lot.tx : '', 'data-lot-prix': Number.isSafeInteger(s.prixC) ? String(s.prixC) : '',
    'data-lot-recupere': lu ? String(s.recupereC) : '', 'data-lot-rembourse': lu && s.rembourse != null ? (s.rembourse ? '1' : '0') : '',
    'data-lot-vendus': lu ? String(s.vendus) : '', 'data-lot-stock': lu ? String(s.enStock) : '', 'data-lot-pas-en-ligne': lu ? String(s.pasEnLigne) : '',
    'data-lot-sans-montant': lu ? String(s.sansMontant) : '', 'data-lot-attente': lu ? String(s.attente) : '',
    'data-lot-benefice': lu && s.beneficeC != null ? String(s.beneficeC) : '', 'data-lot-n': lu ? String(s.n) : '' };

  if (vue === 'ajouter') {
    return (
      <Feuille ouverte={ouverte} onFermer={() => setVue('suivi')} titre={tr('lotsuivi.ajouterTitre')} detente="pleine" attrs={{ 'data-lot-ajouter': lot ? lot.tx : '' }}>
        <Groupe niveau={0} titre={tr('lotsuivi.ajouterAide')}>
          {(fichesLibres || []).length ? fichesLibres.map((f) => (
            <Rangee key={f.cle} vignette={<Vignette src={f.photo || ''} alt="" taille={44}/>} titre={f.titre || tr('lotsuivi.sansNumero')} plaque={f.numero ? <Plaque numero={f.numero}/> : null}
              fin="chevron" onClick={() => { if (onAjouter) onAjouter(f); setVue('suivi'); }} attrs={{ 'data-lot-ajouter-fiche': f.cle }}/>
          )) : <Rangee titre={tr('lotsuivi.ajouterVide')} attrs={{ 'data-lot-ajouter-vide': '' }}/>}
        </Groupe>
      </Feuille>
    );
  }

  const tete = lu
    ? (Number.isSafeInteger(s.prixC) ? tr('lotsuivi.recupere', { recu: eur(s.recupereC), prix: eur(s.prixC) }) : tr('lotsuivi.recupereSansPrix', { recu: eur(s.recupereC) }))
    : s.etat === 'passu' ? tr('lotsuivi.passu') : tr('lotsuivi.lecture');
  const detail = !lu ? '' : s.rembourse === true ? tr('lotsuivi.rembourse') : s.rembourse === false ? tr('lotsuivi.reste', { reste: eur(s.resteC) }) : tr('lotsuivi.prixPasSu');
  const manques = lu ? [s.sansMontant ? tr('lotsuivi.sansMontant', { n: s.sansMontant }) : '', s.attente ? tr('lotsuivi.attente', { n: s.attente }) : ''].filter(Boolean).join(' · ') : '';

  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('lotsuivi.titre')} detente="pleine" attrs={attrs}>
      {lot ? <Groupe nu>
        <Rangee vignette={<Vignette src={lot.photo || ''} alt="" taille={44}/>} titre={lot.titre || tr('lotachat.sansTitre')} lignes={2}
          sousTitre={[lot.date, lot.compte].filter(Boolean).join(' · ')} valeur={eur(s.prixC)} valeurForte attrs={{ 'data-lot-entete': lot.tx }}/>
      </Groupe> : null}
      <Groupe nu attrs={{ 'data-lot-heros': '' }}>
        <Progression pct={pct} texte={tete} detail={detail} className="n-lot-heros" attrs={{ 'data-lot-progression': pct == null ? '' : String(pct), 'data-lot-rembourse-dit': s.rembourse === true ? '' : undefined }}/>
        {manques ? <p className="n-lot-manques" data-lot-manques="">{manques}</p> : null}
      </Groupe>
      {lu ? <Groupe attrs={{ 'data-lot-compte': '' }}>
        <Rangee titre={tr('lotsuivi.vendus')} valeur={String(s.vendus)} attrs={{ 'data-lot-case': 'vendus' }}/>
        <Rangee titre={tr('lotsuivi.enStock')} valeur={String(s.enStock)} attrs={{ 'data-lot-case': 'stock' }}/>
        <Rangee titre={tr('lotsuivi.pasEnLigne')} valeur={String(s.pasEnLigne)} attrs={{ 'data-lot-case': 'pas-en-ligne' }}/>
        {s.pasSu ? <Rangee titre={tr('lotsuivi.pasSu')} valeur={String(s.pasSu)} attrs={{ 'data-lot-case': 'pas-su' }}/> : null}
        <Rangee titre={tr('lotsuivi.benefice')} valeur={s.beneficeC != null ? eur(s.beneficeC) : '—'} valeurForte={s.beneficeC != null} attrs={{ 'data-lot-case': 'benefice' }}/>
      </Groupe> : null}
      <Actions elements={[
        onAjouter ? { cle: 'lot-ajouter', icone: ico('plus'), libelle: tr('lotsuivi.ajouter'), onClick: () => setVue('ajouter'), attrs: { 'data-lot-ajouter-ouvrir': '' } } : null,
        onDetails ? { cle: 'lot-details', icone: ico('receipt'), libelle: tr('lotsuivi.details'), onClick: onDetails, attrs: { 'data-lot-details': '' } } : null,
        onDiviser ? { cle: 'lot-diviser', icone: ico('grid'), libelle: tr('lotsuivi.diviser'), onClick: onDiviser, attrs: { 'data-lot-diviser': '' } } : null,
      ]}/>
      {lu ? <Groupe titre={tr('lotsuivi.articles')} attrs={{ 'data-lot-articles': String(s.lignes.length) }}>
        {s.lignes.length ? s.lignes.map((l, i) => (
          <Rangee key={l.cle || l.venteId || i} titre={l.titre || (l.cle ? tr('lotsuivi.sansNumero') : tr('lotsuivi.venteSeule'))} plaque={l.numero ? <Plaque numero={l.numero}/> : null}
            sousTitre={texteLigne(l)} fin={l.numero && onFiche ? 'chevron' : null} onClick={l.numero && onFiche ? () => onFiche(l.numero) : null}
            attrs={{ 'data-lot-article': l.cle || l.venteId || '', 'data-lot-article-etat': l.etat || 'passu', 'data-lot-article-argent': l.argent || '' }}/>
        )) : <Rangee titre={tr('lotsuivi.aucunArticle')} attrs={{ 'data-lot-aucun': '' }}/>}
      </Groupe> : null}
      <Pourquoi attrs={{ 'data-lot-pourquoi': '' }}>
        <p>{tr('lotsuivi.pourquoi')}</p>
        <p>{tr('lotsuivi.pourquoiBenefice')}</p>
        <p>{prixSource === 'recu' ? tr('lotsuivi.prixRecu') : prixSource === 'commande' ? tr('lotsuivi.prixCommande') : tr('lotsuivi.prixPasSu')}</p>
      </Pourquoi>
    </Feuille>
  );
}
