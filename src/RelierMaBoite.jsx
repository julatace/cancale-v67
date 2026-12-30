// ══════════════════════════════════════════════════════════════════════════════
// « RELIER MA BOÎTE », ACCOMPAGNÉ (19 nov., lot emails-mail)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 19 nov. : « Relier la boîte mail : un processus beaucoup plus accompagné, beaucoup plus
// simple. » UNE étape par écran : la messagerie (Gmail, Outlook, iCloud, Autre) → l'adresse VRM (copiée
// d'un toucher) → les gestes de SA messagerie, chacun avec une capture DESSINÉE (src/relierMaBoite.js) →
// l'e-mail d'essai guetté en direct → « Reçu ✓ ».
//
// ⚠️ Lecture seule de la route EXISTANTE (`/api/email-rattacher?mode=adresse-unique`, le même hook que le
//    parcours de Paramètres : `useAdresseVrm`) ; aucune fonction serverless de plus, aucune écriture.
// ⚠️ « Reçu ✓ » se PROUVE : le code de l'objet de l'e-mail d'essai, rangé par le serveur à l'arrivée
//    (`etatEssai`), ou la preuve d'un compte (`Verification`, `lireDernier`) — jamais une heure, jamais un
//    clic sur « C'est fait ».
// ⚠️ La preuve d'adresse (lien envoyé à l'adresse, cliqué depuis SA session, api/_lib/preuve-adresse.js)
//    n'est pas touchée : ce parcours ne déclare aucune adresse.
// ⚠️ Trois états : `undefined` en cours · `null` pas su (Réessayer) · lu.
// ══════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tr, localeCourante } from './i18n/index.js';
import { Bouton, Vide, Attente, Glyphe, Groupe, Rangee } from './natif/index.js';
import { ChoixCompte, Verification } from './RelierCompte.jsx';
import { ROUTE_ADRESSE, gestesMiseEnService, DOC_MISE_EN_SERVICE, codeAMontrer, ilYa, NOM_FOURNISSEUR, lienConfirmationSur, lienEssai, nouveauCodeEssai, sujetEssai, etatEssai, etatFiltre, parFiltre, messagerieDeDomaine } from './adresseReception.js';
import { ETAPES_MESSAGERIE, messagerieProposee, ecranCourant, compteEtapes, CLE_REPRISE, varianteDe } from './relierMaBoite.js';
// (30 déc., lot v18-mails) LE GUIDE : les écrans des messageries redessinés, plus de messageries, où il en est (src/guideMessageries.js).
import { TUILES_GUIDE as TUILES, AUTRES_GUIDE as AUTRES, NOM_GUIDE as NOM_MESSAGERIE, filGuide, messagerieDuGuide, messagerieGuideDe } from './guideMessageries.js';
import { Maquette, InfoMessagerie, Avancement, BandeauCode } from './GuideMessagerie.jsx';
import { requeteJsonBornee } from './requeteJsonBornee.js';
import { lazySur } from './chargementSur.js';
// (28 déc., budget-vitesse) Le tuto (une feuille animée, ≈ 28 Ko gz) arrive à SA première ouverture, plus avec l'écran E-mails :
// fermé, il ne montait déjà rien (`Feuille` démontée) ; monté ouvert, sa feuille fait son entrée comme avant, et reste montée ensuite
// (la sortie se joue).
const TutoBoite = lazySur(() => import('./TutoBoite.jsx'));   // lazySur : un morceau qui rate est relancé, puis « Mettre à jour VRM » (audit-ouverture)
import { FILTRE_VENTE } from './relierBoite.js';   // (26 déc.) la chaîne du filtre Gmail : une liste d'expéditeurs, celle-là
import { REGLES_A_POSER, CLE_REGLES, reglesLues, basculerRegle, chapitresTuto } from './tutoBoite.js';
import './adresse-reception.css';   // ChoixCompte et Verification gardent leur dessin
import './relier-ma-boite.css';

const MOT_VINTED = 'vinted';   // le mot que la règle cherche (jamais traduit : c'est l'expéditeur)
export const CLE_ESSAI = 'vrm_essai_adresse_reception';   // le même essai que le parcours de Paramètres
const lireLocal = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const ecrireLocal = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* navigation privée : rien gardé */ } };
export const lireEssai = (adresse) => { try { const x = JSON.parse(lireLocal(CLE_ESSAI) || 'null'); return x && x.adresse === adresse && /^[A-Z2-9]{4}$/.test(x.code || '') ? x : null; } catch (_) { return null; } };
export const heure = (ms) => (ms ? new Date(ms).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : '');
const espaceCode = (c) => String(c || '').replace(/(\d{3})(?=\d)/g, '$1 ');
// La reprise (src/relierMaBoite.js `repriseLue`), avec les messageries du guide (SFR, La Poste…).
const repriseGuide = (brut, adresse) => {
  try { const x = typeof brut === 'string' ? JSON.parse(brut) : brut; if (!x || typeof x !== 'object' || x.adresse !== adresse) return null;
    return { messagerie: messagerieDuGuide(x.messagerie) || '', ecran: typeof x.ecran === 'string' ? x.ecran : 'messagerie' }; } catch (_) { return null; }
};
const adresseSession = () => { try { const s = JSON.parse(lireLocal('vrm_session') || 'null'); return String((s && s.user && s.user.email) || ''); } catch (_) { return ''; } };

