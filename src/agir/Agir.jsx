// ═══════════════════════════════════════════════════════════════════════════
// LES BOUTONS DE LA PORTE (24 nov., lot agir-si-connecte) — la règle : src/agir/peutAgir.js
// ═══════════════════════════════════════════════════════════════════════════
//   <BoutonAgir site compte geste onClick>…</BoutonAgir>   un geste ; NON ⇒ visible, éteint, la raison et le geste dessous
//   <BadgeLectureSeule site compte/>                       « Lecture seule » à côté d'un compte qui ne peut rien faire
//   <ComposerReponse site compte conv/>                     le champ « Répondre » d'une conversation (Vinted, Leboncoin, Vestiaire)
//   <GestesOffreVinted compte tx oid conv prix contre/>     Accepter (confirmé) · Refuser · Proposer N €
//   <GesteContreOffre site compte offre …/>                 la contre-offre (5.472), trois sites
// Un bouton éteint ne cache RIEN et n'envoie RIEN : le toucher ne fait que dire la raison (lecteur d'écran compris).
// Tout ce qui part passe par `envoyerGeste` (src/agir/porte.js) ⇒ la file `cmd_dist_*` exécutée par l'extension.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton, Feuille, Glyphe } from '../natif/index.js';
import { phraseSuivi, suiviTermine } from './suivi.js';
import { usePeutAgir, useCompteAgir, envoyerGeste, useSuiviCommande, agirOuPanneau, useFaitsAgir as useFaitsAgirA, envoyerSerie as envoyerSerieA, agirMaintenant as agirMaintenantA, faitsAgir as faitsAgirA } from './porte.js';
import { NOMS_SITES_AGIR } from './peutAgir.js';
import { motsNavigateur } from '../navigateurExtension.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';   // (28 nov., messages-parfaits) l'extension ne sait pas recevoir le geste d'ici ⇒ son panneau, sur CETTE conversation
import { prixContreOffre, prixOffreAcheteur } from '../messages/contreOffre.js';
import { gardePrixRegle } from '../gardePrix.js';   // (29 nov., 5.463 `accepteroffre`) la garde du prix, à la main, AVANT d'accepter
import './agir.css';
import '../messages/messages-parfaits.css';   // (30 nov., 5.472) la saisie de la contre-offre (`GesteContreOffre`), où qu'elle soit montrée

// La phrase d'un « non » : la raison ET le geste, en une phrase (« Connecte l'extension sur shop_x : ouvre Vinted dans {nav} »).
export const remplirReponse = (site, conv, texte) => { try { window.dispatchEvent(new CustomEvent('vrm:agir-remplir', { detail: { site, conv: String(conv), texte } })); } catch (_) {} };

export function texteRaison(v) {
  if (!v || v.ok) return '';
  // Le navigateur NOMMÉ tel qu'il est (Chrome, Orion…), jamais « Chrome » en dur (`motsNavigateur`, audit-chrome-en-dur).
  const N = motsNavigateur();
  const vars = { compte: '—', site: 'Vinted', autre: '', version: '?', attendue: '', ou: '', nav: N.connu ? N.nom : tr('agir.nav.inconnu'), ...(v.vars || {}) };
  return tr(v.cle || 'agir.raison.passu', vars);
}

// (24 nov., lot messages-pro) `decrit` : l'id d'un bandeau qui dit DÉJÀ la raison (une fois par écran, CLAUDE.md §7) ⇒ le
// bouton éteint ne la répète pas dessous ; le lecteur d'écran la lit quand même (aria-describedby vers le bandeau).
export function BoutonAgir({ site, compte, geste, par = '', onClick, children, variante = 'teinte', icone = null, large = false, taille = 'normal', attrs = null, className = '', decrit = '' }) {
  const v = usePeutAgir(site, compte, geste, par);
  const a = { 'data-agir': v.ok ? 'ok' : 'lecture', 'data-agir-site': site, 'data-agir-geste': geste, 'data-agir-raison': v.ok ? undefined : v.raison, 'data-agir-voie': v.ok ? v.voie : undefined,
    ...(!v.ok && decrit ? { 'aria-describedby': decrit } : {}), ...(attrs || {}) };
  return <Bouton variante={variante} icone={icone} large={large} taille={taille} className={className} indisponible={!v.ok} raison={v.ok || decrit ? '' : texteRaison(v)}
    onClick={v.ok ? onClick : undefined} attrs={a}>{children}</Bouton>;
}

// (24 nov., lot messages-pro — Julien : « ça fait encore beaucoup trop vieux ») LE bandeau « Lecture seule » d'une
// conversation : UNE fois, en tête du fil, la raison de la porte (`peutAgir`, la même phrase qu'avant) et, quand le geste
// est d'ouvrir le site, « Ouvrir Vinted ». Les boutons éteints dessous ne la répètent pas (`decrit`). Rien n'est envoyé
// d'ici : ouvrir le site est un lien. La porte dit oui pour répondre ET pour l'offre ⇒ rien (ou `repli`, l'ancienne note).
export const idBandeau = (site, conv) => `vrm-mp-ro-${site}-${String(conv || '').replace(/[^A-Za-z0-9_-]/g, '')}`;
export function BandeauLectureSeule({ site, compte, conv, lien = '', gestes = ['repondre'], repli = null }) {
  const v1 = usePeutAgir(site, compte, gestes[0], 'file');
  const v2 = usePeutAgir(site, compte, gestes[1] || gestes[0], 'file');
  const v = !v1.ok ? v1 : (!v2.ok ? v2 : null);
  if (!v) return repli;
  const nom = NOMS_SITES_AGIR[site] || '';
  return (
    <div className="vrm-mp-bandeau" role="status" id={idBandeau(site, conv)} data-mp-bandeau={site} data-agir-raison={v.raison} data-agir-compte={String(compte == null ? '' : compte)}>
      <span className="vrm-mp-bandeau-ic" aria-hidden="true"><Glyphe nom="lock" taille={16}/></span>
      <span className="vrm-mp-bandeau-t"><b>{tr('agir.badge')}</b><span data-mp-raison="">{texteRaison(v)}</span></span>
      {lien && v.geste === 'ouvrir-site' ? <a className="vrm-mp-bandeau-a" href={lien} target="_blank" rel="noreferrer" data-mp-ouvrir={site} data-n-famille="second">{tr('mpro.ouvrir', { site: nom })}</a> : null}
    </div>
  );
}

