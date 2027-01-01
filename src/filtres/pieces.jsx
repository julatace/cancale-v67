// ── src/filtres/pieces.jsx — LES PIÈCES D'UNE FEUILLE « FILTRES » (31 déc. 2026) ───────────────────────────────────────────────
// Julien, devant la feuille d'Annonces : « ces filtres ne sont vraiment pas beaux du tout, c'est horrible ». Des cases de largeurs
// différentes, des trous, cinq comptes à 0 au même rang que celui à 85. Les MÊMES pièces pour Annonces (AnnoncesFacettes.jsx), la
// feuille « Comptes » de Ventes, Achats, Messages et Stock (FiltrePlateformes.jsx) et les tuiles d'Achats (FiltresTuilesAchats.jsx) :
//   <BlocFiltre titre n>          une section : son titre, le nombre coché
//   <GrilleFiltre colonnes>       des cases ÉGALES (2 à 5 par rangée), le nom à gauche, son nombre à droite ; choix simple ou multiple
//   <ListeComptesFiltre>          un compte par ligne (photo, nom, nombre), le plus fourni d'abord ; ceux à 0 repliés sous une ligne ;
//                                 la date de lecture seulement quand elle a plus de 24 h
//   <RappelActifs>                ce qui est posé, chacun avec sa croix
// VUES PURES : les nombres arrivent calculés ; `null` = pas su (« — »), jamais 0.
import React from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { cx } from '../natif/outils.js';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import './pieces.css';

export const LECTURE_ANCIENNE_MS = 24 * 3600e3;   // la règle « en ligne » : au-delà, la lecture est ancienne
export const dateCourte = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
// « lu le 17 déc. » : seulement une lecture ancienne ; fraîche ou pas sue ⇒ rien (rien n'est inventé).
export const luAncien = (ms, maintenant = Date.now()) => (Number.isFinite(ms) && maintenant - ms > LECTURE_ANCIENNE_MS ? tr('va.luLe', { d: dateCourte(ms) }) : '');

const Croix = () => <svg className="flt-croix" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 7 7 17"/></svg>;
const Coche = () => <svg className="flt-coche" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>;
export const Chevron = ({ ouvert = false }) => <svg className="flt-chevron" data-ouvert={ouvert ? '1' : undefined} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>;

export function BlocFiltre({ titre, n = 0, attrs = null, className = '', children }) {
  return (
    <section className={cx('flt-bloc', className)} aria-label={titre} {...(attrs || {})}>
      <h3 className="flt-titre">{titre}{n ? <span className="flt-titre-n">{nombre(n)}</span> : null}</h3>
      {children}
    </section>
  );
}

// `options` : [{ cle, libelle, n, avant, non, desactive, attrs }] ; `choisis` : liste de clés (un choix simple : une seule).
// `simple` : un groupe de boutons radio (État, Relié, Ancienneté) — sinon des boutons à cocher.
export function GrilleFiltre({ options = [], choisis = [], onToucher, colonnes = 2, simple = false, libelle = '', attrs = null, className = '' }) {
  const l = options.filter(Boolean);
  if (!l.length) return null;
  return (
    <div className={cx('flt-grille', className)} style={{ '--flt-col': colonnes }} role={simple ? 'radiogroup' : 'group'} aria-label={libelle || undefined} data-flt-colonnes={String(colonnes)} {...(attrs || {})}>
      {l.map((o) => { const on = choisis.includes(o.cle);
        return <button key={o.cle} type="button" className={cx('flt-case', on && 'est-on', o.non && 'est-non', o.className)} role={simple ? 'radio' : undefined} aria-checked={simple ? (on ? 'true' : 'false') : undefined} aria-pressed={simple ? undefined : (on ? 'true' : 'false')}
          disabled={o.desactive || undefined} onClick={() => onToucher(o.cle)} {...(o.attrs || {})}>
          {o.avant || null}<span className="flt-case-t n-af-puce-t">{o.libelle}</span>{o.n != null ? <span className="flt-case-n n-af-puce-n">{typeof o.n === 'number' ? nombre(o.n) : o.n}</span> : null}
        </button>; })}
    </div>
  );
}

