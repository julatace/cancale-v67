// ── « ÉCHÉANCES DANS L'AGENDA » — Paramètres → Notifications (10 nov., lot H) ──
// Un lien d'abonnement (.ics) que Calendrier iPhone ou Google Agenda relisent
// tout seuls : déclaration URSSAF, colis à déposer, retraits qui expirent —
// seulement des dates LUES (api/_lib/agenda-ics.js). Le lien porte un jeton
// secret créé par le serveur ; « Changer le lien » tue l'ancien, « Couper » tue tout.
// Trois états : `undefined` en cours · `{erreur}` pas su · `{actif, url}` lu.
import React from 'react';
import { BoutonBase as Bouton } from './Bouton.jsx';
import { webcal, googleAgenda } from '../agendaEcheances.js';
import './agenda-echeances.css';
import { tr } from '../i18n/index.js';

// (17 déc., traductions-17dec) Les libellés par tr('pp17.ag.<id>'), lus au rendu.
// (11 nov.) Les rappels qu'il a posés lui-même (« Me le rappeler »), à 9 h.
const CE_QUI_Y_EST = ['urssaf', 'envoi', 'retrait', 'rappel'];

export default function AgendaEcheances({ enTete = () => ({}), toast = () => {}, confirmer = async () => true, envoyer, ouvrir }) {
  const f = envoyer || ((...a) => fetch(...a));
  // Un lien touché (pas `location.href`) : la page reste en place si aucune app ne prend webcal://.
  const aller = ouvrir || ((u) => { try { const l = document.createElement('a'); l.href = u; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove(); } catch (_) {} });
  const [etat, setEtat] = React.useState(undefined);
  const [occupe, setOccupe] = React.useState('');
  const appel = React.useCallback(async (init) => {
    try {
      const r = await f('/api/compte?mode=agenda', { ...(init || {}), headers: { ...enTete(), ...(init && init.body ? { 'Content-Type': 'application/json' } : {}) } });
      const j = await r.json().catch(() => null);
      return r.status === 200 && j && j.ok === true ? { actif: !!j.actif, url: String(j.url || '') } : { erreur: (j && j.message) || tr('pp17.ag.erreur') };
    } catch (_) { return { erreur: tr('pp17.ag.reseau') }; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => { appel().then(setEtat); }, [appel]);
  const agir = async (action) => {
    setOccupe(action);
    const r = await appel({ method: 'POST', body: JSON.stringify({ action }) });
    setOccupe('');
    if (r.erreur) { toast('⚠️ ' + r.erreur, 'err'); return null; }
    setEtat(r);
    return r;
  };
  const ajouter = async () => {
    const r = etat && etat.actif ? etat : await agir('creer');
    if (r && r.url) aller(webcal(r.url));
  };
  const copier = async () => {
    try { await navigator.clipboard.writeText(etat.url); toast(tr('td.lienCopie2'), 'ok'); } catch (_) { toast(tr('td.copieImpossibleIciAppuie'), 'info'); }
  };
  const changer = async () => {
    if (!(await confirmer({ title: tr('pp17.ag.changer.titre'), desc: tr('pp17.ag.changer.desc'), ok: tr('pp17.ag.changer'), cancel: tr('pp17.annuler') }))) return;
    if (await agir('regenerer')) toast(tr('td.nouveauLienAjouteAgenda'), 'ok');
  };
  const couper = async () => {
    if (!(await confirmer({ title: tr('pp17.ag.couper.titre'), desc: tr('pp17.ag.couper.desc'), ok: tr('pp17.sms.couper'), cancel: tr('pp17.annuler'), danger: true }))) return;
    if (await agir('couper')) toast(tr('td.lienCoupe'), 'ok');
  };
  const actif = !!(etat && !etat.erreur && etat.actif);
  return (
    <div className="vrm-agenda" data-agenda={etat === undefined ? 'lecture' : etat.erreur ? 'pas-su' : actif ? 'actif' : 'inactif'}>
      <div className="vrm-sec-liste">
        {CE_QUI_Y_EST.map((id) => [id, tr('pp17.ag.' + id), tr('pp17.ag.' + id + '.sous')]).map(([id, titre, sous]) => (
          <div key={id} className="vrm-sec-ligne" data-agenda-type={id}>
            <span className="vrm-agenda-date" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/></svg></span>
            <div className="vrm-sec-corps"><span className="vrm-sec-titre">{titre}</span><span className="vrm-sec-sous">{sous}</span></div>
          </div>
        ))}
      </div>
      <p className="vrm-agenda-note">{tr('pp17.ag.note')}</p>
      {etat === undefined ? <div className="vrm-sec-liste"><div className="vrm-sec-vide">…</div></div>
        : etat.erreur ? (
          <div className="vrm-sec-liste"><div className="vrm-sec-ligne" data-agenda-erreur=""><div className="vrm-sec-corps"><span className="vrm-sec-sous" style={{ whiteSpace: 'normal' }}>{etat.erreur}</span></div><button type="button" className="vrm-sec-bouton" onClick={() => { setEtat(undefined); appel().then(setEtat); }}>{tr('pp17.reessayer')}</button></div></div>
        ) : (
          <div className="vrm-agenda-actions">
            {actif
              ? <Bouton variante="primaire" plein icone="calendar" href={webcal(etat.url)} data-agenda-ajouter="">{tr('pp17.ag.ajouter')}</Bouton>
              : <Bouton variante="primaire" plein icone="calendar" occupe={occupe === 'creer'} onClick={ajouter} data-agenda-ajouter="">{tr('pp17.ag.ajouter')}</Bouton>}
            {actif && <Bouton variante="secondaire" plein href={googleAgenda(etat.url)} target="_blank" rel="noopener noreferrer" data-agenda-google="">{tr('pp17.ag.google')}</Bouton>}
            {actif && (
              <div className="vrm-agenda-gestes">
                <button type="button" className="vrm-lien-action" onClick={copier} data-agenda-copier="">{tr('pp17.ag.copier')}</button>
                <button type="button" className="vrm-lien-action" onClick={changer} disabled={!!occupe} data-agenda-changer="">{tr('pp17.ag.changer')}</button>
                <button type="button" className="vrm-lien-action" onClick={couper} disabled={!!occupe} data-agenda-couper="">{tr('pp17.sms.couper')}</button>
              </div>
            )}
          </div>
        )}
    </div>
  );
}
