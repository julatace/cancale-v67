// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ESPACE D'UN SITE (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes, c'est débile »).
// L'onglet Vinted, Leboncoin ou Vestiaire de la barre au choix (src/ongletsChoix.js) ouvrait la seule tâche Ventes filtrée
// sur le site. Il ouvre désormais SON espace, comme l'onglet eBay : le grand titre du site, puis une liste (icône + un mot + ›)
// de tout ce que VRM sait faire sur ce site. Chaque rangée ouvre l'écran QUI EXISTE déjà, filtré sur le site (la même
// navigation que les liens `?tab=plat_<site>&section=…`, src/navigationTache.js) : cet écran ne refait aucune règle.
// (17 déc., sites-suite — audit S1.6, « comme l'espace eBay ») Leboncoin et Vestiaire : un EN-TÊTE qui dit l'état (le compte, relié
// ou à rouvrir, lu quand — la règle de « Mes sites », src/mesSites/regle.js), QUATRE CASES aux nombres vivants (en ligne · à envoyer ·
// ventes du mois · messages, src/mesSites/espace.js : chaque nombre DEMANDÉ à son propriétaire, « — » quand on ne sait pas, jamais 0),
// puis les gestes. Les cases ont une place FIXE (squelette pendant la lecture) : rien ne bouge quand un nombre arrive.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Groupe, Rangee } from '../natif/index.js';
import { IconeV3, ListeGroupee, LigneListe } from '../natif/v3.jsx';
import { DuoCases } from '../natif/v4.jsx';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { useSourcesCarte, LiveStatsCarte, REGLES_CARTE, SUPABASE_URL, lireTout, lireBaseRelue, useComptesAutresSites } from '../App.jsx';
import { valeurChiffre, sansCompteSur } from '../design/carteChiffres.js';
import { lireAutresSitesStats } from '../lectureAutresSites.js';
import { filsLbcDe, filsVcDe } from '../aDistance/miroir.js';
import { aPseudoLu } from '../comptesLies.js';
import { rangsSansPseudo } from '../aDistance/comptesParSite.js';
import { useMesSites, ageCourt } from '../mesSites/MesSites.jsx';
import { gesteSite, LIENS_MES_SITES } from '../mesSites/regle.js';
import { SITES_ESPACE_RICHE, CIBLE_CASE, casesEspace, aRepondre } from '../mesSites/espace.js';
import '../mesSites/mes-sites.css';

// Les rubriques de chaque site : [clé, icône v3, où mener]. `section` : la tâche filtrée sur le site ; `vue` : un écran à part.
export const RUBRIQUES_SITE = Object.freeze({
  vinted: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['achats', 'colis', { section: 'achats' }],
    ['messages', 'message', { section: 'messages' }], ['favoris', 'etiquette', { vue: 'favoris' }], ['republier', 'repub', { vue: 'republier' }]],
  leboncoin: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }]],
  vestiaire: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }]],
});
export const SITES_ESPACE = Object.freeze(Object.keys(RUBRIQUES_SITE));

// ── Les nombres (lectures de toujours, projetées) ────────────────────────────
// « À envoyer » et « Ventes du mois » : la carte des chiffres sur CE site (les mêmes nombres que Ma journée et Ventes).
function useCarteSite(site) {
  const live = React.useContext(LiveStatsCarte);
  const S = useSourcesCarte(live);
  const sel = { site, compte: null, periode: null };
  const lire = (id) => {
    const v = sansCompteSur(valeurChiffre(id, { id, p: 'mois' }, S, sel, REGLES_CARTE, Date.now()), S) || {};
    return v.valeur != null ? { n: v.valeur, partiel: !!v.partiel } : v.raison === 'encours' ? undefined : null;
  };
  return { aposter: lire('aposter'), ventes: lire('ventes') };
}
const CLE_EN_LIGNE = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };

