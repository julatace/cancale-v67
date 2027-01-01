// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER SUR 2 SITES » — VINTED ET eBAY, UN FORMULAIRE À DEUX COLONNES (23 déc. 2026, lot publier-deux-sites)
//  Julien : « publier à la fois en même temps sur eBay et sur Vinted… si c'est pas bon sur Vinted, je publie quand même sur
//  eBay… attendre pour Vinted si l'extension n'est pas encore connectée » ; « voir le déroulé pour les deux : le titre, le côté
//  Vinted, le côté eBay à chaque fois ».
//  · Par étapes : Photos (le composant partagé src/enAttente/SourcesPhotos.jsx) → Titre → Spécificités → Prix → Aperçu.
//    À l'ordinateur, les deux colonnes côte à côte ; au téléphone, deux onglets collants « Vinted | eBay ».
//  · « Appliquer aussi à eBay / à Vinted », champ par champ (src/publier/deuxSites.js `appliquerAussi`, jamais une valeur inventée).
//  · Chaque site est INDÉPENDANT (`planSite`) : un champ exigé manque d'un côté ⇒ CE côté est retenu, champ nommé, l'autre part.
//    Vinted : la file existante (`vrm_aussi_file`, src/enAttente/fileAussiApp.js) — extension pas connectée ⇒ « en attente »,
//    elle part à l'allumage ; « En ligne » seulement RELUE (src/atelier/publier.js `vusEnLigne`). eBay : son API (brouillon
//    `VRM-{N°}` par `preparerEbayEnAttente`, mise en ligne par `publierBrouillonEbayMaintenant`, frais > 0 sur SON accord),
//    livraison gérée par eBay, payée par l'acheteur (§2.8).
//  · Idempotent : une garde synchrone par site + les chemins derrière (une tâche active par site et N°, un brouillon par N°,
//    l'UUID d'envoi eBay). Le même article VRM, le même N°, SKU `VRM-{N°}`.
//  · Portes : la plateforme ouverte (eBay « Bientôt » pour un client, src/plateformesOuvertesApp.js), l'offre
//    (api/_lib/plan-regle.js `plateformeDansOffre`), la porte de l'extension (`agirMaintenant`).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { useFormatColis } from '../iaCinq/useFormatColis.js';   // (31 déc.) le réglage « Format de colis » posé quand le colis est vide
import React from 'react';
import { tr } from '../i18n/index.js';
import { estIOS } from '../navigateurExtension.js';
import { Feuille, Bouton, Glyphe } from '../natif/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import SourcesPhotos, { photosDeLArticle } from '../enAttente/SourcesPhotos.jsx';
import { useFaitsAgir, agirMaintenant } from '../agir/porte.js';
import { usePlateformesOuvertes } from '../plateformesOuvertesApp.js';
import BientotLigne from '../natif/BientotLigne.jsx';   // (30 déc., lancement) Leboncoin et Vestiaire : la seule ligne « Bientôt »
import { plateformeDansOffre } from '../../api/_lib/plan-regle.js';
import { reglePlanCourante, venteHorsPlanUid } from '../abonnement/planVentes.js';
import { gardeCentimes, gardePlancher, gardePrixRegle } from '../gardePrix.js';
import { ETATS_DEPOT, COLIS_DEPOT } from '../depot/regles.js';
import ChoixCategorieEbay from '../ebay/ChoixCategorieEbay.jsx';   // (1er janv. 2027, v22-vers-ebay)
import { completerAspects, etatPourCategorie } from '../ebay/versEbay.js';
import { memoireReponses, retenirAspectsEbay } from '../ebay/versEbayApp.js';
import { champsEbay as champsDesAspects } from './arbres.js';
import { lireAspectsEbay, lireEtatsEbay } from './arbresLecture.js';
import { faCle } from '../enAttente/fileAussi.js';
import { lireFileAussi, mettreEnFileAussi } from '../enAttente/fileAussiApp.js';
import { phraseRefusFile } from '../filigranePhrase.js';   // (1er janv. 2027) un envoi arrêté par le filigrane se dit
import { marqueVoulueIci } from '../filigraneGarde.js';
const errFile = (r) => (r && r.raison === 'filigrane' ? 'filigrane:' + (r.detail || 'marque') : (r && r.raison) || 'ecriture');   // gardé sur la fiche : la raison reste dite
import { etatSite, vusEnLigne, plusTardPossible, verrouOffre, demandesFile, centimes, lienAnnonce, CLE_SITES_ATV } from '../atelier/publier.js';
import { SITES_DEUX, ETAPES_DEUX, TITRE_MAX_EBAY, PHOTOS_MAX, ETATS_EBAY, LIVRAISON_EBAY, formDepuisFiche, ficheDepuisForm, appliquerAussi, manquesSite,
  planSite, libelleDeux, motCote, gardeEnvoi, PART } from './deuxSites.js';
import { EVT_PUBLICATION_LANCEE } from './ouvrirPublication.js';
import './deux-sites.css';
import { cheminProgrammation, msDepuisSaisieParis as msSaisieFz, saisieParisDepuisMs as saisieFz, texteHeure as texteHeureFz, MIN_MS, MAX_MS } from '../ebay/programmationEbay.js';
import { fuseauDuSite } from '../ebay/justesse.js';   // (24 déc., ebay-p0) l'heure du SITE eBay du compte, pas Paris partout   // (23 déc.) eBay : maintenant ou programmée

