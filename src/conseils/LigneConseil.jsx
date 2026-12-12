// ── LE ROBOT QUI CONSEILLE : LA LIGNE (11 déc. 2026, robot-conseiller) ────────────────────────────────────────────────
// Julien : « fais un robot qui conseille » — « Oui sur toute l'app ». UNE ligne sobre, le petit robot de l'extension en
// tête (src/robot/Robot.jsx), UN conseil à la fois, son geste, « Pas maintenant », et « +N » discret pour les autres.
// Chargée À LA DEMANDE (App.jsx : `RobotConseilLazy`) : aucun octet de plus avant le service worker ; la place est
// RÉSERVÉE par la coque (`.vrm-rc-place`, même hauteur) — rien ne saute au chargement.
//  · Ma journée : tous les sites mêlés (§2.11) ; ailleurs, filtré sur l'écran (`ecrans` de chaque règle).
//  · Le nombre que l'écran écrit déjà n'est pas répété (§7) : `phraseSansN` (SANS_N).
//  · Sans abonnement (aperçu flouté, `lectureSeuleActive`) : rien d'actionnable ⇒ la ligne se tait.
//  · La mémoire des « Pas maintenant » : SA ligne `vrm_robot_conseils` (synchronisée, comparer-et-échanger), recopiée sur
//    cet appareil pour que la ligne juste soit là dès la première image. Lecture ratée ⇒ rien n'est écrit (§5).
import React from 'react';
import { tr, date } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import Robot from '../robot/Robot.jsx';
import { estTelRc } from '../robot/ici.jsx';
import { REGLES } from './regles.js';
import { conseiller, ecarter, normaliserMemoire, modifierMemoire, LIGNE_ROBOT } from './moteur.js';
import { donneesRobot } from './sources.js';
import { lireChiffres, ecouterChiffres } from '../accompagnement.js';
import { lirePublications, CLE_A_TRANCHER } from '../aTrancher.js';
import { ecouterSauvegarde } from '../ecouteCles.js';
import { lectureSeuleActive } from '../abonnement/etatAbonnement.js';
import './conseils.css';
import { pasReluesPublies } from '../ventes/ventesPasRelues.js';   // (11 déc.) une seule voix sur la fraîcheur d'un compte

// Les règles d'un site écrites ailleurs (eBay : src/ebay/conseils.js, `REGLES_EBAY` et, si besoin, `donneesEbay(ing, maintenant)`).
// `import.meta.glob` : présent ⇒ chargé avec la ligne ; absent ⇒ rien (aucune erreur).
const SITES = import.meta.glob('../ebay/conseils.js');
let reglesSites = null;
const chargerSites = () => (reglesSites || (reglesSites = Promise.all(Object.values(SITES).map((f) => f().catch(() => null)))
  .then((mods) => mods.filter(Boolean)).catch(() => [])));

// L'écran écrit déjà ces nombres : la phrase sans nombre (§7).
export const SANS_N = { journee: '*', ventes: ['colis-envoyer'], achats: ['colis-retirer'] };
const sansN = (ecran, id) => SANS_N[ecran] === '*' || (Array.isArray(SANS_N[ecran]) && SANS_N[ecran].includes(id));

const T0 = Date.now();
const POSE_EXTENSION_MS = 5000;   // la coque a entendu l'extension (sinon « absente » n'est pas encore su)

