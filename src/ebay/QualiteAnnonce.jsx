// ── src/ebay/QualiteAnnonce.jsx — LA QUALITÉ DE L'ANNONCE, AVANT DE PUBLIER (23 déc., lot ebay-innov, chantiers 9 et 10) ──
// Une note sur 100 (src/ebay/qualiteAnnonce.js), ce qui manque NOMMÉ, et la correction en UN toucher quand un fait le
// permet : le titre fait pour la recherche (src/ebay/titreRecherche.js, faits de l'annonce seulement), les
// caractéristiques remplies depuis la fiche ; sinon le toucher amène au champ. Rien n'est publié d'ici.
// Offre (23 déc., Julien, 22 h 40) : les aides à la publication eBay sont ouvertes dès 19,99 € (et pendant les annonces IA
// offertes à 9,99 €) — en dessous, visibles et éteintes (`BoutonIaHorsOffre`), rien n'est calculé ni proposé.
// Props : qualite (noteQualite) · proposition ({ titre } | null) · surGeste(cle, proposition) · horsOffre (bool).
import React from 'react';
import { Groupe, Rangee, Bouton, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';
import { ajouterTextes } from '../i18n/index.js';
import fr from '../i18n/langues/fr/ebayInnov.js';
import en from '../i18n/langues/en/ebayInnov.js';
import es from '../i18n/langues/es/ebayInnov.js';
import it from '../i18n/langues/it/ebayInnov.js';
import de from '../i18n/langues/de/ebayInnov.js';
import { noteQualite } from './qualiteAnnonce.js';
import { titreRecherche, motsCategorie } from './titreRecherche.js';
import './espace-ebay.css';
import './innov.css';

ajouterTextes({ fr, en, es, it, de });   // les textes du lot ebay-innov, chargés avec la page

const VERBE = { titre: 'ebi.q.geste.titre', requis: 'ebi.q.geste.aspects', recommandes: 'ebi.q.geste.aspects', photos: 'ebi.q.geste.photos', description: 'ebi.q.geste.description' };

function phrasePoint(p) {
  if (p.cle === 'titre') return p.manque.includes('trop-long') ? tr('ebi.q.titre.long', { n: p.longueur }) : tr('ebi.q.titre.court', { n: p.longueur, reste: p.restants });
  if (p.cle === 'requis') return tr('ebi.q.requis', { n: p.manque.length, noms: p.manque.slice(0, 3).join(', ') + (p.manque.length > 3 ? '…' : '') });
  if (p.cle === 'recommandes') return tr('ebi.q.recommandes', { n: p.manque.length, noms: p.manque.slice(0, 3).join(', ') + (p.manque.length > 3 ? '…' : '') });
  if (p.cle === 'photos') return tr('ebi.q.photos', { n: p.nombre, manque: p.manquent });
  return tr('ebi.q.description');
}

export default function QualiteAnnonce({ qualite, proposition = null, surGeste = () => {}, horsOffre = false }) {
  if (horsOffre) {
    return (
      <Groupe titre={tr('ebi.q.titre')} attrs={{ 'data-ebay-qualite': 'hors-offre' }}>
        <div className="ebi-q-hors"><BoutonIaHorsOffre ecran="ebay-qualite">{tr('ebi.q.voir')}</BoutonIaHorsOffre></div>
      </Groupe>
    );
  }
  if (!qualite) return null;
  const faibles = qualite.points.filter((p) => p.etat === 'faible');
  const titreMieux = proposition && proposition.titre && proposition.titre !== proposition.actuel ? proposition.titre : '';
  return (
    <Groupe titre={tr('ebi.q.titre')} attrs={{ 'data-ebay-qualite': qualite.note == null ? 'passu' : String(qualite.note) }}
      pied={<Pourquoi>{tr('ebi.q.pourquoi')}</Pourquoi>}>
      <div className="ebi-q-tete" role="status">
        <b className="ebi-q-note" data-ebay-qualite-note="">{qualite.note == null ? '—' : qualite.note}<small>/100</small></b>
        <span className="ebi-q-sous">{faibles.length ? tr('ebi.q.aCorriger', { n: faibles.length }) : qualite.note == null ? tr('ebi.q.passu') : tr('ebi.q.parfait')}
          {qualite.lus < qualite.sur ? <span className="ebi-q-couv" data-ebay-qualite-couverture={qualite.lus}> · {tr('ebi.q.couverture', { n: qualite.lus, sur: qualite.sur })}</span> : null}</span>
        <span className="ebi-q-barre" aria-hidden="true"><i style={{ width: (qualite.note || 0) + '%' }}/></span>
      </div>
      {faibles.map((p) => (
        <Rangee key={p.cle} titre={tr('ebi.q.point.' + p.cle)} sousTitre={p.cle === 'titre' && titreMieux ? tr('ebi.q.propose', { titre: titreMieux, n: titreMieux.length }) : phrasePoint(p)} sousLignes={3}
          attrs={{ 'data-ebay-qualite-point': p.cle, 'data-manque': p.manque.join('|') }}
          fin={<Bouton variante="teinte" taille="compact" onClick={() => surGeste(p.cle, p.cle === 'titre' ? titreMieux : '')} attrs={{ 'data-ebay-qualite-geste': p.cle }}>
            {p.cle === 'titre' && titreMieux ? tr('ebi.q.geste.utiliser') : tr(VERBE[p.cle])}</Bouton>}/>
      ))}
    </Groupe>
  );
}

// ── LE BLOC DU FORMULAIRE DE PUBLICATION (src/ecrans/Ebay.jsx) : tout est calculé ici, le formulaire ne passe que SES
// valeurs. Les faits du titre viennent de l'annonce (caractéristiques remplies, sinon la fiche de l'article choisi) ;
// le modèle = SES mots (la caractéristique « Modèle », sinon son titre actuel). Rien n'est publié d'ici.
const cle = (valeurs, re) => { const k = Object.keys(valeurs || {}).find((x) => re.test(x)); const v = k ? valeurs[k] : ''; return Array.isArray(v) ? v.join(' ') : String(v || ''); };
export function faitsTitre({ titre, valeurs, fiche = {}, etat = '' }) {
  return {
    marque: cle(valeurs, /^(marque|brand|marca|marke)$/i) || fiche.marque || '',
    modele: cle(valeurs, /^(mod[eè]le|model|modello|modelo|modell)$/i) || titre || '',
    type: cle(valeurs, /^(type|tipo|produktart|style)$/i),
    taille: cle(valeurs, /(pointure|taille|size|talla|taglia|gr[oö]sse)/i) || fiche.taille || '',
    coloris: cle(valeurs, /^(couleur|colou?r|colore|farbe)$/i) || fiche.couleur || '',
    matiere: cle(valeurs, /^(mati[eè]re|material|materiale|matière extérieure)/i),
    etat,
  };
}
export function QualiteFormulaire({ titre, attributs, valeurs, photos, description, fiche, etat, horsOffre, surTitre, surAspects, surAller }) {
  const q = React.useMemo(() => (horsOffre ? null : noteQualite({ titre, aspects: Array.isArray(attributs) ? attributs : null, valeurs, photos, description })),
    [horsOffre, titre, attributs, JSON.stringify(valeurs || {}), Array.isArray(photos) ? photos.length : photos, description]);   // eslint-disable-line react-hooks/exhaustive-deps
  const prop = React.useMemo(() => {
    if (horsOffre) return null;
    const f = faitsTitre({ titre, valeurs, fiche: fiche || {}, etat });
    const r = titreRecherche({ ...f, motsCategorie: motsCategorie(attributs, valeurs) });
    // Proposé seulement s'il dit PLUS que le titre actuel (plus long, sans dépasser 80) — jamais un titre plus pauvre.
    return r.titre && r.longueur > String(titre || '').trim().length && r.longueur <= 80 ? { titre: r.titre, actuel: String(titre || '').trim() } : null;
  }, [horsOffre, titre, JSON.stringify(valeurs || {}), fiche && fiche.marque, fiche && fiche.taille, etat, attributs]);   // eslint-disable-line react-hooks/exhaustive-deps
  const geste = (k, t) => {
    if (k === 'titre') { if (t) surTitre(t); else surAller('titre'); return; }
    if (k === 'requis' || k === 'recommandes') { surAspects(k); return; }
    surAller(k === 'photos' ? 'photos' : 'description');
  };
  return <QualiteAnnonce qualite={q} proposition={prop} surGeste={geste} horsOffre={horsOffre}/>;
}
