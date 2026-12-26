// ═══════════════════════════════════════════════════════════════════════════
// LA LIGNE AMBRE « Vinted a changé sa page des ventes : VRM ne la lit plus, on
// corrige » (11 nov., ext. 5.357). Règle : src/formeVinted.js.
//   · Paramètres → « Tout va bien ? » (`lieu="tvb"`) : tant que c'est vrai ;
//   · Ma journée (`lieu="journee"`) : UNE fois — « Compris » la range pour CE
//     changement (une autre page touchée, ou un autre champ, reparaît).
// Lecture : les petites lignes `harvest_*_forme_inconnue`, projetées. Rien n'est écrit en base.
// (24 déc., bulle-forme-24dec) S'y ajoutent les écarts de LECTURE de la vigie (fiches des navigateurs, déjà lues par la
// porte) qui cassent VRAIMENT une lecture (src/secours/vigieLecture.js) — dits ICI, avec leur effet et leur date, et plus
// jamais en pastille flottante par-dessus Aujourd'hui.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { FILTRE_FORMES, SELECT_FORMES, alertesForme } from './formeVinted.js';
import { lireTout } from './App.jsx';
import { useFaitsAgir } from './agir/porte.js';
import { alertesVigie, FILTRE_TEMOINS, SELECT_TEMOINS } from './secours/vigieLecture.js';
import { localeCourante } from './i18n/index.js';
import { tr } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import './styles-forme-vinted.css';

const CLE_VUES = 'vrm_forme_vinted_vue';
const lireVues = () => { try { const v = JSON.parse(localStorage.getItem(CLE_VUES) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (_) { return []; } };
const ecrireVues = (l) => { try { localStorage.setItem(CLE_VUES, JSON.stringify(l.slice(-40))); } catch (_) {} };

// undefined = on lit · null = pas su · liste (vide = rien à dire).
export function useAlertesForme(tour = 0) {
  const [rows, setRows] = React.useState(undefined);
  const [temoins, setTemoins] = React.useState(undefined);
  const faits = useFaitsAgir();
  const appareils = faits ? faits.appareils : undefined;
  React.useEffect(() => {
    let mort = false;
    lireTout(`${FILTRE_FORMES}&select=${SELECT_FORMES}`).catch(() => null).then((r) => { if (!mort) setRows(r); });
    lireTout(`${FILTRE_TEMOINS}&select=${SELECT_TEMOINS}`).catch(() => null).then((r) => { if (!mort) setTemoins(r); });
    return () => { mort = true; };
  }, [tour]);
  return React.useMemo(() => {
    if (rows === undefined) return undefined;
    const a = alertesForme(rows);
    // La vigie : « pas su » (navigateurs ou lectures pas lus) n'affirme rien ; elle ne cache jamais les lignes ci-dessus.
    const v = alertesVigie({ appareils, temoins, maintenant: Date.now() }) || [];
    if (a === null && !v.length) return null;
    const vus = new Set((a || []).map((x) => x.page));
    return [...(a || []), ...v.filter((x) => !vus.has(x.page))];
  }, [rows, temoins, appareils]);
}
const dateCourte = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const CLES_VIGIE = { commandes: 'rt.forme.vigie.commandes', annonces: 'rt.forme.vigie.annonces', messagerie: 'rt.forme.vigie.messagerie', profil: 'rt.forme.vigie.profil' };
const texteAlerte = (a) => (a.source === 'vigie'
  ? (CLES_VIGIE[a.page] ? tr(CLES_VIGIE[a.page], { date: dateCourte(a.depuis) }) : a.texte)
  : (CLES_FORME[a.page] ? tr(CLES_FORME[a.page]) : a.texte));

// (7 déc., revue textes/boutons) La phrase dans la langue affichée, par page (la règle garde sa phrase française, `texteForme`).
const CLES_FORME = { ventes: 'rt.forme.ventes', achats: 'rt.forme.achats', annonces: 'rt.forme.annonces', messagerie: 'rt.forme.messagerie', profil: 'rt.forme.profil', 'porte-monnaie': 'rt.forme.porteMonnaie' };
export function LignesForme({ alertes, lieu, onCompris }) {
  useLangue();
  if (!alertes || !alertes.length) return null;
  return (
    <div className="vrm-forme-vinted" data-forme-vinted={lieu} data-forme-pages={alertes.map((a) => a.page).join(',')} role="status">
      {alertes.map((a) => (
        <p key={a.page} className="vrm-forme-ligne" data-forme-page={a.page} data-forme-source={a.source || 'forme'}>
          <span className="vrm-forme-point" aria-hidden="true" />
          <span>{texteAlerte(a)}</span>
        </p>
      ))}
      {onCompris ? <button type="button" className="vrm-lien-action vrm-forme-compris" data-forme-compris="" onClick={onCompris}>{tr('rt.compris')}</button> : null}
    </div>
  );
}

// Ma journée : dite une fois.
export default function AlerteFormeVinted() {
  const alertes = useAlertesForme();
  const [vues, setVues] = React.useState(lireVues);
  if (!alertes) return null;   // on lit, ou pas su : rien n'est affirmé
  const montrees = alertes.filter((a) => !vues.includes(a.cle));
  const compris = () => { const l = [...new Set([...vues, ...montrees.map((a) => a.cle)])]; ecrireVues(l); setVues(l); };
  return <LignesForme alertes={montrees} lieu="journee" onCompris={compris} />;
}