// ── La lecture de l'adresse (et sa relecture, page visible) ─────────────────
// (19 nov., lot emails-mail) Venue de l'ancien parcours (src/AdresseReception.jsx) : LA MÊME lecture, relue 30 s, page visible.
export function useAdresseVrm(headers) {
  const [d, setD] = useState(undefined);
  const [luA, setLuA] = useState(0);
  const [manuel, setManuel] = useState(false);
  const [maintenant, setMaintenant] = useState(Date.now());
  const auth = useRef(headers); auth.current = headers;
  const enCours = useRef(null);
  const appeler = useCallback(async (methode = 'GET', corps) => {
    enCours.current?.abort();
    const controle = new AbortController(); enCours.current = controle;
    try {
      const h = typeof auth.current === 'function' ? auth.current() : (auth.current || {});
      const r = await requeteJsonBornee(ROUTE_ADRESSE, { method: methode, cache: 'no-store', signal: controle.signal, headers: { ...h, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined });
      if (!r.ok || !r.json || r.json.ok !== true) return { ko: true, message: (r.json && r.json.message) || '' };
      setD(r.json); setMaintenant(Date.now()); setLuA(Date.now());
      return { ok: true };
    } catch (e) { return { ko: true, abandon: controle.signal.aborted }; }
    finally { if (enCours.current === controle) enCours.current = null; }
  }, []);
  const lire = useCallback(async (parLui = false) => {
    if (parLui) setManuel(true);
    const r = await appeler('GET');
    if (parLui) setManuel(false);
    if (r.ko && !r.abandon) setD((x) => (x === undefined ? null : x));
    return r;
  }, [appeler]);
  useEffect(() => {
    lire();
    const t = setInterval(() => { if (document.visibilityState === 'visible') lire(); else setMaintenant(Date.now()); }, 30000);
    const retourPage = () => { if (document.visibilityState === 'visible') lire(); };
    document.addEventListener('visibilitychange', retourPage);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', retourPage); enCours.current?.abort(); };
  }, [lire]);
  return { d, setD, lire, appeler, luA, manuel, maintenant, setMaintenant };
}

// Pas encore ouverte, vue du PROPRIÉTAIRE : ce qui manque (états de la route).
function MiseEnService({ m }) {
  const g = gestesMiseEnService(m);
  const MOT = { fait: tr('relier.mes.fait'), 'a-faire': tr('relier.mes.afaire'), 'a-verifier': tr('relier.mes.averifier') };
  return (
    <div className="vrm-ar-mes" data-mise-en-service="">
      <p className="vrm-pv-note">{tr('relier.mes.phrase')}</p>
      <ol className="vrm-ar-mes-liste">
        {g.map((x) => (
          <li key={x.id} data-geste={x.id} data-geste-etat={x.etat}>
            <span className="vrm-ar-mes-titre">{x.titre}</span>
            <span className="vrm-ar-mes-etat">{MOT[x.etat]}</span>
            <span className="vrm-ar-mes-detail">{x.detail}</span>
          </li>
        ))}
      </ol>
      <p className="vrm-pv-note">{tr('relier.mes.doc')} <code>{DOC_MISE_EN_SERVICE}</code></p>
    </div>
  );
}

async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); return true; } catch (_) { /* repli ci-dessous */ }
  try {
    const z = document.createElement('textarea'); z.value = texte; z.setAttribute('readonly', ''); z.style.position = 'fixed'; z.style.opacity = '0';
    document.body.appendChild(z); z.select(); const ok = document.execCommand('copy'); z.remove(); return ok;
  } catch (_) { return false; }
}

// Un bouton qui copie et le DIT (« Copiée ✓ »), 2 s ; sans presse-papiers : « Sélectionne-la ».
export function Copier({ texte, libelle, variante = 'teinte', attrs = null, onCopie }) {
  const [etat, setEtat] = useState('');
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <Bouton variante={variante} large attrs={{ ...(attrs || {}), 'data-copie': etat || undefined }}
      icone={<Glyphe nom={etat === 'ok' ? 'check' : 'copy'} taille={20}/>}
      onClick={async () => { const ok = await copier(texte); setEtat(ok ? 'ok' : 'ko'); if (ok && onCopie) onCopie(); clearTimeout(t.current); t.current = setTimeout(() => setEtat(''), 2200); }}>
      <span aria-live="polite">{etat === 'ok' ? tr('relier.copie') : etat === 'ko' ? tr('relier.copieKo') : libelle}</span>
    </Bouton>
  );
}

