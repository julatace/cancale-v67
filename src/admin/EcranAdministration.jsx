// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « ADMINISTRATION » — L'ÉCRAN DU PROPRIÉTAIRE (22 déc. 2026, admin-visible)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « plutôt dans les 3 petits points pour moi ». Ouvert par le Menu « ⋯ » (téléphone) et la colonne de gauche
// (ordinateur), `?tab=administration`. UN écran à onglets, les panneaux d'hier tels quels (aucun second chemin de lecture) :
//   Pilotage  = src/composants/TableauProprietaire.jsx (comptes, activité, abonnés — AdminComptes et AdminActivite dedans)
//   Usage     = src/admin/VueEnsemble.jsx + src/composants/PilotageUsage.jsx
//   Stats     = src/admin/Statistiques.jsx (lot admin-stats : onze onglets, dont « Coûts et recettes »)
//   Technique = src/composants/AdminTechnique.jsx
//   Paiements = src/composants/OuvrirPaiements.jsx
// « Autres outils » ouvre Paramètres › Aide › Administration (signalements, demandes, avis, démo, galerie des pop-ups).
// La PORTE : `useProprietaireLu` (src/App.jsx) — une réponse LUE de la base, jamais la mémoire de l'appareil ; chaque route
// refuse aussi tout autre compte (403). En cours ⇒ « Je vérifie » ; pas su ⇒ la raison et « Réessayer » ; pas propriétaire ⇒
// une phrase, rien d'autre. Chargé à la demande (budget-vitesse).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Groupe, Rangee, Vide, Bouton, Pourquoi, useContenuLarge } from '../natif/index.js';
import { enTeteSession, askConfirm, toast, useProprietaireLu, relireProprietaire, DEMANDE_REGLAGE_SOUS, Icon } from '../App.jsx';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { lazySur } from '../chargementSur.js';
import './administration.css';
import './cadres.css';   // (26 déc.) les cadres, les chiffres, les graphiques
import { ChoixVoirComme } from '../abonnement/VoirComme.jsx';   // (23 déc.) « Voir comme » un client d'une offre   // jamais un React.lazy nu (audit-ouverture) : un morceau raté se relance, « Mettre à jour VRM » sinon

const TableauProprietaire = lazySur(() => import('../composants/TableauProprietaire.jsx').then((m) => ({ default: m.TableauProprietaire })));
const VueEnsemble = lazySur(() => import('./VueEnsemble.jsx'));
const RappelGrowthCheck = lazySur(() => import('./RappelGrowthCheck.jsx'));   // (24 déc., ebay-quota) le rappel « Growth Check » d'eBay
const PilotageUsage = lazySur(() => import('../composants/PilotageUsage.jsx'));
const AdminTechnique = lazySur(() => import('../composants/AdminTechnique.jsx'));
const OuvrirPaiements = lazySur(() => import('../composants/OuvrirPaiements.jsx').then((m) => ({ default: m.OuvrirPaiements })));
const Statistiques = lazySur(() => import('./Statistiques.jsx'));
const RetractationsAdmin = lazySur(() => import('../abonnement/Retractation.jsx').then((m) => ({ default: m.RetractationsAdmin })));   // (26 déc.) à rendre, sur SON toucher
const TableauAffiliation = lazySur(() => import('../affiliation/TableauAffiliation.jsx'));   // (23 déc.) l'affiliation : parrains, créateurs, virements du mois
const EcranAnimations = lazySur(() => import('./animations/EcranAnimations.jsx'));   // (27 déc., Julien) toutes les animations d'un utilisateur, à rejouer
const EcranParcoursClient = lazySur(() => import('./parcoursClient/EcranParcoursClient.jsx'));   // (28 déc., Julien) le parcours d'un nouveau client, étape par étape
const DemandesAideRecues = lazySur(() => import('../composants/EcrireSupport.jsx').then((m) => ({ default: m.DemandesAideRecues })));

// (23 déc., parametres-coherence — Julien : « un onglet admin en vrai », « que tout soit clair ») Des SECTIONS nommées par ce qu'on
// vient y voir (comme Réglages d'iPhone) au lieu de six onglets aux noms techniques : l'ordre, le nom et l'icône de chacune. Les
// panneaux montés sont les mêmes (aucune lecture ajoutée) ; `data-admin-onglet` garde la clé d'hier (liens, bancs).
// (23 déc., lancement) + « Demandes » : les demandes « Écrire à VRM » (texte masqué, diagnostic, capture sur SON accord).
export const ONGLETS_ADMIN = Object.freeze(['pilotage', 'demandes', 'paiements', 'stats', 'affiliation', 'usage', 'animations', 'parcours-client', 'technique']);
const ICONE_SECTION = Object.freeze({ pilotage: 'users', demandes: 'chat', paiements: 'euro', stats: 'chart', affiliation: 'cadeau', usage: 'usage', animations: 'play', 'parcours-client': 'nouveauCompte', technique: 'pulse' });
const CLE_ONGLET = 'vrm_admin_onglet';   // une commodité de CET appareil (l'onglet rouvert), jamais une donnée
// L'onglet demandé par le lien (l'e-mail d'une demande : `?onglet=demandes`), sinon celui rouvert sur CET appareil.
const ongletMemorise = () => {
  try { const u = new URLSearchParams(window.location.search).get('onglet'); if (ONGLETS_ADMIN.includes(u)) return u; } catch (_) {}
  // L'adresse est nettoyée par l'app avant que l'écran (chargé à la demande) monte : l'onglet du lien y est gardé (App.jsx).
  try { const l = sessionStorage.getItem('vrm_admin_onglet_lien'); sessionStorage.removeItem('vrm_admin_onglet_lien'); if (ONGLETS_ADMIN.includes(l)) return l; } catch (_) {}
  try { const v = localStorage.getItem(CLE_ONGLET); return ONGLETS_ADMIN.includes(v) ? v : 'pilotage'; } catch (_) { return 'pilotage'; }
};

