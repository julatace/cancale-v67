// ══════════════════════════════════════════════════════════════════════════════
//  LE STOCK ACCOMPAGNÉ (4 déc. 2026, lot stock-simple) — Julien : « on doit être parfaitement accompagné, encore plus ».
//  · INSTALLATION GUIDÉE (le geste principal de l'écran vide, et relançable depuis le « ? ») : « Où ranges-tu tes
//    articles ? » (une case par forme + combien), un écran par meuble (+/− avec l'aperçu en direct et un exemple concret),
//    puis « Ta première paire ». Une barre de progression ; tout se ferme ; rien d'obligatoire.
//  · BULLES (après l'installation ou sur demande ; une à la fois, « 2 sur 4 · Suivant », fermables, jamais revues).
//  · LE « ? » : des aides courtes en DÉMOS ANIMÉES dans l'app (aucune vidéo) — plusieurs pulls dans une case, diviser une
//    case, déplacer un meuble, une paire vendue.
//  Aucune écriture ici, sauf les meubles créés par SON « Créer mes meubles » (`s.ajouterMeubles`) et les mémos de l'appareil
//  (installation vue, bulles vues). Pas de carte de reproche (§2.10).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, BoutonIcone, Feuille, Champ } from '../natif/index.js';
import MeubleDessin from './MeubleDessin.jsx';
import { FORMES_ORDRE, bornesDe, meubleNeuf, meubleRegle, avecCapaciteTout } from '../stockPlaces.js';
import { PLACES_MAX } from '../caseCapacite.js';

const CLE_INSTALL = 'vrm_stock_installation_vue';
const CLE_BULLES = 'vrm_stock_bulles_vues';
const lireLs = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const ecrireLs = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
export const installationVue = () => lireLs(CLE_INSTALL) === '1';
export const marquerInstallationVue = () => ecrireLs(CLE_INSTALL, '1');

