// ── src/messages/StatutExtension.jsx — la ligne « Extension » en tête de Messages (28 nov., messages-parfaits) ──────────────
// Trois états VRAIS et DATÉS (règle : src/messages/statutExtension.js) : connectée et à jour · connectée mais différente
// (version, compte) · pas joignable. Revérifiée à l'ouverture de Messages, toutes les 30 s tant que l'écran est montré, et
// sur « Revérifier » ; avant chaque geste, la porte revérifie elle-même (src/agir/porte.js `poserReverifAgir`).
// `useStatutExtension()` est LA source de l'intertitre « Compte de l'onglet » (une seule règle, plus deux qui se contredisent).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useFaitsAgir } from '../agir/porte.js';
import { reverifierExtension, extensionVerifiee, onVmrExt } from '../App.jsx';
import { statutExtension } from './statutExtension.js';
import { BoutonIcone } from '../natif/Bouton.jsx';
import { Icon } from '../App.jsx';

export function useStatutExtension({ verifier = false } = {}) {
  const faits = useFaitsAgir();
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const [enCours, setEnCours] = React.useState(false);
  // (29 déc., revue messages) Le tic de 5 s ne redessine que si le statut CHANGE (et jamais onglet caché) : Messages entier ne se
  //    refait plus toutes les 5 s pour rien. Un message de l'extension (`onVmrExt`) redessine toujours.
  const dernier = React.useRef({ faits: null, sig: '' });
  dernier.current.faits = faits;
  React.useEffect(() => { const off = onVmrExt(maj);
    const tic = () => { if (typeof document !== 'undefined' && document.hidden) return; const v = extensionVerifiee(); const f = dernier.current.faits;
      let sig = ''; try { sig = JSON.stringify(statutExtension({ faits: f, at: v.at, essai: v.essai, maintenant: Date.now(), comptes: (f && f.noms && f.noms.vinted) || {} })); } catch (_) { sig = String(Date.now()); }
      if (sig !== dernier.current.sig) maj(); };
    const t = setInterval(tic, 5000); return () => { clearInterval(t); if (typeof off === 'function') off(); }; }, []);
  const revoir = React.useCallback(async () => { setEnCours(true); try { await reverifierExtension(2500); } finally { setEnCours(false); maj(); } }, []);
  React.useEffect(() => {
    if (!verifier) return undefined;
    revoir();
    const t = setInterval(() => { if (typeof document === 'undefined' || !document.hidden) reverifierExtension(2500).then(maj, maj); }, 30000);
    const vu = () => { if (!document.hidden) revoir(); };
    document.addEventListener('visibilitychange', vu);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vu); };
  }, [verifier, revoir]);
  const v = extensionVerifiee();
  const comptes = (faits && faits.noms && faits.noms.vinted) || {};
  const s = statutExtension({ faits, at: v.at, essai: v.essai, maintenant: Date.now(), comptes });
  try { dernier.current.sig = JSON.stringify(s); } catch (_) { dernier.current.sig = ''; }
  return { ...s, enCours, revoir };
}

const heure = (t) => { try { return new Date(t).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (_) { return ''; } };

// (1er déc., debutant-2 — revue « débutant en 3 secondes ») LE GESTE qui débloque, selon le code de la règle (rien d'autre
// ne change : mêmes états, mêmes codes). Au téléphone, l'extension est celle de l'ordinateur : ni « Ouvrir Vinted » ni
// « Installer » (ils ne changeraient rien ici) — « Revérifier » seul.
const OUVRIR_VINTED = new Set(['sans-onglet', 'onglet-passu', 'sans-reponse', 'muette', 'ancien']);
export function gesteStatut(code) {
  if (OUVRIR_VINTED.has(code)) return 'vinted';
  if (code === 'absente' || code === 'ailleurs') return 'installer';
  if (code === 'maj' || code === 'retard' || code === 'perime' || code === 'vrm' || code === 'autre-vrm' || code === 'plusieurs') return 'extension';
  if (code === 'compte-non-relie') return 'comptes';
  return '';
}
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };

