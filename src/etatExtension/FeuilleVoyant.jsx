// ── src/etatExtension/FeuilleVoyant.jsx — LA FEUILLE « L'EXTENSION » (refaite le 31 déc. 2026, v19-extfeuille) ──────────────
// Julien, capture de l'iPhone : 11 comptes = 8 écrans, six dates grises et six cadenas répétés par compte, « Ouvre Vinted » tout en bas,
// et « éteinte » alors qu'elle tournait sous un autre compte VRM. Dans l'ordre :
//   1. LA situation en une phrase, depuis quand et où, et SON geste (src/etatExtension/regle.js `situationVoyant`) ;
//   2. ce qui l'attend (les gestes gardés), une fois ;
//   3. les gestes possibles, en tuiles, une fois pour tous (1er janv. : remontés, la liste des comptes les cachait) ;
//   4. les comptes, une rangée chacun, le plus actif d'abord ; les comptes en sommeil repliés ; toucher = tout le détail d'avant ;
//   5. ses navigateurs, les installations dépassées repliées ; ce que l'extension vient de faire (le robot, 5.670).
// Chaque « possible » est le verdict de la porte rendu par la règle : cet écran ne juge rien.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Attente } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { texteCourt } from '../agir/Agir.jsx';
import { ageTraduit } from '../fraicheurTextes.js';
import { quandRelu } from '../fraicheurComptes.js';
import { poserArretTout } from '../useArretTout.jsx';
import { demanderCompte } from '../aDistance/demandeCompte.js';
import { dire } from '../agir/porte.js';
import { brancherExtensionApp, raisonBranchement, changerCompteVrm, relireEtatExtBientot, vmrCmd, load, save } from '../App.jsx';
import { gesteDeblocage, gestesEnsemble, rangerNavigateurs, VOYANT_ALLUME_MS } from './regle.js';
import { detailCapturesVoyant } from './captures.js';
import { relectureDuCompte } from './relecture.js';
import { rangerComptes } from './comptes.js';
import { useDonneesFeuille } from './feuilleDonnees.js';
import { RangeeCompte, ListeComptes } from './RangeeCompte.jsx';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import { cmpVersion } from '../extension/peutFaire.js';
import { lazySur } from '../chargementSur.js';
import { jourDecale as jourVoisin } from '../dateParis.js';

// « Maintenant » (le robot, 5.670) : chargé seulement quand la feuille s'ouvre.
const RobotMaintenant = lazySur(() => import('../robot/RobotMaintenant.jsx'));

const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
const LIENS = { vinted: 'https://www.vinted.fr', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://fr.vestiairecollective.com' };
const DIODE_SIT = { marche: 'vert', retard: 'ardoise', arret: 'ardoise', 'autre-vrm': 'ardoise', 'sans-vrm': 'ardoise', plusieurs: 'ardoise', perime: 'ardoise', muette: 'ardoise' };
const A_JOUR_MS = 24 * 3600000;   // la règle « en ligne » : au-delà de 24 h, une lecture n'est plus à jour
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
const heureCourte = (ms) => { try { return new Date(ms).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
// « aujourd'hui à 12:57 » · « hier à 18:02 » · « le 16 déc. à 09:08 », jour et heure de PARIS (revue de l'accueil #31), quel que soit l'appareil.
const jourParis = (t) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)); } catch (_) { return ''; } };
export function quandVu(ms, maintenant) {
  if (!(Number(ms) > 0)) return '';
  const h = heureCourte(ms), jour = jourParis(ms), auj = jourParis(maintenant);
  if (jour && jour === auj) return tr('voy.q.auj', { h });
  if (jour && jour === jourVoisin(auj, -1)) return tr('voy.q.hier', { h });
  if (jour && jour === jourVoisin(auj, 1)) return tr('voy.q.demain', { h });
  let d = ''; try { d = new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) {}
  return tr('voy.q.le', { d, h });
}
const nomNav = (nom) => { const [a, b] = String(nom || '').split(' · '); return a && b ? `${a} (${b})` : a || ''; };

