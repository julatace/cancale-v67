// ════════════════════════════════════════════════════════════════════════════
//  « VÉRIFIE TON E-MAIL » — L'ÉCRAN DU CODE (16 déc., onboarding)
//  Julien : « le code de confirmation… c'est horrible ; appuie-toi sur Apple ».
//  Une étape à part entière (plus une boîte dans le formulaire) : retour, l'enveloppe,
//  le titre, « Code envoyé à <adresse> · Modifier », huit cases (4 · 4 — 20 déc.), et c'est tout.
//  · (20 déc., codes-anti-robot) 5 codes faux de suite ⇒ le champ se verrouille, compte à
//    rebours et geste dit (« ou demande un nouveau code ») — src/auth/verrouCode.js. Confort :
//    la barrière contre un robot est chez Supabase (docs/passation/2026-12-20-codes-anti-robot.md).
//  · UN vrai champ (caché sous les cases) : `autocomplete="one-time-code"` — l'iPhone
//    propose le code de Mail au-dessus du clavier ; un collage remplit les six cases ;
//    l'effacement recule d'une case.
//  · Le 6e chiffre envoie seul : une petite roue à la place, aucun bouton.
//  · Code refusé : les cases tremblent (pas sous « réduire les animations »), leur
//    contour se renforce, la phrase en gras à l'encre — JAMAIS de rouge (CLAUDE.md §7 :
//    le rouge est au doublon de N°) ; « Renvoyer le code » passe au premier plan.
//  · « Rien reçu ? Renvoyer dans 0:28 » ; sous « Pourquoi ? » : les indésirables, le lien
//    de connexion, coller le lien de l'e-mail.
//  Jetons : src/natif/v3.css (`--n-v3-*`), src/natif/jetons.css (`--n-*`). Règle : ./regle.js.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { saisie, nombreCases, complet, validable, chiffresDe, minutesSecondes, LONGUEUR_CODE, LONGUEUR_MIN } from './regle.js';
import { useVerrouCode } from '../auth/useVerrouCode.js';
import './codeEmail.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

