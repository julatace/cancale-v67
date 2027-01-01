// ═══════════════════════════════════════════════════════════════════════════
// « MES SITES » — LA PAGE, L'ENTRÉE D'AUJOURD'HUI, L'ESPACE À RELIER (17 déc. 2026, brancher-sites)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : ./regle.js. Ici seulement ce qui se dessine, en composants natifs (docs/design/NATIF.md), chargé à la demande
// (rien au démarrage : budget-vitesse).
//   · `EcranMesSites` (`?tab=messites`, Menu, menu du compte, Premiers pas) : une rangée par site — sa marque, son état, UNE
//     phrase, UN geste (la rangée entière se touche). Toutes les rangées ont la même hauteur (état, phrase) : un site qui passe
//     « Relié » tout seul (l'extension l'a lu pendant qu'il était sur leboncoin.fr) ne pousse rien.
//   · `CarteMesSites` (Aujourd'hui, tout en bas) : « Relie Leboncoin, eBay » — discrète, son « × » la ferme pour de bon.
//   · `SiteARelier` (l'onglet d'un site) : un site lu SANS compte montre son geste « Relier » au lieu d'un espace vide.
// Rien n'est coché par un toucher : un toucher OUVRE (le site, la connexion eBay, l'extension, Mes comptes).
// ═══════════════════════════════════════════════════════════════════════════
import { PreviensCourt, siteAvecAttente } from '../attente/Previens.jsx';   // (24 déc., arrivee-client — 78)
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Groupe, Rangee, Pourquoi, BoutonIcone, Glyphe, Vide, Bouton, Feuille, Pastille } from '../natif/index.js';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { load, save, useStateCle, useComptesAutresSites, lireCapturesDetail, faitsExtensionApp, useExtVivante, useSansSouris, enTeteSession, useEstProprietaire, AUTH } from '../App.jsx';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { sitesEspaces } from '../ongletsChoix.js';
import { exempleActif } from '../modeExemple.js';
import { CLE_BIEN_DEMARRER } from '../bienDemarrer/regle.js';
import { carteAMontrer } from '../premiersPas/regle.js';
import { CLE_PARCOURS_NOUVEAU, lireParcoursNouveau } from '../parcoursNouveau/regle.js';
import { SITES_MES_SITES, LIENS_MES_SITES, CLE_MES_SITES, etatSite, etatExtension, gesteSite, sousTitreSite, entreeAMontrer, sitesARelier } from './regle.js';
import './mes-sites.css';
import { plateformeCachee } from '../plateformesVisibles.js';
import { passerPorteSite } from '../navigation/porteSite.js';
import BientotLigne from '../natif/BientotLigne.jsx';
import { usePlateformesOuvertes } from '../plateformesOuvertesApp.js';   // (22 déc., Julien) Leboncoin, Vestiaire et eBay « Bientôt » pour les clients
import '../natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };

