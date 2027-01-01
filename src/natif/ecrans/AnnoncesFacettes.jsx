// ── src/natif/ecrans/AnnoncesFacettes.jsx — LA FEUILLE « FILTRER » D'ANNONCES (17 déc. 2026) ─────────────────────────────────
// Julien : « filtrer par marque […] les marques qui figurent sur les annonces ; les tailles, les couleurs […] par compte, par
// plateforme aussi. Il faut que ce soit très bien fait, que je puisse bien voir ça, beaucoup plus intuitif. »
// Comme la feuille de filtres de Photos / de l'App Store : des sections (Plateforme · Compte · Marque · Taille · Couleur), des
// puces à choix multiples avec LEUR nombre (les articles qu'on verrait en la cochant), une recherche dans Marque quand il y en a
// beaucoup, une vraie pastille de couleur. VUE PURE, chargée à la demande (la feuille n'alourdit pas l'ouverture d'Annonces) :
// les valeurs et les nombres arrivent calculés (src/articles/facettes.js), rien n'est lu ni écrit ici.
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { MarqueSite } from '../../plateformes/MarqueSite.jsx';
import { parSection, systemeTaille, SANS_TAILLE } from '../../famillesTaille.js';
import { nomFamille, nomValeur, titreTaille } from '../../famillesTailleNoms.js';
import { NON, teinteCouleur, facetteUtile } from '../../articles/facettes.js';
import { useHeuresVinted } from '../../etatExtension/relus.js';
import { BlocFiltre, GrilleFiltre, ListeComptesFiltre, Chevron } from '../../filtres/pieces.jsx';   // (31 déc.) les mêmes pièces que Ventes, Achats, Messages, Stock
import './annonces-facettes.css';

const NOMS_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const MAX_MARQUES = 8;   // au-delà, les 8 plus nombreuses (4 rangées de 2) + « Voir les N » ; la recherche apparaît

// La pastille de couleur : la teinte du nom LU (« Noir », « Bleu marine ») ; « Multicolore » en dégradé ; inconnue ⇒ un rond vide.
function Pastille({ nom }) {
  const t = teinteCouleur(nom);
  return <span className="flt-pastille" aria-hidden="true" data-af-teinte={t ? (t === 'multi' ? 'multi' : 'oui') : 'non'} style={t && t !== 'multi' ? { '--af-teinte': t } : undefined}/>;
}
// (21 déc., niveau Revolut — Julien : « XS / 34 / 6 » mêlé aux pointures) LES TAILLES PAR SYSTÈME, puis (31 déc., « adapte s'il y a des
// livres ou des vêtements ») PAR FAMILLE : une section par famille présente, dans l'ordre de src/famillesTaille.js. Catégorie pas lue ⇒
// les pointures (un nombre seul) et les lettres restent séparées, sans dire de quoi il s'agit.
export function groupesTailles(options) {
  const S = parSection(options), out = [];
  for (const s of S) {
    if (s.sec !== 'autres' && s.sec) { out.push([s.sec, s.l, S.length > 1 ? nomFamille(s.sec) : '']); continue; }
    const g = { pointures: [], lettres: [], autres: [] };
    for (const o of s.l) { const y = systemeTaille(o.libelle).sys; g[y === 'nombre' ? 'pointures' : y === 'lettres' ? 'lettres' : 'autres'].push(o); }
    const l = Object.entries(g).filter(([, x]) => x.length);
    if (S.length > 1) out.push(['autres-familles', l.flatMap(([, x]) => x), nomFamille('autres')]);
    else l.forEach(([k, x]) => out.push([k, x, l.length > 1 ? tr('v4a.f.tailles.' + k) : '']));
  }
  return out;
}
// Le nombre de colonnes d'une grille de tailles : cinq quand tout y tient entier, sinon moins (jamais un nombre coupé).
const large = (l) => Math.max(0, ...l.map((o) => String(o.libelle || '').length + String(o.n == null ? '' : o.n).length));
export const colonnesTailles = (l) => { const m = large(l.map((o) => ({ libelle: nomValeur(o), n: o.n }))); return m <= 5 ? 5 : m <= 7 ? 4 : m <= 11 ? 3 : 2; };

