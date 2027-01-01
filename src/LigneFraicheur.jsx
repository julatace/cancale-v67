// ══════════════════════════════════════════════════════════════════════════════
// LA LIGNE DE FRAÎCHEUR UNIQUE, EN HAUT DE L'APP (9 nov., lot AG, proposition 47)
// ══════════════════════════════════════════════════════════════════════════════
// La FORME seulement : la règle (sources, seuils, gravité) est src/fraicheur.js.
// Les lectures sont celles qui existaient déjà (§11) :
//   · comptes, appareils, pannes : `useEtatCapture({ complet: true })`
//     (src/ToutVaBien.jsx — la page « Tout va bien ? ») ;
//   · e-mails : `useEtatEmailsComptes` (la règle des comptes muets, App.jsx) ;
//   · suivi transporteur : `fetchTranspLignes` (les lignes `transp_`, projetées).
// Elle remplace la ligne ambre « compte qui n'arrive plus » (`AlerteCapture`),
// dont elle garde les attributs (`data-alerte-capture`, `data-alerte-voir`).
// Hors ligne, base injoignable : elle se tait (l'état existant prime). Pas su :
// « Pas pu tout vérifier », jamais « tout est à jour ».
// La place est tenue dès le premier rendu (« Vérification… », même hauteur) :
// la page ne saute pas quand la réponse arrive (CLS).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { useEtatCapture } from './etatCapture.js';
import { fraicheurUnique, phraseRetard, publierFraicheur } from './fraicheur.js';
import { quandRelu } from './fraicheurComptes.js';
import { nomPlateforme } from './plateformes.js';
import { estExclu } from '../api/_lib/comptes-exclus.js';
import { horsLigneActif, suivreHorsLigne } from './porteHorsLigne.js';
import { EXT_ATTENDUE, DEMANDE_REGLAGE_SOUS, useEtatEmailsComptes, useComptesExclus, fetchTranspLignes, relireTransporteursSiVieux } from './App.jsx';
import { tr } from './i18n/index.js';
import { trj } from './i18n/react.js';
import { relireSiVisible } from './rythmeLectures.js';
import { messageLectureUtilisateur } from './lectureUtilisateur.js';
// (15 nov., lot fiabilite-auto) L'extension de CE navigateur en retard : la ligne le dit, le paquet à côté.
import { useRetardIci, phraseRetardIci } from './fiabilite/Fiabilite.jsx';
import { Bouton as BoutonNatif } from './natif/Bouton.jsx';

const PANNES_DITES = 'vrm_pannes_lecture_dites';   // (11 déc., ext. 5.613) les pannes de lecture déjà dites
const RELECTURE_MS = 5 * 60 * 1000;   // la ligne se revérifie toutes les 5 min, page visible (veille muette)
const SIGNAUX_FRAICHEUR = Object.freeze(['ventes', 'achats', 'annonces', 'appareil', 'etatcompte', 'diag', 'transp', 'comptes']);
const DEPART_MS = 1800;               // jamais pendant l'ouverture (src/AttenteEcran : ~2,5 s)
const DEPART_MAX_MS = 15000;          // au plus tard, même si l'écran attend encore une lecture
// Ses lectures ne doivent JAMAIS retarder celles de l'écran (mesuré au banc `chargement`, réseau lent :
// parties à 1,8 s, elles faisaient arriver le contenu de Ventes, Colis, Achats APRÈS le plafond d'attente
// ⇒ décalages de 0,02 à 0,07). Elles partent quand l'écran a reçu ses données essentielles
// (`data-attente="pret"`, src/AttenteEcran.jsx) — ou qu'il n'en attend pas —, au repos du navigateur.
function useDepart() {
  const [actif, setActif] = React.useState(false);
  React.useEffect(() => {
    let fini = false, t = null;
    const debut = Date.now();
    const partir = () => { if (fini) return; fini = true; const f = () => setActif(true); if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(f, { timeout: 2000 }); else setTimeout(f, 0); };
    const voir = () => {
      if (fini) return;
      const ecran = document.querySelector('[data-attente-ecran]');
      const pret = !ecran || ecran.getAttribute('data-attente') === 'pret';
      if ((Date.now() - debut >= DEPART_MS && pret) || Date.now() - debut >= DEPART_MAX_MS) partir();
      else t = setTimeout(voir, 400);
    };
    t = setTimeout(voir, DEPART_MS);
    return () => { fini = true; if (t) clearTimeout(t); };
  }, []);
  return actif;
}

