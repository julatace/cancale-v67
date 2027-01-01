// ── SE CONNECTER SUR L'ORDINATEUR AVEC L'IPHONE (14 nov., lot 119) ──────────────
// La règle et toutes ses garanties : api/_lib/qr-connexion.js (ticket signé ≤ 2 min,
// approuvé par le CLIC de l'iPhone connecté, session NEUVE fabriquée par le serveur,
// double vérification respectée). Deux morceaux d'écran :
//   · `QrOrdinateur` (écran de connexion) : demande un ticket, montre le QR (le ticket
//     SEUL, jamais le secret), attend toutes les 2 s, et se tait à l'expiration ;
//   · `ApprouverQr` (l'app connectée, ouverte par l'appareil photo de l'iPhone sur
//     `?connexion-qr=…`) : « Connecter “Chrome · Mac” ? » — rien ne se passe sans son clic.
// ⚠️ (29 déc., QRLjacking) L'ordinateur ne choisit plus son nom : l'iPhone montre ce que le SERVEUR
// a constaté (appareil, ville, pays, heure) et demande le CODE affiché sur l'ordinateur (absent du QR).
import React from 'react';
import { createPortal } from 'react-dom';
// (17 nov., lot vitesse-poids) le générateur de QR (≈ 50 Ko) chargé au clic « Montrer le QR », plus au démarrage.
let qrcode = null;
const chargerQr = () => (qrcode ? Promise.resolve(qrcode) : import('qrcode-generator').then((m) => { qrcode = m.default || m; return qrcode; }));
import { tr } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import './styles-confort.css';

const ROUTE = '/api/compte?mode=qr-connexion';
export const PARAM_QR = 'connexion-qr';
const poster = async (corps, entetes = {}) => {
  try {
    const r = await fetch(ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes }, body: JSON.stringify(corps), cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, j: j || {} };
  } catch (_) { return { status: 0, j: {} }; }
};
const qrDe = (texte) => { try { if (!qrcode) return ''; const q = qrcode(0, 'M'); q.addData(texte, 'Byte'); q.make(); return q.createDataURL(6, 2); } catch (_) { return ''; } };