// ── L'INSTALLATION GUIDÉE ─────────────────────────────────────────────────────
export function InstallationGuidee({ s, ouverte, fermer, rangerPremiere }) {
  const { Icon } = s;
  const [etape, setEtape] = React.useState(0);                 // 0 : les formes ; 1..n : un meuble ; n+1 : la première paire
  const [combien, setCombien] = React.useState({});            // { etagere: 1, portant: 0, … }
  const [piece, setPiece] = React.useState('');
  const [brouillons, setBrouillons] = React.useState([]);
  React.useEffect(() => { if (ouverte) { setEtape(0); setCombien({}); setPiece(''); setBrouillons([]); } }, [ouverte]);
  const total = FORMES_ORDRE.reduce((n, t) => n + (combien[t] || 0), 0);
  const nEcrans = 1 + (brouillons.length || total || 1) + 1;
  const pas = (v, set, min, max, quoi, attr) => (
    <span className="sm-pas">
      <BoutonIcone libelle={tr('stp.moins', { quoi })} icone={<Icon name="minus" size={20}/>} indisponible={v <= min} onClick={() => set(Math.max(min, v - 1))} attrs={{ 'data-stp-inst-moins': attr }}/>
      <span className="sm-pas-n" data-stp-inst-n={attr}>{nombre(v)}</span>
      <BoutonIcone libelle={tr('stp.plus', { quoi })} icone={<Icon name="plus" size={20}/>} indisponible={v >= max} onClick={() => set(Math.min(max, v + 1))} attrs={{ 'data-stp-inst-plus': attr }}/>
    </span>
  );
  const suivreFormes = () => {
    const l = [];
    for (const t of FORMES_ORDRE) for (let k = 0; k < (combien[t] || 0); k++) {
      const n = l.filter((x) => x.type === t).length;
      l.push(meubleNeuf({ id: 'neuf-' + t + '-' + k, type: t, name: tr('etag.type.' + t) + ' ' + String.fromCharCode(65 + (n % 26)), piece: piece.trim() }));
    }
    setBrouillons(l); setEtape(1);
  };
  const creer = () => { s.ajouterMeubles(brouillons); marquerInstallationVue(); setEtape(brouillons.length + 1); };
  const fin = () => { marquerInstallationVue(); fermer(); };
  const iM = etape - 1, m = etape >= 1 && etape <= brouillons.length ? brouillons[iM] : null;
  const changerM = (ch) => setBrouillons((l) => l.map((x, k) => (k === iM ? meubleRegle(x, ch) : x)));
  const progression = Math.round(((etape + 1) / nEcrans) * 100);
  let corps = null, pied = null, titre = tr('stp.inst.titre');
  if (etape === 0) {
    corps = <>
      <p className="stp-inst-q">{tr('stp.inst.q')}</p>
      <Groupe>
        {FORMES_ORDRE.map((t) => <Rangee key={t} titre={tr('etag.type.' + t)} sousTitre={tr('stp.forme.' + t)}
          valeur={pas(combien[t] || 0, (v) => setCombien((c) => ({ ...c, [t]: v })), 0, 6, tr('etag.type.' + t).toLowerCase(), t)} attrs={{ 'data-stp-inst-forme': t }}/>)}
      </Groupe>
      <Groupe titre={tr('stp.inst.piece')}>
        <div className="sm-carte-pad"><Champ libelle={tr('stp.piece')} valeur={piece} onChange={setPiece} attrs={{ 'data-stp-inst-piece': '', maxLength: 40, placeholder: tr('stp.piecePh') }}/></div>
      </Groupe>
    </>;
    pied = <Bouton variante="plein" indisponible={!total} onClick={suivreFormes} attrs={{ 'data-stp-inst-suivant': '0' }}>{total ? tr('stp.inst.suivant') : tr('stp.inst.choisis')}</Bouton>;
  } else if (m) {
    const b = bornesDe(m.type);
    const motR = m.type === 'portant' ? 'stp.barres' : m.type === 'commode' ? 'stp.tiroirs' : 'stp.etages';
    const motC = m.type === 'portant' ? 'stp.cintresPar.barres' : m.type === 'commode' ? 'stp.casesPar.tiroirs' : 'stp.casesPar.etages';
    const cap = (() => { const v = m.places && Object.values(m.places)[0]; return Number(v) || 1; })();
    titre = m.name;
    corps = <>
      <div className="stp-apercu" data-stp-inst-apercu={`${m.cols}x${m.rows}`}><MeubleDessin m={m} info={() => null} mode="loin"/></div>
      <Groupe>
        <div className="sm-carte-pad"><Champ libelle={tr('cqm.meuble.nom')} valeur={m.name} onChange={(v) => changerM({ name: v })} attrs={{ 'data-stp-inst-nom': '', maxLength: 40 }}/></div>
      </Groupe>
      {m.type !== 'carton' ? <Groupe>
        <Rangee titre={tr(motR)} valeur={pas(m.rows, (v) => changerM({ rows: v }), 1, b.rowsMax, tr(motR).toLowerCase(), 'rangees')}/>
        {b.colsMax > 1 ? <Rangee titre={tr(motC)} valeur={pas(m.cols, (v) => changerM({ cols: v }), 1, b.colsMax, tr(motC).toLowerCase(), 'colonnes')}/> : null}
      </Groupe> : null}
      <Groupe pied={tr('stp.parPlaceEx')}>
        <Rangee titre={tr('stp.parPlace')} valeur={pas(cap, (v) => setBrouillons((l) => l.map((x, k) => (k === iM ? avecCapaciteTout(x, v) : x))), 1, PLACES_MAX, tr('stp.parPlace').toLowerCase(), 'par-place')}/>
      </Groupe>
    </>;
    pied = <div className="sm-gestes-bas">
      <Bouton variante="texte" onClick={() => setEtape(etape - 1)} attrs={{ 'data-stp-inst-retour': '' }}>{tr('stp.inst.retour')}</Bouton>
      {etape < brouillons.length
        ? <Bouton variante="plein" onClick={() => setEtape(etape + 1)} attrs={{ 'data-stp-inst-suivant': String(etape) }}>{tr('stp.inst.suivant')}</Bouton>
        : <Bouton variante="plein" onClick={creer} attrs={{ 'data-stp-inst-creer': String(brouillons.length) }}>{(brouillons.length === 1 ? tr('stp.inst.creer1') : tr('stp.inst.creerN', { n: brouillons.length }))}</Bouton>}
    </div>;
  } else {
    titre = tr('stp.inst.premiere');
    corps = <div className="sm-fin" data-stp-inst-fin="">
      <span className="sm-fin-ic" aria-hidden="true"><Icon name="check" size={30}/></span>
      <p className="sm-fin-titre">{(brouillons.length === 1 ? tr('stp.inst.prets1') : tr('stp.inst.pretsN', { n: brouillons.length }))}</p>
      <p className="sm-aide">{(s.aRanger || []).length ? tr('stp.inst.premiereEx') : tr('stp.inst.rienARanger')}</p>
    </div>;
    pied = (s.aRanger || []).length
      ? <Bouton variante="plein" onClick={() => { fin(); setTimeout(rangerPremiere, 340); }} attrs={{ 'data-stp-inst-ranger': '' }}>{tr('stp.inst.rangerPremiere')}</Bouton>
      : <Bouton variante="plein" onClick={fin} attrs={{ 'data-stp-inst-terminer': '' }}>{tr('stp.inst.terminer')}</Bouton>;
  }
  return (
    <Feuille ouverte={ouverte} onFermer={fin} titre={titre} detente="pleine" pied={pied} className="sr-feuille sm-feuille" attrs={{ 'data-stp-installation': String(etape) }}>
      <div className="stp-progression" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progression} aria-label={tr('stp.inst.etape', { n: etape + 1, t: nEcrans })}>
        <span style={{ width: progression + '%' }}/>
      </div>
      <p className="stp-inst-etape" data-stp-inst-etape={`${etape + 1}/${nEcrans}`}>{tr('stp.inst.etape', { n: etape + 1, t: nEcrans })}</p>
      {corps}
    </Feuille>
  );
}

