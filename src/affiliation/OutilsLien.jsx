// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « CHOISIR MON CODE », LES LIENS PAR CANAL ET « OÙ RECEVOIR MON ARGENT » (23 déc. 2026)
// Deux usages, une seule pièce : la page privée du créateur (`j` = son jeton, sans session) et l'écran Parrainage
// (session). Tout passe par `mode=affiliation` : le serveur juge le code (réservé, marque, injure, sosie, pris) et
// chiffre l'IBAN ; l'écran ne voit jamais que les 4 derniers signes. Les refus sont dits avec leur geste.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import './affiliation.css';

const ROUTE = '/api/compte?mode=affiliation';
const RAISONS = ['forme', 'reserve', 'interdit', 'pris', 'ressemble', 'deja-a-toi', 'trop', 'parent', 'ferme', 'sans-072', 'iban', 'titulaire', 'lien', 'session'];
export const phraseRefus = (raison) => tr(RAISONS.includes(raison) ? 'affl.refus.' + raison : 'affl.refus.autre');

async function appel(url, o, entetes) {
  try {
    const r = await fetch(url, { ...o, headers: { ...(o && o.headers), ...(entetes ? entetes() : {}) }, cache: 'no-store', credentials: 'omit' });
    return { status: r.status, j: await r.json().catch(() => null) };
  } catch (_) { return { status: 0, j: null }; }
}

export function ChoisirCode({ j = '', entetes = null, codeActuel = '', onFait = null }) {
  const [code, setCode] = React.useState('');
  const [canal, setCanal] = React.useState('');
  const [etat, setEtat] = React.useState(null);
  const [lien, setLien] = React.useState('');
  const envoyer = async (avecCanal) => {
    setEtat('envoi');
    const corps = { action: 'code', code: avecCanal ? codeActuel : code, ...(avecCanal ? { canal } : {}), ...(j ? { j } : {}) };
    const { status, j: r } = await appel(ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }, entetes);
    if (status === 200 && r && r.ok) { setEtat('ok'); setLien(r.lien || ''); setCode(''); setCanal(''); if (onFait) onFait(r); return; }
    setEtat(status === 0 ? 'refus:autre' : 'refus:' + ((r && r.raison) || 'autre'));
  };
  const partager = async () => { try { if (typeof navigator.share === 'function') await navigator.share({ url: lien }); else await navigator.clipboard.writeText(lien); } catch (_) {} };
  const propre = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (
    <section className="vrm-affl" data-affl-code="" data-affl-etat={etat || ''}>
      <h2 className="vrm-affl-titre">{tr('affl.code.titre')}</h2>
      <p className="vrm-affl-note">{tr('affl.code.regle')}</p>
      <div className="vrm-affl-ligne">
        <input className="vrm-affl-champ" value={code} maxLength={20} onChange={(e) => setCode(propre(e.target.value))} placeholder={tr("affl.ex.code")} aria-label={tr('affl.code.titre')} data-affl-code-champ=""/>
        <button type="button" className="sb-touche" disabled={code.length < 4 || etat === 'envoi'} onClick={() => envoyer(false)} data-affl-code-envoyer="">{tr('affl.code.choisir')}</button>
      </div>
      {codeActuel ? (<>
        <p className="vrm-affl-note">{tr('affl.canal.regle', { code: codeActuel })}</p>
        <div className="vrm-affl-ligne">
          <input className="vrm-affl-champ" value={canal} maxLength={12} onChange={(e) => setCanal(propre(e.target.value))} placeholder={tr("affl.ex.canal")} aria-label={tr('affl.canal.titre')} data-affl-canal-champ=""/>
          <button type="button" className="sb-touche" disabled={canal.length < 2 || etat === 'envoi'} onClick={() => envoyer(true)} data-affl-canal-envoyer="">{tr('affl.canal.creer')}</button>
        </div>
      </>) : null}
      {etat === 'ok' ? (
        <p className="vrm-affl-ok" role="status" data-affl-ok="">{tr('affl.code.fait')} <code>{lien}</code> <button type="button" className="sb-lien" onClick={partager}>{tr('affl.partager')}</button></p>
      ) : null}
      {etat && etat.startsWith('refus:') ? <p className="vrm-affl-refus" role="alert" data-affl-refus={etat.slice(6)}>{phraseRefus(etat.slice(6))}</p> : null}
      <p className="vrm-affl-note">{tr('affl.code.alias')}</p>
    </section>
  );
}

