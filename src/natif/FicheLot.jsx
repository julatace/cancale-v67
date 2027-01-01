// ── LA FICHE D'UNE VENTE EN LOT (30 déc., v18-lotapp2 — Julien : « Ok pour le lot » sur la maquette 1, et « on doit pouvoir relier
// chaque article à un achat ») ──
// En haut, le HÉROS : les photos des articles en éventail, « Lot · N articles », le TOTAL en grand (le lot est UNE vente, son prix
// n'est jamais divisé dans les totaux), « Vendue le … · compte », l'état ; le bénéfice seulement quand le coût du LOT est connu,
// sinon la couverture (« 1/2 achats reliés »).
// Puis « Dans le colis » : UNE rangée compacte par article (comme « Achats ») — photo, titre sur une ligne, SON N° (par identité,
// une seule fois) et sa taille, la part du lot à droite ; la rangée entière se touche et ouvre « Relier un achat » sur CET article
// (la fiche de SON annonce) ; relié ⇒ « Acheté 30 € » sous la taille, le toucher montre l'achat (changer, délier). Le titre n'est
// JAMAIS une identité. « Pourquoi ces prix ? » dit la règle de la part.
// Mouvement : les rangées entrent l'une après l'autre (180 ms, 40 ms d'écart) ; mouvement réduit ⇒ un fondu seul.
// Une VUE : aucune lecture, aucune règle (src/venteLotVue.js `achatsArticlesLot`, src/venteLotLignes.js `lignesLotAffichees`).
import React from 'react';
import { tr } from '../i18n/index.js';
import { lignesLotAffichees } from '../venteLotLignes.js';
import { achatsArticlesLot, tailleAAfficher } from '../venteLotVue.js';
import { titreVenteLot } from './ArticlesLot.jsx';
import { Pourquoi } from './Actions.jsx';
import './ficheLot.css';

export const eurLot = (c) => (c == null ? '—' : `${(c / 100).toFixed(2).replace('.', ',')}\u00a0€`);

function Photo({ src, PhotoVinted, Icon }) {
  return src && PhotoVinted
    ? <PhotoVinted src={src} alt="" loading="lazy" decoding="async"/>
    : <span className="vrm-fl-ph-vide" aria-hidden="true">{Icon ? <Icon name="image" size={18}/> : null}</span>;
}

function LienIcone() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>;
}
function Chevron() {
  return <svg viewBox="0 0 12 20" width="9" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M3 3l6 7-6 7"/></svg>;
}

// Le héros : photos en éventail (3 au plus, « +N » au-delà), le titre du lot, le total, la date et le compte, l'état, le bénéfice.
export function HerosLot({ r, PhotoVinted, Icon, prix = '', meta = '', etat = '', benefice = null }) {
  const lot = r && r.lot;
  if (!lot || !Array.isArray(lot.articles)) return null;
  const ph = lot.articles.slice(0, 3);
  const plus = lot.articles.length - ph.length;
  const A = achatsArticlesLot(lot);
  const cv = A ? A.couverture : null;
  return (
    <section className="vrm-fl-heros" data-fl-heros={r.cle} data-fl-n={lot.articles.length}>
      <div className="vrm-fl-eventail" data-fl-eventail={ph.length} aria-hidden="true">
        {ph.map((a, i) => <span key={a.item || i} className="vrm-fl-carte" style={{ '--i': i, '--k': ph.length }}><Photo src={a.photo} PhotoVinted={PhotoVinted} Icon={Icon}/></span>)}
        {plus > 0 ? <b className="vrm-fl-plus">{tr('lot29.plus', { n: String(plus) })}</b> : null}
      </div>
      <span className="vrm-fl-tag" data-fl-titre="">{titreVenteLot(lot, r.titre) || r.titre}</span>
      {prix ? <p className="vrm-fl-total" data-fl-total={prix}><span>{prix}</span><small>{'\u00a0€'}</small></p> : null}
      {meta ? <p className="vrm-fl-meta">{meta}</p> : null}
      {etat ? <span className="vrm-fl-etat" data-fl-etat=""><i aria-hidden="true"/>{etat}</span> : null}
      {benefice ? <p className="vrm-fl-benef" data-fl-benef="">{benefice}</p>
        : cv && !cv.complet ? <p className="vrm-fl-benef vrm-fl-couv" data-fl-couverture={`${cv.relies}/${cv.n}`}>{tr('lot30.couverture', { k: String(cv.relies), n: String(cv.n) })}</p> : null}
    </section>
  );
}

