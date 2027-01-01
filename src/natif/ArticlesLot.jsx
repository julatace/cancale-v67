// ── UNE VENTE EN LOT, DÉPLIÉE EN SES ARTICLES (29 déc., Julien : « décomposer le lot … relier à 2 numéros ») ──
// · `PileLot` : la vignette de la ligne = les photos des articles EMPILÉES (« les deux photos superposées ») —
//   celle de derrière décalée de 6 px et tournée de −4°, bord fin, ombre douce ; 3 articles ou plus : 2 photos + « +N ».
//   Une photo inconnue garde sa place (le pictogramme habituel).
// · `ArticlesLotLigne` : « Voir les N articles » déplie une sous-ligne par article — photo, titre, N° (par IDENTITÉ,
//   src/venteLot.js ; sinon « N° — » + « Relier », SON clic, jamais deviné), prix affiché, part du lot au prorata
//   des prix affichés (src/venteLotLignes.js ; un prix inconnu ⇒ « — »). Le CA reste celui du lot : rien n'est compté ici.
// Mouvement : les sous-lignes glissent depuis la pile (decalage + fondu, 220 ms) ; mouvement réduit ⇒ un fondu de 200 ms.
import React from 'react';
import { tr } from '../i18n/index.js';
import { lignesLotAffichees, pileLot } from '../venteLotLignes.js';
import { vueLot, titreLot, tailleAAfficher } from '../venteLotVue.js';
import './articlesLot.css';

const eur = (c) => (c == null ? '—' : `${(c / 100).toFixed(2).replace('.', ',')}\u00a0€`);

function PhotoCase({ src, PhotoVinted, Icon }) {
  return src && PhotoVinted
    ? <PhotoVinted src={src} alt="" loading="lazy" decoding="async"/>
    : <span className="vrm-lot-ph-vide" aria-hidden="true">{Icon ? <Icon name="image" size={14}/> : null}</span>;
}

export function PileLot({ lot, PhotoVinted, Icon, taille = 46 }) {
  const p = pileLot(lot);
  if (!p) return null;
  return <span className="vrm-lot-pile" data-lot-pile={lot.articles.length} data-lot-pile-plus={p.plus || undefined} style={{ '--lot-t': taille + 'px' }}
    role="img" aria-label={tr('lot29.pile', { n: String(lot.articles.length) })}>
    <span className="vrm-lot-pile-c vrm-lot-pile-arr" data-lot-pile-photo={p.photos[1] ? '1' : '0'}><PhotoCase src={p.photos[1]} PhotoVinted={PhotoVinted} Icon={Icon}/></span>
    <span className="vrm-lot-pile-c vrm-lot-pile-av" data-lot-pile-photo={p.photos[0] ? '1' : '0'}><PhotoCase src={p.photos[0]} PhotoVinted={PhotoVinted} Icon={Icon}/></span>
    {p.plus ? <b className="vrm-lot-pile-plus" data-lot-plus={p.plus}>{tr('lot29.plus', { n: String(p.plus) })}</b> : null}
  </span>;
}