// ── LA MÉMOIRE ─────────────────────────────────────────────────────────────────────────────────────────────────────
const MEM = { m: undefined, lecture: null, abonnes: new Set() };
const cleCopie = (uid) => `vrm_robot_conseils_copie:${uid || ''}`;
const poser = (m, uid) => { MEM.m = m; try { if (m && uid) localStorage.setItem(cleCopie(uid), JSON.stringify(m)); } catch (_) {} for (const f of [...MEM.abonnes]) { try { f(m); } catch (_) {} } };
function lecteurs(o) {
  const filtre = () => { try { return o.filtre ? o.filtre() : ''; } catch (_) { return ''; } };
  const lire = async () => {
    if (!o.connecte || !o.connecte()) return null;
    try {
      const r = await fetch(`${o.url}/rest/v1/app_data?id=eq.${LIGNE_ROBOT}${filtre()}&select=data`, { headers: o.entetes(), cache: 'no-store' });
      if (!r.ok) return null;
      const j = await r.json();
      if (!Array.isArray(j) || j.length > 1) return null;
      if (!j[0]) return { existe: false, data: {} };
      return { existe: true, data: j[0].data && typeof j[0].data === 'object' ? j[0].data : {} };
    } catch (_) { return null; }
  };
  const ecrire = async ({ existe, rev, data }) => {
    if (!o.connecte || !o.connecte()) return 'ko';
    try {
      if (!existe) {
        const r = await fetch(`${o.url}/rest/v1/app_data`, { method: 'POST', headers: { ...o.entetes(), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([o.withOwner({ id: LIGNE_ROBOT, data })]) });
        return r.ok ? 'ok' : r.status === 409 ? 'conflit' : 'ko';
      }
      const garde = rev == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev}`;
      const r = await fetch(`${o.url}/rest/v1/app_data?id=eq.${LIGNE_ROBOT}${filtre()}&${garde}&select=id`, { method: 'PATCH', headers: { ...o.entetes(), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: new Date().toISOString() }) });
      if (!r.ok) return 'ko';
      const j = await r.json().catch(() => null);
      return Array.isArray(j) && j.length === 1 ? 'ok' : Array.isArray(j) && j.length === 0 ? 'conflit' : 'ko';
    } catch (_) { return 'ko'; }
  };
  return { lire, ecrire };
}
function useMemoire(o) {
  const uid = (o.uid && o.uid()) || '';
  const [m, setM] = React.useState(() => {
    if (MEM.m !== undefined) return MEM.m;
    try { const t = localStorage.getItem(cleCopie(uid)); return t ? normaliserMemoire(JSON.parse(t)) : undefined; } catch (_) { return undefined; }
  });
  React.useEffect(() => {
    const f = (x) => setM(x);
    MEM.abonnes.add(f);
    if (MEM.m === undefined && !MEM.lecture) {
      const { lire } = lecteurs(o);
      MEM.lecture = lire().then((l) => { poser(l ? normaliserMemoire(l.data) : null, uid); }).finally(() => { MEM.lecture = null; });
    } else if (MEM.m !== undefined) setM(MEM.m);
    return () => { MEM.abonnes.delete(f); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);
  const ecarterConseil = React.useCallback(async (c) => {
    // Tout de suite sur l'écran (« Pas maintenant » est un geste sans risque) ; la ligne synchronisée suit.
    poser(ecarter(MEM.m || null, c, Date.now()), uid);
    const { lire, ecrire } = lecteurs(o);
    const r = await modifierMemoire(lire, ecrire, (x) => ecarter(x, c, Date.now()));
    if (r.etat === 'ok') poser(r.data, uid);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);
  return [m, ecarterConseil];
}

// ── LES DONNÉES (relues à chaque publication de leur écran propriétaire, et chaque minute) ─────────────────────────────
const CLES = ['vrm_colis_aposter', 'vrm_colis_retirer', CLE_A_TRANCHER];
function useIngredients(o, notifs, comptes) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    const maj = () => setTick((t) => t + 1);
    const offs = CLES.map((k) => ecouterSauvegarde(k, maj));
    const offC = ecouterChiffres(maj);
    const g = (e) => { if (e && CLES.includes(e.key)) maj(); };
    window.addEventListener('storage', g);
    const t = setInterval(maj, 60000);
    const tExt = setTimeout(maj, Math.max(0, POSE_EXTENSION_MS - (Date.now() - T0)) + 50);
    return () => { offs.forEach((f) => { try { f(); } catch (_) {} }); offC(); window.removeEventListener('storage', g); clearInterval(t); clearTimeout(tExt); };
  }, []);
  return React.useMemo(() => {
    const uid = (o.uid && o.uid()) || '';
    let pubs = {};
    try { pubs = lirePublications(localStorage, uid); } catch (_) { pubs = {}; }
    return {
      pret: !!(o.pret && o.pret()), aposter: o.load('vrm_colis_aposter', null), retirer: o.load('vrm_colis_retirer', null),
      notifs, pubs, comptes, chiffres: lireChiffres(), extensionPosee: Date.now() - T0 >= POSE_EXTENSION_MS,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, notifs, comptes]);
}

const estOrdinateur = () => { try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (_) { return true; } };

// Le texte d'un conseil (« au plus tard demain », « le 14 déc. ») — la phrase vient de SA clé.
function texte(p) {
  if (!p || !p.cle) return '';
  const v = { ...(p.v || {}) };
  if (v.quand) {
    const d = v.jour ? date(String(v.jour).slice(0, 10) + 'T12:00:00', { day: 'numeric', month: 'short' }) : '';
    v.quand = tr('rc.quand.' + v.quand, { date: d });
  }
  return tr(p.cle, v);
}

function Ligne({ c, ecran, aller, onEcarter, autres, ouvert, onAutres, principale }) {
  const phrase = sansN(ecran, c.id) && c.phraseSansN ? c.phraseSansN : c.phrase;
  const geste = c.geste || null;
  const attitude = c.attitude === 'souci' ? 'souci' : 'afaire';
  const dit = texte(phrase);
  const corps = (
    <>
      {principale ? <Robot attitude={attitude} taille={28}/> : <span className="vrm-rc-retrait" aria-hidden="true"/>}
      <span className="vrm-rc-texte">
        {c.urgence === 'presse' ? <span className={'vrm-rc-point' + (c.doublon ? ' is-doublon' : '')} aria-hidden="true"/> : null}
        <span>{dit}</span>
      </span>
    </>
  );
  // La rangée entière se touche (le geste) ; au téléphone le libellé du geste se range (place du texte), un chevron le dit.
  return (
    <div className="vrm-rc-ligne" data-robot-conseil={c.id} data-robot-urgence={c.urgence} data-robot-site={c.site || 'tous'}
      data-robot-preuve={c.preuve && Number.isInteger(c.preuve.n) ? String(c.preuve.n) : ''} data-robot-doublon={c.doublon ? '1' : undefined}
      data-robot-sans-n={phrase === c.phraseSansN ? '1' : undefined}>
      {geste ? <button type="button" className="vrm-rc-corps" data-robot-geste={c.id} aria-label={`${dit} · ${tr(geste.cle)}`} onClick={() => aller && aller({ geste })}>
        {corps}
        <span className="sb-touche vrm-rc-geste" aria-hidden="true">{tr(geste.cle)}</span>
        <svg className="vrm-rc-chevron" width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1.5 1.5 5 5.5-5 5.5"/></svg>
      </button> : <div className="vrm-rc-corps">{corps}</div>}
      {principale && autres > 0 ? <button type="button" className="sb-lien vrm-rc-autres" aria-expanded={ouvert} data-robot-autres={String(autres)}
        aria-label={ouvert ? tr('rc.moins') : tr('rc.autres', { n: autres })} onClick={onAutres}>{ouvert ? tr('rc.moinsCourt') : `+${autres}`}</button>
        : principale ? <span className="vrm-rc-autres-place" aria-hidden="true"/> : null}
      <button type="button" className="sb-rond vrm-rc-ecarter" data-robot-ecarter={c.id} aria-label={tr('rc.pasMaintenant')} title={tr('rc.pasMaintenant')} onClick={() => onEcarter(c)}>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m2.5 2.5 7 7m0-7-7 7"/></svg>
      </button>
    </div>
  );
}

export default function LigneConseil({ ecran = 'journee', dansPlace = false, notifs, comptes, aller, outils }) {
  useLangue();
  const ing = useIngredients(outils, notifs, comptes);
  const [memoire, ecarterConseil] = useMemoire(outils);
  // Les règles des sites (eBay) : tant qu'elles ne sont pas chargées, rien n'est dit (un « +1 » arrivé après coup ferait glisser la ligne).
  const [sites, setSites] = React.useState(undefined);
  const [ouvert, setOuvert] = React.useState(false);
  React.useEffect(() => { let vivant = true; chargerSites().then((m) => { if (vivant) setSites(m); }); return () => { vivant = false; }; }, []);
  // (11 déc.) Les comptes que la note « Ventes de X lues le … » nomme déjà (publiés par l'écran Ventes) : le robot ne les redit pas.
  const [pasRelues, setPasRelues] = React.useState(pasReluesPublies);
  React.useEffect(() => { const f = () => setPasRelues(pasReluesPublies()); f(); window.addEventListener('vrm:ventes-pas-relues', f); return () => window.removeEventListener('vrm:ventes-pas-relues', f); }, []);
  const maintenant = Date.now();
  const res = React.useMemo(() => {
    let donnees = donneesRobot(ing, maintenant);
    let regles = REGLES;
    for (const m of sites || []) {
      if (m && typeof m.donneesEbay === 'function') { try { donnees = { ...donnees, ...m.donneesEbay(ing, maintenant) }; } catch (_) {} }
      if (m && Array.isArray(m.REGLES_EBAY)) regles = regles.concat(m.REGLES_EBAY.map((r) => ({ site: 'ebay', ...r })));
    }
    return conseiller({ donnees, regles, ecran, memoire: memoire === undefined ? null : memoire, maintenant, contexte: { appareil: estOrdinateur() ? 'ordinateur' : 'telephone', pasRelues } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ing, memoire, sites, ecran, pasRelues]);
  // La place : téléphone (coque du téléphone, src/coque.js) ⇒ 60 px et la gouttière de 22 ; dans la place d'un écran ⇒ sans marge.
  const place = 'vrm-rc-place' + (estTelRc() ? ' is-tel' : '') + (dansPlace ? ' is-dans' : '');
  if (lectureSeuleActive()) return <div className={place} data-robot-ligne="" data-robot-etat="tait" aria-hidden="true"/>;
  if (sites === undefined) return <div className={place} data-robot-ligne="" data-robot-etat="encours" aria-hidden="true"/>;
  // La mémoire pas encore lue (ni copie ici) : un conseil écarté ne doit pas s'afficher une seconde puis disparaître.
  if (memoire === undefined) return <div className={place} data-robot-ligne="" data-robot-etat="encours" aria-hidden="true"/>;
  const [premier, ...reste] = res.liste;
  // Le conseil montré se tait dans la bulle d'accompagnement (src/accompagnement.js : `data-robot-dit`) — jamais deux fois.
  const dit = res.liste.map((c) => c.bulle).filter(Boolean).join(' ');
  if (!premier) {
    // « Pas su » n'est dit qu'après la pose (les écrans propriétaires ont eu le temps de publier) : avant, la place reste vide.
    // (11 déc.) 'ailleurs' : l'écran le dit lui-même ⇒ rien n'est dit (jamais « Tout est à jour ») et la place se REFERME (`is-vide`,
    // hauteur 0, la place de l'écran à l'ordinateur aussi) : une bande vide réservée ressemble à une panne.
    // (12 déc., une-verite) « Tout est à jour. » ne se dit que sur Aujourd'hui : sur Ventes, Achats, Messages… c'est la LISTE de l'écran
    // qui dit l'état de SA lecture (« pas pu être lues », « en cours de lecture ») — le robot disait « à jour » juste au-dessus.
    const ailleurs = res.etat === 'ailleurs' || (res.etat === 'ajour' && ecran !== 'journee');
    const etat = ailleurs ? 'encours' : res.etat === 'passu' && Date.now() - T0 < POSE_EXTENSION_MS ? 'encours' : res.etat;
    return (
      <div className={place + (ailleurs ? ' is-vide' : '')} data-robot-ligne="" data-robot-etat={ailleurs ? 'ailleurs' : etat} role="status">
        {etat === 'encours' ? null : <div className="vrm-rc-ligne is-calme" key={etat}>
          <div className="vrm-rc-corps"><Robot attitude={etat === 'ajour' ? 'bien' : 'passu'} taille={28}/><span className="vrm-rc-texte"><span>{tr(etat === 'ajour' ? 'rc.ajour' : 'rc.passu')}</span></span></div>
        </div>}
      </div>
    );
  }
  return (
    <section className={place} data-robot-ligne="" data-robot-etat="conseils" data-robot-n={String(res.liste.length)} data-robot-dit={dit || undefined} aria-label={tr('rc.robot')}>
      <Ligne key={premier.id + '|' + premier.fait} c={premier} ecran={ecran} aller={aller} onEcarter={ecarterConseil} autres={reste.length} ouvert={ouvert} onAutres={() => setOuvert((x) => !x)} principale/>
      {ouvert && reste.length ? <div className="vrm-rc-reste" data-robot-reste="">
        {reste.map((c) => <Ligne key={c.id} c={c} ecran={ecran} aller={aller} onEcarter={ecarterConseil}/>)}
      </div> : null}
    </section>
  );
}
