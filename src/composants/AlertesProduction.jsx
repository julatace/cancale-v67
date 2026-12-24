// ════════════════════════════════════════════════════════════════════════════
//  « ALERTES » — Paramètres → Tout va bien ? (11 nov., lot alertes-production)
// ════════════════════════════════════════════════════════════════════════════
// Au PROPRIÉTAIRE seulement (la route refuse les autres, 403 ⇒ rien n'est
// affiché) : les dernières alertes de production et un interrupteur par type
// (`/api/compte?mode=alertes`, règle : api/_lib/alertes-production.js).
// Trois états : en cours · pas su (« Réessayer ») · lu. Un interrupteur dont
// l'écriture n'est pas confirmée revient à son état lu.
import React from 'react';
import { GroupeIos, RangeeIos } from './Ios.jsx';
import { tr, date as dateI18n, localeCourante } from '../i18n/index.js';

export const TYPES_ALERTES = [
  ['plantage', 'Un écran plante', 'Chez un vendeur, erreur ou écran tombé.'],
  ['emails', 'Réception des e-mails', 'Silence anormal ou refus en série.'],
  ['colis', 'Vérification des colis', 'Passage en panne, transporteur refusé.'],
  ['sante', 'Santé de VRM', 'Base, connexion, envoi, notifications.'],
  // (1er déc., lot sonde-captures) api/_lib/sonde-captures.js — les libellés par tr() au rendu.
  ['captures', 'lecture.alerte.titre', 'lecture.alerte.detail'],
];
const libelle = (x) => (/^lecture\./.test(x) ? tr(x) : x);
const quand = (iso) => {
  const t = Date.parse(iso || '');
  if (!t) return '';
  const d = new Date(t);
  const auj = new Date().toDateString() === d.toDateString();
  try { return auj ? `à ${d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' })}` : `le ${d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' })}`; } catch (_) { return ''; }
};

const ESPACE = { display: 'grid', gap: 20, marginTop: 20 };