// Ce que dit la relecture sans naviguer : la prochaine (tout va bien) ou la raison pour laquelle elle n'a pas lieu.
export function phraseRelecture(rf, site) {
  if (!rf) return '';
  if (rf.code) return tr('voy.rf.c.' + rf.code, { site: SITES[site] || site, h: rf.jusqua ? heureCourte(rf.jusqua) : '' });
  return rf.prochain ? tr('voy.rf.prochaine', { h: heureCourte(rf.prochain) }) : '';
}

// L'ordinateur dessiné : l'écran éclairé quand l'extension est en marche, vide sinon. Décor (`aria-hidden`), la phrase dit tout.
function Ordinateur({ vif }) {
  return <svg className="n-fv-ordi" data-fv-vif={vif ? '1' : '0'} viewBox="0 0 64 48" width="64" height="48" fill="none" aria-hidden="true">
    <rect className="n-fv-ordi-ecran" x="10" y="5" width="44" height="30" rx="4" strokeWidth="1.5"/>
    <path className="n-fv-ordi-pied" d="M4 39.5h56l-2 3.5H6z" strokeWidth="1.5" strokeLinejoin="round"/>
    {vif ? <path className="n-fv-ordi-oui" d="M25 20.5l5 5 9.5-10" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/> : <path className="n-fv-ordi-non" d="M27 20h10" strokeWidth="2" strokeLinecap="round"/>}
  </svg>;
}

// Les comptes ouverts MAINTENANT, nommés (six au plus, le reste compté).
function Ouverts({ comptes }) {
  if (!comptes.length) return null;
  return <div className="n-fv-ouverts" role="list" aria-label={tr('voy.s.ouverts', { n: comptes.length })} data-fv-ouverts={comptes.length}>
    {comptes.slice(0, 6).map((c) => <span key={c.site + ':' + c.id} role="listitem" className="n-fv-ouvert"><AvatarCompte compte={{ uid: c.id, login: c.nom, site: c.site }} taille={22} site={false}/><span className="vrm-sensible">{c.nom}</span></span>)}
    {comptes.length > 6 ? <span role="listitem" className="n-fv-ouvert">{'+ ' + (comptes.length - 6)}</span> : null}
  </div>;
}

// Ses navigateurs : chacun une fois, son état, les comptes qu'il avait ouverts ; les installations dépassées repliées.
function Navigateurs({ sit, e, maintenant }) {
  const [tous, setTous] = React.useState(false);
  const { principaux, anciens } = rangerNavigateurs(sit.navigateurs);
  if (!principaux.length) return null;
  const noms = new Map(e.comptes.map((c) => [c.site + ':' + c.id, c.nom]));
  const un = (x, ancien = false) => {
    const c = ancien ? [] : x.comptes.map((k) => noms.get(k)).filter(Boolean), vieille = !ancien && x.ver && sit.attendue && cmpVersion(x.ver, sit.attendue) < 0;
    return <Rangee key={x.id} vignette={<span className="n-fv-nav" data-fv-vif={x.allume ? '1' : '0'} aria-hidden="true"><Ordinateur vif={x.allume}/></span>} titre={nomNav(x.nom) || tr('voy.nav.sansNom')} sousLignes={2}
      sousTitre={[x.ver ? tr('voy.version', { v: x.ver }) + (vieille ? ' (' + tr('voy.nav.maj') + ')' : '') : '', c.length ? tr(x.allume ? 'voy.nav.ouvert' : 'voy.nav.dernier', { nom: c.slice(0, 2).join(', ') + (c.length > 2 ? ' + ' + (c.length - 2) : '') }) : ''].filter(Boolean).join(' · ')}
      valeur={x.allume ? tr('voy.nav.marche') : quandVu(x.atMs, maintenant)} attrs={{ 'data-fv-nav': x.id, 'data-fv-nav-allume': x.allume ? '1' : '0' }}/>;
  };
  return <Groupe titre={tr('voy.nav.titre')} attrs={{ 'data-fv-navigateurs': String(principaux.length), 'data-fv-nav-anciens': String(anciens.length) }}>
    {principaux.map((x) => un(x))}
    {anciens.length ? <Rangee titre={tr('voy.nav.anciens', { n: anciens.length })} sousTitre={tr('voy.nav.anciens.sous')} lignes={2} sousLignes={2} fin="chevron" className="n-rc n-rc-replies" onClick={() => setTous((v) => !v)} attrs={{ 'data-fv-nav-deplier': '', 'aria-expanded': tous ? 'true' : 'false' }}/> : null}
    {tous ? anciens.map((x) => un(x, true)) : null}
  </Groupe>;
}

