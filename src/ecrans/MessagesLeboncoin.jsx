// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { ComposerReponse, GestesOffreLbc, remplirReponse } from '../agir/Agir.jsx';
import { CarteOffre } from '../agir/CarteOffre.jsx';   // (30 nov., 5.466 `lbcaccepteroffre`) la carte d'offre du fil, la même que Vinted
import { offreLbcEnAttente, offreLbcTranchee, plancherOffreLbc } from '../offreLbc.js';
import { plancherBaisse } from '../reglesAuto.js';   // (24 nov.) répondre depuis VRM si l'extension a CE compte dans un onglet
import { STYLE_FLOU, lbcFloute } from '../flouCompte.js';
import { motsVendeur } from '../profilVendeur.js';
import React, { useState, useEffect } from 'react';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { PAS_SU } from '../libelles.js';
import { AlerteArnaque, CompteurArnaque, PastilleArnaque } from '../AlerteArnaque.jsx';
import { motifDeLApercu } from '../antiArnaque.js';
// (11 nov., anti-arnaque) L'aperçu d'un fil Leboncoin : son auteur se lit dans `dernierDeMoi` (texte ⇒ « true »/« false »).
const deMoiMeta = (v) => (v === 'true' || v === true ? true : v === 'false' || v === false ? false : null);
import { trierRecents, sansDoublons } from '../ordreConversations.js';
import { etatEnvoiExtension, dejaDansFil, filPasLu } from '../envoiFil.js';   // (12 nov.) l'envoi vu dans le fil
import { EnvoiDansFil, FilPasLu, FilIllisible } from '../composants/EnvoiDansFil.jsx';
import { REQ_BOITE_LBC, filsAvecBoiteLbc } from '../leboncoin/boiteLbc.js';
import { Bouton, C, EXT_CAPACITES, Icon, PhotoVinted, SUPABASE_URL, annonceLbcALui, annonceLbcEnVente, annoncesLbcVendues, comptesLbcProuves, comptesLbcSession, extSait, ilYaBr, lbcListingsSession, lireBaseRelue, load, cleNum, reponsesRapidesPartagees, useCompteLbcOuvert, useVueSession, vmrCmd } from '../App.jsx';
import { BulleConv, CadreFil, ComposeConv, FicheConvVolet, LigneConv, PiedSansEnvoi, RapidesConv, TeteFil } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran
import { tr, localeCourante } from '../i18n/index.js';
import { EtatSite } from '../sites/SiteSoigne.jsx';   // (28 nov.) les pages des sites soignées
import { interessesParAnnonce } from '../interessesLbc.js';   // (20 nov., 5.410) les personnes qui ont écrit, par annonce
// (4 déc., lot parite-app) Les réponses rapides de Vinted (src/ReponsesRapidesApp.jsx, la même règle, `site` passé) et
// « Traduire » sur l'appareil (src/TraduireLocal.jsx : la ligne qui dit quand le navigateur ne sait pas). Chargées à la demande.
import { TraductionAbsente } from '../TraduireLocal.jsx';
import { lazySur } from '../chargementSur.js';
const ReponsesRapidesParesseuses = lazySur(() => import('../ReponsesRapidesApp.jsx'));
const ReponsesRapidesP = (props) => <React.Suspense fallback={null}><ReponsesRapidesParesseuses {...props}/></React.Suspense>;


// ⟦← App.jsx #1⟧
// ⟦→ ecrans/Leboncoin.jsx #8⟧