export function BadgeLectureSeule({ site, compte }) {
  const e = useCompteAgir(site, compte);
  // 5.469 : un compte servi par l'ordinateur allumé, prêt ⇒ « ordinateur allumé · compte X prêt » (neutre, aucune couleur).
  if (e && !e.lecture && e.serveur) return <span className="vrm-agir-badge" data-agir-badge="serveur" data-agir-site={site} data-agir-compte={String(compte == null ? '' : compte)}>{tr(e.cle, e.vars)}</span>;
  if (!e || !e.lecture) return null;
  const raison = texteRaison(e.raison);
  return <span className="vrm-agir-badge" data-agir-badge="lecture" data-agir-site={site} data-agir-compte={String(compte == null ? '' : compte)} title={raison} aria-label={tr('agir.badge') + ' · ' + raison}>
    <span aria-hidden="true" className="vrm-agir-badge-point"/>{tr('agir.badge')}</span>;
}

// (24 nov., lot messages-pro) Montre ses enfants seulement si la porte laisse agir pour CES gestes (sinon le bandeau
// « Lecture seule » parle déjà : la raison n'est pas dite deux fois).
export function SiAgir({ site, compte, gestes = ['repondre'], children }) {
  const v1 = usePeutAgir(site, compte, gestes[0], 'file');
  const v2 = usePeutAgir(site, compte, gestes[1] || gestes[0], 'file');
  return v1.ok && v2.ok ? children : null;
}

// La ligne de l'issue d'un envoi : « Parti vers l'extension » · « Déjà en attente » · « Pas envoyé ».
export function issueTexte(r) {
  if (!r) return '';
  if (r.ok) return tr(r.voie === 'distance' ? 'agir.envoi.distance' : 'agir.envoi.ici');
  if (r.raison === 'deja') return tr('agir.envoi.deja');
  if (r.verdict) return texteRaison(r.verdict);
  return tr('agir.envoi.base');
}

// (25 nov., 5.452 `envoisurs`) L'ISSUE RÉELLE d'un geste déposé : relue jusqu'à ce que l'extension l'écrive (réponse LUE de
// Vinted) — « Envoyé : Vinted l'a confirmé », « Pas encore parti : plafond… reprise vers 14 h 10 », « Pas envoyé : … »,
// « Pas sûr : regarde avant de refaire ». Jamais « envoyé » sur un simple dépôt.
// (30 nov., 5.466 `lbcaccepteroffre`) `cles` : les phrases propres à un geste (« Offre acceptée : vue sur Leboncoin »), par état.
export function LigneSuivi({ id, onVue = null, cles = null }) {
  const vue = useSuiviCommande(id);
  React.useEffect(() => { if (onVue) { try { onVue(vue); } catch (_) {} } }, [vue, onVue]);
  if (!id) return null;
  const p = phraseSuivi(vue);
  const cle = cles && cles[p.cle] ? cles[p.cle] : p.cle;
  return <p className="vrm-agir-issue" role="status" aria-live="polite" data-agir-issue={p.etat === 'fait' ? 'ok' : p.etat} data-agir-suivi={p.etat}>{tr(cle, p.vars)}</p>;
}
// Le premier retour (avant le suivi) : déposé ⇒ le suivi prend la suite ; sinon la raison.
const IssueOuSuivi = ({ issue, onVue, cles = null }) => (!issue ? null : issue.ok && issue.id ? <LigneSuivi id={issue.id} onVue={onVue} cles={cles}/>
  : <p className="vrm-agir-issue" role="status" data-agir-issue={issue.raison || 'non'}>{issueTexte(issue)}</p>);

// (24 nov., lot messages-pro) Le champ « Répondre » d'une messagerie de 2026 : une pilule qui grandit avec le texte (jusqu'à
// 5 lignes), le bouton d'envoi rond (une icône, nommé pour le lecteur d'écran), la zone sûre de l'iPhone respectée.
// `puces` : SES réponses rapides en puces défilantes au-dessus (un toucher REMPLIT le champ, rien ne part) — seulement quand
// on peut répondre. Lecture seule : PAS de champ géant gris — une barre fine qui dit pourquoi ; si un bandeau le dit déjà
// en tête du fil (`decrit` = son id), la barre ne le répète pas (la raison une fois par écran).
export function ComposerReponse({ site, compte, conv, max = 2000, onEnvoye = null, puces = null, decrit = '' }) {
  const [texte, setTexte] = React.useState('');
  const [issue, setIssue] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);   // déposé, issue pas encore écrite : pas de second envoi
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; if (v.etat === 'fait') setTexte(''); setEnCours(!suiviTermine(v)); }, []);
  const champ = React.useRef(null);
  const v = usePeutAgir(site, compte, 'repondre', 'file');
  // (28 nov., messages-parfaits) La file refuse, mais l'extension de CE navigateur a CE compte dans son onglet (une extension
  // qui ne sait pas recevoir ce geste depuis l'app) : son PANNEAU, ouvert sur CETTE conversation — c'est dit, rien ne part d'ici.
  const vp = usePeutAgir(site, compte, 'repondre', 'panneau');
  // Une réponse rapide touchée (src/ReponsesRapidesApp.jsx) remplit CE champ — rien ne part avant « Envoyer ».
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.site === site && String(d.conv) === String(conv) && typeof d.texte === 'string') { setTexte(d.texte.slice(0, max)); try { if (champ.current) champ.current.focus({ preventScroll: true }); } catch (_) {} } };
    window.addEventListener('vrm:agir-remplir', f);
    return () => window.removeEventListener('vrm:agir-remplir', f);
  }, [site, conv, max]);
  // La pilule suit le texte (1 à 5 lignes), sans saut : la hauteur se mesure après le rendu.
  React.useLayoutEffect(() => { const t = champ.current; if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 132) + 'px'; }, [texte, v.ok]);
  const envoyer = async () => {
    const t = texte.trim(); if (!t || enCours) return;
    setEnCours(true);
    const r = await envoyerGeste({ site, compte, geste: 'repondre', distGeste: 'repondre', args: { conv: String(conv), texte: t } });
    setIssue(r);
    if (!r.ok) setEnCours(false);
    else if (onEnvoye) { try { onEnvoye(r); } catch (_) {} }   // le champ se vide quand Vinted a CONFIRMÉ (`surVue`), pas au dépôt
  };
  const nom = NOMS_SITES_AGIR[site] || '';
  const attrs = { 'data-agir-composer': site, 'data-agir-compte': String(compte == null ? '' : compte), 'data-agir': v.ok ? 'ok' : 'lecture' };
  if (!v.ok) return (
    <div className="vrm-agir-composer vrm-mp-compose vrm-mp-compose-ro" {...attrs} aria-describedby={decrit || undefined}>
      <span className="vrm-mp-compose-ro-ic" aria-hidden="true"><Glyphe nom="lock" taille={15}/></span>
      <span className="vrm-mp-compose-ro-t" data-mp-compose-ro={decrit ? 'bandeau' : 'raison'}>{decrit ? tr('mpro.compose.ro') : texteRaison(v)}</span>
      {vp.ok && conv != null ? <BoutonPanneauConv site={site} compte={compte} conv={conv} action="repondre" libelle={tr('mparf.panneau.repondre')}/> : null}
    </div>
  );
  return (
    <div className="vrm-agir-composer vrm-mp-compose" {...attrs}>
      {puces}
      <div className="vrm-mp-compose-l">
        <textarea ref={champ} value={texte} onChange={(e) => setTexte(e.target.value.slice(0, max))} rows={1} maxLength={max} className="vrm-mp-champ"
          aria-label={tr('agir.repondre.place', { site: nom })} placeholder={tr('agir.repondre.place', { site: nom })}/>
        <BoutonAgir site={site} compte={compte} geste="repondre" par="file" variante="plein" className="vrm-mp-envoyer" icone={<Glyphe nom="send" taille={18}/>}
          onClick={texte.trim() ? envoyer : undefined} attrs={{ 'data-agir-envoyer': site, 'aria-label': tr('agir.repondre.envoyer'), 'data-mp-vide': texte.trim() ? undefined : '1', ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}><span className="vrm-sr">{tr('agir.repondre.envoyer')}</span></BoutonAgir>
      </div>
      <IssueOuSuivi issue={issue} onVue={surVue}/>
    </div>
  );
}

