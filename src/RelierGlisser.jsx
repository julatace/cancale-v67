// ════════════════════════════════════════════════════════════════════════════
//  RELIER EN GLISSANT (16 nov., lot relier-glisser) — l'écran
// ════════════════════════════════════════════════════════════════════════════
// Julien : « faire comme quand on reste appuyé sur une app sur iPhone : ça vibre, et après tu
// places [l'achat] sur la vente ou l'annonce. Sinon une liste, ça peut être aussi simple. »
// Règles : src/relierGlisser.js (appui long, défilement au bord, listes, phrase, écriture).
//   · téléphone : achats EN HAUT, annonces / ventes EN BAS ; ordinateur : achats À GAUCHE ;
//   · appui long (400 ms) sur un achat ⇒ il se soulève (agrandi, ombre, oscillation), suit le
//     doigt ; un doigt qui bouge avant = un défilement normal (jamais un glisser) ;
//   · la cible survolée s'éclaire ; lâcher dessus ⇒ « Relier N°215 à cet achat de 24,63 € ?
//     Oui · Annuler » ; lâcher ailleurs ⇒ rien ;
//   · au clavier / lecteur d'écran (et au simple toucher) : TOUCHER un achat le sélectionne,
//     chaque cible offre alors « Relier ici » (la même confirmation). La liste reste aussi.
//   · la vibration seulement si `navigator.vibrate` existe (pas sur iPhone : le soulèvement la remplace).
import { zoneAuDessusDuClavier, suivreClavier } from './clavierVisible.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { paletteV4 } from './natif/paletteV4.js';
import { createPortal } from 'react-dom';
import { tr, monnaie, localeCourante } from './i18n/index.js';
import { appuiSuivant, vitesseBord, listesGlisser, marquerPour, chercherAchats, chercherCibles, phraseConfirmation, vibrerSiPossible, DELAI_APPUI_MS, ATTENTE_BORD_MS,
  plusRecentDabord, seulementRecus, lireFiltresGardes } from './relierGlisser.js';
// (1er déc., lot relier-filtres) Compte · Statut · Type · Filtres — src/relierFiltres.js (les statuts TRADUITS des règles de l'app).
import { filtrerRelier, compterRelier, couleursDevinees, nombreActifs, basculerType, typesChoisis, choixPropre, lireChoixGardes, garderChoix,
  STATUTS_ACHAT, STATUTS_CIBLE, TYPES_CIBLE, DANS_FILTRES, PAS_SU, CLE_FILTRES_RELIER } from './relierFiltres.js';
import { TEINTES } from './couleurPhoto.js';
import { mesurer, relierAchatCible } from './natif/relier-anim.js';   // (3 déc., animations-voyage) l'aimant APRÈS l'écriture
import BoutonRelie from './natif/BoutonRelie.jsx';   // (1er déc.) « Déjà reliés » : « ✓ Relié » en vert
import { lotDe, tousAchatsLibresDetail } from './suggestionsAchat.js';
import { suggestionsTableau, rangerGauche } from './relier/suggestionsTableau.js';   // (31 déc., v19-relier) les suggestions de l'article choisi, en tête
import { FaitsAchat, NoteTailleAchats } from './FaitsAchat.jsx';   // (17 nov., lot relier-taille)
import { faitsAchat, sansTailleLue } from './faitsAchat.js';
import { choixOuverture } from './relierAttente.js';   // (2 déc., lot relier-attente) le filtre « Pas encore en ligne » posé à l'ouverture
import { Pourquoi } from './natif/Actions.jsx';   // (8 déc., lot relier-colonnes) les phrases longues derrière « Pourquoi ? »
import './styles-relier-glisser.css';

const montant = (n) => { try { return monnaie(n); } catch (_) { return `${Number(n).toFixed(2).replace('.', ',')} €`; } };
const NOM_SITE_RG = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
// (1er déc., lot relier-filtres) Le libellé d'une valeur de facette (les données lues restent telles quelles : marque, état, vendeur, compte).
const libelleValeur = (k, f) => (k === 'site' ? NOM_SITE_RG[f.cle] || f.libelle
  : k === 'taille' ? String(f.libelle).replace('.', ',')
  : k === 'statut' ? tr('rlf.statut.' + f.cle)
  : k === 'couleur' ? tr('rlf.couleur.' + f.cle)
  : k === 'type' ? tr('rlf.type.' + f.cle) : f.libelle);