// « Dans le colis » : une rangée par article ; `onRelierNum(item, n)` pose SON N° (son clic) sur un article sans N°.
export function ColisLot({ r, PhotoVinted, Icon, Numero, onRelierNum = null }) {
  const lot = r && r.lot;
  const L = lignesLotAffichees(lot);
  const A = achatsArticlesLot(lot);
  const [saisie, setSaisie] = React.useState(null);   // { item, val }
  if (!L || !A) return null;
  const relier = typeof lot.relierAchat === 'function' ? lot.relierAchat : null;
  return (
    <section className="vrm-fl-colis" data-fl-colis={r.cle} data-fl-couverture={`${A.couverture.relies}/${A.couverture.n}`}>
      <h3 className="vrm-fl-colis-t"><span>{tr('lot30.colis')}</span><span className="vrm-fl-n">{tr('lot30.n', { n: L.n })}</span></h3>
      <ul className="vrm-fl-liste">
        {L.articles.map((a, i) => {
          const ach = A.articles[i];
          const brut = lot.articles[i];
          const t = tailleAAfficher(a);
          const tailleTxt = a.taille ? (t ? tr('lot29.taille', { t }) : tr('lot29.taille', { t: a.taille })) : tr('lot29.tailleInconnue');
          const prixC = a.part != null ? a.part : a.prixAffiche;
          const ligneAchat = ach.etat === 'achete' ? tr('lot30.achete', { prix: eurLot(ach.achat) }) : ach.etat === 'aSaisir' ? tr('lot30.aSaisir') : ach.etat === 'sansIdentite' ? tr('lot30.sansIdentite') : '';
          // (1er janv. 2027) La rangée ne déplie plus le détail : le prix affiché de l'annonce et le bénéfice de l'article se lisent ICI.
          const detail = [a.part != null && a.prixAffiche != null ? tr('lot29.prix', { prix: eurLot(a.prixAffiche) }) : '', a.benefice != null ? tr('lot29.benefice', { montant: eurLot(a.benefice) }) : ''].filter(Boolean);
          const peut = !!(relier && ach.etat !== 'sansIdentite');
          const corps = <>
            <span className="vrm-fl-ph"><Photo src={a.photo} PhotoVinted={PhotoVinted} Icon={Icon}/></span>
            <span className="vrm-fl-mil">
              <span className="vrm-fl-nom" data-lot-art-titre="">{a.titre || tr('lot29.titreInconnu')}</span>
              <span className="vrm-fl-l2">{a.num && Numero ? <Numero n={a.num}/> : <span className="vrm-fl-sans" data-lot-sans="">{tr('lot29.nonRelie')}</span>}<span className="vrm-fl-taille">{tailleTxt}</span>
                <span className="vrm-fl-prix" data-fl-prix={prixC == null ? '' : prixC}>{eurLot(prixC)}</span></span>
              {detail.length ? <span className="vrm-fl-detail" data-fl-detail="" data-fl-affiche={a.prixAffiche == null ? '' : a.prixAffiche}>{detail.map((d) => <span key={d}>{d}</span>)}</span> : null}
              {ligneAchat ? <span className={'vrm-fl-achat' + (ach.etat === 'achete' ? ' is-fait' : '')} data-fl-achat={ach.etat}>{ligneAchat}</span> : null}
            </span>
            {peut ? <span className={'vrm-fl-fin' + (ach.etat === 'libre' ? ' is-relier' : '')} aria-hidden="true">{ach.etat === 'libre' ? <LienIcone/> : <Chevron/>}</span> : null}
          </>;
          const attrs = { 'data-lot-art': a.item || '', 'data-lot-art-num': a.num || '', 'data-lot-art-taille': a.taille || '', 'data-fl-art-achat': ach.etat };
          return <li key={a.item || i} className="vrm-fl-art" style={{ '--i': i }} {...attrs}>
            {peut
              ? <button type="button" className="vrm-fl-art-b" data-fl-relier={a.item} onClick={(e) => { e.stopPropagation(); relier(brut); }}
                  aria-label={ach.etat === 'libre' ? tr('vl.relierAria', { titre: String(a.titre || '').slice(0, 80) }) + (a.num ? ` · ${tr('natif.plaque.prefixe')} ${a.num}` : '') : undefined}>{corps}</button>
              : <div className="vrm-fl-art-b is-muet">{corps}</div>}
            {!a.num && a.item && onRelierNum ? (saisie && saisie.item === a.item
              ? <span className="vrm-fl-num-saisie" data-lot-saisie={a.item}>
                  <input aria-label={tr('lot30.numAria', { titre: a.titre || '' })} inputMode="numeric" value={saisie.val} autoFocus onChange={(e) => setSaisie({ item: a.item, val: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter' && saisie.val.trim()) { onRelierNum(a.item, saisie.val.trim()); setSaisie(null); } if (e.key === 'Escape') setSaisie(null); }}/>
                  <button type="button" className="sb-touche" disabled={!saisie.val.trim()} data-lot-valider={a.item} onClick={() => { onRelierNum(a.item, saisie.val.trim()); setSaisie(null); }}>{tr('lot30.valider')}</button>
                </span>
              : <button type="button" className="sb-lien vrm-fl-poser" data-lot-relier={a.item} onClick={(e) => { e.stopPropagation(); setSaisie({ item: a.item, val: '' }); }}>{tr('lot30.poserNum')}</button>) : null}
          </li>;
        })}
      </ul>
      {A.lotRelie ? <p className="vrm-fl-lotrelie" data-fl-lot-relie={A.lotRelie.achat == null ? '' : A.lotRelie.achat}>{A.lotRelie.achat != null ? tr('lot30.relieLotPrix', { prix: eurLot(A.lotRelie.achat) }) : tr('lot30.relieLot')}</p> : null}
      <Pourquoi libelle={tr('lot30.pourquoi')} attrs={{ 'data-fl-pourquoi': L.prorata ? 'prorata' : 'egal' }}>{tr(L.prorata ? 'lot30.prorata' : 'lot30.egal')}</Pourquoi>
    </section>
  );
}

// Les gestes du lot en tuiles (« Envoyer avant », « Transporteur ») : une tuile = un toucher de 44 px au moins.
export function TuilesLot({ tuiles = [] }) {
  const t = tuiles.filter(Boolean);
  if (!t.length) return null;
  return <div className="vrm-fl-tuiles" data-fl-tuiles={t.length} style={{ '--n': t.length }}>
    {t.map((x) => <button key={x.cle} type="button" className="vrm-fl-tuile" data-fl-tuile={x.cle} onClick={x.onClick || undefined} disabled={!x.onClick}>
      <span className="vrm-fl-tuile-ic" aria-hidden="true">{x.icone}</span>
      <span className="vrm-fl-tuile-t">{x.titre}</span>
      {x.valeur ? <small>{x.valeur}</small> : null}
    </button>)}
  </div>;
}