// ── LEBONCOIN : UN FIL, ET RÉPONDRE SUR SON CLIC (3 nov., extension 5.318) ──
// Le fil (`lbc_fil_{conv}`) : le texte des messages, leur date, « de toi » —
// jamais le nom de la personne. « Envoyer » n'existe qu'avec
// `extSait('lbcrepondre') === 'ok'` ET une recette APPRISE de son propre envoi
// (`lbc_envoi.appris`) ; sinon le pied mène à Leboncoin. Part de l'onglet
// leboncoin.fr connecté sur le compte du fil, une à la fois, dans les 50 actions/h.
const etiquetteResultatLbc = (r) => {
  if (!r) return { ton: 'muet', texte: tr('messages.extensionReponduJe') };
  if (r.accepte === true && r.etape === 'fait') return { ton: 'ok', texte: tr('messages.envoyeLeboncoin') };
  if (r.accepte === true && r.etape === 'incertain') return { ton: 'muet', texte: r.raison || tr('messages.jeSaisMessage') };
  if (r.accepte === true && r.etape === 'refuse') return { ton: 'ko', texte: r.raison || tr('messages.leboncoinRefuseMessage') };
  return { ton: 'ko', texte: (r.raison ? r.raison.charAt(0).toUpperCase() + r.raison.slice(1) : "Rien n'est parti.") + (/[.!]$/.test(r.raison || '') ? '' : '.') };
};
function FilLeboncoin({ conv, nom, compte = '', envoi, annonce = false, apercuBoite = '', onFerme }) {
  const [fil, setFil] = React.useState(undefined);   // undefined en cours · null pas su · objet
  const [texte, setTexte] = React.useState('');
  const [enCours, setEnCours] = React.useState(false);
  const [res, setRes] = React.useState(null);
  // (12 nov.) L'envoi se voit DANS le fil (src/envoiFil.js) : { etat, texte, depuis }.
  const [envoiFil, setEnvoiFil] = React.useState(null);
  const relire = React.useCallback(async () => {
    const j = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_fil_${encodeURIComponent(conv)}&select=messages:data->messages,page:data->>page,compte:data->>compte,annonce:data->>annonce,offres:data->offres`);
    if (!Array.isArray(j)) { setFil(null); return; }
    setFil(j[0] ? { messages: Array.isArray(j[0].messages) ? j[0].messages : [], page: j[0].page || '', compte: String(j[0].compte || ''), annonce: /^\d{6,12}$/.test(String(j[0].annonce || '')) ? String(j[0].annonce) : '', offres: Array.isArray(j[0].offres) ? j[0].offres : [] } : { messages: null, page: '' });
  }, [conv]);
  React.useEffect(() => { relire(); }, [relire]);
  React.useEffect(() => {
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'lbc') relire(); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, [relire]);
  const cap = extSait('lbcrepondre');
  const peut = cap === 'ok' && envoi && envoi.appris === true;
  const envoyer = () => {};   // (20 nov., décision de Julien) répondre : dans le panneau de l'extension
  const style = { fontSize: 13, color: C.muted, lineHeight: 1.55, textAlign: 'center', padding: '20px 0' };
  let corps;
  if (fil === undefined) corps = <div data-lbc-fil-etat="charge" style={style}>…</div>;
  // (12 nov.) Lecture ratée ≠ vide : la raison et « Réessayer ».
  else if (fil === null) corps = <FilIllisible attrs={{ 'data-lbc-fil-etat': 'pas-su' }} texte={tr('ta17.lbcFilKo')} onRelire={() => { setFil(undefined); relire(); }}/>;
  // (12 nov.) Un fil vide que la liste annonce : « pas encore lu · Relire », jamais « aucun message ».
  // (13 déc., 5.643) Une conversation de la BOÎTE jamais ouverte : son dernier message (celui que la liste Leboncoin
  // donne, « de qui » pas su) et le geste qui fait lire le fil entier — l'ouvrir une fois sur leboncoin.fr.
  else if (!(fil.messages && fil.messages.length) && apercuBoite) corps = (
    <div data-lbc-fil-etat="boite" style={{ display: 'grid', gap: 14, padding: '8px 0' }}>
      <div data-lbc-boite-apercu="" style={{ border: `1px solid ${C.border}`, borderRadius: 14, padding: '12px 14px', background: C.card }}>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>{tr('messages.lbcBoite.dernier')}</div>
        <div style={{ fontSize: 15, color: C.text, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{apercuBoite}</div>
      </div>
      <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
        <span style={{ fontSize: 13, color: C.muted }}>{tr('messages.lbcBoite.ouvrir')}</span>
        <Bouton variante="secondaire" href={`https://www.leboncoin.fr/messages/id/${encodeURIComponent(conv)}`} target="_blank" rel="noopener noreferrer" data-lbc-boite-ouvrir="">{tr('messages.ouvrirLeboncoin')}</Bouton>
      </div>
    </div>
  );
  else if (filPasLu(fil.messages, annonce)) corps = <FilPasLu attrs={{ 'data-lbc-fil-etat': 'vide' }} onRelire={relire}/>;
  else if (!fil.messages || !fil.messages.length) corps = <div data-lbc-fil-etat="vide" style={style}>—</div>;
  else corps = (
    <div data-lbc-fil-etat="lu" data-lbc-fil-n={fil.messages.length} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {fil.messages.slice(-80).map((m, i) => (
        <BulleConv key={m.id || i} moi={m.deMoi === true} qui={m.deMoi === true ? 'Toi' : ''} texte={m.t} quand={Date.parse(m.at || '') || null} avecDate traduire={m.deMoi !== true ? m.t : ''}
          attrs={{ 'data-lbc-msg': m.deMoi === true ? 'moi' : m.deMoi === false ? 'autre' : 'passu' }}/>
      ))}
    </div>
  );
  const envoiVu = <EnvoiDansFil envoi={envoiFil} Bulle={BulleConv} site="Leboncoin" onReessayer={envoyer} reessayerDesactive={enCours || !texte.trim()}
    dejaLu={!!(envoiFil && fil && dejaDansFil(fil.messages, envoiFil.texte, envoiFil.depuis))}/>;
  // La page où le fil a été VU (sur leboncoin.fr), sinon la messagerie — jamais une adresse devinée.
  const page = fil && /^\/messages[\w/.-]*$/.test(fil.page || '') ? fil.page : '/messages';
  const lien = `https://www.leboncoin.fr${page}`;
  const resultat = res && <div role="status" data-lbc-resultat={res.ton} style={{ fontSize: 13, color: res.ton === 'ko' ? C.warn : res.ton === 'ok' ? C.text : C.muted, lineHeight: 1.5, marginBottom: 8 }}>{res.texte}</div>;
  // (24 nov., Julien : « répondre à mes messages […] si l'extension est connectée ») Répondre DEPUIS VRM, par la porte
  // (src/agir/peutAgir.js) : le compte du fil (rangé par l'extension) doit être le compte privé d'un onglet leboncoin.fr
  // d'une extension connectée ; sinon le champ reste visible, éteint, avec la raison et le geste.
  void peut; void resultat; void lien;
  const compteFil = (fil && fil.compte) || compte || '';
  // (30 nov., 5.466 `lbcaccepteroffre` — Julien : « fait pareil pour leboncoin ») L'OFFRE DU FIL qui attend SA réponse
  // (`offreLbcEnAttente` : la dernière, de l'acheteur, en attente, montant lu — src/offreLbc.js, la règle de l'extension) :
  // la même carte que Vinted (montant, −N % sous le prix de l'annonce, son prix mini) et « Refuser » · « Accepter N € » par la
  // porte. Une offre déjà tranchée : une ligne, aucun bouton.
  const [prixAnnonce, setPrixAnnonce] = React.useState(null);
  const [titreAnnonce, setTitreAnnonce] = React.useState('');   // (4 déc., lot parite-app) pour les réponses rapides ({article})
  const annonceFil = fil && fil.annonce ? fil.annonce : '';
  React.useEffect(() => {
    let vivant = true;
    if (!annonceFil) { setPrixAnnonce(null); setTitreAnnonce(''); return undefined; }
    lbcListingsSession().then((l) => { if (!vivant) return; const it = l && l.items ? l.items[annonceFil] : null; const p = it ? Number(Array.isArray(it.price) ? it.price[0] : it.price) : NaN; setPrixAnnonce(Number.isFinite(p) && p > 0 ? p : null); setTitreAnnonce(it ? String(it.subject || it.title || '') : ''); }).catch(() => {});
    return () => { vivant = false; };
  }, [annonceFil]);
  // (30 nov., 5.472 `lbccontreoffre`) La contre-offre n'existe que si l'extension l'a APPRISE de SA contre-offre à la main
  // (`lbc_offres_ui.contrer.appris`) : true · false (éteinte, le geste à faire une fois) · null (pas su : la porte décide).
  const [apprisContre, setApprisContre] = React.useState(null);
  React.useEffect(() => {
    let vivant = true;
    const lire = () => lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_offres_ui&select=c:data->contrer->appris`).then((j) => { if (vivant && Array.isArray(j)) setApprisContre(j[0] ? j[0].c === true : false); }).catch(() => {});
    lire();
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'lbc') lire(); };
    window.addEventListener('vrm:ext', f);
    return () => { vivant = false; window.removeEventListener('vrm:ext', f); };
  }, []);
  const offreAtt = fil && Array.isArray(fil.offres) ? offreLbcEnAttente(fil.offres) : null;
  const offreFin = !offreAtt && fil && Array.isArray(fil.offres) ? offreLbcTranchee(fil.offres) : null;
  const offreSansMontant = !offreAtt && !offreFin && fil && Array.isArray(fil.offres) && fil.offres.length > 0 && (() => { const d = fil.offres[fil.offres.length - 1]; return d && d.deMoi === false && !Number.isInteger(d.c); })();
  const plancherLbc = offreAtt && annonceFil ? plancherOffreLbc({ annonce: annonceFil, liens: load('vrm_lbc_liens', {}), fiches: load('vinted_annonce_numeros', {}), achats: load('vinted_buyprice_by_num', {}), cleNum, plancherBaisse }) : null;
  const miniLbc = plancherLbc && plancherLbc.de === 'mini' ? plancherLbc.c / 100 : null;
  const fmtE = (n) => Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 });
  const carteOffre = offreAtt ? (
    <div className="vrm-chat-offre-traiter vrm-mp-offre-fil" data-cible="offre" data-offre="attente" data-offre-lbc={offreAtt.id} data-offre-mini={miniLbc != null ? String(miniLbc) : undefined}>
      <CarteOffre offre={offreAtt.c / 100} affiche={prixAnnonce} mini={miniLbc} fmt={fmtE} quand={Date.parse(offreAtt.at || '') || null}
        gestes={<div className="vrm-chat-offre-actions" data-offre-app={conv}><GestesOffreLbc compte={compteFil} conv={conv} offre={offreAtt.id} prix={offreAtt.c / 100} plancher={plancherLbc || null} affiche={prixAnnonce} apprisContre={apprisContre}/></div>}/>
    </div>
  ) : offreFin ? <p className="vrm-agir-issue" role="status" data-offre-lbc-tranchee={offreFin.etat}>{tr('agir.lbc.offre.' + offreFin.etat)}{offreFin.c ? ' · ' + fmtE(offreFin.c / 100) : ''}</p>
    : offreSansMontant ? <p className="vrm-agir-issue" role="status" data-offre-lbc-sans-montant="">{tr('agir.lbc.offre.sansMontant')}</p> : null;
  // (4 déc., lot parite-app) SES réponses rapides, comme dans un fil Vinted : la question repérée par mots-clés (sans IA),
  // la réponse remplie par l'annonce de CE fil (son identifiant) ; un toucher REMPLIT le champ, rien ne part.
  const messagesFil = fil && Array.isArray(fil.messages) ? fil.messages : [];
  const rrMessages = messagesFil.filter((m) => m && typeof m.t === 'string').map((m) => ({ deMoi: m.deMoi === true, texte: String(m.t || '') }));
  const textesAutreLbc = messagesFil.filter((m) => m && m.deMoi === false && m.t).slice(-6).map((m) => String(m.t));
  const rrVars = { pseudo: '', article: titreAnnonce, taille: '', prix: prixAnnonce, prix_mini: null };
  const pied = (
    <div className="vrm-chat-foot" data-lbc-repondre="app" style={{ borderTop: `1px solid ${C.border}`, background: C.card, padding: 12 }}>
      <ComposerReponse site="leboncoin" compte={compteFil} conv={conv} puces={<ReponsesRapidesP puces site="leboncoin" messages={rrMessages} vars={rrVars} reglage={load('vrm_reponses_rapides', null)} onChoisir={(t) => remplirReponse('leboncoin', conv, t)}/>}/>
    </div>
  );
  return (
    <CadreFil etiquette={tr('a11y.conversationSur', { site: 'Leboncoin' })} onFermer={onFerme} attrs={{ 'data-lbc-fil-ouvert': conv }}>
      <TeteFil onFermer={onFerme} nom={nom || 'Leboncoin'} titre="" compte="Leboncoin"/>
      <div className="vrm-chat-history" style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {fil && fil.messages ? <AlerteArnaque site="leboncoin" lien={lien} messages={fil.messages}/> : null}
        {fil && fil.messages ? <TraductionAbsente textes={textesAutreLbc}/> : null}
        {corps}
        {carteOffre}
        {envoiVu}
      </div>
      {pied}
    </CadreFil>
  );
}
// ── MESSAGES LEBONCOIN (29 oct., « fais un peu plus de cohérence ») ──────
// La même forme que Messages Vinted : deux zones, « Conversations » et
// « ♡ Favoris reçus » (Julien : « messages aux favoris, tout pareil » — sur
// Leboncoin SEULEMENT, rien ne change côté Vinted). Ce qui est MESURÉ :
//   · conversations : Leboncoin ne donne à l'extension que le NOMBRE de non-lus
//     du compte connecté (compteur de messagerie) — jamais le texte ; on répond
//     sur Leboncoin ;
//   · favoris : la page « Statistiques » d'une annonce donne des NOMBRES par
//     jour (`stats/proxy/v2/classified/history/daily` : TotalFavorites, Views,
//     TotalMessages…), jamais QUI a mis en favori. Aucun appel vu ne permet
//     d'écrire à ces personnes : VRM n'en invente pas, il montre le nombre.
function MessagesLeboncoin() {
  const [zone, setZone] = useVueSession('leboncoin-messages-zone', 'conversations');
  return (
    <div data-messages-lbc-zone={zone}>
      <div className="vrm-messages-sections" role="group" aria-label={tr('messages.choisirConversationsFavoris')}>
        <button type="button" aria-pressed={zone === 'conversations'} onClick={() => setZone('conversations')}><Icon name="chat" size={17}/>{tr('messages.conversations')}</button>
        <button type="button" aria-pressed={zone === 'favoris'} onClick={() => setZone('favoris')} data-lbc-zone-favoris=""><Icon name="heart" size={17}/>{tr('messages.favorisRecus')}</button>
      </div>
      {zone === 'favoris' ? <FavorisLeboncoin/> : <ConversationsLeboncoin/>}
    </div>
  );
}
function ConversationsLeboncoin() {
  const [d, setD] = useState(undefined);
  const [ouvert, setOuvert] = useState('');   // le compte dont le fil est ouvert (1er nov.)
  const [ouvertConv, setOuvertConv] = useState('');   // (3 nov.) la conversation ouverte
  const [tickLbc, setTickLbc] = useState(0);
  useEffect(() => { let stop = false; (async () => {
    try {
      // (1er nov.) Projetées (§4.4) et relues une fois sur un échec passager
      // (`lireBaseRelue`) : un jeton qui expire ne fait plus dire « pas pu lire ».
      const [jm, ja, jf, je, jb] = await Promise.all([
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_messages&select=compteurs:data->compteurs,comptes:data->comptes`),
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=a:data->accounts`),
        // (3 nov., 5.318) Les fils lus, en SCALAIRES (§4.4 : jamais le texte de tous les fils d'un coup).
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.lbc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu,dm:meta->>dernierDeMoi,compte:meta->>compte`),
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_envoi&select=appris:data->appris,raison:data->>raison,at:data->>at`),
        // (13 déc., 5.643) La BOÎTE : chaque conversation de la liste Leboncoin, même jamais ouverte (src/leboncoin/boiteLbc.js).
        lireBaseRelue(`${SUPABASE_URL}${REQ_BOITE_LBC}`).catch(() => null),
      ]);
      if (!Array.isArray(jm)) { if (!stop) setD(null); return; }
      const m = jm[0] || {};
      const acc = (Array.isArray(ja) && ja[0] && ja[0].a && typeof ja[0].a === 'object') ? ja[0].a : {};
      const fils = filsAvecBoiteLbc(Array.isArray(jf) ? jf.map((x) => ({ ...x, conv: String(x.id || '').replace(/^lbc_fil_/, '') })).filter((x) => x.conv && Number(x.n) > 0) : null, jb);
      const envoi = Array.isArray(je) ? (je[0] ? { appris: je[0].appris === true, raison: je[0].raison || '' } : { appris: false, raison: '' }) : null;
      if (!stop) setD({ compteurs: (m.compteurs && typeof m.compteurs === 'object') ? m.compteurs : {}, comptes: (m.comptes && typeof m.comptes === 'object') ? m.comptes : {}, acc, fils, envoi });
    } catch (_) { if (!stop) setD(null); }
  })(); return () => { stop = true; }; }, [tickLbc]);
  React.useEffect(() => {
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'lbc') setTickLbc((t) => t + 1); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, []);
  const cap = extSait('lbcmsg');
  // (31 oct.) Le compte Leboncoin OUVERT mis en avant, les autres estompés (§11).
  const lbcOuvert = useCompteLbcOuvert();
  // (28 oct.) `8442c3e8…` (compteur de messagerie) et `lbc-account:8442c3e8…`
  // (session privée, qui porte le NOM) sont UNE identité (5.212).
  const nu = (id) => String(id || '').replace(/^lbc-account:/, '');
  const accDe = (id) => { if (!d) return {}; const k = nu(id); return { ...(d.acc[k] || {}), ...(d.acc['lbc-account:' + k] || {}) }; };
  const nomDe = (id) => { const c = (d && d.comptes[id]) || {}; const a = accDe(id); return c.name || a.name || 'Compte Leboncoin'; };
  const typeDe = (id) => (((d && d.comptes[id]) || {}).pro || accDe(id).type === 'pro') ? 'pro' : accDe(id).type === 'particulier' ? 'particulier' : '';
  const age = (iso) => { const t = Date.parse(iso || ''); if (!t) return null; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
  // (5 nov., chantier G) Le geste principal de l'état « jamais relevé » : le bouton commun (`Bouton`), plus un aplat fait main.
  if (d === undefined) return <div role="status" data-messages-lbc="charge" style={{ fontSize: 13, color: C.muted, padding: '12px 0' }}>{PAS_SU.enCours}</div>;
  // (5 nov., chantier G, revue 1.10) La panne par `EtatPanne` : la raison, UN « Réessayer » ; le site reste à un lien.
  if (d === null) return <div data-messages-lbc="pas-su"><EtatPanne quoi="Tes messages Leboncoin" raison="Rien n’est perdu : c’est la lecture qui a échoué." onReessayer={() => { setD(undefined); setTickLbc((t) => t + 1); }}/>
    <a href="https://www.leboncoin.fr/messages" target="_blank" rel="noreferrer" data-ouvrir-messages-lbc="" className="vrm-pied-lien" data-pied-lien="ouvrir-lbc">{tr('messages.ouvrirLeboncoin')}</a></div>;
  // UNE ligne par compte : l'identifiant de messagerie et la session privée sont
  // le même compte (jamais deux lignes pour un compte).
  const ids = [...new Set([...Object.keys(d.compteurs), ...Object.keys(d.comptes)].map(nu))];
  const lignes = ids.map((id) => ({ id, nom: nomDe(id), type: typeDe(id), c: d.compteurs[id] || d.compteurs['lbc-account:' + id] || null }));
  const releves = lignes.filter((l) => l.c);
  const pasLus = lignes.filter((l) => !l.c);
  // (11 nov.) Le plus récent en haut par HORODATAGE (avant : comparaison de textes) ; sans date, en bas.
  // (12 nov.) La même conversation deux fois : une ligne, la copie la plus fraîche (`sansDoublons`).
  const fils = Array.isArray(d.fils) ? trierRecents(sansDoublons(d.fils, (f) => f && f.conv, (f) => f && f.da), (f) => f && f.da) : [];
  if (!releves.length && !fils.length) {
    return (
      // (28 nov., sites soignés) Dit comme la page de connexion eBay : la tuile, les étapes, UN geste.
      <EtatSite site="leboncoin" sorte="jamais" titre={tr('ss.msg.jamais.titre', { site: 'Leboncoin' })}
        etapes={[tr('ss.msg.lbc.etape.1'), tr('ss.msg.etape.2'), tr('ss.msg.etape.3')]}
        action={{ libelle: tr('messages.ouvrirLeboncoin'), href: 'https://www.leboncoin.fr/messages', attrs: { 'data-ouvrir-messages-lbc': '' } }}
        note={cap === 'retard' ? tr('ss.msg.majExt', { v: EXT_CAPACITES.lbcmsg }) : ''}
        attrs={{ 'data-messages-lbc': 'jamais' }}/>
    );
  }
  const total = releves.reduce((a, l) => a + (Number(l.c.unread) || 0), 0);
  const filChoisi = fils.find((f) => f.conv === ouvertConv) || null;
  // (1er nov.) La présentation de Messages · Vinted (liste · fil · fiche). Ce que
  // Leboncoin donne ne change pas : un NOMBRE par compte, jamais le texte ni
  // l'annonce d'un message. Le fil le DIT et mène à Leboncoin ; la fiche dit
  // « Pas reliée » (aucune identité ne relie un message à une annonce).
  const choisi = lignes.find((l) => l.id === ouvert) || null;
  const nonLus = (n) => (n > 0 ? `${n} message${n > 1 ? 's' : ''} non lu${n > 1 ? 's' : ''}` : 'Aucun message non lu');
  return (
    <div data-messages-lbc={String(total)} data-messagerie-site="leboncoin">
      <div data-messages-lbc-total="" style={{ fontSize: 13, color: C.text, fontWeight: 600, marginBottom: 6 }}>
        {total > 0 ? tr('messages.messagesNonLus', { n: String(total) }) : tr('messages.aucunMessageNon')}
        {pasLus.length ? <span style={{ fontWeight: 400, color: C.muted }}>{` sur ${releves.length > 1 ? `${releves.length} comptes relevés` : 'le compte relevé'}`}</span> : null}
      </div>
      <div className="vrm-message-workspace">
        <div className="vrm-inbox-column">
          {/* Chaque compte NOMMÉ avec SON nombre ; un compte lié jamais relevé dit
              « — » et le geste, jamais « 0 » (« pas su » ≠ « rien »). */}
          <div className="vrm-msg-list">
            {[...releves, ...pasLus].map((l) => {
              const vieux = l.c && Date.now() - Date.parse(l.c.at || 0) > 24 * 3600e3;
              const t = l.c ? Date.parse(l.c.at || '') : NaN;
              const flou = lbcFloute(lbcOuvert, l.id);
              return (
                <div key={l.id} data-compte-lbc={l.id} data-flou={flou ? '1' : '0'} style={flou ? STYLE_FLOU : undefined}>
                  <LigneConv actif={ouvert === l.id} onClick={() => { setOuvertConv(''); setOuvert(l.id); }} ariaLabel={`${l.nom} : ${l.c ? nonLus(Number(l.c.unread) || 0) : 'pas encore lu'}`}
                    nom={l.nom} compte={l.type} quand={isFinite(t) ? t : null} couleurHeure={C.muted}
                    extrait={l.c ? nonLus(Number(l.c.unread) || 0) : '—'} couleurExtrait={l.c && l.c.unread > 0 ? C.text : C.muted}
                    apres={vieux ? <span className="vrm-msg-etat" title={tr('messages.ouvreLeboncoinFr')} style={{ color: C.muted, borderColor: C.border }}>{tr('messages.relire')}</span> : null}
                    point={l.c && l.c.unread > 0 ? C.accent : null}/>
                </div>
              );
            })}
          </div>
          {/* Un compte « pas encore lu » : le geste est dit UNE fois, sous la liste
              (§7) — pas sur chaque ligne. */}
          {pasLus.length ? <div data-messages-lbc-geste="" style={{ fontSize: 12, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>{pasLus.length > 1 ? tr('messages.comptesOntEncore', { pasLusN: String(pasLus.length) }) : tr('messages.encoreEteLu', { nom: String(pasLus[0].nom) })} {tr('messages.connecteToiFois')} {pasLus.length > 1 ? tr('messages.chacun') : tr('messages.compte')} {tr('messages.leboncoinFrAvec')}</div> : null}
          {/* (3 nov., 5.318) Les conversations LUES par l'extension : texte, date, « de toi ». */}
          {fils.length ? <CompteurArnaque n={fils.filter((f) => motifDeLApercu(f.ap, deMoiMeta(f.dm))).length} style={{ marginTop: 10 }}/> : null}
          {fils.length ? (
            <div className="vrm-msg-list" data-lbc-convs={fils.length} style={{ marginTop: 10 }}>
              {fils.slice(0, 40).map((f) => {
                const t = Date.parse(f.da || ''); const flou = lbcFloute(lbcOuvert, f.compte);
                return (
                  <div key={f.conv} data-lbc-conv={f.conv} data-flou={flou ? '1' : '0'} style={flou && ouvertConv !== f.conv ? STYLE_FLOU : undefined}>
                    <LigneConv nouveau={{ genre: 'leboncoin', id: 'conv:' + f.conv, t: isFinite(t) ? t : null }} actif={ouvertConv === f.conv} onClick={() => { setOuvert(''); setOuvertConv(f.conv); }} ariaLabel={`Ouvrir la conversation Leboncoin de ${nomDe(f.compte)}`}
                      nom={nomDe(f.compte)} compte={typeDe(f.compte)} quand={isFinite(t) ? t : null} couleurHeure={C.muted}
                      titre={f.titre || ''} extrait={f.ap || ''} toi={!!f.ap && f.dm === 'true'} couleurExtrait={f.nonLu === true ? C.text : C.muted} apres={<PastilleArnaque motif={motifDeLApercu(f.ap, deMoiMeta(f.dm))}/>}
                      point={f.nonLu === true ? C.accent : null}/>
                  </div>
                );
              })}
            </div>
          ) : null}
          {/* Sous la liste, le lien reste discret : le geste « Répondre sur Leboncoin » est dans le fil (§7, l'accent est rare). */}
          <a href="https://www.leboncoin.fr/messages" target="_blank" rel="noreferrer" data-ouvrir-messages-lbc="" className="vrm-pied-lien" data-pied-lien="ouvrir-lbc" style={{ marginTop: 6 }}>{tr('messages.ouvrirLeboncoin')}</a>
        </div>
        <div className="vrm-chat-column">{filChoisi ? (
          <FilLeboncoin key={filChoisi.conv} conv={filChoisi.conv} nom={nomDe(filChoisi.compte)} compte={filChoisi.compte || ''} envoi={d.envoi} annonce={!!filChoisi.ap || Number(filChoisi.n) > 0} onFerme={() => setOuvertConv('')}/>
        ) : choisi ? (
          <CadreFil etiquette={tr('a11y.conversationSur', { site: 'Leboncoin' })} onFermer={() => setOuvert('')} attrs={{ 'data-lbc-fil': choisi.id }}>
            <TeteFil onFermer={() => setOuvert('')} nom={choisi.nom} titre={choisi.type ? 'compte ' + choisi.type : ''} compte="Leboncoin"/>
            <div className="vrm-chat-history" style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div data-lbc-fil-texte="absent" style={{ fontSize: 13, color: C.muted, lineHeight: 1.55, textAlign: 'center', padding: '24px 8px' }}>
                {/* Le nombre est sur la ligne du compte (une fois, §7) : ici, seulement ce que VRM ne sait pas. */}
                {choisi.c ? tr('messages.leboncoinDonneNombre')
                  : tr('messages.encoreLuLeboncoin')}
              </div>
            </div>
            <PiedSansEnvoi raison="Pour lire et répondre, ouvre ta messagerie Leboncoin." lien="https://www.leboncoin.fr/messages" texteLien="Répondre sur Leboncoin ↗"/>
          </CadreFil>
        ) : <div className="vrm-chat-empty"><Icon name="chat" size={28}/><span>{fils.length ? tr('messages.choisisConversation') : tr('messages.choisisCompte')}</span></div>}</div>
        <FicheConvVolet site="leboncoin" etat={choisi || filChoisi ? 'non-reliee' : 'aucune'} raison={`Leboncoin ne dit pas à VRM de quelle annonce parle un message : VRM ne devine pas ${motsVendeur().le}.`}/>
      </div>
    </div>
  );
}
// ── ♡ FAVORIS REÇUS SUR LEBONCOIN (29 oct.) — des NOMBRES, jamais QUI ──────
// Seulement SES annonces encore en vente (la règle de l'écran Leboncoin :
// `annonceLbcALui`, `annonceLbcEnVente`, §11), triées par nombre de favoris.
// Le nombre vient de la page « Statistiques » de l'annonce, lue par l'extension
// quand il l'ouvre (`stats.favoris`, total du dernier jour lu) ; sans lui :
// « — » et le geste, jamais 0.
function FavorisLeboncoin() {
  const [d, setD] = useState(undefined);
  const [relu, setRelu] = useState(0);   // (5 nov., chantier G) « Réessayer » relit
  const capStats = extSait('lbcstats');
  // (31 oct.) Le compte Leboncoin OUVERT mis en avant, les autres estompés (§11).
  const lbcOuvert = useCompteLbcOuvert();
  useEffect(() => { let stop = false; (async () => {
    try {
      const [l, jv, ja, jf] = await Promise.all([
        lbcListingsSession(),
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_ventes&select=v:data->ventes`),
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_accounts&select=a:data->accounts`),
        // (20 nov., 5.410) Les fils en SCALAIRES (`meta`, jamais les messages) : l'annonce, combien la personne a écrit.
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.lbc_fil_*&select=conv:meta->>conv,compte:meta->>compte,annonce:meta->>annonce,deLuiN:meta->>deLuiN,premierDeLuiAt:meta->>premierDeLuiAt,dernierAt:meta->>dernierAt,dernierDeMoi:meta->>dernierDeMoi`).catch(() => null),
      ]);
      if (!l || !Array.isArray(jv) || !Array.isArray(ja)) { if (!stop) setD(null); return; }
      // Les intéressés : `null` = pas su (lecture ratée) — jamais « 0 ».
      const fils = Array.isArray(jf) ? jf.map((x) => ({ ...x, deLuiN: Number(x && x.deLuiN) || 0 })) : null;
      if (!stop) setD({ items: l.items || {}, ventes: (jv[0] && jv[0].v) || {}, acc: (ja[0] && ja[0].a) || {}, fils });
    } catch (_) { if (!stop) setD(null); }
  })(); return () => { stop = true; }; }, [relu]);
  if (d === undefined) return <div role="status" data-favoris-lbc="charge" style={{ fontSize: 13, color: C.muted, padding: '12px 0' }}>{PAS_SU.enCours}</div>;
  if (d === null) return <EtatPanne data-favoris-lbc="pas-su" quoi="Tes favoris Leboncoin" raison="Tes annonces n’ont pas pu être lues. Rien n’est perdu : c’est la lecture qui a échoué." onReessayer={() => { setD(undefined); setRelu((n) => n + 1); }}/>;
  const prouves = new Set([...comptesLbcProuves(d.ventes, d.items), ...comptesLbcSession(d.acc)]);
  const vendues = annoncesLbcVendues(d.ventes);
  const ads = Object.values(d.items).filter((ad) => ad && ad.id != null && annonceLbcALui(ad, prouves) && annonceLbcEnVente(ad, vendues));
  const fav = (ad) => (ad.stats && Number.isFinite(ad.stats.favoris) ? ad.stats.favoris : null);
  ads.sort((a, b) => ((fav(b) == null ? -1 : fav(b)) - (fav(a) == null ? -1 : fav(a))) || String(a.subject || '').localeCompare(String(b.subject || ''), 'fr'));
  const connus = ads.filter((a) => fav(a) != null);
  const total = connus.reduce((s, a) => s + fav(a), 0);
  const capInt = extSait('lbcinteresses');
  const interesses = d.fils ? interessesParAnnonce(d.fils) : null;
  const sansAnnonce = d.fils ? d.fils.filter((f) => Number(f.deLuiN) >= 1 && !/^\d{6,12}$/.test(String(f.annonce || ''))).length : 0;
  return (
    <div data-favoris-lbc={ads.length ? String(connus.length) : 'aucune'}>
      <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.55, marginBottom: 10 }}>
        {/* (15 nov., lot favoris-sites) MESURÉ : aucune réponse Leboncoin vue ne dit QUI a mis une annonce en favori
            (stats : des nombres ; `followme/…/follower-targeting` vise les ABONNÉS du vendeur, son envoi jamais vu).
            Le levier qui reste est la baisse de prix (recette apprise, son clic) — VRM ne promet pas que Leboncoin les prévient. */}
        <span data-favoris-lbc-qui="jamais">{tr('favorisSites.lbcQui')}</span>{' '}
        <span data-favoris-lbc-levier="baisse">{tr('favorisSites.lbcLevier')}</span>{' '}
        {capStats === 'ok' ? <>{tr('messages.ouvre2')} <b>{tr('messages.statistiques')}</b> {tr('messages.annonceLeboncoinChiffre')}</>
          : capStats === 'retard' ? <>{tr('messages.releverChiffreFaut')} <b>{EXT_CAPACITES.lbcstats}</b> {tr('messages.metsJourDepuis')} <b>{tr('messages.statistiques')}</b> {tr('messages.annonceLeboncoin')}</>
          : <>{tr('messages.extensionInstalleeReleve2')} <b>{tr('messages.statistiques')}</b> {tr('messages.annonceLeboncoin2')}</>}
      </div>
      {/* (20 nov., lot lbc-vc-interesses) LES INTÉRESSÉS : les personnes qui ont ÉCRIT pour une annonce (identifiées par
          leur conversation) — l'app les COMPTE ; leur écrire est un geste du panneau de l'extension sur leboncoin.fr. */}
      <div data-interesses-lbc={interesses == null ? 'pas-su' : capInt === 'ok' ? 'lu' : capInt} style={{ fontSize: 12, color: C.muted, lineHeight: 1.55, marginBottom: 10 }}>
        <span data-interesses-lbc-phrase="">{tr('interessesLbc.phrase')}</span>
        {capInt !== 'ok' ? <> <span data-interesses-lbc-ext="">{tr('interessesLbc.extRetard', { v: EXT_CAPACITES.lbcinteresses })}</span></> : null}
        {sansAnnonce > 0 ? <> <span data-interesses-lbc-sans-annonce={String(sansAnnonce)}>{tr('interessesLbc.sansAnnonce', { n: sansAnnonce })}</span></> : null}
      </div>
      {!ads.length ? (
        <div data-favoris-lbc-vide="" style={{ fontSize: 13, color: C.muted }}>{tr('messages.aucuneAnnonceLeboncoin')}</div>
      ) : (<>
        <div data-favoris-lbc-total="" style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 4 }}>
          {connus.length ? tr('messages.favoris', { n: String(total) }) : tr('messages.encoreChiffreReleve')}
          <span style={{ fontWeight: 400, color: C.muted }}>{connus.length ? tr('messages.annoncesReleveesVente', { n: String(connus.length), adsN: String(ads.length) }) : tr('messages.annoncesVente', { n: String(ads.length) })}</span>
        </div>
        {ads.map((ad) => {
          const f = fav(ad), st = ad.stats || {};
          const it = interesses && interesses[String(ad.id)];
          const lien = /^https:\/\/(?:www\.)?leboncoin\.fr\//i.test(String(ad.url || '')) ? ad.url : '';
          const ph = Array.isArray(ad.images) && ad.images[0];
          return (
            <div key={ad.id} data-favoris-lbc-annonce={ad.id} data-favoris={f == null ? 'passu' : String(f)} data-flou={lbcFloute(lbcOuvert, ad.account || ad.lbcUser) ? '1' : '0'} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: `1px solid ${C.border}`, ...(lbcFloute(lbcOuvert, ad.account || ad.lbcUser) ? STYLE_FLOU : null) }}>
              <div style={{ width: 36, height: 48, borderRadius: 6, overflow: 'hidden', flexShrink: 0, background: C.card2 || C.border }}>{ph ? <PhotoVinted src={ph} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : null}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ad.subject || tr('annonces.annonce2')}</div>
                <div style={{ fontSize: 12, color: C.muted }}>
                  {f != null ? [
                    Number.isFinite(st.vues) ? `${st.vues} vue${st.vues > 1 ? 's' : ''}` : '',
                    Number.isFinite(st.messages) ? `${st.messages} message${st.messages > 1 ? 's' : ''}` : '',
                    // (29 oct., revue) Sans date de fin du relevé (`au`), l'heure où
                    // l'extension l'a pris (`at`) ; sans l'une ni l'autre, rien.
                    st.au ? `relevé le ${new Date(st.au + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' })}` : isFinite(Date.parse(st.at || '')) ? `relevé il y a ${ilYaBr(Date.parse(st.at))}` : '',
                  ].filter(Boolean).join(' · ') : tr('messages.encoreReleve')}
                </div>
                {it ? <div data-interesses-lbc-annonce={String(it.n)} data-interesses-lbc-attendent={String(it.attendent)} style={{ fontSize: 12, color: it.attendent ? C.text : C.muted, fontWeight: it.attendent ? 600 : 400 }}>
                  {[tr('interessesLbc.n', { n: it.n }), it.attendent ? tr('interessesLbc.attendent', { n: it.attendent }) : ''].filter(Boolean).join(' · ')}
                </div> : null}
              </div>
              <div style={{ flexShrink: 0, textAlign: 'right' }}>
                <span style={{ fontSize: 17, fontWeight: 700, color: f ? C.text : C.muted, fontVariantNumeric: 'tabular-nums' }}>{f == null ? '—' : f}</span>
                <span aria-label={tr('messages.favoris2')} style={{ color: C.muted, display: 'inline-flex', verticalAlign: '-2px', marginLeft: 4 }}><Icon name="heart" size={13}/></span>
              </div>
              {lien ? <a href={lien} target="_blank" rel="noreferrer" aria-label={tr('messages.ouvrirAnnonceLeboncoin', { x: String(ad.subject || ad.id) })} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 44, minHeight: 44, color: C.muted, textDecoration: 'none', flexShrink: 0 }}>↗</a> : null}
            </div>
          );
        })}
      </>)}
    </div>
  );
}
export { MessagesLeboncoin, FilLeboncoin };