function autresOutils() {
  DEMANDE_REGLAGE_SOUS.id = 'aide-admin';
  try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings' })); } catch (_) {}
  try { window.dispatchEvent(new Event('vrm:reglage-sous')); } catch (_) {}
}

export default function EcranAdministration() {
  useLangue();
  const proprio = useProprietaireLu();
  const large = useContenuLarge();
  const [onglet, poserOnglet] = React.useState(ongletMemorise);
  // Au téléphone : la liste des sections d'abord ; une section touchée s'ouvre seule, « ‹ Administration » y ramène.
  // À l'ordinateur : la liste à gauche, la section à droite (la dernière ouverte sur CET appareil).
  const [ouverte, poserOuverte] = React.useState(false);
  const choisir = (k) => { poserOnglet(k); poserOuverte(true); try { localStorage.setItem(CLE_ONGLET, k); } catch (_) {} };
  const etat = proprio === true ? 'oui' : proprio === false ? 'non' : proprio === null ? 'pas-su' : 'lecture';
  const montrerListe = large || !ouverte;
  const montrerPanneau = large || ouverte;
  const liste = (<>
    {proprio === true ? <React.Suspense fallback={null}><RappelGrowthCheck entetes={enTeteSession}/></React.Suspense> : null}
    <Groupe titre={tr('adm.onglets')} attrs={{ 'data-admin-sections': '' }}>
      {ONGLETS_ADMIN.map((k) => (
        <Rangee key={k} icone={<Icon name={ICONE_SECTION[k]} size={22}/>} titre={tr('adm.s.' + k)} sousTitre={tr('adm.s.' + k + '.sous')} fin="chevron"
          selectionnee={large && onglet === k} onClick={() => choisir(k)}
          attrs={{ 'data-admin-onglet': k, 'aria-current': large && onglet === k ? 'true' : undefined }}/>
      ))}
      <Rangee icone={<Icon name="help" size={22}/>} titre={tr('adm.autres')} sousTitre={tr('adm.autres.sous')} fin="chevron" onClick={autresOutils} attrs={{ 'data-admin-autres-ouvrir': '' }}/>
    </Groupe>
  </>);
  const panneau = (
    <div className="vrm-admin-panneau" data-admin-panneau={onglet}>
      {!large ? (
        <Groupe attrs={{ 'data-admin-retour': '' }}>
          <Rangee icone={<Icon name="chevron" size={18} style={{ transform: 'scaleX(-1)' }}/>} titre={tr('adm.s.' + onglet)} onClick={() => poserOuverte(false)} attrs={{ 'data-admin-retour-liste': '', 'aria-label': tr('adm.retour') + ' · ' + tr('adm.s.' + onglet) }}/>
        </Groupe>
      ) : null}
      <h2 className={'vrm-admin-section-titre' + (large ? '' : ' vrm-sr-seul')}>{tr('adm.s.' + onglet)}</h2>
      <React.Suspense fallback={<Vide phrase={tr('adm.verif')}/>}>
        {onglet === 'pilotage' ? <TableauProprietaire entetes={enTeteSession} PanneEl={EtatPanne} sansTete/> : null}
        {onglet === 'demandes' ? <><RetractationsAdmin entetes={enTeteSession} confirmer={askConfirm} dire={toast}/><DemandesAideRecues entetes={enTeteSession} PanneEl={EtatPanne}/></> : null}
        {onglet === 'usage' ? <><VueEnsemble entetes={enTeteSession}/><PilotageUsage entetes={enTeteSession}/></> : null}
        {onglet === 'stats' ? <Statistiques entetes={enTeteSession}/> : null}
        {onglet === 'affiliation' ? <TableauAffiliation entetes={enTeteSession}/> : null}
        {onglet === 'animations' ? <EcranAnimations/> : null}
        {onglet === 'parcours-client' ? <EcranParcoursClient/> : null}
        {onglet === 'technique' ? <AdminTechnique entetes={enTeteSession} proprio/> : null}
        {onglet === 'paiements' ? <OuvrirPaiements entetes={enTeteSession}/> : null}
      </React.Suspense>
    </div>
  );
  return (
    <Page titre={tr('adm.titre')} className={large ? '' : 'vrm-colonne-lecture'} attrs={{ 'data-admin-ecran': etat, 'data-admin-vue': large ? 'deux' : ouverte ? 'section' : 'liste' }}>
      {proprio === undefined ? <Vide icone={<Icon name="key" size={28}/>} phrase={tr('adm.verif')}/> : null}
      {proprio === null ? <Vide icone={<Icon name="key" size={28}/>} phrase={tr('adm.pasSu')}
        action={<Bouton variante="teinte" onClick={relireProprietaire} attrs={{ 'data-admin-reessayer': '' }}>{tr('adm.reessayer')}</Bouton>}/> : null}
      {proprio === false ? <Vide icone={<Icon name="key" size={28}/>} phrase={tr('adm.reserve')}/> : null}
      {proprio === true ? (
        <div className={'vrm-admin-corps' + (large ? ' is-deux' : '')}>
          {montrerListe ? <div className="vrm-admin-liste">{liste}<div style={{ marginTop: 16 }}><ChoixVoirComme ecran="admin"/></div></div> : null}
          {montrerPanneau ? panneau : null}
        </div>
      ) : null}
      <Pourquoi>{tr('adm.pourquoi')} {tr('vc.titre')} : {tr('vc.pied')}</Pourquoi>
    </Page>
  );
}