// (13 déc., lot tuto-boite ; 26 déc.) UNE RÈGLE PAR MOT : « Copier » le mot, puis cocher la règle posée (gardé sur CET appareil).
function MotsACopier() {
  const [fait, setFait] = useState('');
  const [faites, setFaites] = useState(() => reglesLues(lireLocal(CLE_REGLES)));
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const cocher = (m) => setFaites((l) => { const n = basculerRegle(l, m); ecrireLocal(CLE_REGLES, JSON.stringify(n)); return n; });
  return <div data-copier-mots="" data-regles-faites={faites.length}>
    <p className="n-relier-note" role="status">{tr('relier.regles.faites', { n: faites.length, total: REGLES_A_POSER.length })}</p>
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{REGLES_A_POSER.map((m) => (
      <li key={m} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 52, borderTop: '1px solid var(--n-trait)' }}>
        <label style={{ flex: 1, minWidth: 0, minHeight: 44, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
          <input type="checkbox" checked={faites.includes(m)} onChange={() => cocher(m)} data-regle={m} style={{ width: 20, height: 20, accentColor: 'var(--n-accent)' }}/><span translate="no">{m}</span></label>
        <button type="button" className="n-relier-mot" data-mot={m} data-copie={fait === m ? 'ok' : undefined} aria-label={tr('relier.mots.copier', { mot: m })}
          onClick={async () => { const ok = await copier(m); setFait(ok ? m : ''); clearTimeout(t.current); t.current = setTimeout(() => setFait(''), 2200); }}>
          <Glyphe nom={fait === m ? 'check' : 'copy'} taille={16}/><span>{tr(fait === m ? 'relier.copie' : 'relier.copier')}</span></button>
      </li>))}</ul>
    <p className="n-relier-note" data-regles-delai="">{tr('relier.regles.delai')}</p>
  </div>;
}

// Le bouton qui ouvre le tuto (13 déc.) : une rangée entière se touche, « Voir le tuto · 1 min, avec la voix ».
function LanceurTuto({ onOuvrir }) {
  return <button type="button" className="n-relier-tuto" onClick={onOuvrir} data-tuto-ouvrir="">
    <span className="n-relier-tuto-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" fill="currentColor"/></svg></span>
    <span className="n-relier-tuto-txt"><b>{tr('tuto.voir')}</b><span>{tr('tuto.duree')}</span></span>
    <Glyphe nom="chevron" taille={14}/>
  </button>;
}

// ── LA CAPTURE DESSINÉE ─────────────────────────────────────────────────────
// Une fenêtre neutre « exemple » : aucune vraie capture, aucun logo, aucune vraie adresse. La ligne à
// toucher est cerclée d'accent, une flèche de souris posée dessus (figée en mouvement réduit).
function Scene({ scene, nom }) {
  if (!scene) return null;
  const items = scene.items || [];
  const s = scene.surligne;
  const fleche = <svg className="n-relier-fleche" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 3l13 9-6 1.4L15.5 20l-2.7 1.2-3.4-6.6L5 18.5z" fill="var(--n-carte)" stroke="var(--n-encre)" strokeWidth="1.5" strokeLinejoin="round"/></svg>;
  let corps = null;
  if (scene.k === 'menu') {
    corps = <ul className="n-relier-sc-menu">{items.map((k, i) => <li key={k} data-surligne={i === s ? '1' : undefined}><span className="n-relier-sc-puce"/>{tr(k)}{i === s ? fleche : null}</li>)}</ul>;
  } else if (scene.k === 'champ') {
    corps = <div className="n-relier-sc-champ"><p className="n-relier-sc-lib">{tr(items[0])}</p>
      <div className="n-relier-sc-saisie" data-surligne="1"><span>{scene.mot || tr('relier.sc.tonAdresse')}</span><i className="n-relier-sc-curseur"/></div>
      <span className="n-relier-sc-btn">{tr(items[1])}{fleche}</span></div>;
  } else if (scene.k === 'code') {
    corps = <div className="n-relier-sc-champ"><p className="n-relier-sc-lib">{tr(items[0])}</p>
      <div className="n-relier-sc-cases" data-surligne="1">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i}/>)}</div>
      <span className="n-relier-sc-btn">{tr(items[1])}{fleche}</span></div>;
  } else if (scene.k === 'coche') {
    const choix = scene.sansBouton ? items : items.slice(0, -1);
    corps = <div className="n-relier-sc-champ"><ul className="n-relier-sc-coches">{choix.map((k, i) => <li key={k} data-coche={i === s ? '1' : '0'} data-surligne={i === s ? '1' : undefined}><span className="n-relier-sc-rond"/>{tr(k)}</li>)}</ul>
      {scene.sansBouton ? null : <span className="n-relier-sc-btn">{tr(items[items.length - 1])}{fleche}</span>}</div>;
  } else if (scene.k === 'regle') {
    corps = <div className="n-relier-sc-champ"><div className="n-relier-sc-regle"><span>{tr(items[0])}</span><span className="n-relier-sc-menu-d">{tr(items[1])}</span><span className="n-relier-sc-saisie" data-surligne="1">{scene.mot || MOT_VINTED}{fleche}</span></div></div>;
  }
  return (
    <figure className="n-relier-scene" data-scene={scene.k} aria-hidden="true">
      <div className="n-relier-fen">
        <div className="n-relier-fen-barre"><i/><i/><i/><span>{tr('relier.sc.exemple', { nom })}</span></div>
        <div className="n-relier-fen-corps">{corps}</div>
      </div>
    </figure>
  );
}

