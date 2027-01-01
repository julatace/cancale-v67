// ── MESSAGES · TOUS : UN SEUL FIL PAR ACHETEUR ET PAR PAIRE (10 nov., lot AB) ──
// Validé par Julien (propositions du 9 nov., n° 42). La RÈGLE est dans
// src/filUnique.js (§5 : jamais par ressemblance) ; cet écran ne fait que lire
// ce que les écrans des sites lisent déjà, en SCALAIRES (§4.4), et montrer.
//   · Vinted : les conversations de la liste Vinted (passées par App.jsx avec
//     leur paire PAR IDENTITÉ, `paireDeConv`) — un fil Vinted s'ouvre dans LE
//     fil Vinted (réponse, offres, plafond d'actions, rien de recopié) ;
//   · Leboncoin : `lbc_fil_*` (extension 5.318) — `FilLeboncoin` ;
//   · Vestiaire : `vc_fil_*` + `vc_messages` (5.317) — `FilVestiaire` ;
//   · eBay : VRM ne garde pas ses messages (lus en direct sur son filtre) — dit.
// Un fil de plusieurs conversations montre leurs messages dans l'ordre, chacun
// avec la marque de SA plateforme ; « Répondre » ouvre la conversation du DERNIER
// message dans son propre fil (règles d'envoi de ce site, recettes APPRISES, 50/h).
// Deux conversations sans identité commune ne sont JAMAIS fusionnées : VRM
// demande (« Peut-être la même paire ? »), SON clic relie, « Délier » défait.
import { nomSecable } from '../nomSecable.jsx';
import { AttenteMessages } from '../natif/panneau/AttenteListe.jsx';   // (1er janv.) à l'ordinateur : l'en-tête du compte et les rangées de 88, à leur place
import { AttenteSuite } from '../Squelette.jsx';   // (27 déc.) la liste qui se lit garde la forme du démarrage, à sa place
import React from 'react';
// (28 déc., lot fluidite — « l'app fluide ») Messages GARDE ses fils d'une visite à l'autre : les lectures relues au même contenu
// gardent l'identité d'avant, et le regroupement des fils n'est refait que si ce qu'il lit a changé (src/memoPartage.js).
import { useMemoPartage, stableParContenu, stableListe } from '../memoPartage.js';
const gardeFils = (nom) => 'fils:' + nom + ':' + String((AUTH.user && AUTH.user.id) || '');
import { useBaseKO } from '../baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : la coque le dit, une fois
import { motsVendeur } from '../profilVendeur.js';
import { BarreHautSlot, AUTH, C, Icon, PhotoVinted, Bouton, SUPABASE_URL, lireBaseRelue, lireProfilsVestiaire, load, save, onCloudReady, cleNum, urlPhotoVc, appelEbay, corpsCompteEbay, lireComptesEbay, lireEbayTous, numEbayLu, askConfirm, verifierMessageAvantEnvoi, useCompteVcOuvert } from '../App.jsx';
import { LigneConv, CadreFil, TeteFil, BulleConv, PiedSansEnvoi } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran
import { risquesMessage, phraseRisqueMessage } from '../messageSur.js';
import { tr, langueCourante } from '../i18n/index.js';
import { nomsAffiches } from '../plateformesVisibles.js';
import { Vide } from '../natif/Vide.jsx';
import { useGesteRienLu } from '../rienLu.js';   // (27 déc., v18) aucun message lu : LE geste (ouvrir Vinted, ou brancher l'extension)
import { useAucunCompte } from '../aucunCompte.js';   // (16 déc., onboarding) aucun site relié : la carte « Relie ton premier compte » parle seule
import { attrCible } from '../cibleNotif.js';   // (22 nov., ext. 5.435) la loupe mène à CE fil (Vinted, Leboncoin, Vestiaire)
import { Bouton as BoutonNatif, BoutonIcone } from '../natif/Bouton.jsx';
import { Segmente } from '../natif/Segmente.jsx';
import { Attente } from '../natif/Attente.jsx';   // (25 nov., chargement propre) le squelette à la forme des rangées
import { Glyphe } from '../natif/icones.jsx';
import '../natif/ecrans/messages-visuel.css';   // (24 nov., visuel-argent) la paire en tuile, l'avatar du compte sur son coin
import { LogoSite } from '../SelecteurSites.jsx';
import { AlerteArnaque, CompteurArnaque, PastilleArnaque } from '../AlerteArnaque.jsx';
import { motifDeLApercu, alerteArnaque } from '../antiArnaque.js';
import { DrapeauPrudence, notifierArnaque } from '../iaConseils/IaConseils.jsx';   // (22 déc., ia-trois-idees) acheteurs louches : drapeau discret, une notification par conversation
import { signauxArnaque } from '../iaConseils/signauxArnaque.js';
import { FilLeboncoin } from './MessagesLeboncoin.jsx';
import { REQ_BOITE_LBC, filsAvecBoiteLbc } from '../leboncoin/boiteLbc.js';
import { BadgeLectureSeule, BoutonAgir } from '../agir/Agir.jsx';   // (24 nov., lot agir-si-connecte)
import { useFaitsAgir } from '../agir/porte.js';   // (1er déc.) le pseudo eBay d'un compte (le nom posé par la porte)
import { ficheDuNumero } from './ficheDuNumero.js';
import { lazySur } from '../chargementSur.js';
// (8 déc., budget-vitesse Messages) Le fil Vestiaire se charge quand une conversation Vestiaire s'ouvre (avant : tout l'écran Vestiaire
// au premier affichage de Messages, ~26 Ko compressés).
const FilVcParesseux = lazySur(() => import('./Vestiaire.jsx').then((m) => ({ default: m.FilVestiaire })));
const FilVcALaDemande = (props) => <React.Suspense fallback={null}><FilVcParesseux {...props}/></React.Suspense>;
import { filNonLu, filNonLuAncien, filARepondre } from '../messages/aRepondre.js';
import { publierNonLuesEcran, compterNonLuesEcran } from '../messages/nonLuesEcran.js';   // (29 déc., revue messages n° 11)
import { CLE_FILS_RELIES, convVinted, convLeboncoin, convVestiaire, convEbay, regrouperFils, suggestionsFils, relierFils, refuserFils, delierFil, messagesDuFil, conversationDeReponse, ordreARepondre, attenteARepondre, compteDuFil } from '../filUnique.js';
import { trj } from '../i18n/react.js';
import { heureListe } from '../ordreConversations.js';   // (15 nov., verre 2) la même heure que la liste Vinted
import { montant } from '../format.js';
import { useOrdinateur } from '../natif/Coque.jsx';   // (19 nov. soir) la barre d'outils des listes, à l'ordinateur
const montantCourt = (v) => montant(v);
import { BarreOutils, LigneAFaire } from '../ui/index.js';
// (28 nov., messages-parfaits) La photo de profil de la personne ; le filtre Site + Compte des autres onglets ; le statut de
// l'extension, vrai et daté (src/messages/).
import { AvatarPersonne } from '../messages/AvatarPersonne.jsx';
import { BarreSitesComptes, useFiltreSites, useFiltreComptes } from '../natif/FiltrePlateformes.jsx';
import { ORDRE_FILTRE, sitesEffectifs } from '../filtrePlateforme.js';
import { StatutExtensionMessages, useStatutExtension } from '../messages/StatutExtension.jsx';
import { createPortal } from 'react-dom';
import { useEcranGardeMontre } from '../ecransGardes.jsx';
import '../messages/messages-parfaits.css';   // (14 nov., refonte) les briques communes des écrans de liste
import { useTelephoneV4, chargerCssConversationV4 } from '../messages/v4Messages.js';   // (9 déc.) la maquette v4 19 au téléphone
import '../natif/v4-messages.css';   // (10 déc., budget de vitesse) la liste v4 arrive AVEC cet écran (chargé à la demande), plus au démarrage
import { apercuDuFil } from '../messages/apercuFil.js';   // (31 déc., v19) ce que la rangée dit du dernier message
import { MiniatureArticle } from '../messages/MiniatureArticle.jsx';   // (18 déc., rangée façon Kops) l'article en vignette, à droite
import { ordreGroupesMessages } from '../messages/ordreMessages.js';
import '../messages/messages-21dec.css';   // (22 déc.) un seul point par rangée : « Nouveau » ; non lu = le gras   // (21 déc.) l'onglet d'abord, toujours
import { QuandRelatif } from '../messages/QuandRelatif.jsx';         // « il y a 6 min »
import '../messages/rangee-kops.css';   // (18 déc.) le dessin de la rangée, arrivé avec l'écran
import '../messages/refonte-tel-messages.css';   // (26 déc.) la refonte du téléphone
import '../messages/messages-clair.css';   // (23 déc., messages-design) la liste plus claire — chargée APRÈS la rangée façon Kops
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe as GroupeNatif } from '../natif/Groupe.jsx';
import { Rangee as RangeeNatif } from '../natif/Rangee.jsx';
import { CompteV4 } from '../natif/CompteV4.jsx';
import { personneVc, personneIdConvVc } from '../vestiaire/acheteurVc.js';   // (11 déc., vestiaire-egalite) la personne par identifiant
import { profilsVcDe } from '../vestiaire/compteVc.js';   // (11 déc.) le pseudo Vestiaire lu   // (9 déc., v4) le compte : photo + pseudo
import { titreTaille } from '../natif/v4.jsx';   // (9 déc., v4) « Modèle · taille »

const initialeCompte = (t) => String(t || '').trim().replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase() || '·';
const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const lireRelies = () => { try { const v = load(CLE_FILS_RELIES, {}); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };

function Marques({ plateformes }) {
  return (
    <span className="vrm-fil-marques" data-fil-marques={plateformes.join(',')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: C.muted, flexShrink: 0 }}>
      {plateformes.map((p) => <span key={p} title={NOM_SITE[p]} style={{ display: 'inline-flex' }}><LogoSite site={p}/></span>)}
    </span>
  );
}