// 1 · LA SITUATION
function Situation({ sit, F, enCours, maintenant, onMaj, ouverts = [] }) {
  const tel = !!(F && F.telephone);
  const vu = quandVu(sit.vuAt, maintenant), ou = nomNav(sit.nav);
  const titre = sit.code === 'marche' ? [tr('voy.s.marche'), enCours ? tr('voy.s.cours', { n: enCours }) : ''].filter(Boolean).join(' · ') : tr('voy.s.' + sit.code);
  const version = sit.version ? (sit.code === 'retard' && sit.attendue ? tr('voy.versionAttendue', { v: sit.version, a: sit.attendue }) : tr('voy.version', { v: sit.version })) : '';
  const sous = sit.code === 'eteint' ? (ou ? tr('voy.s.vueSur', { quand: vu, nav: ou }) : tr('voy.s.vue', { quand: vu }))
    : sit.code === 'marche' || sit.code === 'retard' ? (sit.allumes > 1 && sit.code === 'marche' ? tr('voy.nav.plusieurs', { n: sit.allumes }) : [ou, version].filter(Boolean).join(' · '))
      : sit.code === 'lecture' ? '\u00a0' : tr('voy.s.' + sit.code + '.sous');
  // (1er janv.) Chaque geste dit son issue : la situation change (la feuille le montre), ou UNE phrase dit que ça n'a pas pris.
  const [rate, setRate] = React.useState('');
  const vivante = React.useRef(sit); vivante.current = sit;
  const monte = React.useRef(true); React.useEffect(() => { monte.current = true; return () => { monte.current = false; }; }, []);
  React.useEffect(() => { setRate(''); }, [sit.code]);
  const repriseEnCours = React.useRef(false);   // deux touchers de suite : UN ordre
  const reprendre = async () => {
    if (repriseEnCours.current) return;
    repriseEnCours.current = true;
    setRate('');
    let ok = true;
    try {
      const r = await poserArretTout(false);
      // Sans extension ici (téléphone), le réglage synchronisé suffit : l'ordinateur le lit. Ici, elle doit répondre.
      if (F && F.ext && F.ext.present) ok = !!(r && r.ok);
    } catch (_) { ok = false; }
    relireEtatExtBientot();
    // Reçu : l'écran met un instant à le montrer, un second toucher d'ici là ne renvoie rien (3 s au plus). Pas reçu : il peut réessayer.
    if (ok) setTimeout(() => { repriseEnCours.current = false; }, 3000); else repriseEnCours.current = false;
    if (!ok && monte.current) dire(tr('voy.k.reprise'));
  };
  const brancher = async () => {
    setRate('');
    try { await brancherExtensionApp(); } catch (_) {}
    // « Connectée » se VOIT dans l'état que l'extension redonne (8 s au plus), jamais supposé après l'envoi.
    for (let i = 0; i < 8 && monte.current; i++) {
      if (!['autre-vrm', 'sans-vrm'].includes(vivante.current.code)) return;
      relireEtatExtBientot();
      await new Promise((ok) => setTimeout(ok, 1000));
    }
    if (monte.current && ['autre-vrm', 'sans-vrm'].includes(vivante.current.code)) setRate(raisonBranchement() || tr('voy.k.brancher'));
  };
  const g = sit.geste;
  const plein = (cle, onClick) => <Bouton variante="plein" ajuste chargement={g === 'brancher' && !!(F && F.brancheEnCours)} onClick={onClick} attrs={{ 'data-voyant-geste': g }}>{tr(cle)}</Bouton>;
  const bouton = g === 'reprendre' ? plein('voy.b.reprendre', reprendre)
    : g === 'brancher' ? plein('voy.b.brancher', brancher)
      : g === 'recharger' ? plein('voy.b.recharger', () => { try { window.location.reload(); } catch (_) {} })
        : g === 'maj' && onMaj ? plein('voy.b.maj', onMaj)
          : g === 'page' && onMaj ? plein('voy.b.page', onMaj)
            : g === 'installer' && onMaj ? plein('voy.b.installer', onMaj)
              : g === 'ouvrir' ? <a className="n-fv-lien is-plein" href={LIENS.vinted} target="_blank" rel="noreferrer" data-voyant-geste="ouvrir">{tr('voy.b.ouvrirVinted')}</a> : null;
  // Sans l'extension ici, aucun bouton d'ici ne la rallume : LA consigne, en clair.
  const consigne = g === 'ordinateur' ? tr(sit.code === 'jamais' ? 'voy.g.installerOrdi' : tel || !ou ? 'voy.g.ouvrirOrdi' : 'voy.g.ouvrirNav', { nav: ou }) : '';
  return (
    <section className="n-fv-sit" data-fv-situation={sit.code} data-fv-geste={g} data-fv-ici={sit.ici || undefined}>
      <span className="n-voyant-entete" data-voyant-diode={DIODE_SIT[sit.code] || 'gris'} aria-hidden="true"><Ordinateur vif={sit.code === 'marche'}/><span className="n-voyant-diode is-grande"/></span>
      <div className="n-fv-sit-t">
        <h3 className="n-fv-titre" data-voyant-phrase="">{titre}</h3>
        {sous ? <p className="n-fv-sous">{sous}</p> : null}
        {sit.code === 'marche' ? <Ouverts comptes={ouverts}/> : null}
        {consigne ? <p className="n-fv-consigne" data-voyant-geste="ordinateur">{consigne}</p> : null}
        {bouton || sit.code === 'autre-vrm' ? <div className="n-fv-boutons">{bouton}
          {sit.code === 'autre-vrm' ? <button type="button" className="n-fv-lien is-contour" data-voyant-geste="changer-vrm" onClick={() => changerCompteVrm({ title: tr('voy.k.changer'), desc: tr('voy.k.changer.desc') })}>{tr('voy.b.changer')}</button> : null}
        </div> : null}
        {rate ? <p className="n-fv-sous" role="alert" data-fv-rate="">{rate}</p> : null}
        {/* Un autre ordinateur est en marche, mais l'extension d'ICI a un souci : dit à part, jamais à la place. */}
        {sit.ici && sit.ici !== sit.code ? <p className="n-fv-sous" data-fv-ici-dit={sit.ici}>{tr('voy.s.ici', { quoi: tr('voy.s.' + sit.ici) })}</p> : null}
        {sit.code === 'eteint' ? <Pourquoi libelle={tr('voy.pq.titre')} attrs={{ 'data-fv-pourquoi': '' }}><p>{tr('voy.pq.compte')}</p><p>{tr('voy.pq.onglet')}</p></Pourquoi> : null}
      </div>
    </section>
  );
}

