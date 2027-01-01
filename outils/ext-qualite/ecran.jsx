// BANC — LA QUALITÉ DES ANNONCES (23 déc., ext-qualite) : les VRAIS écrans nourris par les VRAIES règles, sur une base INVENTÉE.
//   ?vue=annonces (Annonces · en ligne, « Ne plaisent pas ») | photodouble (« Publiée deux fois » + Garder celle-ci) | photos (« Tes photos »)
//   &theme=dark
// 50 annonces au MÊME titre (photos différentes) + 2 annonces à la même PHOTO EXACTE + des vues et favoris inventés.
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { ICON_PATHS } from 'vrm-icones-app';
import { photoKey } from 'vrm-photokey-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frTout from '../../src/i18n/langues/fr.js';
import { poserIcone, Coque, Page } from '../../src/natif/index.js';
import VueAnnonces from '../../src/natif/ecrans/Annonces.jsx';
import { grouperArticles } from '../../src/articles/groupesArticles.js';
import PhotoEnDouble from '../../src/natif/ecrans/PhotoEnDouble.jsx';
import AnnoncesFroides from '../../src/qualite/AnnoncesFroides.jsx';
import PhotosAvantPublier from '../../src/qualite/PhotosAvantPublier.jsx';
import { annoncesFroides } from '../../src/qualite/annonces.js';
import { photosEnDouble } from '../../src/photoEnDouble.js';
import { annoncesVinted } from '../../src/articles/sources.js';
import { construireArticles, filtrerArticles, trierArticles, compterArticles } from '../../src/articles/modele.js';
import '../natif-galerie/galerie.css';

ajouterSourceApp(frTout);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const VUE = P.get('vue') || 'annonces';
const J = 864e5, NOW = Date.now();
const euros = (x) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(x) ? 0 : 2 }).format(x);
const svg = (t) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112"><rect width="112" height="112" fill="hsl(${t} 32% 86%)"/><path d="M18 74c10-4 20-16 28-26 6 8 14 12 26 14 12 2 22 6 22 14v4H18z" fill="hsl(${t} 36% 42%)"/></svg>`);
const cdn = (dossier, fichier) => `https://images1.vinted.net/t/${dossier}/f800/${fichier}.jpeg?s=x`;
const it = (id, titre, prix, photo, vues, favs, jours) => ({ id: String(id), title: titre, photo: { url: photo }, price: { amount: String(prix) }, size: '42', condition: 'Très bon état', brand: 'Nike', createdTs: NOW - jours * J, favourites: favs, views: vues, url: 'https://www.vinted.fr/items/' + id });
const enLigne = [
  ...Array.from({ length: 50 }, (_, k) => it(1000 + k, 'Nike Air Max 90 blanc taille 42', 60, cdn('01_a' + k, 'prise' + k), 40 + k, 3, 20)),
  it(2001, 'Nike Dunk Low Panda taille 42', 85, cdn('02_b', 'panda1'), 412, 0, 21),
  it(2002, 'Dunk Low noir et blanc 42', 80, cdn('02_b', 'panda1'), 35, 4, 9),
  it(2003, 'Adidas Samba OG blanc vert taille 41', 70, cdn('03_c', 'samba1'), 268, 1, 15),
  it(2004, 'Jordan 1 Mid Chicago taille 44', 120, cdn('04_d', 'j1'), 900, 0, 3),   // 3 jours : trop tôt
];
const fiches = { 2001: { numero: '142' }, 2002: { numero: '157' }, 2003: { numero: '160' }, 2004: { numero: '161' } };
const PHOTO_SVG = Object.fromEntries(enLigne.map((x, k) => [x.photo.url, svg(20 + (k * 37) % 300)]));
const vignette = (u) => PHOTO_SVG[u] || u;
const annoncesV = enLigne.map((x) => ({ id: x.id, compte: '11', titre: x.title, photo: x.photo.url, prix: Number(x.price.amount), url: x.url, numero: (fiches[x.id] || {}).numero || '' }));
const froidesRes = annoncesFroides(enLigne.map((x) => ({ id: x.id, vues: x.views, favoris: x.favourites, depuis: x.createdTs, titre: x.title, photo: vignette(x.photo.url), numero: (fiches[x.id] || {}).numero || '' })), NOW);