// (12 déc., leboncoin-suite) « N messages non lus sur Leboncoin » + où les ouvrir (l'extension range les fils en passant).
function LbcNonLus({ n: comptes }) {
  const total = comptes.reduce((a, c) => a + c.n, 0);
  return <div data-fils-lbc-nonlus={String(total)} style={{ padding: '12px 16px', color: C.text, fontSize: 15 }}>
    {comptes.map((c) => <div key={c.id} data-fils-lbc-compte={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 32 }}>
      <LogoSite site="leboncoin"/><span>{c.nom ? <b style={{ fontWeight: 600 }}>{c.nom + ' · '}</b> : null}{tr('messages.lbcNonLus', { n: c.n })}</span></div>)}
    <a className="vrm-pied-lien" data-fils-lbc-ouvrir="" href="https://www.leboncoin.fr/messages" target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{tr('messages.ouvrirLbc')}</a>
  </div>;
}
// Lecture des fils Leboncoin et Vestiaire (scalaires) — trois états par site.
const AUTRES_EN_COURS = Object.freeze({ lbc: undefined, vc: undefined });   // (28 déc.) le même « en cours » à chaque visite
function useAutresSites() {
  const [d, setD] = React.useState(AUTRES_EN_COURS);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => { let stop = false; (async () => {
    const [jf, jm, je, vf, vm, vl, ve, vp, vpers, ja, jb] = await Promise.all([
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.lbc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu,dm:meta->>dernierDeMoi,compte:meta->>compte`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_messages&select=comptes:data->comptes,compteurs:data->compteurs`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_envoi&select=appris:data->appris,raison:data->>raison,at:data->>at`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.vc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu,dm:meta->>dernierDeMoi,pid:meta->>productId,ref:meta->>ref`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_messages&select=conversations:data->conversations`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_envoi&select=appris:data->appris,raison:data->>raison,at:data->>at,chemin:data->>chemin`),
      // (11 déc., vestiaire-tout) Le PSEUDO public des comptes Vestiaire (extension 5.608) : le groupe dit « Vestiaire · pseudo ».
      lireProfilsVestiaire().catch(() => null),
      // (11 déc., vestiaire-egalite) La photo et le pseudo des personnes, par identifiant (extension 5.610) ; ratée ⇒ aucune (initiales).
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_personnes&select=p:data->personnes`).catch(() => null),
      // (12 déc., leboncoin-suite) Le NOM d'un compte dont seul le compteur est connu : sa session privée (`lbc-account:{id}`, 5.212).
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=a:data->accounts`).catch(() => null),
      // (13 déc., 5.643) La BOÎTE Leboncoin : chaque conversation de la liste, même jamais ouverte (src/leboncoin/boiteLbc.js).
      lireBaseRelue(`${SUPABASE_URL}${REQ_BOITE_LBC}`).catch(() => null),
    ]);
    if (stop) return;
    let lbc = null;
    if (Array.isArray(jf)) {
      const comptes = Array.isArray(jm) && jm[0] && jm[0].comptes && typeof jm[0].comptes === 'object' ? jm[0].comptes : {};
      const nomDe = (id) => { const k = String(id || '').replace(/^lbc-account:/, ''); const c = comptes[k] || comptes['lbc-account:' + k] || {}; return c.name || ''; };
      lbc = { fils: filsAvecBoiteLbc(jf.map((x) => ({ ...x, conv: String(x.id || '').replace(/^lbc_fil_/, '') })).filter((x) => x.conv && Number(x.n) > 0), jb).map((x) => ({ ...x, nom: nomDe(x.compte) })),
        envoi: Array.isArray(je) ? (je[0] ? { appris: je[0].appris === true, raison: je[0].raison || '' } : { appris: false, raison: '' }) : null,
        // (12 déc., leboncoin-suite) Les NON-LUS que Leboncoin a comptés (`lbc_messages.compteurs`, relevés par l'extension sur ses
        // pages) : connus même quand aucun fil (`lbc_fil_*`) n'est encore rangé — « Aucune conversation lue » ne se dit plus alors.
        // Par compte, NOMMÉ (messagerie, sinon sa session privée : la même identité, `lbc-account:`) avec SON nombre ; lecture du
        // compteur ratée ⇒ null (« pas su », dit « pas pu lire »), jamais 0.
        nonLus: (() => { if (!Array.isArray(jm)) return null;
          const c = jm[0] && jm[0].compteurs && typeof jm[0].compteurs === 'object' ? jm[0].compteurs : {};
          const acc = Array.isArray(ja) && ja[0] && ja[0].a && typeof ja[0].a === 'object' ? ja[0].a : {};
          const parId = new Map();
          for (const [id, v] of Object.entries(c)) { const u = v && Number(v.unread); if (!(Number.isSafeInteger(u) && u > 0 && u < 10000)) continue;
            const k = String(id).replace(/^lbc-account:/, ''); if (parId.has(k)) continue;
            const a = { ...(acc[k] || {}), ...(acc['lbc-account:' + k] || {}) };
            parId.set(k, { id: k, nom: nomDe(k) || String(a.name || ''), n: u }); }
          return [...parId.values()]; })() };
    }
    let vc = null;
    // (29 nov., finitions-29) La liste des conversations (`vc_messages`) ratée ⇒ Vestiaire « pas su », comme ses fils : avant,
    // elle valait « {} » et Vestiaire se disait lu en perdant les conversations de la liste (§5 : « rien lu » ne vaut pas « rien »).
    if (Array.isArray(vf) && Array.isArray(vm)) {
      const convs = Array.isArray(vm) && vm[0] && vm[0].conversations && typeof vm[0].conversations === 'object' ? vm[0].conversations : {};
      const liens = Array.isArray(vl) && vl[0] && vl[0].liens && typeof vl[0].liens === 'object' ? vl[0].liens : {};
      const personnes = Array.isArray(vpers) && vpers[0] && vpers[0].p && typeof vpers[0].p === 'object' ? vpers[0].p : null;
      const qui = (conv, pid) => { const p = personneVc(personneIdConvVc(conv, pid), personnes); return p ? { nom: p.pseudo, avatar: p.photo } : {}; };
      const fils = vf.map((x) => {
        const conv = String(x.id || '').replace(/^vc_fil_/, ''); const v = convs[conv] || {};
        const pid = String(v.productId || x.pid || ''); const ref = v.ref || x.ref || '';
        // Le N° : la RÉFÉRENCE VRM de l'article ou le lien posé par VRM (jamais le titre, §5).
        const num = cleNum((pid && liens[pid]) || ref || '');
        const f = num ? ficheDuNumero(num) : null;
        return { conv, pid, num, compte: v.compte || '', apercu: x.ap || v.apercu || '', date: x.da || v.date || '',
          deMoi: x.ap ? x.dm === 'true' : v.apercuDeMoi === true ? true : null, nonLu: v.nonLu === true ? true : v.nonLu === false ? false : null,
          titre: (f && f.titre) || String(v.titre || ''), photo: (f && f.photo) || urlPhotoVc(v.photo || '') || null, n: Number(x.n) || 0, ...qui(conv, pid) };
      }).filter((x) => x.conv && x.n > 0);
      // (21 nov., lot vestiaire-messages) Les conversations que la LISTE Vestiaire nomme mais dont le fil n'est pas
      // encore lu : montrées aussi (avant, absentes : « lire les messages » perdait celles qu'il n'avait pas ouvertes).
      // Le fil dit « pas encore lue » à l'ouverture ; rien n'est inventé (aperçu et date de la liste seulement).
      const vus = new Set(fils.map((x) => x.conv));
      for (const [conv, v] of Object.entries(convs)) {
        if (!v || typeof v !== 'object' || vus.has(conv) || !/^[\w-]{3,40}$/.test(conv) || !(v.apercu || v.date)) continue;
        const pid = String(v.productId || ''); const num = cleNum((pid && liens[pid]) || v.ref || '');
        const f = num ? ficheDuNumero(num) : null;
        fils.push({ conv, pid, num, compte: v.compte || '', apercu: v.apercu || '', date: v.date || '', deMoi: v.apercuDeMoi === true ? true : v.apercuDeMoi === false ? false : null,
          nonLu: v.nonLu === true ? true : v.nonLu === false ? false : null, titre: (f && f.titre) || String(v.titre || ''), photo: (f && f.photo) || urlPhotoVc(v.photo || '') || null, n: 0, ...qui(conv, pid) });
      }
      vc = { pseudos: Array.isArray(vp) && vp[0] ? profilsVcDe(vp[0].v) : {}, fils, envoi: Array.isArray(ve) ? (ve[0] ? { appris: ve[0].appris === true, raison: /^\/chat\/channel\/?$/.test(String(ve[0].chemin || '')) ? '' : (ve[0].raison || '') } : { appris: false, raison: '' }) : null };
    }
    setD(stableParContenu(gardeFils('autres'), { lbc, vc }));
  })(); return () => { stop = true; }; }, [tick]);
  React.useEffect(() => {
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && (x.quoi === 'lbc' || x.quoi === 'vestiaire')) setTick((t) => t + 1); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, []);
  return d;
}

// Les messages d'une conversation pour le fil fusionné : `null` pas su, [] lue vide.
async function lireMessages(e, vintedDe, lireVinted, ebayDe) {
  if (e.plateforme === 'ebay') { const x = ebayDe ? ebayDe(e) : null; if (!x) return null; const m = x.m; return [{ t: m.body || m.subject, at: m.date, deMoi: false }, ...(m.responses || []).filter(Boolean).map((t) => ({ t, at: null, deMoi: true }))]; }
  if (e.plateforme === 'vinted') { const c = vintedDe(e); if (!c) return null; try { return await lireVinted(c); } catch (_) { return null; } }
  const id = (e.plateforme === 'leboncoin' ? 'lbc_fil_' : 'vc_fil_') + e.conv;
  const j = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&select=messages:data->messages`);
  if (!Array.isArray(j)) return null;
  return j[0] && Array.isArray(j[0].messages) ? j[0].messages : [];
}

function FilFusionne({ fil, vintedDe, lireVinted, ebayDe, onRepondre, onDelier, onFermer, nomDe }) {
  const [parConv, setParConv] = React.useState(undefined);
  React.useEffect(() => { let stop = false; (async () => {
    const l = await Promise.all(fil.convs.map(async (e) => ({ entree: e, messages: await lireMessages(e, vintedDe, lireVinted, ebayDe) })));
    if (!stop) setParConv(l);
  })(); return () => { stop = true; }; }, [fil.cle, fil.convs.length]);
  const messages = parConv ? messagesDuFil(parConv) : [];
  const ratees = parConv ? parConv.filter((x) => x.messages == null).map((x) => x.entree) : [];
  const via = parConv ? conversationDeReponse(fil, messages) : null;
  const style = { fontSize: 13, color: C.muted, lineHeight: 1.55, textAlign: 'center', padding: '20px 0' };
  return (
    <CadreFil etiquette={tr('a11y.filMessages')} onFermer={onFermer} attrs={{ 'data-fil-fusionne': fil.cle, 'data-fil-n': String(fil.convs.length) }}>
      <TeteFil onFermer={onFermer} nom={nomDe(fil)} titre={fil.num ? `N°${fil.num}` : ''} compte={fil.plateformes.map((p) => NOM_SITE[p]).join(' · ')}/>
      <div className="vrm-chat-history" style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {parConv ? <AlerteArnaque site={fil.plateformes.length === 1 ? fil.plateformes[0] : ''} messages={messages}/> : null}
        {/* (22 déc., ia-trois-idees) Les signaux que la bannière ne dit pas (faux problème de livraison, envoi hors étiquette, pression,
            compte neuf, lien externe) : un drapeau discret. Jamais deux bandeaux : il se tait quand la bannière parle. */}
        {parConv ? <DrapeauPrudence cle={fil.cle} messages={messages} sauf={!!alerteArnaque(messages)}/> : null}
        {parConv === undefined ? <div data-fil-etat="charge" style={style}><Attente forme="texte" n={3}/></div>
          : !messages.length ? <div data-fil-etat="vide" style={style}>—</div>
          : messages.map((m, i) => (
            <BulleConv key={m.conv + ':' + m.rang} moi={m.deMoi === true} qui={m.deMoi === true ? 'Toi' : m.deMoi === false ? "L'autre personne" : ''} texte={m.t} quand={m.at} avecDate
              attrs={{ 'data-fil-msg': m.plateforme, 'data-fil-msg-i': String(i) }}
              apres={<small className="vrm-bulle-note" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.muted, marginTop: 3 }}><LogoSite site={m.plateforme}/>{NOM_SITE[m.plateforme]}</small>}/>
          ))}
        {ratees.length ? <div data-fil-ratees={ratees.map((e) => e.plateforme).join(',')} style={{ ...style, padding: '4px 0' }}>{trj('messages.puLire', { x: ratees.map((e) => NOM_SITE[e.plateforme]).join(', ') })}</div> : null}
      </div>
      <div className="vrm-chat-foot" style={{ borderTop: `1px solid ${C.border}`, background: C.card, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {parConv === undefined ? null : via
          ? <Bouton variante="primaire" data-fil-repondre={via.plateforme} onClick={() => onRepondre(via)}>{trj('messages.repondre', { x: NOM_SITE[via.plateforme] })}</Bouton>
          : <div data-fil-repondre="passu" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {fil.convs.map((e) => <Bouton key={e.cle} variante="secondaire" data-fil-repondre-choix={e.plateforme} onClick={() => onRepondre(e)}>{trj('messages.ouvrir', { x: NOM_SITE[e.plateforme] })}</Bouton>)}
            </div>}
        {onDelier ? <BoutonNatif variante="texte" ton="ambre" onClick={onDelier} attrs={{ 'data-fil-delier': '' }}>{tr('messages.memeFilDelier')}</BoutonNatif> : null}
      </div>
    </CadreFil>
  );
}


// (11 nov., ebay-complet — ajout validé par Julien) eBay DANS « Tous » : ses échanges
// lus EN DIRECT (action `messages`, page 1, chaque compte eBay actif) — VRM ne les
// range pas. Trois états : undefined en cours · null pas su · { items, messages }.
function useEbayTous() {
  const [d, setD] = React.useState(undefined);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => { let stop = false; (async () => {
    const comptes = await lireComptesEbay(false).catch(() => null);
    if (stop) return;
    if (!Array.isArray(comptes)) { setD(null); return; }
    if (!comptes.length) { setD({ items: [], messages: new Map(), aucun: true }); return; }
    const lus = await Promise.all(comptes.map(async (c) => { const ref = c.ref || 'principal'; const { j } = await appelEbay({ action: 'messages', page: 1, ...corpsCompteEbay(ref) }); return { ref, j, implicite: !!c.implicite }; }));
    if (stop) return;
    // (16 déc., onboarding) Le principal SOUS-ENTENDU (aucun compte eBay au registre) que le serveur dit « aucun compte relié »
    // n'est pas une lecture ratée : c'est « pas d'eBay » (comme la relecture serveur, api/_lib/ebay-encore-serveur.js). Un
    // nouveau vendeur lisait « eBay : pas pu lire » sans avoir jamais relié eBay.
    const res = lus.filter((r) => !(r.implicite && r.j && r.j.ok === false && r.j.reason === 'not-connected'));
    if (res.some((r) => !(r.j && r.j.ok && Array.isArray(r.j.messages)))) { setD(null); return; }
    if (!res.length) { setD({ items: [], messages: new Map(), aucun: true }); return; }
    // (26 nov.) Les annonces captées de chaque compte (lecture projetée, §4.4) : le N° d'un échange vient de SON ItemID
    // (le SKU `VRM-{n°}` de CETTE annonce, `numEbayLu`), comme l'écran Messages · eBay d'avant. Illisible ⇒ aucun N° (un blanc,
    // jamais un faux) ; les messages restent.
    let annonces = null;
    try { annonces = await lireEbayTous('ebay_listings', 'items:data->items,capturedAt:data->>capturedAt', 'items', comptes); } catch (_) { annonces = null; }
    if (stop) return;
    const parItem = new Map();
    for (const a of (annonces && Array.isArray(annonces.items) ? annonces.items : [])) { if (!a || a.itemId == null) continue; const k = (a._compte || 'principal') + ':' + String(a.itemId); if (!parItem.has(k)) parItem.set(k, a); }
    const numDe = (m, ref) => { const id = m && m.itemId != null ? String(m.itemId).trim() : ''; if (!/^\d{1,19}$/.test(id)) return ''; const a = parItem.get(ref + ':' + id) || null; try { return numEbayLu(a && a.sku, id, null, a && a.depuis) || ''; } catch (_) { return ''; } };
    const messages = new Map(), items = [];
    for (const { ref, j } of res) for (const m of j.messages) { const x = { m, compte: ref, num: numDe(m, ref) }; items.push(x); messages.set(ref + ':' + m.id, x); }
    setD(stableParContenu(gardeFils('ebay'), { items, messages }));
  })(); return () => { stop = true; }; }, [tick]);
  return [d, () => setTick((t) => t + 1)];
}
// (28 nov., lot ebay-crm) La fiche de l'acheteur (par son identifiant eBay) et les modèles de réponse du CRM.
// Importés ICI, au plus près de FilEbay (les imports du haut sont retouchés par d'autres lots).
import { enTeteSession, useProfilVendeur, lireLitigesTxn, etatTxn } from '../App.jsx';
import { identitesEnLitige, filEnLitige } from '../litigeFil.js';   // (28 déc.) « Litiges » : la règle de Ventes → Litiges
import { ouvrirFicheAcheteur } from '../crm/api.js';
import ModelesReponse from '../crm/ModelesReponse.jsx';
import { prendreSiteMessages, leverSiteMessages, sitesMontresMessages, EVT_SITE_MESSAGES, EVT_CONVERSATION, conversationDemandee, estConversationDemandee } from '../messagesSiteLien.js';   // (19 déc., clic partout)
import { MarqueNouveau, useNouveautes } from '../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » : un fil dont le dernier message n'est pas encore vu
import { filsMontresParCompte, MS_PAS } from '../messages/montresParCompte.js';   // (24 déc., messages-recents) chaque compte montre les siennes, « Voir plus »
// Le fil d'un échange eBay : la question, ses réponses, et « Envoyer » sur SON clic
// (confirmé) seulement pour une question d'acheteur sur une annonce — la route relit
// la question chez eBay juste avant (`repondre`, AddMemberMessageRTQ).
function FilEbay({ x, onFerme, onEnvoye }) {
  const [t, setT] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  if (!x) return <div className="vrm-chat-empty" data-fil-etat="passu"><span>{tr('ebay.fil.passu')}</span></div>;
  const m = x.m, rep = Array.isArray(m.responses) ? m.responses.filter(Boolean) : [];
  const question = /^AskSellerQuestion$/i.test(String(m.type || '')) && /^\d{6,19}$/.test(String(m.itemId || ''));
  const envoyer = async () => {
    const body = t.trim(); if (!body) return;
    if (!(await verifierMessageAvantEnvoi(body, 'ebay'))) return;   // (12 nov.) un mot qui fait bannir : SON « Envoyer quand même »
    const ok = await askConfirm({ title: tr('ebay.fil.conf.titre'), desc: body, ok: tr('ebay.fil.conf.ok'), cancel: tr('ebay.conf.annuler') });
    if (!ok) return;
    setOccupe(true);
    const { j } = await appelEbay({ action: 'repondre', confirme: true, itemId: String(m.itemId), messageId: String(m.id), body, ...corpsCompteEbay(x.compte) });
    setOccupe(false);
    if (j && j.ok) { setT(''); setMsg(tr('ebay.fil.envoye')); if (onEnvoye) onEnvoye(); } else setMsg((j && j.error) || tr('ebay.err.autre'));
  };
  return (
    <div data-fil-ebay={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <BoutonIcone libelle={tr('ebay.fil.fermer')} icone={<Glyphe nom="chevron" className="vrm-fil-retour-glyphe"/>} onClick={onFerme}/>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.titre || m.subject || 'eBay'}</div><div style={{ fontSize: 12, color: C.muted }}>eBay</div></div>
      </div>
      {m.sender && !String(m.sender).includes('*') ? <div><BoutonNatif variante="teinte" attrs={{ 'data-crm-fiche-message': '' }} onClick={() => ouvrirFicheAcheteur({ acheteur: m.sender, compte: x.compte || 'principal', ...(question ? {} : { ecrire: { itemId: String(m.itemId || ''), article: m.titre || '' } }) })}>{question ? tr('crm.fiche.ouvrir') : tr('crm.fiche.ecrire', { acheteur: m.sender })}</BoutonNatif></div> : null}
      <div data-fil-ebay-question style={{ alignSelf: 'flex-start', maxWidth: '85%', background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: '8px 12px', fontSize: 15, color: C.text, whiteSpace: 'pre-wrap' }}>{m.body || m.subject}</div>
      {rep.map((r, i) => <div key={i} data-fil-ebay-reponse style={{ alignSelf: 'flex-end', maxWidth: '85%', background: `${C.accent}14`, borderRadius: 16, padding: '8px 12px', fontSize: 15, color: C.text, whiteSpace: 'pre-wrap' }}>{r}</div>)}
      {question ? (<>
        {risquesMessage(t, 'ebay').length > 0 && <p role="status" data-message-risque={risquesMessage(t, 'ebay').map((r) => r.code).join(' ')} style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.warn }}>{risquesMessage(t, 'ebay')[0].texte} · {phraseRisqueMessage('ebay')}</p>}
        <ModelesReponse headers={enTeteSession} compte={x.compte || 'principal'} vars={{ acheteur: m.sender || '', article: m.titre || '', suivi: null }} onChoisir={(v) => setT(String(v).slice(0, 2000))}/>
        <textarea data-fil-ebay-saisie value={t} onChange={(e) => setT(e.target.value.slice(0, 2000))} rows={3} aria-label={tr('ebay.fil.repondre')} placeholder={tr('ebay.fil.repondre')} style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${C.border}`, borderRadius: 12, padding: 10, fontSize: 17, fontFamily: 'inherit', background: C.card, color: C.text }}/>
        {/* (1er déc., agir-connecte-partout) « Envoyer » passe la porte d'eBay (SON jeton pour CE compte) : sinon éteint, la ligne courte. */}
        <div><BoutonAgir site="ebay" compte={x.compte || 'principal'} geste="repondre" variante="plein" onClick={t.trim() && !occupe ? envoyer : undefined}
          attrs={{ 'data-fil-ebay-envoyer': '', ...(occupe ? { 'aria-busy': 'true' } : {}), ...(t.trim() ? {} : { 'data-mp-vide': '1' }) }}>{tr('ebay.fil.envoyer')}</BoutonAgir></div>
      </>) : <p data-fil-ebay-sans-reponse style={{ fontSize: 13, color: C.muted }}>{tr('ebay.fil.surEbay')}{/^\d{1,19}$/.test(String(m.itemId || '')) ? <>{' '}<a data-pied-ouvrir="" href={`https://www.ebay.fr/itm/${m.itemId}`} target="_blank" rel="noreferrer" style={{ color: C.text, fontWeight: 600, display: 'inline-block', minHeight: 44, lineHeight: '44px' }}>{tr('alertesEbay.voir')}</a></> : null}</p>}
      {msg && <p role="status" style={{ fontSize: 13, color: C.text }}>{msg}</p>}
    </div>
  );
}

