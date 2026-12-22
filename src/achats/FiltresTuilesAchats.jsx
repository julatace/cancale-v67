// ── src/achats/FiltresTuilesAchats.jsx — LES FILTRES D'ACHATS EN TUILES (22 déc.) ─────────────────────────────────────────────
// Julien : « pouvoir relier les achats de chaque plateforme […] avec les filtres et cetera, bien faits ». Les règles sont dans
// src/achats/filtresAchats.js (pur) ; ici le CHOIX (un seul, partagé par la feuille du « ⋯ » au téléphone, la barre d'outils à
// l'ordinateur et la vitrine qui filtre) et sa forme : des TUILES (la touche de §7, `.sb-touche`, enfoncée + diode quand elle est
// choisie), jamais des pilules. Le choix vaut pour la visite (sessionStorage, try/catch : une page sans stockage marche) — un filtre
// oublié d'hier ne cache jamais un achat d'aujourd'hui. Les défauts (Tout, Tout, Tous) ne sont pas comptés.
import React from 'react';
import { tr } from '../i18n/index.js';
import { FILTRES_DEFAUT, PERIODES, MONTANTS, LIAISONS, filtresPropres, nFiltresActifs } from './filtresAchats.js';
import './achats-boutons.css';

const CLE = 'vrm_achats_filtres_tuiles';
let etat = (() => { try { return filtresPropres(JSON.parse(sessionStorage.getItem(CLE) || 'null')); } catch (_) { return { ...FILTRES_DEFAUT }; } })();
const abonnes = new Set();
export function lireFiltresAchats() { return etat; }
export function poserFiltresAchats(f) {
  etat = filtresPropres({ ...etat, ...(f || {}) });
  try { sessionStorage.setItem(CLE, JSON.stringify(etat)); } catch (_) { /* rien : le choix vit pour cette page */ }
  for (const g of [...abonnes]) { try { g(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } }
}
export function effacerFiltresAchats() { poserFiltresAchats({ ...FILTRES_DEFAUT }); }
// Ce que la vitrine n'a pas pu placer faute de valeur lue (publié par elle, lu par les tuiles où qu'elles soient : feuille, barre).
let ecartesPub = null;
const sigE = (e) => (e ? [e.sansDate, e.sansPrix, e.sansIdentite].join('~') : '');
export function publierEcartesAchats(e) {
  if (sigE(e) === sigE(ecartesPub)) return;
  ecartesPub = e ? { sansDate: Number(e.sansDate) || 0, sansPrix: Number(e.sansPrix) || 0, sansIdentite: Number(e.sansIdentite) || 0 } : null;
  setTimeout(() => { for (const g of [...abonnes]) { try { g(); } catch (_) { /* rien */ } } }, 0);   // jamais un setState pendant un autre rendu
}
export function useFiltresAchats() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { abonnes.add(maj); return () => { abonnes.delete(maj); }; }, []);
  return [etat, poserFiltresAchats];
}

const GROUPES = [
  ['periode', 'afa.periode', PERIODES, 'afa.p.'],
  ['montant', 'afa.montant', MONTANTS, 'afa.m.'],
  ['liaison', 'afa.liaison', LIAISONS, 'afa.l.'],
];

// Les trois groupes de tuiles. `ecartes` : ce que la vitrine n'a pas pu placer faute de valeur lue (dit sous les tuiles).
export function FiltresTuilesAchats({ ecartes = undefined } = {}) {
  const [f, poser] = useFiltresAchats();
  const n = nFiltresActifs(f);
  const e = (ecartes === undefined ? ecartesPub : ecartes) || {};
  const dits = [['sansDate', 'afa.ecartes.date'], ['sansPrix', 'afa.ecartes.prix'], ['sansIdentite', 'afa.ecartes.id']].filter(([k]) => Number(e[k]) > 0);
  return <div className="afa" data-afa="" data-afa-n={String(n)}>
    {GROUPES.map(([cle, titre, valeurs, pref]) => (
      <fieldset key={cle} className="afa-groupe" data-afa-groupe={cle}>
        <legend className="afa-titre">{tr(titre)}</legend>
        <div className="afa-tuiles" role="group" aria-label={tr(titre)}>
          {valeurs.map((v) => {
            const choisi = f[cle] === v;
            return <button key={v} type="button" className="sb-touche afa-tuile" aria-pressed={choisi ? 'true' : 'false'} data-afa-tuile={cle + ':' + v} data-afa-choisi={choisi ? '1' : undefined}
              onClick={() => poser({ [cle]: v })}>{tr(pref + v)}</button>;
          })}
        </div>
      </fieldset>
    ))}
    {dits.length ? <p className="afa-ecartes" role="status" data-afa-ecartes="">{dits.map(([k, cleT]) => tr(cleT, { n: String(e[k]) })).join(' · ')}</p> : null}
    {n ? <button type="button" className="sb-lien afa-effacer" onClick={effacerFiltresAchats} data-afa-effacer="">{tr('afa.effacer')}</button> : null}
  </div>;
}

// La touche qui ouvre les tuiles à l'ordinateur (barre d'outils d'Achats) : « Filtres » et le nombre de filtres CHOISIS (aucun ⇒ rien).
export function ToucheFiltresAchats({ ouvert, onClick }) {
  const [f] = useFiltresAchats();
  const n = nFiltresActifs(f);
  return <button type="button" className="sb-touche afa-ouvrir" aria-expanded={ouvert ? 'true' : 'false'} aria-pressed={ouvert || n ? 'true' : 'false'} onClick={onClick}
    aria-label={n ? tr('afa.ouvrir') + ' · ' + tr('afa.n', { n: String(n) }) : tr('afa.ouvrir')} data-afa-ouvrir="" data-afa-n={String(n)}>
    <span>{tr('afa.ouvrir')}</span>{n ? <b className="afa-ouvrir-n" aria-hidden="true">{n}</b> : null}
  </button>;
}

export default FiltresTuilesAchats;