const uidDe = (c) => String(c.uid != null ? c.uid : String(c.cle || '').split(':').pop()).replace(/^nom:/, '');
// `comptes` : [{ cle, site, uid, libelle, n, avant? }] · `lus` : Map(uid Vinted → ms de lecture) · `sousDe(c)` : une phrase de plus.
export function ListeComptesFiltre({ comptes = [], choisis = [], onToucher, lus = null, sousDe = null, attrsDe = null, tous = null, avecSite = false }) {
  const [ouvert, setOuvert] = React.useState(false);
  const trie = comptes.map((c, i) => ({ c, i })).sort((x, y) => (Number(y.c.n) || 0) - (Number(x.c.n) || 0) || x.i - y.i).map((x) => x.c);
  // Un compte à 0 n'est pas un choix utile : replié. Coché, il reste en vue (on doit pouvoir le décocher) ; pas su ⇒ en vue.
  const zero = (c) => Number(c.n) === 0 && c.n != null && !choisis.includes(c.cle);
  const pleins = trie.filter((c) => !zero(c)), vides = trie.filter(zero);
  const replie = vides.length > 1 && pleins.length > 0;
  const ligne = (c) => { const on = choisis.includes(c.cle); const dit = [sousDe ? sousDe(c) : '', c.site === 'vinted' && lus ? luAncien(lus.get(uidDe(c))) : ''].filter(Boolean).join(' · ');
    return <button key={c.cle} type="button" className={cx('flt-compte', on && 'est-on', zero(c) && 'est-vide')} aria-pressed={on ? 'true' : 'false'} onClick={() => onToucher(c.cle)} {...(attrsDe ? attrsDe(c) : {})}>
      <span className="flt-compte-av" aria-hidden="true">{c.avant || <AvatarCompte compte={{ uid: uidDe(c), login: c.libelle, site: c.site }} taille={26} site={avecSite}/>}</span>
      <span className="flt-compte-t n-af-puce-t">{c.libelle}</span>
      {dit ? <span className="flt-compte-lu" data-flt-lu="">{dit}</span> : null}
      {on ? <span className="flt-compte-fin" aria-hidden="true"><Coche/></span> : null}
      <span className="flt-compte-n n-af-puce-n">{c.n != null ? nombre(c.n) : '—'}</span>
    </button>; };
  return (
    <div className="flt-comptes" role="group" aria-label={tr('v4a.compte')}>
      {tous ? <button type="button" className={cx('flt-compte', !choisis.length && 'est-on')} aria-pressed={!choisis.length ? 'true' : 'false'} onClick={tous.onClick} {...(tous.attrs || {})}>
        <span className="flt-compte-t">{tous.libelle}</span><span className="flt-compte-fin" aria-hidden="true">{!choisis.length ? <Coche/> : null}</span></button> : null}
      {(replie ? pleins : trie).map(ligne)}
      {replie ? <button type="button" className="flt-compte flt-plis" aria-expanded={ouvert ? 'true' : 'false'} onClick={() => setOuvert((v) => !v)} data-flt-vides={String(vides.length)}>
        <span className="flt-compte-t">{tr('va.sansAnnonce', { n: vides.length })}</span><span className="flt-compte-fin" aria-hidden="true"><Chevron ouvert={ouvert}/></span></button> : null}
      {replie && ouvert ? vides.map(ligne) : null}
    </div>
  );
}

// Ce qui est posé, en haut : [{ cle, lib, avant?, retirer }] — chacun avec sa croix ; rien de posé ⇒ rien.
export function RappelActifs({ items = [] }) {
  const l = items.filter(Boolean);
  if (!l.length) return null;
  return (
    <div className="flt-actifs" role="group" aria-label={tr('v4a.f.actifs', { n: l.length })} data-flt-actifs={String(l.length)}>
      {l.map((p) => <button key={p.cle} type="button" className="flt-actif" onClick={p.retirer} aria-label={tr('v4a.f.retirer', { v: p.lib })} data-flt-actif={p.cle}>
        {p.avant || null}<span className="flt-actif-t">{p.lib}</span><Croix/></button>)}
    </div>
  );
}