// (30 déc., v18-lotapp — Julien : « je veux le détail de mes deux articles dans l'application ») Le titre d'une vente en lot
// (« Lot · 2 articles », src/venteLotVue.js) et la LISTE de ses articles, visible sans toucher : une ligne par article — SON N°
// (par identité ; sinon « N° — »), son titre, sa taille (« Taille — » inconnue). La photo y est quand `photos` (la fiche) ; dans
// une rangée, les photos sont déjà dans la pile. Apparition : chaque ligne glisse et se fond (180 ms, 30 ms d'écart) ; mouvement
// réduit ⇒ un fondu seul.
export const titreVenteLot = (lot, titre) => { const v = vueLot(lot, titre); return v ? titreLot(v, tr) : null; };
export function ListeArticlesLot({ lot, titre = '', PhotoVinted, Icon, Numero, photos = false, attrs = null }) {
  const v = vueLot(lot, titre);
  if (!v) return null;
  if (!v.lu) return <p className="vrm-lot-liste vrm-lot-liste-attente" data-lot-liste={v.n || ''} data-lot-liste-lu="0" {...(attrs || {})}>{tr(v.attente ? 'lot29.enLecture' : 'lot29.pasLus')}</p>;
  return <ul className={'vrm-lot-liste' + (photos ? ' vrm-lot-liste-ph' : '')} data-lot-liste={v.n} data-lot-liste-lu="1" aria-label={tr('lot29.liste')} {...(attrs || {})}>
    {v.articles.map((a, i) => { const t = tailleAAfficher(a);
      return <li key={a.item || i} className="vrm-lot-li" style={{ '--i': i }} data-lot-art={a.item || ''} data-lot-art-num={a.num || ''} data-lot-art-taille={a.taille || ''} data-lot-art-photo={a.photo ? '1' : '0'}>
        {photos ? <span className="vrm-lot-art-ph"><PhotoCase src={a.photo} PhotoVinted={PhotoVinted} Icon={Icon}/></span> : null}
        {a.num && Numero ? <Numero n={a.num} taille="petit"/> : <span className="vrm-lot-art-sans" data-lot-sans="">{tr('lot29.nonRelie')}</span>}
        <span className="vrm-lot-li-nom" data-lot-art-titre="">{a.titre || tr('lot29.titreInconnu')}</span>
        {t || !a.taille ? <span className="vrm-lot-li-taille" data-lot-art-t={a.taille ? '1' : '0'}>{a.taille ? tr('lot29.taille', { t }) : tr('lot29.tailleInconnue')}</span> : null}
      </li>; })}
  </ul>;
}

// (1er janv. 2027, Julien : « ça doit prendre la taille d'une vente classique, […] juste voir le détail des deux, un peu plus compacté »)
// Dans une RANGÉE, le titre du lot = ses deux articles, une ligne chacun (N° par identité, titre, taille) ; au-delà de deux, « +N » et LEURS N°
// au bout de la seconde (il prend ces boîtes-là aussi). Le reste (prix de chacun, parts, « Relier ») est dans SA fiche, en un toucher.
export function TitreLot({ lot, titre = '' }) {
  const v = vueLot(lot, titre);
  if (!v || !v.lu) return <>{titreVenteLot(lot, titre) || titre}</>;
  const vus = v.articles.slice(0, 2), plus = v.articles.length - vus.length;
  return <span className="vrm-lot-deux" data-lot-deux={v.n} data-lot-nums={v.articles.map((a) => a.num || '').join(',')}><span className="n-lu-seul">{titreLot(v, tr)}</span>
    {vus.map((a, i) => { const t = tailleAAfficher(a);
      return <span key={a.item || i} className="vrm-lot-deux-l" data-lot-art={a.item || ''} data-lot-art-num={a.num || ''} data-lot-art-taille={a.taille || ''}>
        {a.num ? <b className="vrm-lot-deux-n" data-vn-plaque="">{a.num}</b> : <span className="vrm-lot-deux-n" data-lot-sans="">{tr('lot29.nonRelie')}</span>}
        <span className="vrm-lot-deux-t" data-lot-art-titre="">{a.titre || tr('lot29.titreInconnu')}</span>
        {t ? <span className="vrm-lot-deux-f">{t}</span> : null}
        {plus && i === 1 ? <span className="vrm-lot-deux-f" data-lot-deux-plus={plus}>{tr('lot29.plus', { n: String(plus) })}{v.articles.slice(2).some((x) => x.num) ? <b className="vrm-lot-deux-n">{' ' + v.articles.slice(2).map((x) => x.num || '—').join(' ')}</b> : null}</span> : null}
      </span>; })}
  </span>;
}