const Chevron = () => <svg className="vrm-rg-facette-chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
// « Compte » et « Statut » : la pastille ouvre le sélecteur NATIF (un <select> posé dessus) ; choisie = encre pleine. Le
// compteur de chaque option vient de `compterRelier` (le même calcul que la liste).
// (4 déc., audit-site-2, robot chaque-bouton) UNE BORNE DE PRIX : le texte TAPÉ reste dans le champ (« 12, » puis « 12,50 ») ; le
// choix rangé, lui, est nettoyé en nombre (src/relierFiltres.js `choixPropre`). Avant, le champ réaffichait le nombre nettoyé à
// chaque frappe : la virgule tombait (« 12, » ⇒ 12) et « 12,50 » devenait 1250 — le filtre vidait la liste. Le texte suit la valeur
// rangée seulement quand elle change d'ailleurs (« Effacer les filtres »).
function ChampPrix({ valeur, placeholder, borne, onValeur }) {
  const vers = (v) => (v == null || v === '' ? '' : String(v).replace('.', ','));
  const [texte, setTexte] = React.useState(() => vers(valeur));
  const nombre = (t) => { const n = Number(String(t).replace(',', '.').replace(/[^\d.]/g, '')); return String(t).trim() === '' || !Number.isFinite(n) ? null : n; };
  React.useEffect(() => { const n = valeur == null || valeur === '' ? null : Number(valeur); if (n !== nombre(texte)) setTexte(vers(valeur)); }, [valeur]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <input type="text" inputMode="decimal" autoComplete="off" value={texte} placeholder={placeholder} data-rf-prix={borne}
    onChange={(e) => { const t = e.target.value; setTexte(t); onValeur(t); }}/>;
}

function MenuFacette({ cote, k, vals, v, onChoix }) {
  const sel = vals.find((f) => f.cle === v);
  const tous = tr('rlf.' + k + '.tous');
  return (
    <label className="vrm-rg-facette" data-glisser-facette={k} data-rf-menu={k} data-glisser-facette-valeur={v || undefined} aria-pressed={v ? 'true' : 'false'}>
      <span className="vrm-rg-facette-txt">{sel ? libelleValeur(k, sel) : tous}</span>
      <Chevron/>
      <select value={v || ''} aria-label={tr('rlf.' + k)} onChange={(e) => onChoix(k, e.target.value)} data-rf-select={cote + ':' + k}>
        <option value="">{tous}</option>
        {vals.map((f) => <option key={f.cle} value={f.cle} data-rf-n={f.n}>{libelleValeur(k, f)} ({f.n})</option>)}
      </select>
    </label>
  );
}
// La rangée d'un côté : Compte · Statut · « Filtres » (badge du nombre actif) · « Effacer les filtres » s'il y en a.
function RangeeFiltres({ cote, comptes, choix, onChoix, onFiltres, onEffacer, Icon, sansFeuille = false }) {
  const nFeuille = nombreActifs(choix, DANS_FILTRES);
  const nTous = nombreActifs({ ...choix, type: undefined });
  const montrer = (k) => (comptes[k] || []).length > 0 || choix[k];
  const aFeuille = !sansFeuille && DANS_FILTRES.some((k) => (k === 'prix' ? comptes.bornes && comptes.bornes.prixMin != null : k === 'periode' ? comptes.bornes && comptes.bornes.du != null : (comptes[k] || []).length > 0 || choix[k]));
  if (!montrer('compte') && !montrer('statut') && !aFeuille && !nTous) return null;
  return (
    <div className="vrm-rg-facettes" role="group" aria-label={tr('glisser.filtrer')} data-glisser-facettes={cote} data-rf-rangee={cote} data-rf-actifs={nTous}>
      {montrer('compte') ? <MenuFacette cote={cote} k="compte" vals={comptes.compte || []} v={choix.compte} onChoix={onChoix}/> : null}
      {montrer('statut') ? <MenuFacette cote={cote} k="statut" vals={comptes.statut || []} v={choix.statut} onChoix={onChoix}/> : null}
      {aFeuille ? <button type="button" className="vrm-rg-facette vrm-rf-ouvrir" aria-pressed={nFeuille ? 'true' : 'false'} aria-haspopup="dialog" data-rf-filtres={cote} data-rf-badge={nFeuille} onClick={onFiltres}>
        {Icon ? <Icon name="filter" size={14}/> : null}<span className="vrm-rg-facette-txt">{tr('rlf.filtres')}</span>{nFeuille ? <span className="vrm-rf-badge" aria-label={tr('rlf.actifs', { n: String(nFeuille) })}>{nFeuille}</span> : null}
      </button> : null}
      {nTous ? <button type="button" className="vrm-rf-effacer" data-rf-effacer={cote} onClick={onEffacer}>{tr('rlf.effacer')}</button> : null}
    </div>
  );
}
const isoJour = (t) => { if (t == null) return ''; const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const deJour = (s) => { if (!s) return undefined; const t = Date.parse(s + 'T00:00:00'); return Number.isFinite(t) ? t : undefined; };
// LA FEUILLE « FILTRES » (portail, au-dessus de l'écran ; retour du téléphone = fermer) : Plateforme, Marque, Taille, Couleur,
// État, Vendeur, Prix, Période — seulement les sections qui ont des valeurs lues. « Voir N » ferme (N = la liste montrée).
// (8 déc., lot relier-colonnes — Julien : « faut juste des colonnes plus petites », « avoir les deux c'est bien ») Au téléphone,
// UNE pilule par colonne (la pilule de v3 : 32 px, contour, encre pleine quand un filtre est posé) : ce qu'on voit et combien ;
// elle ouvre la feuille de CE côté, où vivent « Libres · Déjà reliés » / les types, Compte, Statut et le reste. Plus aucune
// rangée de pastilles coupées. La zone de toucher fait 44 px (la rangée), la pilule en dessine 32.
const nombreLocal = (n) => { try { return Number(n).toLocaleString(localeCourante()); } catch (_) { return String(n); } };
function PiluleColonne({ cote, libelle, n, actif, badge, onOuvrir, attrs = null, retirer = null }) {
  return (
    <div className="vrm-rg-pilule-rangee">
      <button type="button" className={'vrm-rg-pilule' + (actif ? ' is-on' : '')} data-n-pastille="" data-rg-pilule={cote} data-rf-filtres={cote} data-rf-badge={badge || 0}
        aria-pressed={actif ? 'true' : 'false'} aria-haspopup="dialog" aria-label={`${libelle}${n != null ? ' ' + nombreLocal(n) : ''} · ${tr('rlf.titre.' + cote)}`} onClick={onOuvrir} {...(attrs || {})}>
        <span className="vrm-rg-pilule-in"><span className="vrm-rg-pilule-txt" data-n-pastille-texte="">{libelle}</span>{n != null ? <em>{nombreLocal(n)}</em> : null}<Chevron/></span>
      </button>
      {/* (30 déc.) Au téléphone aussi, un type SEUL posé (ouvert depuis une fiche préparée : « Préparées ») se retire d'un toucher. */}
      {retirer ? <button type="button" className="vrm-rg-pilule-x" data-rf-retirer={retirer.type} aria-label={retirer.aria} onClick={retirer.onClick}>
        <svg className="vrm-rf-x" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></button> : null}
    </div>
  );
}
function FeuilleFiltres({ cote, comptes, choix, onChoix, onBornes, onEffacer, onFermer, n, Retour, Icon, zIndex, style, haut = null }) {
  const sections = [];
  const puces = (k) => (comptes[k] || []).length > 1 || choix[k] ? (
    <div className="vrm-rf-puces" role="group" aria-label={tr('rlf.' + k)}>
      {(comptes[k] || []).map((f) => { const on = choix[k] === f.cle; return (
        <button key={f.cle} type="button" className="vrm-rg-filtre vrm-rf-puce" aria-pressed={on ? 'true' : 'false'} data-rf-valeur={k + ':' + f.cle} data-rf-n={f.n} onClick={() => onChoix(k, on ? '' : f.cle)}>
          {k === 'couleur' ? <span className="vrm-rf-teinte" data-rf-teinte={f.cle} style={{ background: TEINTES[f.cle] || 'transparent' }} aria-hidden="true"/> : null}
          {libelleValeur(k, f)}<span className="vrm-rg-n">{f.n}</span></button>); })}
    </div>) : null;
  const menu = (k) => (comptes[k] || []).length > 1 || choix[k] ? (
    <label className="vrm-rf-select"><span className="vrm-rf-select-txt">{(() => { const f = (comptes[k] || []).find((x) => x.cle === choix[k]); return f ? libelleValeur(k, f) : tr('rlf.' + k + '.tous'); })()}</span><Chevron/>
      <select value={choix[k] || ''} aria-label={tr('rlf.' + k)} data-rf-select={cote + ':' + k} onChange={(e) => onChoix(k, e.target.value)}>
        <option value="">{tr('rlf.' + k + '.tous')}</option>
        {(comptes[k] || []).map((f) => <option key={f.cle} value={f.cle}>{libelleValeur(k, f)} ({f.n})</option>)}
      </select></label>) : null;
  const ajouter = (k, corps, note = null) => { if (corps) sections.push(<section key={k} className="vrm-rf-section" data-rf-section={k}><h4 className="vrm-rf-h">{tr('rlf.' + k)}</h4>{corps}{note}</section>); };
  ajouter('site', puces('site'));
  ajouter('marque', menu('marque'));
  ajouter('taille', (comptes.taille || []).length > 12 ? menu('taille') : puces('taille'));
  ajouter('couleur', puces('couleur'), (comptes.couleur || []).length ? <p className="vrm-rf-note" data-rf-devinee="">{tr('rlf.couleur.devinee')}</p> : null);
  ajouter('etat', puces('etat'));
  ajouter('vendeur', menu('vendeur'));
  const B = comptes.bornes || {};
  // (4 déc., audit-site-2, robot) Un montant se tape en TEXTE décimal : `type="number"` avalait la virgule (« 12,50 » ⇒ 1250).
  if (B.prixMin != null || choix.prixMin != null || choix.prixMax != null) ajouter('prix', (
    <div className="vrm-rf-bornes">
      <label className="vrm-rf-borne"><span>{tr('rlf.de')}</span><ChampPrix valeur={choix.prixMin} placeholder={B.prixMin != null ? String(Math.floor(B.prixMin)) : ''} borne="min" onValeur={(t) => onBornes({ prixMin: t === '' ? undefined : t })}/><span aria-hidden="true">€</span></label>
      <label className="vrm-rf-borne"><span>{tr('rlf.a')}</span><ChampPrix valeur={choix.prixMax} placeholder={B.prixMax != null ? String(Math.ceil(B.prixMax)) : ''} borne="max" onValeur={(t) => onBornes({ prixMax: t === '' ? undefined : t })}/><span aria-hidden="true">€</span></label>
    </div>), B.sansPrix ? <p className="vrm-rf-note" data-rf-sans-prix={B.sansPrix}>{tr('rlf.sansPrix', { n: String(B.sansPrix) })}</p> : null);
  if (B.du != null || choix.du != null || choix.au != null) ajouter('periode', (
    <div className="vrm-rf-bornes">
      <label className="vrm-rf-borne"><span>{tr('rlf.du')}</span><input type="date" value={isoJour(choix.du)} min={isoJour(B.du)} max={isoJour(B.au)} data-rf-date="du" onChange={(e) => onBornes({ du: deJour(e.target.value) })}/></label>
      <label className="vrm-rf-borne"><span>{tr('rlf.au')}</span><input type="date" value={isoJour(choix.au)} min={isoJour(B.du)} max={isoJour(B.au)} data-rf-date="au" onChange={(e) => onBornes({ au: deJour(e.target.value) })}/></label>
    </div>), B.sansDate ? <p className="vrm-rf-note" data-rf-sans-date={B.sansDate}>{tr('rlf.sansDate', { n: String(B.sansDate) })}</p> : null);
  return createPortal(
    <div className="vrm-rf-voile" data-rf-feuille={cote} style={{ zIndex, ...style }} onClick={onFermer}>
      {Retour ? <Retour fermer={onFermer}/> : null}
      <div className="vrm-rf-feuille" role="dialog" aria-modal="true" aria-label={tr('rlf.titre.' + cote)} onClick={(e) => e.stopPropagation()}>
        <header className="vrm-rf-tete">
          <h3 className="vrm-rf-titre">{tr('rlf.titre.' + cote)}</h3>
          <button type="button" className="vrm-rg-fermer" aria-label={tr('glisser.fermer')} data-rf-fermer="" onClick={onFermer}>{Icon ? <Icon name="close" size={20}/> : '×'}</button>
        </header>
        <div className="vrm-rf-corps">{haut}{sections.length ? sections : haut ? null : <p className="vrm-rf-note">{tr('rlf.rien')}</p>}</div>
        <footer className="vrm-rf-pied">
          <button type="button" className="vrm-rf-effacer" data-rf-feuille-effacer="" onClick={onEffacer} disabled={!nombreActifs(choix, DANS_FILTRES)}>{tr('rlf.effacer')}</button>
          <button type="button" className="vrm-rg-oui vrm-rf-voir" data-rf-voir={n} onClick={onFermer}>{tr('rlf.voir', { n: String(n) })}</button>
        </footer>
      </div>
    </div>, document.body);
}
// POURQUOI cette suggestion, en DEUX mots (« Même modèle ») : le modèle, la taille, la couleur et le prix sont déjà écrits sur la rangée.
const RAISONS_COURTES = { photo: 'rel.r.photo', photoProche: 'rel.r.photo', photoIa: 'rel.r.photo', defaut: 'rel.r.defaut', modele: 'rel.r.modele', marque: 'rel.r.marque' };
const raisonCourte = (morceaux) => { const cles = (Array.isArray(morceaux) ? morceaux : []).map((m) => m && m.cle); const k = Object.keys(RAISONS_COURTES).find((c) => cles.includes(c)); return k ? tr(RAISONS_COURTES[k]) : tr('rel.r.proche'); };
const jourCourt = (d) => { const t = Date.parse(d || ''); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };

export default function RelierGlisser({ achats, liens, tresProbables = null, cibles = [], prixDe, compteDe = () => '', photoDe = () => '', tailleDe = () => '',
  onRelier, onListe = null, onFermer, Photo, Icon, Retour = null, zIndex = 1400, C = {}, achatInitial = '', cibleInitiale = '', filtreInitial = '',
  details = undefined, marqueDe = null, couleursDe = null, recuDe = null, siteDe = () => 'vinted', ciblesPretes = true,
  comptesReunis = null, compteCleDe = null, statutAchatDe = null, gestes = null, onDelier = null,
  // (31 déc., v19-relier) les suggestions pour l'article choisi (`regles` : les lectures de l'app ; `refus` : « Pas celui-ci ») et les gestes de
  // l'ancienne feuille que le tableau avait perdus : prendre un achat déjà relié ailleurs (détaché APRÈS sa confirmation), « Je l'ai retiré ».
  refus = null, regles = null, onEcarter = null, dejaRelie = null, onRetire = null, horsTotaux = null }) {
  // (20 déc.) La palette d'avant (`C`, ardoise #22262B la nuit) cède aux jetons v4 de la coque : plus de fond gris sur l'app noire.
  C = paletteV4(C);
  // (20 nov., Julien) Seuls les achats REÇUS ou RETIRÉS (`recuDe`, l'étape « Arrivé » de l'app) ; les deux listes du plus
  // récent au plus ancien (achat : sa commande ; vente : sa date ; annonce : sa mise en ligne).
  const L = useMemo(() => { const l = listesGlisser({ achats, liens, tresProbables, cibles });
    return { ...l, achats: plusRecentDabord(seulementRecus(l.achats, recuDe), (x) => x.a && x.a.date), cibles: plusRecentDabord(l.cibles, (c) => c.ts) }; },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [achats, liens, tresProbables, cibles]);
  const [leve, setLeve] = useState(null);          // { tx, x, y, dx, dy, w, h }
  const [survol, setSurvol] = useState('');        // key de la cible sous le doigt
  // (17 nov., Julien : « je dois rester appuyé sur l'achat […] et après on ne voit pas ce que j'ai sélectionné ») RELIER
  // EN TOUCHANT : un toucher choisit l'achat (ou la vente / l'annonce), un bandeau fixe le montre tout du long, la liste
  // d'en face prend la place ; un toucher sur l'autre côté pose la question. Le glisser reste un bonus.
  const [choisi, setChoisi] = useState(String(achatInitial || ''));        // tx de l'achat choisi
  const [cibleChoisie, setCibleChoisie] = useState(String(cibleInitiale || ''));   // key de la vente / annonce choisie
  const [confirme, setConfirme] = useState(null);  // { a, cible }
  const [enCours, setEnCours] = useState(false);
  const [large, setLarge] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 900 : false));
  // (17 nov.) Au téléphone, une liste à la fois (onglets) — (2 déc., Julien : « je veux les deux colonnes côte à côte comme
  // sur ordi ») remplacé : les DEUX listes côte à côte partout, chacune défile seule, par tranches de 60 (2 000 achats ne figent pas).
  // (19 nov., Julien) Les filtres : à gauche « Libres · Déjà reliés », à droite « Toutes · En ligne · Vendues ».
  const [filtreA, setFiltreA] = useState('libres');
  const [qA, setQA] = useState(''), [qC, setQC] = useState('');   // la recherche de chaque liste
  const [nVusA, setNVusA] = useState(60), [nVusC, setNVusC] = useState(60);
  // (1er déc., lot relier-filtres) Compte · Statut · (à droite) Type · « Filtres » : plateforme, marque, taille, couleur, état,
  // vendeur, prix, période — des deux côtés, GARDÉS sur l'appareil (`vrm_relier_filtres_2` ; l'ancien `vrm_relier_filtres` repris une fois).
  const [choix, setChoix] = useState(() => {
    let g = lireChoixGardes();
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem(CLE_FILTRES_RELIER) == null) { const v = lireFiltresGardes(); g = { achats: choixPropre(v.achats), cibles: choixPropre(v.cibles) }; } } catch (_) {}
    // (2 déc., lot relier-attente) Ouvert depuis un article pas encore en ligne : à droite, ce filtre SEUL (son choix gardé
    // n'est pas réécrit tant qu'il ne touche à rien ; le filtre se retire d'un toucher sur sa pastille « ✕ »).
    const o = choixOuverture(filtreInitial); if (o) g = { ...g, cibles: choixPropre(o) };
    return g;
  });
  // (8 déc., lot relier-colonnes) Le clavier de l'iPhone réduit le visualViewport, pas la fenêtre : la feuille suit ce qui reste
  // visible (hauteur et haut), rien ne se cache dessous ; clavier fermé ⇒ la feuille reprend tout l'écran.
  const [clavier, setClavier] = useState(null);   // null | { h, t }
  useEffect(() => {
    return suivreClavier(() => { const z = zoneAuDessusDuClavier(); setClavier((c) => (z ? (c && c.h === z.h && c.t === z.y ? c : { h: z.h, t: z.y }) : null)); });
  }, []);
  const [feuille, setFeuille] = useState('');   // 'achats' | 'cibles' : la feuille « Filtres » ouverte
  const poserChoix = (cote, f) => { setChoix((c) => { const n = { ...c, [cote]: choixPropre(f(c[cote] || {})) }; garderChoix(n); return n; }); if (cote === 'achats') setNVusA(60); else setNVusC(60); };
  const choisirFacette = (cote, k, v) => poserChoix(cote, (c) => ({ ...c, [k]: v || undefined }));
  const titreA = (x) => String((x && x.a && x.a.title) || '');
  const detailA = (x) => (details && x && x.a ? details[String(x.a.transaction_id || '')] || null : null);
  const lireA = useMemo(() => ({
    compte: (x) => { if (typeof compteCleDe !== 'function') return ''; const c = compteCleDe(x.a); return c && c.cle ? c : ''; },
    statut: (x) => (typeof statutAchatDe === 'function' ? statutAchatDe(x.a) || PAS_SU : ''),
    site: (x) => { try { return siteDe(x.a) || 'vinted'; } catch (_) { return ''; } },
    marque: (x) => (typeof marqueDe === 'function' ? marqueDe(titreA(x)) || '' : ''), taille: (x) => tailleDe(x.a) || '',
    couleur: (x) => couleursDevinees(titreA(x), couleursDe),   // ⚠️ DEVINÉE (mots du titre) : pour filtrer, jamais pour relier
    etat: (x) => { const d = detailA(x); return d && Array.isArray(d.etats) ? d.etats : []; },   // lu chez Vinted (détail de l'achat)
    vendeur: (x) => { const d = detailA(x); return (d && d.vendeur) || ''; },
    prix: (x) => { const l = lotDe(x.a); return l && l.lot ? null : prixDe(x.a); }, date: (x) => (x.a && x.a.date) || null }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [details]);
  const lireC = useMemo(() => ({ type: (c) => c.genre || '', compte: (c) => c.compte || '', statut: (c) => c.statut || PAS_SU, site: (c) => c.site || 'vinted', marque: (c) => c.marque || '', taille: (c) => c.taille || '',
    couleur: (c) => couleursDevinees(c.titre, couleursDe), etat: (c) => c.etat || '', prix: (c) => c.prix, date: (c) => c.ts }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  []);
  const corpsRef = useRef(null), finA = useRef(null), finC = useRef(null), tirer = useRef(null);
  const bordDepuis = useRef(0), vientDeGlisser = useRef(false), appui = useRef(null), minuteur = useRef(0), raf = useRef(0), pos = useRef({ x: 0, y: 0 }), listeCibles = useRef(null), carteSource = useRef(null), survolRef = useRef('');
  const parTx = useMemo(() => new Map((L.achats || []).map((x) => [x.tx, x])), [L.achats]);
  const parCle = useMemo(() => new Map(L.cibles.map((c) => [String(c.key), c])), [L.cibles]);
  useEffect(() => { const f = () => setLarge(window.innerWidth >= 900); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  // Un achat choisi qui n'est plus libre (relié ailleurs) : la sélection tombe.
  useEffect(() => { if (choisi && Array.isArray(L.achats) && !parTx.has(choisi)) setChoisi(''); }, [choisi, parTx, L.achats]);
  // (28 nov., relier-annonces-bug) La cible d'OUVERTURE (« Relier un achat » d'une annonce) attend que ses listes soient lues
  // (`ciblesPretes`) : les annonces Vinted et celles des autres sites arrivent APRÈS l'ouverture, elle tombait aussitôt —
  // la feuille s'ouvrait sur toutes les annonces au lieu de CETTE annonce.
  useEffect(() => { if (cibleChoisie && !parCle.has(cibleChoisie) && !(cibleChoisie === String(cibleInitiale || '') && !ciblesPretes)) setCibleChoisie(''); }, [cibleChoisie, parCle, ciblesPretes, cibleInitiale]);

  const cibleSous = (x, y) => {
    const el = typeof document !== 'undefined' && document.elementFromPoint ? document.elementFromPoint(x, y) : null;
    const c = el && el.closest ? el.closest('[data-glisser-cible]') : null;
    return c ? String(c.getAttribute('data-glisser-cible') || '') : '';
  };
  const poserSurvol = (k) => { if (survolRef.current !== k) { survolRef.current = k; setSurvol(k); } };
  const finir = () => {
    clearTimeout(minuteur.current); minuteur.current = 0;
    cancelAnimationFrame(raf.current); raf.current = 0;
    appui.current = null; survolRef.current = ''; setSurvol(''); setLeve(null);
  };
  useEffect(() => () => finir(), []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Le défilement automatique : tant que l'achat est levé, le doigt près d'un bord de la liste cible la fait défiler.
  const boucle = () => {
    const l = listeCibles.current;   // (2 déc.) côte à côte partout (téléphone compris) : la liste d'en face défile seule
    if (l && appui.current && appui.current.phase === 'leve') {
      const r = l.getBoundingClientRect();
      const v = vitesseBord(pos.current.y, r.top, r.bottom);
      const now = performance.now();
      if (!v) bordDepuis.current = 0;
      else if (!bordDepuis.current) bordDepuis.current = now;
      if (v && now - bordDepuis.current >= ATTENTE_BORD_MS) { l.scrollTop += v; poserSurvol(cibleSous(pos.current.x, pos.current.y)); }
      raf.current = requestAnimationFrame(boucle);
    }
  };
  const lever = (e0) => {
    const a = appui.current; if (!a) return;
    appui.current = { ...a, phase: 'leve' };
    const r = carteSource.current ? carteSource.current.getBoundingClientRect() : { left: a.x0 - 120, top: a.y0 - 30, width: 240, height: 60 };
    setLeve({ tx: a.tx, x: pos.current.x, y: pos.current.y, dx: a.x0 - r.left, dy: a.y0 - r.top, w: r.width, h: r.height });
    vibrerSiPossible();
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(boucle);
    if (e0 && e0.preventDefault) { try { e0.preventDefault(); } catch (_) {} }
  };

  // Les écouteurs de la fenêtre pendant un appui (pointeur) ; le toucher : un `touchmove` NON passif
  // empêche le défilement SEULEMENT une fois l'achat levé (avant, le doigt défile normalement).
  useEffect(() => {
    const bouge = (e) => {
      const a = appui.current; if (!a || (a.id != null && e.pointerId !== a.id)) return;
      pos.current = { x: e.clientX, y: e.clientY };
      if (a.phase === 'appui') {
        const n = appuiSuivant(a, { type: 'bouge', x: e.clientX, y: e.clientY, t: performance.now() });
        if (n.phase === 'defile') { finir(); return; }
        if (n.phase === 'leve') { appui.current = n; lever(e); }
        return;
      }
      if (a.phase === 'leve') {
        setLeve((l) => (l ? { ...l, x: e.clientX, y: e.clientY } : l));
        poserSurvol(cibleSous(e.clientX, e.clientY));
      }
    };
    const lache = (e) => {
      const a = appui.current; if (!a || (a.id != null && e.pointerId !== a.id)) return;
      if (a.phase === 'leve') {
        vientDeGlisser.current = true; setTimeout(() => { vientDeGlisser.current = false; }, 400);
        const k = cibleSous(e.clientX, e.clientY);
        const x = parTx.get(a.tx), c = parCle.get(k);
        finir();
        if (x && c) setConfirme({ a: x.a, cible: c });      // lâché sur une cible ⇒ la question
        return;                                              // lâché ailleurs ⇒ rien
      }
      finir();
    };
    const annule = (e) => { const a = appui.current; if (!a || (a.id != null && e.pointerId !== a.id)) return; finir(); };
    const bloque = (e) => { if (appui.current && appui.current.phase === 'leve' && e.cancelable) e.preventDefault(); };
    window.addEventListener('pointermove', bouge);
    window.addEventListener('pointerup', lache);
    window.addEventListener('pointercancel', annule);
    document.addEventListener('touchmove', bloque, { passive: false });
    return () => {
      window.removeEventListener('pointermove', bouge);
      window.removeEventListener('pointerup', lache);
      window.removeEventListener('pointercancel', annule);
      document.removeEventListener('touchmove', bloque, { passive: false });
    };
  }, [parTx, parCle, large]);   // eslint-disable-line react-hooks/exhaustive-deps

  const debut = (e, x) => {
    if (enCours || confirme) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    carteSource.current = e.currentTarget;
    pos.current = { x: e.clientX, y: e.clientY };
    appui.current = { phase: 'appui', x0: e.clientX, y0: e.clientY, t0: performance.now(), souris: e.pointerType === 'mouse', tx: x.tx, id: e.pointerId };
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => {
      const a = appui.current; if (!a || a.phase !== 'appui') return;
      const n = appuiSuivant(a, { type: 'temps', t: performance.now() });
      if (n.phase === 'leve') { appui.current = n; lever(null); }
    }, DELAI_APPUI_MS);
  };

  const oui = async () => {
    if (!confirme || enCours) return;
    setEnCours(true);
    // (3 déc., animations-voyage) Les deux lignes mesurées AVANT l'écriture (reliées, elles quittent la liste) ; l'aimant
    // ne claque qu'une fois le geste ENREGISTRÉ (src/natif/relier-anim.js) — rien n'attend l'animation.
    const q = (sel) => { try { return document.querySelector(sel); } catch (_) { return null; } }, esc = (v) => String(v == null ? '' : v).replace(/["\\]/g, '');
    const mA = mesurer(q(`[data-glisser-achat="${esc(confirme.a.transaction_id)}"]`)), mB = mesurer(q(`[data-glisser-cible="${esc(confirme.cible.key)}"]`));
    const avant = gestes && typeof gestes.dernierId === 'function' ? gestes.dernierId() : 0;
    let ok = false; try { ok = await onRelier(confirme.a, confirme.cible); } catch (_) { ok = false; }
    relierAchatCible({ a: { ...mA, photo: mA.photo || photoDe(confirme.a) || '', titre: confirme.a.title || '' }, b: { ...mB, photo: mB.photo || confirme.cible.photo || '', numero: confirme.cible.num || '', titre: confirme.cible.titre || '' },
      numero: confirme.cible.num || '', gestes, avant, ok: !!ok });
    setEnCours(false); setConfirme(null);
    if (ok && seule) { onFermer(); return; }   // l'article demandé a son achat : retour à l'écran d'où il venait (« Annuler » reste dans la pilule)
    if (ok) { setChoisi(''); setCibleChoisie(''); }
  };
  const relierIci = (c) => { const x = parTx.get(choisi); if (x && c) setConfirme({ a: x.a, cible: c }); };
  // Toucher une vente / annonce : l'achat est choisi ⇒ la question ; sinon elle devient LE choix (sens inverse).
  const toucherCible = (c) => { if (leve || vientDeGlisser.current || !c) return; if (choisi) relierIci(c); else setCibleChoisie((k) => (k === String(c.key) ? '' : String(c.key))); };
  const toucherAchat = (x) => { if (leve || vientDeGlisser.current || !x) return; const c = cibleChoisie ? parCle.get(cibleChoisie) : null; if (c) { setConfirme({ a: x.a, cible: c }); return; } setChoisi((v) => (v === x.tx ? '' : x.tx)); };
  // Un achat déjà relié ailleurs : la même question d'abord (« Oui » est le seul chemin), puis l'app demande de le détacher de là-bas.
  const prendreRelie = (x) => { const c = cibleChoisie ? parCle.get(cibleChoisie) : null; if (x && c && !enCours) setConfirme({ a: x.a, cible: { ...c, deplacer: true } }); };
  const changer = () => { setChoisi(''); setCibleChoisie(''); setConfirme(null); };
  const mode = choisi ? 'achat' : cibleChoisie ? 'cible' : '';
  // (2 déc., Julien sur iPhone : « je veux les deux colonnes côte à côte comme sur ordi ») Au téléphone aussi, les DEUX listes
  // côte à côte (achats à gauche, ventes / annonces à droite), en lignes compactes ; plus d'onglets ni de liste cachée.
  const cote = !large;
  // (31 déc., v19-relier — Julien, sa capture « Relier un achat ») Ouvert SUR un article, et lui toujours choisi : on choisit SON achat. L'en-tête se
  // resserre ; au téléphone, les achats prennent TOUTE la largeur (l'article est déjà dans le bandeau, « Changer » rend le tableau à deux colonnes).
  // Ouvert sans article, depuis un achat, ou à l'ordinateur : le tableau à deux colonnes, tel quel (sa décision des 2 et 30 déc.).
  const pose = cibleInitiale && cibleChoisie && cibleChoisie === String(cibleInitiale) ? 'achats' : '';
  const seule = cote && pose === 'achats';
  // La tranche suivante arrive quand la fin de la liste approche (défilement de la feuille, ou de la liste à l'ordinateur).
  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return undefined;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { if (e.target === finA.current) setNVusA((n) => n + 60); if (e.target === finC.current) setNVusC((n) => n + 60); } }, { rootMargin: '600px 0px' });
    if (finA.current) io.observe(finA.current); if (finC.current) io.observe(finC.current);
    return () => io.disconnect();
  });
  // Fermer en tirant vers le bas : seulement depuis la poignée / l'en-tête (jamais depuis une liste qui défile).
  const tirerDebut = (e) => { if (e.pointerType === 'mouse') return; tirer.current = { y: e.clientY, id: e.pointerId }; };
  const tirerFin = (e) => { const t = tirer.current; tirer.current = null; if (t && t.id === e.pointerId && e.clientY - t.y > 80) onFermer(); };
  const xChoisi = choisi ? parTx.get(choisi) : null, cChoisie = cibleChoisie ? parCle.get(cibleChoisie) : null;

  const achatLeve = leve ? parTx.get(leve.tx) : null;
  // (17 nov., lot relier-taille) Un achat choisi : chaque vente / annonce dit si sa taille est la même (« ✓ ») ou non.
  const accordCible = (c) => {
    if (!xChoisi) return null;
    const f = faitsAchat(xChoisi.a, { details: details || null, cible: c, marqueDe, couleursDe });
    if (!f.accord) return null;
    return <span className={`vrm-faits-taille vrm-rg-accord is-${f.accord}`} data-taille-accord={f.accord} data-relier-taille={f.taille}>
      {f.accord === 'meme' ? tr('faits.memeCible') : tr('faits.diffCible', { taille: f.taille })}</span>;
  };
  const nSansTaille = useMemo(() => (details && Array.isArray(L.achats) ? sansTailleLue(L.achats.map((x) => x.a), details) : 0), [details, L.achats]);
  const nHorsTotaux = useMemo(() => (typeof horsTotaux === 'function' && Array.isArray(L.achats) ? L.achats.filter((x) => { try { return horsTotaux(x.a) === true; } catch (_) { return false; } }).length : 0), [L.achats]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nA = Array.isArray(L.achats) ? L.achats.length : null;
  // (31 déc., v19-relier) UNE lecture du partage (libres · déjà reliés · au point relais · en route · hors relier) : les listes et les
  // nombres de « Pourquoi ? » viennent du même calcul.
  const partage = useMemo(() => (Array.isArray(achats) ? tousAchatsLibresDetail({ achats, liens }) : null), [achats, liens]);
  const relies = useMemo(() => (partage ? partage.pris.map((a) => ({ a, tx: String(a.transaction_id), relie: true })) : achats === null ? null : undefined), [partage, achats]);
  const nRelies = Array.isArray(relies) ? relies.length : null;
  // « Très probable » : seulement pour la vente / l'annonce CHOISIE, et ces achats-là en tête.
  // (1er déc.) La recherche d'abord, puis le choix (Compte, Statut, Filtres) ; les compteurs : le même calcul que la liste.
  const baseA = useMemo(() => chercherAchats(filtreA === 'relies' ? relies : marquerPour(L.achats, tresProbables, cibleChoisie), qA, { compteDe, marqueDe, tailleDe }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtreA, relies, L.achats, tresProbables, cibleChoisie, qA]);
  const choixA = choix.achats || {}, choixC = choix.cibles || {};
  const comptesA = useMemo(() => compterRelier(Array.isArray(baseA) ? baseA : [], choixA, lireA, { ordreStatuts: STATUTS_ACHAT }), [baseA, choixA, lireA]);
  const achatsVus = useMemo(() => filtrerRelier(baseA, choixA, lireA), [baseA, choixA, lireA]);
  const baseC = useMemo(() => chercherCibles(L.cibles, qC), [L.cibles, qC]);
  const comptesC = useMemo(() => compterRelier(baseC, choixC, lireC, { ordreStatuts: STATUTS_CIBLE }), [baseC, choixC, lireC]);
  const ciblesVues = useMemo(() => filtrerRelier(baseC, choixC, lireC), [baseC, choixC, lireC]);
  const typesC = typesChoisis(choixC);
  // (31 déc., v19-relier) L'article choisi : ses suggestions EN TÊTE (les règles d'avant, src/relier/suggestionsTableau.js), puis tous ses
  // achats. Une recherche ou un filtre posé ⇒ une seule liste. Rien n'est relié ici : son toucher, puis « Oui » (§5).
  const cibleS = cibleChoisie ? parCle.get(cibleChoisie) || null : null;
  const filtreePar = !!qA.trim() || nombreActifs(choixA) > 0;
  const suggestions = useMemo(() => (cibleS && regles && Array.isArray(L.achats) ? suggestionsTableau({ cible: cibleS, achats: L.achats.map((x) => x.a), liens, refus, regles, prixDe, photoDe }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cibleS, L.achats, refus, regles]);
  const gauche = useMemo(() => (cibleS && filtreA === 'libres' && !filtreePar ? rangerGauche(achatsVus, suggestions) : { sugg: [], reste: achatsVus }), [cibleS, filtreA, filtreePar, achatsVus, suggestions]);
  // Un achat déjà relié ailleurs se prend pour CET article (vente ou annonce Vinted) : l'app DEMANDE d'abord de le détacher.
  const peutDeplacer = !!(cibleS && dejaRelie && !cibleS.article && (cibleS.genre === 'vente' || cibleS.genre === 'annonce'));
  const [pointOuvert, setPointOuvert] = useState(false);
  const auPoint = partage && filtreA === 'libres' && !filtreePar && onRetire ? partage.auPoint || [] : [];
  // (30 déc., v18-relier-unique) Trois sections à droite — Ventes · En ligne · Préparées —, l'article touché en tête de la sienne.
  const groupesC = useMemo(() => { const k0 = String(cibleInitiale || '');
    return ['vente', 'annonce', 'attente'].map((g) => { const l = ciblesVues.filter((c) => (c.genre || 'annonce') === g); const i = k0 ? l.findIndex((c) => String(c.key) === k0) : -1;
      return { genre: g, liste: i > 0 ? [l[i], ...l.slice(0, i), ...l.slice(i + 1)] : l }; }).filter((g) => g.liste.length); }, [ciblesVues, cibleInitiale]);
  // Ouvert sur un article : la liste d'en face défile jusqu'à lui (une fois, quand il est là).
  const focusVu = useRef(false);
  useEffect(() => { if (focusVu.current || !cibleInitiale) return; const el = typeof document !== 'undefined' ? document.querySelector(`[data-glisser-focus="1"]`) : null;
    if (el && el.scrollIntoView) { focusVu.current = true; try { el.scrollIntoView({ block: 'nearest' }); } catch (_) {} } });
  // Un choix fait (achat ou article) : la liste d'en face revient à « Libres » / garde son filtre.
  // (31 déc.) seulement au moment du choix : « Déjà reliés » reste ouvrable ensuite (prendre un achat relié ailleurs).
  useEffect(() => { if (cibleChoisie) setFiltreA('libres'); }, [cibleChoisie]);
  // (8 déc., lot relier-colonnes) « Libres · Déjà reliés » et les types (Annonces · Ventes · Pas encore en ligne) : à l'ordinateur
  // sur la ligne du titre ; au téléphone dans la feuille de chaque colonne, ouverte par SA pilule.
  const filtresAchats = (
    <div className="vrm-rg-filtres" role="group" aria-label={tr('glisser.filtrer')} data-glisser-filtre-achats={filtreA}>
              {[['libres', tr('glisser.filtre.libres'), nA], ['relies', tr('glisser.filtre.relies'), nRelies]].map(([k, lib, n]) => (
                <button key={k} type="button" className="vrm-rg-filtre" aria-pressed={filtreA === k} data-glisser-filtre={k} onClick={() => { setFiltreA(k); setNVusA(60); }}>
                  {lib}{n != null ? <span className="vrm-rg-n">{n}</span> : null}</button>))}
            </div>
  );
  const filtresCibles = (
    <div className="vrm-rg-filtres" role="group" aria-label={tr('rlf.type')} data-glisser-filtre-cibles={typesC.join(',')} data-rf-types={typesC.join(',')}>
              {['vente', 'annonce', 'attente'].filter((t) => TYPES_CIBLE.includes(t)).map((t) => { const f = (comptesC.type || []).find((x) => x.cle === t); const on = typesC.includes(t) && typesC.length < TYPES_CIBLE.length;
                if (!on && !L.cibles.some((c) => c && c.genre === t)) return null;   // un type absent de la liste n'est pas proposé
                // (2 déc., lot relier-attente) Un type SEUL choisi est un filtre posé : sa pastille porte « ✕ » et le retire d'un toucher.
                const seul = on && typesC.length === 1;
                return <button key={t} type="button" className="vrm-rg-filtre" aria-pressed={on ? 'true' : 'false'} data-glisser-filtre={t} data-rf-type={t} data-rf-n={f ? f.n : 0} data-rf-retirer={seul ? t : undefined}
                  aria-label={seul ? tr('rlf.retirer', { nom: tr('rlf.type.' + t), n: String(f ? f.n : 0) }) : undefined}
                  onClick={() => poserChoix('cibles', (c) => basculerType(c, t))}>{tr('ru.groupe.' + t)}<span className="vrm-rg-n">{f ? f.n : 0}</span>
                  {seul ? <svg className="vrm-rf-x" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg> : null}</button>; })}
            </div>
  );
  const libelleType = (t) => tr('ru.groupe.' + t);   // (30 déc., v18-relier-unique) Ventes · En ligne · Préparées
  const piluleCibles = typesC.length >= TYPES_CIBLE.length || !typesC.length ? tr('rlf.pilule.tout') : typesC.length === 1 ? libelleType(typesC[0]) : `${libelleType(typesC[0])} +${typesC.length - 1}`;
  const nFiltresA = nombreActifs(choixA), nFiltresC = nombreActifs({ ...choixC, type: undefined });
  const hautFeuille = (k) => (
    <section className="vrm-rf-section vrm-rg-feuille-haut" data-rf-section="afficher">
      <h4 className="vrm-rf-h">{tr('rlf.type')}</h4>
      {k === 'achats' ? filtresAchats : L.cibles.length ? filtresCibles : null}
      {k === 'achats'
        ? <RangeeFiltres cote="achats" comptes={comptesA} choix={choixA} Icon={Icon} sansFeuille onChoix={(kk, v) => choisirFacette('achats', kk, v)} onFiltres={() => {}} onEffacer={() => poserChoix('achats', () => ({}))}/>
        : <RangeeFiltres cote="cibles" comptes={comptesC} choix={choixC} Icon={Icon} sansFeuille onChoix={(kk, v) => choisirFacette('cibles', kk, v)} onFiltres={() => {}} onEffacer={() => poserChoix('cibles', (c) => (c.type ? { type: c.type } : {}))}/>}
    </section>
  );
  const carteAchat = (x, flottante = false) => {
    const a = x.a, ph = photoDe(a), px = prixDe(a), lot = lotDe(a).lot;
    // (17 nov., lot relier-taille) La taille (lue chez Vinted, sinon celle du titre), comparée à la vente / l'annonce
    // CHOISIE (« ✓ » ou « ≠ 42 »), l'état, les couleurs, la marque, la date, le compte, le vendeur — src/FaitsAchat.jsx.
    const sous = <FaitsAchat achat={a} details={details || null} cible={cChoisie || null} marqueDe={marqueDe} couleursDe={couleursDe}
      date={a.date ? jourCourt(a.date) : ''} compte={compteDe(a)} court className="vrm-rg-faits"/>;
    return (
      <>
        <span className="vrm-rg-photo" aria-hidden="true">{ph ? <Photo src={ph} alt="" loading="lazy" decoding="async" draggable={false}/> : <Icon name="bag" size={20}/>}</span>
        <span className="vrm-rg-texte">
          <span className="vrm-rg-titre">{a.title || '—'}</span>
          <span className="vrm-rg-sous">{sous}</span>
          {x.pour && !flottante ? <span className="vrm-rg-propose" data-glisser-propose={cibleChoisie}>{tr('liaison.niveau.tresProbable')}</span> : null}
          {!flottante && !x.pour && Array.isArray(x.morceaux) ? <span className="vrm-rg-raison" data-glisser-raison="">{raisonCourte(x.morceaux)}</span> : null}
          {x.relie && dejaRelie && dejaRelie(a) ? <span className="vrm-rg-raison" data-glisser-relie-a="">{dejaRelie(a)}</span> : null}
          {x.relie && !(seule && dejaRelie) ? <BoutonRelie titre={a.title || ''} attrs={{ 'data-glisser-deja-relie': '' }}/> : null}
        </span>
        <span className="vrm-rg-prix">{lot ? tr('glisser.lot') : px != null ? montant(px) : '—'}</span>
        {seule && !flottante && (!x.relie || peutDeplacer) ? <span className="vrm-rg-relier" aria-hidden="true" data-glisser-relier-mot="">{tr(x.relie ? 'relierTout.choisir' : 'rsf.relier')}</span> : null}
      </>
    );
  };

  // Une rangée de gauche. Un achat déjà relié (« Déjà reliés ») se touche seulement quand un article est choisi (`peutDeplacer`).
  const ligneAchat = (x, premier, dernier, sugg = false) => { const cl = (premier ? 'is-premier ' : '') + (dernier ? 'is-dernier' : ''); return x.relie ? (
    <li key={'r' + x.tx} className={cl}>
      {peutDeplacer ? <button type="button" className="vrm-rg-carte vrm-rg-achat is-relie" data-glisser-relie={x.tx} data-glisser-deplacer={x.tx} data-rf-statut={lireA.statut(x) || undefined} data-rf-compte={(lireA.compte(x) || {}).cle || undefined} onClick={() => prendreRelie(x)}>{carteAchat(x)}</button>
        : <div className="vrm-rg-carte vrm-rg-achat is-relie" data-glisser-relie={x.tx} data-rf-statut={lireA.statut(x) || undefined} data-rf-compte={(lireA.compte(x) || {}).cle || undefined}>{carteAchat(x)}</div>}
    </li>) : (
    <li key={x.tx} className={cl} data-glisser-sugg={sugg ? '1' : undefined}>
      <button type="button" className="vrm-rg-carte vrm-rg-achat" data-glisser-achat={x.tx} data-glisser-ts={Date.parse((x.a && x.a.date) || '') || undefined} aria-pressed={choisi === x.tx}
        data-rf-statut={lireA.statut(x) || undefined} data-rf-compte={(lireA.compte(x) || {}).cle || undefined}
        data-glisser-source={leve && leve.tx === x.tx ? '1' : undefined}
        onPointerDown={(e) => debut(e, x)} onContextMenu={(e) => e.preventDefault()}
        onClick={() => toucherAchat(x)}>
        {carteAchat(x)}
      </button>
      {sugg && onEcarter && cibleS && /^[av]:/.test(String(cibleS.key)) ? <button type="button" className="vrm-rg-ecarter" data-glisser-ecarter={x.tx} aria-label={tr('rsf.pasCelui')} onClick={() => onEcarter(cibleS, x.tx)}><Icon name="close" size={14}/></button> : null}
    </li>); };
  const sousCible = cChoisie ? [cChoisie.taille ? tr('faits.taille', { taille: String(cChoisie.taille).replace('.', ',') }) : '', cChoisie.prix != null && Number.isFinite(Number(cChoisie.prix)) ? montant(Number(cChoisie.prix)) : ''].filter(Boolean).join(' · ') : '';

  return createPortal(
    <div className="vrm-rg" data-relier-glisser="" data-glisser-pose={pose || undefined} data-glisser-seule={seule ? '1' : undefined} data-relier-depuis={achatInitial || undefined} data-glisser-ouvert-sur={cibleInitiale || undefined} data-glisser-mode={mode || undefined} data-glisser-large={large ? '1' : '0'} data-glisser-cote={cote ? '1' : undefined} data-glisser-leve={leve ? leve.tx : undefined} data-glisser-clavier={clavier ? '1' : undefined} role="dialog" aria-modal="true" aria-label={tr('glisser.titre')}
      style={{ zIndex, ...(clavier ? { top: clavier.t, height: clavier.h, bottom: 'auto' } : null), '--rg-fond': C.bg, '--rg-carte': C.card, '--rg-encre': C.text, '--rg-gris': C.muted, '--rg-filet': C.border, '--rg-accent': C.accent, '--rg-sur-accent': C.onAccent }}>
      {Retour ? <Retour fermer={onFermer}/> : null}
      <div className="vrm-rg-poignee" data-glisser-poignee="" aria-hidden="true" onPointerDown={tirerDebut} onPointerUp={tirerFin} onPointerCancel={() => { tirer.current = null; }}><span/></div>
      <header className="vrm-rg-tete" onPointerDown={tirerDebut} onPointerUp={tirerFin} onPointerCancel={() => { tirer.current = null; }}>
        <div className="vrm-rg-tete-texte">
          <h2 className="vrm-rg-h">{tr(pose === 'achats' ? 'relierTout.titreFeuille' : 'glisser.titre')}</h2>
          {/* (2 janv., Julien : « il faut bien que l'on comprenne que c'est toutes les données regroupées si on a plusieurs comptes ») */}
          {Array.isArray(comptesReunis) && comptesReunis.length > 1 ? <p className="vrm-rg-comptes" data-glisser-comptes={comptesReunis.length} title={comptesReunis.join(', ')}>{tr('glisser.comptesReunis', { n: String(comptesReunis.length) })}<span>{comptesReunis.join(', ')}</span></p> : null}
          <p className="vrm-rg-aide" data-glisser-aide="">{choisi ? tr('glisser.aideChoisi') : cibleChoisie ? tr('glisser.aideCible') : tr('glisser.aideCourt')}</p>
          {/* (8 déc., lot relier-colonnes) Une phrase visible (≤ 8 mots, §7) ; le mode d'emploi entier et « N achats sans taille lue »
              derrière « Pourquoi ? » — le long paragraphe ne se coupe plus sous la barre du clavier. */}
          <Pourquoi attrs={{ 'data-glisser-pourquoi': '' }}>
            <p className="vrm-rg-pourquoi-p">{tr('glisser.aide')}</p>
            {details && nSansTaille && Array.isArray(L.achats) && L.achats.length ? <NoteTailleAchats n={nSansTaille} className="vrm-rg-note"/> : null}
            {/* (31 déc.) Ce que la liste ne montre pas, et combien : les mêmes nombres que l'ancienne feuille, derrière UN « Pourquoi ? ». */}
            {partage && partage.pasChez > 0 ? <p className="vrm-rg-pourquoi-p" data-glisser-pas-chez={partage.pasChez}>{tr('la.pasChez', { n: String(partage.pasChez) })}</p> : null}
            {/* (31 déc.) « 1 897 à relier » dans Achats face à « Libres · 2 053 » ici : la différence, ce sont les comptes qu'il a retirés de ses totaux. */}
            {nHorsTotaux ? <p className="vrm-rg-pourquoi-p" data-glisser-hors-totaux={nHorsTotaux}>{tr('glisser.horsTotaux', { n: nHorsTotaux })}</p> : null}
            {partage && partage.exclus.total > 0 ? <p className="vrm-rg-pourquoi-p" data-glisser-masques={partage.exclus.total}>{tr('relierTout.masques', { n: String(partage.exclus.total) })}</p> : null}
          </Pourquoi>
        </div>
        {onListe ? <button type="button" className="vrm-rg-lien" data-glisser-liste="" onClick={onListe}>{tr('glisser.liste')}</button> : null}
        <button type="button" className="vrm-rg-fermer" data-glisser-fermer="" aria-label={tr('glisser.fermer')} onClick={onFermer}><Icon name="close" size={20}/></button>
      </header>
      {mode ? (
        <div className="vrm-rg-choisi" data-glisser-choisi={mode === 'achat' ? choisi : cibleChoisie} data-glisser-choisi-sorte={mode} role="status" aria-live="polite">
          <span className="vrm-rg-photo" aria-hidden="true">{(() => { const ph = mode === 'achat' ? (xChoisi ? photoDe(xChoisi.a) : '') : (cChoisie && cChoisie.photo) || ''; return ph ? <Photo src={ph} alt="" draggable={false}/> : <Icon name={mode === 'achat' ? 'bag' : 'image'} size={20}/>; })()}</span>
          <span className="vrm-rg-texte">
            <span className="vrm-rg-sous">{mode === 'achat' ? tr('glisser.choisiAchat') : tr('glisser.choisiCible')}</span>
            <span className="vrm-rg-titre">{mode === 'achat' ? ((xChoisi && xChoisi.a.title) || '…') : <>{cChoisie && cChoisie.num ? <b className="vrm-rg-num">N°{cChoisie.num}</b> : null}{(cChoisie && cChoisie.titre) || '—'}</>}</span>
            {/* (2 déc., lot ventes-relier-achat) La vente choisie dit son ANNONCE, reliée seule (identité) ou en attente de Vinted : aucun geste. */}
            {/* (8 déc., Julien : « c'est marqué relié alors que non ») Ici, le SEUL lien dit est celui de l'ACHAT. « Annonce · Reliée ✓ »
                (le lien vente ↔ annonce, `idf`) se lisait « achat relié » : retiré. Toute cible de ce panneau vient d'une liste
                « sans achat relié » (ciblesGlisser) : « Pas d'achat relié », neutre — jamais vert, jamais « relié » seul. */}
            {mode === 'cible' && cChoisie ? (cChoisie.lienActuel
              ? <span className="vrm-vl-etat vrm-rg-achat-etat is-relie" data-glisser-achat-etat="relie">{tr('ru.relieA', { titre: String(cChoisie.lienActuel.titre || '').slice(0, 40) || '—' })}</span>
              : <span className="vrm-vl-etat vrm-rg-achat-etat" data-glisser-achat-etat="aucun">{tr('glisser.pasAchatRelie')}</span>) : null}
            {mode === 'cible' && sousCible ? <span className="vrm-rg-choisi-meta" data-glisser-choisi-meta="">{sousCible}</span> : null}
          </span>
          {mode === 'achat' && xChoisi ? <span className="vrm-rg-prix">{lotDe(xChoisi.a).lot ? tr('glisser.lot') : prixDe(xChoisi.a) != null ? montant(prixDe(xChoisi.a)) : '—'}</span> : null}
          <span className="vrm-rg-choisi-gestes">{seule && cChoisie && cChoisie.lienActuel && onDelier && cChoisie.lienActuel.delier ? <button type="button" className="vrm-rg-changer" data-glisser-delier={cChoisie.key} onClick={() => onDelier(cChoisie)}>{tr('ru.delier')}</button> : null}
            <button type="button" className="vrm-rg-changer" data-glisser-changer="" onClick={changer}>{tr('glisser.changer')}</button></span>
        </div>
      ) : null}
      <div className="vrm-rg-corps" ref={corpsRef} data-glisser-defile="">
        <section className="vrm-rg-col vrm-rg-achats" aria-label={tr('glisser.achats')}>
          <div className="vrm-rg-entete">
          <h3 className="vrm-rg-h3">{tr('glisser.achatsTitre')}</h3>
          {!cote && !mode && !leve ? filtresAchats : null}
          </div>
          <label className="vrm-rg-cherche" data-glisser-cherche="achats">
            <Icon name="search" size={16}/>
            <input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} value={qA} placeholder={cote ? tr('glisser.chercherCourt') : tr('glisser.chercherAchats')} aria-label={tr('glisser.chercherAchats')}
              onChange={(e) => { setQA(e.target.value); setNVusA(60); }}/>
            {qA ? <button type="button" className="vrm-rg-cherche-x" aria-label={tr('glisser.effacer')} data-glisser-cherche-effacer="achats" onClick={() => { setQA(''); setNVusA(60); }}><Icon name="close" size={16}/></button> : null}
          </label>
          {cote ? <PiluleColonne cote="achats" libelle={tr(filtreA === 'relies' ? 'glisser.filtre.relies' : 'glisser.filtre.libres')} n={Array.isArray(achatsVus) ? achatsVus.length : null}
            actif={filtreA === 'relies' || nFiltresA > 0} badge={nombreActifs(choixA, DANS_FILTRES)} onOuvrir={() => setFeuille('achats')} attrs={{ 'data-glisser-filtre-achats': filtreA }}/>
            : <RangeeFiltres cote="achats" comptes={comptesA} choix={choixA} Icon={Icon} onChoix={(k, v) => choisirFacette('achats', k, v)} onFiltres={() => setFeuille('achats')}
            onEffacer={() => poserChoix('achats', () => ({}))}/>}
          <ul key={filtreA} className="vrm-rg-liste" data-glisser-achats={nA == null ? '' : String(nA)} data-glisser-achats-vus={Array.isArray(achatsVus) ? String(achatsVus.length) : ''}>
            {achatsVus === undefined ? <li className="vrm-rg-attente" data-glisser-attente="achats" aria-busy="true"><span className="vrm-rg-sr">{tr('glisser.lecture')}</span>{[0, 1, 2, 3].map((i) => <span key={i} className="vrm-rg-attente-rangee" aria-hidden="true"><span className="vrm-rg-attente-photo"/><span className="vrm-rg-attente-traits"><span/><span/></span></span>)}</li>
              : achatsVus === null ? <li className="vrm-rg-vide">{tr('glisser.pasSu')}</li>
              : !achatsVus.length ? <li className="vrm-rg-vide" data-glisser-vide="achats">{qA || nombreActifs(choixA) ? tr('glisser.aucuneFiltre') : filtreA === 'relies' ? tr('glisser.aucunRelie') : tr('glisser.aucunAchat')}
                {/* (21 déc.) une sortie : effacer la recherche et les filtres, sinon passer à l'autre liste (libres ⇄ reliés) */}
                {qA || nombreActifs(choixA) ? <button type="button" className="vrm-rg-vide-sortie" data-glisser-vide-sortie="effacer" onClick={() => { setQA(''); poserChoix('achats', () => ({})); }}>{tr('rlf.effacer')}</button>
                  : <button type="button" className="vrm-rg-vide-sortie" data-glisser-vide-sortie={filtreA === 'relies' ? 'libres' : 'relies'} onClick={() => { setFiltreA(filtreA === 'relies' ? 'libres' : 'relies'); setNVusA(60); }}>{tr(filtreA === 'relies' ? 'glisser.voirLibres' : 'glisser.voirRelies')}</button>}</li>
              : <>
                {gauche.sugg.length ? <li className="vrm-rg-groupe" data-glisser-suggestions={String(gauche.sugg.length)} role="presentation"><span>{tr('relierTout.suggestions')}</span><span className="vrm-rg-n">{gauche.sugg.length}</span></li> : null}
                {gauche.sugg.map((x, i) => ligneAchat(x, i === 0, i === gauche.sugg.length - 1, true))}
                {gauche.sugg.length && gauche.reste.length ? <li className="vrm-rg-groupe" data-glisser-tous={String(gauche.reste.length)} role="presentation"><span>{tr('rsf.tousAchats')}</span><span className="vrm-rg-n">{gauche.reste.length}</span></li> : null}
                {gauche.reste.slice(0, nVusA).map((x, i) => ligneAchat(x, i === 0, i === Math.min(nVusA, gauche.reste.length) - 1))}
              </>}
            {/* La phrase « N achats sans taille lue », une fois, au BAS de la liste : au téléphone la moitié haute de
                l'écran reste aux achats eux-mêmes. */}
            {Array.isArray(gauche.reste) && gauche.reste.length > nVusA ? <li ref={finA} className="vrm-rg-plus-li"><button type="button" className="vrm-rg-plus" data-glisser-plus="achats" onClick={() => setNVusA((n) => n + 60)}>{tr('relierTout.plus', { n: String(gauche.reste.length - nVusA) })}</button></li> : null}
            {auPoint.length ? <li className="vrm-rg-point" data-glisser-point={String(auPoint.length)} data-glisser-point-ouvert={pointOuvert ? '1' : '0'}>
              <button type="button" className="vrm-rg-plus" aria-expanded={pointOuvert} data-glisser-point-bascule="" onClick={() => setPointOuvert((v) => !v)}>{tr('la.point.titre', { n: String(auPoint.length) })}</button>
              {pointOuvert ? auPoint.map((a) => <div key={a.transaction_id} className="vrm-rg-carte vrm-rg-point-carte" data-glisser-point-achat={String(a.transaction_id)}>{carteAchat({ a, tx: String(a.transaction_id) }, true)}
                <button type="button" className="vrm-rg-delier" data-glisser-retire={String(a.transaction_id)} onClick={() => onRetire(a)}>{tr('la.point.retire')}</button></div>) : null}
            </li> : null}
          </ul>
        </section>
        {seule ? null : <section className="vrm-rg-col vrm-rg-cibles" aria-label={tr('glisser.cibles')}>
          <div className="vrm-rg-entete">
          <h3 className="vrm-rg-h3">{tr('ru.cibles')}</h3>
          {!cote && L.cibles.length ? filtresCibles : null}
          </div>
          <label className="vrm-rg-cherche" data-glisser-cherche="cibles">
            <Icon name="search" size={16}/>
            <input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} value={qC} placeholder={cote ? tr('glisser.chercherCourt') : tr('glisser.chercherCibles')} aria-label={tr('glisser.chercherCibles')}
              onChange={(e) => { setQC(e.target.value); setNVusC(60); }}/>
            {qC ? <button type="button" className="vrm-rg-cherche-x" aria-label={tr('glisser.effacer')} data-glisser-cherche-effacer="cibles" onClick={() => { setQC(''); setNVusC(60); }}><Icon name="close" size={16}/></button> : null}
          </label>
          {cote ? <PiluleColonne cote="cibles" libelle={piluleCibles} n={ciblesVues.length} actif={(typesC.length > 0 && typesC.length < TYPES_CIBLE.length) || nFiltresC > 0} badge={nombreActifs(choixC, DANS_FILTRES)}
            onOuvrir={() => setFeuille('cibles')} attrs={{ 'data-glisser-filtre-cibles': typesC.join(','), 'data-rf-types': typesC.join(',') }}
            retirer={typesC.length === 1 && TYPES_CIBLE.length > 1 ? (() => { const t = typesC[0]; const f = (comptesC.type || []).find((x) => x.cle === t);
              return { type: t, aria: tr('rlf.retirer', { nom: libelleType(t), n: String(f ? f.n : 0) }), onClick: () => poserChoix('cibles', (c) => basculerType(c, t)) }; })() : null}/>
            : <RangeeFiltres cote="cibles" comptes={comptesC} choix={choixC} Icon={Icon} onChoix={(k, v) => choisirFacette('cibles', k, v)} onFiltres={() => setFeuille('cibles')}
            onEffacer={() => poserChoix('cibles', (c) => (c.type ? { type: c.type } : {}))}/>}
          <ul className="vrm-rg-liste" ref={listeCibles} data-glisser-cibles={String(L.cibles.length)} data-glisser-cibles-vues={String(ciblesVues.length)}>
            {!L.cibles.length ? <li className="vrm-rg-vide" data-glisser-vide="cibles">{tr('glisser.aucuneCible')}</li>
              : !ciblesVues.length ? <li className="vrm-rg-vide" data-glisser-vide="cibles-filtre">{tr('glisser.aucuneFiltre')}</li>
              : groupesC.map((g, gi) => (
                <React.Fragment key={'g:' + g.genre}>
                  {/* (30 déc., v18-relier-unique — Julien : « des achats à gauche et des ventes, annonces à droite, ou des annonces pas encore
                      postées, genre des préparées ») trois sections : Ventes · En ligne · Préparées ; chaque article (d'un lot aussi) est sa ligne. */}
                  <li className="vrm-rg-groupe" data-glisser-groupe={g.genre} role="presentation"><span>{tr('ru.groupe.' + g.genre)}</span><span className="vrm-rg-n">{g.liste.length}</span></li>
                  {g.liste.slice(0, nVusC).map((c) => {
              const actif = survol === String(c.key);
                  const propose = achatLeve && achatLeve.propose === String(c.key);
                  return (
                    <li key={c.key} data-glisser-focus={String(c.key) === String(cibleInitiale || '') ? '1' : undefined}>
                      <button type="button" className="vrm-rg-carte vrm-rg-cible" data-glisser-cible={c.key} data-glisser-ici={choisi ? c.key : undefined} aria-pressed={cibleChoisie === String(c.key)} data-glisser-genre={c.genre} data-rf-statut={c.statut || undefined} data-rf-compte={c.compte && c.compte.cle ? c.compte.cle : undefined} data-glisser-site={c.site || 'vinted'} data-glisser-ts={c.ts || undefined} data-glisser-survol={actif ? '1' : undefined} data-glisser-attendue={propose ? '1' : undefined}
                        onClick={() => toucherCible(c)}>
                        <span className="vrm-rg-photo" aria-hidden="true">{c.photo ? <Photo src={c.photo} alt="" loading="lazy" decoding="async" draggable={false}/> : <Icon name="image" size={20}/>}</span>
                        <span className="vrm-rg-texte">
                          <span className="vrm-rg-titre">{c.num ? <b className="vrm-rg-num">N°{c.num}</b> : null}{c.titre || '—'}</span>
                          <span className="vrm-rg-sous">{/* (8 déc.) au téléphone, une ligne : le compte en dernier (ce qui distingue — taille, prix — se lit avant le « … ») */}{[c.site && c.site !== 'vinted' ? NOM_SITE_RG[c.site] || c.site : '', c.statut ? tr('rlf.statut.' + c.statut) : c.genre === 'vente' ? tr('glisser.vendue') : tr('glisser.enVente'), cote ? '' : c.compte && c.compte.libelle ? c.compte.libelle : '', c.taille ? tr('faits.taille', { taille: String(c.taille).replace('.', ',') }) : '', c.sous,
                            cote && c.compte && c.compte.libelle ? c.compte.libelle : ''].filter(Boolean).join(' · ')}</span>
                          {accordCible(c)}
                        </span>
                        {choisi ? <span className="vrm-rg-ici" aria-hidden="true">{tr(c.lienActuel ? 'ru.changerIci' : 'glisser.relierIci')}</span> : null}
                      </button>
                      {/* (30 déc., v18-relier-unique) L'article touché, déjà relié : SON achat (lu sur sa fiche ou sa vente), et « Délier » ici même. */}
                      {c.lienActuel ? <div className="vrm-rg-lien-actuel" data-glisser-lien-actuel={c.lienActuel.tx}>
                        <span className="vrm-rg-lien-texte"><Icon name="link" size={14}/><span>{tr('ru.relieA', { titre: String(c.lienActuel.titre || '').slice(0, 60) || '—' })}</span>
                          {c.lienActuel.prix != null && Number.isFinite(c.lienActuel.prix) ? <b>{montant(c.lienActuel.prix)}</b> : null}</span>
                        {onDelier && c.lienActuel.delier ? <button type="button" className="vrm-rg-delier" data-glisser-delier={c.key} onClick={() => onDelier(c)}>{tr('ru.delier')}</button> : null}
                      </div> : null}
                    </li>
                  );
                  })}
                  {g.liste.length > nVusC ? <li ref={gi === groupesC.findIndex((y) => y.liste.length > nVusC) ? finC : null} className="vrm-rg-plus-li"><button type="button" className="vrm-rg-plus" data-glisser-plus="cibles" data-glisser-plus-groupe={g.genre} onClick={() => setNVusC((n) => n + 60)}>{tr('relierTout.plus', { n: String(g.liste.length - nVusC) })}</button></li> : null}
                </React.Fragment>))}
          </ul>
        </section>}
      </div>
      {leve && achatLeve ? (
        <div className="vrm-rg-flotte" data-glisser-flotte={leve.tx} aria-hidden="true"
          style={{ width: leve.w, height: leve.h, transform: `translate(${Math.round(leve.x - leve.dx)}px, ${Math.round(leve.y - leve.dy)}px)` }}>
          <div className="vrm-rg-flotte-in vrm-rg-carte vrm-rg-achat">{carteAchat(achatLeve, true)}</div>
        </div>
      ) : null}
      {feuille ? <FeuilleFiltres cote={feuille} comptes={feuille === 'achats' ? comptesA : comptesC} choix={feuille === 'achats' ? choixA : choixC}
        n={feuille === 'achats' ? (Array.isArray(achatsVus) ? achatsVus.length : 0) : ciblesVues.length} Retour={Retour} Icon={Icon} zIndex={zIndex + 3}
        style={{ '--rg-fond': C.bg, '--rg-carte': C.card, '--rg-encre': C.text, '--rg-gris': C.muted, '--rg-filet': C.border, '--rg-accent': C.accent, '--rg-sur-accent': C.onAccent }}
        onChoix={(k, v) => choisirFacette(feuille, k, v)} onBornes={(b) => poserChoix(feuille, (c) => ({ ...c, ...b }))}
        onEffacer={() => poserChoix(feuille, (c) => { const n = { ...c }; for (const k of ['site', 'marque', 'taille', 'couleur', 'etat', 'vendeur', 'prixMin', 'prixMax', 'du', 'au']) delete n[k]; return n; })}
        haut={cote ? hautFeuille(feuille) : null} onFermer={() => setFeuille('')}/> : null}
      {confirme ? (
        <div className="vrm-rg-question" role="alertdialog" aria-live="assertive" data-glisser-question={`${confirme.a.transaction_id}>${confirme.cible.key}`}>
          {/* (4 déc., audit-site-1, robot chaque-bouton) Échap / « retour » referme la QUESTION seule (comme « Annuler ») : avant, le
              retour de l'atelier la prenait et fermait tout l'atelier — le choix en cours perdu. */}
          {Retour ? <Retour fermer={() => { if (!enCours) setConfirme(null); }}/> : null}
          <p className="vrm-rg-question-texte">{phraseConfirmation({ cible: confirme.cible, prix: prixDe(confirme.a), lot: lotDe(confirme.a).lot }, tr, montant)}</p>
          <button type="button" className="vrm-rg-oui" data-glisser-oui="" disabled={enCours} onClick={oui}>{tr('glisser.oui')}</button>
          <button type="button" className="vrm-rg-non" data-glisser-non="" disabled={enCours} onClick={() => setConfirme(null)}>{tr('glisser.annuler')}</button>
        </div>
      ) : null}
    </div>, document.body);
}