// ── LES BULLES ────────────────────────────────────────────────────────────────
const BULLES = [
  { cle: 'ranger', cible: '[data-sr-lancer]', texte: 'stp.bulle.ranger' },
  { cle: 'chercher', cible: '[data-sr-cherche]', texte: 'stp.bulle.chercher' },
  { cle: 'vues', cible: '[data-sr-segment]', texte: 'stp.bulle.vues' },
  { cle: 'aide', cible: '[data-stp-aide-ouvrir]', texte: 'stp.bulle.aide' },
];
export function Bulles({ actif }) {
  const [vues] = React.useState(() => lireLs(CLE_BULLES) === '1');
  const [k, setK] = React.useState(0);
  const [pos, setPos] = React.useState(null);
  const liste = React.useMemo(() => BULLES, []);
  const b = !vues && actif ? liste[k] : null;
  React.useEffect(() => {
    if (!b) { setPos(null); return undefined; }
    let stop = false;
    const placer = () => {
      if (stop) return;
      const el = document.querySelector(b.cible);
      if (!el) { setPos(null); return; }
      const r = el.getBoundingClientRect();
      if (!r.width) { setPos(null); return; }
      const haut = r.bottom + 10 + 120 > innerHeight;
      setPos({ x: Math.max(16, Math.min(innerWidth - 16 - 280, r.left + r.width / 2 - 140)), y: haut ? r.top - 10 : r.bottom + 10, haut, fx: r.left + r.width / 2 });
    };
    placer();
    const t = setInterval(placer, 500);
    addEventListener('scroll', placer, true); addEventListener('resize', placer);
    return () => { stop = true; clearInterval(t); removeEventListener('scroll', placer, true); removeEventListener('resize', placer); };
  }, [b]);
  if (!b || !pos) return null;
  const finir = () => { ecrireLs(CLE_BULLES, '1'); setK(liste.length); };
  const suivant = () => { if (k + 1 >= liste.length) finir(); else setK(k + 1); };
  return (
    <div className={'stp-bulle' + (pos.haut ? ' is-haut' : '')} role="dialog" aria-live="polite" data-stp-bulle={b.cle}
      style={{ left: pos.x, top: pos.haut ? undefined : pos.y, bottom: pos.haut ? innerHeight - pos.y : undefined, '--stp-fleche': Math.round(pos.fx - pos.x) + 'px' }}>
      <p className="stp-bulle-t">{tr(b.texte)}</p>
      <div className="stp-bulle-pied">
        <span className="stp-bulle-n">{tr('stp.bulle.n', { n: k + 1, t: liste.length })}</span>
        <button type="button" className="stp-bulle-b" onClick={finir} data-stp-bulle-fermer="">{tr('vsc.fermer')}</button>
        <button type="button" className="stp-bulle-b is-fort" onClick={suivant} data-stp-bulle-suivant="">{k + 1 >= liste.length ? tr('stp.bulle.fin') : tr('stp.bulle.suivant')}</button>
      </div>
    </div>
  );
}

