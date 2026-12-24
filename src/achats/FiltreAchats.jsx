// ── src/achats/FiltreAchats.jsx — le filtre d'Achats (25 nov. ; 5 déc. : la rangée Plateformes · Comptes) ─────────────────────
// Les nombres : ceux que chaque morceau d'Achats publie de SA liste (src/achats/nombresAchatsSites.js) ; les comptes : ceux que
// porte chaque achat (les tuiles des autres sites, src/achats/tuilesAchatsSites.js ; les achats Vinted, `publierComptesAchats`) ;
// les règles : src/filtrePlateforme.js (une seule, la même que Ventes et Annonces) ; la forme : `BarreSitesComptes`
// (src/natif/FiltrePlateformes.jsx). Un morceau d'un site non coché reste MONTÉ mais caché (il continue de lire et de publier
// son nombre : son entrée ne disparaît pas parce qu'on regarde ailleurs).
// (5 déc., Julien : « On ne peut sélectionner par plate-forme nulle part » ; « je veux que ça soit en haut de la page à chaque
// fois ») La MÊME rangée que Ventes et Annonces : « Toutes », le logo de chaque site (plusieurs se cochent), « Comptes » à droite.
import React from 'react';
import { useFiltreSites, useFiltreComptes, BarreSitesComptes, RangeeComptes } from '../natif/FiltrePlateformes.jsx';
import { ORDRE_CHOIX, sitesEffectifs, optionsComptes, comptesEffectifs, filtrerSites, cleCompteLigne } from '../filtrePlateforme.js';
import { useNombresAchats, usePasLusAchats, useLignesComptesAchats } from './nombresAchatsSites.js';
import { useTuilesSites } from './tuilesAchatsSites.js';
import { lireEspacePage } from '../navigation/espaces.js';   // (24 déc. soir) l'espace d'un site (module pur, sans import)
import { AvatarCompte } from '../natif/CompteV4.jsx';   // (21 déc.) la photo du compte (l'initiale sinon) dans « Comptes »
import './achats-boutons.css';   // (20 déc.) les mêmes boutons sur toute la rangée d'Achats
// (5 déc.) Le vendeur (sa session VRM) : donné par la coque (`poserVendeurAchats`), jamais un import d'App.jsx — la vitrine et ce
// fichier s'empaquettent seuls dans les audits (audit-retraits-sans-photo), sans tirer toute l'app.
let lireVendeur = () => '';
export function poserVendeurAchats(f) { if (typeof f === 'function') lireVendeur = f; }

// Les entrées « site » de la rangée, d'après les nombres publiés (un site pas lu : « — pas lu », jamais 0).
export function optionsSitesAchats(nombres, pasLus = []) {
  const n = nombres && typeof nombres === 'object' ? nombres : {};
  const pl = new Set(Array.isArray(pasLus) ? pasLus : []);
  // (18 déc.) + Kops et V-Tools (ORDRE_CHOIX) : une pilule à eux quand ils ont des achats, comme un site.
  return ORDRE_CHOIX.filter((s) => (Number.isFinite(n[s]) && n[s] > 0) || pl.has(s))
    .map((s) => (Number.isFinite(n[s]) && n[s] > 0 ? { cle: s, n: n[s] } : { cle: s, n: null, pasLu: true }));
}
const ORDRE_GROUPE = ['vinted', 'kops', 'vtools'];
const OUTIL_NOM = { kops: 'Kops', vtools: 'V-Tools' };
export function rangerComptesAchats(comptes) {
  const L = (Array.isArray(comptes) ? comptes : []).map((c) => {
    const g = String(c && c.cle || '').split(':')[0];
    return OUTIL_NOM[g] && !String(c.libelle || '').includes(OUTIL_NOM[g]) ? { ...c, libelle: `${c.libelle || c.nom} · ${OUTIL_NOM[g]}`, outil: g } : { ...c, outil: OUTIL_NOM[g] ? g : '' };
  });
  // La photo de profil du compte (lue par la même lecture partagée que partout, src/natif/CompteV4.jsx), sinon son initiale.
  for (const c of L) { const [g, ...r] = String(c.cle || '').split(':'); const uid = r.join(':').replace(/^nom:/, ''); c.avatar = <AvatarCompte compte={{ uid: g === 'vinted' ? uid : '', site: 'vinted', login: c.nom || c.libelle }} taille={28} site={false}/>; }
  const rang = (c) => { const i = ORDRE_GROUPE.indexOf(String(c.cle || '').split(':')[0]); return i < 0 ? ORDRE_GROUPE.length : i; };
  return L.sort((a, b) => rang(a) - rang(b) || String(a.libelle).localeCompare(String(b.libelle), 'fr'));
}
// Montré ? — aucun site coché ⇒ tous ; aucun compte coché ⇒ tous. Une ligne sans compte lu n'entre dans aucun choix (la règle
// commune `cleCompteLigne`) : avec un compte coché, elle se tait.
export const voitSite = (sites, s) => !Array.isArray(sites) || !sites.length || sites.includes(s || 'vinted');
// (22 déc.) Une SOURCE choisie : le site de l'achat, ou l'outil qui l'a lu (Kops, V-Tools : `t.outil`, posé par SA lecture) — un achat
// lu sur Kops est un achat Vinted : il se voit sous « Vinted » ET sous « Kops ».
export const voitSource = (sites, t) => !Array.isArray(sites) || !sites.length || sites.includes((t && t.site) || 'vinted') || !!(t && t.outil && sites.includes(t.outil));
export const voitCompte = (comptes, x) => !Array.isArray(comptes) || !comptes.length || comptes.includes(cleCompteLigne(x));