export function AlertesProduction({ entetes, fetcher = (typeof fetch === 'function' ? fetch.bind(globalThis) : null) }) {
  const [etat, setEtat] = React.useState(undefined);   // undefined · null (pas su) · 'refuse' · objet
  const [envoi, setEnvoi] = React.useState('');
  const lire = React.useCallback(async () => {
    setEtat(undefined);
    try {
      const r = await fetcher('/api/compte?mode=alertes', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      if (r.status === 403) { setEtat('refuse'); return; }
      const j = await r.json().catch(() => null);
      setEtat(r.ok && j && j.ok === true && Array.isArray(j.alertes) ? j : null);
    } catch (_) { setEtat(null); }
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const basculer = async (type, actif) => {
    if (!etat || typeof etat !== 'object') return;
    const avant = etat;
    setEnvoi(type);
    setEtat({ ...etat, reglages: { ...etat.reglages, [type]: actif } });
    try {
      const r = await fetcher('/api/compte?mode=alertes', { method: 'POST', headers: { ...(entetes ? entetes() : {}), 'Content-Type': 'application/json' }, body: JSON.stringify({ type, actif }) });
      const j = await r.json().catch(() => null);
      setEtat(r.ok && j && j.ok === true ? j : avant);
    } catch (_) { setEtat(avant); }
    setEnvoi('');
  };
  if (etat === 'refuse') return null;
  if (etat === undefined) return <div data-alertes-prod="lecture" style={ESPACE}><GroupeIos titre={tr('td.t.alertesSurTonIphone')}><RangeeIos titre={tr('sp.lecture')}/></GroupeIos></div>;
  if (etat === null) return (
    <div data-alertes-prod="pas-su" style={ESPACE}>
      <GroupeIos titre={tr('td.t.alertesSurTonIphone')} pied="Pas su : le serveur n’a pas répondu.">
        <RangeeIos titre={tr('natif.copie.reessayer')} onClick={lire} data-alertes-reessayer=""/>
      </GroupeIos>
    </div>
  );
  const { reglages = {}, alertes = [] } = etat;
  return (
    <div data-alertes-prod={alertes.length} style={ESPACE}>
      <GroupeIos titre={tr('td.t.alertesSurTonIphone')} pied="Une alerte par heure au plus, sans rien d’un vendeur.">
        {TYPES_ALERTES.map(([t, titre, detail]) => (
          <RangeeIos key={t} titre={libelle(titre)} detail={libelle(detail)} data-alerte-type={t}
            interrupteur={{ on: reglages[t] !== false, disabled: envoi === t, label: libelle(titre), onChange: (v) => basculer(t, v), attrs: { 'data-alerte-interrupteur': t } }}/>
        ))}
      </GroupeIos>
      <LitigesStripe litiges={etat.litiges}/>
      <LecturesVinted captures={etat.captures}/>
      <GroupeIos titre={tr('td.t.dernieresAlertes')} pied={alertes.length ? 'Gardées 30 jours.' : null}>
        {!alertes.length ? <RangeeIos titre={tr('td.t.aucuneAlerteCes30')} data-alertes-vide=""/> : alertes.map((a) => (
          <RangeeIos key={a.cle} titre={a.titre} data-alerte={a.cle} data-alerte-nature={a.nature} data-alerte-n={a.n}
            detail={[a.corps, [quand(a.dernier), a.coupe ? 'coupée' : a.attente ? 'pas encore envoyée' : a.notifieA ? `envoyée ${quand(a.notifieA)}` : ''].filter(Boolean).join(' · ')].filter(Boolean).join(' — ')}
            valeur={`${a.n}×`} ton={a.nature !== 'muette' && Date.now() - (Date.parse(a.dernier || '') || 0) < 864e5 ? 'geste' : undefined}/>
        ))}
      </GroupeIos>
    </div>
  );
}
// (1er déc., lot sonde-captures) Chaque type de lecture Vinted : sa dernière écriture sur tous les comptes
// actifs, et ce qui répond 404/410 (`captures` de ?mode=alertes, api/_lib/sonde-captures.js `capturesProprietaire`).
// Absent ⇒ rien (la sonde n'est pas encore passée) ; périmé ⇒ « pas su », jamais « tout va bien ».
const jourCourt = (iso) => (iso ? dateI18n(iso, { day: 'numeric', month: 'short' }) : '');
export function LecturesVinted({ captures }) {
  if (!captures || typeof captures !== 'object' || !Array.isArray(captures.types)) return null;
  if (captures.perime) return <GroupeIos titre={tr('lecture.pro.titre')}><RangeeIos titre={tr('lecture.pro.perime')} data-lectures-vinted="perime"/></GroupeIos>;
  return (
    <>
    <GroupeIos titre={tr('lecture.pro.titre')} pied={tr('lecture.pro.pied')}>
      {captures.types.map((t) => (
        <RangeeIos key={t.type} titre={tr('lecture.pro.type.' + t.type)} data-lecture-type={t.type} data-lecture-etat={t.etat}
          valeur={t.etat === 'panne' ? tr('lecture.pro.panne', { date: jourCourt(t.dernier) }) : t.etat === 'ok' && t.dernier ? tr('lecture.pro.ok', { date: jourCourt(t.dernier) }) : tr('lecture.pro.passu')}
          ton={t.etat === 'panne' ? 'geste' : undefined}/>
      ))}
      {(captures.adresses || []).map((a) => (
        <RangeeIos key={a.cle} titre={a.cle} data-lecture-adresse={a.cle} valeur={tr('lecture.pro.adresse', { st: a.st || '—', n: a.comptes || a.navigateurs || 0 })} ton="geste"/>
      ))}
    </GroupeIos>
    <ChangementsVinted changements={captures.changements}/>
    </>
  );
}
// (19 déc., ext. 5.718 `routesadaptatives`) « CHANGEMENTS DE VINTED » : ce que Vinted a changé (notion, ancienne adresse →
// nouvelle) et si VRM a repris seul — au propriétaire seul, sans rien d'un vendeur. Rien vu ⇒ rien (pas de groupe vide).
export function ChangementsVinted({ changements }) {
  const l = Array.isArray(changements) ? changements.filter((c) => c && c.notion && c.de) : [];
  if (!l.length) return null;
  return (
    <GroupeIos titre={tr('lecture.pro.changements')} pied={tr('lecture.pro.changementsPied')}>
      {l.map((c) => (
        <RangeeIos key={`${c.notion}|${c.de}|${c.vers || ''}`} titre={`${tr('lecture.pro.type.' + c.notion)} · ${c.de}${c.vers ? ' → ' + c.vers : ''}`}
          data-changement-vinted={c.notion} data-changement-repris={c.repris ? '1' : '0'}
          detail={[c.st ? `${c.st}` : '', jourCourt(c.dernier)].filter(Boolean).join(' · ')}
          valeur={c.repris ? tr('lecture.pro.repris') : tr('lecture.pro.pasRepris')} ton={c.repris ? undefined : 'geste'}/>
      ))}
    </GroupeIos>
  );
}
// (24 déc., D6) « LITIGES STRIPE » : un client conteste un paiement d'abonnement (`charge.dispute.created`, carte rangée par
// api/_lib/litiges-stripe.js). Au propriétaire seul : l'identifiant du client Stripe, le montant, la date ; toucher ouvre le
// litige dans Stripe. Rien n'est coupé par VRM : c'est lui qui décide. Aucun litige ⇒ rien ; `null` ⇒ « pas su ».
const montantDevise = (c, devise) => {
  if (!Number.isInteger(c) || !devise) return '—';
  try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: String(devise).toUpperCase() }).format(c / 100); } catch (_) { return '—'; }
};
export function LitigesStripe({ litiges }) {
  if (litiges === undefined) return null;
  if (litiges === null) return <GroupeIos titre={tr('litige.pro.titre')}><RangeeIos titre={tr('litige.pro.passu')} data-litiges-stripe="pas-su"/></GroupeIos>;
  const l = Array.isArray(litiges) ? litiges.filter((x) => x && x.id) : [];
  if (!l.length) return null;
  return (
    <GroupeIos titre={tr('litige.pro.titre')} pied={tr('litige.pro.pied')}>
      {l.map((x) => (
        <RangeeIos key={x.id} data-litige={x.id} data-litige-montant={Number.isInteger(x.montant) ? x.montant : ''}
          titre={x.client ? tr('litige.pro.client', { client: x.client }) : tr('litige.pro.clientPasSu')}
          detail={[jourCourt(x.cree), tr('litige.pro.ouvrir')].filter(Boolean).join(' · ')}
          valeur={montantDevise(x.montant, x.devise)} ton="geste"
          onClick={x.lien ? () => { try { window.open(x.lien, '_blank', 'noopener,noreferrer'); } catch (_) {} } : undefined}/>
      ))}
    </GroupeIos>
  );
}
export default AlertesProduction;