const NOMS = { vinted: 'Vinted', ebay: 'eBay' };
const COULEURS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Marron', 'Bleu', 'Rouge', 'Vert', 'Jaune', 'Rose', 'Multicolore'];
const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const eur = (c) => (Number.isInteger(c) ? (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €' : '—');
const blobEnDataUrl = (b) => new Promise((ok) => { try { const r = new FileReader(); r.onload = () => ok(String(r.result || '')); r.onerror = () => ok(''); r.readAsDataURL(b); } catch (_) { ok(''); } });

function useLarge() {
  const q = '(min-width: 900px)';
  const lire = () => { try { return window.matchMedia(q).matches; } catch (_) { return false; } };
  const [v, setV] = React.useState(lire);
  React.useEffect(() => { let m; try { m = window.matchMedia(q); } catch (_) { return undefined; } const f = () => setV(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return v;
}

// Ce qui est VU en ligne (par identité) : la dernière lecture « en ligne » du dressing Vinted de CE compte, SES annonces eBay lues.
async function lireVus(M, uidVinted) {
  if (M && typeof M.vusPublier === 'function') return M.vusPublier();
  // (29 déc., revue) Le suivi ne montre QUE l'état eBay : la seule lecture d'eBay (la même que `lireSitesArticle`), plus Leboncoin,
  // Vestiaire ni leurs empreintes relus toutes les 20 s pour rien.
  let ebay = null; try { const e = typeof M.lireEbayEnLigne === 'function' ? await M.lireEbayEnLigne() : null; ebay = e && e.nums instanceof Set ? e.nums : null; } catch (_) { ebay = null; }
  let vinted = null;
  if (/^\d{1,20}$/.test(String(uidVinted || '')) && M.SUPABASE_URL) {
    try { const r = await fetch(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.harvest_${uidVinted}_enligne&select=ids:data->ids`, { headers: M.sbAuth(), cache: 'no-store' });
      if (r.ok) { const l = await r.json(); vinted = Array.isArray(l) ? new Set(((l[0] && l[0].ids) || []).map(String)) : null; } } catch (_) { vinted = null; }
  }
  return { vinted, numerosVinted: (M.load && M.load('vinted_annonce_numeros', {})) || {}, ebay };
}
async function lireComptes(M) {
  if (M && typeof M.comptesPublier === 'function') { const c = await M.comptesPublier(); return { vinted: c && c.vinted, ebay: c && c.ebay }; }
  const out = { vinted: null, ebay: null };
  try { const { lireComptesVintedEA } = await import('../enAttente/sites.js'); const l = await lireComptesVintedEA(M); out.vinted = Array.isArray(l) ? l.map((c) => ({ uid: String(c.uid), login: c.nom || '' })) : null; } catch (_) { out.vinted = null; }
  try { const l = typeof M.lireComptesEbay === 'function' ? await M.lireComptesEbay() : null; out.ebay = Array.isArray(l) ? l.map((c) => ({ uid: c.ref, login: c.pseudo || 'eBay' })) : null; } catch (_) { out.ebay = null; }
  return out;
}

// ── UN CHAMP ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function ChampP2({ id, libelle, valeur, onChange, liste = null, max = 0, multi = false, lignes = 0, requis = false, manque = false, aussi = null, inputMode, attrs = {} }) {
  const n = String(valeur || '').length;
  return (
    <div className="p2-champ" data-p2-champ={id} data-p2-manque={manque ? '1' : undefined} {...attrs}>
      <label className="p2-lib" htmlFor={'p2-' + id}><span>{libelle}</span>{requis ? <span className="p2-requis" aria-label={tr('p2.requis')}>•</span> : null}
        {max ? <span className={'p2-compte' + (n > max ? ' is-trop' : '')} data-p2-compte={n}>{n}/{max}</span> : null}</label>
      {liste ? (
        <select id={'p2-' + id} className="p2-saisie" value={valeur || ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">{tr('p2.choisir')}</option>
          {liste.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>))}
        </select>
      ) : lignes ? (   // (1er janv. 2027) un titre se lit EN ENTIER (sur une ligne il était coupé au téléphone) ; jamais de retour à la ligne dedans
        <textarea id={'p2-' + id} className="p2-saisie p2-titre" rows={lignes} value={valeur || ''} onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, ' '))} autoComplete="off"/>
      ) : multi ? (
        <textarea id={'p2-' + id} className="p2-saisie p2-multi" rows={4} value={valeur || ''} onChange={(e) => onChange(e.target.value)}/>
      ) : (
        <input id={'p2-' + id} className="p2-saisie" value={valeur || ''} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} autoComplete="off"/>
      )}
      {aussi}
    </div>
  );
}
function Aussi({ vers, onClick, dit }) {
  return (
    <div className="p2-aussi-ligne">
      <button type="button" className="p2-aussi" onClick={onClick} data-p2-aussi={vers}><Glyphe nom="chevron" taille={14}/>{tr(vers === 'ebay' ? 'p2.aussiEbay' : 'p2.aussiVinted')}</button>
      {dit ? <span className="p2-aussi-dit" data-p2-aussi-dit={dit} role="status">{tr('p2.aussi.' + dit)}</span> : null}
    </div>
  );
}

export default function PublierDeuxSites({ M: M0, ouverte = true, depart = {}, onFermer }) {
  const [A, setA] = React.useState(() => (M0 && M0.banc ? {} : null));
  React.useEffect(() => { if (A) return undefined; let vivant = true; import('../App.jsx').then((m) => { if (vivant) setA(m); }, () => { if (vivant) setA({}); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const M = React.useMemo(() => ({ ...(A || {}), ...(M0 || {}) }), [A, M0]);
  const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
  const large = useLarge();
  const faits = useFaitsAgir();
  const po = usePlateformesOuvertes();
  // Une CLÉ stable des comptes vus par l'extension (l'objet `faits` est neuf à chaque rendu : en dépendance, il relançait la lecture en boucle).
  const clesNoms = JSON.stringify((faits && faits.noms) || {});
  const [, setTic] = React.useState(0); const maj = () => setTic((n) => n + 1);
  const refFicheId = React.useRef(String((depart && depart.ficheId) || ''));
  const ficheDe = () => (refFicheId.current ? (((M.load && M.load('vrm_fiches_neuves', {})) || {})[refFicheId.current] || null) : null);
  const fiche = ficheDe();
  const [F, setF] = React.useState(() => formDepuisFiche(fiche));
  const [photos, setPhotos] = React.useState([]);   // [{ cle, blob, url }]
  // (29 déc., revue) Les adresses blob: créées ICI (et seulement elles) sont rendues quand leur photo sort de la liste, et toutes à la
  // fermeture : 15 articles à 8 photos laissaient des centaines de Mo retenus sur l'iPhone.
  const urlsCreees = React.useRef(new Set());
  const urlDe = (b) => { const u = URL.createObjectURL(b); urlsCreees.current.add(u); return u; };
  React.useEffect(() => { const ici = new Set(photos.map((p) => p && p.url)); for (const u of [...urlsCreees.current]) if (!ici.has(u)) { try { URL.revokeObjectURL(u); } catch (_) {} urlsCreees.current.delete(u); } }, [photos]);
  React.useEffect(() => () => { for (const u of urlsCreees.current) { try { URL.revokeObjectURL(u); } catch (_) {} } urlsCreees.current.clear(); }, []);
  const [etape, setEtape] = React.useState(() => (fiche ? 1 : 0));
  const [onglet, setOnglet] = React.useState(() => ((depart && depart.sites && depart.sites.length === 1) ? depart.sites[0] : 'vinted'));
  const [choix, setChoix] = React.useState(() => { const s = (depart && depart.sites && depart.sites.length) ? depart.sites : SITES_DEUX; return { vinted: s.includes('vinted'), ebay: s.includes('ebay') }; });
  const [comptes, setComptes] = React.useState(undefined);
  const [uid, setUid] = React.useState({ vinted: '', ebay: '' });
  // (24 déc., ebay-p0) Le fuseau du site eBay du compte choisi (eBay.co.uk ⇒ Londres) : la saisie et l'affichage de l'heure le suivent.
  const fzE = fuseauDuSite(((typeof M.marcheEbayDeRef === 'function' && M.marcheEbayDeRef(uid.ebay)) || {}).site);
  const msDepuisSaisieParis = (v) => msSaisieFz(v, fzE), saisieParisDepuisMs = (ms) => saisieFz(ms, fzE), texteHeure = (ms, o = {}) => texteHeureFz(ms, { ...o, fuseau: fzE });
  const [etatsE, setEtatsE] = React.useState(null);          // (1er janv. 2027) les états que SA catégorie eBay accepte (null : pas lus)
  const aspTouches = React.useRef(new Set());                // les caractéristiques qu'IL a remplies : retenues à l'envoi
  const [champsE, setChampsE] = React.useState(undefined);   // les attributs de SA catégorie eBay (null : pas lus)
  const [aussiDit, setAussiDit] = React.useState({});
  const [vue, setVue] = React.useState(() => (fiche && fiche.atelierPub && fiche.atelierPub.deux ? 'suivi' : 'form'));
  const [envoi, setEnvoi] = React.useState(false);
  const [dit, setDit] = React.useState('');
  const [confirmeC, setConfirmeC] = React.useState({});
  const [taches, setTaches] = React.useState(undefined);
  const [vus, setVus] = React.useState({});
  const [ebay, setEbay] = React.useState(() => { const e = fiche && fiche.atelierPub && fiche.atelierPub.ebay; return e && e.etat === 'cours' ? { ...e, etat: 'incertain' } : e || null; });
  // (23 déc., ebay-complet) eBay : « Maintenant » (défaut) ou « Programmer » tel jour, telle heure (heure de Paris). C'est SON choix,
  // jamais retenu d'un article à l'autre ; la règle (eBay programme si gratuit, sinon VRM publie) : src/ebay/programmationEbay.js.
  const [quandE, setQuandE] = React.useState({ prog: false, saisie: '' });
  const heureE = quandE.prog ? msDepuisSaisieParis(quandE.saisie) : null;
  const jugeE = quandE.prog ? cheminProgrammation({ ms: heureE == null ? NaN : heureE, site: '' }) : null;
  const heureOkE = !quandE.prog || (heureE != null && jugeE && !jugeE.refus);
  const garde = React.useRef(gardeEnvoi()).current;
  // (27 déc., audit) L'heure en cours de saisie vit ICI : QuandEbay et SuiviHeureEbay sont des FONCTIONS DE RENDU appelées, jamais des
  // composants déclarés dans le rendu (React les remontait à chaque relecture de la file, toutes les 6 s : le champ se refermait).
  const [modif, setModif] = React.useState(null);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState('');

  // Les photos d'un article existant : celles de SON dossier (par son N°), jamais une autre.
  React.useEffect(() => { if (!A || !fiche || photos.length) return undefined; let vivant = true;
    (typeof M.photosArticle === 'function' ? M.photosArticle(fiche) : photosDeLArticle(M, fiche)).then((l) => { if (vivant && Array.isArray(l) && l.length) setPhotos(l.map((b, i) => ({ cle: 'a' + i, blob: b, url: typeof b === 'string' ? b : urlDe(b), deja: true, id: (b && b.vrmPhoto) || '' }))); }, () => {});
    return () => { vivant = false; }; }, [A]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!A) return undefined; let vivant = true; lireComptes(M).then((c) => { if (!vivant) return; setComptes(c);
    const memo = lireLocal(CLE_SITES_ATV) || {};
    const pris = (site) => { const l = (c && c[site]) || []; const m = l.find((x) => x.uid === String(memo[site] || '')); const ok = l.find((x) => agirMaintenant(site, x.uid, site === 'ebay' ? 'publier' : 'publierfile', '').ok); return (m || ok || l[0] || {}).uid || ''; };
    setUid({ vinted: pris('vinted'), ebay: pris('ebay') }); }, () => { if (vivant) setComptes(null); }); return () => { vivant = false; }; }, [A, clesNoms]); // eslint-disable-line react-hooks/exhaustive-deps

  // Les catégories d'eBay pour le titre eBay (une proposition : SON toucher choisit), puis les attributs de SA catégorie.
  const titreCats = (F.ebay.titre || F.vinted.titre || '').trim();
  // (1er janv. 2027, v22-vers-ebay) … la meilleure est choisie d'avance, « à vérifier », d'après SA catégorie Vinted (ChoixCategorieEbay).
  const faitsV = (v) => ({ marque: v.marque, taille: v.taille, couleur: v.couleur, matiere: fiche && Array.isArray(fiche.matieres) ? fiche.matieres[0] || '' : '' });
  const siteFrE = ((typeof M.marcheEbayDeRef === 'function' && M.marcheEbayDeRef(uid.ebay)) || { site: 'FR' }).site === 'FR';
  const catVinted = fiche && fiche.catalogId && (!F.vinted.categorie || F.vinted.categorie === String(fiche.categorie || '')) ? String(fiche.catalogId) : '';
  const poserCatE = (c) => setF((o) => ({ ...o, ebay: { ...o.ebay, categorie: { id: c.id, nom: c.nom, chemin: c.chemin || '', ...(c.aVerifier ? { aVerifier: true } : {}) }, aspects: o.ebay.categorie && o.ebay.categorie.id === c.id ? o.ebay.aspects : {} } }));
  const catId = F.ebay.categorie ? F.ebay.categorie.id : '';
  React.useEffect(() => { if (!A || !catId) { setChampsE(undefined); return undefined; } let vivant = true; setChampsE(undefined);
    (async () => { let a = null, et = null;
      try { a = typeof M.aspectsEbay === 'function' ? await M.aspectsEbay(catId) : await lireAspectsEbay(M, catId); } catch (_) { a = null; }
      try { et = typeof M.etatsEbay === 'function' ? await M.etatsEbay(catId) : typeof M.aspectsEbay === 'function' ? null : await lireEtatsEbay(M, catId); } catch (_) { et = null; }
      if (!vivant) return;
      const l = a === null ? null : champsDesAspects(a); setChampsE(l); setEtatsE(Array.isArray(et) && et.length ? et : null);
    })();
    return () => { vivant = false; }; }, [A, catId]); // eslint-disable-line react-hooks/exhaustive-deps
  // (1er janv. 2027, v22-vers-ebay) Ce que le côté Vinted dit se remplit SEUL côté eBay (équivalents écrits, SES réponses passées), et suit
  // ce qu'il tape tant qu'il n'y a pas touché ; ce qu'IL a rempli ne change jamais. L'état : celui de Vinted, parmi ceux que CETTE
  // catégorie accepte, jamais meilleur que le vrai. `autoE` : ce que VRM a posé (catégorie, valeurs, état).
  const autoE = React.useRef({ cat: '', aspects: {}, etat: '' });
  React.useEffect(() => {
    if (!catId || !Array.isArray(champsE)) return undefined;
    const t = setTimeout(() => setF((o) => { const v = o.vinted, e = o.ebay; if (!e.categorie || e.categorie.id !== catId) return o;
      const av = autoE.current.cat === catId ? autoE.current : { aspects: {}, etat: autoE.current.etat };
      const deja = Object.fromEntries(Object.entries(e.aspects || {}).filter(([n, x]) => aspTouches.current.has(n) || av.aspects[n] !== x));
      const r = completerAspects(champsE, { deja, faits: faitsV(v), chemin: v.categorie, categorie: catId, memoire: memoireReponses(M), siteFr: siteFrE });
      const accepte = !etatsE || etatsE.some((x) => String(x.id) === String(e.etat));
      const etat = e.etat && e.etat !== av.etat && accepte ? e.etat : (etatPourCategorie(v.etat, etatsE) || {}).id || '';
      autoE.current = { cat: catId, aspects: r.ajouts, etat: etat === e.etat && e.etat !== av.etat ? '' : etat };
      return { ...o, ebay: { ...e, aspects: r.aspects, etat } }; }), 250);
    return () => clearTimeout(t);
  }, [catId, champsE, etatsE, F.vinted.marque, F.vinted.taille, F.vinted.couleur, F.vinted.etat, F.vinted.categorie]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le suivi : la file (6 s) et ce qui est vu en ligne (20 s), et quand l'extension dit qu'une tâche a bougé.
  const relireFile = React.useCallback(() => lireFileAussi(M).then((t) => setTaches(t === null ? null : t || {})), [M]);
  React.useEffect(() => { if (!A) return undefined; relireFile(); if (vue !== 'suivi') return undefined; const i = setInterval(relireFile, 6000);
    const e = (ev) => { const x = ev && ev.detail; if (x && x.quoi === 'aussifile') relireFile(); }; window.addEventListener('vrm:ext', e);
    return () => { clearInterval(i); window.removeEventListener('vrm:ext', e); }; }, [A, vue, relireFile]);
  React.useEffect(() => { if (!A || vue !== 'suivi') return undefined; let vivant = true;
    const lire = () => lireVus(M, uid.vinted).then((x) => { if (vivant) setVus(x || {}); }, () => {});
    const e = (ev) => { const x = ev && ev.detail; if (x && (x.quoi === 'aussifile' || x.quoi === 'enligne')) lire(); };
    lire(); const i = setInterval(lire, 20000); window.addEventListener('vrm:ext', e);
    return () => { vivant = false; clearInterval(i); window.removeEventListener('vrm:ext', e); }; }, [A, vue, uid.vinted]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── LES RÈGLES, À CHAQUE RENDU ─────────────────────────────────────────────────────────────────────────────────────
  const nPhotos = photos.length;
  const plan = typeof M.planCourant === 'function' ? M.planCourant() : (reglePlanCourante() || {}).plan;
  const verrou = (site) => verrouOffre(plateformeDansOffre, plan, site, uid[site], venteHorsPlanUid);
  const ouvert = (site) => !po.estBientot(site);
  const verdict = (site) => (site === 'ebay' ? agirMaintenant('ebay', uid.ebay, 'publier') : agirMaintenant('vinted', uid.vinted, 'publierfile', ''));
  const tacheDe = () => (taches && fiche ? taches[faCle('vinted', fiche.numero, cle)] || null : null);
  const vu = fiche ? vusEnLigne(fiche, vus, cle, (tacheDe() || {}).id || '') : {};
  const ACTIVES = ['attente', 'en-cours', 'fait', 'pas-su', 'brouillon'];
  const deja = { vinted: !!vu.vinted || !!(tacheDe() && ACTIVES.includes(tacheDe().etat)), ebay: !!vu.ebay || !!(ebay && ebay.etat === 'en-ligne') };
  const manques = { vinted: manquesSite('vinted', F, { nPhotos }), ebay: manquesSite('ebay', F, { nPhotos, champsEbay: champsE, etatsEbay: etatsE }) };
  const plans = {};
  for (const s of SITES_DEUX) { const v = choix[s] ? verdict(s) : null; plans[s] = planSite(s, { choisi: choix[s], ouvert: ouvert(s), verrou: choix[s] ? verrou(s) : '', verdict: v, plusTard: plusTardPossible(s, v), manque: manques[s], deja: vue === 'form' && deja[s] }); }
  const lib = libelleDeux(plans);
  const achatC = fiche ? gardeCentimes(((M.load && M.load('vinted_buyprice_by_num', {})) || {})[cle(fiche.numero)]) : null;
  const gardeDe = (site) => { const c = centimes(F[site].prix); return Number.isInteger(c) ? gardePrixRegle({ prixC: c, plancher: gardePlancher(null, achatC), mode: 'main', confirmeC: confirmeC[site] || null }) : null; };

  const changer = (site, k, v) => { setF((o) => ({ ...o, [site]: { ...o[site], [k]: v } })); setAussiDit((d) => ({ ...d, [site + k]: '' })); };
  useFormatColis({ categorie: F.vinted && F.vinted.categorie, colis: (F.vinted && F.vinted.colis) || '', poser: (x) => setF((o) => ({ ...o, vinted: { ...o.vinted, colis: x } })) });
  const changerAspect = (nom, v) => { aspTouches.current.add(nom); setF((o) => ({ ...o, ebay: { ...o.ebay, aspects: { ...o.ebay.aspects, [nom]: v } } })); };
  const aussi = (champ, vers) => { const r = appliquerAussi(F, champ, vers, { champsEbay: champsE || null, conditions: etatsE }); setF(r.F); setAussiDit((d) => ({ ...d, [vers + champ]: r.ok ? (r.raison || 'fait') : r.raison })); };
  const ajouterPhotos = (l) => setPhotos((p) => [...p, ...l.map((b, i) => ({ cle: 'n' + Date.now() + i, blob: b, url: urlDe(b) }))].slice(0, PHOTOS_MAX.vinted));

  // ── « PUBLIER SUR 2 SITES » ────────────────────────────────────────────────────────────────────────────────────────
  const ecrirePub = (patch) => { const f = ficheDe(); if (!f) return; const p = { ...(f.atelierPub || {}), ...patch, at: new Date().toISOString() }; M.modifierArticleEnAttente(f.id, { atelierPub: p }); maj(); };
  // L'article VRM : celui ouvert, sinon créé UNE fois (son N°) — un second toucher reprend le même (`refFicheId`).
  const assurerFiche = async () => {
    if (ficheDe()) {
      // (27 déc., audit) Les photos ajoutées ICI à un article déjà créé entrent dans SON dossier AVANT l'envoi (elles s'affichaient, puis ne
      // partaient nulle part) ; pas écrites ⇒ rien ne part, c'est dit.
      const neuves = photos.filter((p) => !p.deja); if (!neuves.length) return ficheDe();
      const f0 = ficheDe(); let r = null;
      try { const [{ enregistrerPhotosExistant }, { preparerPhoto }] = await Promise.all([import('../enAttente/photosExistant.js'), import('../enAttente/photos.js')]);
        const ids = photos.filter((p) => p.deja && p.id).map((p) => p.id); const plus = [];
        for (const p of neuves) { const x = await preparerPhoto(p.blob); if (!x) return { erreur: 'photos' }; plus.push({ img: x.img, empreinte: x.empreinte }); }
        r = await enregistrerPhotosExistant(M, f0, { connues: ids, voulues: [...ids.map((id) => ({ id })), ...plus] }); } catch (_) { r = null; }
      if (!r || !r.ok) return { erreur: 'photos' };
      setPhotos((l) => l.map((p) => ({ ...p, deja: true })));
      return ficheDe() || { ...f0, ...(r.patch || {}) };
    }
    if (typeof M.creerArticleEnAttente !== 'function') return null;
    const imgs = [];
    for (const p of photos) { if (p.deja && typeof p.blob === 'string') { imgs.push(p.blob); continue; } const d = await blobEnDataUrl(p.blob); if (d) imgs.push(d); }
    const v = F.vinted;
    const r = await M.creerArticleEnAttente({ titre: v.titre, marque: v.marque, description: v.description, prix: v.prix, site: '', compte: '', photos: imgs, empreintes: [], marquer: marqueVoulueIci(M), photosDe: () => null });   // (1er janv. 2027) SON réglage « Marquer mes photos » : ce chemin l'oubliait
    if (!r || !r.ok || !r.fiche) return null;
    refFicheId.current = String(r.fiche.id);
    return ficheDe() || r.fiche;
  };
  const lancerEbay = async (fraisOk = null) => {
    if (!garde.prendre('ebay')) return;
    try {
      const f = ficheDe(); if (!f) return;
      const e0 = { etat: 'cours', etape: 'photos', at: Date.now() }; setEbay(e0); ecrirePub({ ebay: e0 });
      const cat = F.ebay.categorie ? { id: F.ebay.categorie.id, nom: F.ebay.categorie.nom } : null;
      const aspects = Object.fromEntries(Object.entries(F.ebay.aspects || {}).filter(([, v]) => String(v || '').trim()));
      let x = null; try { const m = typeof M.preparerEbayEnAttente === 'function' ? M : await import('../enAttente/sites.js');
        x = await m.preparerEbayEnAttente(M, ficheDe(), { categorie: cat, aspects, titre: F.ebay.titre, prix: Number(String(F.ebay.prix).replace(',', '.')), etatEbay: F.ebay.etat }); } catch (_) { x = null; }
      let e;
      if (!x || !x.ok) e = { etat: 'refus', err: (x && (x.detail || x.raison)) || '' };
      else if (Array.isArray(x.manque) && x.manque.length) e = { etat: 'manque', err: x.manque.join(', ') };
      else {
        M.modifierArticleEnAttente(f.id, { ebay: { brouillonId: x.brouillonId, at: new Date().toISOString() } });
        setEbay({ etat: 'cours', etape: 'envoi', at: Date.now() });
        let r = null; try { const pub2 = typeof M.publierBrouillonEbayMaintenant === 'function' ? M.publierBrouillonEbayMaintenant : (await import('../ecrans/Ebay.jsx')).publierBrouillonEbayMaintenant; r = await pub2(x.brouillonId, { compte: uid.ebay, fraisOk, ...(quandE.prog && heureE != null ? { heure: heureE } : {}) }); } catch (_) { r = null; }
        e = !r ? { etat: 'incertain' } : r.etat === 'programmee' ? { etat: 'programmee', itemId: r.itemId, ms: r.ms, brouillonId: x.brouillonId } : r.etat === 'prevue' ? { etat: 'prevue', ms: r.ms, chemin: r.chemin, brouillonId: x.brouillonId } : r.etat === 'en-ligne' ? { etat: 'en-ligne', itemId: r.itemId } : r.etat === 'frais' ? { etat: 'frais', fees: r.fees } : r.etat === 'manque' ? { etat: 'manque', err: r.err } : r.etat === 'incertain' ? { etat: 'incertain' } : { etat: 'refus', err: r.err || '' };
      }
      setEbay(e); ecrirePub({ ebay: e });
    } finally { garde.rendre('ebay'); }
  };
  const envoyerVinted = async (enFile) => {
    if (!garde.prendre('vinted')) return { ok: false, raison: 'deja' };
    try {
      const f = ficheDe(); if (!f) return { ok: false, raison: 'fiche' };
      let t = taches; if (t === undefined) { t = await lireFileAussi(M); }
      const dem = demandesFile({ fiche: f, choix: { vinted: uid.vinted }, taches: t || {}, cle, attendre: enFile ? { vinted: true } : {} });
      if (!dem.length) return { ok: true, n: 0 };
      const r = await mettreEnFileAussi(M, dem);
      relireFile();
      return r && r.ok ? { ok: true, n: dem.length } : { ok: false, raison: (r && r.raison) || 'ecriture', detail: r && r.detail };
    } finally { garde.rendre('vinted'); }
  };
  const publier = async () => {
    if (envoi || !garde.prendre('publier')) return;
    setEnvoi(true); setDit('');
    try {
      const partent = lib.sites;
      if (!partent.length) { setDit(tr('p2.rienNePart')); return; }
      for (const s of partent) { const g = gardeDe(s); if (g && g.bloque) { setDit(tr('p2.prixBloque', { site: NOMS[s] })); setEtape(3); return; } if (g && g.aConfirmer) { setConfirmeC((c) => ({ ...c, [s]: centimes(F[s].prix) })); setDit(tr('p2.prixSous', { site: NOMS[s], pl: eur(g.plancherC) })); setEtape(3); return; } }
      const f = await assurerFiche();
      if (f && f.erreur) { setDit(tr('na.photosPasEcrites')); setEtape(0); return; }
      if (!f) { setDit(tr('p2.pasCree')); return; }
      M.modifierArticleEnAttente(f.id, ficheDepuisForm(F, f));
      // SES réponses aux caractéristiques d'eBay servent aux articles suivants de la même catégorie.
      if (partent.includes('ebay')) { const l = [...aspTouches.current].map((nom) => ({ nom, valeur: (F.ebay.aspects || {})[nom] })).filter((x) => String(x.valeur || '').trim()); if (l.length) retenirAspectsEbay(M, { categorie: catId, reponses: l, faits: faitsV(F.vinted) }); }
      const resume = Object.fromEntries(SITES_DEUX.map((s) => [s, plans[s].quoi]));
      ecrirePub({ sites: Object.fromEntries(partent.map((s) => [s, { compte: uid[s] }])), lance: true, deux: { plans: resume, at: Date.now(), depuis: (depart && depart.depuis) || '' } });
      // Chaque site pour lui-même : un refus d'un côté n'arrête jamais l'autre.
      const [rv] = await Promise.allSettled([
        partent.includes('vinted') ? envoyerVinted(plans.vinted.quoi === 'file') : Promise.resolve(null),
        partent.includes('ebay') && !deja.ebay ? lancerEbay() : Promise.resolve(null),
      ]);
      const v = rv && rv.status === 'fulfilled' ? rv.value : { ok: false, raison: 'ecriture' };
      if (partent.includes('vinted') && v && !v.ok) ecrirePub({ vintedErr: errFile(v) });
      try { window.dispatchEvent(new CustomEvent(EVT_PUBLICATION_LANCEE, { detail: { ficheId: f.id, numero: String(f.numero || ''), sites: resume, depuis: (depart && depart.depuis) || '', sourceRect: (depart && depart.sourceRect) || null } })); } catch (_) {}
      setVue('suivi');
    } finally { setEnvoi(false); garde.rendre('publier'); }
  };

  // ── LE RENDU ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const nomEtape = ETAPES_DEUX[etape];
  const sitesVus = SITES_DEUX.filter((s) => choix[s]);
  // L'aperçu final montre les DEUX annonces l'une sous l'autre au téléphone (« voir le côté Vinted, le côté eBay »), sans onglets.
  const toutVoir = large || nomEtape === 'apercu';
  const montres = toutVoir ? sitesVus : sitesVus.filter((s) => s === (sitesVus.includes(onglet) ? onglet : sitesVus[0]));
  const manqueSur = (site, champ) => manques[site].some((m) => m.champ === champ || (champ === 'couleur' && m.champ === 'couleurs'));
  const deDit = (vers, champ) => aussiDit[vers + champ] || '';

  const colonne = (site) => {
    const v = F[site];
    const autre = site === 'vinted' ? 'ebay' : 'vinted';
    const peutAussi = choix[autre];
    const corps = [];
    if (nomEtape === 'titre') {
      corps.push(<ChampP2 key="t" id={site + '-titre'} libelle={tr('p2.titre')} valeur={v.titre} onChange={(x) => changer(site, 'titre', x)} max={site === 'ebay' ? TITRE_MAX_EBAY : 0} lignes={large ? 2 : 3} requis manque={manqueSur(site, 'titre') || manqueSur(site, 'titreLong')}
        aussi={peutAussi ? <Aussi vers={autre} onClick={() => aussi('titre', autre)} dit={deDit(autre, 'titre')}/> : null}/>);
      if (site === 'vinted') corps.push(<ChampP2 key="d" id="vinted-description" libelle={tr('p2.description')} valeur={v.description} onChange={(x) => changer('vinted', 'description', x)} multi requis manque={manqueSur('vinted', 'description')}/>);
      else corps.push(<p key="d" className="p2-note" data-p2-note="description">{tr('p2.descriptionEbay')}</p>);
    }
    if (nomEtape === 'specificites' && site === 'vinted') {
      corps.push(<ChampP2 key="c" id="vinted-categorie" libelle={tr('p2.categorie')} valeur={v.categorie} onChange={(x) => changer('vinted', 'categorie', x)} requis manque={manqueSur('vinted', 'categorie')}/>);
      corps.push(<ChampP2 key="m" id="vinted-marque" libelle={tr('p2.marque')} valeur={v.marque} onChange={(x) => changer('vinted', 'marque', x)} requis manque={manqueSur('vinted', 'marque')} aussi={peutAussi ? <Aussi vers="ebay" onClick={() => aussi('marque', 'ebay')} dit={deDit('ebay', 'marque')}/> : null}/>);
      corps.push(<ChampP2 key="ta" id="vinted-taille" libelle={tr('p2.taille')} valeur={v.taille} onChange={(x) => changer('vinted', 'taille', x)} requis manque={manqueSur('vinted', 'taille')} aussi={peutAussi ? <Aussi vers="ebay" onClick={() => aussi('taille', 'ebay')} dit={deDit('ebay', 'taille')}/> : null}/>);
      corps.push(<ChampP2 key="e" id="vinted-etat" libelle={tr('p2.etat')} valeur={v.etat} liste={ETATS_DEPOT} onChange={(x) => changer('vinted', 'etat', x)} requis manque={manqueSur('vinted', 'etat')} aussi={peutAussi ? <Aussi vers="ebay" onClick={() => aussi('etat', 'ebay')} dit={deDit('ebay', 'etat')}/> : null}/>);
      corps.push(<ChampP2 key="co" id="vinted-couleur" libelle={tr('p2.couleur')} valeur={v.couleur} liste={COULEURS} onChange={(x) => changer('vinted', 'couleur', x)} requis manque={manqueSur('vinted', 'couleur')} aussi={peutAussi ? <Aussi vers="ebay" onClick={() => aussi('couleur', 'ebay')} dit={deDit('ebay', 'couleur')}/> : null}/>);
      corps.push(<ChampP2 key="cl" id="vinted-colis" libelle={tr('p2.colis')} valeur={v.colis} liste={Object.keys(COLIS_DEPOT).map((k) => ({ v: k, l: tr('p2.colis.' + k) }))} onChange={(x) => changer('vinted', 'colis', x)} requis manque={manqueSur('vinted', 'colis')}/>);
    }
    if (nomEtape === 'specificites' && site === 'ebay') {
      corps.push(
        <div key="c" className="p2-champ" data-p2-champ="ebay-categorie" data-p2-manque={manqueSur('ebay', 'categorieEbay') ? '1' : undefined}>
          <span className="p2-lib"><span>{tr('p2.categorieEbay')}</span><span className="p2-requis" aria-label={tr('p2.requis')}>•</span></span>
          <ChoixCategorieEbay M={M} catalogId={catVinted} chemin={F.vinted.categorie} titre={titreCats} valeur={F.ebay.categorie} onChoisir={poserCatE} montrerDepart={!choix.vinted}/>
        </div>);
      corps.push(<ChampP2 key="e" id="ebay-etat" libelle={tr('p2.etatEbay')} valeur={v.etat} liste={etatsE ? etatsE.map((x) => ({ v: x.id, l: x.label })) : ETATS_EBAY.map((x) => ({ v: x.id, l: tr('p2.etatEbay.' + x.cle) }))} onChange={(x) => changer('ebay', 'etat', x)} requis manque={manqueSur('ebay', 'etatEbay')}
        aussi={peutAussi ? <Aussi vers="vinted" onClick={() => aussi('etat', 'vinted')} dit={deDit('vinted', 'etat')}/> : null}/>);
      if (catId && champsE === undefined) corps.push(<p key="al" className="p2-note" aria-busy="true">{tr('p2.aspectsLecture')}</p>);
      if (catId && champsE === null) corps.push(<p key="ap" className="p2-note" data-p2-aspects="passu">{tr('p2.aspectsPasLus')}</p>);
      if (Array.isArray(champsE)) for (const c of champsE.filter((x) => x.requis).slice(0, 12)) {
        const val = (v.aspects || {})[c.nom] || '';
        corps.push(<ChampP2 key={'a' + c.nom} id={'ebay-a-' + c.nom.replace(/[^\w]/g, '')} attrs={{ 'data-p2-aspect': c.nom }} libelle={c.nom} valeur={val} requis manque={!String(val).trim()}
          liste={c.mode === 'SELECTION_ONLY' && c.valeurs.length ? c.valeurs.slice(0, 200) : null} onChange={(x) => changerAspect(c.nom, x)}/>);
      }
    }
    if (nomEtape === 'prix') {
      const g = gardeDe(site);
      corps.push(<ChampP2 key="p" id={site + '-prix'} libelle={tr('p2.prix')} valeur={v.prix} inputMode="decimal" onChange={(x) => { changer(site, 'prix', x); setConfirmeC((c) => ({ ...c, [site]: null })); }} requis manque={manqueSur(site, 'prix')}
        aussi={peutAussi ? <Aussi vers={autre} onClick={() => aussi('prix', autre)} dit={deDit(autre, 'prix')}/> : null}/>);
      if (g && g.aConfirmer) corps.push(<div key="g" className="p2-garde" data-p2-garde={site}><span>{tr('p2.sousPlancher', { pl: eur(g.plancherC) })}</span>
        <button type="button" className="p2-aussi" onClick={() => setConfirmeC((c) => ({ ...c, [site]: centimes(v.prix) }))} data-p2-confirmer-prix={site}>{tr('p2.confirmerPrix')}</button></div>);
      if (site === 'ebay') corps.push(<p key="l" className="p2-note" data-p2-livraison="ebay" data-p2-gratuite={String(LIVRAISON_EBAY.gratuite)}>{tr('p2.livraisonEbay')}</p>);
    }
    if (nomEtape === 'apercu') corps.push(<React.Fragment key="ap">{Apercu({ site })}</React.Fragment>);
    if (nomEtape === 'apercu' && site === 'ebay' && plans.ebay && plans.ebay.quoi === 'maintenant') corps.push(<React.Fragment key="q">{QuandEbay()}</React.Fragment>);
    return corps;
  };

  // (23 déc.) « Maintenant » / « Programmer » pour eBay : deux touches, puis la date et l'heure (Paris) ; une phrase dit qui publie.
  function QuandEbay() {
    const min = saisieParisDepuisMs(Date.now() + MIN_MS + 60e3);
    const ht = heureE != null ? texteHeure(heureE) : null;
    const phrase = !quandE.prog ? '' : heureE == null ? tr('p2.quand.choisis') : jugeE && jugeE.refus ? tr('p2.quand.' + (jugeE.refus === 'trop-tot' ? 'tropTot' : 'passe'))
      : jugeE && jugeE.chemin === 'plus-tard' ? tr('p2.quand.plusTard', { jour: ht.jour, heure: ht.heure }) : tr('p2.quand.ebay', { jour: ht.jour, heure: ht.heure });
    return (
      <div className="p2-quand" data-p2-quand={quandE.prog ? 'programmer' : 'maintenant'} role="group" aria-label={tr('p2.quand.titre')}>
        <span className="p2-quand-titre">{tr('p2.quand.titre')}</span>
        <div className="p2-quand-choix">
          <button type="button" className="p2-quand-btn" aria-pressed={!quandE.prog} data-p2-quand-btn="maintenant" onClick={() => setQuandE((q) => ({ ...q, prog: false }))}><Glyphe nom="eclair" taille={16}/>{tr('p2.quand.maintenant')}</button>
          <button type="button" className="p2-quand-btn" aria-pressed={quandE.prog} data-p2-quand-btn="programmer" onClick={() => setQuandE((q) => ({ prog: true, saisie: q.saisie || saisieParisDepuisMs(Date.now() + 3600e3 - ((Date.now() + 3600e3) % 900e3)) }))}><Glyphe nom="calendar" taille={16}/>{tr('p2.quand.programmer')}</button>
        </div>
        {quandE.prog ? <label className="p2-quand-heure"><span className="p2-sr">{tr('p2.quand.heure')}</span>
          <input type="datetime-local" value={quandE.saisie} min={min} step={900} onChange={(ev) => setQuandE({ prog: true, saisie: ev.target.value })} data-p2-quand-saisie=""/></label> : null}
        {phrase ? <p className="p2-note" data-p2-quand-dit={jugeE && jugeE.refus ? 'refus' : jugeE ? jugeE.chemin : ''}>{phrase}</p> : null}
      </div>
    );
  }
  function Apercu({ site }) {
    const v = F[site];
    const pl = plans[site];
    const m = manques[site];
    const couv = photos[0] && photos[0].url;
    const lignes = site === 'vinted'
      ? [[tr('p2.categorie'), v.categorie], [tr('p2.marque'), v.marque], [tr('p2.taille'), v.taille], [tr('p2.etat'), v.etat], [tr('p2.couleur'), v.couleur], [tr('p2.colis'), v.colis ? tr('p2.colis.' + v.colis) : '']]
      : [[tr('p2.categorieEbay'), v.categorie && v.categorie.nom + (v.categorie.aVerifier ? ' · ' + tr('cve.aVerifier') : '')], [tr('p2.etatEbay'), ((etatsE || []).find((x) => x.id === v.etat) || {}).label || ((ETATS_EBAY.find((x) => x.id === v.etat) || {}).cle ? tr('p2.etatEbay.' + ETATS_EBAY.find((x) => x.id === v.etat).cle) : '')],
        ...Object.entries(v.aspects || {}).filter(([, x]) => String(x || '').trim()).slice(0, 6), [tr('p2.livraison'), tr('p2.livraisonCourt')]];
    return (
      <article className="p2-apercu" data-p2-apercu={site} data-p2-plan={pl.quoi}>
        <div className="p2-apercu-photo">{couv ? <img src={couv} alt="" loading="lazy" decoding="async"/> : <Glyphe nom="image" taille={28}/>}
          {nPhotos > 1 ? <span className="p2-apercu-n">{site === 'ebay' ? Math.min(nPhotos, PHOTOS_MAX.ebay) : nPhotos}</span> : null}</div>
        <div className="p2-apercu-corps">
          <h4 className="p2-apercu-titre">{v.titre || '—'}</h4>
          <p className="p2-apercu-prix">{Number.isInteger(centimes(v.prix)) ? eur(centimes(v.prix)) : '—'}</p>
          <dl className="p2-apercu-dl">{lignes.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x || '—'}</dd></div>)}</dl>
          {toutVoir ? null : <PlanLigne site={site}/>}
          {m.length ? <ul className="p2-manque" data-p2-manque-liste={site}>{m.map((x) => <li key={x.champ + (x.nom || '')}>
            <button type="button" className="p2-aussi" onClick={() => { setEtape(ETAPES_DEUX.indexOf(x.etape)); if (!large) setOnglet(site); }} data-p2-completer={x.champ}>{x.champ === 'aspect' ? x.nom : tr('p2.champ.' + x.champ)}</button></li>)}</ul> : null}
        </div>
      </article>
    );
  }
  function PlanLigne({ site }) {
    const pl = plans[site];
    const ton = pl.quoi === 'maintenant' ? 'ok' : pl.quoi === 'file' ? 'attente' : pl.quoi === 'bloque' ? 'geste' : 'neutre';
    const raison = pl.quoi === 'porte' && pl.raison ? tr('agir.raison.' + pl.raison, { compte: uid[site], site: NOMS[site] }) : '';
    // (1er janv. 2027) Ce qui manque est NOMMÉ : « Il manque des champs » au-dessus de champs tous remplis ne disait pas que c'était le prix,
    // à l'étape d'après. Sur l'aperçu, la liste qui se touche est juste dessous : la ligne y reste courte.
    const noms = pl.quoi === 'bloque' && nomEtape !== 'apercu' ? [...new Set((pl.manque || []).map((x) => (x.champ === 'aspect' ? x.nom : tr('p2.champ.' + x.champ))).filter(Boolean))] : [];
    if (noms.length) return <p className="p2-plan" data-p2-plan-ligne={site} data-p2-plan-noms={noms.length} data-n-ton={ton}><span className="p2-point" aria-hidden="true"/>{tr('p2.plan.aRemplir', { liste: noms.slice(0, 2).join(', ') + (noms.length > 2 ? ' +' + (noms.length - 2) : '') })}</p>;
    return <p className="p2-plan" data-p2-plan-ligne={site} data-n-ton={ton}><span className="p2-point" aria-hidden="true"/>{tr('p2.plan.' + pl.quoi + (pl.quoi === 'file' && site === 'vinted' ? '' : ''))}{raison ? <small> · {raison}</small> : null}</p>;
  }

  // ── LE SUIVI, SITE PAR SITE ─────────────────────────────────────────────────────────────────────────────────────────
  const suivi = (site) => {
    const p = (fiche && fiche.atelierPub) || {};
    const lance = p.deux && p.deux.plans ? p.deux.plans[site] : null;
    const plA = lance ? { quoi: lance } : plans[site];
    const e = site === 'ebay' ? etatSite('ebay', { enLigne: !!vu.ebay, ebay }) : etatSite('vinted', { enLigne: !!vu.vinted, tache: tacheDe(), plusTard: !verdict('vinted').ok });
    const mot = (site === 'vinted' && p.vintedErr && !tacheDe()) ? 'refus' : motCote(plA, e);
    // (1er janv. 2027) Site fermé, hors de son offre ou pas possible maintenant : VRM n'a RIEN envoyé. L'écran disait « eBay a refusé » d'un
    // site à qui rien n'avait été demandé.
    const pasParti = mot === 'refus' && ['ferme', 'verrou', 'porte'].includes(plA.quoi);
    const lien = mot === 'enligne' ? lienAnnonce(site, { tache: tacheDe(), ebay, fiche, marcheEbay: (typeof M.marcheEbayDeRef === 'function' && M.marcheEbayDeRef(uid.ebay)) || null }) : '';
    const motif = site === 'ebay' && ebay && ebay.err ? String(ebay.err).slice(0, 160) : site === 'vinted' && tacheDe() && tacheDe().code ? tr('p2.motif.' + (['vendue', 'brouillon-arret'].includes(tacheDe().code) ? tacheDe().code : 'arrete')) : site === 'vinted' && p.vintedErr ? phraseRefusFile({ raison: String(p.vintedErr).split(':')[0], detail: String(p.vintedErr).split(':')[1] }, tr('p2.motif.ecriture')) : '';
    if (site === 'ebay' && ebay && (ebay.etat === 'programmee' || ebay.etat === 'prevue')) return <React.Fragment key={site}>{SuiviHeureEbay()}</React.Fragment>;
    return (
      <section className="p2-suivi" data-p2-suivi={site} data-p2-mot={mot} data-p2-code={e.code || ''} key={site}>
        <header className="p2-suivi-tete"><LogoSite site={site} taille={22} nom={NOMS[site]}/><b>{NOMS[site]}</b><span className="p2-mot" data-n-ton={mot === 'enligne' ? 'ok' : mot === 'refus' ? 'geste' : mot === 'file' ? 'attente' : 'neutre'}>{tr(pasParti ? (plA.quoi === 'porte' ? 'p2.mot.attente' : 'p2.plan.' + plA.quoi) : 'p2.mot.' + mot)}</span></header>
        <p className="p2-suivi-dit" data-p2-pas-parti={pasParti ? plA.quoi : undefined}>{pasParti ? tr('p2.suivi.rien', { site: NOMS[site] }) : tr('p2.suivi.' + site + '.' + mot + (site === 'vinted' && mot === 'file' ? (e.code === 'plustard' || e.code === 'accord' ? (estIOS() ? 'Tel' : '') : 'Ok') : ''))}</p>
        {motif && (mot === 'refus' || mot === 'geste') ? <p className="p2-motif" data-p2-motif={site}>{motif}</p> : null}
        <div className="p2-suivi-gestes">
          {lien ? <a className="p2-aussi" href={lien} target="_blank" rel="noopener noreferrer" data-p2-voir={site}>{tr('p2.voir')}</a> : null}
          {site === 'ebay' && e.geste === 'frais' ? <button type="button" className="p2-aussi" onClick={() => lancerEbay(e.frais)} data-p2-frais={String(e.frais)}>{tr('p2.accepterFrais', { f: eur(Math.round((e.frais || 0) * 100)) })}</button> : null}
          {site === 'ebay' && (e.geste === 'verifier' || mot === 'refus') && plA.quoi !== 'ferme' && plA.quoi !== 'verrou' ? <button type="button" className="p2-aussi" onClick={() => lancerEbay()} data-p2-reessayer="ebay">{tr(e.geste === 'verifier' ? 'p2.verifier' : 'p2.reessayer')}</button> : null}
          {site === 'ebay' && e.code === 'manque' ? <button type="button" className="p2-aussi" onClick={() => { setVue('form'); setEtape(2); setOnglet('ebay'); }} data-p2-completer-suivi="ebay">{tr('p2.completer')}</button> : null}
          {/* (27 déc., audit) Une tâche ARRÊTÉE n'avait aucun geste ; un nouvel échec se dit. (Un brouillon resté chez Vinted ne se relance pas : il y en aurait deux.) */}
          {site === 'vinted' && mot === 'refus' && (p.vintedErr || e.geste === 'remettre') && !(tacheDe() && tacheDe().code === 'vendue') ? <>
            <button type="button" className="p2-aussi" onClick={async () => { setDit(''); const r = await envoyerVinted(!verdict('vinted').ok); ecrirePub({ vintedErr: r.ok ? '' : errFile(r) }); if (!r.ok || !r.n) setDit(phraseRefusFile(r, tr('p2.vintedEncorePas'))); }} data-p2-reessayer="vinted">{tr('p2.reessayer')}</button>
            <button type="button" className="p2-aussi" onClick={() => { setVue('form'); setEtape(2); setOnglet('vinted'); }} data-p2-completer-suivi="vinted">{tr('p2.corriger')}</button></> : null}
          {plA.quoi === 'bloque' ? <button type="button" className="p2-aussi" onClick={() => { setVue('form'); setEtape(4); }} data-p2-completer-suivi={site}>{tr('p2.completer')}</button> : null}
        </div>
      </section>
    );
  };

  // (23 déc.) « Programmée · 28 déc. 19:00 » (eBay la met en ligne) ou « Prévue · vers 19:00 » (VRM la publie) : Modifier, Annuler,
  // et pour une prévue « Publier maintenant ». Chaque geste sur SON toucher ; une réponse muette d'eBay est dite, jamais « fait ».
  function SuiviHeureEbay() {
    const ht = texteHeure(ebay.ms) || { jour: '', heure: '' };
    const prog = ebay.etat === 'programmee';
    const E = async () => (await import('../ecrans/Ebay.jsx'));
    const fin = (e) => { setEbay(e); ecrirePub({ ebay: e }); };
    const annuler = async () => { setOccupe(true); setMsg(''); const r = await (await E()).annulerHeureEbay(ebay.brouillonId).catch(() => null); setOccupe(false);
      if (r && r.ok) fin({ etat: 'attente', at: Date.now() }); else setMsg(r && r.incertain ? tr('p2.heure.muet') : tr('p2.heure.refus', { raison: (r && r.err) || '' })); };
    const changer = async () => { const ms = msDepuisSaisieParis(modif); const j = cheminProgrammation({ ms: ms == null ? NaN : ms, site: '' });
      if (ms == null || j.refus) { setMsg(tr('p2.quand.' + (j.refus === 'trop-tot' ? 'tropTot' : j.refus === 'passe' ? 'passe' : 'choisis'))); return; }
      setOccupe(true); setMsg(''); const r = await (await E()).changerHeureEbay(ebay.brouillonId, ms).catch(() => null); setOccupe(false);
      if (r && r.ok) { setModif(null); fin({ ...ebay, etat: r.etat || ebay.etat, ms, ...(r.itemId ? { itemId: r.itemId } : {}) }); } else setMsg(r && r.incertain ? tr('p2.heure.muet') : tr('p2.heure.refus', { raison: (r && r.err) || '' })); };
    const maintenant = async () => { setOccupe(true); setMsg(''); const a = await (await E()).annulerHeureEbay(ebay.brouillonId).catch(() => null);
      if (!(a && a.ok)) { setOccupe(false); setMsg(tr('p2.heure.refus', { raison: (a && a.err) || '' })); return; }
      setQuandE({ prog: false, saisie: '' }); setOccupe(false); lancerEbay(); };
    return (
      <section className="p2-suivi" data-p2-suivi="ebay" data-p2-mot={ebay.etat} data-p2-heure={String(ebay.ms || '')}>
        <header className="p2-suivi-tete"><LogoSite site="ebay" taille={22} nom={NOMS.ebay}/><b>{NOMS.ebay}</b><span className="p2-mot" data-n-ton="attente">{tr(prog ? 'p2.mot.programmee' : 'p2.mot.prevue')}</span></header>
        <p className="p2-suivi-dit"><b>{prog ? tr('p2.heure.prog', { jour: ht.jour, heure: ht.heure }) : tr('p2.heure.prevue', { jour: ht.jour, heure: ht.heure })}</b></p>
        <p className="p2-note">{tr(prog ? 'p2.heure.progQui' : 'p2.heure.prevueQui')}</p>
        {modif != null ? <div className="p2-quand-heure"><input type="datetime-local" value={modif} min={saisieParisDepuisMs(Date.now() + MIN_MS + 60e3)} max={prog ? saisieParisDepuisMs(Date.now() + MAX_MS) : undefined} step={900} onChange={(ev) => setModif(ev.target.value)} data-p2-heure-saisie=""/>
          <button type="button" className="p2-aussi" disabled={occupe} onClick={changer} data-p2-heure-valider="">{tr('p2.heure.valider')}</button></div> : null}
        {msg ? <p className="p2-motif" role="alert" data-p2-heure-msg="">{msg}</p> : null}
        <div className="p2-suivi-gestes">
          {modif == null ? <button type="button" className="p2-aussi" disabled={occupe} onClick={() => setModif(saisieParisDepuisMs(ebay.ms))} data-p2-heure-modifier=""><Glyphe nom="calendar" taille={14}/>{tr('p2.heure.modifier')}</button> : null}
          {!prog ? <button type="button" className="p2-aussi" disabled={occupe} onClick={maintenant} data-p2-heure-maintenant=""><Glyphe nom="eclair" taille={14}/>{tr('p2.heure.maintenant')}</button> : null}
          <button type="button" className="p2-aussi" disabled={occupe} onClick={annuler} data-p2-heure-annuler=""><Glyphe nom="close" taille={14}/>{tr('p2.heure.annuler')}</button>
        </div>
      </section>
    );
  }
  const titreFeuille = tr('p2.titreFeuille');
  if (vue === 'suivi' && fiche) {
    const lances = Object.keys(((fiche.atelierPub || {}).deux || {}).plans || {}).filter((s) => ((fiche.atelierPub.deux.plans[s]) || 'non') !== 'non');
    return (
      <Feuille ouverte={ouverte} onFermer={onFermer} titre={titreFeuille} detente="pleine" className="p2-feuille" attrs={{ 'data-p2': 'suivi', 'data-p2-depuis': (depart && depart.depuis) || '', 'data-p2-numero': String(fiche.numero || '') }}
        pied={<Bouton variante="plein" large onClick={onFermer} attrs={{ 'data-p2-terminer': '' }}>{tr('p2.terminer')}</Bouton>}>
        <div className="p2-entete"><span className="p2-plaque">N° {fiche.numero}</span><span className="p2-sous">{tr('p2.suiviSous')}</span></div>
        <div className={'p2-grille' + (large ? ' is-large' : '')} data-p2-colonnes={large ? '2' : '1'}>{(lances.length ? lances : SITES_DEUX).map(suivi)}</div>
        {dit ? <p className="p2-motif" role="alert" data-p2-suivi-dit="">{dit}</p> : null}
      </Feuille>
    );
  }

  const dernier = etape === ETAPES_DEUX.length - 1;
  const pied = (
    <div className="p2-pied">
      {etape > 0 ? <button type="button" className="p2-retour" onClick={() => setEtape((x) => Math.max(0, x - 1))} data-p2-retour="">{tr('p2.retour')}</button> : <span/>}
      {dernier
        ? <Bouton variante="plein" chargement={envoi} indisponible={!lib.sites.length || (lib.sites.includes('ebay') && !heureOkE)} raison={!lib.sites.length ? tr('p2.rienNePart') : !heureOkE ? tr('p2.quand.choisis') : ''} onClick={publier} attrs={{ 'data-p2-publier': lib.cle, 'data-p2-sites': lib.sites.join(',') }}>{tr('p2.publier.' + lib.cle)}</Bouton>
        : <Bouton variante="plein" onClick={() => setEtape((x) => Math.min(ETAPES_DEUX.length - 1, x + 1))} indisponible={etape === 0 && !nPhotos} raison={etape === 0 && !nPhotos ? tr('p2.photosDabord') : ''} attrs={{ 'data-p2-suivant': nomEtape }}>{tr('p2.continuer')}</Bouton>}
    </div>
  );
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titreFeuille} detente="pleine" className="p2-feuille" pied={pied}
      attrs={{ 'data-p2': 'form', 'data-p2-etape': nomEtape, 'data-p2-depuis': (depart && depart.depuis) || '', 'data-p2-large': large ? '1' : '0' }}>
      <div className="p2-entete">
        <ol className="p2-etapes" aria-label={tr('p2.etapes')}>{ETAPES_DEUX.map((k, i) => <li key={k} data-p2-pas={k} data-etat={i < etape ? 'fait' : i === etape ? 'cours' : 'attente'} aria-current={i === etape ? 'step' : undefined}>
          <button type="button" onClick={() => setEtape(i)} disabled={i > 0 && !nPhotos && !fiche}>{tr('p2.etape.' + k)}</button></li>)}</ol>
        <div className="p2-sites" role="group" aria-label={tr('p2.ouPublier')}>
          {SITES_DEUX.map((s) => { const pl = plans[s]; const ferme = !ouvert(s); const vr = verrou(s);
            return <label key={s} className="p2-site" data-p2-case={s} data-p2-ferme={ferme ? '1' : undefined} data-p2-verrou={vr || undefined}>
              <input type="checkbox" checked={!!choix[s] && !ferme && !vr} disabled={ferme || !!vr} onChange={(e) => setChoix((c) => ({ ...c, [s]: e.target.checked }))}/>
              <LogoSite site={s} taille={18} nom={NOMS[s]}/><span>{NOMS[s]}</span>
              {ferme ? <small className="p2-bientot">{tr('p2.bientot')}</small> : vr ? <small className="p2-bientot">{tr('p2.horsOffre')}</small> : choix[s] && pl.quoi === 'file' ? <small className="p2-bientot">{tr('p2.enAttenteCourt')}</small> : null}
            </label>; })}
        </div>
        {etape === 0 ? <BientotLigne/> : null}
      </div>
      {nomEtape === 'photos' ? (
        <div className="p2-photos" data-p2-photos={nPhotos}>
          {nPhotos ? <div className="p2-bande">{photos.map((p, i) => <figure key={p.cle} className="p2-vign"><img src={p.url} alt="" loading="lazy" decoding="async"/>
            {i === 0 ? <figcaption>{tr('p2.couverture')}</figcaption> : null}
            {!p.deja ? <button type="button" className="p2-retirer" aria-label={tr('p2.retirerPhoto')} onClick={() => setPhotos((l) => l.filter((x) => x.cle !== p.cle))}><Glyphe nom="close" taille={14}/></button> : null}</figure>)}</div> : null}
          {nPhotos < PHOTOS_MAX.vinted ? <SourcesPhotos M={M} site={choix.ebay && !choix.vinted ? 'ebay' : 'vinted'} avecVrm={!fiche} onPhotos={(l) => ajouterPhotos(l)}
            onArticle={(f2, blobs) => { refFicheId.current = String(f2.id); setF(formDepuisFiche(f2)); setPhotos((blobs || []).map((b, i) => ({ cle: 'a' + i, blob: b, url: urlDe(b), deja: true, id: (b && b.vrmPhoto) || '' }))); }}/> : null}
          {choix.ebay && nPhotos > PHOTOS_MAX.ebay ? <p className="p2-note" data-p2-note="ebay12">{tr('p2.ebay12', { n: PHOTOS_MAX.ebay })}</p> : null}
        </div>
      ) : (
        <>
          {!toutVoir && sitesVus.length > 1 ? (
            <div className="p2-onglets" role="tablist" aria-label={tr('p2.ouPublier')}>
              {sitesVus.map((s) => { const n = manques[s].filter((m) => m.etape === nomEtape || nomEtape === 'apercu').length;
                return <button key={s} type="button" role="tab" aria-selected={s === (sitesVus.includes(onglet) ? onglet : sitesVus[0])} className="p2-onglet" data-p2-onglet={s} onClick={() => setOnglet(s)}>
                  <LogoSite site={s} taille={16} nom=""/><span>{NOMS[s]}</span>{n ? <span className="p2-onglet-n" data-p2-onglet-manque={n}>{n}</span> : <span className="p2-onglet-ok" aria-hidden="true"><Glyphe nom="check" taille={12}/></span>}</button>; })}
            </div>
          ) : null}
          {!sitesVus.length ? <p className="p2-note p2-vide" data-p2-aucun="">{tr('p2.aucunSite')}</p> : null}
          <div className={'p2-grille' + (large ? ' is-large' : '')} data-p2-colonnes={large ? String(montres.length) : '1'}>
            {montres.map((s) => (
              <section key={s} className="p2-col" data-p2-col={s} role={!toutVoir ? 'tabpanel' : undefined}>
                {toutVoir ? <header className="p2-col-tete"><LogoSite site={s} taille={20} nom=""/><b>{NOMS[s]}</b><PlanLigne site={s}/></header> : null}
                {colonne(s)}
              </section>
            ))}
          </div>
          {dit ? <p className="p2-dit" role="alert" data-p2-dit="">{dit}</p> : null}
        </>
      )}
    </Feuille>
  );
}
