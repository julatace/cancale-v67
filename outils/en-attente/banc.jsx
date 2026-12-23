// La page du banc scripts/bancs/en-attente.cjs (29 nov.) : le dossier « En attente de publication »
// (src/enAttente/EnAttente.jsx) nourri par les VRAIES règles (src/enAttente.js) sur une base INVENTÉE (aucune donnée réelle).
// ?v=vide|plein&theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frAV from '../../src/i18n/langues/fr/annonceVinted.js';   // (22 déc., annonce-complete)
import frATV from '../../src/i18n/langues/fr/atelierVente.js';   // (14 déc., publier-article) « Suivre la publication », l'état d'une publication
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';   // « Pourquoi ? » (natif.pourquoi), comme dans l'app
import { poserIcone } from '../../src/natif/index.js';
import { Groupe, Rangee } from '../../src/natif/index.js';
import DossierEnAttente from '../../src/enAttente/EnAttente.jsx';
import { poserAConfirmer } from '../../src/enAttente/store.js';
// (30 nov., publier-achat-prixmini) « Avant de publier » et la file « Autres sites » sur l'article : achats INVENTÉS.
import frAvant from '../../src/i18n/langues/fr/avantPublier.js';
import frParcours from '../../src/i18n/langues/fr/parcoursAttente.js';   // (3 déc., lot photos-parcours) la frise, l'aperçu
import { poserOutilsAchat } from '../../src/publier/outilsAchat.js';

ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frAV); ajouterSourceApp(frATV); ajouterSourceApp(frClarte); ajouterSourceApp(frAvant); ajouterSourceApp(frParcours);
{
  const achats = [...Array.from({ length: 6 }, (_, i) => ({ transaction_id: String(9000000 + i), title: 'Adidas Samba OG noir 40', date: new Date(Date.UTC(2026, 10, 20 - i)).toISOString(), price: { amount: '40.00', currency_code: 'EUR' }, status: 'Commande finalisée' })),
    { transaction_id: '9100001', title: 'Asics Gel-Kayano 14 argent 43', date: '2026-10-28T10:00:00Z', price: { amount: '61.50', currency_code: 'EUR' }, status: 'Commande finalisée' }];
  poserOutilsAchat({ charger: () => Promise.resolve(achats), liens: new Map(), marqueDe: (t) => ['adidas', 'asics', 'nike'].find((m) => String(t).toLowerCase().includes(m)) || null,
    couleursDe: (t) => ['noir', 'argent'].filter((c) => String(t).toLowerCase().includes(c)), modeleDe: null, proposition: (a) => ({ source: 'recu', tx: a.transaction_id, centimes: 4590 }),
    accNom: () => 'atelier.nord', photoDe: () => '', estLot: () => false });
}
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const V = P.get('v') || 'plein';
const photo = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="120"><rect width="90" height="120" fill="hsl(${(i * 47) % 360},25%,72%)"/><ellipse cx="45" cy="78" rx="34" ry="12" fill="#fff"/><path d="M12 76 Q20 40 50 38 Q70 50 80 74 Z" fill="hsl(${(i * 83) % 360},45%,40%)"/></svg>`)}`;
const T0 = Date.now() - 3600e3;
// (29 nov., en-attente-2) Une empreinte de photo INVENTÉE (96 hex) : la même sur la fiche N°215 et sur une annonce Vestiaire non reliée.
const EMP = 'a5'.repeat(48);
const fiche = (i, extra = {}) => ({ id: 'e' + i + 'banc', numero: String(214 + i), origine: 'en-attente', titre: ['Nike Air Max 90 blanc T42', 'Adidas Samba OG noir T40', 'New Balance 550 vert T43 édition très longue pour voir la coupe', 'Asics Gel-Lyte III T41'][i % 4], marque: ['Nike', 'Adidas', 'New Balance', 'Asics'][i % 4], creeAt: new Date(T0 - i * 600e3).toISOString(), ...extra });
const store = {
  vrm_fiches_neuves: V === 'vide' ? {} : Object.fromEntries([
    fiche(0), fiche(1, { posteAt: new Date(T0).toISOString(), prix: 45, empreintes: [EMP], depot: { photos: ['e1banc-0', 'e1banc-1'], couverture: 'e1banc-0' } }), fiche(2, { posteAt: new Date(T0).toISOString(), lien: { itemId: '5123456789' } }), fiche(3, { marquees: true }), fiche(4), fiche(5, { posteAt: new Date(T0).toISOString() }),
    // N°220 : en ligne sur Leboncoin et Vestiaire par SES liens collés (dans les listes lues) — reconnu.
    // (en-attente-3) N°240 : reprise d'une annonce du compte 9100001 (débloqué depuis), déjà en ligne ailleurs (5300000009).
    fiche(7, { numero: '240', titre: 'Jordan 1 Mid gris T44', reprise: { uid: '9100001', itemId: '5300000001', at: new Date(T0).toISOString() }, photosOrigine: [photo(7)] }),
    fiche(6, { posteAt: new Date(T0).toISOString(), lienLbc: { adId: '2900000001', at: new Date(T0).toISOString() }, lienVc: { productId: '41234567', at: new Date(T0).toISOString() } }),
  ].map((f) => [f.id, f])),
  vinted_annonce_numeros: V === 'vide' ? {} : { '5100000001': { numero: '217', enAttente: { fiche: 'e3banc', par: 'marque', at: new Date().toISOString() } },
    '5300000001': { numero: '240' }, '5300000009': { numero: '240', recreeDe: '5300000001' }, '5400000001': { numero: '230' }, '5400000002': { numero: '231' } },
  vinted_buyprice_by_num: { '215': '30' },   // (30 nov.) le prix tapé à la création du N°215 : une saisie
  vinted_sale_overrides: {}, vrm_lbc_liens: { '2900000001': '220' }, vrm_en_attente_reponses: {}, vrm_marquer_photos: { actif: false },
  vrm_vc_liens: { '41234567': { numero: '220', item: '', de: '', at: new Date(T0).toISOString(), ecrit: null } }, vrm_vc_numeros: { '47777777': { numero: '230' } },
};
const deps = {
  load: (k, d) => (store[k] === undefined ? d : store[k]), save: (k, v) => { store[k] = v; window.__ecrits = [...(window.__ecrits || []), k]; },
  emettreClesRelues: () => {}, cleNum: (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; },
  STUDIO_BASE: { url: location.origin, auth: () => ({}) },
  creerArticleEnAttente: async (c) => { window.__cree = { site: c.site, compte: c.compte, prix: c.prix }; const f = { id: 'nouv', numero: '221', origine: 'en-attente', titre: c.titre, marque: c.marque, creeAt: new Date().toISOString() }; store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, nouv: f }; return { ok: true, numero: '221', id: 'nouv', fiche: f, photosOk: true }; },
  // (29 nov., en-attente-2) Les lectures des autres sites et le geste eBay, INVENTÉS : rien ne sort de la page.
  lireSitesEA: async () => ({ leboncoin: { ids: new Set(['2900000001']), titres: {} }, vestiaire: { ids: new Set(['41234567', '47777777']), titres: { '47777777': 'Nike Air Max 90 blanc · Vestiaire' } },
    ebay: new Set(), empreintes: { leboncoin: {}, vestiaire: { '47777777': { p0: EMP } } } }),
  lireComptesVintedEA: async () => [{ uid: '9100001', nom: 'atelier.nord' }, { uid: '9100002', nom: 'sneakers-de-la-gare-du-nord-tres-long' }, { uid: '9100003', nom: 'paires.du.sud' }],
  // (en-attente-3) 9100003 BLOQUÉ (prouvé), 9100001 relu ACTIF ; leurs dressings INVENTÉS.
  useComptesBloques: () => ({ etats: { '9100003': { etat: 'banni', at: new Date(T0).toISOString() }, '9100001': { etat: 'actif', at: new Date().toISOString() } }, bloques: new Set(['9100003']) }),
  lireAnnoncesCompteEA: async (uid) => uid === '9100003'
    ? { presentes: [{ id: '5400000001', title: 'Nike Dunk Low panda T42', price: '65.0', photo: 'https://images1.vinted.net/t/banc-a.jpeg' }, { id: '5400000002', title: 'Salomon XT-6 noir T43', price: '120.0', photo: 'https://images1.vinted.net/t/banc-b.jpeg' }, { id: '5400000003', title: 'Converse Chuck 70 T41', price: '45.0', photo: '' }],
        pages: { '5400000001': { description: 'Portées deux fois', photos: ['https://images1.vinted.net/t/banc-a.jpeg', 'https://images1.vinted.net/t/banc-a2.jpeg'] } } }
    : { presentes: [{ id: '5300000001', title: 'Jordan 1 Mid gris T44', price: '90.0', photo: '' }], pages: null },
  reprendreAnnoncesEnAttente: (fiches) => { window.__reprise = fiches; store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, ...Object.fromEntries(fiches.map((f) => [f.id, f])) }; return { ok: true, n: fiches.length }; },
  ouvrirPanneau: (o) => { window.__panneau = o; return true; },
  // (30 nov., publier-achat-prixmini) le prix mini par N°, la confirmation, la file « Autres sites » : INVENTÉS, rien ne sort.
  poserPrixMiniLigne: async (d) => { window.__mini = [...(window.__mini || []), d]; return true; },
  askConfirm: async (o) => { window.__confirme = [...(window.__confirme || []), o && o.title]; return true; },
  lireFileAussi: async () => ({ 'leboncoin:215': { site: 'leboncoin', brouillon: 'e1banc', numero: '215', etat: 'attente', at: T0, maj: T0, reponses: {}, pct: 0, compte: '' } }),
  mettreEnFileAussi: async (d) => { window.__file = d; return { ok: true }; },
  photosDeFiche: async () => [photo(1), photo(2)],
  appelEbay: async (c) => { window.__ebay = [...(window.__ebay || []), c.action]; return { code: 200, j: { ok: true, url: 'https://i.ebayimg.com/images/g/banc' + (window.__ebay.length) + '/s-l1600.jpg' } }; },
  preparerBrouillonEbay: async (p, o) => { window.__brouillon = { p, o }; return { accepte: true, brouillonId: 'b-banc', manque: ['la catégorie'] }; },
  vcCarte: (k) => store[k] || {}, vcPoser: (k, v) => { store[k] = v; window.__ecrits = [...(window.__ecrits || []), k]; },
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; const f = { ...t[id] }; for (const [k, v] of Object.entries(ch)) { if (v === undefined) delete f[k]; else f[k] = v; } store.vrm_fiches_neuves = { ...t, [id]: f }; return true; },
};
window.__lireStore = (k) => store[k];
window.__photos = Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [String(214 + i), photo(i)]));
if (V !== 'vide') {
  poserAConfirmer('annonces', [{ cible: 'annonce:5199999999', sorte: 'annonce', id: '5199999999', titre: 'Nike Air Max 90 blanc T42', photo: photo(0), candidats: [{ fiche: fiche(0), distance: 9 }, { fiche: fiche(4), distance: null }] }]);
  poserAConfirmer('ventes', [{ cible: 'vente:888', sorte: 'vente', id: '888', titre: 'Asics Gel-Lyte III T41', photo: photo(5), candidats: [{ fiche: fiche(5, { posteAt: new Date(T0).toISOString() }), distance: null }] }]);
}
function Page() {
  return (<div style={{ maxWidth: 720, margin: '0 auto', paddingTop: 12 }}>
    <h1 className="n-titre-page" style={{ padding: '0 16px', font: '700 22px/1.2 system-ui', color: 'var(--n-encre)' }}>Annonces</h1>
    <DossierEnAttente deps={deps}/>
    <Groupe titre="Vinted · atelier.nord"><Rangee titre="Puma Suede Classic T44" sousTitre="45 €"/><Rangee titre="Reebok Club C 85 T39" sousTitre="38 €"/></Groupe>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
