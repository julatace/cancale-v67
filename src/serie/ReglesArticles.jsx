// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES RÈGLES PAR ARTICLE — L'ÉCRAN (1er janv. 2027, v25-publier). La règle : src/serie/regles.js.
//  Il coche des articles dans la grille, touche « Règles », choisit : filigrane, fond, prix, moment, compte, site. Ce qu'il ne touche pas
//  ne change pas ; « Comme les autres » revient au réglage général. Chaque exception se lit sur la carte (`Puces`), et se retire d'un toucher.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Feuille, Bouton, Glyphe } from '../natif/index.js';
import { tr, localeCourante } from '../i18n/index.js';
import { GalerieFonds } from '../masse/Masse.jsx';
import { exceptionsDe, prixSelon, quandValide } from './regles.js';
import './regles.css';

const heureDe = (ms) => new Date(ms).toLocaleString(localeCourante(), { weekday: 'short', hour: '2-digit', minute: '2-digit' });
export const motPrix = (r) => (r.type === 'fixe' ? tr('sr.puce.prixFixe') : r.type === 'marge' ? tr('sr.puce.marge', { v: String(r.v).replace('.', ',') }) : tr('sr.puce.' + r.type, { v: r.v }));
export function motException(e, { nomCompte = (x) => x } = {}) {
  if (e.cle === 'reco' || e.cle === 'visible') return tr('sr.puce.' + e.cle + '.' + e.valeur);
  if (e.cle === 'fond') return tr('sr.puce.fond', { f: tr('pmasse.fond.' + e.valeur) });
  if (e.cle === 'prix') return motPrix(e.valeur);
  if (e.cle === 'quand') return heureDe(e.valeur);
  if (e.cle === 'destination') return tr('pmasse.dest.' + e.valeur);
  if (e.cle === 'compte') return nomCompte(e.valeur);
  return tr('pmasse.sites.' + (e.valeur.includes('vinted') && e.valeur.includes('ebay') ? 'deux' : e.valeur[0]));
}

// Les exceptions d'un article, sur sa carte, et LE toucher qui les retire toutes.
export function Puces({ exceptions, nomCompte, onRetour, i }) {
  if (!exceptions.length) return null;
  return (
    <div className="sr-puces" data-sr-puces={exceptions.map((e) => e.cle).join(',')}>
      <ul>{exceptions.map((e) => <li key={e.cle} data-sr-puce={e.cle}>{motException(e, { nomCompte })}</li>)}</ul>
      {onRetour ? <button type="button" onClick={onRetour} aria-label={tr('sr.commeAutresN', { n: i + 1 })} data-sr-retour={i}><Glyphe nom="restore" taille={14}/><span>{tr('sr.commeAutres')}</span></button> : null}
    </div>);
}

// Un choix : des boutons qui passent à la ligne (44 px), un seul enfoncé ; rien d'enfoncé = les articles cochés n'ont pas le même.
function Choix({ titre, note = '', options, valeur, onChange, cle, ferme = '' }) {
  return (
    <section className="sr-bloc" data-sr-bloc={cle}>
      <h3>{titre}</h3>
      <div className="sr-choix" role="radiogroup" aria-label={titre}>
        {options.map((o) => <button key={o.cle} type="button" role="radio" aria-checked={valeur === o.cle} disabled={!!o.ferme} className={valeur === o.cle ? 'is-choisi' : ''} onClick={() => onChange(o.cle)} data-sr-choix={cle + ':' + o.cle}>{valeur === o.cle ? <Glyphe nom="check" taille={14}/> : null}<span>{o.libelle}</span></button>)}
      </div>
      {ferme || note ? <p className="sr-note" data-sr-note={cle}>{ferme || note}</p> : null}
    </section>);
}