// `choix` { marque, taille, couleur } · `onChoix(c)` · `options` { marque: [{ cle, libelle, n, non }], … } ;
// `sites` [{ cle, n, pasLu }] · `choixSites` · `onSites(l)` ; `comptes` [{ cle, site, libelle, n }] · `choixComptes` · `onComptes(l)`.
export default function SectionsFiltres({ choix, onChoix, options, sites = [], choixSites = [], onSites, comptes = [], choixComptes = [], onComptes, relie = null, siteFixe = false, avant = null, apres = null }) {
  const [qMarque, setQMarque] = React.useState('');
  const [toutesMarques, setToutesMarques] = React.useState(false);
  const basculer = (s, k) => { const l = (choix && choix[s]) || []; onChoix({ ...choix, [s]: l.includes(k) ? l.filter((x) => x !== k) : [...l, k] }); };
  const bascListe = (l, k) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  // (31 déc.) `siteFixe` : dans l'ESPACE d'un site, le site n'est pas un filtre — ni proposé ni compté (« 1 » que rien ne montrait).
  const on = (s, k) => !!(choix && Array.isArray(choix[s]) && choix[s].includes(k));
  // (21 déc., niveau Revolut) Une valeur qui ne montrerait AUCUNE annonce n'est pas un choix : cachée, sauf si elle est cochée.
  const o0 = options || { marque: [], taille: [], couleur: [], etat: [] };
  const vivant = (sec) => (o0[sec] || []).filter((o) => !(Number(o.n) === 0) || on(sec, o.cle));
  const opt = { marque: vivant('marque'), taille: vivant('taille'), couleur: vivant('couleur'), etat: vivant('etat') };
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
  const sitesVus = relie || siteFixe ? [] : sites.filter((s) => (!s.pasLu && Number(s.n) > 0) || choixSites.includes(s.cle));
  const nSel = (s) => ((choix && choix[s]) || []).length;
  const avecEtat = nSel('etat') > 0 || opt.taille.some((o) => SANS_TAILLE.includes(o.sec));   // l'état : pour qui vend des livres, jeux, déco…
  // Les comptes montrés : ceux des plateformes cochées ; aucune cochée (et plusieurs plateformes) ⇒ aucun (la plateforme d'abord).
  const lus = useHeuresVinted();   // Map(uid → heure de lecture), vide tant que rien n'est su
  const comptesVus = sitesVus.length > 1 ? (choixSites.length ? comptes.filter((c) => choixSites.includes(c.site)) : []) : comptes;
  const choisirSites = (l) => {
    onSites(l);
    const garder = choixComptes.filter((k) => { const c = comptes.find((x) => x.cle === k); return !!c && l.includes(c.site); });
    if (garder.length !== choixComptes.length) onComptes(garder);
  };
  const n0 = (v) => (Number.isFinite(v) ? v : null);
  const casesDe = (sec, l, avant = null) => l.map((o) => ({ cle: o.cle, libelle: o.non ? (sec === 'taille' ? tr('va.sans.taille') : libNon) : sec === 'taille' ? nomValeur(o) : o.libelle, n: n0(o.n), non: !!o.non, avant: avant && !o.non ? avant(o) : null, attrs: { 'data-af-valeur': o.cle, 'data-af-n': String(o.n) } }));
  const grille = (sec, l, colonnes, avant = null, attrs = null) => <GrilleFiltre options={casesDe(sec, l, avant)} choisis={(choix && choix[sec]) || []} onToucher={(k) => basculer(sec, k)} colonnes={colonnes} libelle={sec === 'etat' ? tr('va.par.etat') : tr('v4a.f.' + sec)} attrs={attrs}/>;
  const tailles = groupesTailles(opt.taille), nonTaille = opt.taille.filter((o) => o.non);
  return (
    <div className="n-af" data-af-feuille="">
      {avant}
      {/* (20 déc., logo-extension-sites — Julien : « filtre par plateforme et juste en dessous, je peux trier par compte aussi […] les logos
          des plateformes deux fois au même endroit ») UN filtre : la plateforme d'abord, puis les comptes de la plateforme CHOISIE
          seulement. Un vendeur d'une seule plateforme voit ses comptes directement ; changer de plateforme retire les autres. */}
      {sitesVus.length > 1 || comptesVus.length > 1 ? <BlocFiltre titre={sitesVus.length > 1 ? tr('v4a.f.plateforme') : tr('v4a.compte')} n={(relie || siteFixe ? 0 : choixSites.length) + choixComptes.length} attrs={{ 'data-af-section': 'plateforme' }}>
        {/* Les repères de la rangée Plateformes (`data-fsc`, scripts/bancs/_fsc.cjs) : le même choix retenu, à choix multiples. */}
        {sitesVus.length > 1 ? <GrilleFiltre colonnes={2} choisis={choixSites} onToucher={(k) => choisirSites(bascListe(choixSites, k))} libelle={tr('v4a.f.plateforme')}
          attrs={{ 'data-fsc': 'annonces', 'data-fp-choix': choixSites.length ? choixSites.join(',') : 'toutes', 'data-fsc-options': ['toutes', ...sitesVus.map((s) => s.cle)].map((c) => c + ':').join('|') }}
          options={sitesVus.map((s) => ({ cle: s.cle, libelle: NOMS_SITE[s.cle] || s.cle, n: n0(s.n), desactive: !!s.pasLu, avant: <span className="flt-site" aria-hidden="true"><MarqueSite site={s.cle} taille={16}/></span>, attrs: { 'data-fsc-site': s.cle, 'data-af-site': s.cle } }))}/> : null}
        {comptesVus.length > 1 ? <div className={sitesVus.length > 1 ? 'n-af-comptes flt-dessous' : 'n-af-comptes'} data-af-comptes={choixSites.join(',') || 'tous'}>
          {/* (31 déc.) un compte par ligne, le plus fourni d'abord, ceux à 0 repliés, la date seulement si elle est ancienne. */}
          <ListeComptesFiltre comptes={comptesVus} choisis={choixComptes} onToucher={(k) => onComptes(bascListe(choixComptes, k))} lus={lus}
            attrsDe={(c) => ({ 'data-af-compte': c.cle, 'data-fsc-compte': c.cle, 'data-af-compte-site': c.site || undefined })}/>
        </div> : null}
      </BlocFiltre> : null}
      {relie ? <BlocFiltre titre={tr('va.presentSur')} n={relie.choix ? 1 : 0} attrs={{ 'data-af-section': 'relie' }}>
        <GrilleFiltre simple colonnes={3} choisis={[relie.choix || '']} libelle={tr('va.presentSur')} attrs={{ 'data-af-relie': relie.choix || 'tous' }} onToucher={(k) => relie.onChoix(k)}
          options={[{ cle: '', libelle: tr('v4a.tous'), attrs: { 'data-af-relie-tous': '' } },
            { cle: 'seul', libelle: tr('va.seul', { site: NOMS_SITE[relie.site] || relie.site }), n: relie.n.seul, attrs: { 'data-af-relie-choix': 'seul' } },
            { cle: 'deux', libelle: relie.autres.length === 1 ? tr('va.aussi', { site: NOMS_SITE[relie.autres[0]] || relie.autres[0] }) : tr('esp.f.ailleurs'), n: relie.n.deux, attrs: { 'data-af-relie-choix': 'deux' } }]}/>
      </BlocFiltre> : null}
      {facetteUtile(opt.marque, nSel('marque')) ? <BlocFiltre titre={tr('v4a.f.marque')} n={nSel('marque')} attrs={{ 'data-af-section': 'marque' }}>
        {cherche ? <label className="flt-cherche">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4.5-4.5"/></svg>
          <input type="search" value={qMarque} onChange={(e) => setQMarque(e.target.value)} placeholder={tr('v4a.f.chercherMarque')} aria-label={tr('v4a.f.chercherMarque')} enterKeyHint="search" autoComplete="off" data-af-cherche-marque=""/>
        </label> : null}
        {marquesV.length || nonMarque ? grille('marque', [...marquesMontrees, ...(!q && nonMarque ? [nonMarque] : [])], 2, null, { 'data-af-liste': 'marque' }) : <p className="flt-note">{tr('v4a.f.aucunChamp')}</p>}
        {q && !marquesMontrees.length ? <p className="flt-note">{tr('v4a.f.aucuneMarque')}</p> : null}
        {cachees || (toutesMarques && !q && marquesV.length > MAX_MARQUES) ? <button type="button" className="flt-lien" aria-expanded={cachees ? 'false' : 'true'} onClick={() => setToutesMarques((v) => !v)} data-af-toutes="">
          <span>{cachees ? tr('v4a.f.voirMarques', { n: nombre(marquesV.length) }) : tr('v4a.f.moins')}</span><Chevron ouvert={!cachees}/></button> : null}
      </BlocFiltre> : null}
      {facetteUtile(opt.taille, nSel('taille')) ? <BlocFiltre titre={titreTaille([...new Set(opt.taille.filter((o) => !o.non).map((o) => o.sec))])} n={nSel('taille')} attrs={{ 'data-af-section': 'taille' }}>
        {opt.taille.length ? <div data-af-liste="taille">
          {tailles.map(([g, l, t]) => <div key={g} className="n-af-sous" data-af-tailles={g}>
            {t ? <p className="flt-sous-titre">{t}</p> : null}
            {grille('taille', l, colonnesTailles(l))}
          </div>)}
          {nonTaille.length ? grille('taille', nonTaille, 1) : null}
        </div> : <p className="flt-note">{tr('v4a.f.aucunChamp')}</p>}
      </BlocFiltre> : null}
      {avecEtat && facetteUtile(opt.etat, nSel('etat')) ? <BlocFiltre titre={tr('va.par.etat')} n={nSel('etat')} attrs={{ 'data-af-section': 'etat' }}>
        {grille('etat', opt.etat, 2, null, { 'data-af-liste': 'etat' })}
      </BlocFiltre> : null}
      {facetteUtile(opt.couleur, nSel('couleur')) ? <BlocFiltre titre={tr('v4a.f.couleur')} n={nSel('couleur')} attrs={{ 'data-af-section': 'couleur' }}>
        {opt.couleur.length ? grille('couleur', opt.couleur, 2, (o) => <Pastille nom={o.libelle}/>, { 'data-af-liste': 'couleur' }) : <p className="flt-note">{tr('v4a.f.aucunChamp')}</p>}
      </BlocFiltre> : null}
      {apres}
    </div>
  );
}