const Glyphe = ({ d, taille = 20, trait = 2 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

export default function CodeEmail({ email, resteAttente = 0, onValider, onRenvoyer, onLien, onColler, onRetour, onModifier, onDejaCompte = null, antiRobot = null, antiRobotPret = true }) {
  useLangue();
  const [code, setCode] = React.useState('');
  const [etat, setEtat] = React.useState('saisie');   // saisie · envoi · refuse · bon
  const [message, setMessage] = React.useState('');
  const [note, setNote] = React.useState('');         // « Nouveau code envoyé. »
  const [focus, setFocus] = React.useState(false);
  const [secousse, setSecousse] = React.useState(0);
  const [lien, setLien] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);  // un renvoi, un lien ou un collage en cours : un seul à la fois
  const enCours = React.useRef(false);
  const champ = React.useRef(null);
  const envoye = React.useRef('');
  const vivant = React.useRef(true);
  const verrou = useVerrouCode('email:' + String(email || ''));
  const pause = React.useRef(null);
  React.useEffect(() => () => { vivant.current = false; if (pause.current) clearTimeout(pause.current); }, []);
  React.useEffect(() => { const t = setTimeout(() => { try { champ.current && champ.current.focus({ preventScroll: true }); } catch (_) {} }, 250); return () => clearTimeout(t); }, []);

  // Le champ garde la main après un refus (la frappe suivante repart de la case 1) — la secousse remonte le bloc des cases.
  React.useEffect(() => { if (etat === 'refuse' || etat === 'saisie') { try { champ.current && document.activeElement !== champ.current && champ.current.focus({ preventScroll: true }); } catch (_) {} } }, [etat, secousse]);
  const valider = async (valeur) => {
    if (envoye.current === valeur || verrou.verrouille) return;
    envoye.current = valeur;
    setEtat('envoi'); setMessage(''); setNote('');
    let r = null;
    try { r = await onValider(valeur); } catch (_) { r = { ok: false, error: tr('auth.err.demande') }; }
    if (!vivant.current) return;
    if (r && r.ok) { verrou.reussite(); setEtat('bon'); return; }
    envoye.current = '';
    // Le verrou compte les codes REFUSÉS (pas une coupure réseau ni l'anti-robot) ; « trop de demandes » verrouille aussi.
    if (r && r.trop) verrou.trop(r.attente); else if (!(r && (r.reseau || r.captcha))) verrou.echec();
    setEtat('refuse'); setMessage((r && r.error) || tr('cx.lien.codeFaux')); setSecousse((n) => n + 1);
  };

  const changer = (brut) => {
    if (etat === 'envoi' || etat === 'bon' || verrou.verrouille) return;
    const v = saisie(code, brut, etat === 'refuse');
    if (etat === 'refuse' && v !== code) { setEtat('saisie'); setMessage(''); }
    setCode(v);
    // Le dernier chiffre (ou un code collé entier) envoie seul, une fois par valeur.
    if (pause.current) { clearTimeout(pause.current); pause.current = null; }
    const saut = v.length - chiffresDe(code).length > 1;
    if (complet(v) && (v.length === LONGUEUR_CODE || saut)) { valider(v); return; }
    // (31 déc., Julien : l'e-mail portait 6 chiffres, l'écran 8 cases, rien ne partait) Un code de 6 ou 7 chiffres arrivé
    //   d'un coup (remplissage de l'iPhone, « one-time-code ») part aussitôt ; tapé à la main, il part après une pause d'1,2 s
    //   sans nouveau chiffre — jamais pendant qu'on tape un code à 8.
    if (validable(v) && !complet(v)) {
      if (saut) { valider(v); return; }
      pause.current = setTimeout(() => { pause.current = null; if (vivant.current) valider(v); }, 1200);
    }
  };

  // Une demande à la fois (un double toucher n'envoie qu'un e-mail) ; un refus se dit comme une erreur (role="alert").
  const demande = async (fn) => {
    if (enCours.current) return null;
    enCours.current = true; setOccupe(true); setNote(''); if (etat !== 'refuse') setMessage('');
    let r = null; try { r = await fn(); } catch (_) { r = { ok: false, error: tr('auth.err.demande') }; }
    enCours.current = false; if (vivant.current) setOccupe(false);
    if (vivant.current && r && !r.ok && r.error) setMessage(r.error);
    return vivant.current ? r : null;
  };
  const renvoyer = async () => {
    if (resteAttente > 0 || etat === 'envoi' || !antiRobotPret) return;
    const r = await demande(onRenvoyer);
    if (r && r.ok) { verrou.nouveauCode(); setNote(tr('code.nouveau')); setCode(''); setEtat('saisie'); setMessage(''); envoye.current = ''; try { champ.current && champ.current.focus({ preventScroll: true }); } catch (_) {} }
  };
  const lienConnexion = async () => { if (!antiRobotPret) return; const r = await demande(onLien); if (r && r.ok) setNote(tr('auth.info.lienEnvoye')); };
  const coller = async () => { await demande(() => onColler(lien)); };

  const n = nombreCases(code);
  const cases = [];
  for (let i = 0; i < n; i++) {
    const c = code[i] || '';
    const active = focus && etat !== 'envoi' && etat !== 'bon' && (i === Math.min(code.length, n - 1)) && !(etat === 'refuse');
    cases.push(<span key={`case-${i}`} className="vrm-code-case" data-code-case={i} data-pleine={c ? '1' : '0'} data-active={active ? '1' : '0'}>{c}{active && !c ? <i className="vrm-code-curseur" aria-hidden="true"/> : null}</span>);
    if (n === LONGUEUR_CODE && i === LONGUEUR_CODE / 2 - 1) cases.push(<span key="tiret" className="vrm-code-tiret" aria-hidden="true"/>);
  }
  const envoi = etat === 'envoi' || etat === 'bon';
  // Un code plus court que LONGUEUR_CODE (l'ancien réglage de Supabase) : « Valider » ou Entrée.
  const aValider = !envoi && !verrou.verrouille && validable(code) && !complet(code) && etat !== 'refuse';

  return (
    <div className="vrm-code" data-code-email="" data-code-etat={etat}>
      <div className="vrm-code-haut">
        <button type="button" className="vrm-code-retour" onClick={onRetour} aria-label={tr('code.retour')} data-code-retour="">
          <Glyphe d={<path d="M15 5l-7 7 7 7"/>} taille={20} trait={2.2}/>
        </button>
      </div>
      <main className="vrm-code-corps">
        <span className="vrm-code-icone" aria-hidden="true"><Glyphe d={<><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></>} taille={30} trait={1.6}/></span>
        <h1 className="vrm-code-titre">{tr('code.titre')}</h1>
        <p className="vrm-code-sous">{tr('code.envoye')} <b data-code-adresse="">{email}</b> · <button type="button" className="vrm-code-lien" onClick={onModifier} data-code-modifier="">{tr('code.modifier')}</button></p>

        <label className="vrm-code-cases" data-code-cases="" data-erreur={etat === 'refuse' ? '1' : '0'} data-verrou={verrou.verrouille ? '1' : '0'} data-secousse={!secousse ? '0' : secousse % 2 ? 'a' : 'b'}>
          <input ref={champ} className="vrm-code-champ" data-code-champ="" value={code} onChange={(e) => changer(e.target.value)}
            onPaste={(e) => { const t = (e.clipboardData && e.clipboardData.getData('text')) || ''; const v = chiffresDe(t); if (v.length >= LONGUEUR_MIN) { e.preventDefault(); changer(v); if (!complet(v) && !verrou.verrouille) valider(v); } }}
            onKeyDown={(e) => { if (e.key === 'Enter' && aValider) { e.preventDefault(); valider(chiffresDe(code)); } }}
            onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
            inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={16} enterKeyHint="done"
            aria-label={tr('code.champ')} aria-invalid={etat === 'refuse' ? 'true' : undefined} aria-describedby={message || verrou.verrouille ? 'vrm-code-message' : undefined}
            readOnly={envoi || verrou.verrouille} spellCheck={false} autoCorrect="off" autoCapitalize="off"/>
          {cases}
        </label>
        {/* (18 déc.) L'e-mail porte le code ET un bouton : le bouton touché (ici ou ailleurs) ouvre VRM ; cet écran se connecte seul au retour. */}
        <p className="vrm-code-oulien" data-code-oulien="">{tr('code.ouLien')}</p>

        <div className="vrm-code-pied">
          {envoi ? <span className="vrm-code-roue" role="status" aria-label={tr('code.verification')} data-code-roue=""/> : null}
          {aValider ? <button type="button" className="vrm-code-lien" data-code-valider="" onClick={() => valider(chiffresDe(code))}>{tr('code.valider')}</button> : null}
          {!envoi && verrou.verrouille
            ? <p id="vrm-code-message" className="vrm-code-message" role="alert" data-code-message="" data-code-verrou={verrou.reste}>{tr('code.verrou', { t: minutesSecondes(verrou.reste) })}</p>
            : !envoi && message ? <p id="vrm-code-message" className="vrm-code-message" role="alert" data-code-message="">{message}{etat === 'refuse' && verrou.restants <= 2 ? <span data-code-restants={verrou.restants}> {tr('code.restants', { n: verrou.restants })}</span> : null}</p> : null}
          {!envoi ? (
            <p className="vrm-code-renvoi" data-code-renvoi={resteAttente > 0 ? 'attente' : 'pret'}>
              {tr('code.rienRecu')}{' '}
              {resteAttente > 0
                ? <span className="vrm-code-attente" data-code-attente={resteAttente}>{tr('code.renvoyerDans', { t: minutesSecondes(resteAttente) })}</span>
                : <button type="button" className="vrm-code-lien" data-code-renvoyer="" data-fort={etat === 'refuse' ? '1' : '0'} disabled={occupe || !antiRobotPret} onClick={renvoyer}>{tr('code.renvoyer')}</button>}
            </p>) : null}
          {/* (27 déc.) Adresse DÉJÀ inscrite : le service répond comme à une inscription (il ne dit jamais qui a un compte) et n'envoie
              rien. Sans cette porte, la personne attendait ici un code qui ne viendra pas. Dite à tous : rien n'est révélé. */}
          {!envoi && onDejaCompte ? <p className="vrm-code-renvoi"><button type="button" className="vrm-code-lien" data-code-deja-compte="" onClick={onDejaCompte}>{tr('auth.dejaCompte')}</button></p> : null}
          {!envoi && antiRobot ? <div className="vrm-code-antirobot" data-code-antirobot="">{antiRobot}</div> : null}
          {!envoi && note ? <p className="vrm-code-note" role="status" data-code-note="">{note}</p> : null}
          {!envoi ? (
            <details className="vrm-code-pourquoi" data-code-pourquoi="">
              <summary>{tr('code.pourquoi')}</summary>
              <p>{tr('code.spams')}</p>
              {onDejaCompte ? <p data-code-deja-inscrit="">{tr('code.dejaInscrit')}</p> : null}
              <p><button type="button" className="vrm-code-lien" data-code-lien-connexion="" disabled={resteAttente > 0 || occupe || !antiRobotPret} onClick={lienConnexion}>{tr('auth.lienConnexion')}</button></p>
              <p>{tr('auth.lienAide.1')}<i>{tr('auth.lienAide.2')}</i>{tr('auth.lienAide.3')}<b>{tr('auth.lienAide.4')}</b>{tr('auth.lienAide.5')}</p>
              <span className="vrm-code-coller">
                <input value={lien} onChange={(e) => setLien(e.target.value)} placeholder={tr('code.lienPlaceholder')} aria-label={tr('code.lienPlaceholder')} data-code-lien=""/>
                <button type="button" className="vrm-code-lien" disabled={!lien.trim() || occupe} data-code-lien-ok="" onClick={coller}>{tr('auth.lienAide.confirmer')}</button>
              </span>
            </details>) : null}
        </div>
      </main>
    </div>
  );
}