const eur = (n) => { const x = Number(n); return Number.isFinite(x) ? x.toLocaleString(undefined, { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(x) ? 0 : 2 }) : '—'; };

// Les gestes d'une offre Vinted reçue (5.135 → file 5.436) : Accepter vend la paire ⇒ SA confirmation (§2.10) ;
// Refuser part en un toucher ; Proposer N € seulement quand N vient de SON prix mini (`contreOffreMini`).
// (24 nov., lot messages-pro) La paire de gestes d'une carte d'offre de 2026 : « Refuser » (second) et « Accepter N € »
// (LE geste, plein) côte à côte ; « Proposer N € » en geste discret dessous (tertiaire). Mêmes gestes, mêmes data-* ;
// Accepter DEMANDE toujours (il vend la paire). `decrit` : l'id du bandeau « Lecture seule » (la raison n'est pas répétée).
// Le bouton « … dans l'extension » d'une conversation : le panneau de l'extension de CE navigateur, sur CETTE conversation
// (`?vrm=panneau&page=messages&ids={conv}`, lu par l'extension depuis la 5.410), le geste pré-choisi. Rien ne part d'ici.
export function BoutonPanneauConv({ site, compte, conv, action, libelle }) {
  const [dit, setDit] = React.useState('');
  return (
    <span className="vrm-mp-panneau" data-mp-panneau={action}>
      <Bouton variante="teinte" icone={<Glyphe nom="link" taille={15}/>} attrs={{ 'data-mp-panneau-ouvrir': String(conv) }}
        onClick={() => { const u = ouvrirPanneau({ site, compte: String(compte), page: 'messages', ids: [String(conv)], action }); setDit(u ? tr('mparf.panneau.ouvert') : ''); }}>{libelle}</Bouton>
      {dit ? <small className="vrm-agir-issue" role="status" data-mp-panneau-dit="">{dit}</small> : null}
    </span>
  );
}