// L'initiale d'un compte (sans le « @ » ni la ponctuation de tête).
// (23 déc., nouvelle navigation — un espace par site, Julien) `site` : un site IMPOSÉ ('vinted', 'ebay'…) — la liste ne montre que
// ses conversations et la puce des sites disparaît (le filtre des comptes reste) ; absent : tous les sites, filtres visibles.
// L'écran ne suppose jamais d'où il est ouvert (rond de la tête, onglet d'un espace, barre principale).
// (26 déc., chargement à sa place) Combien de chiffres portait chaque vue la dernière fois sur cet appareil (une commodité d'affichage) :
// pendant la lecture, la case du nombre est tenue VIDE à cette largeur (espaces d'un chiffre) — « Offres » et « Non lues » ne sont plus
// poussées par « À répondre 3 ». La forme d'attente d'avant l'app lit la même clé (public/demarrage-titres.js).
const CLE_CH_PILULES = 'vrm_msg_pilules_ch';
let chVus = null;
const chPilules = () => { if (!chVus) { try { chVus = JSON.parse(localStorage.getItem(CLE_CH_PILULES) || 'null') || {}; } catch (_) { chVus = {}; } } return chVus; };
// (28 déc., v18-visuel2 — Julien : « les boutons ne sont pas fixes ») LA CASE DU NOMBRE D'UNE VUE A UNE LARGEUR FIXE, pendant la lecture ET après :
// trois chiffres au moins pour « À répondre » et « Non lues », deux pour « Offres », plus si cet appareil en a vu plus — vide tant qu'il n'y a rien.
// « À répondre » grandissait de 29 px quand son nombre arrivait (les conversations sont lues compte par compte) et poussait Offres et Non lues.
const MINI_CH = { arepondre: 3, nonlues: 3, litiges: 2 };
const caseNombre = (k) => Math.max(MINI_CH[k] || 0, Math.min(5, Number(chPilules()[k]) || 0));
const noterChPilules = (vues) => {
  const o = {}; for (const [k, , n] of vues) o[k] = n > 0 ? String(n).length : 0;
  if (JSON.stringify(o) === JSON.stringify(chVus)) return;
  chVus = o; setTimeout(() => { try { localStorage.setItem(CLE_CH_PILULES, JSON.stringify(o)); } catch (_) { /* rien */ } }, 0);
};
// (27 déc., v18 — Julien : « plus facile, plus compréhensible ») Aucun message lu : ce qui se passe, une phrase, LE bouton.
function MessagesPasLus() {
  const g = useGesteRienLu();
  return <Vide icone={<Glyphe nom="chat" taille={40}/>} phrase={tr('mclair.videVinted')} detail={tr('mclair.videVintedQuoi')}
    action={g.cle === 'ebay' ? null : <BoutonNatif variante="teinte" onClick={g.faire} attrs={{ 'data-fils-vide-geste': g.cle }}>{tr(g.cle === 'ouvrir' ? 'v4.vide.rienLu.ouvrir' : 'v4.vide.rienLu.brancher')}</BoutonNatif>}/>;
}