// 2 · CE QUI L'ATTEND
const NOMS_GESTES = new Set(['repondre', 'accepter', 'refuser', 'contreOffre', 'prix', 'modifier', 'photo', 'lot', 'remettre', 'masquer', 'afficher', 'republier', 'bordereau', 'relire', 'favoris', 'favorisPilote', 'pauseTout', 'vacances', 'creer', 'pause', 'supprimer', 'publier', 'offre', 'aimes']);
function Gardes({ g, sit, maintenant }) {
  const retour = sit.code === 'eteint';
  if (g ? !g.n : !retour) return null;   // rien en attente : rien à dire ; « pas su » ne se dit que si elle est éteinte
  // Le titre n'a rien à sa droite (« 4 gestes ga… » était coupé par l'heure) : l'heure ouvre la 2e ligne, la date seulement si ce n'est pas
  // aujourd'hui ; au plus trois gestes nommés, le reste compté.
  const l = g && g.n ? g.gestes : [], jourDit = g && g.fin && new Date(g.fin).getDate() === new Date(maintenant).getDate();
  const quoi = [g && g.n && g.fin ? tr('voy.r.jusqua', { quand: jourDit ? heureCourte(g.fin) : quandVu(g.fin, maintenant) }).replace(/^./, (c) => c.toUpperCase()) : '',
    ...l.slice(0, 3).map((x) => `${tr(NOMS_GESTES.has(x.geste) ? 'adist.g.' + x.geste : 'voy.r.autre')}${x.n > 1 ? ' × ' + x.n : ''}`), l.length > 3 ? '+ ' + l.slice(3).reduce((a, x) => a + x.n, 0) : ''].filter(Boolean).join(' · ');
  return (
    <Groupe titre={tr(retour ? 'voy.r.titre' : 'voy.r.attente')} attrs={{ 'data-fv-gardes': g ? String(g.n) : 'passu' }}>
      <Rangee titre={g === null ? '—' : g.n ? tr('voy.r.n', { n: g.n }) : tr('voy.r.zero')} lignes={2} sousTitre={g === null ? tr('voy.r.passu') : g.n ? quoi : tr('voy.r.relit')} sousLignes={2}
        fin={g && g.n ? 'chevron' : null} onClick={g && g.n ? () => aller('?tab=adistance') : null}/>
    </Groupe>
  );
}