// (28 nov., messages-parfaits — Julien : « faire une contre-offre DEPUIS L'APP », « jamais sous le plancher sauf si je le force »)
// `plancher` : { c (centimes), de: 'mini' | 'achat' } — le prix mini, sinon l'achat + 10 % (src/reglesAuto.js `plancherBaisse`,
// la règle de la baisse) ; null = aucun plancher connu. « Autre prix » : un montant SAISI par lui, jugé par `prixContreOffre`
// (src/messages/contreOffre.js) ; sous le plancher (ou sans plancher connu) ⇒ rien ne part sans SA case « je le veux quand
// même » ET sa confirmation. `affiche` : le prix de l'annonce (une contre-offre au-dessus n'a pas de sens : refusée, dite).
// (29 nov., 5.463 `accepteroffre` — Julien : « dans les messages pouvoir accepter les offres », « c'est à l'extension d'aller
// appuyer sur accepter, elle doit tout faire ») — « Accepter » est SON toucher puis SA confirmation (« Accepter vend la paire à
// X € ») : l'extension ouvre la conversation dans l'onglet de travail, touche le vrai « Accepter » de Vinted et le VOIT accepté ;
// rien d'autre à faire sur Vinted. Sous son plancher (ou une chute suspecte, `gardePrixRegle` à la main) la feuille le DIT avec le
// chiffre et part avec SA confirmation du prix exact (`confirmeC`). `avisNote` : l'avertissement sur la note de l'acheteur.
// Le geste a sa capacité (`accepteroffre`) : une extension plus ancienne ne le promet pas (bouton éteint, la raison dite).
export function GestesOffreVinted({ compte, tx, oid, conv, prix, contre = null, decrit = '', plancher = null, affiche = null, item = null, avisNote = null }) {
  const [issue, setIssue] = React.useState(null);
  const [confirmer, setConfirmer] = React.useState(false);
  const vOffre = usePeutAgir('vinted', compte, 'offre', 'file');
  const vAccepter = usePeutAgir('vinted', compte, 'accepter', 'file');
  const vPanneau = usePeutAgir('vinted', compte, 'offre', 'panneau');
  const vContre = usePeutAgir('vinted', compte, 'contre', 'file');
  const prixC0 = Math.round(Number(prix) * 100);
  const base = { site: 'vinted', compte, geste: 'offre', decrit };
  const [enCours, setEnCours] = React.useState(false);   // un geste déposé, pas encore d'issue : aucun second geste sur CETTE offre
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setEnCours(!suiviTermine(v)); }, []);
  const partir = async (distGeste, args, confirme = false) => { if (enCours) return; setEnCours(true); const r = await envoyerGeste({ site: 'vinted', compte, geste: distGeste === 'accepter' ? 'accepter' : 'offre', distGeste, args, confirme }); setIssue(r); if (!r.ok) setEnCours(false); };
  const prixC = Math.round(Number(prix) * 100);
  const gardeA = gardePrixRegle({ prixC, actuelC: Number(affiche) > 0 ? Math.round(Number(affiche) * 100) : null, plancher: plancher && Number.isInteger(plancher.c) ? plancher : null, mode: 'main' });
  const aConfirmer = !gardeA.ok && gardeA.aConfirmer === true;
  const ecartPct = Number(affiche) > 0 && Number(prix) > 0 && Number(prix) < Number(affiche) ? Math.round((1 - Number(prix) / Number(affiche)) * 100) : null;
  const ids = { tx: String(tx), oid: String(oid), ...(conv != null ? { conv: String(conv) } : {}) };
  return (
    <div className="vrm-agir-offre vrm-mp-gestes" data-agir-offre={String(oid)}>
      <div className="vrm-mp-gestes-l">
        <BoutonAgir {...base} par="file" variante="teinte" className="vrm-mp-refuser" onClick={() => partir('refuser', ids)} attrs={{ 'data-agir-refuser': '' }}>{tr('agir.offre.refuser')}</BoutonAgir>
        <BoutonAgir {...base} geste="accepter" decrit={vOffre.ok ? '' : decrit} par="file" variante="plein" className="vrm-mp-accepter" icone={<Glyphe nom="check" taille={17}/>} onClick={enCours ? undefined : () => setConfirmer(true)} attrs={{ 'data-agir-accepter': String(prix), ...(ecartPct != null ? { 'data-agir-ecart': String(ecartPct) } : {}), ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}>{tr('agir.offre.accepter', { prix: eur(prix) })}</BoutonAgir>
      </div>
      {/* (30 nov., 5.472 `contreoffrepage`) La contre-offre : CETTE offre (`oid`), son prix VU (`vuC`), l'article, SA confirmation du
          chiffre sous la garde — l'extension relit le fil, tape SON prix, touche « Proposer », la VOIT partie. */}
      {vContre.ok || vOffre.ok ? <GesteContreOffre site="vinted" compte={compte} offre={prix} affiche={affiche} plancher={plancher} decrit={decrit}
        envoyer={(prixC, confirmeC) => envoyerGeste({ site: 'vinted', compte, geste: 'contre', distGeste: 'contreOffre', args: { tx: String(tx), oid: String(oid), prix: prixC / 100, vuC: prixC0, ...(conv != null ? { conv: String(conv) } : {}), ...(item != null && /^\d{4,15}$/.test(String(item)) ? { itemId: String(item) } : {}), ...(confirmeC ? { confirmeC } : {}) } })}/> : null}
      {!vOffre.ok && vPanneau.ok && conv != null ? <BoutonPanneauConv site="vinted" compte={compte} conv={conv} action="offre" libelle={tr('mparf.panneau.offre')}/> : null}
      <IssueOuSuivi issue={issue} onVue={surVue}/>
      {confirmer && vAccepter.ok ? <Feuille ouverte titre={tr('agir.offre.accepter', { prix: eur(prix) })} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={() => { setConfirmer(false); partir('accepter', { ...ids, prix, ...(item != null && /^\d{4,15}$/.test(String(item)) ? { item: String(item) } : {}), ...(aConfirmer ? { confirmeC: prixC } : {}) }, true); }}
          attrs={{ 'data-agir-accepter-confirmer': '', ...(aConfirmer ? { 'data-agir-garde': String(prixC) } : {}) }}>{aConfirmer ? tr('agir.offre.ouiA', { prix: eur(prix) }) : tr('agir.offre.confirmerOui')}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-agir-vend={String(prixC)}><b>{tr('agir.offre.vend', { prix: eur(prix) })}</b></p>
        {aConfirmer ? <p className="vrm-agir-feuille-p" data-agir-garde-raison={gardeA.raisons.join(' ')}>{gardeA.raisons.includes('plancher') && gardeA.plancherC ? tr('agir.offre.sousPlancher', { plancher: eur(gardeA.plancherC / 100) }) : tr('agir.offre.chute', { n: gardeA.chutePct != null ? gardeA.chutePct : '—' })}</p> : null}
        {avisNote}
        <p className="vrm-agir-feuille-p" data-agir-fait-par="">{tr('agir.offre.faitPar')}</p>
      </Feuille> : null}
    </div>
  );
}