const COMME = 'comme';
// `articles` : les articles cochés ; `general(x)` : le réglage général vu par cet article ; `onPoser(choix)`.
export default function FeuilleRegles({ articles, general, comptes = [], deuxSites = false, fonds = [], visibleFerme = '', recoFerme = '', nomCompte, maintenant = Date.now(), onPoser, onFermer }) {
  const [choix, setChoix] = React.useState({});
  const [px, setPx] = React.useState({ type: '', v: '', achat: '' });
  const [heure, setHeure] = React.useState('');
  const poser = (k, v) => setChoix((c) => ({ ...c, [k]: v }));
  // La valeur COMMUNE aux articles cochés ('' : ils diffèrent), sinon SON choix d'ici.
  const commun = (k, lire) => { if (Object.prototype.hasOwnProperty.call(choix, k)) return choix[k] || COMME; const l = [...new Set(articles.map((x) => lire(x) || COMME))]; return l.length === 1 ? l[0] : ''; };
  const exc = (k) => (x) => (exceptionsDe(x, general(x)).find((e) => e.cle === k) || {}).valeur;
  const moment = Object.prototype.hasOwnProperty.call(choix, 'quand') ? 'heure' : Object.prototype.hasOwnProperty.call(choix, 'destination') ? choix.destination || COMME
    : commun('_m', (x) => (Number(x.quand) > 0 ? 'heure' : exc('destination')(x)));
  const choisirMoment = (k) => setChoix((c) => { const n = { ...c }; delete n.quand; delete n.destination; if (k === 'heure') { const communeH = [...new Set(articles.map((x) => Number(x.quand) || 0))]; n.quand = communeH.length === 1 ? communeH[0] : 0; if (n.quand) setHeure(locale(n.quand)); } else n.destination = k === COMME ? '' : k; return n; });
  const typePrix = px.type || (Object.prototype.hasOwnProperty.call(choix, 'prix') && !choix.prix ? COMME : commun('_p', (x) => x.prixRegle && x.prixRegle.type));
  const regle = px.type ? { type: px.type, v: px.v } : null;
  const base = (x) => (x.prixRegle && x.prixRegle.avant ? x.prixRegle.avant.prix : (x.champs && x.champs.prix) || '');
  const calc = regle ? articles.map((x) => ({ de: base(x), a: prixSelon(regle, { prix: base(x), achat: px.achat || x.achat }) })) : [];
  const nKo = calc.filter((c) => c.a == null).length, ex = calc.find((c) => c.a != null);
  const heureKo = moment === 'heure' && Object.prototype.hasOwnProperty.call(choix, 'quand') && !quandValide(choix.quand, maintenant);
  const prixKo = !!regle && nKo === calc.length;
  const rien = !Object.keys(choix).length && !regle;
  const valider = () => onPoser({ ...choix, ...(regle ? { prix: regle, ...(px.type === 'marge' && px.achat ? { achat: px.achat } : {}) } : {}) });
  const trois = (k) => [{ cle: COMME, libelle: tr('sr.commeAutres') }, { cle: 'avec', libelle: tr('sr.avec') }, { cle: 'sans', libelle: tr('sr.sans') }].map((o) => ({ ...o, ferme: k === 'visible' ? visibleFerme && o.cle !== COMME : recoFerme && o.cle !== COMME }));
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('sr.titre', { n: articles.length })} detente="pleine" attrs={{ 'data-sr': String(articles.length) }}
      pied={<Bouton variante="plein" large icone={<Glyphe nom="check" taille={18}/>} indisponible={rien || heureKo || prixKo} raison={tr(heureKo ? 'sr.heureKo' : prixKo ? 'sr.prixKo' : 'sr.rien')} onClick={valider} attrs={{ 'data-sr-appliquer': String(articles.length) }}>{tr('sr.appliquer', { n: articles.length })}</Bouton>}>
      <div className="sr">
        <Choix cle="reco" titre={tr('sr.reco')} note={tr('sr.recoNote')} ferme={recoFerme} options={trois('reco')} valeur={commun('reco', exc('reco'))} onChange={(k) => poser('reco', k === COMME ? '' : k)}/>
        <Choix cle="visible" titre={tr('sr.visible')} note={tr('sr.visibleNote')} ferme={visibleFerme} options={trois('visible')} valeur={commun('visible', exc('visible'))} onChange={(k) => poser('visible', k === COMME ? '' : k)}/>
        <section className="sr-bloc" data-sr-bloc="fond"><h3>{tr('sr.fond')}</h3>
          <div className="sr-choix"><button type="button" aria-pressed={commun('fond', exc('fond')) === COMME} className={commun('fond', exc('fond')) === COMME ? 'is-choisi' : ''} onClick={() => poser('fond', '')} data-sr-choix="fond:comme">{commun('fond', exc('fond')) === COMME ? <Glyphe nom="check" taille={14}/> : null}<span>{tr('sr.commeAutres')}</span></button></div>
          <GalerieFonds fonds={fonds} valeur={commun('fond', exc('fond'))} onChange={(k) => poser('fond', k)} attrs={{ 'data-sr-fonds': '' }}/></section>
        <Choix cle="prix" titre={tr('sr.prix')} options={[{ cle: COMME, libelle: tr('sr.prixComme') }, ...['fixe', 'moins', 'plus', 'marge'].map((k) => ({ cle: k, libelle: tr('sr.prix.' + k) }))]} valeur={typePrix}
          onChange={(k) => { if (k === COMME) { setPx({ type: '', v: '', achat: '' }); poser('prix', null); } else { setChoix((c) => { const n = { ...c }; delete n.prix; return n; }); setPx((p) => ({ ...p, type: k, v: p.type === k ? p.v : k === 'moins' || k === 'plus' ? '10' : k === 'marge' ? '2' : '' })); } }}/>
        {px.type ? <div className="sr-champs">
          {px.type === 'marge' ? <label><span>{tr('sr.paye')}</span><input type="text" inputMode="decimal" autoComplete="off" value={px.achat} placeholder="0" onChange={(e) => { const v = e.target.value.replace(/[^\d.,]/g, ''); setPx((p) => ({ ...p, achat: v })); }} data-sr-achat=""/></label> : null}
          <label><span>{tr('sr.prixV.' + px.type)}</span><input type="text" inputMode="decimal" autoComplete="off" value={px.v} placeholder="0" onChange={(e) => { const v = e.target.value.replace(/[^\d.,]/g, ''); setPx((p) => ({ ...p, v })); }} data-sr-prix-v=""/></label>
          <p className="sr-note" role="status" data-sr-calcul={ex ? ex.a : ''}>{ex ? (ex.de ? tr('sr.calcul', { de: ex.de, a: String(ex.a).replace('.', ',') }) : tr('sr.calculSeul', { a: String(ex.a).replace('.', ',') })) : tr('sr.prixKo')}{ex && nKo ? ' ' + tr('sr.prixKoN', { n: nKo }) : ''}</p>
        </div> : null}
        <Choix cle="moment" titre={tr('sr.moment')} options={[{ cle: COMME, libelle: tr('sr.commeAutres') }, ...['ligne', 'brouillon', 'plusTard'].map((k) => ({ cle: k, libelle: tr('pmasse.dest.' + k) })), { cle: 'heure', libelle: tr('sr.aHeure') }]} valeur={moment} onChange={choisirMoment}/>
        {moment === 'heure' ? <div className="sr-champs"><label><span>{tr('sr.jourHeure')}</span><input type="datetime-local" value={heure || (choix.quand ? locale(choix.quand) : '')} min={locale(maintenant + 120000)} max={locale(maintenant + 7 * 86400000)}
          onChange={(e) => { setHeure(e.target.value); const t = new Date(e.target.value).getTime(); setChoix((c) => { const n = { ...c, quand: Number.isFinite(t) ? t : 0 }; delete n.destination; return n; }); }} data-sr-heure=""/></label>
          {heureKo ? <p className="sr-note" role="status" data-sr-heure-ko="">{tr('sr.heureKo')}</p> : null}</div> : null}
        {comptes.length > 1 ? <Choix cle="compte" titre={tr('sr.compte')} options={[{ cle: COMME, libelle: tr('sr.commeAutres') }, ...comptes.map((c) => ({ cle: String(c.uid), libelle: nomCompte(c.uid) }))]} valeur={commun('compte', exc('compte'))} onChange={(k) => poser('compte', k === COMME ? '' : k)}/> : null}
        {deuxSites ? <Choix cle="sites" titre={tr('sr.sites')} options={[{ cle: COMME, libelle: tr('sr.commeAutres') }, ...['vinted', 'ebay', 'deux'].map((k) => ({ cle: k, libelle: tr('pmasse.sites.' + k) }))]}
          valeur={(() => { const mot = (l) => (!l || l === COMME ? COMME : l.includes('vinted') && l.includes('ebay') ? 'deux' : l[0]); if (Object.prototype.hasOwnProperty.call(choix, 'sites')) return mot(choix.sites); const l = [...new Set(articles.map((x) => mot(exc('sites')(x))))]; return l.length === 1 ? l[0] : ''; })()}
          onChange={(k) => poser('sites', k === COMME ? null : k === 'deux' ? ['vinted', 'ebay'] : [k])}/> : null}
      </div>
    </Feuille>);
}
function locale(ms) { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
