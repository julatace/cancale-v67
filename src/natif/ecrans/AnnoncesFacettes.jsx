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
import { NON, teinteCouleur, facetteUtile } from '../../articles/facettes.js';
import { useRelusVinted } from '../../etatExtension/relus.js';
import { AvatarCompte } from '../CompteV4.jsx';   // (21 déc., niveau Revolut) le compte se reconnaît à sa photo
import './annonces-facettes.css';

const NOMS_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const MAX_MARQUES = 12;   // au-delà, les 12 plus nombreuses + « Voir les N » ; la recherche apparaît

// UNE puce : la sélection à l'encre pleine (aria-pressed), son nombre en chiffres alignés ; « Non renseignée » en italique gris.
function Puce({ libelle, n, on, onClick, avant = null, non = false, attrs = null, sous = null }) {
  return (
    <button type="button" className={cx('n-af-puce', on && 'on', non && 'is-non')} aria-pressed={on ? 'true' : 'false'} onClick={onClick} {...(attrs || {})}>
      {avant}
      {/* (21 déc., niveau Revolut) `sous` : l'heure de lecture d'un compte Vinted (« Relu il y a 12 min »), discrète sous son nom. */}
      <span className={cx('n-af-puce-t', sous && 'a-sous')}>{libelle}{sous ? <span className="n-af-puce-sous" data-af-relu="">{sous}</span> : null}</span>
      {n != null ? <span className="n-af-puce-n">{nombre(n)}</span> : null}
    </button>
  );
}
// La pastille de couleur : la teinte du nom LU (« Noir », « Bleu marine ») ; « Multicolore » en dégradé ; inconnue ⇒ un rond vide.
function Pastille({ nom }) {
  const t = teinteCouleur(nom);
  return <span className="n-af-pastille" aria-hidden="true" data-af-teinte={t ? (t === 'multi' ? 'multi' : 'oui') : 'non'} style={t && t !== 'multi' ? { '--af-teinte': t } : undefined}/>;
}
// (21 déc., niveau Revolut — Julien : « XS / 34 / 6 » mêlé aux pointures) LES TAILLES PAR SYSTÈME : les pointures (un nombre seul,
// « 38 », « 42,5 », « EU 44 »), les tailles en lettres (« XS », « L / 40 / 12 » : rangées XXS → XXXL), le reste. Le tri de
// src/articles/facettes.js (par nombre) est gardé dans chaque groupe ; rien n'est renommé ni fusionné, chaque valeur garde SA clé.
const RANG_LETTRES = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL'];
const lettresDe = (lib) => { const m = /^\s*(\d?X{0,3}[SL]|M|XXXS|XXS|XXXL|XXL|[45]XL)(?=\s*(?:$|[\/·(,-]))/i.exec(String(lib || '')); return m ? m[1].toUpperCase() : ''; };
const estPointure = (lib) => /^\s*(?:EU\s*)?\d{1,2}(?:[.,]\d{1,2})?\s*(?:EU)?\s*$/i.test(String(lib || ''));
export function groupesTailles(options) {
  const g = { pointures: [], lettres: [], autres: [] };
  for (const o of options || []) { if (o.non) continue; if (estPointure(o.libelle)) g.pointures.push(o); else if (lettresDe(o.libelle)) g.lettres.push(o); else g.autres.push(o); }
  g.lettres.sort((a, b) => RANG_LETTRES.indexOf(lettresDe(a.libelle)) - RANG_LETTRES.indexOf(lettresDe(b.libelle)));
  return [['pointures', g.pointures], ['lettres', g.lettres], ['autres', g.autres]].filter(([, l]) => l.length);
}
function Section({ titre, cle, n, children }) {
  return (
    <section className="n-af-section" data-af-section={cle} aria-label={titre}>
      <h3 className="n-af-titre">{titre}{n ? <span className="n-af-titre-n">{nombre(n)}</span> : null}</h3>
      {children}
    </section>
  );
}

// `choix` { marque, taille, couleur } · `onChoix(c)` · `options` { marque: [{ cle, libelle, n, non }], … } ;
// `sites` [{ cle, n, pasLu }] · `choixSites` · `onSites(l)` ; `comptes` [{ cle, site, libelle, n }] · `choixComptes` · `onComptes(l)`.
export default function SectionsFiltres({ choix, onChoix, options, sites = [], choixSites = [], onSites, comptes = [], choixComptes = [], onComptes, relie = null }) {
  const [qMarque, setQMarque] = React.useState('');
  const [toutesMarques, setToutesMarques] = React.useState(false);
  const basculer = (s, k) => { const l = (choix && choix[s]) || []; onChoix({ ...choix, [s]: l.includes(k) ? l.filter((x) => x !== k) : [...l, k] }); };
  const bascListe = (l, k) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  const on = (s, k) => !!(choix && Array.isArray(choix[s]) && choix[s].includes(k));
  // (21 déc., niveau Revolut) Une valeur qui ne montrerait AUCUNE annonce n'est pas un choix : cachée, sauf si elle est cochée.
  const o0 = options || { marque: [], taille: [], couleur: [] };
  const vivant = (sec) => (o0[sec] || []).filter((o) => !(Number(o.n) === 0) || on(sec, o.cle));
  const opt = { marque: vivant('marque'), taille: vivant('taille'), couleur: vivant('couleur') };
  const libNon = tr('v4a.f.non');
  // Marque : la recherche (casse et accents ignorés) ; sans recherche, les plus nombreuses, les cochées toujours montrées.
  const plier = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = plier(qMarque.trim());
  const marquesV = opt.marque.filter((o) => !o.non);
  const nonMarque = opt.marque.find((o) => o.non) || null;
  const cherche = marquesV.length > MAX_MARQUES;
  let marquesMontrees = q ? marquesV.filter((o) => plier(o.libelle).includes(q)) : marquesV;
  const cachees = !q && !toutesMarques && marquesMontrees.length > MAX_MARQUES ? marquesMontrees.length - MAX_MARQUES : 0;
  if (cachees) marquesMontrees = [...marquesMontrees.slice(0, MAX_MARQUES), ...marquesMontrees.slice(MAX_MARQUES).filter((o) => on('marque', o.cle))];
  // (21 déc., niveau Revolut) Un site sans annonce (« Vestiaire 0 ») n'est pas un choix : caché, sauf s'il est coché.
  // (23 déc.) Dans l'espace d'un site, la plateforme EST l'espace : pas de choix de plateforme (« Relié » le remplace, plus bas).
  const sitesVus = relie ? [] : sites.filter((s) => (!s.pasLu && Number(s.n) > 0) || choixSites.includes(s.cle));
  const nSel = (s) => ((choix && choix[s]) || []).length;
  // Les comptes montrés : ceux des plateformes cochées ; aucune cochée (et plusieurs plateformes) ⇒ aucun (la plateforme d'abord).
  const relus = useRelusVinted();   // (21 déc.) Map(uid → « Relu il y a … »), vide tant que rien n'est su
  const comptesVus = sitesVus.length > 1 ? (choixSites.length ? comptes.filter((c) => choixSites.includes(c.site)) : []) : comptes;
  const choisirSites = (l) => {
    onSites(l);
    const garder = choixComptes.filter((k) => { const c = comptes.find((x) => x.cle === k); return !!c && l.includes(c.site); });
    if (garder.length !== choixComptes.length) onComptes(garder);
  };
  return (
    <div className="n-af" data-af-feuille="">
      {/* (20 déc., logo-extension-sites — Julien : « filtre par plateforme et juste en dessous, je peux trier par compte aussi […] les logos
          des plateformes deux fois au même endroit ») UN filtre : la plateforme d'abord (sa marque, droite, la même boîte), puis les
          comptes de la plateforme CHOISIE seulement, sans logo (la plateforme est dite juste au-dessus) — jamais deux fois. Un vendeur
          d'une seule plateforme voit ses comptes directement. Changer de plateforme retire les comptes qui n'y sont pas. */}
      {sitesVus.length > 1 || comptesVus.length > 1 ? <Section titre={sitesVus.length > 1 ? tr('v4a.f.plateforme') : tr('v4a.compte')} cle="plateforme" n={(relie ? 0 : choixSites.length) + choixComptes.length}>
        {/* Les repères de la rangée Plateformes (`data-fsc`, scripts/bancs/_fsc.cjs) : le même choix retenu, à choix multiples. */}
        {sitesVus.length > 1 ? <div className="n-af-puces" data-fsc="annonces" data-fp-choix={choixSites.length ? choixSites.join(',') : 'toutes'}
          data-fsc-options={['toutes', ...sitesVus.map((s) => s.cle)].map((c) => c + ':').join('|')}>
          {sitesVus.map((s) => <Puce key={s.cle} libelle={NOMS_SITE[s.cle] || s.cle} n={s.n} on={choixSites.includes(s.cle)} onClick={() => choisirSites(bascListe(choixSites, s.cle))}
            avant={<span className="n-af-site" aria-hidden="true"><MarqueSite site={s.cle} taille={14}/></span>} attrs={{ 'data-fsc-site': s.cle, 'data-af-site': s.cle, disabled: s.pasLu || undefined }}/>)}
        </div> : null}
        {comptesVus.length > 1 ? <div className="n-af-puces n-af-comptes" data-af-comptes={choixSites.join(',') || 'tous'} aria-label={tr('v4a.compte')} role="group">
          {comptesVus.map((c) => <Puce key={c.cle} libelle={c.libelle} n={c.n} on={choixComptes.includes(c.cle)} onClick={() => onComptes(bascListe(choixComptes, c.cle))}
            sous={c.site === 'vinted' || String(c.cle || '').startsWith('vinted:') ? relus.get(c.uid != null ? String(c.uid) : String(c.cle || '').split(':').pop()) || null : null}
            avant={<span className="n-af-av" aria-hidden="true"><AvatarCompte compte={{ uid: c.uid != null ? String(c.uid) : String(c.cle || '').split(':').pop(), login: c.libelle, site: c.site }} taille={20} site={false}/></span>}
            attrs={{ 'data-af-compte': c.cle, 'data-fsc-compte': c.cle, 'data-af-compte-site': c.site || undefined }}/>)}
        </div> : null}
      </Section> : null}
      {relie ? <Section titre={tr('esp.f.relie')} cle="relie" n={relie.choix ? 1 : 0}>
        <div className="n-af-puces" data-af-relie={relie.choix || 'tous'}>
          <Puce libelle={tr('esp.f.seul', { site: NOMS_SITE[relie.site] || relie.site })} n={relie.n.seul} on={relie.choix === 'seul'} onClick={() => relie.onChoix(relie.choix === 'seul' ? '' : 'seul')} attrs={{ 'data-af-relie-choix': 'seul', 'data-af-relie-n': String(relie.n.seul) }}/>
          <Puce libelle={relie.autres.length === 1 ? tr('esp.f.deux', { site: NOMS_SITE[relie.autres[0]] || relie.autres[0] }) : tr('esp.f.ailleurs')} n={relie.n.deux} on={relie.choix === 'deux'} onClick={() => relie.onChoix(relie.choix === 'deux' ? '' : 'deux')} attrs={{ 'data-af-relie-choix': 'deux', 'data-af-relie-n': String(relie.n.deux) }}/>
        </div>
      </Section> : null}
      {facetteUtile(opt.marque, nSel('marque')) ? <Section titre={tr('v4a.f.marque')} cle="marque" n={nSel('marque')}>
        {cherche ? <label className="n-af-cherche">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4.5-4.5"/></svg>
          <input type="search" value={qMarque} onChange={(e) => setQMarque(e.target.value)} placeholder={tr('v4a.f.chercherMarque')} aria-label={tr('v4a.f.chercherMarque')} enterKeyHint="search" autoComplete="off" data-af-cherche-marque=""/>
        </label> : null}
        {marquesV.length || nonMarque ? <div className="n-af-puces" data-af-liste="marque">
          {marquesMontrees.map((o) => <Puce key={o.cle} libelle={o.libelle} n={o.n} on={on('marque', o.cle)} onClick={() => basculer('marque', o.cle)} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}
          {!q && nonMarque ? <Puce non libelle={libNon} n={nonMarque.n} on={on('marque', NON)} onClick={() => basculer('marque', NON)} attrs={{ 'data-af-valeur': NON, 'data-af-n': String(nonMarque.n) }}/> : null}
        </div> : <p className="n-af-vide">{tr('v4a.f.aucunChamp')}</p>}
        {q && !marquesMontrees.length ? <p className="n-af-vide">{tr('v4a.f.aucuneMarque')}</p> : null}
        {cachees || (toutesMarques && !q && marquesV.length > MAX_MARQUES) ? <button type="button" className="n-af-lien" onClick={() => setToutesMarques((v) => !v)} data-af-toutes="">
          <span>{cachees ? tr('v4a.f.voirMarques', { n: nombre(marquesV.length) }) : tr('v4a.f.moins')}</span><span className="n-af-lien-chevron" aria-hidden="true" data-af-ouvert={cachees ? undefined : ''}>›</span></button> : null}
      </Section> : null}
      {facetteUtile(opt.taille, nSel('taille')) ? <Section titre={tr('v4a.f.taille')} cle="taille" n={nSel('taille')}>
        {opt.taille.length ? <div data-af-liste="taille">
          {groupesTailles(opt.taille).map(([g, l], k, T) => <div key={g} className="n-af-sous" data-af-tailles={g}>
            {T.length > 1 ? <p className="n-af-sous-titre">{tr('v4a.f.tailles.' + g)}</p> : null}
            <div className="n-af-puces">{l.map((o) => <Puce key={o.cle} libelle={o.libelle} n={o.n} on={on('taille', o.cle)} onClick={() => basculer('taille', o.cle)} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}
              {k === T.length - 1 ? opt.taille.filter((o) => o.non).map((o) => <Puce key={o.cle} non libelle={libNon} n={o.n} on={on('taille', o.cle)} onClick={() => basculer('taille', o.cle)} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>) : null}</div>
          </div>)}
          {!groupesTailles(opt.taille).length ? <div className="n-af-puces">{opt.taille.map((o) => <Puce key={o.cle} non libelle={libNon} n={o.n} on={on('taille', o.cle)} onClick={() => basculer('taille', o.cle)} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}</div> : null}
        </div> : <p className="n-af-vide">{tr('v4a.f.aucunChamp')}</p>}
      </Section> : null}
      {facetteUtile(opt.couleur, nSel('couleur')) ? <Section titre={tr('v4a.f.couleur')} cle="couleur" n={nSel('couleur')}>
        {opt.couleur.length ? <div className="n-af-puces" data-af-liste="couleur">
          {opt.couleur.map((o) => <Puce key={o.cle} non={!!o.non} libelle={o.non ? libNon : o.libelle} n={o.n} on={on('couleur', o.cle)} onClick={() => basculer('couleur', o.cle)}
            avant={o.non ? null : <Pastille nom={o.libelle}/>} attrs={{ 'data-af-valeur': o.cle, 'data-af-n': String(o.n) }}/>)}
        </div> : <p className="n-af-vide">{tr('v4a.f.aucunChamp')}</p>}
      </Section> : null}
    </div>
  );
}
