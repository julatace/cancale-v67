// eBay : VENDRE UN LOT · BOÎTE ET ACCESSOIRES · DÉFAUTS (9 déc., lot ebay-lot-boite-defauts)
// Les morceaux du formulaire « Vendre sur eBay » (src/ecrans/Ebay.jsx). Règles : src/ebay/lotDetails.js.
// Tout texte passe par tr() ; quatre formes de bouton (sb-touche, sb-lien, sb-rond) ; cibles 44 px.
import React from 'react';
import { tr } from '../i18n/index.js';
import { ACCESSOIRES, DEFAUTS_MAX, DEFAUT_TEXTE_MAX, LOT_MAX, detailsPropres, plancherLot } from './lotDetails.js';

const eurC = (c) => (c == null ? '—' : (c / 100).toFixed(2).replace('.', ',') + ' €');
const ligne = (C) => ({ fontSize: 12, color: C.muted, lineHeight: 1.45 });

// ── LE CHOIX DU LOT : SES touchers sur la liste de SES articles (par N°, jamais par ressemblance) ──
export function ChoixLotEbay({ C, articles, choisis, onBasculer, onPreparer, onAnnuler, bloque, Photo }) {
  const ids = Array.isArray(choisis) ? choisis.map(String) : [];
  const plein = ids.length >= LOT_MAX;
  return (
    <div data-ebay-lot-choix={ids.length} style={{ display: 'grid', gap: 8 }}>
      <div style={ligne(C)}>{tr('ebld.lot.choisir')}</div>
      <div role="group" aria-label={tr('ebld.lot.titre')} style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 300, overflowY: 'auto' }}>
        {(Array.isArray(articles) ? articles : []).slice(0, 120).map((p) => {
          const on = ids.includes(String(p.id));
          const raison = bloque ? bloque(p) : null;
          const off = !on && (plein || !!raison);
          return (
            <button key={p.id} type="button" className="sb-touche" aria-pressed={on} disabled={off} data-ebay-lot-article={p.num} data-choisi={on ? '1' : '0'}
              onClick={() => onBasculer(p)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 56, width: '100%', textAlign: 'left', padding: '6px 10px', border: `1px solid ${on ? C.accent : C.border}`, borderRadius: 12, background: C.card, color: C.text, opacity: off ? 0.5 : 1 }}>
              <span aria-hidden="true" style={{ width: 22, height: 22, flexShrink: 0, borderRadius: 999, border: `2px solid ${on ? C.accent : C.border}`, background: on ? C.accent : 'transparent', color: C.onAccent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>{on ? '✓' : ''}</span>
              {p.cover && Photo ? <Photo src={p.cover} alt="" loading="lazy" style={{ width: 40, height: 40, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }} /> : null}
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="vrm-display" style={{ display: 'block', fontSize: 14, fontWeight: 700, color: C.accentTexte }}>N°{p.num}</span>
                <span style={{ display: 'block', fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title || tr('ebld.lot.sansTitre')}</span>
                {raison ? <span style={{ display: 'block', fontSize: 11, color: C.muted }}>{raison}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
      <div className="vrm-rangee" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="sb-touche" data-ebay-lot-preparer={ids.length} disabled={ids.length < 2} onClick={onPreparer} style={{ minHeight: 44 }}>{tr('ebld.lot.preparer', { n: String(ids.length) })}</button>
        <button type="button" className="sb-lien" data-ebay-lot-annuler="" onClick={onAnnuler} style={{ minHeight: 44 }}>{tr('ebld.lot.seul')}</button>
      </div>
    </div>
  );
}

// ── LE LOT PRÉPARÉ : ses N°, chacun se retire ──
export function ResumeLotEbay({ C, articles, onRetirer, onChanger }) {
  const l = Array.isArray(articles) ? articles : [];
  return (
    <div data-ebay-lot={l.map((a) => a.num).join(',')} style={{ display: 'grid', gap: 8 }}>
      <div style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>{tr('ebld.lot.n', { n: String(l.length) })}</div>
      <div className="vrm-rangee" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {l.map((a) => (
          <button key={a.id} type="button" className="sb-touche" data-ebay-lot-retirer={a.num} disabled={l.length <= 2} onClick={() => onRetirer(a)} aria-label={tr('ebld.lot.retirer', { num: a.num })} style={{ minHeight: 44 }}>N°{a.num} ×</button>
        ))}
        <button type="button" className="sb-lien" data-ebay-lot-changer="" onClick={onChanger} style={{ minHeight: 44 }}>{tr('ebld.lot.changer')}</button>
      </div>
    </div>
  );
}

// ── LE PLANCHER : la somme des prix mini, la couverture dite ──
export function PlancherLotEbay({ C, articles, prixC }) {
  const p = plancherLot(articles);
  if (!p.n) return null;
  const sous = p.totalC != null && Number.isInteger(prixC) && prixC < p.totalC;
  return (
    <div data-ebay-lot-plancher={p.totalC == null ? 'pas-su' : String(p.totalC)} data-connus={p.connus} data-sous={sous ? '1' : '0'} style={{ ...ligne(C), marginTop: 4, color: sous ? C.text : C.muted, fontWeight: sous ? 700 : 400 }}>
      {p.totalC == null ? tr('ebld.plancher.aucun')
        : p.complet ? tr('ebld.plancher.complet', { montant: eurC(p.totalC) })
        : tr('ebld.plancher.partiel', { montant: eurC(p.totalC), connus: String(p.connus), n: String(p.n) })}
      {sous ? <div data-ebay-lot-sous-plancher="">{tr('ebld.plancher.sous')}</div> : null}
    </div>
  );
}

// ── BOÎTE, ACCESSOIRES ET DÉFAUTS d'UN article (par son N°) ──
export function DetailsArticleEbay({ C, article, details, onChange, Photo, titre }) {
  const d = detailsPropres(details);
  // Chaque ligne en cours porte une clé locale (`_k`, jamais rangée) : React suit la ligne, pas sa place.
  const numero = React.useRef(0);
  const avecCle = (l) => l.map((x) => ({ ...x, _k: ++numero.current }));
  const [brouillons, setBrouillons] = React.useState(() => avecCle(d.defauts));
  const [choixPhoto, setChoixPhoto] = React.useState(-1);
  // Le registre a changé ailleurs (un autre article choisi) : on repart de ce qui est rangé.
  const cle = article ? String(article.num) : '';
  React.useEffect(() => { setBrouillons(avecCle(detailsPropres(details).defauts)); setChoixPhoto(-1); }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!article) return null;
  const photos = (Array.isArray(article.photos) ? article.photos : []).filter((u) => /^https?:\/\//.test(String(u || '')));
  const ranger = (acc, defauts) => onChange({ acc, defauts: defauts.map((x) => ({ texte: x.texte, photo: x.photo })) });
  const basculer = (k) => { const acc = { ...d.acc }; if (acc[k]) delete acc[k]; else acc[k] = true; ranger(acc, brouillons); };
  const changerDefaut = (i, champ, v) => { const l = brouillons.map((x, j) => (j === i ? { ...x, [champ]: v } : x)); setBrouillons(l); if (champ === 'photo') ranger(d.acc, l); };
  const finirTexte = () => ranger(d.acc, brouillons);
  const ajouter = () => { if (brouillons.length >= DEFAUTS_MAX) return; setBrouillons([...brouillons, { texte: '', photo: '', _k: ++numero.current }]); };
  const retirer = (i) => { const l = brouillons.filter((_, j) => j !== i); setBrouillons(l); setChoixPhoto(-1); ranger(d.acc, l); };
  return (
    <div data-ebay-details={article.num} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 12, minWidth: 0 }}>
      {titre ? <div className="vrm-display" style={{ fontSize: 14, fontWeight: 700, color: C.accentTexte }}>N°{article.num}</div> : null}
      <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'grid', gap: 6, minWidth: 0 }}>
        <legend style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 6 }}>{tr('ebld.acc.titre')}</legend>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(140px,100%),1fr))', gap: 6 }}>
          {ACCESSOIRES.map((k) => (
            <label key={k} data-ebay-acc={k} data-coche={d.acc[k] ? '1' : '0'} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '0 10px', border: `1px solid ${C.border}`, borderRadius: 12, background: C.card, color: C.text, fontSize: 14, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!d.acc[k]} onChange={() => basculer(k)} style={{ width: 20, height: 20, margin: 0, accentColor: C.accent }} />
              <span>{tr('ebld.acc.' + k)}</span>
            </label>
          ))}
        </div>
        <div style={ligne(C)}>{tr('ebld.acc.inconnu')}</div>
      </fieldset>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 8, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{tr('ebld.def.titre')}</div>
        {brouillons.length === 0 ? <div data-ebay-defauts="0" style={ligne(C)}>{tr('ebld.def.aucun')}</div> : null}
        {brouillons.map((x, i) => (
          <div key={x._k} data-ebay-defaut={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', minWidth: 0, gap: 6, border: `1px solid ${C.border}`, borderRadius: 12, padding: 10, background: C.card }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={x.texte} maxLength={DEFAUT_TEXTE_MAX} onChange={(e) => changerDefaut(i, 'texte', e.target.value)} onBlur={finirTexte}
                aria-label={tr('ebld.def.champ')} placeholder={tr('ebld.def.exemple')} data-ebay-defaut-texte={i}
                style={{ flex: 1, width: 0, minWidth: 0, minHeight: 44, padding: '0 12px', borderRadius: 12, border: `1px solid ${C.border}`, background: C.card2 || C.card, color: C.text, fontSize: 15, fontFamily: 'inherit' }} />
              <button type="button" className="sb-rond" aria-label={tr('ebld.def.retirer')} data-ebay-defaut-retirer={i} onClick={() => retirer(i)} style={{ minWidth: 44, minHeight: 44 }}>×</button>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {x.photo && Photo ? <Photo src={x.photo} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }} /> : null}
              <button type="button" className="sb-lien" data-ebay-defaut-photo={i} disabled={!photos.length} aria-expanded={choixPhoto === i} onClick={() => setChoixPhoto(choixPhoto === i ? -1 : i)} style={{ minHeight: 44 }}>{x.photo ? tr('ebld.def.photoAutre') : tr('ebld.def.photo')}</button>
            </div>
            {choixPhoto === i ? (
              <div role="group" aria-label={tr('ebld.def.photo')} className="vrm-rangee" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {photos.map((u, j) => (
                  <button key={u} type="button" className="sb-rond" aria-pressed={x.photo === u} aria-label={tr('ebld.def.photoN', { n: String(j + 1) })} data-ebay-defaut-photo-choix={j + 1}
                    onClick={() => { changerDefaut(i, 'photo', x.photo === u ? '' : u); setChoixPhoto(-1); }}
                    style={{ width: 56, height: 56, padding: 0, borderRadius: 12, overflow: 'hidden', border: `2px solid ${x.photo === u ? C.accent : C.border}` }}>
                    {Photo ? <Photo src={u} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : j + 1}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        {brouillons.length < DEFAUTS_MAX ? <div><button type="button" className="sb-touche" data-ebay-defaut-ajouter="" onClick={ajouter} style={{ minHeight: 44 }}>{tr('ebld.def.ajouter')}</button></div> : null}
      </div>
    </div>
  );
}