// ── (30 nov., ext. 5.472 — Julien : « c'est à l'extension d'aller appuyer, elle doit tout faire ») LA CONTRE-OFFRE, trois sites ──
// UN composant pour Vinted, Leboncoin et Vestiaire : SON chiffre (saisi, ou le prix suggéré par son prix mini), jugé AVANT
// tout envoi (`prixContreOffre` : au-dessus de l'offre, pas au-dessus du prix affiché) ; la garde du prix à la main
// (`gardePrixRegle` : sous le plancher, chute, ×10 / ÷10) ⇒ une feuille qui DIT le chiffre et part avec SA confirmation du
// prix exact (`confirmeC`) ; sans plancher connu ⇒ sa case « je le veux quand même » puis la feuille. Ensuite l'extension
// fait tout (ouvre la page, tape le prix, touche le vrai bouton, VOIT la contre-offre partie) ; la ligne de suivi dit l'issue
// RÉELLE. `appris` : false ⇒ bouton éteint, le geste à faire une fois à la main (Leboncoin, Vestiaire : rien n'est deviné).
// `envoyer(prixC, confirmeC)` ⇒ le résultat de `envoyerGeste` (la porte, geste `contre` à capacité).
const CLES_SUIVI_CONTRE = { 'agir.suivi.pris': 'contre.suivi.pris', 'agir.suivi.fait': 'contre.suivi.fait', 'agir.suivi.incertain': 'contre.suivi.incertain' };
const ATTENTE_CONTRE = { leboncoin: 'agir.lbc.offre.suivi.attente', vestiaire: 'vcAo.suivi.attente' };   // « En file : pas encore parti vers {le bon site} »
// (1er déc., ext. 5.474 `offreacheteur`) `mode="offrir"` : le MÊME composant pour SON « Faire une offre » à l'acheteur (aucune offre
// reçue) — le geste `offrir` de la porte, SON prix SOUS le prix affiché (`prixOffreAcheteur`), et TOUJOURS la feuille avant de
// partir (l'acheteur peut payer à ce prix : il le confirme, `avis` = l'avertissement sur la note de l'acheteur).
const CLES_SUIVI_OFFRE = { 'agir.suivi.pris': 'offre.suivi.pris', 'agir.suivi.fait': 'offre.suivi.fait', 'agir.suivi.incertain': 'offre.suivi.incertain' };
export function GesteContreOffre({ site, compte, offre, affiche = null, plancher = null, appris = true, suggere = null, envoyer, decrit = '', cles = null, mode = 'contre', avis = null }) {
  const offrir = mode === 'offrir';
  const gst = offrir ? 'offrir' : 'contre';
  const [ouvert, setOuvert] = React.useState(false);
  const [saisi, setSaisi] = React.useState('');
  const [force, setForce] = React.useState(false);
  const [feuille, setFeuille] = React.useState(null);   // { prixC, garde, sans }
  const [issue, setIssue] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setEnCours(!suiviTermine(v)); }, []);
  const v = usePeutAgir(site, compte, gst, 'file');
  const pl = plancher && Number.isInteger(plancher.c) ? plancher : null;
  const afficheC = Number(affiche) > 0 ? Math.round(Number(affiche) * 100) : null;
  const juger = (prixC) => gardePrixRegle({ prixC, actuelC: afficheC, plancher: pl, mode: 'main' });
  const partir = async (prixC, confirmeC) => {
    if (enCours) return;
    setFeuille(null); setOuvert(false); setSaisi(''); setForce(false); setEnCours(true);
    const r = await envoyer(prixC, confirmeC);
    setIssue(r); if (!r || !r.ok) setEnCours(false);
  };
  // Un prix prêt : la garde dit s'il faut SA confirmation du chiffre (feuille), sinon il part d'un toucher.
  const proposer = (prixC, sans = false) => { const g = juger(prixC); if (sans || (!g.ok && g.aConfirmer)) setFeuille({ prixC, garde: g, sans }); else if (g.ok && offrir) setFeuille({ prixC, garde: g, sans: false }); else if (g.ok) partir(prixC, null); };
  const eurC = (c) => eur(c / 100);
  if (appris === false) {
    return (
      <div className="vrm-mp-contre-autre" data-contre-site={site} data-contre-appris="non">
        <Bouton variante="texte" indisponible raison={tr('contre.pasAppris.' + site)} attrs={{ 'data-contre-ouvrir': '', 'data-contre-raison': 'pas-appris' }}>{tr('contre.bouton')}</Bouton>
      </div>
    );
  }
  const j = ouvert ? (offrir ? prixOffreAcheteur({ saisi, affiche, plancher: pl }) : prixContreOffre({ saisi, offre, affiche, plancher: pl })) : null;
  const cleRegle = (c) => (offrir && (c === 'vide' || c === 'pasSousAffiche') ? 'offre.regle.' + c : 'mparf.contre.' + c);
  const bloque = !j || !j.ok || ((j.sous || j.sansPlancher) && !force);   // sous son plancher (ou sans plancher) : SA case d'abord, puis la feuille
  return (
    <div className="vrm-mp-contre-autre" data-contre-site={site} data-contre-appris={appris === true ? 'oui' : 'passu'} data-contre-mode={mode}>
      {/* (1er déc., Julien : « non fais pas de suggestion de prix, juste mets le bouton proposer une offre ») AUCUN prix proposé
          ni pré-rempli : UN bouton, puis un champ VIDE où il tape SON montant (`suggere` n'est plus rendu nulle part). */}
      {!ouvert ? <BoutonAgir site={site} compte={compte} geste={gst} par="file" decrit={decrit} variante={offrir ? 'teinte' : 'texte'} className="vrm-mp-autre-prix" icone={offrir ? <Glyphe nom="tag" taille={16}/> : null} onClick={enCours ? undefined : () => setOuvert(true)} attrs={{ 'data-contre-ouvrir': '', 'data-agir-autre-prix': '', ...(offrir ? { 'data-agir-faire-offre': '' } : {}) }}>{offrir ? tr('offre.bouton') : tr('contre.bouton')}</BoutonAgir> : null}
      {ouvert && v.ok ? (
        <div className="vrm-mp-contre-saisie" data-agir-contre-autre={j.code} data-agir-contre-code={j.code} data-agir-plancher={pl ? String(pl.c) : ''}>
          <label className="vrm-mp-contre-champ">
            <span className="vrm-sr">{tr('contre.champ')}</span>
            <input type="text" inputMode="decimal" autoComplete="off" value={saisi} placeholder={tr('contre.champ')} onChange={(e) => { setSaisi(e.target.value.slice(0, 12)); setForce(false); }} data-agir-contre-saisi="" data-contre-saisi=""/>
            <span aria-hidden="true">€</span>
          </label>
          {/* Un montant qui va (`ok`) ou un champ vide : RIEN n'est dit (pas de conseil) ; seulement les gardes et les refus. */}
          {j.code === 'ok' || j.code === 'vide' ? null : <small className="vrm-mp-contre-regle" data-agir-contre-code={j.code}>{tr(cleRegle(j.code), { plancher: pl ? eurC(pl.c) : '', de: tr('mparf.contre.de.' + ((pl && pl.de) || 'aucun')), offre: eur(offre), affiche: affiche != null ? eur(affiche) : '' })}</small>}
          {j.ok && (j.sous || j.sansPlancher) ? <label className="vrm-mp-contre-forcer"><input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} data-agir-contre-forcer=""/><span>{tr(j.sous ? 'mparf.contre.forcer' : 'mparf.contre.forcerSans')}</span></label> : null}
          <span className="vrm-mp-contre-l">
            <Bouton variante="texte" onClick={() => { setOuvert(false); setSaisi(''); setForce(false); }} attrs={{ 'data-agir-contre-annuler': '' }}>{tr('contre.annuler')}</Bouton>
            <BoutonAgir site={site} compte={compte} geste={gst} par="file" variante="teinte" className="vrm-mp-contre-envoyer" onClick={bloque ? undefined : () => proposer(Math.round(j.prix * 100), j.sansPlancher === true)}
              attrs={{ 'data-agir-contre-envoyer': j.ok ? String(j.prix) : '', 'data-contre-envoyer': j.ok ? String(Math.round(j.prix * 100)) : '', 'aria-disabled': bloque ? 'true' : undefined }}>{j.ok ? tr('contre.envoyer', { prix: eur(j.prix) }) : tr('mparf.contre.proposer')}</BoutonAgir>
          </span>
        </div>) : null}
      <IssueOuSuivi issue={issue} onVue={surVue} cles={cles || (offrir ? CLES_SUIVI_OFFRE : ATTENTE_CONTRE[site] ? { ...CLES_SUIVI_CONTRE, 'agir.suivi.attente': ATTENTE_CONTRE[site] } : CLES_SUIVI_CONTRE)}/>
      {feuille ? <Feuille ouverte titre={tr('contre.feuilleTitre', { prix: eurC(feuille.prixC) })} onFermer={() => setFeuille(null)}
        pied={<Bouton variante="plein" onClick={() => partir(feuille.prixC, !feuille.garde.ok && feuille.garde.aConfirmer ? feuille.prixC : null)} attrs={{ 'data-contre-confirmer': String(feuille.prixC), 'data-agir-contre-confirmer': String(feuille.prixC / 100), ...(!feuille.garde.ok ? { 'data-contre-garde': String(feuille.prixC) } : {}) }}>{tr('contre.feuilleOui', { prix: eurC(feuille.prixC) })}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-contre-prix={String(feuille.prixC)}>{tr(offrir ? 'offre.acheteurPeut' : 'contre.acheteurPeut')}</p>
        {!feuille.garde.ok ? <p className="vrm-agir-feuille-p" data-contre-garde-raison={feuille.garde.raisons.join(' ')}>{feuille.garde.raisons.includes('plancher') && feuille.garde.plancherC ? tr('contre.sousPlancher', { plancher: eurC(feuille.garde.plancherC) }) : feuille.garde.raisons.includes('frappe') ? tr('contre.frappe', { prix: eurC(feuille.prixC) }) : tr('contre.chute', { n: feuille.garde.chutePct != null ? feuille.garde.chutePct : '—' })}</p> : null}
        {feuille.sans ? <p className="vrm-agir-feuille-p" data-contre-sans-plancher="">{tr('contre.sansPlancher')}</p> : null}
        {offrir ? avis : null}
        <p className="vrm-agir-feuille-p" data-contre-fait-par={site}>{tr((offrir ? 'offre.faitPar.' : 'contre.faitPar.') + site)}</p>
      </Feuille> : null}
    </div>
  );
}