// 3 · LE DÉTAIL D'UN COMPTE : toutes les dates et tous les nombres d'avant, en tableau.
function Detail({ x, caps, presences, sit, maintenant, onMaj, Icon, aussiGestes }) {
  const { c, i } = x, d = detailCapturesVoyant(caps, c.site, c.id), q = (d && d.quand) || {};
  const rf = relectureDuCompte(presences, c, maintenant), lu = dernierLu(c, rf);
  const L = [];
  if (i.total !== null) {
    L.push(['enligne', tr('voy.d.enligne'), i.enligne, q.annonces]);
    if (i.aconfirmer) L.push(['aconfirmer', tr('voy.d.aconfirmer'), i.aconfirmer, 0]);
    if (i.masquees) L.push(['masquees', tr('voy.d.masquees'), i.masquees, 0]);
  }
  // « Annonces lues » : toute la liste rangée, vendues comprises (le nombre d'avant, nommé pour ce qu'il est).
  if ((d && Number.isInteger(d.annonces)) || q.annonces) L.push(['annonces', tr('voy.d.annonces'), d.annonces, q.annonces]);
  for (const s of ['ventes', 'achats', 'messages', 'avis', 'notifications']) if ((d && Number.isInteger(d[s])) || q[s]) L.push([s, tr('voy.f.' + s), d[s], q[s]]);
  // La raison générale (extension éteinte, tout arrêté) est en tête de la feuille : ici, seulement ce qui est propre à CE compte.
  const phraseRf = rf && rf.code !== 'extension' && !(rf.code === 'arret' && sit.code === 'arret') ? phraseRelecture(rf, c.site) : '';
  const g = gesteDeblocage(c), raison = c.raison ? texteCourt(c.raison) : '';
  return (
    <>
      <p className="n-rc-lu" data-rc-lu="">{lu === undefined ? tr('voy.luPasSu') : lu ? tr('voy.d.lu', { date: quandRelu(lu, maintenant) }) : tr('voy.jamaisLu')}</p>
      {phraseRf ? <p className="n-rc-lu" data-voyant-relecture={rf.code || 'ok'}>{phraseRf}</p> : null}
      {L.length ? <table className="n-rc-table" data-voyant-capte="" data-voyant-sortes={Object.keys(q).join(',')}>
        <thead className="vrm-sr"><tr><th scope="col">{tr('voy.d.quoi')}</th><th scope="col">{tr('voy.d.nombre')}</th><th scope="col">{tr('voy.d.quand')}</th></tr></thead>
        <tbody>{L.map(([k, nom, n, t]) => <tr key={k} data-rc-fait={k} data-rc-n={Number.isInteger(n) ? String(n) : ''}><th scope="row">{nom}</th><td>{Number.isInteger(n) ? n.toLocaleString(localeCourante()) : ''}</td><td title={t ? quandRelu(t, maintenant) : undefined}>{t ? ageTraduit(t, maintenant) : ''}</td></tr>)}</tbody>
      </table> : null}
      {/* SES gestes, seulement s'ils ne sont pas les mêmes pour tous (sinon : une fois, plus bas). */}
      {aussiGestes ? <div className="n-fv-puces" role="list" aria-label={tr('voy.peut')} data-voyant-raison={c.raison ? c.raison.raison : ''}>{c.tuiles.map((t) => <Puce key={t.id} t={t} Icon={Icon}/>)}</div> : null}
      {aussiGestes && raison ? <p className="n-rc-lu">{raison}</p> : null}
      <div className="n-rc-gestes">
        <button type="button" className="n-fv-lien is-contour" data-rc-ouvrir={c.site + ':' + c.id} onClick={() => { demanderCompte(c.site, c.id); aller('?tab=adistance'); }}>{tr('voy.b.compte')}</button>
        {g === 'maj' && onMaj ? <button type="button" className="n-fv-lien is-contour" data-voyant-geste="maj" onClick={onMaj}>{tr('voy.g.maj')}</button>
          : g === 'ouvrir' ? <a className="n-fv-lien is-contour" href={LIENS[c.site]} target="_blank" rel="noreferrer" data-voyant-geste="ouvrir">{tr('voy.b.ouvrirSite', { site: SITES[c.site] || c.site })}</a> : null}
      </div>
    </>
  );
}
// La dernière lecture : la capture rangée, ou la relecture sans naviguer si elle est plus récente (Leboncoin, Vestiaire : seule source).
const dernierLu = (c, rf) => (rf && rf.lu && !(Number(c.lu) >= rf.lu) ? rf.lu : c.lu);