export function MonIban({ j = '', entetes = null }) {
  const [lu, setLu] = React.useState(undefined);
  const [iban, setIban] = React.useState('');
  const [titulaire, setTitulaire] = React.useState('');
  const [etat, setEtat] = React.useState(null);
  const lire = React.useCallback(async () => {
    const { status, j: r } = await appel(j ? `${ROUTE}&quoi=iban-createur&j=${encodeURIComponent(j)}` : `${ROUTE}&quoi=mon-iban`, {}, entetes);
    setLu(status === 200 && r ? r : null);
  }, [j, entetes]);
  React.useEffect(() => { lire(); }, [lire]);
  const poser = async (retirer) => {
    setEtat('envoi');
    const corps = retirer ? { action: 'iban', retirer: true } : { action: 'iban', iban, titulaire };
    if (j) corps.j = j;
    const { status, j: r } = await appel(ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }, entetes);
    if (status === 200) { setEtat('ok'); setIban(''); lire(); return; }
    setEtat('refus:' + ((r && r.raison) || 'autre'));
  };
  const masque = lu && lu.iban ? lu.iban.masque : '';
  // (26 déc., promesses n° 138) Le virement pas encore ouvert (clé ou table absente, dit par le serveur) : une phrase claire AVANT de
  // saisir un IBAN, jamais un refus sec après. Un IBAN déjà posé reste visible et retirable.
  if (lu && !masque && (lu.ouvert !== true)) return (
    <section className="vrm-affl" data-affl-iban="bientot">
      <h2 className="vrm-affl-titre">{tr('affl.iban.titre')}</h2>
      <p className="vrm-affl-note" role="status">{tr('affl.iban.bientot')}</p>
    </section>
  );
  return (
    <section className="vrm-affl" data-affl-iban={lu === undefined ? 'lecture' : lu ? (masque ? 'pose' : 'vide') : 'pas-su'}>
      <h2 className="vrm-affl-titre">{tr('affl.iban.titre')}</h2>
      <p className="vrm-affl-note">{tr('affl.iban.regle')}</p>
      {lu === null ? <p className="vrm-affl-note">{tr('affl.pasSu')}</p> : null}
      {masque ? <p className="vrm-affl-ok" data-affl-iban-masque="">{tr('affl.iban.pose', { masque })} <button type="button" className="sb-lien" onClick={() => poser(true)}>{tr('affl.iban.retirer')}</button></p> : null}
      <div className="vrm-affl-pile">
        <input className="vrm-affl-champ" value={titulaire} maxLength={70} onChange={(e) => setTitulaire(e.target.value)} placeholder={tr('affl.iban.titulaire')} aria-label={tr('affl.iban.titulaire')} autoComplete="name"/>
        <input className="vrm-affl-champ" value={iban} maxLength={42} onChange={(e) => setIban(e.target.value.toUpperCase())} placeholder={tr("affl.ex.iban")} aria-label={tr("affl.iban.champ")} autoComplete="off" inputMode="text" data-affl-iban-champ=""/>
        <button type="button" className="sb-touche" disabled={iban.replace(/\s/g, '').length < 14 || titulaire.trim().length < 2 || etat === 'envoi'} onClick={() => poser(false)} data-affl-iban-envoyer="">{masque ? tr('affl.iban.changer') : tr('affl.iban.poser')}</button>
      </div>
      {etat && etat.startsWith('refus:') ? <p className="vrm-affl-refus" role="alert" data-affl-refus={etat.slice(6)}>{phraseRefus(etat.slice(6))}</p> : null}
      <p className="vrm-affl-note">{tr('affl.iban.secret')}</p>
    </section>
  );
}