// ── (1er déc., ext. 5.474 `offreacheteur` — Julien : « faire une offre depuis l'extension, d'accepter etc », « pareil dans vrm ») ──
// « FAIRE UNE OFFRE » à l'acheteur d'une conversation Vinted (aucune offre reçue en attente) : SON prix, jugé (sous le prix
// affiché, plancher ⇒ SA case, garde du prix ⇒ SA confirmation du chiffre), SA confirmation, puis l'extension relit le fil,
// tape SON prix dans « Faire une offre » de Vinted, touche « Proposer » et la VOIT partie. La file : `contreOffre` + `proactif`
// (clé : CETTE conversation à CE prix). `avisNote` : l'avertissement sur la note de l'acheteur, dans la feuille.
export function GesteFaireOffreVinted({ compte, tx, conv, item = null, affiche = null, plancher = null, decrit = '', avisNote = null }) {
  return (
    <div className="vrm-agir-offre vrm-mp-faire-offre" data-agir-faire-offre-conv={String(conv)}>
      <GesteContreOffre mode="offrir" site="vinted" compte={compte} offre={null} affiche={affiche} plancher={plancher} decrit={decrit} avis={avisNote}
        envoyer={(prixC, confirmeC) => envoyerGeste({ site: 'vinted', compte, geste: 'offrir', distGeste: 'contreOffre', args: { tx: String(tx), conv: String(conv), prix: prixC / 100, proactif: true, ...(item != null && /^\d{4,15}$/.test(String(item)) ? { itemId: String(item) } : {}), ...(confirmeC ? { confirmeC } : {}) } })}/>
    </div>
  );
}

// « Republier » d'UNE annonce Vinted depuis l'app (l'atelier de l'extension, `recreerVinted` : coffre → brouillon →
// suppression → en ligne, §3). Il supprime l'ancienne annonce ⇒ SA confirmation, toujours.
export function BoutonRepublierAgir({ compte, id, num = '', libelle = '' }) {
  const [issue, setIssue] = React.useState(null);
  const [confirmer, setConfirmer] = React.useState(false);
  return (
    <span className="vrm-agir-repub" data-agir-repub={String(id)}>
      <BoutonAgir site="vinted" compte={compte} geste="republier" par="file" onClick={() => setConfirmer(true)} attrs={{ 'data-agir-republier': String(id) }}>{libelle || tr('agir.republier')}</BoutonAgir>
      {issue ? <span className="vrm-agir-issue" role="status" data-agir-issue={issue.ok ? 'ok' : issue.raison || 'non'}>{issueTexte(issue)}</span> : null}
      {confirmer ? <Feuille ouverte titre={tr('agir.republier')} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={async () => { setConfirmer(false); setIssue(await envoyerGeste({ site: 'vinted', compte, geste: 'republier', distGeste: 'republier', args: { id: String(id) }, confirme: true, num })); }} attrs={{ 'data-agir-republier-confirmer': String(id) }}>{tr('agir.republier.oui')}</Bouton>}>
        <p className="vrm-agir-feuille-p">{tr('agir.republier.confirmer')}</p>
      </Feuille> : null}
    </span>
  );
}

