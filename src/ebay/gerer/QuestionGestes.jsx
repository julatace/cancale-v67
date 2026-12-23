// ════════════════════════════════════════════════════════════════════════════
//  SOUS LA RÉPONSE À UNE QUESTION eBAY (23 déc. 2026, lot ebay-gestion) — points 27, 29, 18
// ════════════════════════════════════════════════════════════════════════════
// · 27 « Traduire ma réponse » : dans la langue de la question, par l'API Translator de Chrome, SUR L'APPAREIL (aucune clé,
//   aucun service tiers, §2.9). Navigateur sans l'API, ou question dans sa langue : pas de bouton.
// · 29 « Répondre en public » : la réponse s'affiche sur l'annonce (`gererrepondrepublic`, DisplayToPublic), confirmé.
// · 18 « Proposer un prix » : SA réponse privée avec SON prix, jamais sous son prix minimum (`gereroffrequestion`, relu
//   côté serveur) ; le message doit dire le prix.
// Rien ne part sans SON toucher confirmé. La réponse privée ordinaire reste le bouton « Envoyer » de l'écran.
import React from 'react';
import { tr, langueCourante } from '../../i18n/index.js';
import { appelerEbay } from '../../ebayRequetes.js';
import { traductionPresente, langueDuTexte } from '../../TraduireLocal.jsx';
import './gerer.css';

const avecCompte = (p, compte) => ({ ...p, ...(compte && compte !== 'principal' ? { compte } : {}) });

export default function QuestionGestes({ compte = 'principal', headers, confirm, itemId, messageId, question = '', reponse = '', onReponse, onEnvoye }) {
  const [langue, setLangue] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  React.useEffect(() => { let v = true; langueDuTexte(question).then((l) => { if (v) setLangue(l || ''); }); return () => { v = false; }; }, [question]);
  const ui = langueCourante();
  const peutTraduire = traductionPresente() && langue && langue !== ui && String(reponse).trim();
  const traduire = async () => {
    setOccupe(true); setMsg('');
    try {
      if ((await window.Translator.availability({ sourceLanguage: ui, targetLanguage: langue })) === 'unavailable') { setMsg(tr('tr.ko')); return; }
      const t = await window.Translator.create({ sourceLanguage: ui, targetLanguage: langue });
      const out = await t.translate(String(reponse)); try { if (t.destroy) t.destroy(); } catch (_) {}
      if (out && String(out).trim()) onReponse(String(out).slice(0, 2000)); else setMsg(tr('tr.ko'));
    } catch (_) { setMsg(tr('tr.ko')); } finally { setOccupe(false); }
  };
  const envoyer = async (action, corps, conf) => {
    if (!(await confirm(conf))) return;
    setOccupe(true); setMsg('');
    try { await appelerEbay(action, avecCompte({ itemId, messageId, texte: String(reponse).trim(), ...corps, confirme: true }, compte), headers, { write: true }); setMsg(tr('ebg.fait')); if (onEnvoye) onEnvoye(String(reponse).trim()); }
    catch (e) { setMsg((e && e.message) || tr('ebg.pasSu')); } finally { setOccupe(false); }
  };
  const proposer = () => {
    const p = typeof window !== 'undefined' ? window.prompt(tr('ebg.q.prix'), '') : '';
    if (!p || !String(p).trim()) return;
    envoyer('gereroffrequestion', { prix: String(p).trim() }, { title: tr('ebg.q.proposer'), desc: tr('ebg.q.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') });
  };
  const vide = !String(reponse).trim();
  return (
    <div className="ebg-q" data-ebg-question={messageId}>
      {peutTraduire ? <button type="button" className="ebg-q-btn" data-ebg-q="traduire" data-ebg-langue={langue} disabled={occupe} onClick={traduire}>{tr('ebg.traduireReponse')}</button> : null}
      <button type="button" className="ebg-q-btn" data-ebg-q="public" disabled={occupe || vide} onClick={() => envoyer('gererrepondrepublic', {}, { title: tr('ebg.public'), desc: tr('ebg.public.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') })}>{tr('ebg.public')}</button>
      <button type="button" className="ebg-q-btn" data-ebg-q="prix" disabled={occupe || vide} onClick={proposer}>{tr('ebg.q.proposer')}</button>
      {msg ? <small className="ebg-q-msg" role="status">{msg}</small> : null}
    </div>
  );
}
