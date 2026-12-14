// ════════════════════════════════════════════════════════════════════════════
//  « L'E-MAIL DES FACTURES » — SON objet, SON texte, l'aperçu (14 déc., lot factures-simples)
// ════════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « Le mail des factures aussi doit pouvoir être personnalisable parce qu'il est vraiment dégueulasse ».
// Deux champs rangés dans SA fiche `vrm_pro_facture` (app_data, côté serveur — l'envoi automatique les lit là) :
// `sujet` et `message`. Vide = le texte proposé (court : le bonjour, une phrase avec le n° et le montant, la signature).
// Les variables, et seulement elles : {prénom} {numéro} {montant} (+ {boutique} {article} {acheteur} {origine}).
// Un texte refusé (variable inconnue, accolade seule, trop long, objet sur deux lignes) n'est PAS enregistré : la raison
// est dite sous le champ, l'ancien texte reste en base ; l'aperçu montre ce qui partirait VRAIMENT (`emailFacture`).
import React from 'react';
import { emailFacture, refusModeleMail, phraseRefusModele, SUJET_MAX, MESSAGE_MAX, MESSAGE_DEFAUT, nomFichier } from './regle.js';
import { BoutonBase } from '../composants/Bouton.jsx';

const VARS = ['{prénom}', '{numéro}', '{montant}'];

export default function ReglageEmail({ cfg, upd, updPlusieurs, apercu, via = 'vrm' }) {
  const [brouillon, setBrouillon] = React.useState({ sujet: cfg.sujet || '', message: cfg.message || '' });
  const [actif, setActif] = React.useState('message');
  const refs = { sujet: React.useRef(null), message: React.useRef(null) };
  const refus = {
    sujet: refusModeleMail(brouillon.sujet, { max: SUJET_MAX, sujet: true }),
    message: refusModeleMail(brouillon.message, { max: MESSAGE_MAX }),
  };
  const changer = (k, v) => {
    setBrouillon((b) => ({ ...b, [k]: v }));
    const r = k === 'sujet' ? refusModeleMail(v, { max: SUJET_MAX, sujet: true }) : refusModeleMail(v, { max: MESSAGE_MAX });
    if (!r) upd(k, v);                                   // seul un texte accepté est enregistré
  };
  const inserer = (mot) => {
    const k = actif; const el = refs[k].current;
    const val = brouillon[k];
    const d = el && Number.isInteger(el.selectionStart) ? el.selectionStart : val.length;
    const f = el && Number.isInteger(el.selectionEnd) ? el.selectionEnd : val.length;
    const neuf = val.slice(0, d) + mot + val.slice(f);
    changer(k, neuf);
    requestAnimationFrame(() => { try { el.focus(); el.setSelectionRange(d + mot.length, d + mot.length); } catch (_) {} });
  };
  const remettre = () => { setBrouillon({ sujet: '', message: '' }); if (updPlusieurs) updPlusieurs({ sujet: '', message: '' }); else { upd('sujet', ''); upd('message', ''); } };
  // L'aperçu : ce qui partirait, sur la facture d'exemple, avec le brouillon s'il est accepté (sinon ce qui est en base).
  let mail = null;
  try {
    if (apercu) mail = emailFacture({ ...cfg, sujet: refus.sujet ? cfg.sujet : brouillon.sujet, message: refus.message ? cfg.message : brouillon.message }, apercu, { via });
  } catch (_) { mail = null; }
  const perso = !!(String(cfg.sujet || '').trim() || String(cfg.message || '').trim());
  const sujetDefaut = apercu ? emailFacture({ ...cfg, sujet: '', message: '' }, apercu, { via }).sujet : '';
  return (
    <section className="vrm-fp-section vrm-fm" data-fp-email-reglage="" data-fp-email-perso={perso ? '1' : '0'}>
      <h3>L’e-mail des factures</h3>
      <p className="vrm-fp-muet">Ce que l’acheteur reçoit avec sa facture. Vide = le texte proposé.</p>
      <label className="vrm-fp-champ is-large" data-fp-champ="sujet" data-fp-refus={refus.sujet ? refus.sujet.code : undefined}>
        <span>Objet</span>
        <input ref={refs.sujet} type="text" value={brouillon.sujet} maxLength={SUJET_MAX + 50} placeholder={sujetDefaut} onFocus={() => setActif('sujet')} onChange={(e) => changer('sujet', e.target.value)} aria-invalid={refus.sujet ? 'true' : undefined}/>
        {refus.sujet ? <small className="vrm-fm-refus" role="alert" data-fm-refus="sujet">{phraseRefusModele(refus.sujet)} Pas enregistré.</small> : null}
      </label>
      <label className="vrm-fp-champ is-large" data-fp-champ="message" data-fp-refus={refus.message ? refus.message.code : undefined}>
        <span>Texte</span>
        <textarea ref={refs.message} rows={5} value={brouillon.message} placeholder={MESSAGE_DEFAUT.replace('{prenom}', '{prénom}').replace('{numero}', '{numéro}')} onFocus={() => setActif('message')} onChange={(e) => changer('message', e.target.value)} aria-invalid={refus.message ? 'true' : undefined}/>
        {refus.message ? <small className="vrm-fm-refus" role="alert" data-fm-refus="message">{phraseRefusModele(refus.message)} Pas enregistré.</small> : null}
      </label>
      <div className="vrm-fm-vars" role="group" aria-label="Ajouter une variable">
        {VARS.map((v) => <button key={v} type="button" className="vrm-fm-var" data-fm-var={v} onMouseDown={(e) => e.preventDefault()} onClick={() => inserer(v)}>{v}</button>)}
        {perso ? <BoutonBase variante="discret" taille="petit" onClick={remettre} data-fm-defaut="">Remettre le texte proposé</BoutonBase> : null}
      </div>
      {mail ? <div className="vrm-fm-apercu" data-fp-exemple-mail="" aria-label="Aperçu de l’e-mail">
        <div className="vrm-fm-tete"><small>Objet</small><b data-fm-apercu-sujet="">{mail.sujet}</b><small>De</small><span>{mail.nomExpediteur}</span></div>
        <pre data-fm-apercu-texte="">{mail.texte}</pre>
        <span className="vrm-fm-pj">Pièce jointe : {nomFichier(apercu)}</span>
        {mail.modeleRefuse ? <small className="vrm-fm-refus" data-fm-modele-refuse="">Ton texte enregistré n’est pas valable : c’est le texte proposé qui part.</small> : null}
      </div> : <p className="vrm-fp-muet" data-fm-apercu-absent="">L’aperçu paraît quand ta fiche est complète.</p>}
    </section>
  );
}
