// ── src/natif/ecrans/AchatsTel.jsx — LES CARTES D'ACHATS (26 déc. 2026) ─────────────────────────────────────────────────────────
// Julien, sur son téléphone : « les achats retirés, je veux bien les voir aussi », « en route […] tu mets le point relais d'arrivée, tu
// mets ça bien », « pourquoi tu mets détail pas encore lu à chaque fois sous chaque truc ? », « ça doit être beaucoup plus beau ».
//   · CarteAchat : la grande photo carrée, le titre, le prix, le compte ; la frise du suivi (Expédié · En route · Au point relais ·
//     Retiré) ; le point d'ARRIVÉE de CET achat (nom, rue, ville) et « Itinéraire ». Pas lu ⇒ la ligne n'est pas là.
//   · GroupePoint : le point où arrivent plusieurs achats, une fois, puis ses achats.
//   · GroupePrets : « Prêts, d'après Vinted » (téléphone et ordinateur) — comptés, sans carte de retrait vide.
// Aucune règle ici : le lieu, la frise, les groupes viennent de src/achats/arriveeAchat.js ; le retrait, de src/achats/achatsRetires.js.
import { nomSecable } from '../../nomSecable.jsx';
import React from 'react';
import { tr, date as dateLangue } from '../../i18n/index.js';
import { IconeV3 } from '../v3.jsx';
import { VignetteV4 } from '../v4.jsx';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { Pourquoi } from '../Actions.jsx';
import { quandRelatif } from '../RangeeArticle.jsx';
import { arriveePrevue } from '../../relaisPrevision.js';
import { mentionRecu } from '../../mentor/mention.js';
import { groupesArrivee, lieuDArrivee, itineraireArrivee, friseAchat } from '../../achats/arriveeAchat.js';
import { ageLecture } from '../../colis/pretsVinted.js';
import { copierCode } from '../../copier.js';
import { PilePoint } from './PilePoint.jsx';
import './achats-tel.css';