const FilsTousVue = React.memo(function FilsTousVue({ vintedGarde, sigVinted, vintedOuvert, ouvrirVinted, fermerVinted, rendreVinted, lireVinted, compteOnglet = '', pairesLues = true, onFavoris = null, site = '', masquees = 0, vientDeMasquer = false, onAnnulerMasquer = null, onRemettre = null }) {
  const vinted = vintedGarde;
  const baseKOFils = useBaseKO();   // (17 déc., etats-erreur #2176 — audit F4) « pas pu lire » se tait sous le bloc de panne
  React.useEffect(() => { chargerCssConversationV4(); }, []);   // (10 déc.) la feuille d'une conversation, demandée d'avance
  const autres = useAutresSites();
  const [ebayTous, relireEbay] = useEbayTous();
  const aucunSite = useAucunCompte() === true;
  const lireReliesGarde = () => stableParContenu(gardeFils('relies'), lireRelies());   // (28 déc.) le même objet tant que les liens n'ont pas changé
  const [relies, setRelies] = React.useState(lireReliesGarde);
  React.useEffect(() => { const stop = onCloudReady(() => setRelies(lireReliesGarde())); return typeof stop === 'function' ? stop : undefined; }, []);
  const ecrire = (n) => { setRelies(n); save(CLE_FILS_RELIES, n); };
  const [ouvert, setOuvert] = React.useState('');      // la clé du fil ouvert
  const [via, setVia] = React.useState('');            // la conversation ouverte pour répondre (fil fusionné)
  // (14 nov., refonte — AJOUT 2 : « imagine si j'ai 1000 ») Retrouver un fil : le pseudo, le modèle, le N°
  // ou un mot du dernier message, filtré ICI (rien n'est relu ni écrit ; l'ordre reste celui des fils).
  const [cherche, setCherche] = React.useState('');
  const [anciennesVues, setAnciennesVues] = React.useState(false);   // (28 déc., v18) les non-lues de plus de 7 jours, sur SON toucher

  // (14 nov., refonte — AJOUT 2) Les fils se regroupent UNE fois par lecture (et par lien posé), pas à
  // chaque lettre tapée dans la recherche : à 1 000 conversations, c'était le coût de chaque frappe.
  // Même règle (src/filUnique.js), mêmes entrées : seul le moment du calcul change.
  // Le regroupement est gardé tant que ses entrées sont les mêmes (`useMemoPartage`) ; la liste stable et sa signature : `FilsTous`, plus bas.
  const { parCle, fils, propositions } = useMemoPartage(gardeFils('groupes'), () => {
    const parCle = new Map();
    const entrees = [];
    for (const x of (Array.isArray(vintedGarde) ? vintedGarde : [])) { const e = convVinted(x.c, x.paire, undefined, x.dernier); if (e) { e.compteNom = x.compte || ''; e.attend = x.attend === true; if (x.deMoi === true) e.nonLu = false;   /* (28 déc.) notre message ou notre offre en dernier, prouvé : rien à lire */ if (x.offre && Number(x.offre.prix) > 0) e.offre = { prix: Number(x.offre.prix) };
      // (23 déc., messages-design) La photo que la BOÎTE de Vinted donne pour l'article de CETTE conversation (`item_photos`) : pour la
      // vignette seulement, quand la paire n'est pas (encore) reliée — jamais une identité (N°, photo de la paire, relier restent ceux d'avant).
      { const ip = x.c && Array.isArray(x.c.item_photos) ? x.c.item_photos.find((p) => p && typeof p.url === 'string' && /^https:\/\//.test(p.url)) : null; if (ip) e.photoBoite = ip.url; }
      parCle.set(e.cle, { e, c: x.c }); entrees.push(e); } }
    for (const f of ((autres.lbc && autres.lbc.fils) || [])) { const e = convLeboncoin(f); if (e) { e.compteNom = f.nom || ''; parCle.set(e.cle, { e }); entrees.push(e); } }
    for (const v of ((autres.vc && autres.vc.fils) || [])) { const e = convVestiaire(v); if (e) { parCle.set(e.cle, { e }); entrees.push(e); } }
    for (const x of ((ebayTous && ebayTous.items) || [])) { const e = convEbay(x.m, x.compte, x.num); if (e) { parCle.set(e.cle, { e }); entrees.push(e); } }
    const fils = regrouperFils(entrees, relies.liens);
    return { parCle, fils, propositions: suggestionsFils(fils, relies.liens, relies.refus) };
  }, [vintedGarde, sigVinted, autres, ebayTous, relies]);
  // (15 nov., maquette « Verre dépoli » validée) « Toutes · Offres · Non lues » : un filtre, rien d'autre (aucune lecture).
  // (12 déc., lot messages) les MÊMES mots au téléphone et à l'ordinateur : « Tous · Offres · Non lus » (maquette v4) — l'ordinateur
  // disait « Toutes · Non lues » (banc messages-justes).
  // (16 déc., décision) « Toutes · Offres · Non lues » (ce sont des conversations), le même mot au téléphone et à l'ordinateur.
  // (31 déc., v19 — Julien : « arrête les offres ; il faut que ce soit très pertinent et très cohérent ») Plus de vue « Offres » : une offre
  // reçue qui attend EST à répondre (le dernier message vient de l'autre), et une offre à laquelle il a déjà répondu n'attend plus rien.
  // Elle reste dite sur sa rangée et dans la conversation. Une notification d'offres (`cible=offres`) ouvre « À répondre ».
  const [vue, setVue] = React.useState('toutes');
  // (31 déc., v19) Une notification demande une conversation : tout ce qui pourrait la cacher se lève (vue, recherche, compte, « Voir plus »).
  const [demandee, setDemandee] = React.useState(() => conversationDemandee());
  React.useEffect(() => { const f = () => { setDemandee(conversationDemandee()); setVue('toutes'); setCherche(''); }; window.addEventListener(EVT_CONVERSATION, f); return () => window.removeEventListener(EVT_CONVERSATION, f); }, []);
  const choisirVue = (k) => { setDemandee(null); setVue(k); };   // SON choix : la conversation demandée n'est plus tenue de force
  const estDemandee = (f) => estConversationDemandee(f, demandee);
  // (24 déc., messages-recents) Combien de conversations chaque compte montre : MS_PAR_COMPTE d'abord, MS_PAS de plus par toucher.
  const [plusDe, setPlusDe] = React.useState({});
  const voirPlus = (cle) => setPlusDe((p) => ({ ...p, [cle]: (Number(p[cle]) || 0) + MS_PAS }));
  // (19 nov. soir, NATIF.md §2 bis) À l'ordinateur : « Choisir une action ▾ » et le filtre Site (sur les fils DÉJÀ lus : un fil
  // est d'un site s'il porte une conversation de ce site) ; l'avatar de la personne et la vignette de l'article sur chaque fil.
  const ordinateur = useOrdinateur();
  // ⚠️⚠️ (9 déc., maquette v4 19 VALIDÉE) Au téléphone, l'écran ne montre que : les trois pilules, puis les conversations par compte.
  // La recherche s'ouvre par la loupe de la barre (`vrm:v4-chercher`) ; le reste d'hier (sites et comptes, état de l'extension,
  // « Relire eBay », Favoris, le Menu) est dans la feuille du « ⋯ » (`vrm:v4-plus`) — rien n'est perdu.
  const telV4 = useTelephoneV4();
  const [chercheV4, setChercheV4] = React.useState(false);
  const [feuilleV4, setFeuilleV4] = React.useState(false);
  React.useEffect(() => {
    if (ordinateur) return undefined;
    const p = (e) => { if (e && e.detail && e.detail.tab === 'messages' && !e.defaultPrevented) { e.preventDefault(); setFeuilleV4(true); } };
    const c = (e) => { if (e && e.detail && e.detail.tab === 'messages') setChercheV4((v) => !v); };
    window.addEventListener('vrm:v4-plus', p); window.addEventListener('vrm:v4-chercher', c);
    return () => { window.removeEventListener('vrm:v4-plus', p); window.removeEventListener('vrm:v4-chercher', c); };
  }, [ordinateur]);
  // (28 nov., messages-parfaits — Julien : « la sélection de la plateforme et du compte comme sur les autres écrans ») Le
  // MÊME filtre que Ventes, Annonces, Achats : la rangée de puces « Toutes · Vinted · Leboncoin… » (src/natif/FiltrePlateformes.jsx,
  // règle src/filtrePlateforme.js, choix retenu sur cet appareil) et le bouton « Compte » (`FiltreSeul`, retenu PAR VENDEUR).
  // Un fil est d'un site s'il porte une conversation de ce site ; un fil est du compte de son DERNIER message (la règle des groupes).
  // (5 déc., Messages v2 — Julien : « en haut de la page à chaque fois ») La MÊME rangée que Ventes (`BarreSitesComptes`) :
  // « Toutes », le logo de chaque site (plusieurs se cochent), « Comptes » à droite (cases) — tout en haut de l'écran.
  const [choixSites, poserSitesRetenu] = useFiltreSites('messages');
  // (19 déc., clic partout) Le site d'un lien (`?tab=messages&site=leboncoin`) : ses conversations seulement, le choix retenu intact ;
  // un toucher sur la rangée des sites ou « Tout voir » le lève (src/messagesSiteLien.js).
  const [siteLien, setSiteLien] = React.useState(() => prendreSiteMessages());
  React.useEffect(() => { const f = () => { const s = prendreSiteMessages(); if (s) setSiteLien(s); }; window.addEventListener(EVT_SITE_MESSAGES, f); return () => window.removeEventListener(EVT_SITE_MESSAGES, f); }, []);
  const poserSites = React.useCallback((l) => { leverSiteMessages(); setSiteLien(''); poserSitesRetenu(l); }, [poserSitesRetenu]);
  const [choixComptes, poserComptes] = useFiltreComptes('messages', (AUTH.user && AUTH.user.id) || '');
  const optionsSites = React.useMemo(() => { const n = {}; for (const f of fils) for (const p of f.plateformes) n[p] = (n[p] || 0) + 1; return ORDRE_FILTRE.filter((s) => n[s] > 0).map((s) => ({ cle: s, n: n[s] })); }, [fils]);
  const sitesF = site ? [site] : sitesMontresMessages(siteLien, sitesEffectifs(choixSites.join(','), optionsSites));
  const offreDe = (f) => { const o = f.convs.filter((c) => c.offre).map((c) => c.offre); return o.length ? o[o.length - 1] : null; };
  // (28 nov.) Les nombres des vues suivent le filtre Site + Compte (un total partiel ne se présente pas comme complet, §5).
  const nNonLuesDe = (l) => l.filter((f) => filNonLu(f)).length;   // (28 déc., v18) la règle d'Aujourd'hui : 7 jours
  // (29 déc., revue messages n° 11) LA pastille de Messages vient d'ici : la même règle que « Non lues », sur tous les fils (tous sites,
  //    tous comptes), + les questions eBay sans réponse ; pas lu (la part Vinted pas arrivée) ⇒ rien publié (la coque garde la sienne).
  const nPastille = vinted === undefined || vinted === null ? null : compterNonLuesEcran(fils, filNonLu, (f) => (f.plateformes || []).includes('ebay') && attenteARepondre(f) != null);
  React.useEffect(() => { publierNonLuesEcran(nPastille); }, [nPastille]);
  React.useEffect(() => () => publierNonLuesEcran(null), []);
  // (22 déc., ia-trois-idees) UNE notification par conversation dont le dernier message, PROUVÉ de l'autre personne, porte un
  // signal de prudence (src/iaConseils/signauxArnaque.js) — signée par le robot si `robotDit` existe, sinon l'île de l'app.
  // Aucune action sur la conversation ni sur l'acheteur.
  React.useEffect(() => {
    // Seulement les messages des 3 derniers jours (une vieille conversation ne sonne pas au premier chargement), 3 au plus par passage.
    let dites = 0;
    for (const f of fils) {
      if (dites >= 3) break;
      const d = f.dernier || f.convs[f.convs.length - 1];
      const at = d ? Number(d.at) || Date.parse(d.at) : NaN;
      if (!d || d.deMoi !== false || !d.apercu || !(Date.now() - at < 3 * 86400000)) continue;
      const r = signauxArnaque([{ t: d.apercu, deMoi: false }]);
      if (r.niveau === 'prudence' && notifierArnaque(f.cle, r, { ouvrir: () => ouvrir(f) })) dites++;
    }
  }, [fils]);   // eslint-disable-line react-hooks/exhaustive-deps
  const motCherche = cherche.trim().toLowerCase().replace(/^n°\s*/, '');
  const filsVus = motCherche ? fils.filter((f) => {
    const d = f.dernier || f.convs[f.convs.length - 1];
    const t = [f.num ? 'n°' + f.num : '', f.num || '', ...f.convs.map((c) => [c.nom, c.titre, c.compteNom].join(' ')), d ? d.apercu : ''].join(' ').toLowerCase();
    return t.includes(motCherche);
  }) : fils;
  const filsSite = !sitesF.length ? filsVus : filsVus.filter((f) => f.plateformes.some((p) => sitesF.includes(p)));
  const sitesFils = [...new Set(fils.flatMap((f) => f.plateformes))];
  // (9 déc., vendeur eBay seul) L'extension ne sert qu'à Vinted, Leboncoin et Vestiaire : chez un vendeur dont les plateformes
  // ne sont qu'eBay (son choix, ou Vinted retiré faute de compte), son état (« Extension pas joignable ») n'est pas montré ici —
  // eBay se lit par la connexion officielle. Pas su (aucun profil) ⇒ montré, comme avant.
  const profilMsg = useProfilVendeur();
  const extInutile = Array.isArray(profilMsg.plateformes) && profilMsg.plateformes.length > 0 && profilMsg.plateformes.every((x) => x === 'ebay');
  // Le compte d'un fil = celui de son DERNIER message (la clé des groupes plus bas : `plateforme:compte`), par IDENTITÉ.
  // (1er janv. 2027, Julien : « dans les messages sur Vinted, j'ai la possibilité de sélectionner un compte eBay ») Un fil relié entre deux
  // sites portait le compte de son DERNIER message, eBay compris : dans l'espace d'un site, c'est sa conversation DE CE SITE qui fait foi.
  const convCompte = (f) => compteDuFil(f, site);
  const cleCompteFil = (f) => { const d = convCompte(f); return `${d.plateforme || ''}:${d.compte == null ? '' : d.compte}`; };
  // (1er déc., messages-comptes) Le NOM d'un compte, jamais le nom d'un site pris pour un compte : avant, un compte sans nom lu
  // s'appelait « Vestiaire » (ou « eBay »). Vinted et Leboncoin : le nom lu ; eBay : SON pseudo (posé par la porte), sinon
  // « compte principal » ; Vestiaire (qui ne donne aucun nom) : « compte de l'onglet », « autre compte », « compte pas encore su ».
  // Le site est dit par le LOGO de la puce. Deux comptes au même libellé gardent deux puces (l'identité), la fin de leur identifiant les sépare.
  const faitsA = useFaitsAgir();
  const vcOuvertN = useCompteVcOuvert();
  const nomCompteDe = (x) => {
    if (x.nom) return x.nom;
    const id = x.cle.slice(x.cle.indexOf(':') + 1);
    if (x.site === 'ebay') { const ps = faitsA && faitsA.noms && faitsA.noms.ebay ? faitsA.noms.ebay[id] : ''; return ps || (id === 'principal' ? tr('msgf.ebayPrincipal') : tr('avenir.compteSans')); }
    if (x.site === 'vestiaire') return !id ? tr('vcMsg.sansCompte') : vcOuvertN && id === String(vcOuvertN) ? tr('msgf.vcOnglet') : tr('msgf.autreCompte');
    return tr('avenir.compteSans');
  };
  const comptesFils = (() => {
    const m = new Map();
    for (const f of filsSite) { const k = cleCompteFil(f); const d = convCompte(f);
      const x = m.get(k) || { cle: k, site: d.plateforme || '', nom: '', n: 0 }; x.n++; if (!x.nom && d.compteNom) x.nom = d.compteNom; m.set(k, x); }
    const L = [...m.values()].map((x) => ({ ...x, libelle: nomCompteDe(x) }));
    const bas = (t) => t.toLocaleLowerCase('fr'); const vus = new Map(); for (const x of L) vus.set(bas(x.libelle), (vus.get(bas(x.libelle)) || 0) + 1);
    for (const x of L) { const id = x.cle.slice(x.cle.indexOf(':') + 1); if (vus.get(bas(x.libelle)) > 1 && id) x.libelle += ' · …' + id.slice(-4); }
    return L.sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr') || a.cle.localeCompare(b.cle));
  })();
  const comptesF = choixComptes.filter((k) => comptesFils.some((x) => x.cle === k));
  const filsCompte = comptesF.length ? filsSite.filter((f) => comptesF.includes(cleCompteFil(f)) || estDemandee(f)) : filsSite;
  // (22 déc., ia-reponses-22dec) « À répondre » : le dernier message est de l'acheteur (lu, jamais deviné), ou une question eBay sans réponse.
  // (28 déc., v18) Jamais SES achats, une vente terminée, une offre close, ni un échange de plus de 7 jours (src/messages/aRepondre.js).
  const aRepondreFil = (f) => filARepondre(f, attenteARepondre(f) != null);
  const nAnciennes = filsCompte.filter((f) => filNonLuAncien(f)).length;
  const nARepondreDe = (l) => l.filter(aRepondreFil).length;
  // (28 déc., Julien : un litige ouvert doit se retrouver) « Litiges » : les conversations d'une vente en litige ouvert (ou en
  // retour) — la MÊME règle que Ventes → Litiges (src/litigeFil.js), par identité (n° de conversation, n° de transaction).
  const [litIds, setLitIds] = React.useState(null);
  // (29 déc., revue messages) relu quand les conversations CHANGENT (`vintedGarde`, stable d'un rendu à l'autre), pas à chaque rendu du
  //    parent ; les mêmes identités gardent la même valeur (aucun rendu de plus).
  const memeIds = (a, b) => a === b || (a instanceof Set && b instanceof Set && a.size === b.size && [...a].every((k) => b.has(k)));
  React.useEffect(() => { let vivant = true; lireLitigesTxn().then((m) => { if (vivant) { const n = identitesEnLitige(m, (tx) => etatTxn(tx)); setLitIds((av) => (memeIds(av, n) ? av : n)); } }).catch(() => {}); return () => { vivant = false; }; }, [vintedGarde]);
  const nLitigesDe = (l) => (litIds ? l.filter((f) => filEnLitige(f, litIds)).length : 0);
  const filsMontres = vue === 'litiges' ? filsCompte.filter((f) => filEnLitige(f, litIds)) : vue === 'nonlues' ? filsCompte.filter((f) => filNonLu(f) || (anciennesVues && filNonLuAncien(f))) : vue === 'arepondre' ? filsCompte.filter(aRepondreFil) : filsCompte;
  useNouveautes('messages', filsCompte.map((f) => ({ id: f.cle, t: f.at })));   // (21 déc.) le nombre au menu
  // Le prix mini d'un fil : celui posé à côté de SON N° (la fiche de ce N°, une seule — sinon rien), jamais deviné.
  const miniDuNum = (num) => { if (!num) return null; try { const F = load('vinted_annonce_numeros', {}) || {}; const k = cleNum(num);
    const l = Object.values(F).filter((x) => x && x.numero != null && cleNum(x.numero) === k); if (l.length !== 1) return null;
    const v = Number(String(l[0].min == null ? '' : l[0].min).replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : null; } catch (_) { return null; } };
  // (12 nov., Julien, CLAUDE.md §3 « Messages, comptes ») LES COMPTES SÉPARÉS : le compte de l'onglet d'abord, puis
  // chaque autre compte (le plus récent d'abord) ; DANS chaque compte, du plus récent au plus ancien. Le compte d'un
  // fil est celui de son DERNIER message (un fil relié de deux sites se range une fois). Rien n'est mélangé.
  const vcOuvert = useCompteVcOuvert();
  // (28 nov., messages-parfaits) « Compte de l'onglet » : LA règle du statut de l'extension (datée, revérifiée), plus le cookie
  // d'un battement d'il y a longtemps (`compteOnglet`, gardé pour l'appelant) — une seule source, aucune contradiction.
  const statutExt = useStatutExtension();
  const groupesFils = (() => {
    const m = new Map();
    for (const f of filsMontres) {
      const d = convCompte(f);
      const k = `${d.plateforme || ''}:${d.compte == null ? '' : d.compte}`;
      const g = m.get(k) || { cle: k, plateforme: d.plateforme || '', compte: d.compte == null ? '' : String(d.compte), nom: d.compteNom || '', fils: [] };
      if (!g.nom && d.compteNom) g.nom = d.compteNom;
      g.fils.push(f); m.set(k, g);
    }
    const t = (f) => (Number.isFinite(Number(f.at)) ? Number(f.at) : -Infinity);
    // (21 nov.) Vestiaire aussi : le compte ouvert dans l'onglet Vestiaire d'abord (règle du 12 nov., comptes SÉPARÉS) ;
    // Vestiaire ne donne pas de nom de compte : « Autre compte Vestiaire », « compte pas encore su ».
    const pseudoVc = (id) => { const p = autres && autres.vc && autres.vc.pseudos ? autres.vc.pseudos[id] : null; return p && p.nom ? p.nom : ''; };
    const nomVc = (g) => (!g.compte ? `${NOM_SITE.vestiaire} · ${tr('vcMsg.sansCompte')}` : pseudoVc(g.compte) ? `${NOM_SITE.vestiaire} · ${pseudoVc(g.compte)}` : vcOuvert && g.compte === String(vcOuvert) ? NOM_SITE.vestiaire : tr('vcMsg.autreCompte'));
    const L = [...m.values()].map((g) => ({ ...g, ...(g.plateforme === 'vestiaire' ? { nom: nomVc(g) } : {}),
      // (2 déc.) `statutExt.onglet` : le compte de l'onglet garde sa place et son libellé même avec une extension en retard
      // (« connectée, mais différente ») ; seuls les GESTES suivent la porte `peutAgir` (inchangée).
      onglet: (g.plateforme === 'vinted' && !!statutExt.onglet && g.compte === String(statutExt.onglet)) || (g.plateforme === 'vestiaire' && !!vcOuvert && g.compte === String(vcOuvert)),
      // (27 nov., Julien) Les questions eBay sans réponse d'abord, la plus ancienne en tête (src/filUnique.js `ordreARepondre`) ;
      // le reste, du plus récent au plus ancien (règle du 12 nov.).
      fils: ordreARepondre(g.fils.slice().sort((a, b) => t(b) - t(a))) }));
    // (21 déc., messages-favoris) LA règle de src/messages/ordreMessages.js : le compte de l'ONGLET d'abord (§3 « Messages,
    // comptes »), puis les comptes qui ont une question à répondre (la plus ancienne d'abord), puis les autres, du plus récent au
    // plus ancien. Avant, une question eBay faisait passer son compte DEVANT celui de l'onglet.
    void t;
    return ordreGroupesMessages(L, { at: (f) => (f ? f.at : null), attente: (g) => attenteARepondre(g.fils[0]) });
  })();
  const filDe = (cle) => fils.find((f) => f.cle === cle) || null;
  const vintedDe = (e) => (parCle.get(e.cle) || {}).c || null;
  const nomDe = (f) => {
    // (11 déc., vestiaire-egalite) Le pseudo public d'une personne Vestiaire, trouvé par SON identifiant, compte aussi.
    const v = f.convs.find((c) => (c.plateforme === 'vinted' || c.plateforme === 'vestiaire') && c.nom);
    if (v) return v.nom;
    const t = f.convs.find((c) => c.titre);
    return t ? t.titre : f.convs[0].plateforme === 'leboncoin' ? 'Acheteur Leboncoin' : f.convs[0].plateforme === 'ebay' ? 'Acheteur eBay' : 'Acheteur Vestiaire';
  };
  const ouvrir = (f) => {
    setVia('');
    setOuvert(f.cle);
    const seul = f.convs.length === 1 ? f.convs[0] : null;
    if (seul && seul.plateforme === 'vinted') { const c = vintedDe(seul); if (c) ouvrirVinted(c); }
    else fermerVinted();
  };
  const fermer = () => { setOuvert(''); setVia(''); fermerVinted(); };
  const repondre = (e) => { setVia(e.cle); if (e.plateforme === 'vinted') { const c = vintedDe(e); if (c) ouvrirVinted(c); } else fermerVinted(); };

  const choisi = ouvert ? filDe(ouvert) : null;
  const conv = choisi ? (via ? choisi.convs.find((c) => c.cle === via) : choisi.convs.length === 1 ? choisi.convs[0] : null) : null;
  // Le fil Vinted fermé de l'intérieur (sa flèche « retour ») ferme aussi ce choix.
  const vuVinted = React.useRef('');
  const cleVinted = conv && conv.plateforme === 'vinted' ? conv.compte + ':' + conv.conv : '';
  React.useEffect(() => {
    if (cleVinted && vintedOuvert === cleVinted) { vuVinted.current = cleVinted; return; }
    if (cleVinted && vuVinted.current === cleVinted && !vintedOuvert) { vuVinted.current = ''; if (via) setVia(''); else setOuvert(''); }
  }, [vintedOuvert, cleVinted]);
  // L'article EN TÊTE du fil : photo, N°, titre, dernière offre, prix mini (par le N° du fil, une identité).
  const enTete = (f) => { if (!f || (!f.num && !f.convs.some((c) => c.photo || c.titre))) return null; const ph = (f.convs.find((c) => c.photo) || {}).photo || null;
    const titre = (f.convs.find((c) => c.titre) || {}).titre || ''; const o = offreDe(f); const mini = miniDuNum(f.num);
    return <div className="n-fil-article" data-fil-article={f.num || ''}><span className="n-fil-article-photo">{ph ? <PhotoVinted src={ph} alt="" loading="lazy"/> : <Icon name="image" size={20}/>}</span>
      <span className="n-fil-article-texte"><span className="n-fil-article-titre">{titre}</span>
        <span className="n-fil-article-sous">{[f.num ? 'N°' + f.num : '', o ? tr('verre2.msg.offreDe', { m: montantCourt(o.prix) }) : '', mini != null ? tr('egalite.mini', { p: montantCourt(mini) }) : tr('tableau.msg.sansMini')].filter(Boolean).join(' · ')}</span></span></div>; };
  const panneau = () => {
    // (1er déc., debutant-2) L'état vide de l'ordinateur : une illustration légère (deux bulles au trait), la phrase qui dit
    // où toucher, et ce que ce volet montrera — plus un « Choisis un fil » seul dans un cadre pointillé.
    if (!choisi) return <div className="vrm-chat-empty n-msg-vide" data-msg-vide="">
      <svg className="n-msg-vide-ill" width="120" height="84" viewBox="0 0 120 84" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 10h56a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8H38l-12 10V48H14a8 8 0 0 1-8-8V18a8 8 0 0 1 8-8z"/>
        <path d="M86 34h20a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8h-4v10l-12-10H62a8 8 0 0 1-8-8v-4" opacity=".55"/>
        <path d="M22 24h40M22 34h26"/>
      </svg>
      <b className="n-msg-vide-t">{tr(fils.length || chargement ? 'deb2.msg.vide' : 'mclair.videDroite')}</b>
    </div>;
    if (!conv) return <FilFusionne key={choisi.cle} fil={choisi} vintedDe={vintedDe} lireVinted={lireVinted} ebayDe={(e) => (ebayTous && ebayTous.messages ? ebayTous.messages.get(e.compte + ':' + e.conv) : null)} onRepondre={repondre} onFermer={fermer} nomDe={nomDe}
      onDelier={choisi.convs.some((c) => Object.values(relies.liens || {}).some((l) => l && (l.a === c.cle || l.b === c.cle))) ? () => { ecrire(delierFil(relies, choisi.convs.map((c) => c.cle))); setOuvert(''); } : null}/>;
    const fermerConv = () => (via ? (setVia(''), fermerVinted()) : fermer());
    if (conv.plateforme === 'vinted') return vintedOuvert === conv.compte + ':' + conv.conv ? rendreVinted() : <div className="vrm-chat-empty" data-fil-etat="charge"><span>{tr('messages.lecture')}</span></div>;
    if (conv.plateforme === 'ebay') return <FilEbay key={conv.cle} x={ebayTous && ebayTous.messages ? ebayTous.messages.get(conv.compte + ':' + conv.conv) : null} onFerme={fermerConv} onEnvoye={relireEbay}/>;
    if (conv.plateforme === 'leboncoin') return <FilLeboncoin key={conv.cle} conv={conv.conv} nom={conv.compteNom || 'Leboncoin'} envoi={autres.lbc && autres.lbc.envoi} annonce={!!conv.apercu} apercuBoite={conv.apercu || ''} onFerme={fermerConv}/>;
    return <FilVcALaDemande key={conv.cle} conv={conv.conv} num={conv.num || ''} titre={conv.titre || ''} envoi={autres.vc && autres.vc.envoi} onFerme={fermerConv}/>;
  };

  const chargement = vinted === undefined || autres.lbc === undefined || autres.vc === undefined;
  const propositionsVues = chargement || !pairesLues ? [] : propositions;
  const sources = [['vinted', vinted === null ? 'passu' : 'lu'], ['leboncoin', autres.lbc === null ? 'passu' : 'lu'], ['vestiaire', autres.vc === null ? 'passu' : 'lu'], ['ebay', ebayTous === undefined ? 'charge' : ebayTous === null ? 'passu' : 'lu']];
  const pasLus = sources.filter(([, s]) => s === 'passu').map(([p]) => p);
  // (12 déc., leboncoin-suite) Des non-lus Leboncoin CONNUS (compteur) sans aucun fil Leboncoin rangé : on le dit, et où les ouvrir.
  const lbcNonLusSeuls = autres.lbc && Array.isArray(autres.lbc.nonLus) && autres.lbc.nonLus.length && !((autres.lbc.fils || []).length) ? autres.lbc.nonLus : null;
  if (autres.lbc && autres.lbc.nonLus === null && !pasLus.includes('leboncoin')) pasLus.push('leboncoin');
  // (1er janv. 2027) Leboncoin et Vestiaire sont cachés : l'avis reste (« pas su » n'est pas « rien »), le site ne se nomme pas (« Autre site »).
  const nomsPasLus = nomsAffiches(pasLus, tr('pf.autreSite'), (p) => p).map((p, i) => NOM_SITE[p] || (i ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(', ');
  // (4 déc., audit-site-3 — capture de Julien, Safari 1440 sombre : une barre grise vide au-dessus du titre) À l'ordinateur, la
  // hauteur des deux volets valait « écran − 200 px » sans compter ce qui est posé au-dessus (le bandeau de lecture…) : la page
  // entière défilait de ~50 px et le bandeau glissait sous la barre du haut, en bande grise sans texte. Les volets prennent
  // désormais la place QUI RESTE sous leur haut (mesurée, revue quand ce qui est au-dessus change), 360 px au moins.
  const refEspace = React.useRef(null);
  React.useLayoutEffect(() => {
    if (!refEspace.current || typeof window === 'undefined') return undefined;
    // (5 déc., R1 — CI rouge « 950 / 900 » propre à une PR, vert en local) Le nœud et `.vrm-main` étaient pris UNE fois au
    // montage : un écran monté avant d'être rangé dans `.vrm-main` (rendu différé, plus lent en CI), ou dont le nœud est
    // remplacé, ne se calait plus jamais et rien n'était surveillé — un bandeau tardif faisait déborder la page. Ils sont
    // relus à chaque calage, et les surveillances se branchent sur le `.vrm-main` trouvé (rebranchées s'il change).
    let raf = 0, raf2 = 0, main = null, ro = null, mo = null, surEl = null;
    // (28 déc., vitesse-ventes) Au téléphone (< 1000 px) les volets n'ont pas de hauteur posée : rien n'est mesuré ni surveillé. Avant, chaque
    // pose d'un bloc dans l'écran relançait le calage, qui lisait `innerWidth` (une mise en page forcée de tout l'écran) pour… retirer une
    // variable absente : 1,7 à 4,4 s de processeur (×4) à la 1re visite de Messages. La largeur est lue au montage et à chaque redimension.
    // (1er janv.) Par la requête de média : `innerWidth` lu ici, au montage, forçait la mise en page de toutes les rangées (370 ms, ×4).
    const lireLarge = () => { try { return window.matchMedia('(min-width: 1000px)').matches; } catch (_) { return window.innerWidth >= 1000; } };
    let large = lireLarge();
    const brancher = (el, m) => {
      if (m === main && el === surEl) return;
      if (ro) ro.disconnect(); if (mo) mo.disconnect(); ro = null; mo = null; main = m; surEl = el;
      if (!m) return;
      // Ce qui arrive APRÈS (bandeau de lecture, lignes sous la liste) : chaque bloc autour des volets est surveillé, et le calage
      // se refait encore à 0,5 s, 1,5 s et 4 s (en CI, le bandeau arrivait après la première mesure : page 950 / 900).
      try {
        ro = new ResizeObserver(caler); ro.observe(m);
        for (let x = el; x && x !== m; x = x.parentElement) { if (x !== el) ro.observe(x); for (const f of [x.previousElementSibling, x.nextElementSibling]) if (f) ro.observe(f); }
      } catch (_) {}
      // (5 déc., CI rouge « page 950 / 900 » après le 4 s) Un bandeau de la coque qui arrive TARD (bandeau d'abonnement, de statut,
      // compte bloqué…) est un NOUVEL enfant de `.vrm-main` : aucune taille surveillée ne change. Toute pose ou tout retrait d'un
      // bloc HORS des volets (dans `.vrm-main`) refait le calage (une fois par image au plus) ; ce qui change DANS les volets est ignoré.
      try {
        if (typeof MutationObserver === 'function') {
          mo = new MutationObserver((recs) => { const e = refEspace.current; if (recs.some((r) => r.target === m || !e || !e.contains(r.target))) caler(); });
          mo.observe(m, { childList: true, subtree: true });
        }
      } catch (_) {}
    };
    function caler() {
      cancelAnimationFrame(raf);
      if (!large) {
        if (ro) ro.disconnect(); if (mo) mo.disconnect(); ro = null; mo = null; main = null; surEl = null;
        const el = refEspace.current; if (el && el.style.getPropertyValue('--vrm-msg-h')) el.style.removeProperty('--vrm-msg-h');
        return;
      }
      raf = requestAnimationFrame(() => {
        const el = refEspace.current;
        if (!el || !el.isConnected) return;
        const m = el.closest('.vrm-main');
        brancher(el, m);
        if (window.innerWidth < 1000 || !m) { el.style.removeProperty('--vrm-msg-h'); return; }
        const haut = el.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop;
        const bas = parseFloat(getComputedStyle(m).paddingBottom) || 0;
        const h = Math.max(360, Math.floor(m.clientHeight - haut - bas - 16));
        el.style.setProperty('--vrm-msg-h', h + 'px');
        // Ce qui est posé SOUS les volets (marges des cadres de l'écran) : le dépassement mesuré est retiré.
        // (5 déc., audit-site-3 — CI rouge répété « 950 / 900 ») Et VÉRIFIÉ aux images suivantes (3 au plus) : un bloc au-dessus
        // qui finit de se poser entre-temps (une 2e ligne, une police) ne laisse plus la page déborder ; le calage se corrige.
        let essais = 0;
        const ajuster = () => {
          const e = refEspace.current; if (!e || !e.isConnected || window.innerWidth < 1000) return;
          const mm = e.closest('.vrm-main'); if (!mm) return;
          const trop = mm.scrollHeight - mm.clientHeight;
          const hc = parseFloat(e.style.getPropertyValue('--vrm-msg-h')) || h;
          if (trop > 0 && hc > 360) e.style.setProperty('--vrm-msg-h', Math.max(360, Math.floor(hc - trop)) + 'px');
          if (trop > 0 && ++essais < 3) raf2 = requestAnimationFrame(ajuster);
        };
        cancelAnimationFrame(raf2);
        ajuster();
        if (essais === 0) raf2 = requestAnimationFrame(ajuster);
      });
    }
    caler();
    const redim = () => { large = lireLarge(); caler(); };
    window.addEventListener('resize', redim);
    const tard = [500, 1500, 4000].map((ms) => setTimeout(caler, ms));
    return () => { cancelAnimationFrame(raf); cancelAnimationFrame(raf2); tard.forEach(clearTimeout); window.removeEventListener('resize', redim); if (ro) ro.disconnect(); if (mo) mo.disconnect(); };
  }, []);
  const slotBarre = React.useContext(BarreHautSlot);
  const montreEcran = useEcranGardeMontre();
  const muted = { fontSize: 13, color: C.muted, lineHeight: 1.5 };
  return (
    <div data-msg-clair="" data-fils-site-impose={site || undefined} data-fils-tous={chargement ? 'charge' : String(fils.length)} data-fils-sources={sources.map(([p, s]) => p + ':' + s).join(',')}>
      {telV4 ? null : fils.length ? <div className="n-fsc-colle vrm-ms-fsc" data-fsc-haut="" data-msg-site={sitesF.join(',') || 'tous'} data-msg-compte={comptesF.join(',') || 'tous'}>
        <BarreSitesComptes ecran="messages" seulSansToutes total={fils.length} sites={site ? [] : optionsSites} choixSites={sitesF} onSites={poserSites}
          comptes={comptesFils.map((x) => ({ cle: x.cle, libelle: x.libelle, site: x.site, n: x.n }))} choixComptes={comptesF} onComptes={poserComptes}/>
      </div>
      // (8 déc., cases-fixes-2) Pendant la lecture, la MÊME rangée (Toutes · Comptes) tient sa place : elle naissait au-dessus
      // du statut et de la recherche déjà peints et poussait tout le volet de 50 px (banc cases-fixes, froid).
      : chargement ? <div className="n-fsc-colle vrm-ms-fsc" data-fsc-haut="" data-msg-site="" aria-busy="true">
        <BarreSitesComptes ecran="messages" total={null} sites={[]} choixSites={[]} onSites={() => {}} comptes={[]} choixComptes={[]} onComptes={() => {}}/>
      </div> : null}
      {/* (17 déc., audit tablette T2) `data-fils-espace` / `data-fil-ouvert` : dans la coque d'ordinateur étroite (iPad en portrait), la
          liste OU la conversation (styles-mineral.css) — côte à côte, la conversation tombait à 136 px. */}
      <div className="vrm-message-workspace" ref={refEspace} data-fils-espace="" data-fil-ouvert={choisi ? '' : undefined}>
        <div className="vrm-inbox-column vrm-ms-colonne">
          {/* (14 nov., refonte — AJOUT 3) Les questions « Peut-être la même paire ? » passent dans UNE ligne
              « À faire · N › » : la feuille montre la question du moment avec SES deux gestes (Oui / Non),
              la suivante vient après. Rien n'est relié sans son clic. */}
          {/* (28 nov., messages-parfaits) Plus de « Choisir une action ▾ » ni de liste « Vinted ▾ » : le statut VRAI de
              l'extension (daté, revérifié ici et avant chaque geste), puis le filtre des autres onglets — la rangée de puces
              Site et le bouton « Compte » —, et « Relire eBay » en geste natif. Les vues (Toutes · Offres · Non lues) restent
              le segmenté sous la recherche. */}
          {/* (4 déc., audit-site-3 — capture de Julien, Safari 1440 sombre) L'EN-TÊTE DU VOLET (statut, sites, comptes,
              recherche, « À faire ») est UN bloc : à l'ordinateur il reste en haut du volet, seule la liste défile dessous —
              avant, tout le volet défilait et la rangée des sites était coupée à moitié par son bord (banc messages-etat-frais). */}
          <div className="vrm-ms-tete-liste" data-msg-tete-liste="" data-msg-outils={(fils.length || chargement) && (!telV4 || chercheV4 || cherche) ? '1' : undefined}>
            {/* (5 déc., Messages en deux volets) À l'ordinateur, l'état de l'extension est UNE pastille dans la barre du haut de
                l'écran (à côté de la cloche) — plus une ligne en tête de la liste. Au téléphone, il reste ici. */}
            {extInutile ? null : slotBarre ? (montreEcran ? createPortal(<StatutExtensionMessages pastille/>, slotBarre) : null) : telV4 ? null : <StatutExtensionMessages/>}
            {/* (5 déc.) Le site et le compte sont la rangée du haut de l'écran (`BarreSitesComptes`, plus haut) ; ici, « Relire eBay ». */}
            {sitesFils.includes('ebay') && !telV4 ? <div className="n-msg-filtres" data-msg-filtres="" data-msg-site={sitesF.join(',') || 'tous'} data-msg-compte={comptesF.join(',') || 'tous'}>
              <BoutonNatif variante="texte" icone={<Icon name="sync" size={16}/>} onClick={() => relireEbay()} attrs={{ 'data-msg-relire-ebay': '' }}>{tr('tableau.msg.relireEbay')}</BoutonNatif>
            </div> : null}
            {(fils.length || chargement) && (!telV4 || chercheV4 || cherche) ? <BarreOutils className="vrm-ms-msg-outils" valeur={cherche} onChange={setCherche} placeholder={tr('ms.msg.chercher')} label={tr('ms.msg.chercher')}
              data-msg-recherche="" champAttrs={{ 'data-msg-recherche': '', autoComplete: 'off', spellCheck: false, name: 'recherche-messages' }}/> : null}
            {/* (19 déc., clic partout) Au téléphone la rangée des sites est dans la feuille du « ⋯ » : le filtre posé par un lien se DIT ici,
                avec le geste qui le lève — jamais une liste réduite sans rien qui le dise. */}
            {siteLien && telV4 ? <p className="vrm-ms-site-lien" data-msg-site-lien={siteLien} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 16px 8px', fontSize: 14, color: C.muted }}>
              <span>{tr('msg.siteLien', { site: NOM_SITE[siteLien] || siteLien })}</span>
              <BoutonNatif variante="texte" ajuste onClick={() => { leverSiteMessages(); setSiteLien(''); }} attrs={{ 'data-msg-site-lien-tout': '' }}>{tr('msg.siteLienTout')}</BoutonNatif>
            </p> : null}
            {/* (22 nov., « zéro saut ») Les questions « même fil ? » ne se posent qu'une fois TOUTES les sources lues et les paires des
                conversations Vinted relues (`pairesLues`) : avant, la liste sans ses N° en proposait 1 050, puis la ligne partait (−52 px). */}
            <LigneAFaire n={propositionsVues.length} titre={tr('ms.msg.aFaire')} className="vrm-ms-msg-afaire" data-msg-afaire={propositionsVues.length}>
            {/* Une question à la fois (la liste reste au premier écran) ; « Non » ou « Oui » fait venir la suivante. */}
              {propositionsVues.slice(0, 1).map((p) => {
                const A = filDe(p.a), B = filDe(p.b); if (!A || !B) return null;
                return (
                  <div key={p.cle} data-fil-proposition={p.sorte} data-fil-a={p.a} data-fil-b={p.b} style={{ border: `1px solid ${C.border}`, borderRadius: 16, background: C.card, padding: 12, marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, color: C.text }}>
                      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: C.warn, flexShrink: 0 }}/>
                      {p.sorte === 'paire' ? `Peut-être ${motsVendeur().meme} ?` : tr('messages.peutEtreMeme2')}
                    </div>
                    <div style={{ ...muted, marginTop: 4 }}>
                      {[A, B].map((f, i) => <div key={f.cle} style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}><Marques plateformes={f.plateformes}/><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nomDe(f)}{f.num ? ` · N°${f.num}` : ''}</span></div>)}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      <Bouton variante="secondaire" data-fil-relier="" onClick={() => ecrire(relierFils(relies, p.a, p.b))}>{tr('messages.ouiMemeFil')}</Bouton>
                      <Bouton variante="secondaire" data-fil-refuser="" onClick={() => ecrire(refuserFils(relies, p.a, p.b))}>{tr('messages.non')}</Bouton>
                    </div>
                  </div>
                );
              })}
              {propositionsVues.length > 1 ? <p data-fil-propositions-autres={propositionsVues.length - 1} style={{ ...muted, margin: '-4px 0 10px' }}>{tr('messages.encore')} {propositionsVues.length - 1} {tr('messages.question')}{propositionsVues.length > 2 ? 's' : ''} {tr('messages.apresCelleCi')}</p> : null}
            </LigneAFaire>
          </div>
          <div className="vrm-ms-liste-defile" data-msg-liste-defile="">
          {/* (22 nov., 3e passe) Pendant la lecture, la recherche et les trois vues sont DÉJÀ posées (sans nombres) : rien ne
              bouge quand la liste arrive, et l'écran montré n'est pas un blanc sous une seule ligne (banc couches-chargement,
              Messages au 2e toucher : 0,3 s « vide » entre la copie et la liste). */}
          {/* (8 déc., cases-fixes-2) Des CLÉS : la même rangée des vues reste le même nœud quand la liste arrive, et l'attente ne
              devient pas la rangée des vues (React réutilisait son <div>, qui « remontait » de 50 px — banc cases-fixes, froid). */}
          {chargement && !fils.length ? <><div key="vues" className="vg-ms-vues" data-msg-vues={vue}><Segmente forme="pilules" libelle={tr('verre2.msg.filtre')} valeur={vue} onChange={choisirVue}
              options={[['toutes', tr('verre2.msg.toutes')], ['arepondre', tr('verre2.msg.aRepondre')], ['nonlues', tr('verre2.msg.nonLues')]].map(([k, l]) => ({ cle: k, libelle: l, n: null, place: k !== 'toutes', attrs: { 'data-msg-vue': k, 'data-cible': k === 'arepondre' ? 'offres' : undefined, 'aria-pressed': vue === k ? 'true' : 'false', style: { '--n-seg-min': caseNombre(k) } } }))}/></div>
            {/* (25 nov., chargement propre) La liste en cours de lecture : des rangées de squelette à la place du mot « Lecture… ». */}
            <div key="lecture" data-fils-lecture="">{typeof window !== 'undefined' && window.matchMedia('(max-width: 743px)').matches ? <AttenteSuite ecran="messages" secours={<Attente forme="rangees" n={6} vignette={44}/>}/> : <AttenteMessages/>}</div></>
            // (1er janv. 2027) Rien n'a pu être lu : « Aucun message » serait faux (« pas su » n'est pas « zéro »). Hors panne, la ligne du bas nomme le site.
            : !fils.length && !lbcNonLusSeuls && (baseKOFils || (site ? pasLus.includes(site) : pasLus.length)) ? <div data-fils-vide="passu" role="status" className="vrm-ms-rien" style={{ ...muted, padding: '12px 16px' }}>{baseKOFils ? tr('messages.pasPuLire') : null}</div>
            : !fils.length ? (lbcNonLusSeuls ? <LbcNonLus n={lbcNonLusSeuls}/> : (aucunSite ? null : site === 'vinted' ? <div data-fils-vide="vinted"><MessagesPasLus/></div> : <div data-fils-vide={site || 'tous'} className="vrm-ms-rien" style={{ ...muted, padding: '12px 16px' }}>{tr(site === 'ebay' ? 'mclair.videEbay' : 'messages.aucuneConversationLue')}</div>))
            : motCherche && !filsVus.length ? <div data-fils-rien="" className="vrm-ms-rien">{tr('ms.msg.rien', { x: cherche.trim() })}</div>
            : <><CompteurArnaque key="arnaque" n={filsMontres.filter((f) => { const d = f.dernier || f.convs[f.convs.length - 1]; return d && motifDeLApercu(d.apercu, d.deMoi); }).length}/>
              {/* (8 déc., v3 — Julien : « aucun ancien design ») Les trois vues = les PILULES de la v3 (`forme="pilules"`, comme Ventes),
                  plus la capsule d'avant.
                  (20 nov., chantier « boutons natifs ») Les trois vues = le Segmente natif (plus de puces faites main) ;
                  aria-pressed reste posé à côté d'aria-checked (les bancs d'hier désignent la vue choisie par lui). */}
              <div key="vues" className="vg-ms-vues" data-msg-vues={vue}>
                <Segmente forme="pilules" libelle={tr('verre2.msg.filtre')} valeur={vue} onChange={choisirVue}
                  options={[['toutes', tr('verre2.msg.toutes'), null], ['arepondre', tr('verre2.msg.aRepondre'), nARepondreDe(filsCompte)], ['nonlues', tr('verre2.msg.nonLues'), nNonLuesDe(filsCompte)], ...(nLitigesDe(filsCompte) > 0 || vue === 'litiges' ? [['litiges', tr('verre2.msg.litiges'), nLitigesDe(filsCompte)]] : [])].map(([k, l, n], i, tous) => { if (i === 0) noterChPilules(tous); return { cle: k, libelle: l, n: n || null, place: k !== 'toutes', attrs: { 'data-msg-vue': k, 'data-cible': k === 'arepondre' ? 'offres' : undefined, 'aria-pressed': vue === k ? 'true' : 'false', style: { '--n-seg-min': caseNombre(k) } } }; })}/>
              </div>
              {!filsMontres.length ? <div data-fils-filtre-vide={vue} className="vrm-ms-rien">{tr(vue === 'litiges' ? 'verre2.msg.aucunLitige' : vue === 'nonlues' ? 'verre2.msg.aucuneNonLue' : vue === 'arepondre' ? 'rac.prop.aucune' : 'msg.aucuneIci')}
                {/* (23 déc., messages-design) Un état vide dit quoi faire : revenir à toutes les conversations (la vue seule change). */}
                {vue !== 'toutes' ? <div style={{ marginTop: 8 }}><BoutonNatif variante="texte" ajuste onClick={() => setVue('toutes')} attrs={{ 'data-fils-voir-toutes': '' }}>{tr('mclair.voirToutes')}</BoutonNatif></div> : null}</div> : null}
              {/* (24 déc., messages-recents — Julien : « toutes les conversations soient mises dans les messages. Tout ») Plus de
                  plafond SILENCIEUX : avant, 80 rangées pour TOUS les comptes réunis, le compte de l'onglet d'abord — ses 300
                  conversations prenaient les 80 places et les autres comptes (leurs récentes comprises) n'étaient jamais montrés.
                  Désormais chaque compte montre ses MS_PAR_COMPTE plus récentes, puis « Voir N conversations de plus » (rien de caché
                  sans le dire ; `data-msg-groupe-montres` = rangées posées, `data-msg-groupe-n` = toutes). */}
              {filsMontresParCompte(groupesFils, plusDe, undefined, demandee ? estDemandee : null).map(({ g, vus, restent }) => {
                return (
                  <section key={g.cle} className="vg-ms-groupe" style={{ '--vg-groupe-h': (vus.length * 71 + 56) + 'px' }} data-msg-groupe={g.cle} data-msg-groupe-onglet={g.onglet ? '1' : undefined} data-msg-groupe-n={g.fils.length} data-msg-groupe-montres={vus.length}>
                    <h3 className="vg-ms-groupe-h">
                      {g.plateforme ? <span className="vg-ms-logo" aria-hidden="true"><LogoSite site={g.plateforme}/></span> : null}
                      {telV4 && g.compte ? <CompteV4 compte={{ uid: String(g.compte).replace(/^lbc-account:/, ''), login: g.nom || NOM_SITE[g.plateforme] || tr('avenir.compteSans'), site: g.plateforme }} taille={22}/>
                        : <b className={g.plateforme === 'vinted' ? 'vrm-sensible' : undefined}>{g.nom || NOM_SITE[g.plateforme] || tr('avenir.compteSans')}</b>}
                      {g.onglet ? <span className="vg-ms-onglet">{tr('verre2.msg.compteOnglet')}</span> : null}
                      {/* (24 nov.) « Lecture seule » : aucune extension n'a ce compte dans un onglet — ses fils restent lisibles. (1er déc., debutant-2)
                          Un cadenas discret (nommé au lecteur d'écran, la raison au survol) : plus une pastille sur chaque compte. */}
                      {['vinted', 'leboncoin', 'vestiaire'].includes(g.plateforme) && g.compte ? <BadgeLectureSeule forme="icone" site={g.plateforme} compte={String(g.compte).replace(/^lbc-account:/, '')}/> : null}
                    </h3>
                    <div className="vrm-msg-list vg-ms-liste">
                      {vus.map((f, i) => {
                        const d = f.dernier || f.convs[f.convs.length - 1];
                        const offre = offreDe(f);
                        const photo = (f.convs.find((c) => c.photo) || {}).photo || (f.convs.find((c) => c.photoBoite) || {}).photoBoite || null;
                        const avatar = (f.convs.find((c) => c.avatar) || {}).avatar || null;
                        const nomF = nomDe(f);
                        const inconnu = !f.convs.some((c) => c.nom || c.avatar);   // (11 déc.) une photo de profil connue (Vestiaire : la cloche) suffit
                        const sensible = f.convs.some((c) => c.plateforme === 'vinted');
                        const motif = d ? motifDeLApercu(d.apercu, d.deMoi) : null;
                        const titreF = (f.convs.find((c) => c.titre) || {}).titre || '';
                        // (18 déc.) Une PERSONNE nommée : son pseudo Vinted ou Vestiaire, ou sa photo de profil. Leboncoin et eBay ne la nomment pas
                        // (le `nom` d'une conversation Leboncoin est celui du COMPTE) : le logo du site, jamais les initiales d'« Acheteur Leboncoin ».
                        const nommee = f.convs.some((c) => ((c.plateforme === 'vinted' || c.plateforme === 'vestiaire') && c.nom) || c.avatar);
                        const ap = apercuDuFil(d, { offre, titre: titreF !== nomF ? titreF : '', t: tr, montant: montantCourt });
                        return (
                          <button key={f.cle} type="button" className={'vg-fil' + ' vrm-kr' + (filNonLu(f) ? ' is-nonlu' : '') + (ouvert === f.cle ? ' is-current' : '')} style={i < 12 ? { '--i': i } : undefined}
                            data-fil={f.cle} data-fil-convs={String(f.convs.length)} data-fil-sites={f.plateformes.join(',')} data-fil-num={f.num || undefined} data-nonlu={f.nonLu === true ? '1' : undefined}
                            data-fil-at={f.at != null ? String(f.at) : ''} data-fil-offre={offre ? String(offre.prix) : undefined} data-fil-attente={attenteARepondre(f) != null ? '1' : undefined}
                            data-cible={attrCible(...f.convs.flatMap((c) => [['conv', c.conv], c.uuid ? ['conv', c.uuid] : null, c.compte != null && c.compte !== '' ? ['conv', String(c.compte).replace(/^lbc-account:/, ''), c.conv] : null]).filter(Boolean))}
                            onClick={() => ouvrir(f)}>
                            {/* (18 déc., Julien : « le même visuel que Kops pour les cases avec les articles ») LA RANGÉE FAÇON KOPS :
                                à gauche la PERSONNE (sa photo de profil, sinon son initiale ; pas nommée ⇒ le logo du site), au milieu
                                « pseudo · compte VRM concerné · il y a 6 min », puis l'aperçu du dernier message, et à DROITE l'ARTICLE en
                                vignette (sa photo PAR IDENTITÉ, `convVinted` ⇒ `paire.photo` ; jamais devinée) avec son N° posé dessous.
                                Les mêmes valeurs qu'hier (aperçu, offre, à répondre, non lu) : rien n'est calculé ici. Les anciennes
                                classes `vg-fil-*` ne sont plus posées dans la rangée (leurs règles, en `!important` dans six couches,
                                tiraient chacune leur dessin) : `vrm-kr-*`, src/messages/rangee-kops.css. */}
                            <span className="vrm-kr-av" aria-hidden="true" data-fil-tuile={!nommee ? 'site' : avatar ? 'avatar' : 'initiale'}>
                              {!nommee ? <span className="vrm-kr-av-site"><LogoSite site={f.plateformes[0]} taille={22}/></span>
                                : <AvatarPersonne photo={avatar} nom={nomF} taille={telV4 ? 44 : 46} Photo={PhotoVinted} sensible={sensible} deux/>}
                              {/* (23 déc., messages-design) La pastille du site sur le coin de la personne (comme WhatsApp Business / Vinted) :
                                  le site se lit d'un coup d'œil, l'étiquette du compte reste sous l'aperçu. */}
                              {nommee && (!telV4 || f.plateformes.length > 1) ? <span className="vrm-kr-site" data-fil-site-pastille={f.plateformes[0]}><LogoSite site={f.plateformes[0]} taille={12}/></span> : null}
                            </span>
                            <span className="vrm-kr-mid">
                              <span className="vrm-kr-1">
                                <MarqueNouveau genre="messages" id={f.cle} t={f.at}/><b className={'vrm-kr-nom' + (sensible ? ' vrm-sensible' : '')} data-stream-type={sensible ? 'acheteur' : undefined} data-plein={nomF}>{nomSecable(nomF)}</b>
                                {/* (27 déc.) au téléphone, l'en-tête du groupe dit déjà le compte et le site : la rangée ne les répète que si elle en réunit plusieurs. */}
                                {(!telV4 || f.plateformes.length > 1) && (g.nom || NOM_SITE[g.plateforme]) ? <span className="vrm-kr-compte" data-fil-compte={g.compte != null ? String(g.compte).replace(/^lbc-account:/, '') : g.plateforme} data-plein={g.nom || NOM_SITE[g.plateforme]}>
                                  {f.plateformes.length > 1 ? <Marques plateformes={f.plateformes}/> : <LogoSite site={g.plateforme || f.plateformes[0]} taille={13}/>}
                                  <span className={g.plateforme === 'vinted' ? 'vrm-sensible' : undefined} data-stream-type={g.plateforme === 'vinted' ? 'compte' : undefined}>{g.nom || NOM_SITE[g.plateforme]}</span>
                                </span> : null}
                                <span className="vrm-kr-quand">{f.at ? <QuandRelatif at={f.at}/> : null}{filNonLu(f) ? <span className="vrm-sr-seul" data-fil-nonlu-dit=""> · {tr('messages.nonLu')}</span> : null}{/* (22 déc., nouveau-fin) « non lu » = le GRAS, plus un point : le seul point de l'app veut dire « Nouveau » (src/vu/nouveaute.js) */}</span>
                              </span>
                              <span className="vrm-kr-2">
                                <span className="vrm-kr-apercu" data-fil-apercu={ap.etat} data-fil-genre={ap.genre || undefined} data-plein={ap.texte || undefined}>{ap.toi ? <span className="vrm-kr-toi">{tr('messages.toi')} </span> : null}{ap.texte}</span>
                              </span>
                              {offre || aRepondreFil(f) || f.convs.length > 1 || motif ? <span className="vrm-kr-3">
                                {offre ? <span className="vrm-kr-offre" data-fil-badge-offre="" data-fil-offre-puce="">{Icon ? <Icon name="tag" size={12}/> : null}{tr('verre2.msg.offreDe', { m: montantCourt(offre.prix) })}</span> : null}
                                {aRepondreFil(f) ? <span className="vrm-kr-etat vrm-kr-a-repondre" data-fil-a-repondre="">{tr('verre2.msg.aRepondre')}</span> : null}
                                {f.convs.length > 1 ? <span className="vrm-kr-etat" data-fil-relie="">{trj('messages.conv', { x: f.convs.length })}</span> : null}
                                <PastilleArnaque motif={motif}/>
                              </span> : null}
                            </span>
                            <span className="vrm-kr-art" aria-hidden="true" data-fil-article={photo ? 'photo' : 'aucune'}>
                              <MiniatureArticle photo={photo} Photo={PhotoVinted} className="vrm-kr-art-ph"/>
                              {f.num ? <span className="sb-plaque vrm-kr-plaque" data-fil-plaque={f.num}><small>N°</small>{f.num}</span> : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {restent > 0 ? <div className="vg-ms-plus" style={{ padding: '8px 16px' }}>
                      <BoutonNatif variante="texte" ajuste onClick={() => voirPlus(g.cle)} attrs={{ 'data-msg-voir-plus': g.cle, 'data-msg-restent': String(restent) }}>{tr('ms.voirPlus', { n: Math.min(MS_PAS, restent) })}</BoutonNatif>
                    </div> : null}
                  </section>
                );
              })}
            </>}
          {/* (22 nov.) Dit sous la liste une fois la liste là : posé pendant la lecture, il était poussé hors de la fenêtre.
              (10 déc., bugs-ordi) Avec la marge des rangées (16) : il était collé au bord gauche du volet (banc ordi-bugs-10dec M1). */}
          {/* (28 déc., v18) Ce qui n'est pas compté est dit, avec son geste : les non-lues de plus de 7 jours, les conversations masquées. */}
          {vue === 'nonlues' && nAnciennes && !anciennesVues ? <div style={{ padding: '4px 16px' }}><BoutonNatif variante="texte" ajuste onClick={() => setAnciennesVues(true)} attrs={{ 'data-msg-anciennes': String(nAnciennes) }}>{tr('ms.msg.anciennes', { n: nAnciennes })}</BoutonNatif></div> : null}
          {vientDeMasquer || masquees > 0 ? <div className="vrm-ms-masquees" role="status" data-conv-retirees={String(masquees)} style={{ ...muted, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, padding: '4px 16px' }}>
            <span>{vientDeMasquer ? tr('ms.msg.masquee') : tr('ms.msg.masquees', { n: masquees })}</span>
            {vientDeMasquer && onAnnulerMasquer ? <BoutonNatif variante="texte" ajuste onClick={onAnnulerMasquer} attrs={{ 'data-conv-annuler-masquer': '' }}>{tr('ta17.annuler')}</BoutonNatif>
              : onRemettre ? <BoutonNatif variante="texte" ajuste onClick={onRemettre} attrs={{ 'data-conv-remettre': '' }}>{tr('ms.msg.remettre')}</BoutonNatif> : null}
          </div> : null}
          {fils.length && lbcNonLusSeuls ? <LbcNonLus n={lbcNonLusSeuls}/> : null}
          {pasLus.length && !aucunSite && !baseKOFils && !(chargement && !fils.length) ? <p data-fils-pas-lus={pasLus.join(',')} style={{ ...muted, marginTop: 8, paddingInline: 16 }}>{trj('messages.puLireRien', { x: nomsPasLus })}</p> : null}
          {ebayTous === undefined ? <p data-fils-ebay="charge" style={{ ...muted, marginTop: 8, paddingInline: 16 }}>{tr('ebay.fil.lecture')}</p> : null}
          </div>
        </div>
        <div className="vrm-chat-column">{ordinateur && choisi && !(conv && conv.plateforme === 'vinted') ? enTete(choisi) : null}{panneau()}</div>
      </div>
      {/* (9 déc., maquette v4 19) La feuille du « ⋯ » de Messages au téléphone : ce qui n'est plus posé sur l'écran, les mêmes gestes. */}
      {telV4 ? <Feuille ouverte={feuilleV4} onFermer={() => setFeuilleV4(false)} titre={tr('nav.messages')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-msg-v4-feuille': '' }}>
        <GroupeNatif>
          {onFavoris ? <RangeeNatif titre={tr('menu.favorisCourt')} icone={<Icon name="heart" size={20}/>} fin="chevron" onClick={() => { setFeuilleV4(false); onFavoris(); }} attrs={{ 'data-msg-v4-favoris': '' }}/> : null}
          {/* (19 déc., sans-doublons) La loupe de la barre du haut (`data-v4-chercher`, App.jsx) ouvre déjà la recherche : « Chercher »
              ici seulement quand la barre n'en porte pas (titre posé par l'écran) — pas deux fois. */}
          {feuilleV4 && typeof document !== 'undefined' && document.querySelector('[data-v4-chercher]') ? null
            : <RangeeNatif titre={tr('v4.chercher')} icone={<Icon name="search" size={20}/>} fin="chevron" onClick={() => { setFeuilleV4(false); setChercheV4(true); }} attrs={{ 'data-msg-v4-chercher': '' }}/>}
          {sitesFils.includes('ebay') ? <RangeeNatif titre={tr('tableau.msg.relireEbay')} icone={<Icon name="sync" size={20}/>} onClick={() => { setFeuilleV4(false); relireEbay(); }} attrs={{ 'data-msg-relire-ebay': '' }}/> : null}
          <RangeeNatif titre={tr('v4.menu')} icone={<Icon name="grid" size={20}/>} fin="chevron" onClick={() => { setFeuilleV4(false); try { window.dispatchEvent(new CustomEvent('vrm:v4-menu')); } catch (_) {} }} attrs={{ 'data-msg-v4-menu': '' }}/>
        </GroupeNatif>
        {fils.length ? <div className="vrm-ms-fsc" data-msg-site={sitesF.join(',') || 'tous'} data-msg-compte={comptesF.join(',') || 'tous'} data-msg-v4-filtres="">
          <BarreSitesComptes ecran="messages" seulSansToutes total={fils.length} sites={site ? [] : optionsSites} choixSites={sitesF} onSites={poserSites}
            comptes={comptesFils.map((x) => ({ cle: x.cle, libelle: x.libelle, site: x.site, n: x.n }))} choixComptes={comptesF} onComptes={poserComptes}/>
        </div> : null}
        <StatutExtensionMessages/>
      </Feuille> : null}
    </div>
  );
});

// ⚠️ (1er janv. 2027, toucher Ventes pendant que Messages se rouvre) L'ÉCRAN DES CONVERSATIONS NE SUIT PLUS CHAQUE RENDU DE LA COQUE. L'écran qui
// l'héberge se redessine à chaque lecture finie (une dizaine de fois à l'ouverture) et lui passait des fonctions neuves : TOUTES les
// rangées étaient refaites à chaque fois (mesuré, 390 ×4 : 250 à 380 ms par passage), devant le toucher qui attendait.
// Il ne se redessine que si ce qu'il montre a changé :
//   · la liste (`stableListe`, mêmes conversations ⇒ même liste) ET sa signature (une conversation peut être complétée SUR PLACE, sa paire arrive après) ;
//   · une conversation Vinted OUVERTE est dessinée par l'hôte (`rendreVinted` lit SON état) : tant qu'elle l'est, chaque rendu passe, comme avant ;
//   · la langue, et la minute qui passe (7 jours, « à répondre » lisent l'heure).
// Les gestes appellent toujours la DERNIÈRE fonction de l'hôte (`hote.current`), jamais celle d'un rendu passé.
export function FilsTous(props) {
  const { vinted, vintedOuvert } = props;
  const hote = React.useRef(props);
  React.useLayoutEffect(() => { hote.current = props; });
  const gestes = React.useMemo(() => Object.fromEntries(['ouvrirVinted', 'fermerVinted', 'rendreVinted', 'lireVinted', 'onFavoris', 'onAnnulerMasquer', 'onRemettre']
    .map((k) => [k, (...a) => { const f = hote.current[k]; return typeof f === 'function' ? f(...a) : undefined; }])), []);
  // La signature des conversations Vinted : le regroupement se refait dès qu'une conversation, son aperçu ou sa paire change.
  const sigVinted = Array.isArray(vinted) ? vinted.map((x) => { const c = x.c || {}; let p = ''; try { p = JSON.stringify(x.paire || null); } catch (_) {} const u = c.opposite_user || {}; return [c.id, c.updated_at, c.unread, c.description, u.id, u.login, u.photo && u.photo.url, Array.isArray(c.item_photos) && c.item_photos[0] ? c.item_photos[0].url : '', c._acc && c._acc.vinted_user_id, x.compte, x.offre ? x.offre.prix : '', x.attend ? 1 : 0, x.deMoi === true ? 1 : 0, p, x.dernier ? JSON.stringify(x.dernier) : '', c.titre].join("§"); }).join('¶') : String(vinted);
  const vintedGarde = stableListe(gardeFils('vinted'), vinted);
  const siPose = (k) => (props[k] ? gestes[k] : null);
  return <FilsTousVue {...props} {...gestes} vinted={undefined} vintedGarde={vintedGarde} sigVinted={sigVinted} onFavoris={siPose('onFavoris')} onAnnulerMasquer={siPose('onAnnulerMasquer')} onRemettre={siPose('onRemettre')}
    rendreVinted={vintedOuvert ? props.rendreVinted : gestes.rendreVinted} langue={langueCourante()} minute={Math.floor(Date.now() / 60000)}/>;
}