// `fiche` (30 déc.) : la fiche de la vente — le détail est OUVERT, sans bouton (photos, N°, titre, taille, prix, part, Relier) ;
// sinon (une rangée) la liste des articles est visible et « Prix et parts du lot » déplie le détail des prix.
export function ArticlesLotLigne({ lot, tx, onRelier, PhotoVinted, Icon, Numero, initialOuvert = false, fiche = false, titre = '' }) {
  const [ouvertE, setOuvert] = React.useState(initialOuvert);
  const ouvert = fiche || ouvertE;
  const [saisie, setSaisie] = React.useState(null);   // { item, val }
  const id = React.useId();
  const L = lignesLotAffichees(lot);
  if (!L) return null;
  const b = L.benefice;
  return <div className={'vrm-lot-deplie' + (fiche ? ' vrm-lot-deplie-fiche' : '')} data-lot-deplie={L.n} data-lot-ouvert={ouvert ? '1' : '0'} data-lot-fiche={fiche ? '1' : undefined} data-lot-prorata={L.prorata ? '1' : '0'} data-lot-somme-parts={L.sommeParts == null ? '' : L.sommeParts}>
    {fiche ? null : <ListeArticlesLot lot={lot} titre={titre} Numero={Numero}/>}
    {fiche ? null : <button type="button" className="vrm-lot-voir sb-lien" aria-expanded={ouvert} aria-controls={id} data-lot-voir="" onClick={(e) => { e.stopPropagation(); setOuvert((v) => !v); }}>
      {ouvert ? tr('lot29.masquerPrix') : tr('lot29.voirPrix')}
    </button>}
    {ouvert ? <div id={id} className="vrm-lot-sous" role="group" aria-label={tr('lot29.liste')}>
      <p className="vrm-lot-regle" data-lot-regle={L.prorata ? 'prorata' : 'inconnu'}>{L.prorata ? tr('lot29.regle') : tr('lot29.partInconnue')}</p>
      <ul>
        {L.articles.map((a, i) => <li key={a.item || i} className="vrm-lot-art" style={{ '--i': i }} data-lot-sous={a.item || ''} data-lot-sous-num={a.num || ''} data-lot-sous-par={a.par || ''} data-lot-sous-part={a.part == null ? '' : a.part} data-lot-sous-prix={a.prixAffiche == null ? '' : a.prixAffiche}>
          <span className="vrm-lot-art-ph"><PhotoCase src={a.photo} PhotoVinted={PhotoVinted} Icon={Icon}/></span>
          <span className="vrm-lot-art-txt">
            <span className="vrm-lot-art-l1">{a.num && Numero ? <Numero n={a.num} taille="petit"/> : <span className="vrm-lot-art-sans" data-lot-sans="">{tr('lot29.nonRelie')}</span>}<span className="vrm-lot-art-nom">{a.titre || tr('lot29.titreInconnu')}{(() => { const t = tailleAAfficher(a); return t ? ` · ${tr('lot29.taille', { t })}` : a.taille ? '' : ` · ${tr('lot29.tailleInconnue')}`; })()}</span></span>
            <span className="vrm-lot-art-l2">{tr('lot29.prix', { prix: eur(a.prixAffiche) })} · {tr('lot29.part', { part: eur(a.part) })}{a.benefice != null ? ` · ${tr('lot29.benefice', { montant: eur(a.benefice) })}` : ''}</span>
          </span>
          {!a.num && a.item && onRelier ? (saisie && saisie.item === a.item
            ? <span className="vrm-lot-relier" data-lot-saisie={a.item} onClick={(e) => e.stopPropagation()}>
                <input aria-label={tr('ra29.lot.aria', { titre: a.titre || '' })} inputMode="numeric" value={saisie.val} autoFocus onChange={(e) => setSaisie({ item: a.item, val: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && saisie.val.trim()) { onRelier(tx, a.item, saisie.val.trim()); setSaisie(null); } if (e.key === 'Escape') setSaisie(null); }}/>
                <button type="button" className="sb-touche" disabled={!saisie.val.trim()} data-lot-valider={a.item} onClick={() => { onRelier(tx, a.item, saisie.val.trim()); setSaisie(null); }}>{tr('lot29.relier')}</button>
              </span>
            : <button type="button" className="sb-touche vrm-lot-relier-b" data-lot-relier={a.item} onClick={(e) => { e.stopPropagation(); setSaisie({ item: a.item, val: '' }); }}>{tr('lot29.relier')}</button>) : null}
        </li>)}
      </ul>
      {b.centimes != null ? <p className="vrm-lot-benef" data-lot-benef={b.centimes} data-lot-benef-sur={b.complet ? '' : `${b.connus}/${b.n}`}>{b.complet ? tr('lot29.benefice', { montant: eur(b.centimes) }) : tr('lot29.beneficeSur', { montant: eur(b.centimes), k: String(b.connus), n: String(b.n) })}</p> : null}
    </div> : null}
  </div>;
}