// (30 nov., 5.466 `lbcaccepteroffre` — Julien : « fait pareil pour leboncoin ») LES GESTES D'UNE OFFRE LEBONCOIN : « Refuser »
// (un toucher) et « Accepter N € » (SON toucher puis SA confirmation : « Accepter vend l'article à N € ») — l'extension ouvre
// CETTE conversation (son identifiant) dans un onglet de travail leboncoin.fr, touche le vrai bouton de Leboncoin (appris de
// SON geste à la main) et le VOIT fait à l'écran ; jamais une requête. Sous son plancher (ou une chute suspecte) la feuille le
// DIT avec le chiffre et part avec SA confirmation du prix exact (`confirmeC`). La contre-offre (5.472) : apprise de SA
// contre-offre à la main (rien n'est deviné). Une extension plus ancienne que la capacité : boutons éteints, la raison.
const CLES_SUIVI_LBC = { 'agir.suivi.attente': 'agir.lbc.offre.suivi.attente', 'agir.suivi.pris': 'agir.lbc.offre.suivi.pris', 'agir.suivi.fait': 'agir.lbc.offre.suivi.fait', 'agir.suivi.incertain': 'agir.lbc.offre.suivi.incertain' };
// (30 nov., 5.472 `lbccontreoffre`) + « Contre-offre » : seulement par le geste APPRIS de SA contre-offre à la main
// (`apprisContre` : la ligne `lbc_offres_ui` ; false ⇒ éteint avec le geste à faire une fois ; jamais deviné).
export function GestesOffreLbc({ compte, conv, offre, prix, plancher = null, affiche = null, decrit = '', apprisContre = null }) {
  const [issue, setIssue] = React.useState(null);
  const [confirmer, setConfirmer] = React.useState(false);
  const vAccepter = usePeutAgir('leboncoin', compte, 'accepter', 'file');
  const [enCours, setEnCours] = React.useState(false);
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setEnCours(!suiviTermine(v)); }, []);
  const ids = { conv: String(conv), offre: String(offre), prix };
  const partir = async (verbe, args, confirme = false) => { if (enCours) return; setEnCours(true); const r = await envoyerGeste({ site: 'leboncoin', compte, geste: verbe === 'accepter' ? 'accepter' : 'offre', distGeste: verbe, args, confirme }); setIssue(r); if (!r.ok) setEnCours(false); };
  const prixC = Math.round(Number(prix) * 100);
  const gardeA = gardePrixRegle({ prixC, actuelC: Number(affiche) > 0 ? Math.round(Number(affiche) * 100) : null, plancher: plancher && Number.isInteger(plancher.c) ? plancher : null, mode: 'main' });
  const aConfirmer = !gardeA.ok && gardeA.aConfirmer === true;
  const base = { site: 'leboncoin', compte, decrit };
  return (
    <div className="vrm-agir-offre vrm-mp-gestes" data-agir-offre-lbc={String(offre)}>
      <div className="vrm-mp-gestes-l">
        <BoutonAgir {...base} geste="offre" par="file" variante="teinte" className="vrm-mp-refuser" onClick={enCours ? undefined : () => partir('refuser', ids)} attrs={{ 'data-agir-refuser': '', ...(enCours ? { 'aria-busy': 'true' } : {}) }}>{tr('agir.offre.refuser')}</BoutonAgir>
        <BoutonAgir {...base} geste="accepter" par="file" variante="plein" className="vrm-mp-accepter" icone={<Glyphe nom="check" taille={17}/>} onClick={enCours ? undefined : () => setConfirmer(true)} attrs={{ 'data-agir-accepter': String(prix), ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}>{tr('agir.offre.accepter', { prix: eur(prix) })}</BoutonAgir>
      </div>
      <GesteContreOffre site="leboncoin" compte={compte} offre={prix} affiche={affiche} plancher={plancher} appris={apprisContre} decrit={decrit}
        envoyer={(c, confirmeC) => envoyerGeste({ site: 'leboncoin', compte, geste: 'contre', distGeste: 'contreOffre', args: { conv: String(conv), offre: String(offre), prix: c / 100, vuC: prixC, ...(confirmeC ? { confirmeC } : {}) } })}/>
      <IssueOuSuivi issue={issue} onVue={surVue} cles={CLES_SUIVI_LBC}/>
      {confirmer && vAccepter.ok ? <Feuille ouverte titre={tr('agir.offre.accepter', { prix: eur(prix) })} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={() => { setConfirmer(false); partir('accepter', { ...ids, ...(aConfirmer ? { confirmeC: prixC } : {}) }, true); }}
          attrs={{ 'data-agir-accepter-confirmer': '', ...(aConfirmer ? { 'data-agir-garde': String(prixC) } : {}) }}>{aConfirmer ? tr('agir.offre.ouiA', { prix: eur(prix) }) : tr('agir.offre.confirmerOui')}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-agir-vend={String(prixC)}><b>{tr('agir.offre.vend.art', { prix: eur(prix) })}</b></p>
        {aConfirmer ? <p className="vrm-agir-feuille-p" data-agir-garde-raison={gardeA.raisons.join(' ')}>{gardeA.raisons.includes('plancher') && gardeA.plancherC ? tr('agir.offre.sousPlancher', { plancher: eur(gardeA.plancherC / 100) }) : tr('agir.offre.chute', { n: gardeA.chutePct != null ? gardeA.chutePct : '—' })}</p> : null}
        <p className="vrm-agir-feuille-p" data-agir-fait-par="">{tr('agir.lbc.offre.faitPar')}</p>
      </Feuille> : null}
    </div>
  );
}

// ── (24 nov., lot agir-tout) LES GESTES LEBONCOIN DEPUIS VRM ─────────────────────────────────────────────────────────
// Le compte d'une annonce Leboncoin, par SON identité (`compte` / `account` / `lbcUser`, « lbc-account: » retiré) ; '' = pas su.
export const compteLbcDe = (r) => String((r && (r.compte || r.account || r.lbcUser)) || '').replace(/^lbc-account:/i, '');
// `confirmer({ titre, desc, ok, danger })` : la boîte de l'app (askConfirm) ; `panneau()` : l'ancien chemin (gardé).
export function pauseLbcAgir(r, { panneau } = {}) {
  return agirOuPanneau({ site: 'leboncoin', compte: compteLbcDe(r), geste: 'pause', distGeste: 'pause', args: { id: String(r.id) }, num: String(r.numero || ''), panneau, textes: { issue: issueTexte } });
}
export function supprimerLbcAgir(r, { confirmer, panneau } = {}) {
  return agirOuPanneau({ site: 'leboncoin', compte: compteLbcDe(r), geste: 'supprimer', distGeste: 'supprimer', num: String(r.numero || ''), panneau, textes: { issue: issueTexte },
    args: { id: String(r.id), numero: String(r.numero || ''), titre: String(r.titre || r.title || r.subject || '') },
    // SA confirmation « sans retour » (la même exigence que l'extension, `sansRetour`) : sans elle, rien ne part.
    confirmer: () => (typeof confirmer === 'function' ? confirmer({ title: tr('agir.lbc.supprimerTitre', { n: String(r.numero || '') }), desc: tr('agir.lbc.sansRetour'), ok: tr('agir.lbc.supprimerOui'), danger: true }) : Promise.resolve(false)) });
}
export function publierLbcAgir({ id, compte, numero = '' }, { panneau } = {}) {
  return agirOuPanneau({ site: 'leboncoin', compte, geste: 'publier', distGeste: 'publier', args: { id: String(id) }, num: String(numero || ''), panneau, textes: { issue: issueTexte } });
}