function useHorsLigneLigne() {
  const lire = () => { try { return horsLigneActif() || (typeof navigator !== 'undefined' && navigator.onLine === false); } catch (_) { return false; } };
  const [h, setH] = React.useState(lire);
  React.useEffect(() => {
    const f = () => setH(lire());
    window.addEventListener('online', f); window.addEventListener('offline', f);
    const off = suivreHorsLigne(f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); if (typeof off === 'function') off(); };
  }, []);
  return h;
}

// (14 nov., refonte de la coque) `publier` : la copie montrée dans la feuille de la cloche ne publie pas (une
// seule voix publie — celle de la coque ; sinon son « vérification… » de départ éteignait le point de la cloche).
// (17 nov., accessibilité WCAG 2.4.3/2.4.7) `horsTab` : la ligne de la coque est cachée à l'écran (lue par le
// lecteur d'écran seulement, styles-systeme.css §3.8) — ses boutons sortent de la tabulation (un focus
// invisible de 0 px mesuré sur chaque écran) ; la même ligne, entière et active, est dans la feuille de la cloche.
export default function LigneFraicheur({ baseKO = false, comptes, onNav, publier = true, horsTab = false }) {
  const tabHors = horsTab ? -1 : undefined;
  const horsLigne = useHorsLigneLigne();
  const actif = useDepart();
  const { etat: capture, relire } = useEtatCapture({ complet: true, actif: actif && !baseKO && !horsLigne });
  // La dernière réponse COMPLÈTE reste affichée pendant une relecture (pas de « Vérification… » toutes les 5 min).
  const derniere = React.useRef(undefined);
  if (capture && capture.comptesPrets) derniere.current = capture;
  const emails = useEtatEmailsComptes(comptes, actif && !baseKO && !horsLigne);
  const [transp, setTransp] = React.useState(undefined);
  const [exclus] = useComptesExclus();
  const [ouvert, setOuvert] = React.useState(false);
  const [rangeeOuverte, setRangeeOuverte] = React.useState(null);
  const [, tic] = React.useReducer((x) => x + 1, 0);
  const lireTransp = React.useCallback((force) => { fetchTranspLignes(force ? { force: true } : {}).then((t) => setTransp(t === undefined ? null : t), () => setTransp(null)); }, []);
  React.useEffect(() => {
    if (!actif || baseKO || horsLigne) return undefined;
    lireTransp(false);
    let attente = null;
    const plusTard = () => { if (attente) return; attente = setTimeout(() => { attente = null; relire(); }, 4000); };
    const ext = (e) => { const d = e && e.detail; if (d && d.type === 'maj') plusTard(); };
    const tr = () => lireTransp(true);
    const vis = () => { if (document.visibilityState === 'visible') tic(); };
    // (5 déc., échelle) Plus de revérification fixe toutes les 5 min tant que la veille est vivante : ce que la ligne lit
    // (captures, appareils, état des comptes, diagnostic, transporteurs, comptes) fait signe ; la ligne se relit alors
    // (4 s après le signal, au plus une fois par minute — une rafale de captures ne relit qu'une fois). Veille muette ⇒
    // le minuteur de 5 min (caché : rien ; sans geste : la règle commune).
    const relireTout = () => { relire(); lireTransp(true); };
    const stopT = relireSiVisible(relireTout, RELECTURE_MS, { signal: SIGNAUX_FRAICHEUR, ecouter: false });
    let dernierSignal = 0, attenteSignal = null;
    const neuf = (e) => {
      const d = e && e.detail;
      if (!d || !Array.isArray(d.quoi) || !d.quoi.some((q) => q && SIGNAUX_FRAICHEUR.includes(q.quoi)) || attenteSignal) return;
      const dans = Math.max(4000, dernierSignal + 60000 - Date.now());
      attenteSignal = setTimeout(() => { attenteSignal = null; if (document.visibilityState === 'hidden') return; dernierSignal = Date.now(); relireTout(); }, dans);
    };
    const m = setInterval(tic, 60000);   // « vérifié il y a N min » avance
    window.addEventListener('vrm:ext', ext); window.addEventListener('vrm:transp-lu', tr); window.addEventListener('vrm:transp-maj', tr); window.addEventListener('vrm:neuf', neuf);
    document.addEventListener('visibilitychange', vis);
    return () => { stopT(); clearInterval(m); if (attente) clearTimeout(attente); if (attenteSignal) clearTimeout(attenteSignal); window.removeEventListener('vrm:ext', ext); window.removeEventListener('vrm:transp-lu', tr); window.removeEventListener('vrm:transp-maj', tr); window.removeEventListener('vrm:neuf', neuf); document.removeEventListener('visibilitychange', vis); };
  }, [actif, baseKO, horsLigne, relire, lireTransp]);

  // (24 déc., ebay-quota) Le quota eBay de TOUT VRM (/api/sante, src/ebay/quotaEbay.js, chargé à la demande) : épuisé ou eBay
  // en panne ⇒ un retard nommé, jamais « Tout est à jour » au-dessus. Pas su ⇒ rien (source facultative).
  const [quotaEbay, setQuotaEbay] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif || baseKO || horsLigne) return undefined;
    let vivant = true, mod = null;
    const f = () => { if (vivant && mod) setQuotaEbay(mod.quotaCourant()); };
    import('./ebay/quotaEbay.js').then((m) => { mod = m; f(); m.chargerQuotaEbay().then(f, () => {}); }).catch(() => {});
    window.addEventListener('vrm:ebay-quota', f);
    return () => { vivant = false; window.removeEventListener('vrm:ebay-quota', f); };
  }, [actif, baseKO, horsLigne]);
  const maintenant = Date.now();
  const cap = derniere.current;
  const rIci = useRetardIci();
  const ici = rIci ? { ...rIci, nom: tr('fiab.ext.nom'), texte: phraseRetardIci(rIci), geste: tr('fiab.ext.gestes'), libelleLien: rIci.boutique ? tr('fiab.ext.boutique', { boutique: rIci.nomBoutique }) : tr('fiab.ext.telecharger', { fichier: rIci.nomLien }) } : null;
  const f = fraicheurUnique({ baseKO, horsLigne, capture: cap, achats: cap ? cap.achats : undefined, emails, transp,
    exclu: (p, id) => estExclu(exclus, p, id), attendue: EXT_ATTENDUE, verifieAt: cap ? cap.at : null, maintenant, ici, ebay: quotaEbay });
  // (10 nov., lot BK) La ligne PUBLIE son résultat : « Mois bouclé » (Argent → Déclarer) y lit les
  // comptes pas relus, sans recalculer (§5 : une règle, un propriétaire).
  const signature = `${f.etat}|${f.raison || ''}|${f.retards.map((r) => r.cle).join(',')}|${f.passu.join(',')}`;
  const fRef = React.useRef(f); fRef.current = f;
  React.useEffect(() => { if (publier) publierFraicheur(fRef.current); }, [signature, publier]);
  // (19 déc., ext. 5.718 `routesadaptatives`) Le vendeur n'entend parler QUE de sa boîte, quand l'extension n'a pu reprendre
  // seule (`code: 'geste'`) : UN message simple, une fois par incident, jamais la nuit (src/lectureUtilisateur.js). Les codes
  // et adresses (404, forme inconnue) restent au propriétaire (Paramètres, « Lectures de Vinted »).
  const pannesL = cap && Array.isArray(cap.pannesLecture) ? cap.pannesLecture : null;
  const sigPannes = pannesL ? pannesL.map((p) => p.signature).join(',') : '?';
  React.useEffect(() => {
    if (!publier || !pannesL) return;
    let dites = []; try { dites = JSON.parse(localStorage.getItem(PANNES_DITES) || '[]'); } catch (_) { dites = []; }
    const r = messageLectureUtilisateur(pannesL, { heure: new Date().getHours(), dites });
    if (r.message) { try { window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: tr(r.message.cle), ton: 'info' } })); } catch (_) {} }
    try { localStorage.setItem(PANNES_DITES, JSON.stringify(r.dites)); } catch (_) {}
  }, [sigPannes, publier]); // eslint-disable-line react-hooks/exhaustive-deps
  if (f.etat === 'cache') return null;

  const voirToutVaBien = () => { DEMANDE_REGLAGE_SOUS.id = 'toutvabien'; try { window.dispatchEvent(new Event('vrm:reglage-sous')); } catch (_) {} if (onNav) onNav('settings'); };
  const geste = (r) => {
    if (r.action === 'relire-suivi') return { libelle: tr('compta.relire'), faire: () => { relireTransporteursSiVieux({ force: true }).then(() => lireTransp(true)); } };
    if (r.vers === 'toutvabien') return { libelle: tr('ventes.voir'), faire: voirToutVaBien };
    if (r.vers === 'settings') return { libelle: tr('reglages.onglet.reglages'), faire: () => onNav && onNav('settings') };
    if (r.vers === 'vintedaccounts') return { libelle: tr('commun.comptes'), faire: () => onNav && onNav('vintedaccounts') };
    return null;
  };
  const premier = f.retards[0] || null;
  // Les comptes nommés (pas relus, ventes ou achats en retard, en panne) : leur nombre et leurs noms en
  // attributs (les bancs, comme la puce de Colis avant le lot AG) ; toutes les phrases en `title`.
  const nommes = [...new Map(f.retards.filter((r) => r.source === 'compte' || r.source === 'panne').map((r) => [`${r.plateforme}:${r.id}`, r.nom])).values()];
  const autres = f.retards.length - 1;
  const panne = premier && premier.source === 'panne';
  const g = premier ? geste(premier) : null;
  const ton = f.etat === 'retard' ? 'geste' : f.etat === 'a-jour' ? 'ok' : 'passu';
  const quand = f.verifieAt ? quandReluCourt(f.verifieAt, maintenant) : '';
  // (1er déc., chargement sans écran vide — Julien : jamais un « Chargement… » nu) En cours : une brique de squelette à la
  // place de la phrase, dans la MÊME ligne (hauteur 44 px tenue par `.vrm-fraicheur-texte`) — la phrase vient à sa place.
  const texte = f.etat === 'encours' ? <><span className="n-os vrm-fraicheur-os" aria-hidden="true"/><span className="vrm-sr-seul">{tr('fraicheur.verification')}</span></>
    : f.etat === 'a-jour' ? <>{tr('commun.toutJour')}{quand ? <span className="vrm-fraicheur-quand">{trj('commun.verifie', { quand: quand })}</span> : null}</>
    : f.etat === 'passu' ? <>{tr('commun.puToutVerifier')} {f.passu.join(', ')} {tr('commun.rienAffirme')} {f.passu.length > 1 ? tr('fraiche.eux') : tr('commun.ca')}.</>
    // (10 nov., Julien : « je trouve ça moche ») La ligne ne porte plus de phrase d'instruction : le nom et
    // l'état court, ou « N choses à revoir » ; le geste vit dans le détail, rangée touchée.
    : f.retards.length > 1 ? <><b>{trj('commun.chosesRevoir', { x: f.retards.length })}</b></>
    : <><b className={premier.plateforme ? 'vrm-sensible' : undefined}>{premier.nom}</b> <span className="vrm-fraicheur-site">{premier.texte}</span></>;
  const depliable = f.etat === 'retard' || (f.etat === 'passu');
  return (
    <div className="vrm-fraicheur-hote">
      <div className="vrm-bandeau-abo vrm-fraicheur" role="status" data-fraicheur-unique={f.etat} data-fraicheur-ton={ton}
        data-fraicheur-source={premier ? premier.source : undefined} data-fraicheur-cle={premier ? premier.cle : undefined}
        data-fraicheur-n={f.retards.length} data-fraicheur-passu={f.passu.length ? f.passu.join(',') : undefined}
        data-fraicheur-verifie={f.etat === 'a-jour' && f.verifieAt ? Math.max(0, Math.round((maintenant - f.verifieAt) / 60000)) : undefined}
        data-pannes-lecture={(pannesL && pannesL.length) || undefined}
        data-fraicheur-a-relire={nommes.length || undefined} data-fraicheur-a-relire-noms={nommes.length ? nommes.join(',') : undefined}
        title={f.etat === 'retard' ? f.retards.map(phraseRetard).join(' · ') : undefined}
        data-alerte-capture={panne ? f.retards.filter((r) => r.source === 'panne').length : undefined} data-alerte-cle={panne ? premier.cleAlerte : undefined}>
        <span className="vrm-bandeau-abo-point vrm-fraicheur-point" data-ton={ton} aria-hidden="true"/>
        {depliable
          ? <button type="button" className="vrm-bandeau-abo-texte vrm-fraicheur-texte" tabIndex={tabHors} aria-hidden={horsTab || undefined} aria-expanded={ouvert ? 'true' : 'false'} data-fraicheur-deplier="" onClick={() => setOuvert((o) => !o)}>
              <span className="vrm-fraicheur-phrase">{texte}</span>
              {autres > 0 ? <span className="vrm-fraicheur-autres" data-fraicheur-autres={autres} aria-hidden="true">{ouvert ? '⌃' : '⌄'}</span> : null}
            </button>
          : <span className="vrm-bandeau-abo-texte vrm-fraicheur-texte"><span className="vrm-fraicheur-phrase">{texte}</span></span>}
        {premier && premier.lien && autres === 0 ? <a className="n-bouton vrm-bandeau-abo-geste" data-n-variante="texte" data-n-taille="compact" tabIndex={tabHors} aria-hidden={horsTab || undefined} href={premier.lien} {...(/^https?:/.test(premier.lien) ? { target: '_blank', rel: 'noreferrer' } : { download: '' })} data-fraicheur-lien={premier.lien}>{premier.libelleLien}</a>
          : g && autres === 0 ? <BoutonNatif variante="texte" taille="compact" className="vrm-bandeau-abo-geste" onClick={g.faire} attrs={{ tabIndex: tabHors, 'aria-hidden': horsTab || undefined, 'data-fraicheur-geste': premier.source, 'data-alerte-voir': panne ? '' : undefined }}>{g.libelle}</BoutonNatif> : null}
        {f.etat === 'passu' ? <BoutonNatif variante="texte" taille="compact" className="vrm-bandeau-abo-geste" onClick={() => { relire(); lireTransp(true); }} attrs={{ tabIndex: tabHors, 'aria-hidden': horsTab || undefined, 'data-fraicheur-reessayer': '' }}>{tr('commun.reessayer')}</BoutonNatif> : null}
      </div>
      {ouvert && depliable ? (
        <div className="vrm-fraicheur-detail" data-fraicheur-detail={f.retards.length}>
          {f.retards.map((r) => { const gg = geste(r); const la = rangeeOuverte === r.cle; return (
            <div key={r.cle} className={'vrm-fraicheur-rangee' + (la ? ' is-ouverte' : '')} data-fraicheur-rangee={r.source} data-fraicheur-rangee-cle={r.cle}>
              <button type="button" className="vrm-fraicheur-rangee-tete" aria-expanded={la ? 'true' : 'false'} onClick={() => setRangeeOuverte(la ? null : r.cle)}>
                <b className={'vrm-fraicheur-rangee-nom' + (r.plateforme ? ' vrm-sensible' : '')}>{r.nom}{r.plateforme && r.source !== 'emails' ? <span className="vrm-fraicheur-site"> · {nomPlateforme(r.plateforme)}</span> : null}</b>
                <span className="vrm-fraicheur-rangee-etat">{r.texte}</span>
                <span className="vrm-fraicheur-chevron" aria-hidden="true">›</span>
              </button>
              {la ? <div className="vrm-fraicheur-rangee-suite">
                {r.geste ? <span className="vrm-fraicheur-rangee-geste">{r.geste.charAt(0).toUpperCase() + r.geste.slice(1)}.</span> : null}
                {r.lien ? <a className="vrm-lien-action vrm-fraicheur-rangee-bouton" href={r.lien} {...(/^https?:/.test(r.lien) ? { target: '_blank', rel: 'noreferrer' } : { download: '' })} data-fraicheur-lien={r.lien}>{r.libelleLien}</a>
                  : gg ? <button type="button" className="vrm-lien-action vrm-fraicheur-rangee-bouton" onClick={gg.faire}>{gg.libelle}</button> : null}
              </div> : null}
            </div>); })}
          {f.etat === 'retard' && f.passu.length ? <div className="vrm-fraicheur-rangee" data-fraicheur-rangee="passu"><div className="vrm-fraicheur-rangee-texte"><span>{trj('commun.puVerifierRien', { n: f.passu.length, x: f.passu.join(', ') })}</span></div></div> : null}
          {f.verifieAt ? <div className="vrm-fraicheur-pied">{tr('commun.verifie2')} {quandReluCourt(f.verifieAt, maintenant)}{f.passu.length ? '.' : tr('commun.resteJour')}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
export { phraseRetard };

// « à l'instant », « il y a 3 min », puis l'heure de Paris (quandRelu).
function quandReluCourt(t, maintenant) {
  const m = Math.max(0, Math.round((maintenant - t) / 60000));
  // (19 déc., clic-partout) dans SA langue (« checked à l’instant » en anglais) : les textes de autoT.*
  if (m < 1) return tr('autoT.maintenant');
  if (m < 60) return tr('autoT.min', { n: m });
  return quandRelu(t, maintenant);
}