// (1er déc., debutant-2 — Julien : « simple mais belle ») UNE ligne d'état discrète (plus de carte en tête qui écrase la liste) :
// le point, le titre court (et le compte de l'onglet quand c'est bon), le geste qui débloque, « Revérifier » en icône. La phrase
// entière de la règle passe sous « Pourquoi ? » (toucher le titre) — rien n'est retiré, tout est rangé.
export function StatutExtensionMessages({ pastille = false } = {}) {
  const s = useStatutExtension({ verifier: true });
  const [ouvert, setOuvert] = React.useState(false);
  const vars = { compte: '—', version: '', attendue: '', email: '', garder: '', ou: '', autre: '', s: 0, ...(s.vars || {}) };
  const quand = s.at ? tr('mparf.statut.verifie', { h: heure(s.at) }) : '';
  // « L'extension est dans {ou} » sans {ou} connu : la phrase sans le trou.
  const cle = s.code === 'ailleurs' && !vars.ou ? 'deb2.statut.ailleurs' : s.cle;
  const geste = gesteStatut(s.code);
  const idPhrase = 'n-msg-statut-pourquoi';
  return (
    <div className={'n-msg-statut' + (pastille ? ' n-msg-statut-pastille' : '')} data-msg-statut-pastille={pastille ? '' : undefined} role="status" aria-live="polite" data-msg-statut={s.etat} data-msg-statut-code={s.code} data-msg-statut-compte={s.compte || undefined} data-msg-statut-at={s.at ? String(s.at) : ''} data-msg-statut-ouvert={ouvert ? '1' : '0'}>
      <div className="n-msg-statut-l">
        <span className="n-msg-statut-point" aria-hidden="true"/>
        <button type="button" className="n-msg-statut-t" aria-expanded={ouvert ? 'true' : 'false'} aria-controls={idPhrase} onClick={() => setOuvert((x) => !x)} data-msg-statut-pourquoi="">
          <b>{tr('mparf.statut.' + (s.etat === 'ok' ? 'titreOk' : s.etat === 'ecart' ? 'titreEcart' : s.etat === 'injoignable' ? 'titreInjoignable' : 'titreVerif'))}</b>
          {s.etat === 'ok' && vars.compte && vars.compte !== '—' ? <span className="n-msg-statut-compte">{' · ' + vars.compte}</span> : null}
          {s.etat === 'ok' && quand ? <small className="n-msg-statut-quand">{' · ' + quand}</small> : null}
          <span className="n-msg-statut-aide" aria-hidden="true">?</span>
        </button>
        {geste === 'vinted' ? <a className="n-msg-statut-geste" href="https://www.vinted.fr/" target="_blank" rel="noreferrer" data-msg-statut-geste="vinted">{tr('mpro.ouvrir', { site: 'Vinted' })}</a>
          : geste === 'installer' || geste === 'extension' ? <button type="button" className="n-msg-statut-geste" data-msg-statut-geste={geste} onClick={() => aller('?tab=extension')}>{tr(geste === 'installer' ? 'deb2.statut.installer' : 'deb2.statut.voir')}</button>
          : geste === 'comptes' ? <button type="button" className="n-msg-statut-geste" data-msg-statut-geste="comptes" onClick={() => aller('?tab=vintedaccounts')}>{tr('commun.relierCompte')}</button> : null}
        <BoutonIcone libelle={tr('mparf.statut.revoir')} icone={<Icon name="sync" size={18}/>} onClick={s.revoir} indisponible={!!s.enCours} attrs={{ 'data-msg-statut-revoir': '', 'aria-busy': s.enCours ? 'true' : undefined }}/>
      </div>
      {ouvert ? <p className="n-msg-statut-phrase" id={idPhrase} data-msg-statut-phrase="">{tr(cle, vars)}{s.etat !== 'ok' && quand ? <small className="n-msg-statut-quand">{' · ' + quand}</small> : null}</p> : null}
    </div>
  );
}
export default StatutExtensionMessages;
