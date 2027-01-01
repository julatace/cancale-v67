// ═══════════════════════════════════════════════════════════════════════════
// LA VUE « CONNEXIONS » (24 nov., lot connexions-extension) — Paramètres → Connexions de l'extension
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « que on soit bcp plus informé sur les connexions d'extensions ». Une page : chaque navigateur où
// l'extension VRM tourne pour CE compte (nom, version, vu quand, ce qu'il lit, son dernier problème et SON geste),
// puis chaque compte vendeur (qui le lit, quand, la jauge des 50/h). La RÈGLE : src/connexions/connexions.js (pure).
// Lectures seules, projetées (jamais `select=data`), relues à l'ouverture puis toutes les 60 s TANT QUE la page est
// visible (aucune lecture quand l'onglet est caché). `undefined` on lit · `null` pas su (« — » et la raison) · valeur.
// `LigneConnexionsJournee` : la ligne d'Aujourd'hui, montrée seulement quand un geste est à faire (une lecture, pas de minuteur).
// ═══════════════════════════════════════════════════════════════════════════
import { BadgeLectureSeule } from '../agir/Agir.jsx';   // (24 nov., lot agir-si-connecte) le compte où VRM ne peut pas agir
import '../natif/lisible-reglages.css';   // (1er janv.) 15 px et de l'encre : plus de petit gris
import React from 'react';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import { tr, dateRelative } from '../i18n/index.js';
import { Page, Groupe, Rangee, Actions, Pourquoi, Pastille, Attente, poserIcone, iconePosee } from '../natif/index.js';
import { vueConnexions, requeteConnexions, SANTE_DEPUIS } from './connexions.js';
import { lireLignesActions } from '../JaugeActions.jsx';
import { jaugeDuCompte } from '../jaugeActions.js';
import { installerExtensionIci } from '../navigateurExtension.js';
import { lazySur } from '../chargementSur.js';   // un chargement à la demande qui survit à une nouvelle version (audit-ouverture)
import { aPseudoLu } from '../comptesLies.js';
import { rangsSansPseudo } from '../aDistance/comptesParSite.js';
import { Icon, AUTH, EXT_ATTENDUE, EXT_CAPACITES, lireTout, lireCapturesDetail, useComptesAutresSites, faitsExtensionApp, useSansSouris } from '../App.jsx';
import './connexions.css';
import '../natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