// ── LE CODE QUE SA MESSAGERIE ENVOIE À L'ADRESSE VRM (affiché tout seul) ────
function CodeEnDirect({ code, maintenant, luA }) {
  if (!code) {
    return <div className="n-relier-etat" data-code-etape="attente" role="status" aria-live="polite">
      <span className="n-relier-etat-ic" data-ton="attente" aria-hidden="true"><Glyphe nom="clock" taille={20}/></span>
      <span className="n-relier-etat-txt"><b>{tr('relier.code.attente')}</b>{luA ? <span>{tr('relier.verifieA', { heure: heure(luA) })}</span> : null}</span>
    </div>;
  }
  const nom = NOM_FOURNISSEUR[code.fournisseur] || tr('relier.taMessagerie');
  const lien = lienConfirmationSur(code);
  return (
    <section className="n-relier-code" data-code-transfert={code.fournisseur} data-code-etape="recu" aria-label={tr('relier.code.de', { nom, quand: ilYa(code.recuLe, maintenant) })}>
      <p className="n-relier-code-sur">{tr('relier.code.de', { nom, quand: ilYa(code.recuLe, maintenant) })}</p>
      {code.code ? <p className="n-relier-code-valeur" data-code-valeur={code.code} translate="no">{espaceCode(code.code)}</p> : null}
      {code.source ? <p className="n-relier-note">{tr('relier.code.pour', { source: code.source })}</p> : null}
      {code.code ? <Copier texte={code.code} libelle={tr('relier.code.copier')} attrs={{ 'data-copier-code': '' }}/> : null}
      {lien ? <a className="n-relier-lien" href={lien} target="_blank" rel="noopener noreferrer" data-lien-confirmation="">{tr('relier.code.confirmer', { nom })} ↗</a> : null}
    </section>
  );
}