// ── (24 nov., lot agir-tout) MODE VACANCES DEPUIS VRM ────────────────────────────────────────────────────────────────
// Par compte Vinted : « Mettre en vacances » / « Retirer » — UNE commande `vacances` (la file ; l'extension lit l'état
// `is_on_holiday` avant, le RELIT après, geste rejoué seulement s'il a été APPRIS sur SON propre geste vinted.fr).
export function VacancesAgir({ comptes = [] }) {
  const [issue, setIssue] = React.useState({});
  const l = (Array.isArray(comptes) ? comptes : []).filter((a) => a && /^\d{1,20}$/.test(String(a.vinted_user_id || '')));
  const partir = async (uid, on) => { const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'vacances', distGeste: 'vacances', args: { vacances: on } }); setIssue((x) => ({ ...x, [uid]: r })); };
  if (!l.length) return null;
  return (
    <div className="vrm-agir-vacances" data-agir-vacances={l.length} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {l.map((a) => { const uid = String(a.vinted_user_id), r = issue[uid]; return (
        <div key={uid} data-agir-vacances-compte={uid} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <b className="vrm-sensible">{a.label || a.login || uid} <BadgeLectureSeule site="vinted" compte={uid}/></b>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <BoutonAgir site="vinted" compte={uid} geste="vacances" par="file" taille="compact" onClick={() => partir(uid, true)} attrs={{ 'data-agir-vacances-on': uid }}>{tr('agir.vacances.on')}</BoutonAgir>
            <BoutonAgir site="vinted" compte={uid} geste="vacances" par="file" taille="compact" variante="texte" onClick={() => partir(uid, false)} attrs={{ 'data-agir-vacances-off': uid }}>{tr('agir.vacances.off')}</BoutonAgir>
          </span>
          {r ? <small className="vrm-agir-issue" role="status" data-agir-issue={r.ok ? 'ok' : r.raison || 'non'}>{issueTexte(r)}</small> : null}
        </div>); })}
    </div>
  );
}

// ── (24 nov., lot agir-tout) « CRÉER SUR VINTED » DEPUIS VRM ──────────────────────────────────────────────────────────
// UN brouillon par fiche (la file `creer` ⇒ `creerVintedFiche`, le chemin du clic : compte de l'onglet, 45/h, N° lié à
// l'identifiant rendu ; IL publie). La fiche voyage LÉGÈRE : ses champs texte et les ADRESSES https de ses photos (une photo
// gardée seulement dans le navigateur ne voyage pas : la fiche est dite « à créer depuis l'ordinateur »).
export function ficheLegere(f) {
  if (!f || typeof f !== 'object') return null;
  const photos = (Array.isArray(f.photos) ? f.photos : []).map((p) => (typeof p === 'string' ? p : p && (p.url || p.src))).filter((u) => typeof u === 'string' && /^https:\/\//.test(u) && u.length <= 600).slice(0, 20);
  if (!photos.length) return null;
  const o = {};
  for (const [k, v] of Object.entries(f)) if (k !== 'photos' && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') && String(v).length <= 4000) o[k] = v;
  o.id = String(f.id || f.numero || ''); o.photos = photos;
  try { if (JSON.stringify(o).length > 28000) return null; } catch (_) { return null; }
  return o;
}
export function CreerVintedAgir({ fiches = [] }) {
  const faits = useFaitsAgirA();
  const [issue, setIssue] = React.useState(null);
  const l = (fiches || []).filter((f) => f && f.numero);
  const legeres = l.map(ficheLegere).filter(Boolean);
  const comptes = Object.entries((faits && faits.noms && faits.noms.vinted) || {});
  return (
    <div className="vrm-agir-creer" data-agir-creer={legeres.length} style={{ margin: '0 var(--n-marge, 16px) 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {comptes.map(([uid, nom]) => (
        <BoutonAgir key={uid} site="vinted" compte={uid} geste="creer" par="file" attrs={{ 'data-agir-creer-compte': uid }}
          onClick={async () => setIssue(await envoyerSerieA('creer', 'creer', legeres.map((f) => ({ site: 'vinted', compte: uid, num: String(f.numero || ''), args: { fiche: f } }))))}>
          {tr('agir.creer.sur', { n: legeres.length, compte: nom || uid })}</BoutonAgir>))}
      {legeres.length < l.length ? <small data-agir-creer-lourdes={l.length - legeres.length}>{tr('agir.creer.lourdes', { n: l.length - legeres.length })}</small> : null}
      {issue ? <small className="vrm-agir-issue" role="status" data-agir-issue={issue.n ? 'ok' : 'non'}>{issue.n ? tr('agir.baisse.parti', { n: issue.n }) : (texteRaison(issue.verdict) || tr('agir.envoi.base'))}</small> : null}
    </div>
  );
}

// ── (24 nov., lot agir-tout) PUBLIER SUR LEBONCOIN DEPUIS VRM ─────────────────────────────────────────────────────────
// Leboncoin publie au nom du compte de l'onglet : le compte Leboncoin choisi est celui qu'une extension connectée a ouvert
// (la porte, voie file) ; aucun ⇒ le panneau (gardé). `id` : l'identifiant de l'annonce Vinted source (la paire, §5).
export function compteLbcOuvertAgir(faits) {
  const noms = (faits && faits.noms && faits.noms.leboncoin) || {};
  const ids = new Set(Object.keys(noms));
  for (const p of Array.isArray(faits && faits.presences) ? faits.presences : []) for (const c of p.comptes || []) if (c && c.site === 'leboncoin') ids.add(String(c.id).replace(/^lbc-account:/i, ''));
  for (const id of ids) if (agirMaintenantA('leboncoin', id, 'publier', 'file').ok) return id;
  return '';
}
export function publierLbcDepuisVrm(id, { panneau, numero = '' } = {}) {
  const compte = compteLbcOuvertAgir(faitsAgirA());
  if (!compte) { if (typeof panneau === 'function') panneau(); return Promise.resolve({ panneau: true }); }
  return publierLbcAgir({ id, compte, numero }, { panneau });
}

// ── (24 nov., lot agir-tout) eBAY : LE JETON ─────────────────────────────────────────────────────────────────────────
// Jeton expiré ou compte pas relié ⇒ lecture seule : les données eBay restent, une ligne grise dit pourquoi, UN bouton
// « Reconnecter eBay ». Pas su ⇒ rien (les écrans eBay disent déjà leurs refus).
export function EbayLectureSeule({ compte = 'principal', onReconnecter = null }) {
  const v = usePeutAgir('ebay', compte, 'x');
  if (v.ok || (v.raison !== 'ebay-expire' && v.raison !== 'ebay-jeton')) return null;
  return (
    <div className="vrm-agir-ebay" role="status" data-agir-ebay={v.raison} data-agir-compte={String(compte)} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '8px 0', padding: '10px 12px', borderRadius: 12, background: 'var(--n-inactif, rgba(118,118,128,0.12))', color: 'var(--n-encre-2, #6e6e73)' }}>
      <span className="vrm-agir-badge"><span aria-hidden="true" className="vrm-agir-badge-point"/>{tr('agir.badge')}</span>
      <span style={{ flex: 1, minWidth: 160 }}>{texteRaison(v)}</span>
      {onReconnecter ? <Bouton variante="teinte" taille="compact" onClick={onReconnecter} attrs={{ 'data-agir-ebay-reconnecter': '' }}>{tr('agir.ebay.reconnecter')}</Bouton> : null}
    </div>
  );
}
