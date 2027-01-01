// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES AU TÉLÉPHONE (23 déc. soir, Julien : « trop brouillon, pas clair, pas exceptionnel ; sur iPhone tu peux
//  faire 10 fois mieux »). Un tableau 4 × 43 ne se lit pas sur 390 px : on choisit UNE offre, on voit ce qu'elle contient,
//  et d'abord ce qu'elle AJOUTE à l'offre du dessous ; le tableau complet est dans une feuille (« Comparer toutes les offres »).
//  Deux propositions, le même contenu (src/abonnement/catalogueOffres.js : chaque ligne lue dans la règle du serveur) :
//    · variante 'cartes'   — les quatre offres en cartes à faire glisser, la recommandée au centre ;
//    · variante 'segments' — un contrôle segmenté en pilule (les quatre prix), le prix en chiffre d'affiche, deux tuiles.
//  Style de SON app (offresDetail.css) : noir profond, cartes anthracite, gros chiffres blancs, aucun aplat de couleur.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { FermeAuRetourUi } from '../ui/retour.jsx';   // (1er janv.) le « retour » et le glisser la ferment aussi
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) la mention TVA
import { createPortal } from 'react-dom';
import { tr, langueCourante } from '../i18n/index.js';
import { illimiteOuvertAuxClients } from '../../api/_lib/plan-regle.js';
import ComparatifOffres, { OFFRE_RECOMMANDEE_CMP, PRIX_OFFRES } from './ComparatifOffres.jsx';
import { OFFRES_VENDUES, GROUPES_OFFRES, lignesDuGroupe, valeurOffre, formeValeur, texteValeur } from './catalogueOffres.js';
import './offresDetail.css';

const Coche = () => <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const Tiret = () => <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
const Chevron = ({ bas }) => <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" style={{ transform: bas ? 'rotate(90deg)' : 'none', transition: 'transform 180ms ease-out' }}><path d="m6 3.5 4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;