function Puce({ t, Icon }) {
  return (
    <span role="listitem" className="n-fv-puce" data-voyant-tuile={t.id} data-voyant-ok={t.ok ? 'oui' : 'non'}>
      {Icon ? <span aria-hidden="true" className="n-fv-puce-ic"><Icon name={t.icone} size={16}/></span> : null}{tr('voy.t.' + t.id)}<span className="vrm-sr">{' · ' + tr(t.ok ? 'voy.t.oui' : 'voy.t.non')}</span>
    </span>
  );
}

export default function FeuilleVoyant({ e, sit, F, caps, maintenant, Icon, onMaj, base = '', entetes = null, onFermer }) {
  const presences = F && F.presences;
  const uids = React.useMemo(() => e.comptes.filter((c) => c.site === 'vinted').map((c) => c.id), [e]);
  const { infos, gardes, fini } = useDonneesFeuille({ base, entetes, uids });
  const pret = infos !== undefined && gardes !== undefined && (caps !== undefined || fini) && (sit.code !== 'lecture' || fini);
  // L'ordre et le repli sont décidés UNE fois, quand tout est lu : rien ne change de place sous le doigt. Les textes, eux, suivent.
  const fige = React.useRef(null);
  const rang = React.useMemo(() => {
    const r = rangerComptes(e.comptes, infos, maintenant), k = (x) => x.c.site + ':' + x.c.id;
    if (!pret) return r;
    const su = !!(infos && infos.annonces && infos.ventes);   // lu APRÈS l'attente : reclassé une fois, jamais plus
    if (!fige.current || (su && !fige.current.su)) fige.current = { su, v: r.visibles.map(k), r: r.replies.map(k) };
    const par = new Map([...r.visibles, ...r.replies].map((x) => [k(x), x])), { v, r: re } = fige.current;
    const connus = new Set([...v, ...re]);
    return { visibles: [...v.map((x) => par.get(x)).filter(Boolean), ...[...par].filter(([x]) => !connus.has(x)).map(([, x]) => x)], replies: re.map((x) => par.get(x)).filter(Boolean) };
  }, [e, infos, maintenant, pret]);
  const allumes = Array.isArray(presences) ? presences.filter((p) => p && Number(p.atMs) > 0 && maintenant - Number(p.atMs) < VOYANT_ALLUME_MS) : [];
  const enCours = new Set([...(gardes ? gardes.cours : []), ...allumes.map((p) => p.enCours).filter(Boolean), ...allumes.filter((p) => p.favoris && p.favoris.actif && !p.favoris.pause).map((p) => 'fav:' + p.favoris.uid)]).size;
  const { gestes } = gestesEnsemble(e), aucun = !e.nAgit;
  const plusieursSites = new Set(e.comptes.map((c) => c.site)).size > 1;
  const sous = (c) => {
    const lu = dernierLu(c, relectureDuCompte(presences, c, maintenant));
    return [c.ouvert === true ? tr('voy.c.ouvert') : '', lu === undefined ? (c.site === 'vinted' ? tr('voy.luPasSu') : SITES[c.site] || c.site) : !lu ? tr('voy.jamaisLu') : maintenant - lu < A_JOUR_MS ? tr('voy.c.ajour') : tr('voy.relu', { quand: ageTraduit(lu, maintenant) })].filter(Boolean).join(' · ').replace(/^./, (x) => x.toUpperCase());
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('voy.titre')} attrs={{ 'data-voyant-feuille': e.niveau, 'data-fv-pret': pret ? '1' : '0' }}>
      <Situation sit={sit} F={F} ouverts={e.comptes.filter((c) => c.ouvert === true)} enCours={enCours} maintenant={maintenant} onMaj={onMaj}/>
      {!pret ? <Attente forme="rangees" n={6} vignette={44}/> : <>
        <Gardes g={gardes} sit={sit} maintenant={maintenant}/>
        {gestes.length ? <Groupe titre={tr('voy.peut')} attrs={{ 'data-fv-gestes': aucun ? 'aucun' : 'oui' }}>
          <div className="n-fv-ensemble">
            <div className="n-fv-puces is-tuiles" role="list">{gestes.map((t) => <Puce key={t.id} t={t} Icon={Icon}/>)}</div>
            <p className="n-fv-sous">{aucun ? tr(sit.code === 'marche' ? 'voy.e.ouvre' : sit.code === 'arret' ? 'voy.e.arret' : 'voy.e.eteint') : tr('voy.nAgit', { n: e.nAgit })}</p>
          </div>
        </Groupe> : null}
        {!e.comptes.length ? <p className="n-voyant-vide">{tr('voy.aucunCompte')}</p>
          : <ListeComptes titre={tr('voy.c.titre', { n: e.comptes.length })} visibles={rang.visibles} replies={rang.replies} cle={(x) => x.c.site + ':' + x.c.id}
            rendre={(x, { ouvert, onBascule }) => <RangeeCompte compte={{ uid: x.c.id, login: x.c.nom, site: x.c.site }} etat={x.c.etat} marque={plusieursSites} sous={sous(x.c)}
              valeur={x.c.site !== 'vinted' ? null : x.i.total === null ? '—' : tr('voy.n.annonces', { n: x.i.total })} ouvert={ouvert} onBascule={onBascule}
              attrs={{ 'data-voyant-ligne': x.c.site + ':' + x.c.id, 'data-voyant-etat': x.c.etat, 'data-voyant-ouvert': x.c.ouvert === null ? 'passu' : x.c.ouvert ? 'oui' : 'non' }}>
              <Detail x={x} caps={caps} presences={presences} sit={sit} maintenant={maintenant} onMaj={onMaj} Icon={Icon} aussiGestes={!aucun}/>
            </RangeeCompte>}/>}
        <Navigateurs sit={sit} e={e} maintenant={maintenant}/>
        {allumes.length ? <div className="n-voyant-robot"><React.Suspense fallback={null}><RobotMaintenant presences={allumes} base={base} entetes={entetes} Icon={Icon}/></React.Suspense></div> : null}
      </>}
    </Feuille>
  );
}
