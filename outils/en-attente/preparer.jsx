// La page du banc scripts/bancs/preparer-photos.cjs (30 nov., lot marque-lue) : la barre du bas avec son « + » (BarreOnglets
// `centre`) et la feuille « Préparer mes photos » (`Creer` en mode global, src/enAttente/EnAttente.jsx) nourrie par une base
// INVENTÉE (aucune donnée réelle). La réservation du N° suit la règle de l'app : le plus haut des N° servis + 1, jamais un trou,
// jamais redonné (le pool ne fait que grandir) ; la marque est posée par la VRAIE règle (src/enAttente/photos.js `marquerPhotos`).
// ?theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frET from '../../src/i18n/langues/fr/etatChoisi.js';   // (27 déc.) l'état de l'article
import frAV from '../../src/i18n/langues/fr/annonceVinted.js';   // (22 déc., annonce-complete)
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import frAtv from '../../src/i18n/langues/fr/atelierVente.js';   // (21 déc., nouvel-article) les colis, les sites, la taille
import { poserIcone, BarreOnglets } from '../../src/natif/index.js';
import { Creer, relierParMarques } from '../../src/enAttente/EnAttente.jsx';
import { ouvrirPreparerPhotos, EVT_PREPARER, ouvrirNouveau, EVT_NOUVEAU } from '../../src/enAttente/preparer.js';
import Nouveau from '../../src/enAttente/Nouveau.jsx';   // (1er déc., rafale-plus) le « + » ouvre la feuille d'actions

ajouterSourceApp(frET); ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frAV); ajouterSourceApp(frClarte); ajouterSourceApp(frAtv);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
import { publierAbonnement } from '../../src/abonnement/etatAbonnement.js';
import '../../src/abonnement/porteIa.js';   // (23 déc.) la porte de l'IA, posée par l'entrée de l'app (src/main.jsx) : sans elle « pas su » ⇒ fermée, ?plan=pro ne l'ouvrait pas
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
// (21 déc., nouvel-article) ?habitudes=1 : deux fiches INVENTÉES d'accord sur la catégorie et le colis (SES habitudes).
// ?ia=1 : l'IA du navigateur SIMULÉE (l'API Prompt de Chrome, réponse après ?iams= ms) — aucune clé, aucun réseau.
// ?plan=pro : l'abonnement Tout VRM (20 €) SERVI au banc (le filigrane se pose) ; sans : la réponse pas lue ⇒ la ligne de l'offre.
if (new URLSearchParams(location.search).get('plan') === 'pro') publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active', obligatoire: true });
const HAB = new URLSearchParams(location.search).get('habitudes') === '1';
const FICHES0_ = HAB ? { h1: { id: 'h1', numero: '1', categorie: 'Hommes > Chaussures > Baskets', colis: 'moyen', titre: 'Inventé 1', marque: 'Nike', modele: 'Dunk Low Retro', prix: 60 }, h2: { id: 'h2', numero: '2', categorie: 'Hommes > Chaussures > Baskets', colis: 'moyen', titre: 'Inventé 2', marque: 'Nike', modele: 'Dunk Low Retro', prix: 70 } } : {};
// (23 déc., créer-une-annonce) ?deja=1 : un article INVENTÉ pris dans le Studio (une fiche en attente, son N°), pas encore posté —
// la source « Déjà photographiés » le propose ; SON titre et SA marque sont à lui (le robot ne les réécrit jamais).
const FICHES0 = new URLSearchParams(location.search).get('deja') === '1'
  ? { ...FICHES0_, d1: { id: 'd1', numero: '230', origine: 'en-attente', titre: 'Veste à moi', marque: 'Nike', creeAt: '2026-12-20T10:00:00.000Z' } } : FICHES0_;