export function QrOrdinateur({ onSession, origine = (typeof location !== 'undefined' ? location.origin : '') }) {
  useLangue();
  const [t, setT] = React.useState(null);            // { ticket, secret, exp }
  const [etat, setEtat] = React.useState('choix');   // choix · attente · expire · refuse · erreur · connecte
  const [reste, setReste] = React.useState(0);
  const secret = React.useRef('');
  const lancer = async () => {
    setEtat('attente');
    try { await chargerQr(); } catch (_) { setEtat('erreur'); return; }
    const r = await poster({ action: 'creer' });
    if (r.status !== 200 || !r.j.ticket || !/^\d{2}$/.test(String(r.j.code || ''))) { setEtat('erreur'); return; }
    secret.current = r.j.secret;                      // en mémoire seulement
    setT({ ticket: r.j.ticket, exp: r.j.exp, appareil: r.j.appareil, code: String(r.j.code) });
  };
  React.useEffect(() => {
    if (!t || etat !== 'attente') return undefined;
    let fini = false;
    const tick = async () => {
      if (fini) return;
      const ms = t.exp - Date.now();
      setReste(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) { setEtat('expire'); secret.current = ''; return; }
      const r = await poster({ action: 'attendre', ticket: t.ticket, secret: secret.current });
      if (fini) return;
      if (r.status === 200 && r.j.etat === 'connecte' && r.j.session) { fini = true; secret.current = ''; setEtat('connecte'); onSession(r.j.session); return; }
      if (r.status === 200 && r.j.etat === 'refuse') { fini = true; secret.current = ''; setEtat('refuse'); return; }
      if (r.status === 410) { fini = true; secret.current = ''; setEtat('expire'); return; }
      setTimeout(tick, 2000);
    };
    tick();
    return () => { fini = true; };
  }, [t, etat, onSession]);
  const lien = t ? `${origine}/?${PARAM_QR}=${encodeURIComponent(t.ticket)}` : '';
  return (
    <div className="vrm-cf vrm-cf-pile" data-qr-ordinateur={etat}>
      {etat === 'choix' || etat === 'erreur' ? <>
        <button type="button" className="vrm-cf-primaire" onClick={lancer} data-qr-lancer="">{tr('confort.qr.montrer')}</button>
        {etat === 'erreur' ? <p className="vrm-cf-doux vrm-cf-geste" data-qr-erreur="">{tr('confort.qr.erreur')}</p> : <p className="vrm-cf-doux">{tr('confort.qr.explique')}</p>}
      </> : null}
      {etat === 'attente' && t ? <>
        <img className="vrm-qr-img" src={qrDe(lien)} alt={tr('confort.qr.alt')} width={232} height={232} data-qr-image=""/>
        <p className="vrm-cf-doux">{tr('confort.qr.scanne')}</p>
        <p className="vrm-cf-titre" data-qr-code={t.code}>{tr('confort.qr.codeOrdi', { code: t.code })}</p>
        <p className="vrm-cf-doux" data-qr-reste={reste}>{tr('confort.qr.reste', { n: reste })}</p>
      </> : null}
      {etat === 'expire' || etat === 'refuse' ? <>
        <p className="vrm-cf-doux" data-qr-fin={etat}>{tr(etat === 'refuse' ? 'confort.qr.refuse' : 'confort.qr.expire')}</p>
        <button type="button" className="vrm-cf-second" onClick={() => { setT(null); setEtat('choix'); }}>{tr('confort.qr.recommencer')}</button>
      </> : null}
      {etat === 'connecte' ? <p className="vrm-cf-doux" data-qr-connecte="">{tr('confort.qr.connecte')}</p> : null}
    </div>
  );
}

// Le ticket lu dans l'adresse (puis retiré de la barre d'adresse : il ne reste pas dans l'historique).
export function ticketDeLAdresse() {
  try {
    const u = new URL(window.location.href);
    const v = u.searchParams.get(PARAM_QR);
    if (!v) return '';
    u.searchParams.delete(PARAM_QR);
    window.history.replaceState(window.history.state, '', u.pathname + (u.search ? u.search : '') + u.hash);
    return /^[A-Za-z0-9_.-]{20,900}$/.test(v) ? v : '';
  } catch (_) { return ''; }
}