// ⚠️ (24 déc. soir, design-restes — barre par site) DANS L'ESPACE D'UN SITE (« Vinted › Achats »), Achats est déjà l'écran de CE site :
// « Comptes » ne propose que SES comptes (Vinted : aussi ceux lus par Kops et V-Tools — leurs achats sont des achats Vinted), et un
// compte d'un autre site choisi ailleurs ne filtre rien ici (il resterait invisible et viderait la liste). Hors espace : tous les comptes.
const SOURCES_ESPACE = Object.freeze({ vinted: ['vinted', 'kops', 'vtools'], leboncoin: ['leboncoin'], vestiaire: ['vestiaire'], ebay: ['ebay'] });
export const siteEspaceAchats = (p) => { const e = p && p.espace; return e && SOURCES_ESPACE[e.site] ? e.site : ''; };
export function comptesDeLEspace(comptes, site) {
  const ok = SOURCES_ESPACE[site]; if (!ok) return Array.isArray(comptes) ? comptes : [];
  return (Array.isArray(comptes) ? comptes : []).filter((c) => { const g = String((c && c.cle) || '').split(':')[0]; return ok.includes(g) || (!OUTIL_NOM[g] && ok.includes((c && c.site) || g)); });
}
function useSiteEspace() {
  const [site, poser] = React.useState(() => siteEspaceAchats(lireEspacePage()));
  React.useEffect(() => { const f = () => poser(siteEspaceAchats(lireEspacePage())); f(); window.addEventListener('vrm:espace', f); return () => window.removeEventListener('vrm:espace', f); }, []);
  return site;
}

// Le choix d'Achats, lu par la coque, la vitrine et chaque morceau (un seul choix, retenu sur cet appareil).
export function useChoixAchats() {
  const siteEsp = useSiteEspace();
  let vendeur = ''; try { vendeur = String(lireVendeur() || ''); } catch (_) { vendeur = ''; }
  const [choixS, poserSites] = useFiltreSites('achats');
  const [choixC, poserComptes] = useFiltreComptes('achats', vendeur);
  const nombres = useNombresAchats();
  const pasLus = usePasLusAchats();
  const lignesV = useLignesComptesAchats();
  const tuiles = useTuilesSites();
  const optSites = optionsSitesAchats(nombres, pasLus);
  const sites = sitesEffectifs(choixS.join(','), optSites);
  const lignesC = [...lignesV, ...tuiles.map((t) => ({ site: t.site, compte: t.compte || '', compteCle: t.compteCle || '' }))];
  const tousComptes = comptesDeLEspace(optionsComptes(lignesC), siteEsp);
  const comptes = comptesEffectifs(choixC, tousComptes);
  // (21 déc., Julien : « une liste dégueulasse ») LES COMPTES D'ACHAT, RANGÉS : ceux de Vinted d'abord, puis ceux de Kops, puis
  // V-Tools, puis les autres sites — par nom dans chaque groupe ; un compte Kops se dit « · Kops » (ses achats sont des achats Vinted).
  const optComptes = rangerComptesAchats(comptesDeLEspace(optionsComptes(filtrerSites(lignesC, sites)), siteEsp));
  return { sites, comptes, optSites, optComptes, poserSites, poserComptes, total: Number.isFinite(nombres.toutes) ? nombres.toutes : null };
}

