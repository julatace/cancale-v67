// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { QrOrdinateur } from '../ConnexionQr.jsx';
import React from 'react';
import { contactEmail, CONTACT_A_VENIR } from '../contact.js';
import { captchaActif, etatCaptcha, abonnerCaptcha, monterWidget, MSG_CAPTCHA_ERREUR, msgCaptchaErreur } from '../captcha.js';
import { CLE_PARRAIN, CODE_PARRAIN_RE } from '../abonnement/etatAbonnement.js';
import { groupeEnAttente } from '../communaute/lienGroupe.js';
import { lireApercuParrain, codeParrainSaisi, etatCodeSaisi } from '../parrainage/parrainage.js';
import { codePartenaireGarde } from '../partenaires/lien.js';
import { langueNavigateur, LANGUES_COMPTE, langueDesMails } from '../langueCompte.js';
import { lazySur } from '../chargementSur.js';
import { tr, langueCourante, localeCourante, langueChoisie, choixLangueOuvert } from '../i18n/index.js';
import { CLE_PAYS, paysDevine, paysLu, paysOrdonnes, nomPays, valeurPays } from '../pays.js';   // (22 déc., international-22dec)
import { noterLienDemande } from '../lienEmail.js';
// (16 déc., securite-connexion) UNE règle du mot de passe (10 signes, lettres et chiffres, pas un des plus courants).
import { MDP_MIN, raisonMotDePasse, CLE_RAISON, REGLES_AFFICHEES } from '../auth/regleMotDePasse.js';
import { compteInconnuOtp } from '../auth/reponsesNeutres.js';
import { AUTH, AUTH_REDIRECT, AUTH_SETTINGS, AUTH_SETTINGS_ABONNES, AUTH_SETTINGS_ETAT, Bouton, BrandMark, C, CLOISONNE, DOCS_LEGAUX, Icon, MAIL_QUOTA, NAV, OAUTH_PROVIDERS, PARRAIN_DU_LIEN, PARTENAIRE_DU_LIEN, RECOVERY_PENDING, SCHEMA_MESURE, THEMES, VrmLogo, __lier, __lierConnexion, __lierRetourPerime, authCall, authSetPassword, authSignOut, avecRetour, delaiDemandeEmail, enTeteSession, etatMfa, loadAuthSettings, mapMailError, erreurAuthLisible, mfaLireFacteurs, mfaVerifierCodeParmi, oauthStart, nomFournisseurOAuth, oublierLierConnexion, providerEnabled, save, sessionFrom, sondeLectureSansCompte, texteDelaiEmail, totpNoms, useSecondesRestantes, writeSession } from '../App.jsx';

// ⟦← App.jsx #1⟧
// (11 nov., lot traduction) Les textes visibles passent par `tr()` (src/i18n/index.js) :
// `t` est pris partout dans ce fichier comme nom de variable, d'où l'alias `tr`.
import { estIphone } from '../aideInstallation.js';
import ChoixLangue from "../i18n/ChoixLangue.jsx";
import { Pourquoi } from '../natif/Actions.jsx';
import './connexion-encre.css';
import { traduireErreurOAuth } from '../auth/erreursOAuthTraduites.js';   // (18 déc. soir) la direction « Encre » de la page de connexion
// (16 déc., onboarding) « Vérifie ton e-mail » : l'étape du code, à part (chargée quand elle sert, ses textes avec elle).
const CodeEmail = lazySur(() => import('../codeEmail/CodeEmail.jsx'));
import { useVerrouCode } from '../auth/useVerrouCode.js';   // (20 déc., codes-anti-robot) 5 codes faux ⇒ le champ se verrouille (confort)
import { minutesSecondes } from '../codeEmail/regle.js';

// ⟦← App.jsx #2⟧   // (15 nov.) programme partenaire
const codeParrainGarde = () => { try { const c = String(localStorage.getItem(CLE_PARRAIN) || ''); return CODE_PARRAIN_RE.test(c) ? c : ''; } catch (_) { return ''; } };
// ⟦← App.jsx #3⟧

const authSignIn  = async (email, password) => {
  const r = await authCall('token?grant_type=password', { email: String(email).trim().toLowerCase(), password });
  if (!r.ok) {
    // (30 déc., revue onboarding) Réseau coupé ou anti-robot : des drapeaux PROPAGÉS (la connexion silencieuse réessaie, elle ne
    // s'arrête que sur un refus qui ne change pas : trop de demandes, identifiants refusés).
    if (r.reseau) return { ok: false, reseau: true, error: erreurAuthLisible(r.error) };
    if (r.captcha) return { ok: false, captcha: true, error: r.error };
    // « Email not confirmed » veut dire que le compte existe bel et bien : il
    // attend juste que le lien reçu par email soit cliqué. C'est une situation
    // qui se règle, pas une erreur de saisie — on le dit, et on propose de
    // renvoyer l'email plutôt que de laisser l'utilisateur devant un mur.
    if (/not confirmed/i.test(r.error)) return { ok: false, needsConfirm: true, error: tr('cx.in.nonConfirme') };
    if (r.status>=500) return {ok:false,error:tr('cx.in.indispo')};
    if (r.status===429) return {ok:false,trop:true,error:tr('cx.in.trop')};
    if (/invalid|credential/i.test(r.error)) return { ok: false, refuse: true, error: tr('cx.in.incorrect') };
    return { ok: false, error: erreurAuthLisible(r.error) };   // (7 déc., accueil-parfait) jamais l'anglais brut du serveur
  }
  // Un HTTP 200 ne suffit pas : ne jamais recharger vers une session vide.
  const j=r.json;
  if (!j || typeof j.access_token!=='string' || !j.access_token.trim()
      || typeof j.user?.id!=='string' || !j.user.id.trim()) {
    return {ok:false,error:tr('cx.in.pasConfirmee')};
  }
  writeSession(sessionFrom(j));
  return { ok: true };
};
// ── CONFIRMER EN COLLANT LE LIEN REÇU ─────────────────────────────────────
// Le lien du mail passe par Supabase, qui renvoie ensuite vers l'adresse
// configurée dans le projet (« Site URL »). Si elle est restée sur la valeur
// d'usine (http://localhost:3000), le navigateur affiche « impossible d'accéder
// au site » — et selon le moment où ça casse, le compte n'est même pas confirmé.
//
// Plutôt que de dépendre de ce réglage, on accepte que le lien soit COLLÉ ici :
// on en extrait le jeton et on fait nous-mêmes la vérification. Aucune
// redirection, donc rien à casser.
const authConfirmFromLink = async (raw, email) => {
  const txt = String(raw || '').trim();
  if (!txt) return { ok: false, error: tr('cx.lien.vide') };
  let q = null, typeFragment='';
  // (7 déc., fix-mails-cycle) Le code de l'e-mail s'écrit souvent « 123 456 » ou « 123-456 » : chiffres seuls d'abord.
  const chiffres = /^[\d\s-]+$/.test(txt) ? txt.replace(/\D/g, '') : '';
  // (16 déc., onboarding) 6 à 10 chiffres : la longueur du code se règle chez Supabase (6 par défaut).
  const estCode = /^\d{6,10}$/.test(chiffres);
  if (estCode) q = new URLSearchParams({ token: chiffres, type: 'signup' });  // le code de l'e-mail
  else {
    try { const u=new URL(txt);q=u.searchParams;typeFragment=new URLSearchParams(u.hash.slice(1)).get('type')||''; }
    catch (_) { const i = txt.indexOf('?'); if (i >= 0) q = new URLSearchParams(txt.slice(i + 1)); }
  }
  if (!q) return { ok: false, error: tr('cx.lien.niLienNiCode') };
  const type = q.get('type') || 'signup';
  if(type==='recovery'||typeFragment==='recovery')return{ok:false,recovery:true,error:tr('cx.lien.recuperation')};
  const hash = q.get('token_hash');
  const token = q.get('token');
  if (!hash && !token) return { ok: false, error: tr('cx.lien.sansJeton') };
  // ⚠️ PIÈGE : dans un lien d'email, le paramètre `token` contient DÉJÀ un jeton
  // haché — c'est la même chose qu'un `token_hash`. Si on l'envoie comme un code
  // à 6 chiffres (`{token, email}`), le serveur le hache une deuxième fois et le
  // rejette systématiquement. On ne prend ce format QUE pour un vrai code court
  // tapé à la main.
  const body = (!hash && /^\d{6,10}$/.test(String(token)))
    ? { type, token, email: String(email || '').trim().toLowerCase() }
    : { type, token_hash: hash || token };
  const r = await authCall('verify', body);
  // (20 déc., codes-anti-robot) « Trop de demandes » (429, la limite de vérifications par adresse IP de Supabase) :
  // l'écran du code se verrouille et décompte (src/auth/verrouCode.js), au lieu d'inviter à réessayer tout de suite.
  if (!r.ok && r.status === 429) return { ok: false, trop: true, attente: delaiDemandeEmail(r.error) || 0, error: tr('code.trop') };
  if (!r.ok && r.reseau) return { ok: false, reseau: true, error: erreurAuthLisible(r.error) };
  if (!r.ok) {
    // (16 déc., onboarding) Un CODE tapé faux n'est pas « un lien expiré » : on dit le code, et le geste (relire, ou renvoyer).
    if (/expired|invalid/i.test(r.error)) return { ok: false, error: tr(estCode ? 'cx.lien.codeFaux' : 'cx.lien.expire') };
    return { ok: false, error: erreurAuthLisible(r.error) };
  }
  const j=r.json;
  if (typeof j?.access_token==='string' && j.access_token.trim() && typeof j.user?.id==='string' && j.user.id.trim()) { writeSession(sessionFrom(j)); return {ok:true,connected:true}; }
  const u=j?.user||j;
  if (!j?.access_token && typeof u?.id==='string' && u.id.trim() && typeof u.email_confirmed_at==='string' && u.email_confirmed_at.trim()) return {ok:true,connected:false};
  return {ok:false,error:tr('cx.lien.pasVerifiee')};
};

// Renvoyer l'email de confirmation (le premier peut s'être perdu, ou avoir été
// bloqué par le quota du serveur d'envoi de test de Supabase).
const authResendConfirm = async (email) => {
  const r = await authCall(avecRetour('resend'), { type: 'signup', email: String(email).trim().toLowerCase() });
  if (!r.ok) return { ok: false, error: mapMailError(r.error), attente: delaiDemandeEmail(r.error) };
  noterLienDemande(localStorage);
  return { ok: true };
};