// ── LE « ? » : LES DÉMOS ANIMÉES ──────────────────────────────────────────────
const DEMOS = ['pulls', 'diviser', 'deplacer', 'vendue'];
function Demo({ cle }) {
  // Une petite scène dessinée en CSS (src/stockV2/meubles.css, `.stp-demo-*`) qui joue en boucle ; mouvement réduit ⇒ l'image finale.
  return (
    <div className={'stp-demo stp-demo-' + cle} aria-hidden="true" data-stp-demo={cle}>
      <div className="stp-demo-meuble">
        <span className="stp-demo-case c1"><i/><i/><i/></span>
        <span className="stp-demo-case c2"><i/></span>
        <span className="stp-demo-case c3"/>
      </div>
      <span className="stp-demo-doigt"/>
    </div>
  );
}
export function AideStock({ s, ouverte, fermer, relancerInstallation, revoirBulles }) {
  const { Icon } = s;
  const [vue, setVue] = React.useState(null);
  React.useEffect(() => { if (ouverte) setVue(null); }, [ouverte]);
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={vue ? tr('stp.aide.' + vue) : tr('stp.aide.titre')} detente="pleine" className="sr-feuille sm-feuille" attrs={{ 'data-stp-aide': vue || 'menu' }}
      pied={vue ? <Bouton variante="texte" onClick={() => setVue(null)} attrs={{ 'data-stp-aide-retour': '' }}>{tr('stp.inst.retour')}</Bouton> : null}>
      {vue ? (
        <div className="sm-seance">
          <Demo cle={vue}/>
          <p className="stp-inst-q">{tr('stp.aide.' + vue + '.t')}</p>
          <p className="sm-aide">{tr('stp.aide.' + vue + '.d')}</p>
        </div>
      ) : (<>
        <Groupe>
          {DEMOS.map((d) => <Rangee key={d} icone={<Icon name="play" size={22}/>} titre={tr('stp.aide.' + d)} fin="chevron" onClick={() => setVue(d)} attrs={{ 'data-stp-aide-demo': d }}/>)}
        </Groupe>
        <Groupe>
          <Rangee icone={<Icon name="spark" size={22}/>} titre={tr('stp.inst.relancer')} fin="chevron" onClick={() => { fermer(); setTimeout(relancerInstallation, 340); }} attrs={{ 'data-stp-aide-installer': '' }}/>
          <Rangee icone={<Icon name="help" size={22}/>} titre={tr('stp.bulle.revoir')} onClick={() => { ecrireLs(CLE_BULLES, '0'); fermer(); setTimeout(revoirBulles, 340); }} attrs={{ 'data-stp-aide-bulles': '' }}/>
        </Groupe>
      </>)}
    </Feuille>
  );
}