// La rangée, TOUT EN HAUT d'Achats (au-dessus de « À retirer » et de la vitrine).
// (8 déc., Achats v3) `fin` : ce que la coque pose au bout de la rangée (à l'ordinateur, « Photos · Liste »).
// (14 déc., banc onglets-sites S4) Les pilules de site attendent que VINTED ait dit son nombre (lu, 0 compris, ou « pas lu ») :
// sa liste arrive après Leboncoin et Vestiaire, et sa pilule se glissait EN TÊTE sous le doigt (on touchait Vinted en visant
// Leboncoin). La place de la rangée reste tenue (« Comptes ») ; au plus 4 s d'attente, puis les sites lus sont montrés.
// (20 déc.) `bord` : à l'ordinateur (vitrine), la rangée part du bord de la colonne (le « Photos · Liste » qui la posait est retiré).
export function FiltreAchats({ fin = null, bord = false } = {}) {
  const c = useChoixAchats();
  const pasLus = usePasLusAchats();
  const nombres = useNombresAchats();
  const vintedDit = Number.isFinite(nombres.vinted) || pasLus.includes('vinted');
  const [patience, finPatience] = React.useState(false);
  React.useEffect(() => { if (vintedDit) return undefined; const t = setTimeout(() => finPatience(true), 4000); return () => clearTimeout(t); }, [vintedDit]);
  const montrer = vintedDit || patience;
  return <div className="n-fsc-colle" data-fsc-haut="" data-achats-barre="" data-achats-barre-fin={fin || bord ? '' : undefined} data-achats-sites-attente={montrer ? undefined : ''}>
    {/* (24 déc. soir, design-restes — revue : « un segment seul ») `seulCache` : UN seul site (Vinted, dans SON espace) ⇒ sa pilule ne
        choisit rien et redit le total des onglets : elle se tait ; « Comptes » reste à sa place, à droite, comme Ventes et Annonces. */}
    <BarreSitesComptes ecran="achats" total={c.total} sites={montrer ? c.optSites : []} choixSites={c.sites} onSites={c.poserSites}
      comptes={c.optComptes} choixComptes={c.comptes} onComptes={c.poserComptes} seulCache/>   {/* (8 déc. soir) « Toutes » d'abord, comme la maquette v3 et Annonces */}
    {fin}
  </div>;
}

// (17 déc., achats-comptes — coordinateur : « Comptes Tous » flottait seul entre deux groupes de la feuille du « ⋯ ») AU TÉLÉPHONE,
// dans la feuille d'Achats : « Comptes » est une RANGÉE de la feuille (`ComptesAchatsRangee`, en tête du groupe Chercher · Trier),
// et les pilules de sites ne se posent que s'il y a PLUSIEURS sites à choisir (`SitesAchatsFeuille`) — un seul site, rien à choisir.
export function ComptesAchatsRangee({ icone = null } = {}) {
  const c = useChoixAchats();
  const pasLus = usePasLusAchats();
  const nombres = useNombresAchats();
  // En lecture tant que Vinted n'a pas dit son nombre (lu, 0 compris, ou « pas lu ») — la même attente que la rangée de pilules.
  const lu = Number.isFinite(nombres.vinted) || pasLus.includes('vinted');
  return <RangeeComptes ecran="achats" comptes={c.optComptes} choixComptes={c.comptes} onComptes={c.poserComptes} attente={!lu} icone={icone}/>;
}
export function SitesAchatsFeuille() {
  const c = useChoixAchats();
  const pasLus = usePasLusAchats();
  const nombres = useNombresAchats();
  const vintedDit = Number.isFinite(nombres.vinted) || pasLus.includes('vinted');
  if (!vintedDit || c.optSites.length < 2) return null;
  return <div className="n-fsc-colle" data-fsc-haut="" data-achats-barre="">
    <BarreSitesComptes ecran="achats" total={c.total} sites={c.optSites} choixSites={c.sites} onSites={c.poserSites} comptes={c.optComptes} choixComptes={c.comptes} onComptes={c.poserComptes} sansComptes/>
  </div>;
}

// ⚠️ (26 nov., banc iphone-reprise R1) LE CHOIX, LU PAR LA COQUE. Un enfant-FONCTION rendu dans un écran GARDÉ
// (src/ecransGardes.jsx) se compare à son TEXTE : la coque lit donc ce choix elle-même et rend ses morceaux en ÉLÉMENTS
// ordinaires. `useEffAchats` reste pour les lecteurs d'un SEUL site (« toutes » sauf si un seul site est coché).
export function useEffAchats() {
  const { sites } = useChoixAchats();
  return sites.length === 1 ? sites[0] : 'toutes';
}

// Un morceau d'Achats : montré si son site est coché (ou aucun), caché (monté) sinon. eBay se lit par compte : avec des comptes
// cochés et aucun compte eBay parmi eux, le morceau eBay se tait aussi.
// (4 déc. soir, A2) `toujours` : le morceau Vinted porte la VITRINE d'Achats, qui filtre elle-même ses tuiles — il reste montré.
// (18 déc.) `aussi` : les achats Kops et V-Tools vivent dans le morceau Vinted (ce sont des achats Vinted lus sur l'outil) — il se
// montre aussi quand Kops (ou un compte Kops) est choisi.
export function MorceauSite({ site, sites, comptes = [], children, toujours = false, aussi = [] }) {
  const ss = [site, ...(Array.isArray(aussi) ? aussi : [])];
  const compteOk = !comptes.length || comptes.some((k) => ss.some((x) => String(k).startsWith(x + ':')));
  const vu = toujours || (ss.some((x) => voitSite(sites, x)) && compteOk);
  return <div hidden={!vu} data-achats-morceau={site} data-achats-morceau-vu={vu ? '1' : '0'} data-achats-morceau-vitrine={toujours ? '1' : undefined}>{children}</div>;
}

export default FiltreAchats;
