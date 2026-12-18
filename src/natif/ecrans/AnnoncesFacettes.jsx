// ── src/natif/ecrans/AnnoncesFacettes.jsx — LA FEUILLE « FILTRER » D'ANNONCES (17 déc. 2026) ─────────────────────────────────
// Julien : « filtrer par marque […] les marques qui figurent sur les annonces ; les tailles, les couleurs […] par compte, par
// plateforme aussi. Il faut que ce soit très bien fait, que je puisse bien voir ça, beaucoup plus intuitif. »
// Comme la feuille de filtres de Photos / de l'App Store : des sections (Plateforme · Compte · Marque · Taille · Couleur), des
// puces à choix multiples avec LEUR nombre (les articles qu'on verrait en la cochant), une recherche dans Marque quand il y en a
// beaucoup, une vraie pastille de couleur. VUE PURE, chargée à la demande (la feuille n'alourdit pas l'ouverture d'Annonces) :
// les valeurs et les nombres arrivent calculés (src/articles/facettes.js), rien n'est lu ni écrit ici.
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { cx } from '../outils.js';
import { MarqueSite } from '../../plateformes/MarqueSite.jsx';
import { NON, teinteCouleur } from '../../articles/facettes.js';
import './annonces-facettes.css';

const NOMS_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const MAX_MARQUES = 12;   // au-delà, les 12 plus nombreuses + « Voir les N » ; la recherche apparaît

// UNE puce : la sélection à l'encre pleine (aria-pressed), son nombre en chiffres alignés ; « Non renseignée » en italique gris.
function Puce({ libelle, n, on, onClick, avant = null, non = false, attrs = null }) {
  return (
    <button type="button" className={cx('n-af-puce', on && 'on', non && 'is-non')} aria-pressed={on ? 'true' : 'false'} onClick={onClick} {...(attrs || {})}>
      {avant}
      <span className="n-af-puce-t">{libelle}</span>
      {n != null ? <span className="n-af-puce-n">{nombre(n)}</span> : null}
    </button>
  );
}
// La pastille de couleur : la teinte du nom LU (« Noir », « Bleu marine ») ; « Multicolore » en dégradé ; inconnue ⇒ un rond vide.
function Pastille({ nom }) {
  const t = teinteCouleur(nom);
  return <span className="n-af-pastille" aria-hidden="true" data-af-teinte={t ? (t === 'multi' ? 'multi' : 'oui') : 'non'} style={t && t !== 'multi' ? { '--af-teinte': t } : undefined}/>;
}
function Section({ titre, cle, n, compacte, resume, children }) {
  if (compacte) return (
    <details className="n-af-accord" data-af-section={cle}>
      <summary className="n-af-sommaire">
        <span className="n-af-som-t">{titre}</span>
        {n ? <span className="n-af-titre-n" aria-label={tr('v4a.f.actifs', { n })}>{nombre(n)}</span> : null}
        {resume ? <span className="n-af-som-r">{resume}</span> : null}
        <svg className="n-af-som-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </summary>
      <div className="n-af-accord-corps">{children}</div>
    </details>
  );
  return (
    <section className="n-af-section" data-af-section={cle} aria-label={titre}>
      <h3 className="n-af-titre">{titre}{n ? <span className="n-af-titre-n">{nombre(n)}</span> : null}</h3>
      {children}
    </section>
  );
}

function RechercheFacette({ valeur, onValeur, libelle, attrs }) {
  return <label className="n-af-cherche">
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4.5-4.5"/></svg>
    <input type="search" value={valeur} onChange={(e) => onValeur(e.target.value)} placeholder={libelle} aria-label={libelle} enterKeyHint="search" autoComplete="off" {...attrs}/>
  </label>;
}