if (new URLSearchParams(location.search).get('ia') === '1') {
  const ms = Number(new URLSearchParams(location.search).get('iams')) || 1600;
  // (23 déc., nouvel-article-anime) ?etatia= : l'état que l'IA simulée LIT (la règle tolérante doit le juger).
  const etatIa = new URLSearchParams(location.search).get('etatia') || 'Très bon état';
  const sortie = JSON.stringify({ marque: { valeur: 'Nike', sur: true }, modele: { valeur: 'Dunk Low Retro', sur: true }, taille: { valeur: '42', sur: false }, etat: { valeur: etatIa, sur: false },
    couleur: { valeur: 'Gris', sur: true }, description: { valeur: 'Nike Dunk Low grise, portée quelques fois. Semelle propre.', sur: false } });
  // (23 déc., article-pilote) ?iatenue=1 : la génération est une REQUÊTE TENUE (le banc tient /banc/ia-tenue jusqu'à son geste).
  const tenue = new URLSearchParams(location.search).get('iatenue') === '1';
  const repondre = () => (tenue ? fetch('/banc/ia-tenue', { cache: 'no-store' }).then(() => sortie, () => sortie) : new Promise((ok) => setTimeout(() => ok(sortie), ms)));
  window.LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: () => repondre(), destroy() {} }) };
}
const store = { vrm_fiches_neuves: FICHES0, vinted_used_numeros: ['1', '2', '5', '230'], vrm_lbc_liens: {}, vrm_vc_liens: {} };
// (23 déc.) ?ventes=1 : 5 VENTES inventées du même modèle (Nike Dunk Low Retro), datées, reliées à SES fiches par le N°
// (la forme lue par src/publier/annonceLecture.js `ventesPourPrix` : [_, _, _, ts, prix, _, _, titre, numero]).
if (new URLSearchParams(location.search).get('ventes') === '1') {
  const base = { categorie: 'Hommes > Chaussures > Baskets', colis: 'moyen', marque: 'Nike', modele: 'Dunk Low Retro', publieAt: '2026-11-01T10:00:00Z' };
  const vendues = [['v1', '11', 60], ['v2', '12', 62], ['v3', '13', 65], ['v4', '14', 68], ['v5', '15', 70]];
  for (const [id, numero, prix] of vendues) store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, [id]: { ...base, id, numero, titre: 'Inventée ' + numero, prix } };
  store.vrm_stats_ventes = vendues.map(([, numero, prix], i) => [null, null, null, Date.UTC(2026, 10, 10 + i), prix, null, null, 'Inventée ' + numero, numero]);
}
// (23 déc., article-pilote) ?seul=1 : « Publier tout seul » allumé pour le compte INVENTÉ 9100001 ; ?accords=N : SES accords d'affilée ;
// ?valider=0 : « Valider le prix » éteint par lui.
{ const Q = new URLSearchParams(location.search); const r = {};
  if (Q.get('seul') === '1') r.seul = ['vinted:9100001'];
  if (Q.get('accords')) r.accords = Number(Q.get('accords'));
  if (Q.get('valider') === '0') r.validerPrix = false;
  if (Object.keys(r).length) store.vrm_publier_reglages = r; }
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
import MonStyle, { EVT_MON_STYLE } from '../../src/monStyle/MonStyle.jsx';
const deps = {
  // (27 déc., vers-ebay) la question de confirmation : comptée ; `window.__confirmerOui` = SA réponse.
  askConfirm: async () => { window.__confirmations = (window.__confirmations || 0) + 1; return window.__confirmerOui === true; },
  load: (k, d) => (store[k] === undefined ? d : store[k]), save: (k, v) => { store[k] = v; window.__ecrits = [...(window.__ecrits || []), k]; },
  emettreClesRelues: () => {}, cleNum, STUDIO_BASE: { url: location.origin, auth: () => ({}) },
  // Le N° : le plus haut des N° servis + 1 (jamais un trou, jamais redonné : le pool ne fait que grandir).
  // (23 déc., article-pilote) la file « dès que connecté » de la base inventée : ce que VRM met en file se lit dans store.vrm_aussi_file.
  mettreEnFileAussi: async (dem) => { const L = store.vrm_aussi_file && store.vrm_aussi_file.jobs ? store.vrm_aussi_file : { v: 1, jobs: {} };
    for (const d of dem || []) L.jobs[d.site + ':' + String(d.numero).toUpperCase()] = { etat: 'attente', at: Date.now(), site: d.site, numero: d.numero, compte: d.compte };
    store.vrm_aussi_file = { ...L, at: Date.now() }; return { ok: true }; },
  creerArticleEnAttente: async (c) => {
    const n = String(Math.max(0, ...store.vinted_used_numeros.map((x) => parseInt(x, 10)).filter(Number.isFinite)) + 1);
    store.vinted_used_numeros = [...store.vinted_used_numeros, n];
    const marquees = c.photosDe ? await c.photosDe({ numero: n }) : null;
    window.__photos = { ...(window.__photos || {}), [n]: marquees || c.photos };
    const f = { id: 'f' + n, numero: n, origine: 'en-attente', titre: c.titre, marquees: !!marquees, creeAt: new Date().toISOString(),
      // (1er janv. 2027) SON prix de vente, par la règle de l'app (src/ecrans/GestesDifferes.js `creerArticleEnAttente`) : elle l'écrit à la
      // création ; ce double l'oubliait, la fiche du banc n'avait jamais de prix.
      ...(() => { const pv = Number(String(c.prix == null ? '' : c.prix).replace(',', '.')); return Number.isFinite(pv) && pv > 0 && pv < 100000 ? { prix: Math.round(pv * 100) / 100 } : {}; })() };
    store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, [f.id]: f };
    return { ok: true, numero: n, fiche: f, photosOk: true };
  },
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; },
  lireComptesVintedEA: async () => [{ uid: '9100001', nom: 'atelier.nord' }],
  // Les marques LUES par l'extension (inventées) : l'annonce Leboncoin 2950000001 porte le N° de la 1re fiche réservée.
  lireSitesEA: async () => ({ leboncoin: { ids: new Set(['2950000001', '2950000002']), titres: {} }, vestiaire: { ids: new Set(['42000001']), titres: {} }, ebay: new Set(),
    empreintes: { leboncoin: {}, vestiaire: {} }, marques: { leboncoin: window.__marquesLbc || {}, vestiaire: window.__marquesVc || {} } }),
  vcCarte: (k) => store[k] || {}, vcPoser: (k, v) => { store[k] = v; },
  // (30 déc., creation-parfaite) « Mon style » : SES annonces lues (inventées : le banc), ou `window.__annoncesStyle === null` (pas su).
  lireAnnoncesPourStyle: async () => (window.__annoncesStyle !== undefined ? window.__annoncesStyle : []),
};
window.__lireStore = (k) => store[k];
window.__relier = () => relierParMarques(deps);
window.__lireMarque = async (n, i = 0) => { const { lireMarque } = await import('../../src/enAttente/photos.js'); const l = await lireMarque(window.__photos[n][i]); return l; };
function Hote() {
  const [ouverte, setOuverte] = React.useState(false);
  React.useEffect(() => { const f = () => setOuverte(true); window.addEventListener(EVT_PREPARER, f); return () => window.removeEventListener(EVT_PREPARER, f); }, []);
  const [nv, setNv] = React.useState(false);
  React.useEffect(() => { const g = () => setNv(true); window.addEventListener(EVT_NOUVEAU, g); return () => window.removeEventListener(EVT_NOUVEAU, g); }, []);
  const actions = [{ cle: 'photos', principal: true, libelle: 'Photos', icone: <Icon name="camera" size={28}/>, onChoisir: () => ouvrirPreparerPhotos({ appareil: true }) },
    { cle: 'preparer', libelle: 'Préparer une annonce', icone: <Icon name="image" size={24}/>, onChoisir: () => ouvrirPreparerPhotos() }];
  const [ms, setMs] = React.useState(false);
  React.useEffect(() => { const h = () => setMs(true); window.addEventListener(EVT_MON_STYLE, h); return () => window.removeEventListener(EVT_MON_STYLE, h); }, []);
  return <><MonStyle M={deps} ouverte={ms} onFermer={() => setMs(false)} marques={['Nike', 'Adidas', 'New Balance', 'Asics', 'Jordan', 'Salomon']}/><Nouveau ouverte={nv} onFermer={() => setNv(false)} actions={actions}/><Creer M={deps} ouverte={ouverte} onFermer={() => setOuverte(false)} global onCree={() => {}}/></>;
}
const ONGLETS = [['journee', "Aujourd’hui", 'home'], ['paires', 'Annonces', 'tag'], ['ventes', 'Ventes', 'truck'], ['achats', 'Achats', 'bag'], ['compta', 'Argent', 'euro']]
  .map(([cle, libelle, ic]) => ({ cle, libelle, icone: <Icon name={ic} size={24}/>, attrs: { 'data-nav-entree': cle } }));