// ══ LE PARCOURS ═══════════════════════════════════════════════════════════════
export default function RelierMaBoite({ headers, comptes = [], uid = '', onChoisir, boites = [], lireDernier, onRelie, onPret, onBoite, proprio = false }) {
  const { d, setD, lire, appeler, luA, manuel, maintenant, setMaintenant } = useAdresseVrm(headers);
  // Les réglages de l'adresse (19 nov. : un seul parcours, ceux de l'ancien vivent ICI), sur les MÊMES gestes de la
  // MÊME route : POST { geste: 'actif', actif } et POST { geste: 'remplacer' } — sur SON toucher seulement.
  const [envoi, setEnvoi] = useState('');
  const [retour, setRetour] = useState('');
  const pret = !!(d && d.pret);
  const adresse = pret ? String(d.adresse || '') : '';
  useEffect(() => { if (d !== undefined && onPret) onPret(d === null ? null : !!(d && d.pret)); }, [d, onPret]);

  const liste = Array.isArray(comptes) ? comptes : [];
  const c = liste.find((x) => x.uid === String(uid)) || null;
  const [relies, setRelies] = useState(() => new Set());
  const relie = !!(c && relies.has(c.uid));
  const noterRelie = useCallback((u) => { setRelies((s) => (s.has(u) ? s : new Set([...s, u]))); if (onRelie) onRelie(u); }, [onRelie]);

  // La messagerie : celle qu'il a choisie, sinon proposée (domaine du compte, puis SES adresses).
  const proposee = useMemo(() => messagerieGuideDe(c ? c.adresse : '') || messagerieProposee({ compteAdresse: c ? c.adresse : '', adresses: [d && d.code && d.code.source, ...boites, adresseSession()] }) || [...boites, adresseSession()].map(messagerieGuideDe).find(Boolean) || '', [c, d, boites]);
  const relaisApple = !!(c && messagerieDeDomaine(c.adresse) === 'relais-apple');
  const [messagerie, setMessagerie] = useState('');
  const [voulu, setVoulu] = useState('messagerie');
  const [voirAutres, setVoirAutres] = useState(false);
  const [tuto, setTuto] = useState(null);   // null fermé · n° du chapitre de départ
  const tutoVu = useRef(false); if (tuto != null) tutoVu.current = true;   // monté à sa 1re ouverture, gardé ensuite (la sortie se joue)
  const tutoMonte = tutoVu.current;
  const [essai, setEssai] = useState(null);
  const [prepare, setPrepare] = useState(() => nouveauCodeEssai());
  useEffect(() => {
    if (!adresse) return;
    const x = repriseGuide(lireLocal(CLE_REPRISE), adresse);
    if (x) { setMessagerie(x.messagerie); setVoulu(x.ecran); }
    const e = lireEssai(adresse); setEssai(e); if (e) setPrepare(e.code);
  }, [adresse]);
  // Un compte choisi ailleurs (« Relier la boîte de … ») : on repart de sa messagerie.
  const uidPrec = useRef(uid);
  useEffect(() => { if (uid && uid !== uidPrec.current) { setMessagerie(''); setVoulu('messagerie'); } uidPrec.current = uid; }, [uid]);

  const eEssai = etatEssai(d, essai, maintenant);
  const recu = eEssai.etat === 'recu' || relie;
  const fil = useMemo(() => filGuide(messagerie), [messagerie]);
  const i = ecranCourant({ fil, voulu, recu });
  const ecran = fil[i];
  const code = codeAMontrer(d, maintenant) ? d.code : null;

  const aller = useCallback((id, m = messagerie) => {
    setVoulu(id); setVoirAutres(false);
    if (adresse) ecrireLocal(CLE_REPRISE, JSON.stringify({ adresse, messagerie: m, ecran: id }));
    if (id === 'essai') lire();
    try { const n = document.querySelector('[data-relier-ma-boite]'); if (n && n.getBoundingClientRect().top < 0) n.scrollIntoView({ block: 'start' }); } catch (_) { /* rien */ }
  }, [adresse, messagerie, lire]);
  const choisirMessagerie = (m) => { setMessagerie(m); aller('adresse', m); };

  // En direct : relue toutes les 5 s pendant l'essai et pendant le pas du code (page visible), sans roue.
  const guette = !recu && (ecran.id === 'essai' || ecran.geste === 'code');
  useEffect(() => {
    if (!guette) return undefined;
    const t = setInterval(() => { if (document.visibilityState === 'visible') lire(); else setMaintenant(Date.now()); }, 5000);
    return () => clearInterval(t);
  }, [guette, lire, setMaintenant]);

  const lancerEssai = (cd) => {
    if (!adresse || (essai && essai.code === cd && eEssai.etat !== 'trop-long')) return;
    const x = { adresse, code: cd, depuis: Date.now() };
    setEssai(x); ecrireLocal(CLE_ESSAI, JSON.stringify(x)); setMaintenant(Date.now());
  };
  const recommencer = (vers = 'essai') => { const cd = nouveauCodeEssai(); setEssai(null); ecrireLocal(CLE_ESSAI, null); setPrepare(cd); setRelies(new Set()); aller(vers); };

  const basculer = async (actif) => {
    if (envoi || !d) return;
    const avant = d;
    setEnvoi('actif'); setRetour(''); setD({ ...d, actif });
    const r = await appeler('POST', { geste: 'actif', actif });
    if (r.ko) { setD(avant); setRetour(r.message || tr('relier.reglages.ko')); }
    setEnvoi('');
  };
  const remplacer = async () => {
    if (envoi) return;
    setEnvoi('remplacer'); setRetour('');
    const r = await appeler('POST', { geste: 'remplacer' });
    setEnvoi('');
    if (!r.ko) { setMessagerie(''); recommencer('adresse'); }
    setRetour(r.ko ? (r.message || tr('relier.reglages.ko')) : tr('relier.reglages.remplacee'));
  };
  const etat = d === undefined ? 'lecture' : d === null ? 'pas-su' : !d.pret ? 'pas-prete' : d.actif === false ? 'off' : 'active';
  const nomM = NOM_MESSAGERIE[messagerie] || tr('relier.taMessagerie');
  const { n, total } = compteEtapes(fil, i);
  const precedent = i > 0 && ecran.k !== 'recu' ? fil[i - 1] : null;
  const codeEssai = essai ? essai.code : prepare;
  const premiereEtape = ecran.k === 'messagerie-etape' && fil[i - 1] && fil[i - 1].k === 'adresse';
  const etapeCode = fil.find((x) => x.geste === 'code');

  // ── Ce que montre chaque écran ────────────────────────────────────────────
  let contenu = null, plein = null;
  if (pret && ecran.k === 'messagerie') {
    const tuiles = voirAutres ? AUTRES : TUILES;
    contenu = <>
      <h2 className="n-relier-titre">{tr(voirAutres ? 'relier.autres.titre' : 'relier.messagerie.titre')}</h2>
      <p className="n-relier-phrase">{tr(voirAutres ? 'relier.autres.phrase' : 'relier.messagerie.phrase')}</p>
      {relaisApple && !voirAutres ? <p className="n-relier-note" data-relais-apple="">{tr('relier.relaisApple')}</p> : null}
      <div className="n-relier-tuiles" role="radiogroup" aria-label={tr('relier.messagerie.titre')} data-choix-messagerie={voirAutres ? 'autres' : 'tuiles'}>
        {tuiles.map((id) => {
          const det = id === proposee || (id === 'autre' && AUTRES.includes(proposee));
          return <button key={id} type="button" role="radio" aria-checked={id === messagerie || (id === 'autre' && AUTRES.includes(messagerie)) ? 'true' : 'false'}
            className="n-relier-tuile" data-fournisseur={id} data-detectee={det ? '1' : undefined}
            onClick={() => (id === 'autre' ? setVoirAutres(true) : choisirMessagerie(id))}>
            <span className="n-relier-tuile-lettre" aria-hidden="true">{id === 'autre' || id === 'inconnue' ? '@' : (NOM_MESSAGERIE[id] || '?')[0]}</span>
            <span className="n-relier-tuile-nom">{id === 'autre' ? tr('relier.autre') : id === 'inconnue' ? tr('relier.inconnue') : NOM_MESSAGERIE[id]}</span>
            {det ? <span className="n-relier-tuile-det">{tr('relier.detectee')}</span> : <Glyphe nom="chevron" taille={14}/>}
          </button>;
        })}
      </div>
      {voirAutres ? <Bouton variante="texte" onClick={() => setVoirAutres(false)} attrs={{ 'data-relier-autres-retour': '' }}>{tr('relier.retour')}</Bouton> : null}
    </>;
  } else if (pret && ecran.k === 'adresse') {
    const [local, domaine] = [adresse.slice(0, adresse.indexOf('@')), adresse.slice(adresse.indexOf('@'))];
    contenu = <>
      <LanceurTuto onOuvrir={() => setTuto(0)}/>
      <h2 className="n-relier-titre">{tr('relier.adresse.titre')}</h2>
      <p className="n-relier-phrase">{(() => { const t = tr('relier.adresse.phrase', { nom: nomM }); return t.charAt(0).toLocaleUpperCase() + t.slice(1); })()}</p>
      <div className="n-relier-adresse-carte">
        <p className="n-relier-adresse" data-adresse-reception={adresse} translate="no"><span>{local}</span><wbr/><span className="n-relier-domaine">{domaine}</span></p>
        <Copier texte={adresse} libelle={tr('relier.copierAdresse')} attrs={{ 'data-copier-adresse': '' }}/>
      </div>
      {d.actif === false ? <p className="n-relier-note" data-adresse-off="">{tr('relier.adresse.off')}</p> : null}
      {liste.length ? <div className="n-relier-compte" data-bloc="comptes">
        <p className="n-relier-sous">{tr('relier.compte.titre')}</p>
        <div className="vrm-pv"><ChoixCompte comptes={liste} uid={c ? c.uid : ''} onChoisir={onChoisir}/></div>
        {c && c.adresse ? <p className="n-relier-note" data-relier-compte-adresse-ligne="">{tr('relier.compte.boite', { login: c.login })} <code className="vrm-sensible" data-relier-compte-adresse="">{c.adresse}</code></p> : null}
      </div> : null}
    </>;
    plein = <Bouton variante="plein" onClick={() => aller(fil[i + 1].id)} attrs={{ 'data-suivant': fil[i + 1].id }}>{tr('relier.suivant')}</Bouton>;
  } else if (pret && ecran.k === 'messagerie-etape') {
    const dernier = fil[i + 1] && fil[i + 1].k === 'essai';
    contenu = <>
      {ETAPES_MESSAGERIE[messagerie] ? <LanceurTuto onOuvrir={() => setTuto(Math.max(0, chapitresTuto(messagerie).findIndex((x) => x.id === ecran.id)))}/> : null}
      <h2 className="n-relier-titre" data-gm-titre="">{tr(ecran.cle + '.titre')}</h2>
      <p className="n-relier-chemin" data-gm-chemin="">{tr(ecran.cle + '.chemin')}</p>
      {premiereEtape ? <InfoMessagerie messagerie={messagerie} onGmail={messagerie.startsWith('gmail') ? null : () => choisirMessagerie('gmail')}/> : null}
      {ecran.geste === 'code' ? <CodeEnDirect code={code} maintenant={maintenant} luA={luA}/> : null}
      <Maquette maquette={ecran.maquette} messagerie={messagerie}/>
      <div className="n-relier-geste" data-geste={ecran.geste || 'aucun'}>
        {ecran.geste === 'ouvrir' && ecran.lien ? <a className="n-relier-ouvrir" href={ecran.lien} target="_blank" rel="noopener noreferrer" data-ouvrir-messagerie={messagerie}>
          <span>{tr('relier.ouvrir', { nom: nomM })}</span><Glyphe nom="link" taille={18}/></a> : null}
        {ecran.geste === 'copier' ? <Copier texte={adresse} libelle={tr('relier.copierAdresse')} attrs={{ 'data-copier-pas': ecran.id }}/> : null}
        {ecran.geste === 'filtre' ? <div className="n-relier-adresse-carte" data-relier-filtre="">
          <p className="n-relier-note" translate="no" style={{ overflowWrap: 'anywhere' }}>{FILTRE_VENTE}</p>
          <Copier texte={FILTRE_VENTE} libelle={tr('relier.copierFiltre')} attrs={{ 'data-copier-filtre': '' }}/>
        </div> : null}
        {ecran.geste === 'mots' ? <><Copier texte={adresse} libelle={tr('relier.copierAdresse')} attrs={{ 'data-copier-pas': ecran.id }}/><MotsACopier/></> : null}
        {ecran.variante ? <Bouton variante="texte" onClick={() => { const v = varianteDe(ecran); setMessagerie(v.messagerie); aller(v.ecran, v.messagerie); }} attrs={{ 'data-relier-variante': ecran.variante }}>{tr(ecran.variante === 'gmailtout' ? 'relier.variante.tout' : 'relier.variante.filtre')}</Bouton> : null}
        {ecran.geste === 'vinted' ? <Copier texte="vinted" libelle={tr('relier.copierVinted')} attrs={{ 'data-copier-vinted': '' }}/> : null}
      </div>
      <Avancement messagerie={messagerie} d={d} essaiRecu={eEssai.etat === 'recu'} ecran={ecran.geste === 'code' ? 'code' : ''}/>
    </>;
    plein = <Bouton variante="plein" onClick={() => aller(fil[i + 1].id)} attrs={{ 'data-suivant': fil[i + 1].id }}>{tr(dernier ? 'relier.cestFait' : 'relier.suivant')}</Bouton>;
  } else if (pret && ecran.k === 'essai') {
    const attente = eEssai.etat !== 'repos';
    contenu = <>
      <h2 className="n-relier-titre">{tr('relier.essai.titre')}</h2>
      <p className="n-relier-phrase">{tr('relier.essai.phrase')}</p>
      <div className="n-relier-adresse-carte" data-bloc="essai">
        <p className="n-relier-sous">{tr('relier.essai.objet')}</p>
        <p className="n-relier-objet" translate="no" data-essai-code={codeEssai}>{sujetEssai(codeEssai)}</p>
        <Copier texte={sujetEssai(codeEssai)} libelle={tr('relier.essai.copierObjet')} attrs={{ 'data-copier-objet': '' }} onCopie={() => lancerEssai(codeEssai)}/>
      </div>
      {attente ? <div className="n-relier-etat" data-essai-phrase="" data-essai-etat={eEssai.etat} role="status" aria-live="polite">
        <span className="n-relier-etat-ic" data-ton={eEssai.etat === 'trop-long' ? 'ambre' : 'attente'} aria-hidden="true">{manuel ? <span className="n-relier-roue"/> : <Glyphe nom="clock" taille={20}/>}</span>
        <span className="n-relier-etat-txt"><b>{tr(eEssai.etat === 'trop-long' ? 'relier.essai.long' : eEssai.etat === 'passu' ? 'relier.essai.passu' : 'relier.essai.attente')}</b>
          <span>{eEssai.etat === 'trop-long' ? tr('relier.essai.longPhrase') : luA ? tr('relier.verifieA', { heure: heure(luA) }) : ''}</span></span>
        <Bouton variante="texte" chargement={manuel} onClick={() => lire(true)} attrs={{ 'data-essai-verifier': '' }}>{tr('relier.essai.verifier')}</Bouton>
      </div> : null}
      {eEssai.etat === 'trop-long' ? <Bouton variante="texte" onClick={() => recommencer('essai')} attrs={{ 'data-essai-refaire': '' }}>{tr('relier.essai.nouveau')}</Bouton> : null}
      {c ? <div className="vrm-pv"><Verification key={c.uid} compte={c} lireDernier={lireDernier} onRelie={noterRelie}/></div> : null}
      <Avancement messagerie={messagerie} d={d} essaiRecu={eEssai.etat === 'recu'} ecran="essai"/>
    </>;
    // LE geste : écrire l'e-mail d'essai depuis SA messagerie (mailto) ; VRM guette l'arrivée.
    plein = <a className="n-bouton n-relier-plein-lien" data-n-variante="plein" href={lienEssai(adresse, codeEssai)} data-essai="" onClick={() => lancerEssai(codeEssai)}>
      <span className="n-bouton-libelle">{tr(attente ? 'relier.essai.renvoyer' : 'relier.essai.envoyer')}</span></a>;
  } else if (pret && ecran.k === 'recu') {
    contenu = <div className="n-relier-fini" data-bloc="recu" role="status" data-essai-recu={essai ? essai.code : ''}>
      <span className="n-relier-fini-rond" aria-hidden="true"><Glyphe nom="check" taille={34}/></span>
      <h2 className="n-relier-titre">{tr('relier.recu.titre')}</h2>
      <p className="n-relier-phrase">{relie && c ? tr('relier.recu.compte', { login: c.login }) : tr('relier.recu.phrase')}{eEssai.at ? ` · ${ilYa(eEssai.at, maintenant)}` : ''}</p>
      {(() => { const f = etatFiltre(d), k = parFiltre(messagerie) || !messagerie ? 'filtre' : 'transfert'; return <p className="n-relier-note" role="status" data-relier-filtre-etat={f}>{tr(`relier.${k}.${f}`)}</p>; })()}
      <div className="n-relier-fini-gestes">
        <Bouton variante="texte" onClick={() => recommencer('essai')} attrs={{ 'data-essai-refaire': '' }}>{tr('relier.recu.refaire')}</Bouton>
        <Bouton variante="texte" onClick={() => { setMessagerie(''); recommencer('messagerie'); }} attrs={{ 'data-relier-autre-boite': '' }}>{tr('relier.recu.autre')}</Bouton>
      </div>
      {c ? <div className="vrm-pv"><Verification key={c.uid} compte={c} lireDernier={lireDernier} onRelie={noterRelie}/></div> : null}
      <Avancement messagerie={messagerie} d={d} essaiRecu={eEssai.etat === 'recu' || recu} ecran="recu"/>
    </div>;
    plein = onBoite ? <Bouton variante="plein" onClick={onBoite} attrs={{ 'data-ouvrir-boite': '' }}>{tr('relier.recu.voir')}</Bouton> : null;
  }

  return (
    <div className="n-relier" data-relier-ma-boite="" data-parcours-adresse="" data-etat={etat} data-ecran={pret ? ecran.id : undefined} data-messagerie={messagerie || undefined}
      {...(c ? { 'data-relier-compte': c.uid } : {})}>
      {d === undefined ? <div className="n-relier-carte" role="status" aria-label={tr('relier.lecture')}><Attente forme="texte" n={3}/></div> : null}
      {d === null ? <div className="n-relier-carte" data-adresse-reception="pas-su"><Vide icone={<Glyphe nom="mail" taille={40}/>} phrase={tr('relier.passu')}
        action={<Bouton onClick={() => lire(true)} chargement={manuel}>{tr('commun.reessayer')}</Bouton>}/></div> : null}
      {d && !d.pret ? <div className="n-relier-carte" data-adresse-reception="pas-prete">
        <Vide icone={<Glyphe nom="mail" taille={40}/>} phrase={tr('relier.ferme.titre')} detail={tr('relier.ferme.phrase')}/>
        {d.proprio === true || proprio ? <div className="vrm-pv"><MiseEnService m={d.miseEnService}/></div> : null}
        {c ? <div className="vrm-pv"><Verification key={c.uid} compte={c} lireDernier={lireDernier} onRelie={noterRelie}/></div> : null}
      </div> : null}
      {pret ? <>
        {ecran.k !== 'messagerie' && ecran.k !== 'recu' ? <div className="n-relier-tete" data-relier-progression={`${n}/${total}`}>
          <span className="n-relier-etape">{tr('relier.etape', { n, total })}</span>
          <span className="n-relier-barre" aria-hidden="true"><i style={{ width: `${Math.round((n / total) * 100)}%` }}/></span>
        </div> : null}
        <section className="n-relier-carte n-relier-ecran" key={ecran.id} data-relier-ecran={ecran.id} aria-label={ecran.k === 'messagerie-etape' ? tr(ecran.cle + '.titre') : undefined}>
          {code && (etapeCode ? i < fil.indexOf(etapeCode) : ecran.k === 'messagerie-etape') ? <BandeauCode code={code} onAller={etapeCode && ecran.id !== etapeCode.id ? () => aller(etapeCode.id) : null}>
            {code.code ? <Copier texte={code.code} libelle={tr('relier.code.copier')} attrs={{ 'data-gm-copier-code': '' }}/> : null}</BandeauCode> : null}
          {contenu}
        </section>
        {(plein || precedent) ? <div className="n-relier-pied">
          {plein}
          {precedent ? <Bouton variante="texte" onClick={() => aller(precedent.id)} attrs={{ 'data-precedent': precedent.id }}>{tr('relier.retour')}</Bouton> : null}
        </div> : null}
        {tutoMonte ? <React.Suspense fallback={null}><TutoBoite ouverte={tuto != null} onFermer={() => setTuto(null)} messagerie={messagerie} adresse={adresse} depart={tuto || 0}/></React.Suspense> : null}
        <details className="n-relier-reglages" data-bloc="reglages-adresse">
          <summary>{tr('relier.reglages.titre')}</summary>
          <Groupe pied={d.actif === false ? tr('relier.reglages.offPied') : ''}>
            <Rangee titre={tr('relier.reglages.active')} interrupteur={{ actif: d.actif !== false, onChange: basculer, attrs: { 'data-interrupteur-adresse': d.actif === false ? '0' : '1', 'aria-label': tr('relier.reglages.active') } }} indisponible={!!envoi}/>
          </Groupe>
          <Bouton variante="destructif" large chargement={envoi === 'remplacer'} confirmation={tr('relier.reglages.remplacerConfirmer')} onClick={remplacer} attrs={{ 'data-remplacer': '' }}>{tr('relier.reglages.remplacer')}</Bouton>
          <p className="n-relier-note">{tr('relier.reglages.remplacerNote')}</p>
          {retour ? <p className="n-relier-note" role="status" data-retour="">{retour}</p> : null}
        </details>
      </> : null}
    </div>
  );
}

// Les étapes d'une messagerie, pour qui veut les compter (bancs).
export { ETAPES_MESSAGERIE };
