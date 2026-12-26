// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « STATISTIQUES » — L'ÉCRAN À ONGLETS (+ « Coûts et recettes », demande de Julien du 22 déc.) DE L'ADMINISTRATION (22 déc. 2026, lot admin-stats)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « Je veux toutes les statistiques possibles et imaginables… absolument tout ce dont un site a besoin ».
// UN seul point d'entrée (default export), à monter dans l'Administration (src/admin/EcranAdministration.jsx, branche
// admin-visible : un onglet de plus `stats` → `<Statistiques entetes={enTeteSession}/>`). Ici, en attendant, Paramètres le
// monte comme les autres panneaux du propriétaire.
//
// LECTURES (aucune nouvelle fonction api/, toutes par `api/compte.js`, la porte du propriétaire d'abord, 403 sinon) :
//   p = `mode=pilotage` (inscrits, actifs, abonnés, revenus, départs)   u = `&quoi=usage` (migration 062 : temps, écrans,
//   boutons, versions)   t = `&quoi=technique` (base, extension, rétention, entonnoir, limites)   s = `&quoi=stats` (ventes
//   anonymes, retours, visites, raisons de départ, place). Chacune en trois états ; une route qui tombe n'éteint qu'elle.
// ÉCRITURE : SA ligne `vrm_admin_couts` (ses frais, sur SON clic ; un relevé de taille par jour, pour la date de la limite).
// Une lecture ratée de cette ligne n'écrit RIEN (lire-fusionner-réécrire, §5).
// ALERTES : en tête, ici seulement (aucun e-mail : « recevoir 4 ou 5 fois la même alerte c'est débile »).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Segmente } from '../natif/index.js';
import './cadres.css';
import { ID_COUTS, ajouterTaille, alertesStats, prevoirPlace, PRIX_SERVICES } from './statsRegles.js';
import { ajouterMois } from './bilanRegles.js';
import { tailleMesuree } from './onglets/Donnees.jsx';
import OngletVue from './onglets/Vue.jsx';
import OngletUtilisateurs from './onglets/Utilisateurs.jsx';
import OngletTemps from './onglets/Temps.jsx';
import OngletUsage from './onglets/Usage.jsx';
import OngletVentes from './onglets/Ventes.jsx';
import OngletExtension from './onglets/Extension.jsx';
import OngletArgent from './onglets/Argent.jsx';
import OngletBilan, { calculerBilan } from './onglets/Bilan.jsx';
import OngletEntonnoir from './onglets/Entonnoir.jsx';
import OngletDonnees from './onglets/Donnees.jsx';
import OngletCouts from './onglets/Couts.jsx';
import OngletRetours from './onglets/Retours.jsx';
import '../composants/admin-technique.css';

// (22 déc., « améliore tout ») « Vue d'ensemble » en tête : piloter VRM d'un coup d'œil (src/admin/onglets/Vue.jsx).
export const ONGLETS_STATS = Object.freeze(['vue', 'utilisateurs', 'temps', 'usage', 'ventes', 'extension', 'argent', 'bilan', 'entonnoir', 'donnees', 'couts', 'retours']);
const COMPOSANTS = { vue: OngletVue, utilisateurs: OngletUtilisateurs, temps: OngletTemps, usage: OngletUsage, ventes: OngletVentes, extension: OngletExtension, argent: OngletArgent, bilan: OngletBilan, entonnoir: OngletEntonnoir, donnees: OngletDonnees, couts: OngletCouts, retours: OngletRetours };
export const ROUTES_STATS = Object.freeze({
  p: '/api/compte?mode=pilotage',
  u: '/api/compte?mode=pilotage&quoi=usage',
  t: '/api/compte?mode=pilotage&quoi=technique',
  s: '/api/compte?mode=pilotage&quoi=stats',
});
const CLE_ONGLET = 'vrm_admin_stats_onglet';   // une commodité de CET appareil (l'onglet rouvert), jamais une donnée
const ongletMemorise = () => { try { const v = localStorage.getItem(CLE_ONGLET); return ONGLETS_STATS.includes(v) ? v : 'vue'; } catch (_) { return 'vue'; } };
const jourParis = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });

