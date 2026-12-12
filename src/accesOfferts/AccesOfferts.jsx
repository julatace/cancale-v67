// ════════════════════════════════════════════════════════════════════════════
//  RÉGLAGES → ABONNEMENT → TESTEURS (12 déc.) — JULIEN SEUL
//  Offrir l'accès complet (niveau Pro) à un testeur jusqu'à une date, le prolonger, le retirer.
//  Tout passe par `/api/compte?mode=acces-offerts` (le serveur vérifie que la session est la
//  sienne et écrit par des fonctions réservées à la clé de service, migration 062). L'écran
//  n'écrit rien lui-même et ne décide rien de l'accès : la base le fait (`vrm_acces_pour`).
//  Trois états : `undefined` lecture · `null` pas su · l'objet lu.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { GroupeIos } from '../composants/Ios.jsx';
import '../partenaires/partenaires.css';
import './acces-offerts.css';

const ERREURS = { adresse: 'accesOfferts.erreur.adresse', date: 'accesOfferts.erreur.date', inconnu: 'accesOfferts.erreur.inconnu',
  proprietaire: 'accesOfferts.erreur.proprietaire', 'non-installe': 'accesOfferts.pasInstalle' };
const erreurDe = (j) => tr(ERREURS[j && j.raison] || 'accesOfferts.erreur.ecriture');
const jourLong = (iso) => (iso ? dateLoc(iso, { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
// La date proposée : dans 30 jours (jour de Paris), au format du champ `date`.
export function jourDans(n, maintenant = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(maintenant + n * 86400000)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

function Formulaire({ appel, email: emailDepart, onFait, refForm }) {
  const [v, setV] = React.useState({ email: emailDepart || '', jusquAu: jourDans(30), note: '' });
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  React.useEffect(() => { if (emailDepart) setV((x) => ({ ...x, email: emailDepart })); }, [emailDepart]);
  const envoyer = async (e) => {
    e.preventDefault();
    if (occupe) return;
    setOccupe(true); setMsg('');
    const j = await appel({ action: 'offrir', email: v.email, jusquAu: v.jusquAu, note: v.note });
    setOccupe(false);
    if (j && j.ok) { setV({ email: '', jusquAu: jourDans(30), note: '' }); onFait(j); } else setMsg(erreurDe(j));
  };
  return (
    <form className="vrm-pt-form" onSubmit={envoyer} data-acces-form="" ref={refForm}>
      <label className="vrm-pt-champ"><span>{tr('accesOfferts.champ.email')}</span>
        <input className="sb-champ" type="email" inputMode="email" value={v.email} maxLength={254} onChange={(e) => setV({ ...v, email: e.target.value })} autoComplete="off" autoCapitalize="none" spellCheck={false} data-champ="email" required/>
        <small>{tr('accesOfferts.champ.emailAide')}</small></label>
      <div className="vrm-pt-deux vrm-ao-deux">
        <label className="vrm-pt-champ"><span>{tr('accesOfferts.champ.jusquAu')}</span>
          <input className="sb-champ" type="date" value={v.jusquAu} min={jourDans(1)} max={jourDans(366)} onChange={(e) => setV({ ...v, jusquAu: e.target.value })} data-champ="jusquAu" required/></label>
        <label className="vrm-pt-champ"><span>{tr('accesOfferts.champ.note')}</span>
          <input className="sb-champ" value={v.note} maxLength={80} onChange={(e) => setV({ ...v, note: e.target.value })} autoComplete="off" data-champ="note"/></label>
      </div>
      {msg ? <p className="vrm-pt-refus" role="alert" data-acces-refus="">{msg}</p> : null}
      <div className="vrm-pt-gestes">
        <button type="submit" className="sb-touche" disabled={occupe} aria-busy={occupe || undefined} data-acces-offrir="">{tr('accesOfferts.offrir')}</button>
      </div>
    </form>
  );
}

export default function AccesOfferts({ enTete, toast = () => {} }) {
  useLangue();
  const [L, setL] = React.useState(undefined);
  const [prefill, setPrefill] = React.useState('');
  const [occupe, setOccupe] = React.useState('');
  const refForm = React.useRef(null);
  const lire = React.useCallback(async () => {
    try {
      const r = await fetch('/api/compte?mode=acces-offerts', { headers: enTete(), cache: 'no-store' });
      const j = await r.json().catch(() => null);
      setL(r.ok && j && j.ok ? j : null);
    } catch (_) { setL(null); }
  }, [enTete]);
  React.useEffect(() => { lire(); }, [lire]);
  const appel = React.useCallback(async (corps) => {
    try {
      const r = await fetch('/api/compte?mode=acces-offerts', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTete() }, body: JSON.stringify(corps) });
      return await r.json().catch(() => ({ ok: false }));
    } catch (_) { return { ok: false }; }
  }, [enTete]);
  const retirer = async (t) => {
    setOccupe(t.owner);
    const j = await appel({ action: 'retirer', owner: t.owner });
    setOccupe('');
    if (j && j.ok) { toast(tr('accesOfferts.retire')); lire(); } else toast(erreurDe(j));
  };
  const prolonger = (t) => {
    setPrefill('');
    setTimeout(() => { setPrefill(t.email); try { refForm.current && refForm.current.scrollIntoView({ block: 'center', behavior: 'smooth' }); refForm.current && refForm.current.querySelector('[data-champ="jusquAu"]').focus(); } catch (_) {} }, 0);
  };
  const titre = tr('accesOfferts.titre');
  if (L === undefined) return null;
  if (L === null) return <GroupeIos titre={titre} data-acces-offerts="pas-su"><div className="vrm-pt-vide"><b>{tr('accesOfferts.pasLu')}</b><span>{tr('accesOfferts.pasLuDetail')}</span></div></GroupeIos>;
  if (!L.installe) return <GroupeIos titre={titre} data-acces-offerts="pas-installe"><div className="vrm-pt-vide"><b>{tr('accesOfferts.pasInstalle')}</b><span>{tr('accesOfferts.pasInstalleDetail')}</span></div></GroupeIos>;
  const liste = Array.isArray(L.testeurs) ? L.testeurs : [];
  const actifs = liste.filter((t) => t.actif).length;
  return (
    <div className="vrm-ao" data-acces-offerts="lu" data-acces-n={liste.length} data-acces-actifs={actifs}>
      <GroupeIos titre={titre} pied={tr('accesOfferts.pied')}>
        {!liste.length ? <div className="vrm-pt-vide" data-acces-vide=""><b>{tr('accesOfferts.aucun')}</b></div> : null}
        {liste.map((t) => (
          <div key={t.owner} className="vrm-ao-ligne" data-testeur={t.owner} data-actif={t.actif ? '1' : '0'}>
            <div className="vrm-ao-texte">
              <b className="vrm-ao-email">{t.email || '—'}</b>
              <span data-etat-testeur={t.actif ? 'actif' : t.retireLe ? 'retire' : 'echu'}>
                {t.actif ? tr('accesOfferts.jusquAu', { date: jourLong(t.jusquAu) })
                  : t.retireLe ? tr('accesOfferts.retireLe', { date: jourLong(t.retireLe) })
                  : tr('accesOfferts.echuLe', { date: jourLong(t.jusquAu) })}
                {t.note ? ' · ' + t.note : ''}
              </span>
            </div>
            <div className="vrm-pt-gestes vrm-ao-gestes">
              <button type="button" className="sb-lien" onClick={() => prolonger(t)} data-acces-prolonger={t.owner}>{t.actif ? tr('accesOfferts.prolonger') : tr('accesOfferts.rendre')}</button>
              {t.actif ? <button type="button" className="sb-touche" disabled={occupe === t.owner} aria-busy={occupe === t.owner || undefined} onClick={() => retirer(t)} data-acces-retirer={t.owner}>{tr('accesOfferts.retirer')}</button> : null}
            </div>
          </div>
        ))}
        <Formulaire appel={appel} email={prefill} refForm={refForm} onFait={(j) => { toast(tr('accesOfferts.offert', { date: jourLong(j.jusquAu) })); setPrefill(''); lire(); }}/>
      </GroupeIos>
    </div>
  );
}