export function ApprouverQr({ ticket, entetes, onFin }) {
  useLangue();
  const [v, setV] = React.useState(undefined);       // undefined lecture · { appareil, exp } · { erreur }
  const [etat, setEtat] = React.useState('');         // '' · envoi · approuve · refuse · mfa · erreur · deja · code · pays
  const [code, setCode] = React.useState('');
  React.useEffect(() => {
    let fini = false;
    poster({ action: 'voir', ticket }, entetes()).then((r) => {
      if (fini) return;
      if (r.status === 200 && !r.j.deja) setV({ appareil: r.j.appareil, exp: r.j.exp, creeAt: r.j.creeAt, pays: r.j.pays || '', ville: r.j.ville || '', memePays: r.j.memePays });
      else setV({ erreur: r.status === 410 ? 'expire' : r.j.deja ? 'deja' : 'erreur' });
    });
    return () => { fini = true; };
  }, [ticket, entetes]);
  const repondre = async (action) => {
    setEtat('envoi');
    const r = await poster(action === 'approuver' ? { action, ticket, code } : { action, ticket }, entetes());
    if (r.status === 200) setEtat(action === 'approuver' ? 'approuve' : 'refuse');
    else setEtat(r.j.erreur === 'mfa' ? 'mfa' : r.j.erreur === 'code' ? 'code' : r.j.erreur === 'pays' ? 'pays' : r.j.erreur === 'deja' ? 'deja' : r.status === 410 ? 'expire' : 'erreur');
  };
  const fin = etat === 'approuve' || etat === 'refuse' || etat === 'deja' || etat === 'expire' || etat === 'code' || etat === 'pays' || (v && v.erreur);
  const lieu = v && !v.erreur ? [v.ville, v.pays].filter(Boolean).join(', ') : '';
  const heure = v && Number.isFinite(v.creeAt) ? new Date(v.creeAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const corps = (
    <div className="vrm-cf-voile vrm-cf" role="dialog" aria-modal="true" aria-label={tr('confort.qr.approuverTitre')} data-qr-approuver={etat || (v === undefined ? 'lecture' : v.erreur || 'question')} data-acc-pendant={etat === 'envoi' ? 'connexion.qr' : undefined}>
      <div className="vrm-cf-feuille">
        {v === undefined ? <p className="vrm-cf-doux">{tr('confort.lecture')}</p>
          : v.erreur ? <p className="vrm-cf-doux" data-qr-approuver-erreur={v.erreur} data-acc-echec="connexion.qr" data-acc-raison={v.erreur}>{tr(v.erreur === 'expire' ? 'confort.qr.expire' : v.erreur === 'deja' ? 'confort.qr.deja' : 'confort.qr.erreur')}</p>
          : etat === 'approuve' ? <p className="vrm-cf-titre" data-qr-approuve="" data-acc-apres="connexion.qr">{tr('confort.qr.approuve', { nom: v.appareil })}</p>
          : etat === 'refuse' ? <p className="vrm-cf-doux">{tr('confort.qr.refuseIci')}</p>
          : etat === 'code' || etat === 'pays' ? <p className="vrm-cf-doux vrm-cf-geste" data-qr-brule={etat} data-acc-echec="connexion.qr" data-acc-raison={etat}>{tr(etat === 'pays' ? 'confort.qr.paysRefuse' : 'confort.qr.mauvaisCode')}</p>
          : <>
            <h2 className="vrm-cf-titre">{tr('confort.qr.question', { nom: v.appareil })}</h2>
            <p className="vrm-cf-doux" data-qr-constate={v.pays || '-'}>{lieu ? tr('confort.qr.lieu', { lieu, heure }) : tr('confort.qr.lieuInconnu', { heure })}</p>
            {v.memePays === false ? <p className="vrm-cf-doux vrm-cf-geste" data-qr-autre-pays="">{tr('confort.qr.autrePays')}</p> : null}
            <p className="vrm-cf-doux" data-acc-avant="connexion.qr">{tr('confort.qr.prudence')} {tr('acc.connexion.qr.pas')}</p>
            <label className="vrm-cf-champ">{tr('confort.qr.codeChamp')}<input value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={2} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 2))} data-qr-code-champ=""/></label>
            {etat === 'mfa' ? <p className="vrm-cf-doux vrm-cf-geste" data-qr-mfa="">{tr('confort.qr.mfa')}</p> : null}
            {etat === 'erreur' || etat === 'deja' || etat === 'expire' ? <p className="vrm-cf-doux vrm-cf-geste" data-acc-echec="connexion.qr" data-acc-raison={etat}>{tr(etat === 'deja' ? 'confort.qr.deja' : etat === 'expire' ? 'confort.qr.expire' : 'confort.qr.erreur')}</p> : null}
            <button type="button" className="vrm-cf-primaire" disabled={etat === 'envoi' || code.length !== 2} onClick={() => repondre('approuver')} data-qr-oui="">{tr('confort.qr.oui')}</button>
            <button type="button" className="vrm-cf-second" disabled={etat === 'envoi'} onClick={() => repondre('refuser')} data-qr-non="">{tr('confort.qr.non')}</button>
          </>}
        {fin ? <button type="button" className="vrm-cf-second" onClick={onFin} data-qr-fermer="">{tr('confort.fermer')}</button> : null}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(corps, document.body) : corps;
}