const nomOffre = (c) => (c === 'illimite' ? tr('offres.nomCourt.illimite') : tr('offres.nom.' + c));
// Le prix en deux morceaux : le nombre (gros) et « €/mois » (petit, gris) — comme « 257,60 € » d'Aujourd'hui.
function nombre(c) {
  const entier = c % 100 === 0;
  try { return new Intl.NumberFormat(langueCourante() === 'en' ? 'en-IE' : langueCourante(), { minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(c / 100); } catch (_) { return (c / 100).toFixed(entier ? 0 : 2); }
}
const prixCourt = (o) => nombre(PRIX_OFFRES[o]) + '\u00a0€';
export function Prix({ offre }) {
  const c = PRIX_OFFRES[offre];
  return <span className="od-prix" data-od-prix={c}>{nombre(c)}<small>€{offre === 'gratuit' ? '' : tr('od.parMois')}</small>{offre === 'gratuit' ? null : <> <MentionTva/></>}</span>;
}

// Ce que l'offre `o` AJOUTE à l'offre du dessous : une ligne dont la valeur change et n'est pas « non ».
const dessous = (o) => OFFRES_VENDUES[OFFRES_VENDUES.indexOf(o) - 1] || null;
export function lignesEnPlus(o) {
  const d = dessous(o);
  return GROUPES_OFFRES.flatMap((g) => lignesDuGroupe(g)).filter((l) => {
    const v = formeValeur(valeurOffre(l, o));
    return v !== 'non' && (!d || v !== formeValeur(valeurOffre(l, d)));
  });
}
const comprise = (l, o) => formeValeur(valeurOffre(l, o)) !== 'non';

function Rangee({ ligne, offre, enPlus = false }) {
  const [ouverte, setOuverte] = React.useState(false);
  const id = React.useId();
  const v = valeurOffre(ligne, offre);
  const oui = formeValeur(v) !== 'non';
  const t = texteValeur(v);
  const valeur = t ? tr(t[0], t[1]) : '';
  const long = valeur.length > 14;   // « 25 annonces · 500 réponses » : sous le libellé, jamais une colonne qui l'écrase
  return (
    <li className="od-rang" data-ligne-offre={ligne.id} data-valeur={formeValeur(v)} data-pas={oui ? undefined : ''} data-en-plus={enPlus ? '' : undefined}>
      <button type="button" className="od-rang-b" aria-expanded={ouverte} aria-controls={id} onClick={() => setOuverte((x) => !x)}>
        <span className={'od-ic ' + (oui ? 'od-ic-oui' : 'od-ic-non')}>{oui ? <Coche/> : <Tiret/>}<span className="od-sr">{tr(oui ? 'od.oui' : 'od.non')}</span></span>
        <span className="od-rang-l">{tr('od.l.' + ligne.id)}{ligne.noms ? <small data-noms-bots="">{ligne.noms.join(', ')}…</small> : null}{long ? <small className="od-rang-vl">{valeur}</small> : null}</span>
        {t && !long ? <span className="od-rang-v">{valeur}</span> : <span className="od-rang-v" aria-hidden="true" style={{ color: 'var(--od-gris-3)' }}><Chevron bas={ouverte}/></span>}
      </button>
      <span id={id} className="od-rang-d" hidden={!ouverte}>{tr('od.d.' + ligne.id)}</span>
    </li>
  );
}

// Les lignes d'une liste, groupées par thème (un en-tête gris court au-dessus de chaque carte, comme Réglages).
function Groupes({ lignes, offre, enPlus = null }) {
  return GROUPES_OFFRES.map((g) => {
    const ls = lignes.filter((l) => l.groupe === g);
    if (!ls.length) return null;
    return (
      <div key={g} data-groupe-offre={g}>
        <div className="od-g">{tr('od.g.' + g)}</div>
        <ul className="od-carte od-liste">{ls.map((l) => <Rangee key={l.id} ligne={l} offre={offre} enPlus={!!(enPlus && enPlus.has(l.id))}/>)}</ul>
      </div>
    );
  });
}

// Un repli : « Déjà dans l'Essentiel · 24 › » ouvre ses lignes.
function Repli({ titre, n, children, attr }) {
  const [ouvert, setOuvert] = React.useState(false);
  if (!n) return null;
  return (
    <div {...attr}>
      <div className="od-carte" style={{ marginTop: 12 }}>
        <button type="button" className="od-ouvrir" aria-expanded={ouvert} onClick={() => setOuvert((x) => !x)}>
          {titre}<span>{n} <Chevron bas={ouvert}/></span>
        </button>
      </div>
      {ouvert ? children : null}
    </div>
  );
}

function Contenu({ offre }) {
  const plus = lignesEnPlus(offre);
  const d = dessous(offre);
  const toutes = GROUPES_OFFRES.flatMap((g) => lignesDuGroupe(g));
  const deja = d ? toutes.filter((l) => comprise(l, offre) && !plus.includes(l)) : [];
  const pas = toutes.filter((l) => !comprise(l, offre));
  return (
    <div data-od-contenu={offre}>
      <h3 className="od-h" data-od-en-plus="">{d ? tr('od.enPlus', { nom: nomOffre(offre) }) : tr('od.dedans')}</h3>
      <Groupes lignes={plus} offre={offre}/>
      {d ? <Repli titre={tr('od.deja', { prix: prixCourt(d) })} n={deja.length} attr={{ 'data-od-deja': '' }}><Groupes lignes={deja} offre={offre}/></Repli> : null}
      <Repli titre={tr('od.pas')} n={pas.length} attr={{ 'data-od-pas': '' }}><Groupes lignes={pas} offre={offre}/></Repli>
    </div>
  );
}

export function Feuille({ ouverte, fermer, bientot, theme }) {
  React.useEffect(() => {
    if (!ouverte) return undefined;
    const k = (e) => { if (e.key === 'Escape') fermer(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ouverte, fermer]);
  if (!ouverte || typeof document === 'undefined') return null;
  return createPortal(
    <div className="od od-feuille-voile" data-od-theme={theme || undefined} onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}>
      <FermeAuRetourUi fermer={fermer}/>
      <div className="od-feuille" role="dialog" aria-modal="true" aria-label={tr('od.comparer')} data-od-feuille="">
        <div className="od-feuille-h"><b>{tr('od.comparer')}</b><button type="button" className="od-fermer" onClick={fermer}>{tr('od.fermer')}</button></div>
        <div className="od-feuille-c"><ComparatifOffres bientot={bientot} titre={false} theme={theme}/></div>
      </div>
    </div>, document.body);
}

// `variante` : 'cartes' | 'segments'. `onChoisir(cle)` : le bouton plein de l'offre choisie ; absent ⇒ pas de bouton.
// `bientot(cle)` : la réponse du serveur (Paramètres) ; sinon la règle publique. `theme` : 'clair' | 'sombre' | null (celui de l'app).
export default function OffresDetail({ variante = 'cartes', onChoisir = null, bientot = null, theme = null, initiale = OFFRE_RECOMMANDEE_CMP }) {
  const [offre, setOffre] = React.useState(initiale);
  const [feuille, setFeuille] = React.useState(false);
  const estBientot = (c) => (typeof bientot === 'function' ? !!bientot(c) : c === 'illimite' && !illimiteOuvertAuxClients());
  const piste = React.useRef(null);
  const fermer = React.useCallback(() => setFeuille(false), []);

  // Cartes : la carte au centre est l'offre choisie ; au montage, la recommandée est amenée au centre (sans animation).
  const centrer = React.useCallback((c, doux) => {
    const p = piste.current; const el = p && p.querySelector(`[data-od-offre="${c}"]`);
    if (!el) return;
    p.scrollTo({ left: el.offsetLeft - (p.clientWidth - el.clientWidth) / 2, behavior: doux ? 'smooth' : 'auto' });
  }, []);
  React.useLayoutEffect(() => { if (variante === 'cartes') centrer(initiale, false); }, [variante, initiale, centrer]);
  const auDefilement = () => {
    const p = piste.current; if (!p) return;
    const milieu = p.scrollLeft + p.clientWidth / 2;
    let best = offre, ecart = Infinity;
    p.querySelectorAll('[data-od-offre]').forEach((el) => { const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - milieu); if (d < ecart) { ecart = d; best = el.getAttribute('data-od-offre'); } });
    if (best !== offre) setOffre(best);
  };

  const bouton = (c) => {
    if (typeof onChoisir !== 'function') return null;
    if (estBientot(c)) return <button type="button" className="od-btn-plein" disabled aria-disabled="true">{tr('od.bientot')}</button>;
    return <button type="button" className="od-btn-plein" onClick={() => onChoisir(c)}>{tr('od.choisir', { nom: nomOffre(c) })}</button>;
  };
  const etiquette = (c) => (c === OFFRE_RECOMMANDEE_CMP ? <span className="od-etq" data-fort="" data-plus-choisi="">{tr('od.recommande')}</span> : estBientot(c) ? <span className="od-etq" data-oc-bientot="">{tr('od.bientot')}</span> : null);
  const toutes = GROUPES_OFFRES.flatMap((g) => lignesDuGroupe(g));

  return (
    <section className={'od od-' + (variante === 'segments' ? 'b' : 'a')} data-od-theme={theme || undefined} data-offres-detail={variante} data-od-choisie={offre} aria-label={tr('od.titre')}>
      {variante === 'segments' ? (<>
        <div className="od-seg" role="group" aria-label={tr('od.titre')}>
          {OFFRES_VENDUES.map((c) => <button key={c} type="button" className="od-seg-b" aria-pressed={offre === c} data-od-offre={c} onClick={() => setOffre(c)}>{c === 'gratuit' ? tr('offres.nom.gratuit') : nombre(PRIX_OFFRES[c]) + '\u00a0€'}</button>)}
        </div>
        <div className="od-heros" data-od-heros="">
          <div className="od-heros-n"><span>{nomOffre(offre)}</span>{etiquette(offre)}</div>
          <Prix offre={offre}/>
          <p className="od-heros-p">{tr('od.o.' + offre)}</p>
          {bouton(offre)}
          <div className="od-tuiles">
            <div className="od-tuile" data-od-tuile="compris"><b>{toutes.filter((l) => comprise(l, offre)).length}</b><span>{tr('od.tuile.compris')}</span></div>
            <div className="od-tuile" data-od-tuile="plus"><b>{dessous(offre) ? '+' + lignesEnPlus(offre).length : '—'}</b><span>{dessous(offre) ? tr('od.tuile.enPlus', { prix: prixCourt(dessous(offre)) }) : tr('od.tuile.sansCarte')}</span></div>
          </div>
        </div>
      </>) : (<>
        <div className="od-piste" ref={piste} onScroll={auDefilement} data-od-piste="">
          {OFFRES_VENDUES.map((c) => (
            <article key={c} className="od-offre" data-od-offre={c} data-choisie={offre === c ? '' : undefined} data-reco={c === OFFRE_RECOMMANDEE_CMP ? '' : undefined} onClick={() => { if (offre !== c) { setOffre(c); centrer(c, true); } }}>
              <div className="od-offre-h"><span>{nomOffre(c)}</span>{etiquette(c)}</div>
              <Prix offre={c}/>
              <p className="od-offre-p">{tr('od.o.' + c)}</p>
              {offre === c ? bouton(c) : null}
            </article>
          ))}
        </div>
        <div className="od-points">
          {OFFRES_VENDUES.map((c) => <button key={c} type="button" className="od-point" aria-current={offre === c ? 'true' : 'false'} aria-label={nomOffre(c)} onClick={() => { setOffre(c); centrer(c, true); }}/>)}
        </div>
      </>)}
      <Contenu key={offre} offre={offre}/>
      <div style={{ marginTop: 28 }}>
        <button type="button" className="od-btn" data-od-comparer="" onClick={() => setFeuille(true)}>{tr('od.comparer')}</button>
      </div>
      <Feuille ouverte={feuille} fermer={fermer} bientot={bientot} theme={theme}/>
    </section>
  );
}