const apple = () => { try { return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent || ''); } catch (_) { return false; } };
const jour = (ms) => { try { return dateLangue(new Date(ms), { weekday: 'short', day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
export const moisEnMots = (m) => { try { const t = dateLangue(new Date(m + '-15T12:00:00'), { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); } catch (_) { return m; } };
// Un n° de suivi se lit en groupes de 4 — l'affichage seulement : la valeur entière reste sur `data-av-suivi` et dans la copie.
export const groupesDe4 = (n) => { const x = String(n == null ? '' : n).replace(/\s+/g, ''); const p = /^([A-Z]{2})(\d{3})(\d{3})(\d{3})([A-Z]{2})$/.exec(x); if (p) return p.slice(1).join('\u202f'); /* le n° postal international : XW 708 578 522 TS */ return x.length > 8 ? x.replace(/(.{4})(?=.)/g, '$1\u2009') : x; };
export const IcItineraire = () => <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d="M21 3 10.5 13.5"/><path d="M21 3l-6.8 18-3.7-7.5L3 9.8 21 3Z"/></svg>;
const IcPoint = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12v8h13v-8"/><path d="M10 20v-4.5h4V20"/></svg>;
const IcMaison = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/></svg>;

export const PhotoCarre = ({ src, Photo }) => <span className={'apt-photo' + (src && Photo ? '' : ' apt-photo-vide')} aria-hidden="true">{src && Photo ? Photo(src) : <VignetteV4 src="" taille={0}/>}</span>;

// La frise : une barre par étape, la dernière atteinte à la couleur ; le nom de chaque étape dessous.
function Frise({ f }) {
  const nom = (k) => tr('atel.f.' + k);
  return (
    <ol className="apt-frise" data-av-frise={f.courant} data-av-frise-fait={String(f.fait)} aria-label={tr('atel.f.aria', { etape: nom(f.courant) })}>
      {f.cles.map((etape, i) => <li key={etape} className={i < f.fait ? (i === f.fait - 1 ? 'est-la' : 'est-fait') : ''} aria-current={i === f.fait - 1 ? 'step' : undefined}><span>{nom(etape)}</span></li>)}
    </ol>
  );
}

// La date d'arrivée : LUE seulement (« Arrive demain », « Arrive lun. 29 déc. »), ou la période écrite par Vinted. Passée : « Prévu lun. … ».
function texteArrivee(l) {
  const a = arriveePrevue(l || {});
  if (a.cle === 'lue') return a.dans === 0 ? tr('atel.arrive.auj') : a.dans === 1 ? tr('atel.arrive.demain') : tr('atel.arrive.le', { date: jour(a.jour + 'T12:00:00') });
  if (a.cle === 'lue-passee') return tr('atel.arrive.prevu', { date: jour(a.jour + 'T12:00:00') });
  return a.cle === 'vinted' ? tr('atel.arrive.vinted', { periode: a.texte }) : '';
}

const Itineraire = ({ lieu, texte = '' }) => { const url = itineraireArrivee(lieu, { apple: apple() });
  return url ? <a className="apt-itineraire apt-rond sb-touche" title={tr('rle.itineraire')} href={url} target="_blank" rel="noopener noreferrer" data-av-itineraire="" aria-label={[tr('rle.itineraire'), texte || lieu.nom].join(' · ')}><IcItineraire/><span>{tr('rle.itineraire')}</span></a> : null; };

// La rue, puis le code postal et la ville : une ligne chacun.
const Adresse = ({ x }) => (x && x.lignes && x.lignes.length ? <span data-av-relais-adresse="">{x.lignes.join(', ')}</span> : null);

// Le pied d'une carte : le transporteur (logo), OÙ le colis arrive, son n° de suivi. Rien de lu ⇒ aucun pied.
function PiedLieu({ l, lieu, sansLieu = false, geste = true }) {
  const t = l && l.transporteur && !l.transporteur.raison && l.transporteur.nom ? l.transporteur : null;
  const suivi = l && l.suivi && l.suivi.n ? String(l.suivi.n) : '';
  const vu = sansLieu ? null : lieu;
  if (!vu && !t && !suivi) return null;
  const maison = !!vu && vu.sorte === 'domicile';
  const sous = [t ? t.nom : '', suivi ? groupesDe4(suivi) : ''].filter(Boolean).join(' · ');
  if (sansLieu) return <p className="apt-suivi-n" data-av-transport={t ? t.cle || '' : ''} data-av-suivi={suivi || undefined}>{sous}</p>;   // dans un groupe : le point et le logo sont en tête
  return (
    <div className="apt-pied" data-av-transport={t ? t.cle || '' : ''} data-av-dest-sorte={vu ? vu.sorte : undefined}>
      <span className="apt-pied-logo" aria-hidden="true">{t && t.cle ? <LogoTransporteur cle={t.cle} taille={vu ? 36 : 28}/> : maison ? <IcMaison/> : <IcPoint/>}</span>
      <span className="apt-pied-texte">
        {vu ? <b data-av-relais={maison ? undefined : ''} data-av-domicile={maison ? '' : undefined}>{maison ? tr('av.dest.domicile') : vu.nom}</b> : null}
        <Adresse x={vu}/>
        {sous ? <span className="apt-pied-suivi" data-av-suivi={suivi || undefined}>{sous}</span> : null}
      </span>
      {vu && geste ? <Itineraire lieu={vu}/> : null}
    </div>
  );
}

// Le compte, la date d'achat, l'outil, la mention du reçu : une ligne qui passe à la ligne, jamais coupée.
const Meta = ({ children }) => <span className="apt-meta" data-tt-meta="">{children}</span>;

// LE « ⋯ » D'UN POINT : ce qui n'a pas besoin d'être sous les yeux (copier l'adresse, les codes en grand, d'où vient le lieu, le suivi).
export function PlusDuPoint({ adresse = '', nom = '', children = null, cle = '' }) {
  const [ouvert, setOuvert] = React.useState(false), [ok, setOk] = React.useState(false);
  const m = React.useRef(null); React.useEffect(() => () => clearTimeout(m.current), []);
  if (!adresse && !children) return null;
  const copier = async () => { const r = await copierCode([nom, adresse].filter(Boolean).join(', ')); setOk(r); clearTimeout(m.current); m.current = setTimeout(() => setOk(false), 1600); };
  return (<>
    <button type="button" className="sb-touche apt-rond apt-plus" aria-expanded={ouvert ? 'true' : 'false'} aria-label={tr('atel.plus') + (nom ? ' · ' + nom : '')} data-av-point-plus={cle} onClick={() => setOuvert((o) => !o)}><IconeV3 nom="points" taille={18}/></button>
    {ouvert ? <div className="apt-point-plus" data-av-point-plus-ouvert="">
      {children}
      {adresse ? <button type="button" className="sb-touche apt-touche" data-av-copier-adresse="" onClick={copier}><span aria-live="polite">{ok ? tr('retraits.v.copie') : tr('atel.copierAdresse')}</span></button> : null}
    </div> : null}
  </>);
}
const Vendeur = ({ nom }) => (nom ? <span className="apt-vendeur" data-av-vendeur="">{tr('atel.vendeur', { nom })}</span> : null);
// LE COLIS, la même carte dans « En route » et « À retirer » (Julien : « comme l'autre ») : la grande photo, le logo du transporteur, la pastille ;
// dessous le titre, le vendeur, le prix, le compte et la date, puis `pied` (la frise). `droite` (À retirer) : la carte est deux fois plus
// large, le QR ou le code à montrer à côté de la photo, et `bas` (« Retiré ») dessous.
export function CarteColis({ attrs = {}, classe = '', photo = null, logo = null, pastille = null, titre, onToucher = null, vendeur = '', prix = null, meta = null, plus = null, pied = null, droite = null, bas = null }) {
  return (
    <article role="listitem" className={'apt-carte apt-colis ' + classe + (droite || bas ? ' est-double' : '') + (photo ? '' : ' est-sans-photo') + (droite ? '' : ' est-sans-code')} {...attrs}>
      {photo ? <div className="apt-colis-photo">{photo}{logo}{pastille}</div> : null}
      {droite}
      <div className="apt-colis-textes">
        {photo ? null : pastille}
        {onToucher ? <button type="button" className="apt-ouvrir" onClick={onToucher}><span className="apt-titre n-v3-ligne-titre">{titre}</span></button> : <span className="apt-titre n-v3-ligne-titre">{titre}</span>}
        <Vendeur nom={vendeur}/>
        {prix}{meta ? <Meta>{meta}</Meta> : null}{plus}
      </div>
      {bas ? <div className="apt-colis-bas">{bas}</div> : null}
      {pied}
    </article>
  );
}
// (26 déc., Julien : « retiré, c'est si tu glisses vers la gauche ») GLISSER LA CARTE : elle suit le doigt, le fond et la coche apparaissent ; passé 40 % elle
// part et se referme (« Annuler » reste 6 s), sinon elle revient. Un départ à moins de 24 px d'un bord est laissé au téléphone (retour arrière). Le
// défilement vertical n'est jamais pris. Au clavier et au lecteur d'écran : le bouton « Retiré », montré quand il a le focus.
export const SEUIL_RETIRE = 0.4, BORD_LIBRE = 24;
const CLE_VU = 'vrm_glisse_retire_vu';
const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
export function GlisserRetire({ actif = true, onRetire, libelle = '', cle = '', children }) {
  const hote = React.useRef(null), g = React.useRef(null), taire = React.useRef(0), parti = React.useRef(false);
  const poser = (dx, doux) => { const h = hote.current; if (!h) return; h.style.setProperty('--gx', dx + 'px'); h.style.setProperty('--gt', doux && !calme() ? '240ms' : '0ms'); h.dataset.glisse = dx === 0 ? '' : -dx >= h.offsetWidth * SEUIL_RETIRE ? 'pret' : 'tire'; };
  const partir = () => { const h = hote.current; if (!h || parti.current) return; parti.current = true; const l = h.offsetWidth, ht = h.offsetHeight; poser(-l, true); h.dataset.glisse = 'parti';
    const fin = () => { try { onRetire(); } catch (_) {} // « Annuler » la rend : la même carte revient à sa place
      setTimeout(() => { const x = hote.current; if (x) { parti.current = false; x.style.height = ''; poser(0, false); } }, 60); };
    if (calme() || typeof h.animate !== 'function') { fin(); return; }
    setTimeout(() => { h.animate([{ height: ht + 'px', opacity: 1 }, { height: 0, opacity: 0 }], { duration: 180, easing: 'cubic-bezier(.2,0,0,1)' }).onfinish = fin; }, 200); };
  // La première fois seulement, et après SON premier toucher sur l'écran (rien ne bouge au chargement) : la carte s'écarte un peu et revient.
  React.useEffect(() => { if (!actif || calme()) return undefined; const vu = () => { try { return !!localStorage.getItem(CLE_VU); } catch (_) { return true; } }; if (vu()) return undefined; let t;
    const montrer = () => { window.removeEventListener('pointerup', montrer); clearTimeout(t); t = setTimeout(() => { const h = hote.current, r = h && h.getBoundingClientRect(); if (vu() || !r || g.current || h.dataset.glisse || r.top < 0 || r.bottom > window.innerHeight) return; try { localStorage.setItem(CLE_VU, '1'); } catch (_) {}
      poser(-76, true); t = setTimeout(() => { if (!g.current && !parti.current) poser(0, true); }, 620); }, 500); };
    window.addEventListener('pointerup', montrer); return () => { clearTimeout(t); window.removeEventListener('pointerup', montrer); }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!actif) return children;
  return (
    <div className="apt-glisse" ref={hote} role="listitem" data-av-glisse={cle}
      onPointerDown={(e) => { if (parti.current || (e.pointerType === 'mouse' && e.button !== 0) || e.clientX < BORD_LIBRE || e.clientX > window.innerWidth - BORD_LIBRE) return; g.current = { x: e.clientX, y: e.clientY, id: e.pointerId, h: false }; }}
      onPointerMove={(e) => { const s = g.current; if (!s || s.id !== e.pointerId) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (!s.h) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (!(dx < 0 && -dx > Math.abs(dy) * 1.3)) { g.current = null; return; } s.h = true; try { hote.current.setPointerCapture(e.pointerId); } catch (_) {} }
        poser(Math.min(0, dx), false); }}
      onPointerUp={(e) => { const s = g.current; g.current = null; if (!s || !s.h) return; taire.current = Date.now(); if (s.x - e.clientX >= hote.current.offsetWidth * SEUIL_RETIRE) partir(); else poser(0, true); }}
      onPointerCancel={() => { g.current = null; poser(0, true); }} onClickCapture={(e) => { if (Date.now() - taire.current < 400) { e.preventDefault(); e.stopPropagation(); } }}>
      <span className="apt-glisse-fond" aria-hidden="true"><IconeV3 nom="coche" taille={26}/><b>{tr('retraits.g.retire')}</b></span>
      {children}
      <button type="button" className="sb-touche apt-touche apt-glisse-clavier" data-av-retire={cle} aria-label={libelle} onClick={partir}>{tr('retraits.g.retire')}</button>
    </div>
  );
}
// Plusieurs colis au même point : glisser fait défiler, « Retiré » est donc un bouton (« Annuler » le rend, comme partout).
export const BoutonRetire = ({ cle, libelle, onRetire }) => <button type="button" className="sb-touche apt-touche apt-retire-btn" data-av-retire={cle} aria-label={libelle} onClick={onRetire}><IconeV3 nom="coche" taille={16}/><span>{tr('retraits.g.retire')}</span></button>;
// Pas d'achat prouvé : la même case, avec le logo de SON transporteur (jamais une photo devinée).
export const CaseLogo = ({ cle, nom, attrs = {} }) => <span className="apt-case-logo" role="img" aria-label={nom || undefined} {...attrs}>{cle ? <LogoTransporteur cle={cle} taille={72}/> : <IcPoint/>}</span>;
export const LogoColis = ({ cle, nom, attrs = {} }) => (cle ? <span className="apt-colis-logo" role="img" aria-label={nom} {...attrs}><LogoTransporteur cle={cle} taille={28}/></span> : null);
// UN ACHAT EN ROUTE : la photo en gris, l'arrivée lue (sinon l'étape), la frise.
export function CarteEnRoute({ t, Photo, onToucher, attrs = {}, titre, plusieursComptes = false, avatar = null, marques = null }) {
  const l = t.ligne || null, frise = friseAchat(l), arrivee = texteArrivee(l), lieu = lieuDArrivee(l);
  const tp = l && l.transporteur && !l.transporteur.raison && l.transporteur.nom ? l.transporteur : null;
  const suivi = l && l.suivi && l.suivi.n ? String(l.suivi.n) : '';
  const mention = l ? mentionRecu(l.recuEtat, t.t) : null, quand = quandRelatif(t.t);
  const etat = arrivee || (frise ? tr('atel.f.' + frise.courant) : t.etat || '');
  return <CarteColis classe="apt-en-route av3-ligne-transport" onToucher={onToucher} titre={titre} vendeur={l && l.vendeur}
    attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-av-etat': t.etat || undefined, 'data-av-dest': lieu ? lieu.brut || lieu.sorte : undefined, 'data-mentor-mention': mention ? l.recuEtat : undefined, ...attrs }}
    photo={<PhotoCarre src={t.photo} Photo={Photo}/>} logo={tp ? <LogoColis cle={tp.cle} nom={tp.nom}/> : null}
    pastille={etat ? <span className="apt-pastille" data-av-arrivee-prevue={arrivee ? '' : undefined}>{etat}</span> : null}
    plus={/* le point de SA transaction, lu avec la carte (le nom se voit en tête du groupe) */ lieu && lieu.sorte !== 'domicile' ? <span className="vrm-sr" data-av-relais="" data-av-transport={tp ? tp.cle || '' : ''}>{tr('atel.f.route')} : <span className="n-v4-relais-nom">{lieu.brut || lieu.nom}</span></span>
      : <span className="vrm-sr" data-av-transport={tp ? tp.cle || '' : ''} {...(lieu ? { 'data-av-domicile': '' } : { 'data-av-relais': 'inconnu' })}>{lieu ? tr('av.dest.domicile') : tr('av.pointPasConnu')}</span>}
    prix={<span className="apt-prix" data-tt-meta=""><b className="n-tt-article-prix" data-tt-prix-article={t.prix ? '' : 'pas-su'}>{t.prix || '—'}</b>{marques}</span>}
    meta={<>
      {plusieursComptes && t.compte ? <span className="n-tt-article-qui" data-tt-compte-article={t.compte}>{avatar}<span className="n-tt-article-qui-nom">{nomSecable(t.compte)}</span></span> : null}
      {quand ? <time className="n-tt-quand" data-tt-quand={String(Math.round(Number(t.t)))} dateTime={new Date(Number(t.t)).toISOString()}>{quand}</time> : null}
      {mention ? <span className="apt-mention" data-av-mention-ligne="">{mention}</span> : null}</>}
    pied={<>{frise ? <div className="apt-suivi"><Frise f={frise}/></div> : null}{suivi ? <p className="apt-suivi-n" data-av-suivi={suivi}>{groupesDe4(suivi)}</p> : null}</>}/>;
}

// UN ACHAT. `mode` : 'route' (frise et lieu) · 'retire' (la date du retrait, l'état) · '' (À confirmer, Terminés, Annulés…).
export { Vendeur };
// Un colis marqué « Retiré » sans achat relié : son transporteur, son code, son n°, et l'inverse du geste.
export function CarteColisRetire({ c, nomTransp }) {
  const nomT = (nomTransp && nomTransp(c.transp)) || '';
  return (
    <article className="apt-carte apt-retire" data-av-coche-seul={c.cle}>
      <div className="apt-tete"><CaseLogo cle={c.transp} nom={nomT}/><div className="apt-textes"><span className="apt-titre n-v3-ligne-titre">{c.titre || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('retraits.g.colis'))}</span><Meta>{[c.lieu, c.code, c.suivi ? groupesDe4(c.suivi) : ''].filter(Boolean).join(' · ')}</Meta></div></div>
      <p className="apt-retire-le"><span className="apt-coche" aria-hidden="true"><IconeV3 nom="coche" taille={13}/></span><b>{c.ms ? tr('atel.retireLe', { date: jour(c.ms) }) : tr('atel.o.retires1')}</b></p>
      <div className="apt-retour-gestes"><button type="button" className="sb-touche apt-touche" data-av-remettre={c.cle} onClick={c.remettre}>{tr('atel.remettre')}</button></div>
    </article>);
}
export function CarteAchat({ t, Photo, onRemettre = null, onToucher, attrs = {}, titre, mode = '', groupe = false, plusieursComptes = false, avatar = null, marques = null }) {
  const l = t.ligne || null;
  const quand = quandRelatif(t.t);
  const mention = l && !l.lot ? mentionRecu(l.recuEtat, t.t) : null;
  const lieu = l && !l.lot ? lieuDArrivee(l) : null;
  const frise = mode === 'route' && l && !l.lot ? friseAchat(l) : null;
  const arrivee = mode === 'route' && l ? texteArrivee(l) : '';
  const lot = l && l.lot ? l.lot : null;
  const base = { 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-av-etat': t.etat || undefined, 'data-av-dest': lieu ? lieu.brut || lieu.sorte : undefined, 'data-mentor-mention': mention ? l.recuEtat : undefined };
  return (
    <article className={'apt-carte' + (mode ? ' apt-' + mode : '') + (lot ? ' av3-ligne-lot' : '')} {...base} {...(lot ? { 'data-achat-lot-suivi': l.lotSuiviEtat || 'lu', 'data-achat-lot-pct': lot.pct == null ? '' : String(lot.pct) } : {})} {...attrs}>
      <div className="apt-tete">
        {lot ? <span className="apt-photo apt-pile n-v4-lot-pile" aria-hidden="true">{(lot.photos.length ? lot.photos : ['']).slice(0, 3).map((p, i) => <span key={`${p || 'vide'}#${i}`}>{p && Photo ? Photo(p) : <VignetteV4 src="" taille={0}/>}</span>)}</span> : <PhotoCarre src={t.photo} Photo={Photo}/>}
        <div className="apt-textes">
          {onToucher ? <button type="button" className="apt-ouvrir" onClick={onToucher}><span className="apt-titre n-v3-ligne-titre">{titre}</span></button> : <span className="apt-titre n-v3-ligne-titre">{titre}</span>}
          <span className="apt-prix"><b className="n-tt-article-prix" data-tt-prix-article={t.prix ? '' : 'pas-su'}>{t.prix || '—'}</b>{marques}</span>
          {lot ? <span className="n-v4-lot-ligne"><span className="n-v4-lot-barre" aria-hidden="true"><span style={{ width: (lot.pct == null ? 0 : lot.pct) + '%' }}/></span><span className="n-v4-lot-suivi" data-achat-lot-suivi-texte="">{lot.texte}</span></span> : null}
          <Meta>
            {plusieursComptes && t.compte ? <span className="n-tt-article-qui" data-tt-compte-article={t.compte}>{avatar}<span className="n-tt-article-qui-nom">{nomSecable(t.compte)}</span></span> : null}
            {quand ? <time className="n-tt-quand" data-tt-quand={String(Math.round(Number(t.t)))} dateTime={new Date(Number(t.t)).toISOString()}>{quand}</time> : null}
            {mention ? <span className="apt-mention" data-av-mention-ligne="">{mention}</span> : null}
          </Meta>
        </div>
      </div>
      {mode === 'retire' && l && l.retrait ? <p className="apt-retire-le" data-av-retire-le={l.retrait.ms ? String(l.retrait.ms) : 'pas-lu'} data-av-retire-source={l.retrait.source}>
        <span className="apt-coche" aria-hidden="true"><IconeV3 nom="coche" taille={13}/></span><b>{l.retrait.ms ? tr('atel.retireLe', { date: jour(l.retrait.ms) }) : tr('atel.o.retires1')}</b><span>{l.etape && l.etape.valide ? tr('atel.fini') : tr('a3.o.confirmer')}</span></p> : null}
      {onRemettre && l && l.retrait && l.retrait.source === 'clic' && !(l.etape && l.etape.valide) ? <div className="apt-retour-gestes"><button type="button" className="sb-touche apt-touche" data-av-remettre={t.cle} onClick={() => onRemettre(l)}>{tr('atel.remettre')}</button></div> : null}
      {t.limiteSignaler ? <p className="apt-retour-etape est-presse" data-av-limite-signaler={String(t.limiteSignaler)}>{t.etat}</p> : null}
      {frise ? <div className="apt-suivi">{arrivee ? <p className="apt-arrivee" data-av-arrivee-prevue="">{arrivee}</p> : null}<Frise f={frise}/></div> : null}
      <PiedLieu l={l && !l.lot ? l : null} lieu={lieu} sansLieu={groupe} geste={mode !== 'retire'}/>
    </article>
  );
}

// L'EN-TÊTE D'UN POINT, le même partout : le logo, le nom et le nombre, l'adresse et les horaires dessous, « Itinéraire » et « ⋯ » à droite.
export const EntetePoint = ({ logo, nom, etiquette = null, gestes = null, attrs = {}, onOuvrir = null, children = null }) => (
  <header className="apt-point-tete" {...attrs}>
    <span className="apt-pied-logo" aria-hidden="true">{logo}</span>
    <span className="apt-point-nom">{onOuvrir ? <button type="button" className="apt-ouvrir-point" data-av-comptoir="" onClick={onOuvrir}>{nom}</button> : nom}{etiquette}</span>
    <span className="apt-point-gestes">{gestes}</span>
    {children ? <span className="apt-point-sous">{children}</span> : null}
  </header>);

// LE POINT où arrivent plusieurs achats : dit une fois (nom, rue, ville, « Itinéraire »), puis ses achats.
export function GroupePoint({ g, children }) {
  const x = g.lieu, nom = g.sorte === 'inconnu' ? tr('atel.inconnu') : g.sorte === 'domicile' ? tr('av.dest.domicile') : x.nom;
  const cles = [...new Set(g.l.map((t) => (t.ligne && t.ligne.transporteur && !t.ligne.transporteur.raison && t.ligne.transporteur.cle) || '').filter(Boolean))];
  return (
    <section className="apt-point" data-av-arrivee={g.cle} data-av-arrivee-n={String(g.n)} aria-label={nom}>
      <EntetePoint logo={g.sorte === 'domicile' ? <IcMaison/> : cles.length === 1 && x ? <LogoTransporteur cle={cles[0]} taille={36}/> : <IcPoint/>}
        nom={<b data-av-relais={x && x.nom ? '' : undefined}>{nom}</b>} etiquette={<i className={'apt-etiquette' + (g.arrive ? ' est-arrive' : '') + (g.n > 1 ? '' : ' vrm-sr')}>{g.n > 1 ? g.n : tr(g.arrive ? 'av3.cr.arrives' : 'atel.enRouteN', { n: g.n })}</i>} gestes={<>{x ? <Itineraire lieu={x}/> : null}{x && x.lieu ? <PlusDuPoint cle={g.cle} nom={nom} adresse={x.lieu}/> : null}</>}>
        {x ? <Adresse x={x}/> : null}</EntetePoint>
      {g.arrive ? children : <div className={'apt-rail' + (g.l.length === 1 ? ' apt-rail-seul' : '')} role="list" data-noswipe="1">{children}</div>}
    </section>
  );
}

// « Point relais connu pour 12 sur 60 » : une fois, en tête, avec le geste derrière « Pourquoi ? ».
export const Couverture = ({ c }) => (c && c.dire ? <div className="apt-couverture" data-av-couverture={`${c.connus}/${c.total}`}><p>{tr('atel.couverture', { n: c.connus, t: c.total })}</p><Pourquoi attrs={{ 'data-av-couverture-pourquoi': '' }}>{tr('atel.couverturePq')}</Pourquoi></div> : null);

// « PRÊTS, D'APRÈS VINTED » : des achats que Vinted dit au point, sans n° ni code lu (src/colis/pretsVinted.js). La MÊME carte, sous leur point (celui
// de LEUR conversation) : la photo de l'achat, et à droite « Code dans Vinted », qui ouvre la commande. Le code lu, la vraie carte la remplace.
// (27 déc. soir) La carte d'un tel achat, partagée : dans son groupe, ou dans la carte du MÊME point (même code postal et même rue) quand un colis y attend déjà.
export const cartePret = ({ Photo, titreDe, avatarDe, arriveDe, plusieursComptes = false, onToucher, onRetire = null }) => (t, mode = {}) => { const l = t.ligne, p = l.pretVinted, quand = quandRelatif(t.t);
    const tp = l.transporteur && !l.transporteur.raison && l.transporteur.nom ? l.transporteur : null;
    const pastille = !p.compte ? tr('atel.prets.peutEtre') : p.arriveeMs ? arriveDe(p.arriveeMs) : '';
    return <GlisserRetire key={t.cle} cle={t.cle} actif={!!onRetire && !mode.bouton} onRetire={() => onRetire(l)} libelle={tr('retraits.g.retire') + ' · ' + (t.titre || '')}><CarteColis bas={mode.bouton && onRetire ? <BoutonRetire cle={t.cle} libelle={tr('retraits.g.retire') + ' · ' + (t.titre || '')} onRetire={() => onRetire(l)}/> : null} classe="apt-retrait apt-pret" onToucher={onToucher ? onToucher(t) : null} titre={titreDe(t)} vendeur={l.vendeur}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-pret': p.compte ? '1' : '0', 'data-av-tuile-compte': t.compteCle || '' }}
      photo={<PhotoCarre src={t.photo} Photo={Photo}/>} logo={tp ? <LogoColis cle={tp.cle} nom={tp.nom}/> : null} pastille={pastille ? <span className="apt-pastille">{pastille}</span> : null}
droite={<div className="apt-cote"><span className="apt-cote-code"><span className="apt-pas-recu">{tr('atel.numPasLu')}</span></span>
        {l.conv ? <a className="apt-cote-lieu" href={l.conv} target="_blank" rel="noopener noreferrer" data-av-pret-vinted=""><IconeV3 nom="externe" taille={22}/><b>{tr('atel.prets.ouvrir')}</b></a> : null}</div>}
      prix={<span className="apt-prix"><b>{t.prix || '—'}</b></span>}
      meta={<>{plusieursComptes && t.compte ? <span className="n-tt-article-qui" data-tt-compte-article={t.compte}>{avatarDe(t)}<span className="n-tt-article-qui-nom">{nomSecable(t.compte)}</span></span> : null}{quand ? <time className="n-tt-quand">{quand}</time> : null}</>}/></GlisserRetire>; };
// (27 déc. soir, Julien : son achat « à retirer » disparaissait derrière le code du même point) Un colis au code que rien ne nomme et un achat que Vinted dit
// au MÊME point : UNE carte, un carton compté. L'achat s'y voit (photo, titre, prix), sous « Aussi à ce point » : rien n'affirme que ce code est le sien.
export const AussiAuPoint = ({ liste, Photo, titreDe, onToucher }) => (liste && liste.length ? <div className="apt-aussi" data-av-aussi={String(liste.length)}><span className="apt-aussi-lib">{tr('atel.aussi')}</span>
  {liste.map((t) => <button key={t.cle} type="button" className="apt-aussi-l" data-av-aussi-tx={String(t.ligne.cle)} onClick={onToucher ? onToucher(t) : undefined}><PhotoCarre src={t.photo} Photo={Photo}/><span><b>{titreDe(t)}</b>{t.prix ? <i>{t.prix}</i> : null}</span></button>)}</div> : null);
export function GroupesPrets({ liste, Photo, titreDe, avatarDe, arriveDe, plusieursComptes = false, onToucher, onRetire = null }) {
  const n = liste.filter((t) => t.ligne.pretVinted.compte).length;
  const lus = liste.map((t) => Number(t.ligne.pretVinted.luMs)).filter((v) => v > 0);
  const age = lus.length ? ageLecture(Math.min(...lus)) : null;
  const carte = cartePret({ Photo, titreDe, avatarDe, arriveDe, plusieursComptes, onToucher, onRetire });
  return (
    <div className="apt-liste apt-prets" data-av-prets={String(n)} data-av-prets-doubles={String(liste.length - n)} data-av-prets-age={age == null ? '' : String(age)}>
      {groupesArrivee(liste).map((g) => <GroupePoint key={g.cle} g={{ ...g, n: g.l.length, arrive: true }}><PilePoint items={g.l} rendre={carte}/></GroupePoint>)}
    </div>
  );
}

// L'attente : la forme des cartes, à leur hauteur (rien ne saute quand la liste arrive).
export const AttenteCartes = ({ n = 2 }) => <div className="apt-attente" aria-hidden="true">{Array.from({ length: n }, (_, i) => <div key={'attente-' + i} className="apt-attente-point">
  <div className="apt-attente-tete"><span className="n-os" style={{ width: 36, height: 36 }}/><span className="n-os" style={{ width: '46%', height: 20 }}/></div>
  <div className="apt-pile"><div className="apt-carte apt-colis apt-retrait"><div className="apt-colis-photo n-os"/><div className="apt-cote"><span className="n-os" style={{ height: 34, margin: '5px 14px' }}/><span className="n-os" style={{ flex: '1 1 auto' }}/></div>
    <div className="apt-colis-textes"><span className="n-os" style={{ width: '70%', height: 18 }}/><span className="n-os" style={{ width: '34%', height: 16, marginTop: 6 }}/></div></div></div></div>)}</div>;
