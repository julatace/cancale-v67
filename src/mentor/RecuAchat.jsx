// ── LE REÇU D'UN ACHAT : la mention de la ligne, le conseiller de la fiche, le résumé de Factures (15 déc. 2026) ───────────
// Julien : « je peux voir l'achat, le montant, le point relais, le numéro de suivi, mais pas la facture. Montre-le à
// l'utilisateur pour lui dire de connecter son adresse mail, pour avoir une preuve d'achat ». La règle : src/mentor/regle.js.
//   · la LIGNE (Achats) : « Pas de reçu » / « Reçu attendu » (la fiche dit « Reçu pas encore arrivé. »), un texte dans une ligne qui existe déjà (rien ne bouge) ;
//   · la FICHE de l'achat (ouverte depuis la ligne) : le conseiller, sa phrase, SA touche (« Recevoir mes reçus » ou
//     « Attestation »), « Pourquoi ? » ;
//   · ARGENT → FACTURES : UN résumé « 12 achats sans reçu cette année · Recevoir mes reçus », en fin de page (rien dessous ne
//     bouge quand il arrive ou part), seulement pour les achats sans reçu FAUTE DE BOÎTE (le reste n'est pas une connexion).
import React from 'react';
import { tr } from '../i18n/index.js';
import Conseiller, { MentionLigne } from './Conseiller.jsx';
import DansFiche, { useFicheOuverte } from '../DansFiche.jsx';
import { cleLigne } from '../ficheLigne.js';
import { gesteRecu, resumeRecus, etatRecuAchat } from './regle.js';
import { useBoiteRecus } from './useBoite.js';
import { mentionRecu, recuEnRetard } from './mention.js';
export { mentionRecu };
import { ouvrirEmailsRelier, relierBoiteDe, generateAchatJustificatif, fetchEmailAchats, recusAchatDe, load } from '../App.jsx';
import { indexRecusParTransaction } from '../../api/_lib/recu-achat.js';

// Les gestes EXACTS (aucun n'écrit rien) : la page « Relier ma boîte », la boîte DE CE compte, l'attestation de VRM.
export function faireGesteRecu(geste, { achat = null } = {}) {
  if (geste === 'emails') { ouvrirEmailsRelier('reception'); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'emails' })); } catch (_) { /* rien */ } return; }
  if (geste === 'boiteCompte') { relierBoiteDe(String((achat && achat._acc && achat._acc.vinted_user_id) || '')); return; }
  if (geste === 'attestation' && achat) generateAchatJustificatif(achat, { account: achat._accName || '', regime: load('vinted_regime', 'micro'), ouvrir: true });
}
const LIBELLE_GESTE = { emails: 'mentor.recu.recevoir', boiteCompte: 'mentor.recu.recevoir', attestation: 'mentor.recu.attestation' };

export function MentionRecu({ etat }) {
  const t = mentionRecu(etat);
  return t ? <MentionLigne texte={t} etat={etat}/> : null;
}

// Le conseiller d'UN achat (la fiche). Rien quand le reçu est là, ou quand on ne sait pas.
export function ConseillerRecu({ etat, achat }) {
  if (!mentionRecu(etat)) return null;
  const geste = gesteRecu(etat, { achat });
  return <Conseiller cas="recu" phrase={recuEnRetard(etat, achat && achat.date) ? tr('mentor.recu.mention') : tr('mentor.recu.' + etat)} pourquoi={tr('mentor.recu.p.' + etat)}
    touche={geste ? { geste, libelle: tr(LIBELLE_GESTE[geste]), onClick: () => faireGesteRecu(geste, { achat }) } : null}
    attrs={{ 'data-mentor-etat': etat, 'data-mentor-tx': String((achat && achat.transaction_id) || '') }}/>;
}

// Posé UNE fois sous la liste d'Achats : quand la fiche d'un achat est ouverte depuis sa ligne, le conseiller va DANS la fiche
// (sa place « contexte », src/DansFiche.jsx). Seule la ligne ouverte se redessine.
export function MentorRecuFiche({ lignes }) {
  const { l } = useFicheOuverte();
  const ligne = React.useMemo(() => {
    if (!l || !Array.isArray(lignes)) return null;
    return lignes.find((x) => x && cleLigne({ contexte: 'achat', site: 'vinted', cle: 'b' + x.cle }) === l.cle) || null;
  }, [l, lignes]);
  if (!ligne || !mentionRecu(ligne.recuEtat)) return null;
  const cle = cleLigne({ contexte: 'achat', site: 'vinted', cle: 'b' + ligne.cle });
  return <DansFiche cle={cle} place="contexte" seulementFiche><ConseillerRecu etat={ligne.recuEtat} achat={ligne.o}/></DansFiche>;
}

// ── ARGENT → FACTURES : le résumé. Lu à la demande (après la première image), jamais `select=data` de plus que Factures. ──
export function ResumeRecusFactures({ lireAchats }) {
  const [achats, setAchats] = React.useState(undefined);
  const [recus, setRecus] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    const ric = window.requestIdleCallback || ((f) => setTimeout(f, 600));
    const id = ric(() => {
      Promise.resolve().then(lireAchats).then((a) => { if (!mort) setAchats(Array.isArray(a) ? a : null); }, () => { if (!mort) setAchats(null); });
      fetchEmailAchats().then((r) => { if (!mort) setRecus(recusAchatDe(r)); }, () => { if (!mort) setRecus(null); });
    });
    return () => { mort = true; try { (window.cancelIdleCallback || clearTimeout)(id); } catch (_) { /* rien */ } };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // Les comptes d'achat lus (leur identifiant et leur nom) : la règle des comptes muets juge chacun.
  const comptes = React.useMemo(() => (Array.isArray(achats) ? [...new Map(achats.filter((o) => o && o._uid).map((o) => [String(o._uid), { vinted_user_id: String(o._uid), login: String(o.compte || '') }])).values()] : []), [achats]);
  const { boite, emails } = useBoiteRecus(comptes, Array.isArray(achats));
  const r = React.useMemo(() => {
    if (achats === undefined || recus === undefined) return undefined;
    if (!Array.isArray(achats) || !Array.isArray(recus)) return null;
    const delies = load('vrm_recus_delies', {}) || {};
    const idx = indexRecusParTransaction(recus.filter((x) => !(x && x.id && delies[x.id])));
    return resumeRecus(achats.map((o) => {
      const achat = o && o._acc ? o : { ...o, _acc: o && o._uid ? { vinted_user_id: o._uid } : null };
      return { achat, etat: etatRecuAchat({ achat, recu: idx && idx.get(String(o && o.transaction_id)), recusLus: true, boite, emails }) };
    }));
  }, [achats, recus, boite, emails]);
  if (!r || !r.n) return null;
  const geste = r.uid ? 'boiteCompte' : 'emails';
  return <Conseiller cas="recus" phrase={tr('mentor.recus.resume', { n: r.n })} pourquoi={tr('mentor.recu.p.sansBoite')}
    touche={{ geste, libelle: tr('mentor.recu.recevoir'), onClick: () => faireGesteRecu(geste, { achat: r.uid ? { _acc: { vinted_user_id: r.uid } } : null }) }}
    attrs={{ 'data-mentor-n': String(r.n) }}/>;
}