// (1er janv. 2027) ?barre=app : la barre de l'APP — cinq onglets, SANS « + » au milieu, le « + » en haut (Julien, 4 déc. : « mets le + en
// haut de la page à côté du Scan » ; src/App.jsx `BoutonNouveauHaut`, mêmes classe et attributs). Sans : l'ancien rond (`centre`), que l'app ne monte plus.
const BARRE_APP = P.get('barre') === 'app';
function Page() {
  const [actif, setActif] = React.useState('journee');
  return (<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh' }}>
    <div style={{ padding: '12px 16px 120px' }}><h1 className="n-titre-page" style={{ font: '700 28px/1.2 system-ui', color: 'var(--n-encre)' }}>Aujourd’hui</h1>
      {Array.from({ length: 14 }, (_, i) => <p key={i} style={{ color: 'var(--n-encre-2)' }}>Ligne {i + 1}</p>)}</div>
    {BARRE_APP ? <>
      <button type="button" className="n-tete-nouveau" aria-label="Nouveau" onClick={ouvrirNouveau} data-nav-plus="" data-nv-ouvrir="" data-n-tete-nouveau="" style={{ position: 'fixed', top: 12, right: 12 }}><span className="n-bouton-icone" aria-hidden="true"><Icon name="plus" size={16}/></span></button>
      <BarreOnglets onglets={ONGLETS} actif={actif} onChoisir={setActif}/></> : <BarreOnglets onglets={ONGLETS} actif={actif} onChoisir={setActif} centre={{ libelle: 'Nouveau', icone: <Icon name="plus" size={26}/>, onClick: ouvrirNouveau, attrs: { 'data-nv-ouvrir': '', 'data-nav-plus': '' } }}/>}
    <Hote/>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
