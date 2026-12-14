// ══ « TES VENTES PAR ANNÉE » — où en est la lecture, et l'estimation (13 déc., lot compta-estimation) ══════════
// Décision de Julien (13 déc., « Corrige tout ») : un vendeur neuf voyait son année 2025 VIDE (ses dates de versement
// se lisent une vente à la fois). Chaque année dit : son reçu, ce qui est ESTIMÉ (« dont 1 240 € estimés »), et où en
// est la lecture (« 12 ventes datées sur 67 · lecture en cours »). Un toucher sur l'année montre ses mois, l'estimation
// placée au mois de la VENTE. La règle et les chiffres : src/estimationVersement.js (un propriétaire, §11), sur la ligne
// publiée par Ventes (`vinted_urssaf_mois`). Le montant « à déclarer » et le registre URSSAF n'en lisent RIEN (§5).
// Seules les ventes VINTED sont estimées (leur date se lit une à une) ; une autre plateforme à dater ⇒ « au moins ».
// Rien de publié ⇒ rien ici (les autres cartes disent déjà « Ouvre Ventes une fois ») ; « pas su » ⇒ « — ».
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { montant } from '../format.js';
import { Lab } from '../natif/v4.jsx';
import { ListeGroupee, LigneListe } from '../natif/v3.jsx';
import { estimationAnnee, anneesPubliees } from '../estimationVersement.js';
import { heuresPourDater } from '../versementRaisons.js';
import { useEtatDates, lectureDatesEnCours, comptesADater } from '../datesEtat.js';
import { Pourquoi, extSait, useLigneUrssaf } from '../App.jsx';

const eurC = (cts) => (cts == null ? '—' : montant(cts / 100));

// Le statut d'une année : combien sont datées, et où en est la lecture (une phrase, ≤ 8 mots).
function statutAnnee(E, enCours, avecDelai) {
  if (!E) return '';
  if (E.estN === 0 && E.autresN === 0) return E.dateesN ? tr('cest.toutesDatees', { n: E.dateesN }) : '';
  const compte = E.dateesN == null ? tr('cest.pasDatees', { n: E.estN + E.autresN }) : tr('cest.datees', { n: E.dateesN, total: E.totalN });
  if (!(E.vintedN > 0)) return compte;   // rien que l'extension lise : pas de geste à dire
  const h = avecDelai ? heuresPourDater(E.vintedN) : 0;
  const lecture = enCours ? tr('cest.enCours') : h ? tr('cest.ongletH', { h }) : tr('cest.onglet');
  return `${compte} · ${lecture}`;
}

// La valeur d'une rangée : le montant, et dessous la part estimée (« dont 1 240 € estimés »), jamais mêlée.
const Valeur = ({ texte, dont }) => (
  <span className="vrm-cest-valeur" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
    <b className="vrm-sensible">{texte}</b>
    {dont ? <small className="vrm-cest-dont" style={{ fontSize: 12, fontWeight: 400, opacity: 0.72, whiteSpace: 'nowrap' }}>{dont}</small> : null}
  </span>
);

export function CaParAnnee({ ligne: ligneProp }) {
  const ligneLue = useLigneUrssaf();
  const ligne = ligneProp !== undefined ? ligneProp : ligneLue;
  const etatDates = useEtatDates(extSait('datesetat') === 'ok');
  const enCours = lectureDatesEnCours(etatDates, comptesADater(ligne && ligne.aDater));
  const avecDelai = extSait('versementsauto') === 'ok';
  const [ouverte, setOuverte] = React.useState(null);
  const annees = React.useMemo(() => anneesPubliees(ligne).map((y) => estimationAnnee(ligne, y)).filter((E) => E && (E.totalC !== 0 || E.estN > 0 || E.autresN > 0 || (E.dateesN || 0) > 0)), [ligne]);
  if (!ligne || !annees.length) return null;
  const loc = localeCourante();
  const nomMois = (ym) => { try { const [y, m] = ym.split('-').map(Number); const t = new Date(y, m - 1, 1).toLocaleDateString(loc, { month: 'long' }); return t.charAt(0).toLocaleUpperCase(loc) + t.slice(1); } catch (_) { return ym; } };
  const estTotal = annees.reduce((t, E) => t + E.estC, 0);
  return (
    <div className="vrm-ca-par-annee" data-ca-par-annee={String(annees.length)} data-cest-estime-c={String(estTotal)} data-cest-lecture={enCours ? 'encours' : 'non'}>
      {/* (14 déc., fix-design — captures : le titre plus à gauche que la carte, la carte en retrait, un ⓘ seul dessous) La carte
          prend la marge des autres cartes d'Argent (plus la classe des listes d'Annonces, `n-v4a-liste`) ; « Pourquoi ? » se pose
          à côté du titre, sur sa ligne. */}
      <div className="vrm-ca-par-annee-tete"><Lab>{tr('cest.titre')}</Lab><span className="vrm-ca-par-annee-pourquoi"><Pourquoi label={tr('cest.pourquoi')}>{tr('cest.pourquoiTexte')}</Pourquoi></span></div>
      <ListeGroupee className="vrm-ca-liste">
        {annees.map((E) => {
          const ouvre = ouverte === E.annee;
          const texte = E.partiel && !(E.totalC > 0) ? '—' : `${E.partiel ? tr('cest.auMoins') + ' ' : ''}${eurC(E.totalC)}`;
          const dont = E.estC > 0 ? tr('cest.dontEstimes', { m: eurC(E.estC) }) : (E.estN > 0 ? tr('cest.estimation') : '');
          const moisVus = E.mois.filter((m) => m.dateC != null || (m.estN || 0) > 0);
          return (
            <React.Fragment key={E.annee}>
              <LigneListe titre={String(E.annee)} sous={statutAnnee(E, enCours, avecDelai) || null}
                valeur={<Valeur texte={texte} dont={dont}/>}
                fin={moisVus.length ? 'chevron' : null} onClick={moisVus.length ? () => setOuverte(ouvre ? null : E.annee) : null}
                attrsCorps={moisVus.length ? { 'aria-expanded': ouvre ? 'true' : 'false' } : null}
                attrs={{ 'data-cest-annee': String(E.annee), 'data-cest-date-c': String(E.dateC), 'data-cest-est-c': String(E.estC), 'data-cest-est-n': String(E.estN),
                  'data-cest-datees': E.dateesN == null ? '' : String(E.dateesN), 'data-cest-total-n': E.totalN == null ? '' : String(E.totalN), 'data-cest-total-c': String(E.totalC),
                  'data-cest-partiel': E.partiel ? '1' : '', 'data-cest-autres-n': String(E.autresN) }}/>
              {ouvre ? moisVus.map((m) => (
                <LigneListe key={m.ym} className="vrm-ca-par-annee-mois" titre={nomMois(m.ym)}
                  valeur={<Valeur texte={(m.estN || 0) > 0 && m.estC == null ? '—' : eurC((m.dateC || 0) + (m.estC || 0))}
                    dont={(m.estN || 0) > 0 ? (m.estC ? tr('cest.dontEstimes', { m: eurC(m.estC) }) : tr('cest.estimation')) : ''}/>}
                  attrs={{ 'data-cest-mois': m.ym, 'data-cest-mois-date-c': m.dateC == null ? '' : String(m.dateC), 'data-cest-mois-est-c': m.estC == null ? '' : String(m.estC), 'data-cest-mois-est-n': m.estN == null ? '' : String(m.estN) }}/>
              )) : null}
            </React.Fragment>
          );
        })}
      </ListeGroupee>
    </div>
  );
}
export default CaParAnnee;