// La lecture des conversations Vestiaire passe par la même porte que « Mes comptes » (la ligne `vc_messages`, projetée).
async function lireBoitesVc(ids) {
  const [r, m] = await Promise.all([
    lireTout('id=like.vc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu').catch(() => null),
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_messages&select=conversations:data->conversations`).catch(() => null),
  ]);
  if (!Array.isArray(r) || !Array.isArray(m)) return null;
  return ids.map((id) => filsVcDe(r, m[0] && m[0].conversations, id));
}

function EnTeteSite({ site, x, comptes, ext, telephone, maintenant, relire }) {
  const g = gesteSite(x, { ext, telephone });
  // Un compte au pseudo LU d'abord (un compte sans pseudo se dit par son numéro) ; l'ordre de la lecture sinon.
  // Le nom à l'écran : le pseudo lu, sinon « Compte Leboncoin 1 » (rang stable par identifiant) — jamais un identifiant brut.
  const rangs = rangsSansPseudo((Array.isArray(comptes) ? comptes : []).map((c) => ({ site, id: c.id, nom: c.nom })), aPseudoLu);
  const nomDe = (c) => (aPseudoLu(c.nom) ? String(c.nom).trim() : tr('mc.compteSite', { site: nomMarqueSite(site), n: rangs.get(site + ':' + c.id) || 1 }));
  const noms = Array.isArray(comptes) ? [...comptes].sort((a, b) => (aPseudoLu(b.nom) ? 1 : 0) - (aPseudoLu(a.nom) ? 1 : 0) || (rangs.get(site + ':' + a.id) || 0) - (rangs.get(site + ':' + b.id) || 0)).map(nomDe) : [];
  const titre = noms.length > 1 ? tr('ms.esp.comptes', { premier: noms[0], n: noms.length - 1 }) : noms[0] || nomMarqueSite(site);
  const etat = x.etat === 'relie' ? tr('ms.e.relie', { n: x.n || 0 }) : tr('ms.e.' + x.etat);
  const phrase = tr(g.phrase, { age: ageCourt(x.lu, maintenant), site: nomMarqueSite(site) });
  const ouvrir = () => { if (g.geste === 'relire') { if (relire) relire(); return; } try { window.open(LIENS_MES_SITES[site], '_blank', 'noopener'); } catch (_) {} };
  return (
    <Groupe attrs={{ 'data-esp-tete': site }}>
      <Rangee icone={<MarqueSite site={site} taille={32} forme="tuile" ton="encre"/>} titre={titre}
        sousTitre={<span className="ms-etat" data-ms-etat-mot={x.etat}><span className="ms-point" aria-hidden="true"/>{etat}</span>}
        note={phrase.trim() || '\u00a0'}
        fin={<span className="ms-verbe">{g.geste === 'relire' ? tr('ms.g.relire') : tr('ms.g.ouvrir')}{g.geste === 'relire' ? null : <span aria-hidden="true">{' ↗'}</span>}</span>}
        onClick={ouvrir} className="ms-rangee"
        attrs={{ 'data-ms-etat': x.etat, 'data-esp-comptes': Array.isArray(comptes) ? String(comptes.length) : '' }}/>
    </Groupe>
  );
}

function EspaceRiche({ site, onAller }) {
  useLangue();
  const s = useMesSites({});
  const [autres] = useComptesAutresSites(true);
  const comptes = autres === undefined ? undefined : autres && Array.isArray(autres[site]) ? autres[site].filter((c) => c && !c.nonIdentifie) : null;
  const carte = useCarteSite(site);
  const { enLigne } = useNombresSiteLu(site);
  const boites = useBoitesSite(site, comptes);
  const cases = casesEspace({ enLigne, aposter: carte.aposter, ventes: carte.ventes, messages: aRepondre(boites) });
  const x = s.etats[site];
  const l = RUBRIQUES_SITE[site] || [];
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site, 'data-esp-riche': site }}>
      <EnTeteSite site={site} x={x} comptes={comptes} ext={s.ext} telephone={s.telephone} maintenant={s.maintenant} relire={s.relire}/>
      <DuoCases attrs={{ 'data-esp-cases': site }} cases={cases.map((c) => ({
        cle: c.cle, libelle: tr('ms.esp.case.' + c.cle),
        valeur: c.etat === 'lecture' ? undefined : c.etat === 'passu' ? null : nombre(c.n) + (c.partiel ? '+' : ''),
        onClick: () => onAller && onAller(CIBLE_CASE[c.cle]),
        attrs: { 'data-esp-case': c.cle, 'data-esp-etat': c.etat, 'data-n': c.n == null ? '' : String(c.n) },
      }))}/>
      <ListeGroupee attrs={{ 'data-espace-site-rubriques': site }}>
        {l.map(([cle, icone, ou]) => (
          <LigneListe key={cle} icone={<IconeV3 nom={icone}/>} titre={tr('onglets.espace.' + cle)} fin="chevron"
            onClick={() => onAller && onAller(ou)} attrsCorps={{ 'data-espace-site-rubrique': cle }}/>
        ))}
      </ListeGroupee>
    </Page>
  );
}

// « En ligne » lu une fois à l'ouverture de l'espace.
function useNombresSiteLu(site) {
  const [enLigne, setEnLigne] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    setEnLigne(undefined);
    lireAutresSitesStats().then((r) => { if (vivant) setEnLigne(r && r.enLigne ? r.enLigne[CLE_EN_LIGNE[site]] : null); }, () => { if (vivant) setEnLigne(null); });
    return () => { vivant = false; };
  }, [site]);
  return { enLigne };
}
// Les boîtes de ses comptes (une liste de fils par compte) : undefined on lit · null pas su · [fils | null].
function useBoitesSite(site, comptes) {
  const [v, setV] = React.useState(undefined);
  const ids = Array.isArray(comptes) ? comptes.map((c) => String(c.id)) : null;
  const cle = comptes === undefined ? '' : ids ? ids.join(',') : 'passu';
  React.useEffect(() => {
    if (cle === '') { setV(undefined); return undefined; }
    if (cle === 'passu' || !ids.length) { setV(null); return undefined; }
    let vivant = true;
    setV(undefined);
    const p = site === 'leboncoin'
      ? lireTout('id=like.lbc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu,dm:meta->>dernierDeMoi,compte:meta->>compte').then((r) => (Array.isArray(r) ? ids.map((id) => filsLbcDe(r, id)) : null))
      : lireBoitesVc(ids);
    p.then((x) => { if (vivant) setV(x == null ? null : x); }, () => { if (vivant) setV(null); });
    return () => { vivant = false; };
  }, [site, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

function EspaceListe({ site, onAller }) {
  const l = RUBRIQUES_SITE[site] || [];
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site }}>
      <ListeGroupee attrs={{ 'data-espace-site-rubriques': site }}>
        {l.map(([cle, icone, ou]) => (
          <LigneListe key={cle} icone={<IconeV3 nom={icone}/>} titre={tr('onglets.espace.' + cle)} fin="chevron"
            onClick={() => onAller && onAller(ou)} attrsCorps={{ 'data-espace-site-rubrique': cle }}/>
        ))}
      </ListeGroupee>
    </Page>
  );
}

export default function EspaceSite({ site, onAller }) {
  return SITES_ESPACE_RICHE.includes(site) ? <EspaceRiche site={site} onAller={onAller}/> : <EspaceListe site={site} onAller={onAller}/>;
}