// SA ligne `vrm_admin_couts` : lue (objet · null absente · undefined pas su) et réécrite APRÈS une relecture réussie.
async function appli() { return import('../App.jsx'); }
export async function lireMagasinDefaut() {
  try {
    const A = await appli();
    const uid = A.AUTH && A.AUTH.user && A.AUTH.user.id; if (!uid) return undefined;
    const r = await fetch(`${A.SUPABASE_URL}/rest/v1/app_data?id=eq.${ID_COUTS}&owner=eq.${encodeURIComponent(uid)}&select=data&limit=1`, { headers: A.sbAuth(), cache: 'no-store' });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return j[0] && j[0].data && typeof j[0].data === 'object' ? j[0].data : null;
  } catch (_) { return undefined; }
}
export async function ecrireMagasinDefaut(data) {
  try {
    const A = await appli();
    if (!A.AUTH || !A.AUTH.user || !A.CLOISONNE) return false;
    const r = await fetch(`${A.SUPABASE_URL}/rest/v1/app_data?on_conflict=${A.SB_CONFLICT}`, { method: 'POST', headers: { ...A.sbAuth(), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify([A.withOwner({ id: ID_COUTS, data })]) });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}

function useMagasin(lire, ecrire) {
  const [etat, poserEtat] = React.useState(undefined);
  React.useEffect(() => { let mort = false; Promise.resolve().then(lire).catch(() => undefined).then((e) => { if (!mort) poserEtat(e); }); return () => { mort = true; }; }, [lire]);
  // Poser = relire, fusionner, réécrire. Relecture ratée ⇒ rien n'est écrit (false).
  // Une écriture à la fois (le relevé de taille, celui du mois et SES frais peuvent partir ensemble : chacun relit après l'autre).
  const file = React.useRef(Promise.resolve());
  const poser = React.useCallback((morceau) => {
    const faire = async () => {
      const avant = await Promise.resolve().then(lire).catch(() => undefined);
      if (avant === undefined) return false;
      const data = { ...(avant || {}), ...morceau, v: 1, rev: (Number(avant && avant.rev) || 0) + 1, at: new Date().toISOString() };
      const ok = await ecrire(data).catch(() => false);
      if (ok) poserEtat(data);
      return ok;
    };
    const p = file.current.then(faire, faire);
    file.current = p.catch(() => false);
    return p;
  }, [lire, ecrire]);
  return { etat, poser };
}

function Alertes({ liste }) {
  if (!liste.length) return <span hidden data-adst-alertes="0">{tr('adst.alertes.aucune')}</span>;   // (26 déc.) rien à dire ⇒ rien à l'écran
  return (
    <ul className="n-adst-alertes" data-adst-alertes={liste.length} aria-label={tr('adst.alertes.titre')}>
      {liste.map((a) => <li key={a.cle} data-adst-alerte={a.cle}><i aria-hidden="true"/><span>{tr('adst.alerte.' + a.cle, { n: a.n == null ? '' : a.n, date: a.date ? dateLoc(a.date + 'T12:00:00Z', { day: 'numeric', month: 'long' }) : '' })}</span></li>)}
    </ul>
  );
}

export default function Statistiques({ entetes = () => ({}), lireMagasin = lireMagasinDefaut, ecrireMagasin = ecrireMagasinDefaut }) {
  useLangue();
  const [onglet, poserOnglet] = React.useState(ongletMemorise);
  const [src, poserSrc] = React.useState({ p: undefined, u: undefined, t: undefined, s: undefined });
  const magasin = useMagasin(lireMagasin, ecrireMagasin);
  const lire = React.useCallback((frais = false) => {
    poserSrc({ p: undefined, u: undefined, t: undefined, s: undefined });
    for (const [k, url] of Object.entries(ROUTES_STATS)) {
      fetch(url + (frais ? '&frais=1' : ''), { headers: entetes(), cache: 'no-store' })
        .then(async (r) => { const j = await r.json().catch(() => null); return r.ok && j && j.ok ? j : { erreur: (j && j.raison) || (r.status === 403 ? 'proprietaire' : 'base') }; })
        .catch(() => ({ erreur: 'base' }))
        .then((v) => poserSrc((x) => ({ ...x, [k]: v })));
    }
  }, [entetes]);
  React.useEffect(() => { lire(false); }, [lire]);

  // Un relevé de taille par jour (la date de la limite en a besoin) : rangé dès que la taille est lue ET SA ligne aussi.
  const taille = tailleMesuree(src);
  const releve = React.useRef('');
  React.useEffect(() => {
    if (!taille || magasin.etat === undefined) return;
    const jour = jourParis();
    const deja = (magasin.etat && Array.isArray(magasin.etat.tailles) ? magasin.etat.tailles : []).some((x) => x.jour === jour && x.s === taille.source);
    if (deja || releve.current === jour + taille.source) return;
    releve.current = jour + taille.source;
    const autres = (magasin.etat && magasin.etat.tailles) || [];
    const memeSource = ajouterTaille(autres.filter((x) => x.s === taille.source), jour, taille.octets).map((x) => ({ ...x, s: taille.source }));
    magasin.poser({ tailles: [...autres.filter((x) => x.s !== taille.source), ...memeSource].slice(-240) });
  }, [taille && taille.octets, taille && taille.source, magasin.etat]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Le relevé du mois (recettes, coûts, résultat) : rangé une fois par jour dans SA ligne, pour la courbe sur 12 mois.
  const bilan = calculerBilan({ src, couts: magasin.etat ? magasin.etat.couts : undefined });
  const releveMois = React.useRef('');
  React.useEffect(() => {
    if (!bilan || magasin.etat === undefined) return;
    const m = { ym: bilan.b.mois, recettes: bilan.rec.centimes, couts: bilan.cou.centimes, resultat: bilan.res.centimes, borne: bilan.res.borne };
    const avant = ((magasin.etat && magasin.etat.mois) || []).find((x) => x.ym === m.ym);
    const cle = JSON.stringify(m);
    if ((avant && JSON.stringify({ ym: avant.ym, recettes: avant.recettes, couts: avant.couts, resultat: avant.resultat, borne: avant.borne }) === cle) || releveMois.current === cle) return;
    releveMois.current = cle;
    magasin.poser({ mois: ajouterMois((magasin.etat && magasin.etat.mois) || [], m) });
  }, [bilan && JSON.stringify([bilan.rec.centimes, bilan.cou.centimes, bilan.res.borne]), magasin.etat]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Les pseudos, sur SON toucher seulement (`&noms=1`, même porte) : une carte clé anonyme → pseudo, jamais gardée.
  const lireNoms = React.useCallback(async () => {
    try { const r = await fetch(ROUTES_STATS.s + '&noms=1', { headers: entetes(), cache: 'no-store' }); const j = await r.json(); return r.ok && j && j.bilan ? j.bilan.noms : null; } catch (_) { return null; }
  }, [entetes]);
  const place = taille && magasin.etat ? prevoirPlace((magasin.etat.tailles || []).filter((x) => x.s === taille.source), PRIX_SERVICES.supabaseGratuit.base) : null;
  const alertes = alertesStats({ ...src, place });
  const choisir = (k) => { poserOnglet(k); try { localStorage.setItem(CLE_ONGLET, k); } catch (_) {} };
  const refus = Object.values(src).some((v) => v && v.erreur === 'proprietaire');
  const Onglet = COMPOSANTS[onglet] || OngletVue;
  const lecture = Object.values(src).some((v) => v === undefined);
  return (
    <div className="n-tec n-adst" data-admin-stats="" data-adst-etat={refus ? 'refus' : lecture ? 'lecture' : 'lu'}>
      {refus ? <p className="n-adst-calme" data-adst-refus="">{tr('adst.raison.proprietaire')}</p> : (<>
        <Alertes liste={lecture ? [] : alertes}/>
        <Segmente forme="pilules" libelle={tr('adst.onglets')} valeur={onglet} onChange={choisir}
          options={ONGLETS_STATS.map((k) => ({ cle: k, libelle: tr('adst.o.' + k), attrs: { 'data-adst-onglet': k } }))}/>
        <section className="n-tec-section n-adst-section" data-adst-section={onglet} aria-busy={lecture ? 'true' : undefined}>
          <Onglet src={src} magasin={magasin} lireNoms={lireNoms}/>
        </section>
        <div className="n-adst-pied">
          <button type="button" className="n-adst-bouton ad-bouton" title={tr('adst.anonyme')} onClick={() => lire(true)} data-adst-relire="">{tr('adst.relire')}</button>
        </div>
      </>)}
    </div>
  );
}