// LIEN DE CONNEXION PAR EMAIL (« magic link »). Utile quand le mot de passe est
// bon mais que le compte attend encore sa confirmation : ouvrir ce lien confirme
// l'adresse ET connecte, d'un coup. Comme le lien renvoie vers l'adresse
// configurée dans Supabase (souvent restée sur localhost), on le fait plutôt
// COLLER dans l'app, qui le vérifie elle-même.
const authMagicLink = async (email) => {
  const r = await authCall(avecRetour('otp'), { email: String(email).trim().toLowerCase(), create_user: false });
  // (16 déc., securite-connexion) « Signups not allowed for otp » = aucun compte à cette adresse : la réponse est
  // la MÊME qu'un envoi réussi, sinon ce bouton dirait à n'importe qui quelles adresses sont inscrites.
  if (!r.ok && !r.captcha && compteInconnuOtp(r)) return { ok: true };
  if (!r.ok) return { ok: false, error: mapMailError(r.error), attente: delaiDemandeEmail(r.error) };
  noterLienDemande(localStorage);
  return { ok: true };
};
// ⟦← App.jsx #4⟧
// (7 déc., fix-premiere-connexion) La langue des e-mails de compte = celle que l'écran AFFICHE (choisie dans le
// sélecteur, ou celle du téléphone parmi les cinq) ; `langueNavigateur` ne rendait que 'fr'/'en'.
// (23 déc., international-ebay) La règle `langueDesMails` : choix ouvert ⇒ la langue choisie / affichée ; choix fermé ⇒ celle du
// navigateur (le français affiché par la fermeture n'est pas SON choix : un Italien reçoit ses e-mails en italien).
const langueInscription = () => { let l = ''; try { l = langueCourante(); } catch (_) { l = ''; } let ch = null; try { ch = langueChoisie(); } catch (_) {} return langueDesMails({ ouvert: choixLangueOuvert(), choisie: ch, affichee: l }).langue; };
const authSignUp  = async (email, password, prenom, pays = null, majeur = false, codeTape = '') => {
  // (8 nov.) `data.langue` : la langue des e-mails de compte (modèles Supabase).
  // (11 nov., sécurité) Le lien de confirmation ne s'ouvrira QUE dans ce navigateur (src/lienEmail.js).
  noterLienDemande(localStorage);
  // (13 nov., lot 54) Le code de parrainage suit le COMPTE (`user_metadata.parrain`) : le lien de
  // confirmation ouvert sur un autre appareil ne le perd plus. Le serveur décide toujours tout.
  const parrain = codeParrainGarde();
  // (15 nov.) le code partenaire suit aussi le compte. (22 déc.) Le code TAPÉ (« Code créateur », la voie sans traceur)
  // passe avant celui gardé par le bandeau ; le serveur décide toujours tout.
  const tape = String(codeTape || '').trim().toUpperCase();
  const partenaire = (/^[A-Z0-9]{3,16}$/.test(tape) ? tape : '') || codePartenaireGarde(localStorage);
  // (25 nov.) « Montrer mon prénom à mon parrain », coché à l'inscription (décoché par défaut) : suit le compte.
  let montrerParrain = false; try { montrerParrain = !!parrain && localStorage.getItem('vrm_parrain_montrer') === '1'; } catch (_) {}
  // (26 déc.) Le groupe du lien d'invitation suit aussi le compte (inscription finie sur un autre appareil).
  const groupe = (groupeEnAttente({ stock: localStorage }) || {}).code || '';
  // (7 déc.) Le prénom tapé à l'inscription suit aussi le COMPTE (`user_metadata.prenom`) : le lien de confirmation
  // ouvert ailleurs, ou la première session qui repart propre, ne le perdent plus (repris par `adopterPrenomDuCompte`).
  const p = String(prenom || '').trim().slice(0, 24);
  const r = await authCall(avecRetour('signup'), { email: String(email).trim().toLowerCase(), password, data: { langue: langueInscription(), ...(majeur === true ? { majeur_declare: new Date().toISOString() } : {}), ...(paysLu(pays) ? { pays: paysLu(pays) } : {}), ...(p ? { prenom: p } : {}), ...(parrain ? { parrain } : {}), ...(montrerParrain ? { parrain_montrer: true } : {}), ...(partenaire ? { partenaire } : {}), ...(groupe ? { groupe } : {}) } });
  if (!r.ok) {
    if(r.captcha)return {ok:false,error:r.error};
    // On traduit les erreurs techniques de Supabase : « email rate limit
    // exceeded » ne veut rien dire pour quelqu'un qui essaie juste de créer un
    // compte, alors que la cause est précise et la solution simple.
    let msg = erreurAuthLisible(r.error);
    const attente = delaiDemandeEmail(r.error);
    if (attente) return { ok: false, error: texteDelaiEmail(attente), attente };
    if (/already registered/i.test(r.error)) msg = tr('cx.up.existe');
    else if (/rate limit/i.test(r.error)) msg = tr('cx.mail.quota');
    else if (/invalid/i.test(r.error) && /email/i.test(r.error)) msg = tr('cx.up.adresseRefusee');
    else if (/signups? not allowed|disabled/i.test(r.error)) msg = tr('cx.up.fermees');
    return { ok: false, incertain:r.status===0 || r.status>=500, error: r.status===0 || r.status>=500 ? tr('cx.up.incertain') : msg };
  }
  const j=r.json,uid=j?.user?.id||j?.id;
  if(typeof uid!=='string'||!uid.trim()||(j?.access_token&&(typeof j.access_token!=='string'||!j.access_token.trim()||typeof j.user?.id!=='string'||!j.user.id.trim())))return {ok:false,incertain:true,error:tr('cx.up.incomplete')};
  // Si la confirmation par email est activée côté Supabase, il n'y a pas encore
  // de jeton : le compte n'existe vraiment qu'une fois le lien cliqué.
  if (r.json && r.json.access_token) { writeSession(sessionFrom(r.json)); return { ok: true }; }
  return { ok: true, needsConfirm: true };
};
const authReset   = (email) => { noterLienDemande(localStorage); return authCall(avecRetour('recover', '/recuperation.html'), { email: String(email).trim().toLowerCase() }); };
// ⟦← App.jsx #5⟧
const etatAuthSettings=()=>({statut:AUTH_SETTINGS_ETAT,reglages:AUTH_SETTINGS});
const onAuthSettingsChange=fn=>{AUTH_SETTINGS_ABONNES.add(fn);return()=>AUTH_SETTINGS_ABONNES.delete(fn);};
// ⟦← App.jsx #6⟧
// La création de compte attend-elle un email de confirmation ? Si oui, on le
// dit AVANT que la personne tape son mot de passe.
const confirmRequired = () => !!(AUTH_SETTINGS && AUTH_SETTINGS.mailer_autoconfirm === false);
// ⟦← App.jsx #7⟧
// (22 déc., audit-legal — « les six pièges ») LA DÉCLARATION D'ÂGE, une seule forme : à l'inscription par e-mail ET
// avant d'ouvrir un compte neuf créé par Google / Discord (`PorteNouveauOAuth`). CGU art. 2 : réservé aux majeurs.
// Ce n'est pas une preuve : VRM ne demande ni date de naissance ni pièce (minimisation, RGPD art. 5).
function CaseMajeur({ coche, onChange, disabled }) {
  return (
    <label data-case-majeur={coche ? 'cochee' : 'vide'} style={{display:'flex',gap:10,alignItems:'center',minHeight:44,fontSize:14,color:C.text,margin:'2px 0 10px',cursor:disabled?'default':'pointer'}}>
      <input type="checkbox" checked={!!coche} disabled={disabled} onChange={(e)=>onChange(e.target.checked)} style={{width:20,height:20,flex:'0 0 auto',margin:0}}/>
      <span>{tr('auth.majeur.case')}</span>
    </label>
  );
}
function LiensLegaux() {
  return (
    <nav aria-label={tr('legal.documents')} style={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:'4px 14px',marginTop:16,fontSize:12}}>
      {DOCS_LEGAUX.map(([h,t]) => <a key={h} href={h} target="_blank" rel="noopener" style={{color:C.muted,textDecoration:'none'}}>{t}</a>)}
      {/* (23 déc., international-ebay) CGV, CGU… sont en français : hors du français, on le dit (traduit). */}
      {langueCourante() !== 'fr' ? <small data-legal-fait-foi="" style={{flexBasis:'100%',textAlign:'center',color:C.muted}}>{tr('legal.francaisFaitFoi')}</small> : null}
    </nav>
  );
}

