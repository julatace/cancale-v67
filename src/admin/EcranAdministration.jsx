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
import { Page, Groupe, Rangee, Segmente, Vide, Bouton, Pourquoi } from '../natif/index.js';
import { enTeteSession, useProprietaireLu, relireProprietaire, DEMANDE_REGLAGE_SOUS, Icon } from '../App.jsx';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { lazySur } from '../chargementSur.js';
import { ChoixVoirComme } from '../abonnement/VoirComme.jsx';   // (23 déc.) « Voir comme » un client d'une offre   // jamais un React.lazy nu (audit-ouverture) : un morceau raté se relance, « Mettre à jour VRM » sinon

const TableauProprietaire = lazySur(() => import('../composants/TableauProprietaire.jsx').then((m) => ({ default: m.TableauProprietaire })));
const VueEnsemble = lazySur(() => import('./VueEnsemble.jsx'));
const PilotageUsage = lazySur(() => import('../composants/PilotageUsage.jsx'));
const AdminTechnique = lazySur(() => import('../composants/AdminTechnique.jsx'));
const OuvrirPaiements = lazySur(() => import('../composants/OuvrirPaiements.jsx').then((m) => ({ default: m.OuvrirPaiements })));
const Statistiques = lazySur(() => import('./Statistiques.jsx'));
const TableauAffiliation = lazySur(() => import('../affiliation/TableauAffiliation.jsx'));   // (23 déc.) l'affiliation : parrains, créateurs, virements du mois
const DemandesAideRecues = lazySur(() => import('../composants/EcrireSupport.jsx').then((m) => ({ default: m.DemandesAideRecues })));

// (23 déc., lancement) + « Demandes » : les demandes « Écrire à VRM » (texte masqué, diagnostic, capture sur SON accord).
// (23 déc., affiliation) + « Affiliation » : parrains, créateurs, virements du mois.
export const ONGLETS_ADMIN = Object.freeze(['pilotage', 'demandes', 'stats', 'affiliation', 'usage', 'technique', 'paiements']);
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
  const [onglet, poserOnglet] = React.useState(ongletMemorise);
  const choisir = (k) => { poserOnglet(k); try { localStorage.setItem(CLE_ONGLET, k); } catch (_) {} };
  const etat = proprio === true ? 'oui' : proprio === false ? 'non' : proprio === null ? 'pas-su' : 'lecture';
  return (
    <Page titre={tr('adm.titre')} className="vrm-colonne-lecture" attrs={{ 'data-admin-ecran': etat }}>
      {proprio === undefined ? <Vide icone={<Icon name="key" size={28}/>} phrase={tr('adm.verif')}/> : null}
      {proprio === null ? <Vide icone={<Icon name="key" size={28}/>} phrase={tr('adm.pasSu')}
        action={<Bouton variante="teinte" onClick={relireProprietaire} attrs={{ 'data-admin-reessayer': '' }}>{tr('adm.reessayer')}</Bouton>}/> : null}
      {proprio === false ? <Vide icone={<Icon name="key" size={28}/>} phrase={tr('adm.reserve')}/> : null}
      {proprio === true ? (<>
        {/* (23 déc., lancement) six onglets : la rangée de pilules qui défile (le segmenté capsule tient 2 à 5 choix) */}
        <Segmente forme="pilules" libelle={tr('adm.onglets')} valeur={onglet} onChange={choisir}
          options={ONGLETS_ADMIN.map((k) => ({ cle: k, libelle: tr('adm.o.' + k), attrs: { 'data-admin-onglet': k } }))}/>
        <div className="vrm-admin-panneau" data-admin-panneau={onglet} style={{ margin: '12px 16px 0' }}>
          <React.Suspense fallback={<Vide phrase={tr('adm.verif')}/>}>
            {onglet === 'pilotage' ? <TableauProprietaire entetes={enTeteSession} PanneEl={EtatPanne} sansTete/> : null}
            {onglet === 'demandes' ? <DemandesAideRecues entetes={enTeteSession} PanneEl={EtatPanne}/> : null}
            {onglet === 'usage' ? <><VueEnsemble entetes={enTeteSession}/><PilotageUsage entetes={enTeteSession}/></> : null}
            {onglet === 'stats' ? <Statistiques entetes={enTeteSession}/> : null}
            {onglet === 'affiliation' ? <TableauAffiliation entetes={enTeteSession}/> : null}
            {onglet === 'technique' ? <AdminTechnique entetes={enTeteSession} proprio/> : null}
            {onglet === 'paiements' ? <OuvrirPaiements entetes={enTeteSession}/> : null}
          </React.Suspense>
        </div>
        <div style={{ marginTop: 16 }}><ChoixVoirComme ecran="admin"/></div>
        <Groupe attrs={{ 'data-admin-autres': '' }}>
          <Rangee icone={<Icon name="menu" size={22}/>} titre={tr('adm.autres')} sousTitre={tr('adm.autres.sous')} fin="chevron" onClick={autresOutils} attrs={{ 'data-admin-autres-ouvrir': '' }}/>
        </Groupe>
      </>) : null}
      <Pourquoi>{tr('adm.pourquoi')}</Pourquoi>
    </Page>
  );
}