// La connexion OFFICIELLE d'eBay : la même route que Paramètres → Comptes (`authurl`), puis la page d'eBay.
// (28 déc., v18-clics-app) Une connexion à la fois : un second toucher pendant que la première demande court ne repart pas
// (deux `authurl`, deux pages d'eBay ouvertes l'une sur l'autre).
let relierEbayEnCours = null;
export function relierEbay(opts = {}) {
  if (!passerPorteSite('ebay')) return Promise.resolve(false);   // (1er janv. 2027) hors de son offre : la feuille de l'offre, rien ne part
  if (relierEbayEnCours) return relierEbayEnCours;
  relierEbayEnCours = relierEbayUneFois(opts).finally(() => { setTimeout(() => { relierEbayEnCours = null; }, 1500); });
  return relierEbayEnCours;
}
async function relierEbayUneFois({ ajout = false } = {}) {
  try {
    const r = await fetch('/api/ebay', { method: 'POST', headers: { 'content-type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'authurl', state: 'vrm', ...(ajout ? { ajout: true } : {}) }) });
    const j = await r.json();
    if (j && j.ok && j.url) { window.location.href = j.url; return true; }
  } catch (_) { /* la page Comptes dit la panne */ }
  aller('?tab=settings&reglage=ebay');
  return false;
}

// LES LECTURES : celles de toujours, relues quand il REVIENT sur l'onglet de VRM (il était sur leboncoin.fr) et quand
// l'extension signale une lecture (`vrm:ext`, déjà écouté par `useComptesAutresSites`).
export function useMesSites({ comptesVinted, ecarte = () => false } = {}) {
  useExtVivante();
  const sansSouris = useSansSouris();
  const [autres, relireAutres] = useComptesAutresSites(true);
  const [lus, setLus] = React.useState(undefined);
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  const relire = React.useCallback((force) => {
    lireCapturesDetail(force ? { force: true } : undefined).then((d) => setLus(d ? d.by : null)).catch(() => setLus(null));
    if (force) relireAutres();
    setMaintenant(Date.now());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    relire(false);
    const f = () => { if (document.visibilityState === 'visible') relire(true); };
    window.addEventListener('focus', f); document.addEventListener('visibilitychange', f);
    const m = setInterval(() => setMaintenant(Date.now()), 60000);
    return () => { window.removeEventListener('focus', f); document.removeEventListener('visibilitychange', f); clearInterval(m); };
  }, [relire]);
  const vinted = comptesVinted === undefined ? undefined : Array.isArray(comptesVinted) ? comptesVinted.filter((a) => a && a.vinted_user_id != null && !ecarte(String(a.vinted_user_id))) : null;
  const etats = {
    vinted: etatSite('vinted', { comptes: vinted, lus, maintenant }),
    leboncoin: etatSite('leboncoin', { comptes: autres.leboncoin, maintenant }),
    vestiaire: etatSite('vestiaire', { comptes: autres.vestiaire, maintenant }),
    ebay: etatSite('ebay', { comptes: autres.ebay, maintenant }),
  };
  const faits = faitsExtensionApp(sansSouris);
  return { etats, ext: etatExtension(faits), telephone: !!sansSouris, maintenant, relire: () => relire(true) };
}

// « il y a 3 h » dans SA langue (l'âge d'une lecture, jamais une date inventée).
export function ageCourt(lu, maintenant = Date.now()) {
  if (lu == null) return '';
  const min = Math.max(0, Math.round((maintenant - lu) / 60000));
  if (min <= 1) return tr('ms.age.instant');
  if (min < 60) return tr('ms.age.min', { n: min });
  const h = Math.round(min / 60);
  if (h < 48) return tr('ms.age.h', { n: h });
  return tr('ms.age.j', { n: Math.round(h / 24) });
}

// Le geste d'une rangée, joué.
export function faireGesteSite(x, g, relire) {
  if (g.geste === 'relier-ebay') return relierEbay();
  if (g.geste === 'ouvrir') { try { window.open(LIENS_MES_SITES[x.site], '_blank', 'noopener'); } catch (_) {} return undefined; }
  if (g.geste === 'extension') return aller('?tab=extension');
  // Relié : l'ESPACE du site (ses cases : ventes, messages, annonces…) — l'entrée de navigation de chaque site, Leboncoin et Vestiaire compris.
  // (17 déc., train #2226) Chaque lien écrit en entier : audit-liens-ecrans vérifie que chacun mène à un écran qui existe.
  // (19 déc., onglets-sites) Vinted SEUL site prouvé : pas d'onglet Vinted, ses comptes vivent dans Mes comptes (src/ongletsChoix.js).
  if (g.geste === 'comptes' && x.site === 'vinted' && !sitesEspaces().includes('vinted')) return aller('?tab=vintedaccounts');   // (19 déc.) pas d'espace de site (un seul site, ou pas su) : Mes comptes
  if (g.geste === 'comptes') { const lien = { vinted: '?tab=espace_vinted', leboncoin: '?tab=espace_leboncoin', vestiaire: '?tab=espace_vestiaire', ebay: '?tab=espace_ebay' }[x.site]; return lien ? aller(lien) : undefined; }
  if (g.geste === 'relire') return relire && relire();
  return undefined;
}
const verbe = (g, ext, telephone) => {
  if (g.geste === 'extension') return telephone ? '' : tr(ext === 'absente' ? 'ms.g.installer' : ext === 'retard' ? 'ms.g.maj' : 'ms.g.voir');
  if (g.geste === 'relier-ebay') return tr('ms.g.relier');
  if (g.geste === 'ouvrir') return tr('ms.g.ouvrir');
  if (g.geste === 'relire') return tr('ms.g.relire');
  return '';
};
// La phrase d'UNE ligne (règle : sousTitreSite), dans SA langue.
const phraseSous = (st, maintenant) => {
  const morceau = (m) => (m.cle === 'ms.s.age' ? ageCourt(m.lu, maintenant) : tr(m.cle, m.vars));
  return st.suite ? morceau(st) + ' · ' + morceau(st.suite) : morceau(st);
};

// (17 déc., « le visuel est éteint ») Comme Réglages d'iPhone : la marque dans une tuile CLAIRE de 36 px (les quatre la même
// taille, le mot « ebay » lisible), le nom en blanc, UNE ligne grise lisible, à droite un chevron (rien à faire) ou une petite
// pilule (un geste). Au téléphone, un site que l'extension lit montre un chevron : il ouvre la feuille qui dit quoi faire.
function RangeeSite({ x, ext, telephone, maintenant, relire }) {
  const [feuille, setFeuille] = React.useState(false);
  const g = gesteSite(x, { ext, telephone });
  const v = verbe(g, ext, telephone);
  const st = sousTitreSite(x, { ext, telephone, maintenant });
  // (19 déc., audit de design : « l'état de chaque site est une phrase grise, pas un signal ») Relié et lu : l'état en PASTILLE avec
  // l'heure (« À jour · 20:01 », sinon l'âge de la lecture) ; la ligne grise garde le nombre de comptes. La règle (sousTitreSite) ne change pas.
  const etatLu = x.etat === 'relie' && st.suite ? st.suite : null;
  const sous = phraseSous(etatLu ? { ...st, suite: null } : st, maintenant);
  const heure = (lu) => { try { return new Date(lu).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const pastilleEtat = etatLu ? <Pastille>{etatLu.cle === 'ms.s.ajour' ? tr('ms.pastille.ajour', { h: heure(x.lu) }) : ageCourt(etatLu.lu, maintenant)}</Pastille> : null;
  const versFeuille = telephone && g.geste === 'extension';
  const nom = nomMarqueSite(x.site);
  return (
    <>
      <Rangee icone={<span className="ms-logo" data-ms-logo={x.site} aria-hidden="true"><MarqueSite site={x.site} taille={20} forme="serree" ton="encre"/></span>} titre={nom}
        sousTitre={sous} pastille={pastilleEtat}
        fin={g.geste === 'comptes' || versFeuille ? 'chevron' : v ? <span className="ms-touche" data-ms-touche="">{v}</span> : undefined}
        onClick={versFeuille ? () => setFeuille(true) : g.geste ? () => faireGesteSite(x, g, relire) : undefined}
        className="ms-rangee"
        attrs={{ 'data-ms-site': x.site, 'data-ms-etat': x.etat, 'data-ms-geste': g.geste || '', 'data-ms-n': x.n == null ? '' : String(x.n) }}/>
      {versFeuille ? (
        <Feuille ouverte={feuille} onFermer={() => setFeuille(false)} titre={nom} attrs={{ 'data-ms-feuille': x.site }}>
          <p className="ms-feuille-texte">{tr('ms.f.texte', { site: nom })}</p>
          <Bouton variante="teinte" onClick={() => { setFeuille(false); aller('?tab=extension'); }} attrs={{ 'data-ms-feuille-ext': '' }}>{tr('ms.f.extension')}</Bouton>
        </Feuille>
      ) : null}
    </>
  );
}

// ── LA PAGE ──────────────────────────────────────────────────────────────────
export function EcranMesSites({ comptesVinted, ecarte }) {
  useLangue();
  const s = useMesSites({ comptesVinted, ecarte });
  const pf = usePlateformesOuvertes();
  const plateformes = (lirePlateformes(load(CLE_PLATEFORMES, null)) || {}).sites || null;
  // Ses sites d'abord (« Où vends-tu ? »), dans l'ordre fixe ; les autres dessous. Chaque site a SA place : rien ne bouge.
  // (22 déc.) Une plateforme fermée à ce compte : en dernier, « Bientôt », sa marque, AUCUN geste.
  const ouverts = SITES_MES_SITES.filter((x) => !pf.estBientot(x));
  const bientot = SITES_MES_SITES.filter((x) => pf.estBientot(x) && !plateformeCachee(x));   // (30 déc., lancement) une plateforme cachée : la seule ligne « Bientôt » (BientotLigne)
  const siens = ouverts.filter((x) => !plateformes || plateformes.includes(x));
  const autres = ouverts.filter((x) => !siens.includes(x));
  const relies = SITES_MES_SITES.filter((x) => s.etats[x].etat === 'relie' || s.etats[x].etat === 'arouvrir').length;
  const rangee = (k) => <RangeeSite key={k} x={s.etats[k]} ext={s.ext} telephone={s.telephone} maintenant={s.maintenant} relire={s.relire}/>;
  return (
    <Page titre={tr('ms.titre')} className="vrm-colonne-lecture" attrs={{ 'data-mes-sites': String(relies), 'data-ms-ext': s.ext || '' }}>
      {/* Pas d'en-tête « Tes sites » : il répétait le grand titre « Mes sites ». */}
      <Groupe attrs={{ 'data-ms-groupe': 'siens' }}>{siens.map(rangee)}</Groupe>
      {autres.length ? <Groupe titre={tr('ms.g.autres')} attrs={{ 'data-ms-groupe': 'autres' }}>{autres.map(rangee)}</Groupe> : null}
      {bientot.length ? <Groupe titre={tr('pf.bientot.groupe')} attrs={{ 'data-ms-groupe': 'bientot' }}>{bientot.map((k) => <Rangee key={k}
        icone={<span className="ms-logo" data-ms-logo={k} aria-hidden="true"><MarqueSite site={k} taille={20} forme="serree" ton="encre"/></span>}
        titre={nomMarqueSite(k)} sousTitre={siteAvecAttente(k) ? tr('pf.bientot') : ''} fin={siteAvecAttente(k) ? <PreviensCourt site={k}/> : <Pastille>{tr('pf.bientot')}</Pastille>} attrs={{ 'data-ms-site': k, 'data-plateforme-bientot': k }}/>)}</Groupe> : null}
      <BientotLigne/>
      <Pourquoi>{tr('ms.pourquoi')}</Pourquoi>
    </Page>
  );
}

// ── L'ENTRÉE D'AUJOURD'HUI ───────────────────────────────────────────────────
function CarteLue({ comptesVinted, onMasquer }) {
  useLangue();
  const s = useMesSites({ comptesVinted });
  const pf = usePlateformesOuvertes();
  // (22 déc.) Jamais « relie ton compte » pour une plateforme « Bientôt » : la liste ne garde que les plateformes ouvertes.
  const plateformes0 = (lirePlateformes(load(CLE_PLATEFORMES, null)) || {}).sites || null;
  const plateformes = plateformes0 ? plateformes0.filter((x) => !pf.estBientot(x)) : plateformes0;
  // (30 déc., banc onglets-v3 V1) Encore en lecture : un repère invisible (rien de dessiné) — Ma journée y tient le robot posé dessous.
  if (!entreeAMontrer({ etats: s.etats, plateformes })) return SITES_MES_SITES.some((x) => !s.etats[x] || s.etats[x].etat === 'lecture') ? <span hidden data-ms-lecture=""/> : null;
  const manque = sitesARelier(s.etats, plateformes).filter((x) => !plateformeCachee(x));
  const noms = manque.map(nomMarqueSite);
  return (
    <Groupe className="ms-carte" attrs={{ 'data-ms-carte': manque.join(',') }}>
      {/* L'en-tête est une RANGÉE (sans icône) : son titre part de la même verticale que la marque de la rangée du dessous, quel
          que soit le dessin (v3, v4, ordinateur) — banc mes-sites S5e. */}
      <Rangee className="ms-carte-tete" titre={<span className="ms-carte-titre" role="heading" aria-level={2}>{tr('ms.carte.titre')}</span>}
        fin={<BoutonIcone libelle={tr('ms.carte.masquer')} icone={<Glyphe nom="close" taille={16}/>} onClick={onMasquer} attrs={{ 'data-ms-masquer': '' }}/>}/>
      <Rangee icone={<span className="ms-pile" aria-hidden="true">{manque.slice(0, 3).map((x) => <MarqueSite key={x} site={x} taille={24} forme="tuile" ton="encre"/>)}</span>}
        titre={noms.length > 2 ? tr('ms.carte.plusieurs', { premier: noms[0], n: noms.length - 1 }) : noms.join(', ')}
        sousTitre={tr('ms.carte.sous', { n: manque.length })} fin="chevron" onClick={() => aller('?tab=messites')} attrs={{ 'data-ms-carte-ouvrir': '' }}/>
    </Groupe>
  );
}
export function CarteMesSites({ comptesVinted }) {
  const proprio = useEstProprietaire();
  const [reglage, setReglage] = useStateCle(CLE_MES_SITES, () => load(CLE_MES_SITES, null));
  // Ce qui ne demande aucune lecture, d'abord : fermée pour de bon, mode exemple, ou « Premiers pas » visible (il dit déjà les sites).
  const pp = carteAMontrer({ etat: { total: 1 }, reglage: load(CLE_BIEN_DEMARRER, null), proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), parcours: lireParcoursNouveau(load(CLE_PARCOURS_NOUVEAU, null)) });
  if (pp || exempleActif() || (reglage && reglage.masque)) return null;
  const fermer = () => { const v = { masque: true, at: new Date().toISOString() }; save(CLE_MES_SITES, v); setReglage(v); };
  return <CarteLue comptesVinted={comptesVinted} onMasquer={fermer}/>;
}

// ── L'ONGLET D'UN SITE SANS COMPTE ───────────────────────────────────────────
// Lu et SANS compte sur ce site ⇒ son geste « Relier » ; tout autre état (on lit, pas su, relié) ⇒ l'espace tel quel.
export function SiteARelier({ site, comptesVinted, ecarte, children }) {
  useLangue();
  const s = useMesSites({ comptesVinted, ecarte });
  const x = s.etats[site];
  if (!x || (x.etat !== 'pasrelie' && x.etat !== 'arelier')) return children;
  const g = gesteSite(x, { ext: s.ext, telephone: s.telephone });
  return (
    <Page titre={nomMarqueSite(site)} className="vrm-colonne-lecture" attrs={{ 'data-espace-site': site, 'data-ms-relier': site, 'data-ms-geste': g.geste || '' }}>
      <Vide icone={<MarqueSite site={site} taille={32} forme="tuile" ton="encre"/>} phrase={tr('ms.vide.phrase', { site: nomMarqueSite(site) })}
        detail={tr(g.phrase, { site: nomMarqueSite(site), age: '' })}
        action={<Bouton variante="plein" onClick={() => faireGesteSite(x, g, s.relire)} attrs={{ 'data-ms-relier-geste': g.geste || '' }}>{verbe(g, s.ext, s.telephone) || tr(g.geste === 'extension' ? 'ms.f.extension' : 'ms.g.relier')}</Bouton>}/>
      <Groupe><Rangee titre={tr('ms.titre')} sousTitre={tr('ms.vide.tous')} fin="chevron" onClick={() => aller('?tab=messites')} attrs={{ 'data-ms-vers-mes-sites': '' }}/></Groupe>
    </Page>
  );
}

export default EcranMesSites;
