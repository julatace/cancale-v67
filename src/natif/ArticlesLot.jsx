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

export function ArticlesLotLigne({ lot, tx, onRelier, PhotoVinted, Icon, Numero, initialOuvert = false }) {
  const [ouvert, setOuvert] = React.useState(initialOuvert);
  const [saisie, setSaisie] = React.useState(null);   // { item, val }
  const id = React.useId();
  const L = lignesLotAffichees(lot);
  if (!L) return null;
  const b = L.benefice;
  return <div className="vrm-lot-deplie" data-lot-deplie={L.n} data-lot-ouvert={ouvert ? '1' : '0'} data-lot-prorata={L.prorata ? '1' : '0'} data-lot-somme-parts={L.sommeParts == null ? '' : L.sommeParts}>
    <button type="button" className="vrm-lot-voir sb-lien" aria-expanded={ouvert} aria-controls={id} data-lot-voir="" onClick={(e) => { e.stopPropagation(); setOuvert((v) => !v); }}>
      {ouvert ? tr('lot29.masquer') : tr('lot29.voir', { n: String(L.n) })}
    </button>
    {ouvert ? <div id={id} className="vrm-lot-sous" role="group" aria-label={tr('lot29.liste')}>
      <p className="vrm-lot-regle" data-lot-regle={L.prorata ? 'prorata' : 'inconnu'}>{L.prorata ? tr('lot29.regle') : tr('lot29.partInconnue')}</p>
      <ul>
        {L.articles.map((a, i) => <li key={a.item || i} className="vrm-lot-art" style={{ '--i': i }} data-lot-sous={a.item || ''} data-lot-sous-num={a.num || ''} data-lot-sous-par={a.par || ''} data-lot-sous-part={a.part == null ? '' : a.part} data-lot-sous-prix={a.prixAffiche == null ? '' : a.prixAffiche}>
          <span className="vrm-lot-art-ph"><PhotoCase src={a.photo} PhotoVinted={PhotoVinted} Icon={Icon}/></span>
          <span className="vrm-lot-art-txt">
            <span className="vrm-lot-art-l1">{a.num && Numero ? <Numero n={a.num} taille="petit"/> : <span className="vrm-lot-art-sans" data-lot-sans="">{tr('lot29.nonRelie')}</span>}<span className="vrm-lot-art-nom">{a.titre}{a.taille && !String(a.titre).includes(a.taille) ? ` · ${a.taille}` : ''}</span></span>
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
