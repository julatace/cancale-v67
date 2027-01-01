// ── src/natif/ecrans/AnnoncesCase.jsx — le compte d'une annonce, un brouillon, la case de la grille (31 déc. 2026) ───────────────
// Julien : « on ne voit pas le nom du compte sur les annonces, je voudrais que ce soit le cas » ; « deux brouillons ne sont pas sur
// mon Vinted ». <MotCompte> : la photo (ou l'initiale) et le nom, sur chaque rangée et chaque case dès que PLUSIEURS comptes sont
// affichés ; un seul ⇒ l'écran le dit une fois en tête. <LignesBrouillon> : son compte, puis d'où il vient et quand il a été vu.
// <CaseAnnonce> : la grille à trois colonnes (photo, N°, prix, compte ou taille), pour voir tous ses articles d'un coup.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { AvatarCompte } from '../CompteV4.jsx';
import { SigneEtat, MotEtat } from '../EtatAnnonce.jsx';   // (1er janv. 2027)
import { VignetteV4 } from '../v4.jsx';
import { Plaque } from '../Plaque.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { Glyphe } from '../icones.jsx';
import { MarqueNouveau } from '../../vu/Nouveaute.jsx';
import { dateCourte } from '../../filtres/pieces.jsx';

const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const nomDe = (c) => c.pseudo || ('#' + c.compte);
// `comptes` : ceux de l'article (src/articles/groupesArticles.js `comptesArticle`) ; plus d'un ⇒ le premier « +1 ».
// `sites` (la liste mêle plusieurs sites) : la marque du site en petit badge SUR l'avatar, un avatar par compte (deux au plus) — jamais un mot de plus.
export function MotCompte({ comptes = [], taille = 16, sites = false }) {
  const c = comptes[0]; if (!c) return null;
  if (sites) return <span className="ens-cpt" data-ens-compte={comptes.map((x) => x.cle).join(',')} data-ens-sites={comptes.map((x) => x.site).join(',')}>
    {comptes.slice(0, 2).map((x) => <span key={x.cle} className="ens-av" title={NOM_SITE[x.site] || x.site}><AvatarCompte compte={{ uid: x.compte, login: nomDe(x), site: x.site }} taille={taille + 2} site={false}/><i className="ens-av-site"><LogoSite site={x.site} taille={12} nom={NOM_SITE[x.site] || ''}/></i></span>)}
    <span className="ens-cpt-t">{nomDe(c)}{comptes.length > 1 ? ' +' + (comptes.length - 1) : ''}</span></span>;
  return <span className="ens-cpt" data-ens-compte={comptes.map((x) => x.cle).join(',')}>
    <AvatarCompte compte={{ uid: c.compte, login: nomDe(c), site: c.site }} taille={taille} site={false}/><span className="ens-cpt-t">{nomDe(c)}{comptes.length > 1 ? ' +' + (comptes.length - 1) : ''}</span></span>;
}
// D'où il vient, prouvé, puis sa dernière lecture : « Brouillon Vinted · vu le 29 déc. » ; vieille de plus de 24 h ⇒ « pas revu depuis 12 j ».
export const texteBrouillon = (b) => [tr('va.br.' + b.origine), b.vu == null ? tr('va.br.jamais') : b.ancien ? tr('va.br.ancien', { n: Math.max(1, b.jours) }) : new Date(b.vu).toDateString() === new Date().toDateString() ? tr('va.br.vuJour') : tr('va.br.vu', { d: dateCourte(b.vu) })].join(' · ');
export function LignesBrouillon({ b }) {
  if (!b) return null;
  return <span className="ens-br" data-ens-brouillon={b.origine} data-ens-ancien={b.ancien ? '1' : undefined}>{texteBrouillon(b)}</span>;
}

export function CaseAnnonce({ a, comptes = null, sites = false, euros, etat = '', signe = '', brouillon = null, selection = null, onOuvrir, onGestes = null, attrs = null, revele = null }) {
  const grise = selection && !selection.cochable;
  const clic = () => { if (selection) { if (selection.cochable) selection.onBascule(); return; } onOuvrir(a); };
  const bas = brouillon && brouillon.ancien && brouillon.jours != null ? tr('va.br.ancienCourt', { n: Math.max(1, brouillon.jours) }) : '';
  return (
    <div {...(revele || {})} className={'g3' + (revele && revele.className ? ' ' + revele.className : '')} style={revele ? revele.style : undefined} role="button" tabIndex={0} aria-pressed={selection ? (selection.cochee ? 'true' : 'false') : undefined} aria-disabled={grise ? 'true' : undefined}
      aria-label={[a.titre || tr('egalite.sansTitre'), a.numero ? 'N° ' + a.numero : '', a.prix != null ? euros(a.prix) : '', comptes && comptes[0] ? nomDe(comptes[0]) : ''].filter(Boolean).join(' · ')}
      onClick={clic} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); clic(); } }} data-ad-carte="" data-ad-etat={a.etat} data-inv-photo={a.photo || ''} {...(attrs || {})}>
      <span className="g3-photo" data-sans-visionneuse=""><VignetteV4 src={a.photo || ''} taille={null}/>
        {signe ? <SigneEtat etat={signe} seul={!etat} voile={!!etat}/> : null}
        {etat ? <MotEtat etat={etat} className="g3-etat n-etat-photo"/> : null}
        {a.numero ? (a.doublon ? <span className="g3-plaque"><Plaque numero={a.numero} doublon/></span> : <span className="g3-num" data-inv-n={a.numero}>{a.numero}</span>) : null}
        {selection ? <span className="g3-coche" data-ad-coche={selection.cochee ? '1' : '0'} aria-hidden="true">{selection.cochee ? <Glyphe nom="check" taille={16}/> : null}</span> : null}
      </span>
      <span className="g3-l"><span className="g3-prix" data-ad-prix={a.prix != null ? '1' : '0'} data-ad-prix-v={a.prix != null ? String(a.prix) : ''}><MarqueNouveau genre="annonces" id={a.cle} t={a.depuis}/>{a.prix != null ? euros(a.prix) : '—'}</span>
        {onGestes && !selection ? <button type="button" className="g3-plus" data-ad-gestes={a.cle} aria-label={tr('egalite.d.gestes', { titre: a.titre || '' })} onClick={(e) => { e.stopPropagation(); onGestes(a); }}><Glyphe nom="more" taille={18}/></button> : null}</span>
      <span className="g3-b">{comptes && comptes.length ? <MotCompte comptes={comptes} taille={13} sites={sites}/> : <span className="ens-cpt-t">{bas || (a.taille ? tr('listes.phrase.taille', { v: a.taille }) : '\u00a0')}</span>}</span>
    </div>
  );
}
