// ── src/relier/ChaineLien.jsx — ACHAT → ANNONCE → VENTE → BÉNÉFICE, d'un coup d'œil (26 déc. 2026, lot ro-relier) ──────────
// Julien : « quand on relie un achat, une vente, une annonce, ensemble, […] que ça soit parfait, figé dans le temps. »
//   · `ChaineLien` : la frise de l'article — trois photos, leur prix, leur date, et le bénéfice au bout ;
//   · `DernierLien` : le lien qu'on vient de faire, en une ligne, avec « Annuler » (la feuille « Relier » est déjà sur le suivant).
// Aucune règle ici : les moments viennent du registre figé (src/relier/lienFige.js `chaineDe`), le bénéfice de la règle de l'app.
// Un moment pas encore là reste vide (« — »), jamais deviné.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import './chaine-lien.css';

const eurosDe = (v) => { const n = v == null || String(v).trim() === '' ? NaN : Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n.toFixed(2).replace('.', ',') + '\u00a0€' : '—'; };
const jour = (d) => { const t = Date.parse(d || ''); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
const Vue = ({ src, Photo }) => (src ? (Photo ? <Photo src={src} alt="" loading="lazy" decoding="async"/> : <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/>) : null);

// chaine : `chaineDe(entrée)` · benefice : { texte, ton: 'plus'|'moins'|'' } | null · onVoir(cle) : ouvre l'achat, l'annonce, la vente.
export default function ChaineLien({ chaine, benefice = null, Photo = null }) {
  if (!chaine || !chaine.achat) return null;
  const { achat, annonce, vente, annulee } = chaine;
  const m = [
    { cle: 'achat', x: achat, photo: achat.photo, prix: chaine.prix, date: achat.date },
    { cle: 'annonce', x: annonce, photo: annonce && annonce.photo, prix: annonce && annonce.prix, date: annonce && annonce.date },
    { cle: 'vente', x: vente, photo: (vente && vente.photo) || (vente && annonce && annonce.photo) || '', prix: vente && vente.prix, date: vente && vente.date, annulee: !vente && annulee },
  ];
  return (
    <ol className="cl" data-cl={achat.tx} data-cl-moments={String(m.filter((y) => y.x).length)} aria-label={tr('rsf.chaine')}>
      {m.map((y) => (
        <li key={y.cle} className="cl-moment" data-cl-moment={y.cle} data-cl-la={y.x ? '1' : undefined}>
          <span className="cl-photo" aria-hidden="true"><Vue src={y.photo} Photo={Photo}/></span>
          <span className="cl-nom">{tr('rsf.m.' + y.cle)}</span>
          <span className="cl-prix">{y.x ? eurosDe(y.prix) : '—'}</span>
          <span className="cl-date">{y.annulee ? tr('rsf.annulee') : y.x ? jour(y.date) : ''}</span>
        </li>
      ))}
      <li className="cl-fin" data-cl-benefice={benefice && benefice.ton ? benefice.ton : 'attente'}>
        <span className="cl-nom">{tr('rsf.benefice')}</span>
        <span className="cl-gain">{benefice && benefice.texte ? benefice.texte : '—'}</span>
      </li>
    </ol>
  );
}

// dernier : { cle, photos: [url], benef, onAnnuler } — la clé change à chaque lien : la ligne entre d'un trait.
export function DernierLien({ dernier, Photo = null }) {
  if (!dernier) return null;
  return (
    <div className="cl-dernier" key={dernier.cle} data-fr-dernier={dernier.cle} role="status">
      <span className="cl-dernier-photos" aria-hidden="true">{dernier.photos.map((p, i) => <span key={['achat', 'annonce', 'vente'][i] || 'photo-' + p} className="cl-mini" data-cl-mini={String(i)}><Vue src={p} Photo={Photo}/></span>)}</span>
      <span className="cl-dernier-texte"><span className="cl-nom">{tr('rsf.relieCourt')}</span><b>{dernier.benef}</b></span>
      <button type="button" className="cl-annuler" data-fr-dernier-annuler="" onClick={dernier.onAnnuler}>{tr('rsf.annuler')}</button>
    </div>
  );
}
