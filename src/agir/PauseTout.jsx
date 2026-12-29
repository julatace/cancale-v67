// ════════════════════════════════════════════════════════════════════════════
// « TOUT METTRE EN PAUSE » DEPUIS L'APP (23 déc., ext. 5.778 `pausetout`, Julien : « Les 8 », idée 4)
// ════════════════════════════════════════════════════════════════════════════
// Dans « Mes comptes », sous « Maintenant » : UN toucher arrête toutes les écritures de l'extension de l'ordinateur allumé
// (tous les comptes, tous les sites : la file, les republications programmées, les automatismes) ; les lectures continuent.
// « Reprendre » remet tout comme avant ; rien n'est relancé tout seul ; ce que VRM a sauté est dit (le nombre ici, la liste
// dans le panneau de l'extension). L'app n'agit pas elle-même : UNE commande « pauseTout » (`envoyerGeste`, la porte
// `peutAgir`), exécutée par l'extension qui a ce compte dans son onglet. Pas de confirmation (rien de risqué, §2.10).
// L'état vient de la présence de l'ordinateur (`data->pt`, posée par l'extension) : absente ⇒ rien n'est affirmé (« pas su »
// ne vaut pas « en marche ») ; une extension plus ancienne ⇒ le bouton éteint dit « Mets l'extension à jour » (la porte).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Rangee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { relireSiVisible } from '../rythmeLectures.js';
import { signalFrais } from '../aDistance.js';
import { BoutonAgir, IssueOuSuivi } from './Agir.jsx';
import { envoyerGeste } from './porte.js';

// La pause lue dans UNE présence : { on, depuis, n } · { on: false } · null (absente, forme inconnue).
export function pauseLue(pt) {
  if (!pt || typeof pt !== 'object' || Array.isArray(pt)) return null;
  if (pt.on === true) { const d = Number(pt.depuis), n = Number(pt.n); return Number.isFinite(d) && d > 0 ? { on: true, depuis: d, n: Number.isInteger(n) && n >= 0 ? n : null } : null; }
  if (pt.on === false) return { on: false };
  return null;
}
// Le compte Vinted par lequel passe la commande : le premier ouvert sur un ordinateur allumé.
export function comptePause(presences) {
  for (const p of Array.isArray(presences) ? presences : []) for (const c of (p && p.allume && Array.isArray(p.comptes) ? p.comptes : [])) if (c && c.site === 'vinted' && /^\d{1,20}$/.test(String(c.id || ''))) return String(c.id);
  return '';
}

export default function PauseTout({ presences, base, entetes, Icon = null }) {
  const allumes = (Array.isArray(presences) ? presences : []).filter((p) => p && p.allume && /^[A-Za-z0-9_-]{1,80}$/.test(String(p.id || ''))).slice(0, 3);
  const cle = allumes.map((p) => 'presence_' + p.id).join(',');
  const compte = comptePause(allumes);
  const [lu, setLu] = React.useState(undefined);
  const [issue, setIssue] = React.useState(null);
  const lire = React.useCallback(() => {
    if (!cle) { setLu(null); return; }
    fetch(`${base}/app_data?id=in.(${cle.split(',').map(encodeURIComponent).join(',')})&select=id,pt:data->pt`, { headers: entetes(), cache: 'no-store', signal: signalFrais() })
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => {
        if (!Array.isArray(x)) { setLu(null); return; }
        const l = x.map((r) => pauseLue(r && r.pt)).filter(Boolean);
        // Un ordinateur en pause suffit à le dire (c'est lui qui retient les gestes) ; sinon « en marche » si au moins un le dit.
        setLu(l.find((p) => p.on) || l[0] || null);
      })
      .catch(() => setLu(null));
  }, [cle, base, entetes]);
  React.useEffect(() => { lire(); return relireSiVisible(lire, 60000, { signal: 'presence' }); }, [lire]);
  React.useEffect(() => {
    let t = null;
    const f = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (id.startsWith('presence_') && !t) t = setTimeout(() => { t = null; lire(); }, 300); };
    window.addEventListener('vrm:ligne', f);
    return () => { window.removeEventListener('vrm:ligne', f); if (t) clearTimeout(t); };
  }, [lire]);
  if (!compte) return null;
  const on = !!(lu && lu.on);
  const partir = async (veut) => { setIssue(null); const r = await envoyerGeste({ site: 'vinted', compte, geste: 'pauseTout', distGeste: 'pauseTout', args: { on: veut } }); setIssue(r); setTimeout(lire, 2500); };
  const h = on ? new Date(lu.depuis).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : '';
  const titre = on ? tr('pt.on', { h }) : tr('pt.titre');
  const sous = on ? (lu.n == null ? tr('pt.lectures') : tr('pt.sautees', { n: lu.n })) : tr('pt.note');
  return (
    <>
      <Rangee icone={Icon ? <Icon name={on ? 'play' : 'sleep'} size={22}/> : null} titre={titre} lignes={2} sousTitre={sous} sousLignes={2} ton="neutre"
        // (29 déc., capture iPhone : « Tout mettre en pause » écrit lettre par lettre) Le bouton et SA raison (« Extension pas
        // connectée… ») en bout de rangée écrasaient le titre à une colonne : ils passent SOUS le corps (`pied`), le titre garde la largeur.
        pied={<BoutonAgir site="vinted" compte={compte} geste="pauseTout" par="file" taille="compact" variante={on ? 'plein' : 'teinte'} onClick={() => partir(!on)}
          attrs={{ 'data-pt-app-geste': on ? 'reprendre' : 'pause' }}>{on ? tr('pt.reprendre') : tr('pt.pause')}</BoutonAgir>}
        attrs={{ 'data-pt-app': lu === undefined ? 'lecture' : lu === null ? 'passu' : on ? 'on' : 'off', 'data-pt-app-n': on && lu.n != null ? String(lu.n) : undefined, 'aria-label': [titre, sous].join(' · ') }}/>
      {issue ? <div style={{ padding: '0 16px 8px' }}><IssueOuSuivi issue={issue} onVue={null} beau={{ forme: 'ligne' }}/></div> : null}
      <Pourquoi attrs={{ 'data-pt-app-pourquoi': '' }}>
        <p>{tr('pt.pourquoi.quoi')}</p>
        <p>{tr('pt.pourquoi.reprendre')}</p>
      </Pourquoi>
    </>
  );
}