// Les photos FABRIQUÉES (canvas) : nette et claire 1080 × 1440, sombre 1080 × 1440, petite 300 × 300, floue 1080 × 1080.
function fabriquer(w, h, genre) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (genre === 'floue') {   // la photo nette, passée au flou (une prise de vue ratée) : mêmes formes, plus aucune arête
    const net = document.createElement('canvas'); net.width = w; net.height = h; const nx = net.getContext('2d');
    for (let yy = 0; yy < h; yy += 120) for (let xx = 0; xx < w; xx += 120) { const v = ((xx + yy) / 120) % 2 ? 210 : 90; nx.fillStyle = `rgb(${v},${v},${v})`; nx.fillRect(xx, yy, 120, 120); }
    x.filter = 'blur(40px)'; x.drawImage(net, 0, 0);
  } else {
    const k = genre === 'sombre' ? 0.12 : 1;
    for (let yy = 0; yy < h; yy += 24) for (let xx = 0; xx < w; xx += 24) { const v = Math.round((((xx + yy) / 24) % 2 ? 230 : 60) * k); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(xx, yy, 24, 24); }
  }
  return c.toDataURL('image/jpeg', 0.92);
}

const ONGLETS = [['journee', 'Aujourd’hui', 'soleilLevant'], ['annonces', 'Annonces', 'tag'], ['ventes', 'Ventes', 'bag'], ['achats', 'Achats', 'box'], ['compta', 'Argent', 'euro']]
  .map(([cle, libelle, ic]) => ({ cle, libelle, icone: <Icon name={ic} size={24}/>, iconeLaterale: <Icon name={ic} size={20}/> }));

function Ecran() {
  const coque = { onglets: ONGLETS, plus: [], actif: 'annonces', onChoisir: () => {}, compte: { initiales: 'CE', nom: 'Camille Exemple' }, messages: { n: 0, libelle: 'Messages', icone: <Icon name="chat" size={24}/>, onOuvrir: () => {} } };
  const [photos] = React.useState(() => (VUE === 'photos' ? [fabriquer(1080, 1440, 'nette'), fabriquer(1080, 1440, 'sombre'), fabriquer(300, 300, 'nette'), fabriquer(1080, 1080, 'floue')] : []));
  if (VUE === 'photos') return (
    <Coque {...coque} titre="Annonces"><Page titre="Vérifier">
      <PhotosAvantPublier photos={photos}/>
    </Page></Coque>
  );
  const M = construireArticles({ annonces: annoncesVinted([{ uid: '11', pseudo: 'shopa', ok: true, lu: NOW - 600e3, enLigne, aConfirmer: [], masquees: [], brouillons: [] }]), fiches, faits: {}, achatsParNum: {}, slots: {}, aVinted: true });
  const [filtre, setFiltre] = React.useState({ site: 'tous', etat: VUE === 'photodouble' ? 'photodouble' : 'enligne' });
  const res = photosEnDouble({ annonces: annoncesV, fiches, clePhoto: photoKey, refus: {} });
  const resVu = { ...res, groupes: res.groupes.map((g) => ({ ...g, annonces: g.annonces.map((a) => ({ ...a, photo: vignette(a.photo) })) })) };
  const liste = trierArticles(filtrerArticles(M.articles, { site: 'tous', etat: filtre.etat === 'photodouble' ? 'enligne' : filtre.etat }));
  const contenu = <PhotoEnDouble res={resVu} euros={euros} Icon={Icon} onPasDoublon={() => {}} onAnnonce={() => {}}
    onGarder={(g, a) => document.documentElement.setAttribute('data-banc-garder', g.annonces.filter((x) => x.id !== a.id).map((x) => x.id).join(','))}/>;
  const froides = <AnnoncesFroides res={froidesRes} onAnnonce={(a) => document.documentElement.setAttribute('data-banc-fiche', a.id)}/>;
  return (
    <Coque {...coque} titre="Annonces">
      <VueAnnonces articles={liste} comptes={compterArticles(M.articles, {})} filtre={filtre} onFiltre={setFiltre} sites={['vinted']} recherche="" onRecherche={() => {}} filtreSite={false}
        actions={[]} onAction={() => {}} onFait={async () => ({ ok: true })} photoDouble={{ n: res.groupes.length, contenu }} froides={froides} grouper={(arts, par) => grouperArticles(arts, par, {})}
        Photo={(src) => <img src={vignette(src)} alt=""/>} euros={euros} depuisTexte={() => '20 j'} nomSite={() => 'Vinted'} Icon={Icon}/>
    </Coque>
  );
}
createRoot(document.getElementById('r')).render(<Ecran/>);