export const RELIRE_MS = 60000;
// 5.794 (`arretvisible`) : « Tout arrêter » posé (ici, dans VRM, ou par un autre navigateur, même muet) se voit en tête de la page.
const ToutArreterLazy = lazySur(() => import('../Discretion.jsx').then((m) => ({ default: m.ToutArreter })));
const NOMS_NAV = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave', arc: 'Arc', safari: 'Safari' };
const NOMS_SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };
const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const DOMAINES = { vinted: 'https://www.vinted.fr', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://www.vestiairecollective.com' };

export const nomNavigateur = (n) => [NOMS_NAV[n.nav] || tr('cnx.nav.inconnu'), NOMS_SYS[n.sys] || ''].filter(Boolean).join(' · ');
// « il y a 3 min » (Intl) ; rien d'inventé.
export function ilYa(at, maintenant) {
  const t = Number(at); if (!Number.isFinite(t) || t <= 0) return '';
  const min = Math.round((t - maintenant) / 60000);
  if (Math.abs(min) < 60) return dateRelative(Math.min(0, min), 'minute');
  const h = Math.round(min / 60);
  if (Math.abs(h) < 48) return dateRelative(h, 'hour');
  return dateRelative(Math.round(h / 24), 'day');
}

// ── Lectures ────────────────────────────────────────────────────────────────
// `suivre` : relire toutes les 60 s tant que la page est visible (la page) ; sinon une lecture (Aujourd'hui).
function useVisible() {
  const [v, setV] = React.useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  React.useEffect(() => { const f = () => setV(document.visibilityState !== 'hidden'); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  return v;
}
export function useFaitsConnexions({ suivre = true, autresSites = true } = {}) {
  const visible = useVisible();
  const [lu, setLu] = React.useState({ rows: undefined, actions: undefined, captures: undefined, at: Date.now() });
  const [tour, setTour] = React.useState(0);
  const relire = React.useCallback(() => setTour((t) => t + 1), []);
  React.useEffect(() => {
    if (!visible) return undefined;   // onglet caché : rien ne part
    let mort = false;
    const owner = (AUTH.user && AUTH.user.id) || '';
    const q = requeteConnexions(owner);
    const lire = (frais) => Promise.all([
      q ? lireTout(q).then((r) => (Array.isArray(r) ? r : null), () => null) : Promise.resolve(null),
      lireLignesActions('', { frais }).then((r) => (Array.isArray(r) ? r : null), () => null),
      lireCapturesDetail(frais ? { force: true } : undefined).then((d) => (d ? d.by : null), () => null),
    ]).then(([rows, actions, captures]) => { if (!mort) setLu({ rows, actions, captures, at: Date.now() }); });
    lire(tour > 0);
    const m = suivre ? setInterval(() => lire(true), RELIRE_MS) : null;
    return () => { mort = true; if (m) clearInterval(m); };
  }, [visible, suivre, tour]);
  const [sites] = useComptesAutresSites(autresSites);
  return { ...lu, sites: autresSites ? sites : null, relire, visible };
}

// Les faits ⇒ la vue (la règle pure). `comptesVinted` : la table du vendeur ; `ecarte(uid)` : compte retiré de ses totaux.
export function calculerVue(f, { comptesVinted, ecarte = () => false, ici = '', maintenant = Date.now() }) {
  const liste = Array.isArray(comptesVinted) ? comptesVinted.filter((a) => a && a.vinted_user_id != null && !ecarte(String(a.vinted_user_id))) : [];
  const vinted = liste.map((a) => ({ id: String(a.vinted_user_id), nom: String(a.login || a.label || '') }));
  const s = f.sites || {};
  // (17 déc., sites-suite) Le nom à l'écran : le pseudo lu, sinon « Compte Leboncoin 1 » (rang stable) — jamais un identifiant brut.
  const nomsDe = (site, l) => { const r = rangsSansPseudo(l.map((c) => ({ site, id: c.id, nom: c.nom })), aPseudoLu);
    return l.map((c) => ({ id: c.id, nom: aPseudoLu(c.nom) ? String(c.nom).trim() : tr('mc.compteSite', { site: NOMS_SITES[site], n: r.get(site + ':' + c.id) || 1 }), lu: c.lu })); };
  const lbc = Array.isArray(s.leboncoin) ? nomsDe('leboncoin', s.leboncoin) : [];
  const vc = Array.isArray(s.vestiaire) ? nomsDe('vestiaire', s.vestiaire) : [];
  const jauges = {};
  for (const c of vinted) jauges[c.id] = f.actions === undefined ? undefined : jaugeDuCompte(f.actions, c.id, maintenant);
  return vueConnexions({ rows: f.rows, attendue: EXT_ATTENDUE, maintenant, ici, depuis: (EXT_CAPACITES && EXT_CAPACITES.santesites) || SANTE_DEPUIS,
    comptes: { vinted, leboncoin: lbc, vestiaire: vc }, lus: { vinted: f.captures || {} }, jauges });
}

// ── Gestes ──────────────────────────────────────────────────────────────────
function ouvrir(lien, nouveau = true) { try { window.open(lien, nouveau ? '_blank' : '_self', 'noopener'); } catch (_) {} }
// Les comptes pas relus depuis 24 h, sans autre souci, dits ensemble (à partir de deux).
// L'ordre : un compte arrêté d'abord (il attend un geste), puis le plus fraîchement relu ; jamais relu en dernier.
const rangerCnx = (comptes) => comptes.map((c, i) => [c, i]).sort(([a, i], [b, j]) => (b.arret ? 1 : 0) - (a.arret ? 1 : 0) || (Number(b.at) || 0) - (Number(a.at) || 0) || i - j).map(([c]) => c);
const vieuxDe = (comptes) => { const l = (comptes || []).filter((c) => c.relu === 'vieux' && !c.arret); return l.length > 1 ? l : []; };
function VieuxEnsemble({ l }) {
  if (!l.length) return null;
  return <Rangee titre={tr('cnx.comptes.vieux', { n: l.length })} lignes={2} pied={<div className="cnx-probleme"><Actions elements={[...new Set(l.map((c) => c.site))].map((s) => ({ ...gesteBouton('ouvrir-site', s), cle: 'ouvrir-' + s }))}/></div>}
    attrs={{ 'data-cnx-vieux-ensemble': String(l.length) }}/>;
}
function gesteBouton(geste, site, n) {
  if (geste === 'mettre-a-jour') { const inst = installerExtensionIci(); return { cle: 'maj', icone: <Icon name="sync" size={18}/>, libelle: tr('cnx.geste.maj'), onClick: () => ouvrir(inst.lien, inst.boutique), plein: true }; }
  if (geste === 'ouvrir-site') return { cle: 'ouvrir', icone: <Icon name="link" size={18}/>, libelle: tr('cnx.geste.ouvrir', { site: NOMS_SITES[site] || 'Vinted' }), onClick: () => ouvrir(DOMAINES[site] || DOMAINES.vinted) };
  if (geste === 'recharger' && n && n.ici) return { cle: 'recharger', icone: <Icon name="sync" size={18}/>, libelle: tr('cnx.geste.recharger'), onClick: () => { try { window.location.reload(); } catch (_) {} } };
  return null;
}

// ── Un navigateur ───────────────────────────────────────────────────────────
function RangeeNavigateur({ n, maintenant, iciVrm, homonyme = false }) {
  // Deux installations au même nom (« Chrome · Mac ») : la fin de leur numéro les distingue.
  const nom = nomNavigateur(n) + (homonyme ? ' #' + n.court : '') + (n.ici ? ' · ' + tr('cnx.ici') : '');
  const vu = n.vu === 'passu' ? tr('cnx.vu.passu') : n.vu === 'direct' ? tr('cnx.vu.direct') : n.vu === 'absent' ? tr('cnx.vu.absent', { age: ilYa(n.atMs, maintenant) }) : tr('cnx.vu.recent', { age: ilYa(n.atMs, maintenant) });
  const v = n.version;
  // (17 déc., sites-suite — audit : des numéros de version bruts « 5.375.0 → 5.647.0 ») Des MOTS : « À jour » · « À mettre à jour » ;
  // les deux numéros restent lisibles au survol et dans « Pourquoi ? » d'Aujourd'hui (cnx.journee.majPourquoi).
  const valeur = v.etat === 'a-jour' ? tr('cnx.version.aJour') : v.etat === 'ancienne' ? tr('cnx.version.aMettre') : '—';
  // Ce qu'il lit : Vinted par compte, Leboncoin / Vestiaire par le dernier envoi réussi.
  const lit = [];
  const cv = n.sites.vinted.comptes;
  if (cv.length) lit.push(tr('cnx.lit.vinted', { comptes: cv.slice(0, 3).map((c) => c.nom || '—').join(', ') + (cv.length > 3 ? ' +' + (cv.length - 3) : '') }));
  for (const site of ['leboncoin', 'vestiaire']) if (n.sites[site].at) lit.push(tr('cnx.lit.site', { site: NOMS_SITES[site], age: ilYa(n.sites[site].at, maintenant) }));
  const p = n.probleme;
  const phrase = p ? tr(p.cle, { site: NOMS_SITES[p.site] || '', ver: v.ver, installer: v.installer || '—' }) : '';
  const geste = p ? gesteBouton(p.geste, p.site || 'vinted', n) : null;
  const lienVrm = n.ici && iciVrm ? iciVrm : '';
  // La santé par site (5.448) : « — » et la raison quand l'installation est trop ancienne pour la dire.
  const sante = n.sante === undefined ? 'trop-ancienne' : n.sante === null ? 'pas-dit' : n.sante.every((s) => s.k === 'ok') ? 'ok' : 'probleme';
  return (
    <Rangee titre={nom} sousTitre={[vu, lienVrm ? tr('cnx.vrm.' + lienVrm) : ''].filter(Boolean).join(' · ')} valeur={<span title={v.etat === 'ancienne' ? tr('cnx.version.fleche', { ver: v.ver, installer: v.installer || '—' }) : undefined}>{valeur}</span>} valeurForte={v.etat === 'ancienne'}
      icone={<Icon name={n.sys === 'iphone' || n.sys === 'android' || n.sys === 'ipad' ? 'device' : 'ecrans'} size={22}/>}
      note={lit.length ? lit.map((t, i) => <React.Fragment key={'lit-' + t}>{i ? ' · ' : ''}<span>{t}</span></React.Fragment>) : tr('cnx.lit.rien')}
      pied={p ? (
        <div className="cnx-probleme" data-cnx-probleme={p.code}>
          {/* (14 déc., simplifier-reglages) Une version ancienne est déjà dite à droite (« 5.375.0 → 5.647.0 ») et par le bouton
              « Mettre à jour » : la phrase qui le redisait se tait. Les autres problèmes gardent leur phrase. */}
          {p.code !== 'version' ? <p className="cnx-phrase">{phrase}{p.at ? <span className="cnx-quand"> · {ilYa(p.at, maintenant)}</span> : null}</p> : null}
          {geste ? <Actions elements={[geste]} attrs={{ 'data-cnx-geste': p.geste }}/> : null}
        </div>
      ) : null}
      attrs={{ 'data-cnx-navigateur': n.id, 'data-cnx-ici': n.ici ? '1' : '0', 'data-cnx-vu': n.vu, 'data-cnx-version': v.etat, 'data-cnx-ver': v.ver || '', 'data-cnx-installer': v.etat === 'ancienne' ? (v.installer || '') : '',
        'data-cnx-sante': sante, 'data-cnx-probleme-code': p ? p.code : '', 'data-cnx-lit': String(cv.length), 'data-cnx-vrm': lienVrm || undefined }}/>
  );
}

// ── Un compte vendeur ───────────────────────────────────────────────────────
function texteJauge(j) {
  if (j === undefined) return '…';
  // (12 déc., parametres-propres) Jauge pas sue : rien à droite (un « — » seul se lisait comme un petit bouton de 6 px).
  if (!j) return null;
  return tr('cnx.jauge', { n: j.n, max: j.max });
}
// (31 déc., v19-extfeuille) `vieuxDit` : plusieurs comptes pas relus depuis 24 h ⇒ la phrase et SON geste sont dits UNE fois en tête du
// groupe (`VieuxEnsemble`), plus sous chacun ; l'heure de chaque compte reste sur sa ligne.
function RangeeCompte({ c, maintenant, vieuxDit = false }) {
  const par = c.par ? nomNavigateur(c.par) + (c.par.ici ? ' · ' + tr('cnx.ici') : '') : '';
  const relu = c.relu === 'passu' ? tr('cnx.relu.passu') : c.relu === 'jamais' ? tr('cnx.relu.jamais') : tr('cnx.relu.age', { age: ilYa(c.at, maintenant) });
  const arret = c.arret ? (c.arret === 'deconnecte' ? 'session' : c.arret === 'moderation' ? 'moderation' : 'verification') : '';
  const seulVieux = c.relu === 'vieux' && !vieuxDit;
  const geste = arret || seulVieux ? gesteBouton('ouvrir-site', c.site) : null;
  const phrase = arret ? tr('cnx.compte.' + arret) : seulVieux ? tr('cnx.compte.vieux') : '';
  const prudence = c.jauge && c.jauge.prudence ? tr('cnx.prudence') : '';
  return (
    <Rangee icone={<AvatarCompte compte={{ uid: c.id, login: c.nom, site: c.site }} taille={28} site={false}/>} titre={<>{c.nom || '—'} <BadgeLectureSeule forme="icone" site={c.site} compte={c.id}/></>} sousTitre={[NOMS_SITES[c.site], relu].filter(Boolean).join(' · ')} note={par}
      valeur={c.site === 'vinted' ? texteJauge(c.jauge) : null} detailValeur={c.site === 'vinted' && c.jauge ? (prudence || tr('cnx.jauge.heure')) : ''}
      pied={phrase ? (
        <div className="cnx-probleme" data-cnx-compte-probleme={arret || 'vieux'}>
          <p className="cnx-phrase">{phrase}</p>
          {geste ? <Actions elements={[geste]}/> : null}
        </div>
      ) : null}
      attrs={{ 'data-cnx-compte': `${c.site}:${c.id}`, 'data-cnx-relu': c.relu, 'data-cnx-par': c.par ? c.par.id : '', 'data-cnx-jauge': c.site !== 'vinted' ? undefined : c.jauge === undefined ? 'lecture' : c.jauge === null ? 'pas-su' : `${c.jauge.n}/${c.jauge.max}`, 'data-cnx-arret': arret || undefined }}/>
  );
}

// ── La page ─────────────────────────────────────────────────────────────────
export default function EcranConnexions({ comptesVinted, ecarte = () => false, faits: faitsForces = null, maintenant: maintenantForce = null }) {
  if (!iconePosee()) poserIcone(Icon);
  const sansSouris = useSansSouris();
  const lus = useFaitsConnexions({ suivre: !faitsForces });
  const f = faitsForces || lus;
  const maintenant = maintenantForce || f.at || Date.now();
  // CE navigateur : son id d'installation (5.409) et à quel compte VRM son extension est reliée.
  let ici = '', iciVrm = '', extIci = false;
  try {
    const fx = faitsExtensionApp(sansSouris);
    const et = fx.ext && fx.ext.etat;
    extIci = !!(fx.ext && fx.ext.present);
    ici = String((et && et.ici && et.ici.appareil) || '');
    const v = et && et.vrm;
    if (v && typeof v === 'object') {
      const moi = String((AUTH.user && AUTH.user.id) || '');
      iciVrm = v.connecte === false ? 'aucun' : v.connecte && v.user_id && moi && String(v.user_id) !== moi ? 'autre' : v.connecte ? 'moi' : '';
    }
  } catch (_) { /* pas su : rien n'est dit */ }
  const [anciensOuverts, setAnciensOuverts] = React.useState(false);
  const vue = calculerVue(f, { comptesVinted, ecarte, ici, maintenant });
  const N = vue.navigateurs;
  const anciens = Array.isArray(vue.anciens) ? vue.anciens : [];
  const etat = N === undefined ? 'lecture' : N === null ? 'pas-su' : String(N.length);
  // (28 déc., visuel3 — « tout doit être fixe ») Les navigateurs et les comptes arrivent ensemble : tant que l'un se lit, l'écran garde
  // UNE forme d'attente (au plus 10 s). Avant, chaque groupe passait de ses traits gris à ses vraies rangées (3 comptes + « Pourquoi ? »)
  // à son tour et poussait le suivant de 54 px.
  const enLecture = N === undefined || comptesVinted === undefined;
  const [pose, poserPose] = React.useState(!enLecture);
  React.useEffect(() => {
    if (pose) return undefined;
    if (!enLecture) { poserPose(true); return undefined; }
    const t = setTimeout(() => poserPose(true), 10000);
    return () => clearTimeout(t);
  }, [pose, enLecture]);
  if (!pose) {
    return (
      <Page titre={tr('cnx.titre')} attrs={{ 'data-ecran-connexions': '', 'data-cnx-etat': etat, 'data-cnx-alerte': '', 'data-cnx-attente': '' }}>
        <Attente forme="rangees" n={2} vignette={44} titre/><Attente forme="rangees" n={3} titre/>
      </Page>
    );
  }
  return (
    <Page titre={tr('cnx.titre')} attrs={{ 'data-ecran-connexions': '', 'data-cnx-etat': etat, 'data-cnx-alerte': vue.alerte ? vue.alerte.code : '' }}>
      {Array.isArray(f.actions) ? <React.Suspense fallback={null}><ToutArreterLazy rows={f.actions} variante="alerte"/></React.Suspense> : null}
      <Groupe titre={tr('cnx.groupe.navigateurs')} pied={N && N.length ? tr('cnx.pied.relu', { age: ilYa(maintenant, Date.now()) || tr('cnx.maintenant') }) : ''} attrs={{ 'data-cnx-groupe': 'navigateurs' }}>
        {N === undefined ? <Attente forme="rangees" n={3}/>
          : N === null ? <>
              <Rangee titre="—" sousTitre={tr('cnx.passu')} attrs={{ 'data-cnx-passu': '' }}/>
              <Actions elements={[{ cle: 'relire', icone: <Icon name="sync" size={18}/>, libelle: tr('cnx.reessayer'), onClick: f.relire || (() => {}) }]}/>
            </>
          // (17 déc., sites-suite — audit : « Aucun navigateur » sous « Tu as la 5.500 ») L'extension de CE navigateur répond, mais aucune
          // installation ne s'est encore montrée à VRM : on dit ce qui est vrai (elle est là) et ce qui manque, jamais « aucun ».
          : !N.length ? (extIci ? <Rangee titre={tr('cnx.ici.titre')} sousTitre={tr(iciVrm === 'moi' ? 'cnx.ici.bientot' : iciVrm === 'autre' ? 'cnx.vrm.autre' : 'cnx.ici.relier')} sousLignes={2} attrs={{ 'data-cnx-aucun': 'ici' }}/>
            : <Rangee titre={tr('cnx.aucun')} sousTitre={tr('cnx.aucun.sous')} attrs={{ 'data-cnx-aucun': '' }}/>)
          : N.map((n) => <RangeeNavigateur key={n.id} n={n} maintenant={maintenant} iciVrm={n.ici ? iciVrm : ''} homonyme={N.filter((x) => nomNavigateur(x) === nomNavigateur(n)).length > 1}/>)}
      </Groupe>

      <Groupe titre={tr('cnx.groupe.comptes')} attrs={{ 'data-cnx-groupe': 'comptes' }}>
        {comptesVinted === undefined ? <Attente forme="rangees" n={2}/>
          : !vue.comptes.length ? <Rangee titre={tr('cnx.comptes.aucun')}/>
          : <><VieuxEnsemble l={vieuxDe(vue.comptes)}/>{rangerCnx(vue.comptes).map((c) => <RangeeCompte key={`${c.site}:${c.id}`} c={c} maintenant={maintenant} vieuxDit={vieuxDe(vue.comptes).length > 0}/>)}</>}
        {/* (17 déc., sites-suite — audit : « Lecture seule » sur chaque compte, sans raison) Un cadenas par compte (sa raison au survol et au
            lecteur d'écran), et la raison commune UNE fois ici. */}
        {vue.comptes && vue.comptes.length ? <Pourquoi attrs={{ 'data-cnx-lecture-pourquoi': '' }}><p>{tr('cnx.lecture.pourquoi')}</p></Pourquoi> : null}
      </Groupe>

      {anciens.length ? (
        <Groupe titre={tr('cnx.groupe.anciens')} repli={{ ouvert: anciensOuverts, onBascule: () => setAnciensOuverts((o) => !o), n: anciens.length }} attrs={{ 'data-cnx-groupe': 'anciens', 'data-cnx-anciens': String(anciens.length) }}>
          {anciens.map((n) => <Rangee key={n.id} titre={nomNavigateur(n)} sousTitre={n.atMs ? tr('cnx.vu.absent', { age: ilYa(n.atMs, maintenant) }) : tr('cnx.vu.passu')} valeur={n.version.etat === 'a-jour' ? tr('cnx.version.aJour') : n.version.etat === 'ancienne' ? tr('cnx.version.ancienneMot') : '—'}
            attrs={{ 'data-cnx-ancien': n.id, 'data-cnx-version': n.version.etat }}/>)}
        </Groupe>
      ) : null}

      <div className="cnx-pourquoi">
        <Pourquoi attrs={{ 'data-cnx-pourquoi': '' }}>
          <p>{tr('cnx.pourquoi.lignes')}</p>
          <p>{tr('cnx.pourquoi.jauge')}</p>
          <p>{tr('cnx.pourquoi.anciens')}</p>
          <p>{tr('cnx.pourquoi.sante', { v: (EXT_CAPACITES && EXT_CAPACITES.santesites) || SANTE_DEPUIS })}</p>
        </Pourquoi>
      </div>
    </Page>
  );
}

// ── La ligne d'Aujourd'hui ─────────────────────────────────────────────────
const allerToutVaBien = () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&reglage=toutvabien' })); } catch (_) {} };
// Rien tant qu'on lit, rien sur « pas su », rien quand tout va bien : une ligne et UN bouton seulement quand un geste attend.
export function LigneConnexionsJournee({ comptesVinted, ecarte = () => false, onOuvrir, faits: faitsForces = null, maintenant: maintenantForce = null }) {
  const lus = useFaitsConnexions({ suivre: false, autresSites: false });
  const f = faitsForces || lus;
  const maintenant = maintenantForce || f.at || Date.now();
  // (30 nov., apparition fluide) Rendue dans la feuille « N choses à régler » d'Aujourd'hui (src/aujourdhui/AlertesGroupees.jsx).
  if (f.rows === undefined || comptesVinted === undefined) return null;
  const vue = calculerVue({ ...f, sites: null }, { comptesVinted, ecarte, maintenant });
  const a = vue.alerte;
  if (!a) return null;
  const vars = { ...a.vars }; if (a.vars && a.vars.at) vars.age = ilYa(a.vars.at, maintenant);
  // ⚠️ (1er déc., lot debutant-1 — revue « débutant ») Une extension ancienne n'est pas une phrase avec deux numéros de version et
  // un point vert (un point vert dit « fait ») : c'est UN geste, « Mettre à jour l'extension » (le même chemin que la page
  // Connexions : la boutique de CE navigateur, sinon le paquet). Les deux versions restent dites, sous « Pourquoi ? ».
  if (a.code === 'version') {
    const inst = installerExtensionIci();
    return (
      <div className="cnx-journee cnx-journee-maj" role="status" data-cnx-journee={a.code} data-cnx-ver={vars.ver || ''} data-cnx-installer={vars.installer || ''}>
        {/* (17 déc., sans-bordures-feuilles — revue « tout ») Seule dans la feuille Alertes, la carte n'avait qu'un bouton : UNE phrase
            dit de quoi il s'agit (les deux versions restent sous « Pourquoi ? »). */}
        <span className="cnx-journee-texte" data-cnx-maj-phrase="">{tr('cnx.journee.majPhrase')}</span>
        <Actions elements={[{ cle: 'maj', icone: <Icon name="sync" size={18}/>, libelle: tr('cnx.journee.maj'), onClick: () => ouvrir(inst.lien, inst.boutique), attrs: { 'data-cnx-maj': '' } }]}/>
        <Pourquoi attrs={{ 'data-cnx-maj-pourquoi': '' }}>{tr('cnx.journee.majPourquoi', vars)}</Pourquoi>
      </div>
    );
  }
  return (
    <div className="cnx-journee" role="status" data-cnx-journee={a.code}>
      <span className="cnx-journee-texte">{tr(a.cle, vars)}</span>
      {/* (27 nov., lot tout-va-bien) Un compte pas relu : « Voir » mène à « Tout va bien ? », qui dit chaque morceau (le site,
          sa dernière lecture complète, l'extension, la dernière capture) et LE geste. Les autres alertes : la page Connexions. */}
      <Actions elements={[{ cle: 'voir', icone: <Icon name="link" size={18}/>, libelle: tr('cnx.geste.voir'), onClick: a.code === 'relu' ? allerToutVaBien : onOuvrir, attrs: a.code === 'relu' ? { 'data-cnx-toutvabien': '' } : undefined }]}/>
    </div>
  );
}