// `choix` { marque, taille, couleur } · `onChoix(c)` · `options` { marque: [{ cle, libelle, n, non }], … } ;
// `sites` [{ cle, n, pasLu }] · `choixSites` · `onSites(l)` ; `comptes` [{ cle, site, libelle, n }] · `choixComptes` · `onComptes(l)`.
export default function SectionsFiltres({ choix, onChoix, options, sites = [], choixSites = [], onSites, comptes = [], choixComptes = [], onComptes, compacte = false }) {
  const [qMarque, setQMarque] = React.useState('');
  const [qCompte, setQCompte] = React.useState('');
  const [toutesMarques, setToutesMarques] = React.useState(false);
  const basculer = (s, k) => { const l = (choix && choix[s]) || []; onChoix({ ...choix, [s]: l.includes(k) ? l.filter((x) => x !== k) : [...l, k] }); };
  const bascListe = (l, k) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  const opt = options || { marque: [], taille: [], couleur: [] };
  const on = (s, k) => !!(choix && Array.isArray(choix[s]) && choix[s].includes(k));
  const libNon = tr('v4a.f.non');
  // Marque : la recherche (casse et accents ignorés) ; sans recherche, les plus nombreuses, les cochées toujours montrées.
  const plier = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = plier(qMarque.trim());
  const qs = plier(qCompte.trim());
  const comptesAffiches = qs ? comptes.filter((c) => plier(c.libelle).includes(qs)) : comptes;
  const marquesV = opt.marque.filter((o) => !o.non);
  const nonMarque = opt.marque.find((o) => o.non) || null;
  const cherche = marquesV.length > MAX_MARQUES;
  let marquesMontrees = q ? marquesV.filter((o) => plier(o.libelle).includes(q)) : marquesV;
  const cachees = !q && !toutesMarques && marquesMontrees.length > MAX_MARQUES ? marquesMontrees.length - MAX_MARQUES : 0;
  if (cachees) marquesMontrees = [...marquesMontrees.slice(0, MAX_MARQUES), ...marquesMontrees.slice(MAX_MARQUES).filter((o) => on('marque', o.cle))];
  const sitesVus = sites.filter((s) => !s.pasLu || choixSites.includes(s.cle));
  const resume = (liste, sel, obtenir = (x) => x.libelle, vide = tr('v4a.tous')) => {
    if (!sel.length) return vide;
    const premier = liste.find((x) => x.cle === sel[0]);
    return (premier ? obtenir(premier) : sel[0]) + (sel.length > 1 ? ' +' + (sel.length - 1) : '');
  };
  const resumeOpt = (s) => resume(opt[s], (choix && choix[s]) || [], (v) => v.non ? libNon : v.libelle,
    opt[s].some((v) => !v.non) ? tr('v4a.tous') : tr('v4a.f.non'));
  const nSel = (s) => ((choix && choix[s]) || []).length;
  return (
    <div className={cx('n-af', compacte && 'n-af-compacte')} data-af-feuille="">
      {sitesVus.length > 1 ? <Section titre={tr('v4a.f.plateforme')} cle="plateforme" n={choixSites.length} compacte={compacte} resume={resume(sitesVus, choixSites, (v) => NOMS_SITE[v.cle] || v.cle)}>
        {/* Les repères de la rangée Plateformes (`data-fsc`, scripts/bancs/_fsc.cjs) : le même choix retenu, à choix multiples. */}
        <div className="n-af-puces" data-fsc="annonces" data-fp-choix={choixSites.length ? choixSites.join(',') : 'toutes'}
          data-fsc-options={['toutes', ...sitesVus.map((s) => s.cle)].map((c) => c + ':').join('|')}>
          {sitesVus.map((s) => <Puce key={s.cle} libelle={NOMS_SITE[s.cle] || s.cle} n={s.n} on={choixSites.includes(s.cle)} onClick={() => onSites(bascListe(choixSites, s.cle))}
            avant={<span className="n-af-site" aria-hidden="true"><MarqueSite site={s.cle} taille={14}/></span>} attrs={{ 'data-fsc-site': s.cle, 'data-af-site': s.cle, disabled: s.pasLu || undefined }}/>)}
        </div>
      </Section> : null}
      {comptes.length > 1 ? <Section titre={tr('v4a.compte')} cle="compte" n={choixComptes.length} compacte={compacte} resume={resume(comptes, choixComptes)}>
        {compacte && comptes.length > 8 ? <RechercheFacette valeur={qCompte} onValeur={setQCompte} libelle={tr('v4a.f.chercherCompte')} attrs={{ 'data-af-cherche-compte': '' }}/> : null}
        {qs && !comptesAffiches.length ? <p className="n-af-vide">{tr('v4a.f.aucunCompte')}</p> : null}
        <div className="n-af-puces">
          {comptesAffiches.map((c) => <Puce key={c.cle} libelle={c.libelle} n={c.n} on={choixComptes.includes(c.cle)} onClick={() => onComptes(bascListe(choixComptes, c.cle))}
            avant={<span className="n-af-site" aria-hidden="true"><MarqueSite site={c.site} taille={12}/></span>} attrs={{ 'data-af-compte': c.cle, 'data-fsc-compte': c.cle }}/>)}
        </div>
      </Section> : null}
      <Section titre={tr('v4a.f.marque')} cle="marque" n={nSel('marque')} compacte={compacte} resume={resumeOpt('marque')}>
        {cherche ? <RechercheFacette valeur={qMarque} onValeur={setQMarque} libelle={tr('v4a.f.chercherMarque')} attrs={{ 'data-af-cherche-marque': '' }}/> : null}
        {marquesV.length || nonMarque ? <div className="n-af-puces" data-af-liste="marque">
          {marquesMontrees.map((o) => <Puce key={o.cle} libelle={o.libelle} n={o.n} on={on('marque', o.cle)} onClick={() => basculer('marque', o.cle)} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}
          {!q && nonMarque ? <Puce non libelle={libNon} n={nonMarque.n} on={on('marque', NON)} onClick={() => basculer('marque', NON)} attrs={{ 'data-af-valeur': NON, 'data-af-n': String(nonMarque.n) }}/> : null}
        </div> : <p className="n-af-vide">{tr('v4a.f.aucunChamp')}</p>}
        {q && !marquesMontrees.length ? <p className="n-af-vide">{tr('v4a.f.aucuneMarque')}</p> : null}
        {cachees || (toutesMarques && !q && marquesV.length > MAX_MARQUES) ? <button type="button" className="n-af-lien" onClick={() => setToutesMarques((v) => !v)} data-af-toutes="">
          {cachees ? tr('v4a.f.voirTout', { n: nombre(marquesV.length) }) : tr('v4a.f.moins')}</button> : null}
      </Section>
      <Section titre={tr('v4a.f.taille')} cle="taille" n={nSel('taille')} compacte={compacte} resume={resumeOpt('taille')}>
        {opt.taille.length ? <div className="n-af-puces" data-af-liste="taille">
          {opt.taille.map((o) => <Puce key={o.cle} non={!!o.non} libelle={o.non ? libNon : o.libelle} n={o.n} on={on('taille', o.cle)} onClick={() => basculer('taille', o.cle)} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}
        </div> : <p className="n-af-vide">{tr('v4a.f.aucunChamp')}</p>}
      </Section>
      <Section titre={tr('v4a.f.couleur')} cle="couleur" n={nSel('couleur')} compacte={compacte} resume={resumeOpt('couleur')}>
        {opt.couleur.length ? <div className="n-af-puces" data-af-liste="couleur">
          {opt.couleur.map((o) => <Puce key={o.cle} non={!!o.non} libelle={o.non ? libNon : o.libelle} n={o.n} on={on('couleur', o.cle)} onClick={() => basculer('couleur', o.cle)}
            avant={o.non ? null : <Pastille nom={o.libelle}/>} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}
        </div> : <p className="n-af-vide">{tr('v4a.f.aucunChamp')}</p>}
      </Section>
    </div>
  );
}