// ── L'ÉCRAN DU CODE (double vérification) ─────────────────────────────────
// Monté par `App` À LA PLACE du cœur : rien n'est lu tant qu'il est là.
// `etatMfa` = 'verifier' : la session ne dit pas encore si un code est demandé
// (rangée avant cette fonction, ou arrivée par un lien email) — on demande à
// GoTrue. 'code' : on demande le code. Dans les deux cas, « pas su » (GoTrue
// injoignable) se DIT, avec « Réessayer » ; on ne déconnecte jamais tout seul.
// ── Compte créé par Discord/Google sans le savoir (30 octobre) ──────────────
// Julien avait relié Discord à son compte (pseudo seulement), puis « Se
// connecter avec Discord » a créé un SECOND compte VRM, vide. On le dit avant
// d'ouvrir l'app, et on propose de supprimer ce compte vide (la route « Supprimer
// mon compte », confirmée ici) pour pouvoir relier Discord au vrai compte.
function PorteNouveauOAuth({ fournisseur, email, onContinuer }) {
  const nom = nomFournisseurOAuth(fournisseur);
  const [etape, setEtape] = React.useState('choix');
  const [majeur, setMajeur] = React.useState(false);   // (22 déc.) un compte neuf par Google / Discord déclare aussi ses 18 ans
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  // Ce Discord est-il celui déjà affiché (vérifié) sur un AUTRE compte VRM ?
  // { email, pseudo } si oui · null sinon ou « pas su » (rien n'est dit).
  const [deja, setDeja] = React.useState(null);
  React.useEffect(() => {
    if (fournisseur !== 'discord') return;
    let fini = false;
    fetch('/api/compte?mode=discord-deja', { headers: { ...enTeteSession() } })
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (!fini && j && j.trouve === true && j.email) setDeja({ email: String(j.email), pseudo: String(j.pseudo || '') }); })
      .catch(() => {});
    return () => { fini = true; };
  }, [fournisseur]);
  const supprimer = async () => {
    setBusy(true); setErr('');
    try {
      // (9 nov.) La route de « Supprimer mon compte » : ce compte vient d'être ouvert par
      // Google/Discord (connexion de moins de 10 min), son clic ici est la confirmation.
      const r = await fetch('/api/compte?mode=supprimer', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ confirmation: 'SUPPRIMER' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j?.message || tr('oanv.errRate')); setBusy(false); return; }
      // (13 nov., lot 51) Un compte qui n'est PAS vide part dans 30 jours (le serveur décide) : la phrase du serveur, telle quelle.
      if (j && j.prevue) { setErr(j.message || tr('oanv.errPrevue')); setBusy(false); return; }
      setEtape('fait');
      setTimeout(() => { authSignOut(); }, 6000);
    } catch (_) { setErr(tr('oanv.errServeur')); setBusy(false); }
  };
  const boite = { maxWidth: 460, margin: '10vh auto 0', padding: 24, borderRadius: 14, background: C.card, color: C.text, border: `1px solid ${C.border}` };
  return <div data-porte-nouveau-oauth={etape} style={{ minHeight: '100vh', background: C.bg, padding: 16, boxSizing: 'border-box' }}>
    <div style={boite} role="dialog" aria-modal="true" aria-labelledby="vrm-nouveau-oauth-titre">
      {etape === 'choix' && <>
        <h1 id="vrm-nouveau-oauth-titre" style={{ fontSize: 20, margin: '0 0 10px' }}>{deja ? tr('oanv.titreDeja') : tr('oanv.titre')}</h1>
        {deja
          ? <p data-nouveau-oauth-deja={deja.email} style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 18px', color: C.muted }}>{deja.pseudo ? tr('oanv.dejaPseudo', { pseudo: deja.pseudo, email: deja.email }) : tr('oanv.dejaSans', { email: deja.email })}</p>
          : <p style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 18px', color: C.muted }}>{tr('oanv.nouveau', { nom })}</p>}
        <div style={{ display: 'grid', gap: 10 }}>
          {deja && <Bouton variante="primaire" plein  data-nouveau-oauth="existant" onClick={() => setEtape('confirmer')}>{tr('oanv.revenir')}</Bouton>}
          <CaseMajeur coche={majeur} onChange={setMajeur}/>
          <button type="button" className={`vrm-b ${deja ? 'vrm-b-discret' : 'vrm-b-primaire'} vrm-b-plein`} data-nouveau-oauth="continuer" disabled={!majeur} aria-disabled={!majeur} onClick={() => { if (majeur) onContinuer(); }}>{tr('oanv.oui')}</button>
          {!deja && <Bouton variante="secondaire" plein  data-nouveau-oauth="existant" onClick={() => setEtape('confirmer')}>{tr('oanv.deja')}</Bouton>}
        </div>
      </>}
      {etape === 'confirmer' && <>
        <h1 id="vrm-nouveau-oauth-titre" style={{ fontSize: 20, margin: '0 0 10px' }}>{tr('oanv.confTitre')}</h1>
        <p style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 6px', color: C.muted }}>{tr('oanv.confPhrase')}</p>
        <ol data-nouveau-oauth-etapes="" style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 18px', paddingLeft: 22, color: C.muted }}><li>{deja ? tr('oanv.pas1Email', { email: deja.email }) : tr('oanv.pas1')}</li><li>{tr('oanv.pas2', { nom })}</li></ol>
        {err && <p role="alert" style={{ fontSize: 13, color: C.warn || C.text, margin: '0 0 12px' }}>{err}</p>}
        <div style={{ display: 'grid', gap: 10 }}>
          {/* (30 déc., revue onboarding) Le geste IRRÉVERSIBLE est ici, confirmé, en variante destructive ; le choix d'avant dit
              seulement « Revenir à mon compte » (court) en plein. */}
          <Bouton variante="danger" plein  data-nouveau-oauth="supprimer" disabled={busy} onClick={supprimer}>{busy ? tr('oanv.suppression') : tr('oanv.supprimer')}</Bouton>
          <Bouton variante="discret" plein  onClick={() => setEtape('choix')} disabled={busy}>{tr('oanv.annuler')}</Bouton>
        </div>
      </>}
      {etape === 'fait' && <>
        <h1 id="vrm-nouveau-oauth-titre" style={{ fontSize: 20, margin: '0 0 10px' }}>{tr('oanv.faitTitre')}</h1>
        <p style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 6px', color: C.muted }}>{tr('oanv.faitPhrase')}</p>
        <ol style={{ fontSize: 15, lineHeight: 1.5, margin: '0 0 18px', paddingLeft: 22, color: C.muted }}><li>{tr('oanv.pas1')}</li><li>{tr('oanv.pas2', { nom })}</li></ol>
        <Bouton variante="primaire" plein  onClick={() => authSignOut()}>{tr('oanv.allerConnexion')}</Bouton>
      </>}
    </div>
  </div>;
}
function PorteMfa({ session }) {
  const etat = etatMfa(session);
  const [passu, setPassu] = React.useState(false);
  const [code, setCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [essai, setEssai] = React.useState(0);
  // (20 déc., codes-anti-robot) Le verrou du champ : 5 codes faux de suite ⇒ compte à rebours (30 s, 1 min, 2 min…).
  const verrou = useVerrouCode('mfa:' + String((session.user && session.user.id) || ''));
  // 'verifier' : relire les facteurs, puis ranger la réponse dans la session.
  React.useEffect(() => {
    if (etat !== 'verifier') return;
    let mort = false;
    setPassu(false);
    (async () => {
      const f = await mfaLireFacteurs();
      if (mort) return;
      if (!f) { setPassu(true); return; }
      const cur = AUTH.session;
      if (!cur || cur.access_token !== session.access_token) return;
      writeSession({ ...cur, totp: f.verifies.map((x) => String(x.id)), totpNoms: totpNoms(f.user) });
    })();
    return () => { mort = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etat, essai, session.access_token]);
  // « Pas su » : on réessaie aussi tout seul, toutes les 15 s (le bouton reste).
  React.useEffect(() => {
    if (etat !== 'verifier' || !passu) return;
    const t = setTimeout(() => setEssai((n) => n + 1), 15000);
    return () => clearTimeout(t);
  }, [etat, passu, essai]);
  const envoyer = async (e) => {
    e && e.preventDefault();
    if (busy || verrou.verrouille) return;
    setErr(''); setPassu(false);
    const ids = Array.isArray(session.totp) ? session.totp : [];
    if (!ids.length) { setEssai((n) => n + 1); return; }
    setBusy(true);
    // Le code de N'IMPORTE LEQUEL de ses appareils (22 octobre) : on ne lui
    // demande pas lequel, on les essaie tous (`mfaVerifierCodeParmi`).
    let r = await mfaVerifierCodeParmi(ids, code);
    // Liste périmée (un appareil retiré depuis un autre écran) : on relit les
    // facteurs chez GoTrue et on réessaie UNE fois avec le même code — sinon
    // un code juste serait refusé pour toujours.
    if (r.introuvable) {
      const f = await mfaLireFacteurs();
      if (!f) { setBusy(false); setPassu(true); return; }
      const cur = AUTH.session;
      const frais = f.verifies.map((x) => String(x.id));
      if (cur && cur.access_token === session.access_token) writeSession({ ...cur, totp: frais, totpNoms: totpNoms(f.user) });
      if (!frais.length) { setBusy(false); return; }   // plus aucun appareil : `etatMfa` laisse entrer
      r = await mfaVerifierCodeParmi(frais, code);
    }
    setBusy(false);
    if (r.ok) { verrou.reussite(); return; }            // la session passe en aal2 : `App` monte le cœur
    if (r.passu) { setPassu(true); return; }
    if (r.trop) verrou.trop(); else if (r.faux) verrou.echec();
    setErr(r.message || tr('cx.mfa.refuse')); setCode('');
  };
  // Les appareils enregistrés, nommés (la session les porte — `totpNoms`).
  const noms = (Array.isArray(session.totp) ? session.totp : []).map((id) => (session.totpNoms && session.totpNoms[id]) || '').filter(Boolean);
  const plusieurs = Array.isArray(session.totp) && session.totp.length > 1;
  const contact = contactEmail();
  const field = { width:'100%', boxSizing:'border-box', border:`1px solid ${C.border}`, borderRadius:12, padding:'13px 14px', fontSize:20, letterSpacing:6, textAlign:'center',
    background:C.card, color:C.text, outline:'none', fontFamily:'inherit', fontVariantNumeric:'tabular-nums' };
  const lien = { background:'none', border:'none', color:C.muted, fontSize:13, cursor:'pointer', fontFamily:'inherit', padding:'10px 4px', minHeight:44, textDecoration:'none' };
  return (
    // (30 déc., revue onboarding) La direction « Encre » de la page juste avant (connexion-encre.css) : champs posés sur la page, sans
    // carte, le plein en pilule de 52 px aux jetons `--n-v3-*` — on ne croit plus changer de site au moment de taper le code.
    <div className="vrm-cx" data-cx-direction="encre" data-cx-mode="mfa" data-porte-mfa={etat} data-mfa-passu={passu ? '1' : '0'}>
      <div className="vrm-cx-main" style={{paddingTop:'8vh'}}>
        <div className="vrm-cx-boite">
        <div style={{textAlign:'center',marginBottom:22}}><VrmLogo size={64} style={{margin:'0 auto',color:'var(--n-v3-encre)'}}/></div>
        <form className="vrm-cx-form" onSubmit={envoyer}>
          {etat === 'verifier' ? (<>
            <div style={{fontSize:17,fontWeight:700,color:C.text,letterSpacing:-0.4,marginBottom:6}}>{passu ? tr('cx.mfa.impossible') : tr('cx.mfa.enCours')}</div>
            <div style={{fontSize:13,color:C.muted,lineHeight:1.5}}>
              {passu
                ? tr('cx.mfa.muet')
                : tr('cx.mfa.regarde')}
            </div>
            {passu && <button type="button" data-mfa-reessayer="" data-auth-valider="" onClick={() => setEssai((n) => n + 1)} style={{marginTop:14,cursor:'pointer',fontFamily:'inherit'}}>{tr('commun.reessayer')}</button>}
          </>) : (<>
            <div style={{fontSize:17,fontWeight:700,color:C.text,letterSpacing:-0.4,marginBottom:4}}>{tr('cx.mfa.titre')}</div>
            <div data-mfa-appareils={Array.isArray(session.totp) ? session.totp.length : ''} style={{fontSize:13,color:C.muted,marginBottom:14,lineHeight:1.5}}>
              {tr('cx.mfa.activeSur', { compte: (session.user && session.user.email) || tr('cx.mfa.tonCompte') })} {plusieurs
                ? tr('cx.mfa.plusieurs', { appareils: noms.length ? ` (${noms.join(' · ')})` : '' })
                : tr('cx.mfa.un')}
            </div>
            <input data-mfa-code="" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={7} autoFocus placeholder="000000"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} style={field}
              readOnly={verrou.verrouille} aria-label={tr('bd.mfa.code')} aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'vrm-mfa-erreur' : undefined}/>
            {verrou.verrouille
              ? <div data-mfa-erreur="" data-mfa-verrou={verrou.reste} id="vrm-mfa-erreur" role="alert" style={{fontSize:13,color:C.text,fontWeight:600,marginTop:10,lineHeight:1.45}}>{tr('code.verrouMfa', { t: minutesSecondes(verrou.reste) })}</div>
              : err && <div data-mfa-erreur="" id="vrm-mfa-erreur" role="alert" style={{fontSize:13,color:C.danger,marginTop:10,lineHeight:1.45}}>{err}{verrou.restants <= 2 ? <span data-mfa-restants={verrou.restants}> {tr('code.restants', { n: verrou.restants })}</span> : null}</div>}
            {passu && <div data-mfa-injoignable="" style={{fontSize:13,color:C.text,background:`${C.warn}12`,border:`1px solid ${C.warn}44`,borderRadius:12,padding:'9px 11px',marginTop:10,lineHeight:1.45}}>{tr('cx.mfa.pasVerifie')}</div>}
            <button type="submit" data-mfa-valider="" data-auth-valider="" disabled={busy || code.length !== 6 || verrou.verrouille}
              style={{marginTop:12,cursor:busy||code.length!==6?'default':'pointer',fontFamily:'inherit'}}>
              {busy ? tr('cx.mfa.verification') : passu ? tr('commun.reessayer') : tr('cx.mfa.valider')}
            </button>
            <div data-mfa-perdu={plusieurs ? 'autre-appareil' : 'contact'} style={{fontSize:12,color:C.muted,marginTop:14,lineHeight:1.5,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
              {plusieurs
                ? <><b style={{color:C.text}}>{tr('cx.mfa.perduTitre')}</b> {tr('cx.mfa.perduTexte')}</>
                : <><b style={{color:C.text}}>{tr('cx.mfa.plusAccesTitre')}</b> {tr('cx.mfa.plusAccesTexte')} {contact
                  ? <a href={`mailto:${contact}`} style={{color:C.accentTexte,textDecoration:'none',display:'inline-flex',alignItems:'center',minHeight:44}}>{contact}</a>
                  : <span data-contact-absent="">{CONTACT_A_VENIR}</span>}.</>}
            </div>
          </>)}
        </form>
        <div style={{textAlign:'center',marginTop:8}}>
          <button type="button" data-mfa-deconnexion="" onClick={() => { authSignOut(); }} style={lien}>{tr('cx.mfa.deconnexion')}</button>
        </div>
        </div>
      </div>
    </div>
  );
}

// ── La vérification anti-robot de l'écran de connexion (src/captcha.js) ─────
// Rendue SEULEMENT quand une clé de site Turnstile est posée : sans clé, rien —
// ni widget, ni requête vers Cloudflare. Le widget se recharge sur « Réessayer ».
function useCaptcha() {
  const [e, setE] = React.useState(etatCaptcha);
  React.useEffect(() => abonnerCaptcha(setE), []);
  return e;
}
function CaptchaConnexion({ etat }) {
  const ref = React.useRef(null);
  const [essai, setEssai] = React.useState(0);
  React.useEffect(() => monterWidget(ref.current, { sombre: C === THEMES.dark }), [essai]);
  if (!captchaActif()) return null;
  return (
    <div data-captcha={etat.statut} style={{marginBottom:10}}>
      <div ref={ref} data-captcha-widget="" style={{minHeight:etat.statut==='erreur'?0:65}}/>
      {etat.statut === 'charge' && <div data-captcha-attente="" style={{fontSize:12,color:C.muted,lineHeight:1.45}}>{tr('auth.captcha.charge')}</div>}
      {etat.statut === 'interactif' && <div data-captcha-attente="" style={{fontSize:12,color:C.text,lineHeight:1.45}}>{tr('auth.captcha.interactif')}</div>}
      {etat.statut === 'erreur' && (
        <div data-captcha-erreur="" style={{fontSize:13,color:C.text,background:`${C.warn}12`,border:`1px solid ${C.warn}44`,borderRadius:12,padding:'9px 11px',lineHeight:1.45}}>
          {msgCaptchaErreur()}
          <div><button type="button" data-captcha-reessayer="" onClick={() => setEssai((n) => n + 1)}
            style={{marginTop:8,minHeight:46,border:`1px solid ${C.border}`,background:C.bg,color:C.text,borderRadius:12,padding:'0 14px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>{tr('commun.reessayer')}</button></div>
        </div>
      )}
    </div>
  );
}

function AuthScreen() {
  // Trois états : `undefined` = on sonde · `true` = la clé publique lit encore
  // · `false` = fermée · `null` = pas su. Une seule requête, en lecture seule
  // (§2.3 : une sonde n'écrit jamais dans sa base).
  const [ouverte, setOuverte] = React.useState(undefined);
  const [moyensConnexion,setMoyensConnexion]=React.useState(etatAuthSettings);
  React.useEffect(()=>{
    const actualiser=()=>setMoyensConnexion(etatAuthSettings());
    const off=onAuthSettingsChange(actualiser);actualiser();return off;
  },[]);
  React.useEffect(() => {
    let stop = false;
    (async () => { const v = await sondeLectureSansCompte(); if (!stop) setOuverte(v); })();
    return () => { stop = true; };
  }, []);
  // `?inscription` = le bouton « Créer mon compte » de la page d'accueil : on
  // ouvre directement le bon formulaire (un clic de plus pour s'inscrire, c'est
  // des inscriptions en moins).
  const [mode, setMode] = React.useState(() => (RECOVERY_PENDING || (AUTH_REDIRECT && AUTH_REDIRECT.recovery)) ? 'newpw'
    : ((/[?&]inscription(=|&|$)/.test(window.location.search || '') || PARRAIN_DU_LIEN || PARTENAIRE_DU_LIEN) ? 'up'
    // 5.328 : « Mot de passe oublié ? » dans la carte de l'extension.
    : /[?&]mot-de-passe-oublie(=|&|$)/.test(window.location.search || '') ? 'reset' : 'in')); // in · up · reset · newpw
  // (18 déc.) Arrivé par un lien de confirmation ouvert dans un autre navigateur : l'adresse du compte, déjà tapée.
  const [email, setEmail] = React.useState(() => (AUTH_REDIRECT && typeof AUTH_REDIRECT.email === 'string' && AUTH_REDIRECT.email) || '');
  // Le prénom demandé à l'inscription : il sert au bonjour de l'accueil, rien
  // d'autre. Rangé dans le même réglage synchronisé que le champ de Réglages
  // (§11) — un seul propriétaire, `vrm_prenom`.
  const [prenom, setPrenom] = React.useState('');
  // (22 déc.) « Code créateur » : facultatif, tapé à la main (marche sans aucun traceur).
  const [codeCreateur, setCodeCreateur] = React.useState(() => { try { return codePartenaireGarde(localStorage); } catch (_) { return ''; } });
  const [voirCode, setVoirCode] = React.useState(() => !!codeCreateur);
  // (22 déc., international-22dec) Le pays : deviné du navigateur pour PRÉ-REMPLIR, toujours montré, confirmé par l'envoi du formulaire.
  const [paysInscr, setPaysInscr] = React.useState(() => paysDevine());
  // (22 déc., audit-legal) « J'ai 18 ans ou plus » : une DÉCLARATION exigée pour créer un compte (CGU art. 2 : service
  // réservé aux majeurs). Pas une preuve d'âge ; décochée à chaque ouverture de l'écran.
  const [majeur, setMajeur] = React.useState(false);
  const [pw, setPw] = React.useState('');
  const [motDePasseVisible, setMotDePasseVisible] = React.useState(false);
  React.useEffect(()=>setMotDePasseVisible(false),[mode]);
  const [busy, setBusy] = React.useState(false);
  const [fournisseurEnCours,setFournisseurEnCours]=React.useState('');
  const demandeEnCours=React.useRef(false);
  const [err, setErr] = React.useState(() => traduireErreurOAuth((AUTH_REDIRECT && AUTH_REDIRECT.error) || ''));   // (30 déc.) dans la langue choisie
  const [info, setInfo] = React.useState(() => (AUTH_REDIRECT && AUTH_REDIRECT.info) || '');
  // (13 nov., lot 54) « Offert par <nom choisi> » : lu SANS session par le code du lien (le nom seul).
  // `undefined` en cours · `null` pas su (rien n'est dit) · { ouvert, connu, nom }.
  const [apercuParrain, setApercuParrain] = React.useState(undefined);
  // (22 déc., Julien : « à la création du compte, il faut mettre un code de parrainage ») Le code se TAPE
  // aussi à l'inscription (prérempli par le lien). Vérifié par la même lecture publique ; un code valide
  // (ou « pas su » : le serveur tranchera au rattachement) est rangé comme le lien (`CLE_PARRAIN`), donc
  // suit le compte (`user_metadata.parrain`) ; inconnu ou fermé ⇒ dit, rien rangé, l'inscription reste possible.
  const [codeParrain, setCodeParrain] = React.useState(() => codeParrainGarde());
  React.useEffect(() => {
    const c = codeParrain;
    if (!CODE_PARRAIN_RE.test(c)) { setApercuParrain(null); if (!c) { try { localStorage.removeItem(CLE_PARRAIN); } catch (_) {} } return; }
    setApercuParrain(undefined);
    let stop = false;
    const t = setTimeout(() => { lireApercuParrain(c).then((x) => {
      if (stop) return;
      setApercuParrain(x);
      try { if (x === null || (x.ouvert && x.connu)) localStorage.setItem(CLE_PARRAIN, c); else localStorage.removeItem(CLE_PARRAIN); } catch (_) {}
    }); }, 350);
    return () => { stop = true; clearTimeout(t); };
  }, [codeParrain]);
  const etatCodeParrain = etatCodeSaisi(codeParrain, apercuParrain);
  // (23 déc., parcours-inconnu D3) Le code ARRIVÉ PAR LE LIEN et reconnu se lit DANS la carte « Offert par … » (une ligne),
  // sans champ séparé : la carte + le champ poussaient « Créer mon compte » sous l'écran (900 px à 390 × 844).
  // « Changer » rouvre le champ ; un code TAPÉ ne se replie jamais pendant qu'on l'écrit.
  const codeDuLien = React.useRef(codeParrain).current;
  const [changerCode, setChangerCode] = React.useState(false);
  const codeDansCarte = mode==='up' && !changerCode && !!codeDuLien && codeParrain === codeDuLien && etatCodeParrain === 'ok';
  const [needConfirm, setNeedConfirm] = React.useState(false);   // compte créé, email pas encore confirmé
  // (10 déc., nouveau-vendeur) Le compte vient d'être créé ICI : le titre ne dit pas « Content de te revoir » à un inconnu.
  const [vientDeCreer, setVientDeCreer] = React.useState(false);
  const [confirmLink, setConfirmLink] = React.useState('');      // lien du mail, collé à la main
  const [resetEnvoye, setResetEnvoye] = React.useState('');      // (8 nov.) adresse à qui le lien vient de partir
  // 22 oct. : GoTrue a refusé un email redemandé trop tôt (« after N seconds »)
  // ⇒ les boutons qui envoient un email restent grisés jusqu'à `finAttente`, et
  // la phrase dit le temps qui reste. Une autre adresse tapée remet à zéro.
  const [finAttente, setFinAttente] = React.useState(0);
  const resteAttente = useSecondesRestantes(finAttente);
  // (16 déc., onboarding) L'attente du « Renvoyer le code » de l'étape du code (60 s après chaque envoi, comme Supabase).
  const [finRenvoi, setFinRenvoi] = React.useState(0);
  const resteRenvoi = useSecondesRestantes(finRenvoi);
  const enAttenteEmail = resteAttente > 0;
  const attendreEmail = (r) => { if (r && r.attente) { setFinAttente(Date.now() + r.attente * 1000); setErr(''); return true; } return false; };
  const captcha = useCaptcha();
  // Sans jeton anti-robot, les appels protégés ne partent pas : le bouton le DIT.
  const attendCaptcha = captchaActif() && mode !== 'newpw' && captcha.statut !== 'pret';

  // Retour « en arrière » depuis Google/Discord : le navigateur restaure la page
  // depuis son cache (bfcache) avec l'état React FIGÉ — `busy` reste à true et le
  // bouton « Se connecter » reste bloqué sur « ... ». `pageshow`+`persisted` est
  // le seul signal d'une restauration bfcache : on débloque le bouton.
  React.useEffect(() => {
    const onShow = (e) => { if (e && e.persisted) {demandeEnCours.current=false;setBusy(false);setFournisseurEnCours('');} };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const changerMode = (suivant) => {
    setVientDeCreer(false);
    if(busy||demandeEnCours.current)return;
    setMode(suivant);setErr('');setInfo('');setNeedConfirm(false);setConfirmLink('');
    // L'attente posée par NOTRE envoi réussi ne suit pas sur un autre écran (un refus de Supabase, lui, garde la sienne).
    if(resetEnvoye){setResetEnvoye('');setFinAttente(0);}
  };

  const oauth = async (p, intention) => {
    if(busy||demandeEnCours.current)return;
    demandeEnCours.current=true;setErr('');setInfo('');setBusy(true);setFournisseurEnCours(p);
    try {
      const r=await oauthStart(p, intention||(mode==='up'?'inscription':'connexion'));
      if (!r.ok) {demandeEnCours.current=false;setErr(r.error);setBusy(false);setFournisseurEnCours('');}
    } catch (_) {demandeEnCours.current=false;setErr(tr('auth.err.ouverture'));setBusy(false);setFournisseurEnCours('');}
    // Le verrou reste pris pendant le départ chez le fournisseur ; pageshow
    // le libère si l’utilisateur revient en arrière avec le cache du navigateur.
  };
  // 8 nov. (5.325) : arrivé de l'extension par « Continuer avec Google /
  // Discord » (`__lierConnexion`, posé au chargement si aucune session) : on
  // part chez le fournisseur sans second clic — seulement s'il est ACTIVÉ chez
  // Supabase (lu, jamais supposé). Pas activé ⇒ cet écran, et la phrase.
  // « Pas su » (lecture ratée) ⇒ la phrase, la demande reste : « Réessayer »
  // la relance. Une fois, puis oubliée (deux minutes au plus après l'arrivée).
  const [lierFournisseur] = React.useState(() => (__lierConnexion && mode === 'in' && Date.now() - __lierConnexion.at < 2 * 60000) ? __lierConnexion.fournisseur : '');
  const [lierFournisseurMot, setLierFournisseurMot] = React.useState('');
  React.useEffect(() => {
    if (!lierFournisseur || !__lierConnexion) return;
    const nom = nomFournisseurOAuth(lierFournisseur);
    if (moyensConnexion.statut === 'pret') {
      oublierLierConnexion();
      if (providerEnabled(lierFournisseur)) { setLierFournisseurMot(''); oauth(lierFournisseur); }
      else setLierFournisseurMot(tr('auth.lier.pasOuverte', { nom }));
    } else if (moyensConnexion.statut === 'erreur') setLierFournisseurMot(tr('auth.lier.pasVerifie', { nom }));
    else if (moyensConnexion.statut === 'initial') loadAuthSettings();
  }, [moyensConnexion.statut]);

  // (16 déc., onboarding) L'étape du code (src/codeEmail/CodeEmail.jsx) : chaque geste rend son résultat à l'écran,
  // qui tremble, dit, ou montre la roue. Un code bon ⇒ la session, l'app se recharge.
  const confirmerCode = async (valeur) => {
    const r = await authConfirmFromLink(valeur, email);
    if (!r.ok) { if (r.recovery) { setMode('reset'); setNeedConfirm(false); setConfirmLink(''); } return r; }
    if (r.connected) setTimeout(() => location.reload(), 400);
    else { setNeedConfirm(false); setInfo(tr('auth.info.adresseConfirmee')); }
    return r;
  };
  // (18 déc.) UN renvoi en vol à la fois, qu'il vienne du toucher ou de l'envoi automatique : un toucher pendant l'envoi
  // automatique attend le MÊME envoi (jamais deux e-mails, le second invaliderait le premier code).
  const renvoiEnVol = React.useRef(null);
  const renvoyerCode = () => renvoiEnVol.current || (renvoiEnVol.current = (async () => {
    const r = await authResendConfirm(email);
    if (!r.ok) { if (r.attente) { setFinRenvoi(Date.now() + r.attente * 1000); return null; } return r; }
    setFinRenvoi(Date.now() + 60 * 1000);   // Supabase refuse un nouvel e-mail avant 60 s : l'attente se voit, sans essai raté
    return r;
  })().finally(() => { renvoiEnVol.current = null; }));
  // (18 déc., inscription-connexion) LE LIEN TOUCHÉ AILLEURS CONNECTE ICI. Mesuré : un lien de confirmation ouvert dans
  // un autre navigateur (Mail de l'iPhone → Safari, alors que VRM est l'app de l'écran d'accueil ; ou sur un autre
  // appareil) confirme bien l'adresse chez Supabase, mais cette app restait sur « Vérifie ton e-mail », sans code à taper.
  // Ici, l'adresse et le mot de passe sont encore là (en mémoire, jamais rangés) : au RETOUR sur l'app (elle redevient
  // visible, reprend la main) et toutes les 30 s tant qu'elle est visible, on retente la connexion EN SILENCE. Adresse
  // confirmée ⇒ la session, l'app s'ouvre ; pas encore ⇒ rien n'est dit. Bornes : une tentative à la fois, 12 s au moins
  // entre deux, 30 au plus, jamais sans jeton anti-robot (la route est protégée), jamais un 429 répété (arrêt).
  const surveillance = React.useRef({ dernier: 0, n: 0, enCours: false, stop: false });
  React.useEffect(() => {
    if (!needConfirm || mode !== 'in' || !email.trim() || !pw) return undefined;
    const sv = surveillance.current; sv.stop = false;
    const essayer = async () => {
      if (sv.stop || sv.enCours || sv.n >= 30 || demandeEnCours.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (Date.now() - sv.dernier < 12000) return;
      // (30 déc., revue onboarding) Jamais le jeton d'une case cochée À LA MAIN : il sert à « Renvoyer » / « Lien de connexion ».
      if (captchaActif() && (etatCaptcha().statut !== 'pret' || etatCaptcha().vuInteractif)) return;
      sv.enCours = true; sv.dernier = Date.now(); sv.n++;
      let r = null; try { r = await authSignIn(email, pw); } catch (_) { r = null; }
      sv.enCours = false;
      if (sv.stop) return;
      if (r && r.ok) { sv.stop = true; setInfo(tr('code.confirmeConnexion')); setTimeout(() => location.reload(), 300); return; }
      // Trop de demandes, ou le mot de passe n'est plus le bon : on se tait et on arrête (le code et « Renvoyer » restent).
      if (r && !r.ok && (r.trop || r.refuse)) sv.stop = true;   // (30 déc.) jamais sur un réseau coupé ni un anti-robot
    };
    const auRetour = () => { if (document.visibilityState !== 'hidden') { sv.dernier = Math.min(sv.dernier, Date.now() - 12000); essayer(); } };
    document.addEventListener('visibilitychange', auRetour);
    window.addEventListener('focus', auRetour);
    window.addEventListener('pageshow', auRetour);
    const t = setInterval(() => { if (Date.now() - sv.dernier >= 30000) essayer(); }, 5000);
    sv.dernier = Date.now();   // pas tout de suite : l'e-mail vient de partir
    return () => { sv.stop = true; document.removeEventListener('visibilitychange', auRetour); window.removeEventListener('focus', auRetour); window.removeEventListener('pageshow', auRetour); clearInterval(t); };
  }, [needConfirm, mode, email, pw]);
  // (18 déc.) Arrivé sur « Vérifie ton e-mail » par la CONNEXION (compte jamais confirmé, l'e-mail d'inscription est
  // peut-être vieux, perdu ou expiré) : un code NEUF part tout seul, dès que l'anti-robot est prêt — l'écran dit
  // « Code envoyé à … », c'est vrai. Une fois par arrivée ; une attente imposée par Supabase se décompte sur « Renvoyer ».
  const [envoiAuto, setEnvoiAuto] = React.useState(false);
  React.useEffect(() => {
    if (!envoiAuto || !needConfirm) return;
    if (captchaActif() && captcha.statut !== 'pret') return;
    setEnvoiAuto(false);
    renvoyerCode().catch(() => {});
  }, [envoiAuto, needConfirm, captcha.statut]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lienConnexion = async () => {
    const r = await authMagicLink(email);
    if (!r.ok && r.attente) { setFinRenvoi(Date.now() + r.attente * 1000); return null; }
    if (r.ok) setFinRenvoi(Date.now() + 60 * 1000);
    return r;
  };

  const submit = async (e) => {
    e && e.preventDefault();
    if(busy||demandeEnCours.current)return;
    if (enAttenteEmail && (mode === 'up' || mode === 'reset')) return;
    setErr(''); setInfo('');
    if (mode !== 'newpw' && !email.trim()) { setErr(tr('auth.err.email')); return; }
    if (mode !== 'newpw' && !/^\S+@\S+\.\S{2,}$/.test(email.trim())) { setErr(tr('auth.err.emailForme')); return; }   // (1er janv. 2027) dit par VRM, dans SA langue (plus la bulle du navigateur)
    if (mode !== 'reset' && !pw) {setErr(tr('auth.err.motDePasse'));return;}
    // Un mot de passe qui protège une comptabilité mérite mieux que « 12345678 » (16 déc. : 10 signes, src/auth/regleMotDePasse.js).
    if (mode === 'up' && !majeur) { setErr(tr('auth.majeur.requis')); return; }
    if (mode === 'up' || mode === 'newpw') { const raison = raisonMotDePasse(pw, mode === 'up' ? email : ((AUTH.user && AUTH.user.email) || '')); if (raison) { setErr(tr(CLE_RAISON[raison], { n: MDP_MIN })); return; } }
    demandeEnCours.current=true;setBusy(true);
    try {
      if (mode === 'newpw') {
        const r = await authSetPassword(pw);
        if (!r.ok) setErr(r.error);
        else { setInfo(tr('auth.info.mdpEnregistre')); setTimeout(()=>location.reload(), 900); }
      } else if (mode === 'reset') {
        const rr = await authReset(email);
        if (rr && rr.captcha) { setErr(rr.error); return; }
        if (rr && !rr.ok && attendreEmail({ attente: delaiDemandeEmail(rr.error) })) return;
        if(!rr?.ok){setErr(tr('auth.err.envoiLien'));return;}
        // Réponse volontairement identique que le compte existe ou non : sinon
        // ce formulaire dirait à n'importe qui quels emails sont inscrits.
        // (8 nov.) La phrase dit le geste ; « Renvoyer » attend l'intervalle de
        // Supabase (60 s) sur le bouton lui-même.
        const adresse=String(email).trim().toLowerCase();
        setResetEnvoye(adresse);setFinAttente(Date.now()+60*1000);
        setInfo(tr('auth.info.emailEnvoye', { adresse }));
      } else if (mode === 'up') {
        // On l'écrit AVANT de partir : `save` range dans le navigateur et le
        // nuage suivra à la première synchro. Écrit seulement s'il l'a donné —
        // on n'invente pas un prénom vide (§5 : mieux vaut un blanc qu'un faux).
        // (7 déc.) Rangé TOUT DE SUITE (la sauvegarde différée de `save` est annulée quand la session arrive).
        try { if (prenom.trim()) { localStorage.setItem('vrm_prenom', JSON.stringify(prenom.trim())); save('vrm_prenom', prenom.trim()); } } catch (_) {}
        // (22 déc.) Le code tapé part avec le compte s'il est valide (ou pas su) ; inconnu, fermé, pas fini : rien.
        try { if (CODE_PARRAIN_RE.test(codeParrain) && !['inconnu', 'ferme'].includes(etatCodeParrain)) localStorage.setItem(CLE_PARRAIN, codeParrain); else localStorage.removeItem(CLE_PARRAIN); } catch (_) {}
        // (22 déc., international-22dec) Le pays CONFIRMÉ sur le formulaire : rangé tout de suite ici, et sur le compte
        // (`user_metadata.pays`, repris par `adopterPaysDuCompte` si le lien de confirmation s'ouvre ailleurs).
        try { const v = valeurPays(paysInscr, 'inscription'); if (v) { localStorage.setItem(CLE_PAYS, JSON.stringify(v)); save(CLE_PAYS, v); } } catch (_) {}
        const r = await authSignUp(email, pw, prenom, paysInscr, majeur, codeCreateur);
        if (!r.ok) { if(attendreEmail(r)){} else if(r.incertain){setMode('in');setInfo(r.error);}else setErr(r.error); }
        else if (r.needsConfirm) { setNeedConfirm(true); setVientDeCreer(true); setMode('in'); setInfo(''); setFinRenvoi(Date.now() + 60 * 1000); }
        else location.reload();
      } else {
        const r = await authSignIn(email, pw);
        if (!r.ok) { setErr(r.needsConfirm?'':r.error); setNeedConfirm(!!r.needsConfirm); if (r.needsConfirm) { setInfo(''); setEnvoiAuto(true); } }
        // Rechargement volontaire après connexion : l'app relit alors le cloud
        // du bon vendeur depuis un état propre. Sans ça, un composant déjà monté
        // pourrait garder en mémoire les données du vendeur précédent.
        else location.reload();
      }
    } catch (_) {setErr(tr('auth.err.demande'));}
    finally { demandeEnCours.current=false;setBusy(false); }
  };

  // 16 px : sous 16 px, Safari iPhone ZOOME la page au toucher d'un champ.
  const field = { width:'100%', boxSizing:'border-box', border:`1px solid ${C.border}`, borderRadius:12,
    padding:'0 14px', height:50, fontSize:17, background:C.card, color:C.text, outline:'none', fontFamily:'inherit' };

  // (16 déc., onboarding — Julien : « c'est horrible, appuie-toi sur Apple ») En attente de confirmation : l'étape du code,
  // plein écran, à la place du formulaire (plus une boîte dans la carte de connexion).
  if (needConfirm && mode === 'in') return (
    <React.Suspense fallback={<div className="vrm-code" data-code-email-charge=""/>}>
      <CodeEmail email={String(email).trim().toLowerCase()} resteAttente={Math.max(resteRenvoi, resteAttente)}
        onValider={confirmerCode} onColler={confirmerCode} onRenvoyer={renvoyerCode} onLien={lienConnexion}
        /* (16 déc.) « Renvoyer » et le lien de connexion sont des routes protégées (src/captcha.js) : le widget anti-robot
           vit AUSSI sur cette étape (sinon ils partent sans jeton et GoTrue les refuse), et ils attendent qu'il soit prêt. */
        antiRobot={captchaActif() ? <CaptchaConnexion etat={captcha}/> : null} antiRobotPret={!captchaActif() || captcha.statut === 'pret'}
        onDejaCompte={vientDeCreer ? () => { setNeedConfirm(false); setVientDeCreer(false); setErr(''); setInfo(''); } : null}
        onRetour={() => { setNeedConfirm(false); setVientDeCreer(false); setErr(''); setInfo(''); }}
        onModifier={() => { setNeedConfirm(false); setVientDeCreer(false); setErr(''); setInfo(''); setMode('up'); }}/>
    </React.Suspense>);

  // 21 oct. — « l'onglet connexion est nul » : un logo carré au milieu d'un
  // fond gris, sans dire où l'on est. Deux colonnes sur ordinateur (la marque
  // à gauche, sur l'ardoise de la page d'accueil ; le formulaire à droite),
  // un en-tête de marque sur téléphone. La logique ne change pas.
  return (
    // (18 déc. soir) La direction « Encre » (src/ecrans/connexion-encre.css) : une colonne, le logo, une phrase, UN plein.
    <div className="vrm-cx" data-espace="autres" data-connexion="" data-cx-direction="encre" data-cx-mode={mode} data-cx-avec-parrain={mode==='up' && apercuParrain && apercuParrain.ouvert && apercuParrain.connu ? '' : undefined}>
      <style>{`
.vrm-cx{min-height:100vh;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr;background:${C.bg}}
.vrm-cx-marque{position:relative;overflow:hidden;background:#1D1D1F;color:#F5F5F7;padding:calc(18px + env(safe-area-inset-top)) 20px 64px}
.vrm-cx-marque:before{content:none}
.vrm-cx-haut{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px}
.vrm-cx-logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:inherit}
.vrm-cx-logo img{width:36px;height:36px;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.12)}
.vrm-cx-logo b{font-size:20px;letter-spacing:-.04em;font-weight:700}
.vrm-cx-retour{display:inline-flex;align-items:center;min-height:44px;font-size:15px;color:#98989D;text-decoration:none;font-weight:400}
.vrm-cx-titre{position:relative;font-size:28px;line-height:1.15;letter-spacing:-.04em;font-weight:700;margin:22px 0 0}
.vrm-cx-titre span{display:block;color:#98989D}
.vrm-cx-points{display:none}
.vrm-cx-main{display:flex;justify-content:center;padding:0 16px 32px}
.vrm-cx-boite{width:100%;max-width:400px;margin-top:-44px;position:relative}
.vrm-cx-form{background:${C.card};border:0;border-radius:20px;padding:22px 20px;box-shadow:none}
.vrm-cx-form input:focus{border-color:${C.accent}!important;box-shadow:0 0 0 3px ${C.accent}26}
.vrm-cx-form button[type=submit]{min-height:50px;border-radius:999px!important;transition:transform 140ms cubic-bezier(0.23,1,0.32,1),opacity 140ms ease}
.vrm-cx-form button[type=submit]:active{transform:scale(.98)}
.vrm-cx-liens button{min-height:44px}
.vrm-cx-exemple{margin:14px 0 0;text-align:center}
.vrm-cx-exemple p{margin:0 0 8px;font-size:13px;line-height:1.45;color:${C.muted}}
.vrm-cx-exemple a{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:999px;border:0;background:rgba(118,118,128,${C.bg==='#000000'||C.bg==='#000'?'.24':'.12'});color:${C.text};font-size:15px;font-weight:600;text-decoration:none}
.vrm-cx-exemple a:focus-visible{outline:2px solid ${C.accent};outline-offset:3px}
.vrm-cx-oublie{border:0;background:transparent;color:${C.accentTexte||C.accent};padding:4px 0;font:inherit;font-size:13px;font-weight:600;min-height:44px;cursor:pointer}
.vrm-cx-aide-confirmation{margin-top:12px;border-top:1px solid ${C.border};padding-top:10px}
.vrm-cx-aide-confirmation summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:${C.accentTexte||C.accent}}
.vrm-cx-form button:disabled{cursor:default}
.vrm-cx-champ{display:block;margin-bottom:12px;font-size:13px;font-weight:600;color:${C.text}}
.vrm-cx-parrain{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.45;color:${C.text};background:${C.accent}0D;border:1px solid ${C.accent}40;border-radius:12px;padding:10px 12px;margin-bottom:14px}
.vrm-cx-parrain-ic{display:flex;flex:none;color:${C.accentTexte||C.accent};margin-top:1px}
.vrm-cx-parrain b{display:block;font-weight:600;overflow-wrap:anywhere}
.vrm-cx-parrain-texte{display:block;color:${C.muted};font-size:13px}
.vrm-cx-parrain-ligne{display:flex;flex-wrap:wrap;align-items:center;column-gap:8px}
.vrm-cx-parrain-ligne b{display:inline}
.vrm-cx-parrain-code{font-size:13px;font-weight:600;letter-spacing:.08em;color:${C.muted};font-variant-numeric:tabular-nums}
.vrm-cx-parrain-changer{margin:-12px 0 -12px auto;min-height:44px;padding:0 2px 0 8px;border:0;background:transparent;color:${C.accentTexte||C.accent};font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.vrm-cx-parrain-changer:focus-visible{outline:2px solid ${C.accent};outline-offset:2px}
.vrm-cx-parrain-montrer{display:flex;align-items:center;gap:8px;min-height:44px;margin-top:4px;font-size:14px;color:${C.text};cursor:pointer}
.vrm-cx-parrain-montrer input{width:20px;height:20px;margin:0;flex:none}
.vrm-cx-champ>span:first-child{display:block;margin-bottom:6px}
.vrm-cx-secret{position:relative;display:block}
.vrm-cx-secret button{position:absolute;right:4px;top:3px;min-height:44px;padding:0 10px;border:0;border-radius:6px;background:transparent;color:${C.accentTexte||C.accent};font-size:13px;font-weight:600;font-family:inherit;cursor:pointer}
.vrm-cx-form button:focus-visible,.vrm-cx-form a:focus-visible{outline:2px solid ${C.accent};outline-offset:3px}
.vrm-cx-regles{display:flex;flex-wrap:wrap;gap:5px 12px;margin:0 0 14px;padding:0;list-style:none;font-size:12px;line-height:1.5;color:${C.muted}}
.vrm-cx-regles [data-valide=true]{color:${C.accentTexte||C.accent}}
.vrm-cx-regles li:before{content:'○ ';font-weight:700}
.vrm-cx-regles [data-valide=true]:before{content:'✓ '}
.vrm-cx-form [role=status],.vrm-cx-form [role=alert]{overflow-wrap:anywhere}
@media (min-width:900px){
 .vrm-cx{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:1fr}
 .vrm-cx-marque{display:flex;flex-direction:column;padding:40px 56px}
 .vrm-cx-titre{font-size:clamp(34px,3vw,44px);margin-top:auto}
 .vrm-cx-points{display:grid;gap:14px;margin:28px 0 auto;padding:0;list-style:none;max-width:420px;position:relative}
 .vrm-cx-points li{display:grid;grid-template-columns:28px 1fr;gap:10px;font-size:15px;line-height:1.5;color:#98989D}
 .vrm-cx-points li b{color:#F5F5F7;font-weight:600}
 .vrm-cx-points i{width:28px;height:28px;border-radius:12px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;color:#F5F5F7}
 .vrm-cx-pied{position:relative;font-size:13px;color:#98989D}
 .vrm-cx-main{align-items:center;padding:40px}
 .vrm-cx-boite{margin-top:0}
}
/* 27 oct. — Julien : « une animation sur l'onglet de connexion ». Une aurore lente
   derrière la marque (trois halos sauge et pétrole qui dérivent, transform seul),
   des étiquettes qui flottent (décor, aria-hidden, aucun chiffre : rien
   d'inventé), puis l'entrée : titre, points et formulaire arrivent en cascade.
   Rien si « réduire les animations ». */
.vrm-cx-aurore{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.vrm-cx-aurore i{position:absolute;border-radius:50%;filter:blur(50px);will-change:transform}
.vrm-cx-aurore i:nth-child(1){width:62%;aspect-ratio:1;left:-18%;top:-22%;background:#16181D;opacity:.32;animation:vrmCxDerive1 19s ease-in-out infinite alternate}
.vrm-cx-aurore i:nth-child(2){width:48%;aspect-ratio:1;right:-14%;top:18%;background:#6E6E73;opacity:.26;animation:vrmCxDerive2 23s ease-in-out infinite alternate}
.vrm-cx-aurore i:nth-child(3){width:56%;aspect-ratio:1;left:22%;bottom:-30%;background:#2C2C2E;opacity:.6;animation:vrmCxDerive3 27s ease-in-out infinite alternate}
@keyframes vrmCxDerive1{to{transform:translate3d(18%,14%,0) scale(1.12)}}
@keyframes vrmCxDerive2{to{transform:translate3d(-22%,10%,0) scale(.9)}}
@keyframes vrmCxDerive3{to{transform:translate3d(-12%,-18%,0) scale(1.15)}}
.vrm-cx-etiquettes{display:none}
.vrm-cx-titre,.vrm-cx-titre span,.vrm-cx-points li,.vrm-cx-boite{animation:vrmCxEntre .62s cubic-bezier(.23,1,.32,1) both}
.vrm-cx-titre span{animation-delay:.09s}
.vrm-cx-points li:nth-child(1){animation-delay:.18s}
.vrm-cx-points li:nth-child(2){animation-delay:.26s}
.vrm-cx-points li:nth-child(3){animation-delay:.34s}
.vrm-cx-boite{animation-name:vrmCxMonte;animation-delay:.12s}
@keyframes vrmCxEntre{from{opacity:0;transform:translate3d(0,14px,0)}to{opacity:1;transform:none}}
@keyframes vrmCxMonte{from{opacity:0;transform:translate3d(0,18px,0) scale(.98)}to{opacity:1;transform:none}}
@media (min-width:1200px){
 .vrm-cx-etiquettes{display:block;position:absolute;inset:0;pointer-events:none}
 .vrm-cx-etiquettes span{position:absolute;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;font-size:13px;font-weight:600;color:#F5F5F7;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:vrmCxFlotte 7s ease-in-out infinite alternate,vrmCxEntre .7s cubic-bezier(.23,1,.32,1) both}
 .vrm-cx-etiquettes span:before{content:"";width:7px;height:7px;border-radius:50%;background:#F5F5F7;box-shadow:0 0 0 4px rgba(245,245,247,.14)}
 .vrm-cx-etiquettes span:nth-child(1){right:8%;top:13%;animation-delay:0s,.45s}
 .vrm-cx-etiquettes span:nth-child(2){right:36%;top:17%;animation-duration:8.5s,.7s;animation-delay:-2s,.55s}
 .vrm-cx-etiquettes span:nth-child(3){right:8%;bottom:22%;animation-duration:9s,.7s;animation-delay:-4s,.65s}
 .vrm-cx-etiquettes span:nth-child(4){right:32%;bottom:12%;animation-duration:7.8s,.7s;animation-delay:-1s,.75s}
}
@keyframes vrmCxFlotte{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,-12px,0)}}
@media (prefers-reduced-motion:reduce){
 .vrm-cx-form button[type=submit]{transition:none}
 .vrm-cx-aurore i,.vrm-cx-etiquettes span,.vrm-cx-titre,.vrm-cx-titre span,.vrm-cx-points li,.vrm-cx-boite{animation:none}
}
`}</style>
      <aside className="vrm-cx-marque">
        <div className="vrm-cx-aurore" aria-hidden="true" data-cx-aurore=""><i/><i/><i/></div>
        <div className="vrm-cx-etiquettes" aria-hidden="true"><span>{tr('auth.deco.colis')}</span><span>{tr('auth.deco.bordereau')}</span><span>{tr('auth.deco.vendu')}</span><span>{tr('auth.deco.retiree')}</span></div>
        {/* (15 nov., lot site-public) Sur un grand écran, l'app elle-même à côté de la phrase : la capture de Ma journée
            de la page d'accueil (mode exemple, au registre public/accueil/captures.json), dite « données d'exemple ». */}
        <figure className="vrm-cx-apercu" data-cx-apercu="">
          <span><picture><source srcSet="/accueil/journee-sombre.webp" media="(prefers-color-scheme: dark)" type="image/webp"/><img src="/accueil/journee-clair.webp" alt="" width="780" height="1688" loading="lazy" decoding="async"/></picture></span>
          <figcaption>{tr('accueil.capture.legende')}</figcaption>
        </figure>
        <div className="vrm-cx-haut">
          <a href="/" className="vrm-cx-logo" aria-label={tr('auth.logoAccueil')}>
            <VrmLogo size={44}/>
          </a>
          {/* Retour vers la page d'accueil publique (main.jsx l'affiche à qui n'a
              pas de session) : sans lui, l'écran de connexion est un cul-de-sac. */}
          <a href="/" data-retour-accueil="" className="vrm-cx-retour">← {tr('auth.decouvrir')}</a>
        </div>
        <h1 className="vrm-cx-titre" data-cx-titre={vientDeCreer && mode==='in' ? 'presque' : mode}>{vientDeCreer && mode==='in' ? <>{tr('auth.marque.presque')}<span>{tr('auth.marque.confirme')}</span></> : mode==='up' ? <>{tr('auth.marque.bienvenue')}<span>{tr('auth.marque.espace')}</span></> : <>{tr('auth.marque.revoir')}<span>{tr('auth.marque.attend')}</span></>}</h1>
        <ul className="vrm-cx-points">
          <li><i>1</i><span><b>{tr('auth.point1.titre')}</b>{tr('auth.point1.texte')}</span></li>
          <li><i>2</i><span><b>{tr('auth.point2.titre')}</b>{tr('auth.point2.texte')}</span></li>
          <li><i>3</i><span><b>{tr('auth.point3.titre')}</b>{tr('auth.point3.texte')}</span></li>
        </ul>
        <div className="vrm-cx-pied vrm-cx-points">{tr('auth.pied')}</div>
      </aside>
      <main className="vrm-cx-main">
      <div className="vrm-cx-boite">
        <form onSubmit={submit} noValidate className="vrm-cx-form" aria-busy={busy} aria-labelledby="vrm-cx-titre-formulaire">
          <h2 id="vrm-cx-titre-formulaire" style={{fontSize:20,fontWeight:700,color:C.text,letterSpacing:-0.4,margin:'0 0 4px'}}>
            {mode==='up' ? tr('auth.titre.up') : mode==='reset' ? tr('auth.titre.reset') : mode==='newpw' ? tr('auth.titre.newpw') : tr('auth.titre.in')}
          </h2>
          <div style={{fontSize:15,color:C.muted,marginBottom:mode==='in'?14:18,lineHeight:1.5}}>
            {/* ⚠️ Ne PAS promettre l'isolation tant que la base ne la fait pas :
                sans la colonne `owner` (§12), un compte créé ici tombe dans les
                MÊMES données que le vendeur existant. Le dire avant, pas après. */}
            {/* (2 nov.) « Pas su » ne vaut pas « non » (§5) : la sonde de schéma
                qui n'a pas répondu (réseau, base lente) ne fait plus dire à une
                personne qui s'inscrit que ses données seront partagées — seul un
                « colonne absente » MESURÉ (400) le dit ; sinon, rien. */}
            {/* (18 déc. soir, revue des planches) Une phrase de 8 mots au plus ; le détail sous « Pourquoi ? » (§7). */}
            {mode==='up' ? (CLOISONNE
              ? <>{tr('auth.sous.cloisonne')}<Pourquoi attrs={{ 'data-cx-pourquoi': 'cloisonne' }}>{tr('auth.sous.cloisonne.pourquoi')}</Pourquoi></>
              : SCHEMA_MESURE ? tr('auth.sous.pasCloisonne') : null)
             : mode==='reset' ? tr('auth.sous.reset')
             : mode==='newpw' ? tr('auth.sous.newpw')
             : null /* « Ta boutique t'attend » est déjà dit au-dessus (§7) */}
          </div>
          {/* (13 nov., lot 54) Arrivé par un lien de parrainage : « Offert par <nom choisi> » — le nom que
              le parrain a CHOISI (jamais son pseudo Vinted), sinon « un vendeur VRM ». Programme fermé,
              code inconnu ou pas su : rien n'est promis. */}
          {(mode==='up'||mode==='in') && apercuParrain && apercuParrain.ouvert && apercuParrain.connu && (
            <div role="note" data-parrain-offert={apercuParrain.nom||''} className="vrm-cx-parrain">
              <span className="vrm-cx-parrain-ic" aria-hidden="true"><Icon name="cadeau" size={20}/></span>
              <span><span className="vrm-cx-parrain-ligne"><b>{apercuParrain.nom ? tr('auth.parrain.offertPar', { nom: apercuParrain.nom }) : tr('auth.parrain.offertVendeur')}</b>
                {codeDansCarte && <><span className="vrm-cx-parrain-code" data-parrain-code={codeParrain} aria-label={tr('auth.parrain.codeCarte', { code: codeParrain })}>{codeParrain}</span>
                  <button type="button" className="vrm-cx-parrain-changer" data-parrain-changer="" disabled={busy} onClick={()=>{ setChangerCode(true); setTimeout(()=>{ try { document.querySelector('[data-cx-code-parrain] input')?.focus(); } catch (_) {} }, 0); }}>{tr('auth.parrain.changer')}</button></>}</span>
                <span className="vrm-cx-parrain-texte">{mode==='up' ? tr('auth.parrain.texte') : tr('auth.parrain.texteConnexion')}</span>
                {/* (26 déc.) Venu par le lien d'un GROUPE : dit avant de s'inscrire, son créateur touche une commission. */}
                {(groupeEnAttente({ stock: localStorage }) || {}).parraine ? <span className="vrm-cx-parrain-texte" data-parrain-groupe="">{tr('rc.cx.groupe')}</span> : null}
                {/* (25 nov.) Le filleul CHOISIT de montrer son prénom à son parrain — décoché par défaut. */}
                {mode==='up' && <label className="vrm-cx-parrain-montrer"><input type="checkbox" data-parrain-montrer="" defaultChecked={(() => { try { return localStorage.getItem('vrm_parrain_montrer') === '1'; } catch (_) { return false; } })()}
                  onChange={(e) => { try { if (e.target.checked) localStorage.setItem('vrm_parrain_montrer', '1'); else localStorage.removeItem('vrm_parrain_montrer'); } catch (_) {} }}/><span>{tr('auth.parrain.montrer')}</span></label>}</span>
            </div>
          )}
          {/* 11 octobre : on arrive ici depuis « Se connecter » dans l'extension.
              UNE connexion pour les deux : l'app connecte l'extension juste après. */}
          {__lier && (mode==='in' || mode==='up') && (
            <div data-lier-connexion="" style={{fontSize:13,color:C.text,background:`${C.accent}12`,border:`1px solid ${C.accent}55`,borderRadius:12,padding:'8px 10px',marginBottom:14,lineHeight:1.45}}>
              {tr('auth.lier.extension', { navigateur: NAV.de })}
            </div>
          )}
          {/* (11 nov., lot DJ6) « Continuer avec Discord » sans compte VRM : rien n'a été créé (annulé par le serveur). */}
          {AUTH_REDIRECT?.sansCompteFournisseur && mode==='in' && (()=>{ const p=AUTH_REDIRECT.sansCompteFournisseur, nom=nomFournisseurOAuth(p); return <div role="alert" data-sans-compte={p} style={{fontSize:15,color:C.text,border:`1px solid ${C.warn}66`,background:`${C.warn}10`,borderRadius:12,padding:'10px 12px',marginBottom:14,lineHeight:1.45}}>
            <div style={{fontWeight:600}}>{tr('auth.sansCompte.titre', { nom })}</div>
            <div style={{color:C.muted,marginTop:2}}>{tr('auth.sansCompte.texte', { nom })}</div>
            {providerEnabled(p) && <button type="button" data-sans-compte-creer={p} disabled={busy} onClick={()=>oauth(p,'inscription')} style={{display:'block',minHeight:44,padding:'8px 0 0',border:0,background:'transparent',color:C.accentTexte,font:'inherit',fontWeight:600,cursor:busy?'default':'pointer'}}>{tr('auth.sansCompte.creer', { nom })}</button>}
          </div>; })()}
          {lierFournisseurMot && (mode==='in' || mode==='up') && <div role="status" data-lier-fournisseur-mot={lierFournisseur} style={{fontSize:13,color:C.text,border:`1px solid ${C.border}`,borderRadius:12,padding:'8px 10px',marginBottom:14,lineHeight:1.45}}>{lierFournisseurMot}</div>}
          {__lierRetourPerime && (mode==='in' || mode==='up') && <div role="status" data-lier-retour-perime="" style={{fontSize:13,color:C.text,border:`1px solid ${C.border}`,borderRadius:12,padding:'8px 10px',marginBottom:14,lineHeight:1.45}}><div>{tr('auth.perime.1')}</div><div>{tr('auth.perime.2')}</div></div>}

          {(mode==='in'||mode==='up') && moyensConnexion.statut==='chargement' && <div role="status" style={{fontSize:12,color:C.muted,lineHeight:1.5,marginBottom:12}}>{tr('auth.moyens.chargement')}</div>}
          {(mode==='in'||mode==='up') && moyensConnexion.statut==='erreur' && <div data-auth-moyens-indisponibles="" style={{fontSize:12,color:C.text,lineHeight:1.5,marginBottom:14,padding:'10px 12px',border:`1px solid ${C.border}`,borderRadius:12}}>
            {tr('auth.moyens.erreur')}
            <button type="button" disabled={busy} onClick={()=>loadAuthSettings()} style={{display:'block',minHeight:44,padding:'8px 0 0',border:0,background:'transparent',color:C.accentTexte,font:'inherit',fontWeight:600,cursor:busy?'default':'pointer'}}>{tr('auth.moyens.reessayer')}</button>
          </div>}


          {/* Création de compte alors que la confirmation par email est active :
              on prévient AVANT, sinon on tape son mot de passe pour rien. */}
          {/* (22 déc., parcours-inconnu) Prévenu AVANT d'envoyer, mais SOUS le bouton (voir après le plein) : au-dessus, la boîte
              poussait « Créer mon compte » hors de l'écran du téléphone dès qu'un lien de parrainage s'affichait. */}

          {/* ⚠️ LE PRÉNOM SE DEMANDE ICI, ET NULLE PART AILLEURS. L'accueil dit
              « Bonjour » tout court tant qu'on ne le connaît pas — c'est honnête
              mais froid, et aller le chercher dans Réglages, personne ne le
              fait. À la création du compte, c'est la question la plus naturelle
              du monde. Facultatif : un champ obligatoire de plus pour un
              bonjour serait un péage. */}
          {/* (23 déc., train 6) Prénom et pays CÔTE À CÔTE : avec le pays et la case 18 ans, « Créer mon compte » reste visible
              sans défiler à 390 × 844 (banc parcours-inconnu D3) ; l'aide du pays dessous, une fois. */}
          {mode==='up' && (
            <div className="vrm-cx-duo">
              <label className="vrm-cx-champ"><span>{tr('auth.champ.prenom')} <span style={{fontWeight:400,color:C.muted}}>{tr('auth.champ.facultatif')}</span></span>
                <input type="text" autoComplete="given-name" placeholder={tr('auth.champ.prenomPlaceholder')}
                  disabled={busy} value={prenom} onChange={e=>setPrenom(e.target.value.slice(0,24))} style={field}/>
              </label>
              <label className="vrm-cx-champ" data-inscription-pays={paysInscr}><span>{tr('pays.lib')}</span>
                <select autoComplete="country" disabled={busy} value={paysInscr} onChange={e=>setPaysInscr(e.target.value)} style={field} aria-describedby="vrm-cx-pays-aide">
                  {paysOrdonnes(localeCourante()).map((p) => <option key={p} value={p}>{nomPays(p, localeCourante())}</option>)}
                </select>
              </label>
              <small id="vrm-cx-pays-aide" className="vrm-cx-duo-aide" style={{color:C.muted}}>{tr('pays.inscription.aide')}</small>
            </div>
          )}
          {mode!=='newpw' && (
            <label className="vrm-cx-champ"><span>{tr('auth.champ.email')}</span>
              <input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={tr('auth.champ.emailPlaceholder')} required
                aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'vrm-cx-erreur' : undefined}
                disabled={busy} value={email} onChange={e=>{setEmail(e.target.value);setNeedConfirm(false);setConfirmLink('');setInfo('');setErr('');setFinAttente(0);setResetEnvoye('');}} style={field}/>
            </label>
          )}
          {mode!=='reset' && (
            <div className="vrm-cx-champ"><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:6}}>
                <label htmlFor="vrm-cx-password">{mode==='newpw'?tr('auth.titre.newpw'):tr('auth.champ.mdp')}</label>
              </div>
              <span className="vrm-cx-secret">
                <input id="vrm-cx-password" type={motDePasseVisible?'text':'password'} autoComplete={(mode==='up'||mode==='newpw')?'new-password':'current-password'} required
                  aria-describedby={[(mode==='up'||mode==='newpw')?'vrm-cx-regles':'', err?'vrm-cx-erreur':''].filter(Boolean).join(' ')||undefined}
                  aria-invalid={err ? 'true' : undefined}
                  placeholder={mode==='newpw'?tr('auth.champ.nouveauMdpPlaceholder', { n: MDP_MIN }):tr('auth.champ.mdp')}
                  disabled={busy} value={pw} onChange={e=>{setPw(e.target.value);setErr('');}} style={{...field,paddingRight:88}}/>
                <button type="button" disabled={busy} aria-label={motDePasseVisible?tr('auth.mdp.masquerLabel'):tr('auth.mdp.afficherLabel')} aria-pressed={motDePasseVisible} onClick={()=>setMotDePasseVisible(v=>!v)}>{motDePasseVisible?tr('commun.masquer'):tr('commun.afficher')}</button>
              </span>
            </div>
          )}
          {(mode==='up'||mode==='newpw') && <ul id="vrm-cx-regles" className="vrm-cx-regles" aria-label={tr('auth.regles.label')}>
            {REGLES_AFFICHEES.map(r=><li key={r.id} data-regle={r.id} data-valide={r.ok(pw)}>{tr(r.cle, { n: MDP_MIN })}</li>)}
          </ul>}

          {/* (22 déc.) Le code de parrainage, facultatif, tapé ou prérempli par le lien. */}
          {mode==='up' && !codeDansCarte && (
            <label className="vrm-cx-champ" data-cx-code-parrain={etatCodeParrain}><span>{tr('auth.parrain.code')} <span style={{fontWeight:400,color:C.muted}}>{tr('auth.champ.facultatif')}</span>{/* (23 déc.) le verdict du code sur la ligne du libellé (l'inscription tient sans défiler) */}{etatCodeParrain && etatCodeParrain !== 'court' && <span id="vrm-cx-code-parrain" role="status" aria-live="polite" data-cx-code-parrain-phrase={etatCodeParrain} style={{display:'inline',marginLeft:6,fontWeight:etatCodeParrain==='ok'?600:400,color:C.muted,lineHeight:1.4,overflowWrap:'anywhere'}}>{tr('auth.parrain.code.' + etatCodeParrain)}</span>}</span>
              <input type="text" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={12} inputMode="text"
                aria-describedby={etatCodeParrain && etatCodeParrain !== 'court' ? 'vrm-cx-code-parrain' : undefined}
                aria-invalid={etatCodeParrain === 'inconnu' || etatCodeParrain === 'ferme' ? 'true' : undefined}
                placeholder={tr('auth.parrain.codePlaceholder')} disabled={busy} value={codeParrain}
                onChange={e=>setCodeParrain(codeParrainSaisi(e.target.value))} style={{...field,letterSpacing:'.08em'}}/>
            </label>
          )}
          {mode==='up' && <CaseMajeur coche={majeur} onChange={(v)=>{setMajeur(v);setErr('');}} disabled={busy}/>}
          {mode!=='newpw' && <CaptchaConnexion etat={captcha}/>}
          {err  && <div role="alert" id="vrm-cx-erreur" style={{fontSize:13,color:C.danger,background:`${C.danger}12`,border:`1px solid ${C.danger}44`,borderRadius:12,padding:'9px 11px',marginBottom:10,lineHeight:1.4}}>{err}</div>}
          {/* Le décompte vit sur le bouton qui envoie (inscription, mot de passe
              oublié, « Renvoyer » d'un compte pas confirmé) ; sinon dans la phrase. */}
          {enAttenteEmail && !(mode==='reset'&&resetEnvoye) && <div role="status" aria-live="polite" data-auth-attente={resteAttente} style={{fontSize:13,color:C.text,background:`${C.warn}12`,border:`1px solid ${C.warn}44`,borderRadius:12,padding:'9px 11px',marginBottom:10,lineHeight:1.4}}>{(mode==='up'||mode==='reset'||(mode==='in'&&needConfirm)) ? tr('auth.delai.bouton') : tr('auth.delai.secondes', { n: resteAttente })}</div>}
          {info && <div role="status" aria-live="polite" data-auth-info="" style={{fontSize:13,color:C.accentTexte,background:`${C.accent}12`,border:`1px solid ${C.accent}44`,borderRadius:12,padding:'9px 11px',marginBottom:10,lineHeight:1.4}}>{info}</div>}

          {/* (8 nov., Julien) « Tu as déjà un lien qui ne s'ouvre pas ? … colle le
              lien reçu » le déroutait : la page de récupération propose elle-même
              un nouvel e-mail (et la voie « coller ») quand un lien a échoué. */}
          {/* L'attente ne porte que sur ce qui ENVOIE un email (inscription, lien de
              mot de passe) — jamais sur « Se connecter ». */}
          {/* (12 déc., premier-contact — revue externe) Le plein v4 (blanc la nuit, encre le jour, src/natif/v4.css), plus l'ardoise
              pâle #C9D6E3 ; éteint = la plaque grise et son texte gris, jamais un plein délavé. */}
          {(()=>{ const bloque = busy || attendCaptcha || (enAttenteEmail && (mode==='up'||mode==='reset')); return (
          <button type="submit" data-auth-valider="" disabled={bloque} style={{width:'100%',border:'none',background:bloque?`var(--n-v3-plaque, ${C.card2||C.border})`:`var(--n-v3-actif, ${C.text})`,color:bloque?`var(--n-v3-gris, ${C.muted})`:`var(--n-v3-sur-actif, ${C.bg})`,
            borderRadius:999,padding:'13px',minHeight:50,fontSize:15,fontWeight:600,cursor:bloque?'default':'pointer',fontFamily:'inherit'}}>
            {busy ? (fournisseurEnCours?tr('auth.bouton.ouverture'):mode==='up'?tr('auth.bouton.creation'):mode==='reset'?tr('auth.bouton.envoiLien'):mode==='newpw'?tr('auth.bouton.enregistrement'):tr('auth.bouton.connexion')) : (enAttenteEmail && mode==='reset' && resetEnvoye) ? tr('auth.renvoyerDans', { s: resteAttente }) : (enAttenteEmail && (mode==='up'||mode==='reset')) ? tr('auth.reessaieDans', { s: resteAttente }) : attendCaptcha ? (captcha.statut==='erreur' ? tr('auth.captcha.indisponible') : captcha.statut==='interactif' ? tr('auth.captcha.coche') : tr('auth.captcha.enCours')) : mode==='up' ? tr('auth.bouton.creer') : mode==='reset' ? (resetEnvoye ? tr('auth.bouton.renvoyer') : tr('auth.bouton.envoyerLien')) : mode==='newpw' ? tr('commun.enregistrer') : tr('auth.titre.in')}
          </button>);})()}
          {/* (23 déc., train app 6) « J'ai un code créateur » SOUS le bouton (comme « mot de passe oublié ») : « Créer mon compte »
              reste visible sans défiler à 390 × 844 et 1512 × 945 (banc parcours-inconnu D3) ; le code tapé part avec l'inscription. */}
          {mode==='up' && (voirCode ? (
            <label className="vrm-cx-champ" data-code-createur=""><span>{tr('partenaires.codeCreateur.champ')} <span style={{fontWeight:400,color:C.muted}}>{tr('auth.champ.facultatif')}</span></span>
              <input type="text" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={16} placeholder={tr('partenaires.codeCreateur.exemple')}
                disabled={busy} value={codeCreateur} onChange={e=>setCodeCreateur(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16))} style={field}/>
            </label>
          ) : (
            <button type="button" className="sb-lien" style={{alignSelf:'flex-start',minHeight:44}} onClick={()=>setVoirCode(true)} data-code-createur-ouvrir="">{tr('partenaires.codeCreateur.ouvrir')}</button>
          ))}
          {mode==='up' && confirmRequired() && (
            <p data-cx-confirmer-avant="" style={{fontSize:13,color:C.muted,margin:'10px 0 0',lineHeight:1.45,textAlign:'center'}}>
              {tr('auth.confirmer.avant')}<b style={{color:C.text}}>{tr('auth.confirmer.gras')}</b>{tr('auth.confirmer.apres')}
            </p>
          )}
          {/* (15 nov., lot site-public) Google / Discord SOUS le formulaire, après un « ou » : l'e-mail et le
              mot de passe d'abord (le chemin que tout le monde a). On n'affiche QUE les fournisseurs
              réellement activés côté Supabase : un bouton qui mène à une page d'erreur JSON vaut moins
              que pas de bouton du tout. */}
          {mode!=='newpw' && mode!=='reset' && (()=>{
            const dispo = OAUTH_PROVIDERS.filter(p => providerEnabled(p.id));
            if (!dispo.length) return null;
            return (<div data-cx-fournisseurs="">
              <div style={{display:'flex',alignItems:'center',gap:10,margin:'14px 0 12px'}}>
                <span style={{flex:1,height:1,background:C.border}}/>
                <span style={{fontSize:13,color:C.muted,fontWeight:400}}>{tr('auth.ou')}</span>
                <span style={{flex:1,height:1,background:C.border}}/>
              </div>
              {dispo.map(p => (
                <button key={p.id} type="button" onClick={()=>oauth(p.id)} disabled={busy}
                  style={{width:'100%',minHeight:48,display:'flex',alignItems:'center',justifyContent:'center',gap:10,
                    border:`1px solid ${C.border}`,background:C.bg,color:C.text,borderRadius:999,padding:'12px',
                    fontSize:15,fontWeight:600,cursor:busy?'default':'pointer',marginBottom:9,fontFamily:'inherit'}}>
                  <BrandMark id={p.id}/> {fournisseurEnCours===p.id ? tr('auth.fournisseur.ouverture', { nom: p.label }) : mode==='up' ? tr('auth.fournisseur.creer', { nom: p.label }) : tr('auth.fournisseur.continuer', { nom: p.label })}
                </button>
              ))}
            </div>);
          })()}
          {/* Acceptation des conditions AVANT la création du compte (art. 1127-1
              C. civ., RGPD art. 13 : l'information est donnée au moment de la
              collecte). */}
          {mode==='up' && (
            <div style={{fontSize:12,color:C.muted,lineHeight:1.5,marginTop:10,textAlign:'center'}}>
              {tr('auth.cgu.1')}<a href="/legal/cgu.html" target="_blank" rel="noopener" style={{color:C.accentTexte}}>{tr('auth.cgu.2')}</a>{tr('auth.cgu.3')}
              <a href="/legal/confidentialite.html" target="_blank" rel="noopener" style={{color:C.accentTexte}}>{tr('auth.cgu.4')}</a>.
              {/* (22 déc., audit-legal) Le droit de s'opposer aux e-mails de conseils, dit AU MOMENT de la collecte (art. L34-5 CPCE). */}
              <span data-cx-mails-info=""> {tr('auth.cgu.mails')}</span>
            </div>
          )}

          <div className="vrm-cx-liens" style={{display:mode==='newpw'?'none':'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginTop:8,flexWrap:'wrap'}}>
            {/* ⚠️ INSCRIPTIONS FERMÉES tant que la base ne sépare pas les
                vendeurs. Sinon la première personne qui crée un compte tombe
                directement dans les données de Julien : son garage, ses ventes,
                sa comptabilité. Le lien réapparaît seul après la migration. */}
            {mode!=='reset' && ((CLOISONNE || mode==='up') ? (
              <button type="button" disabled={busy} onClick={()=>changerMode(mode==='up'?'in':'up')}
                style={{border:'none',background:'transparent',color:C.accentTexte,fontSize:15,fontWeight:600,cursor:'pointer',padding:0,fontFamily:'inherit'}}>
                {mode==='up' ? tr('auth.dejaCompte') : tr('auth.creerCompte')}
              </button>
            ) : (
              <span style={{fontSize:15,color:C.muted,fontWeight:600}}>{tr('auth.inscriptionsBientot')}</span>
            ))}
            {/* (18 déc. soir, « Encre ») « Mot de passe oublié ? » sur la ligne du bas, en face de « Créer un compte ». */}
            {mode==='in' && <button type="button" disabled={busy} onClick={()=>changerMode('reset')} className="vrm-cx-oublie">{tr('auth.oublie')}</button>}
            {mode==='reset' && (
              <button type="button" disabled={busy} onClick={()=>changerMode('in')}
                style={{border:'none',background:'transparent',color:C.muted,fontSize:15,fontWeight:600,cursor:'pointer',padding:0,fontFamily:'inherit'}}>
                {tr('commun.retour')}
              </button>
            )}
          </div>
        </form>
        {/* (13 nov., lot 48) VRM rempli de données INVENTÉES, sans compte (src/modeExemple.js) :
            un vrai lien, rien n'est enregistré ni envoyé ; le bandeau propose « Créer mon compte ». */}
        {/* (14 nov., lot 119) Se connecter avec l'iPhone déjà connecté : un QR, son clic, une session neuve (api/_lib/qr-connexion.js). */}
        {/* (1er janv. 2027) Jamais SUR l'iPhone : on ne scanne pas son propre écran. */}
        {mode==='in' && !__lier && !estIphone() && <details className="vrm-cx-qr" data-cx-qr="" style={{maxWidth:420,margin:'0 auto 16px',width:'100%'}}>
          <summary style={{cursor:'pointer',fontSize:15,fontWeight:600,color:C.accentTexte||C.accent,minHeight:44,display:'flex',alignItems:'center',justifyContent:'center'}}>{tr('confort.qr.ouvrir')}</summary>
          <QrOrdinateur onSession={(j)=>{ writeSession(sessionFrom(j)); }}/>
        </details>}
        {/* (12 déc., premier-contact) Seulement à la CONNEXION : sur l'inscription, « Pas encore de compte ? » contredisait le formulaire. */}
        {mode==='in' && !__lier && <div className="vrm-cx-exemple" data-cx-exemple="">
          <p>{tr('auth.exemple.note')}</p>
          <a href="/?exemple" data-cx-exemple-entrer="">{tr('auth.exemple')}</a>
          <Pourquoi attrs={{ 'data-cx-pourquoi': 'exemple' }}>{tr('auth.exemple.pourquoi')}</Pourquoi>
        </div>}
        <LiensLegaux/>
        {/* (11 nov., lot traduction) La langue, avant même d'avoir un compte. */}
        <div style={{display:'flex',justifyContent:'center',color:C.muted,fontSize:12}}><ChoixLangue/></div>
        {/* ⚠️⚠️ CETTE PHRASE AFFIRMAIT UNE PROTECTION QUE `CLOISONNE` NE MESURE
            PAS. `CLOISONNE` dit seulement que la colonne `owner` EXISTE — et la
            migration autorise explicitement de s'arrêter là (« garde RLS
            désactivé, n'applique que l'étape 1 »). Dans cet état la porte
            promettait « chaque vendeur ne voit que ses propres données ·
            l'isolation est appliquée par la base » pendant que le panneau de
            Réglages disait, sur la MÊME base, « la clé publique permet encore
            de tout écrire et effacer ». Deux verdicts sur une notion (§11), et
            le faux était celui qu'une nouvelle personne lit en premier, juste
            avant de confier ses jetons Vinted.
            ⇒ On MESURE (`sondeLectureSansCompte`, la règle du panneau), et on
            ne dit rien tant qu'on ne sait pas : « pas su » ne vaut pas « oui ». */}
        {/* (30 déc., revue onboarding) UNE phrase visible (≤ 8 mots, 12 px : l'échelle de NATIF.md), l'explication sous « Pourquoi ? ». */}
        <div data-cx-isolation={!CLOISONNE ? 'inactive' : ouverte === true ? 'ouverte' : ouverte === false ? 'fermee' : ''} style={{fontSize:12,color:C.muted,textAlign:'center',marginTop:16,lineHeight:1.5,minHeight:32}}>
          {!CLOISONNE
            ? <><b style={{color:C.warn}}>{tr('auth.isolation.inactive.titre')}</b><Pourquoi attrs={{ 'data-cx-pourquoi': 'isolation' }}>{tr('auth.isolation.inactive.texte')}</Pourquoi></>
            : ouverte === true
            ? <><b style={{color:C.warn}}>{tr('auth.isolation.ouverte.titre')}</b><Pourquoi attrs={{ 'data-cx-pourquoi': 'isolation' }}>{tr('auth.isolation.ouverte.texte')}</Pourquoi></>
            : ouverte === false
            ? <>{tr('auth.isolation.fermee.1')}<Pourquoi attrs={{ 'data-cx-pourquoi': 'isolation' }}>{tr('auth.isolation.fermee.2')}</Pourquoi></>
            : null /* en cours, ou pas su : on n'affirme rien */}
        </div>
      </div>
      </main>
    </div>
  );
}
export { AuthScreen, PorteMfa, PorteNouveauOAuth };
