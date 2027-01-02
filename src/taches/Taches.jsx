// ── src/taches/Taches.jsx — « TÂCHES », LE BLOC EN BAS À DROITE (26 déc., ordinateur seulement) ─────────────────────────────
// Julien : « une seule liste de tâches, la même aux deux endroits, avec le vrai résultat ». La liste est celle de l'extension de
// CE navigateur (commande `taches` : background.js, bloc <taches-regle>), le même bloc que sur la page Vinted (vrm-taches.js).
// Ici : le dessin et SES touches. Annuler et effacer repartent vers l'extension (`tachesGeste`), qui refait ses gardes.
// (2 janv. 2027) `sansSerie` : la série de republications est dite par la pastille « En direct » (src/activite/), une seule fois ; une
// extension d'avant 5.828, que la pastille ne lit pas, ignore ce mot et la laisse ici.
// Une extension qui ne connaît pas la commande, ou qui ne répond pas ⇒ rien n'est montré (« pas su » n'est pas « rien »).
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, monnaie as euros, heure as heureLoc } from '../i18n/index.js';
import { vmrCmd, useExtVivante } from '../App.jsx';
import './taches.css';

const STATUTS = ['cours', 'attente', 'echec', 'fait', 'annule'];
const A_VARIANTE = ['annuler', 'effacer', 'gardees', 'n_articles', 'e_apres_pub', 'e_apres_art', 'e_apres_msg', 'e_apres_act'];
const mot = (cle) => tr('taches.' + cle);   // une clé choisie par un code fermé (type, statut, geste, raison)
const n1 = (cle, n, v) => tr('taches.' + cle + (Number(n) === 1 && A_VARIANTE.includes(cle) ? '_1' : ''), { n, ...(v || {}) });
const TYPES = ['republier', 'programme', 'modif', 'favori', 'message', 'accepter', 'refuser', 'contre', 'photo', 'reponse', 'baisse', 'prix', 'masquer', 'supprimer', 'publier', 'lot', 'offre', 'agent', 'relance', 'bordereau', 'vacances', 'evaluation', 'apresvente', 'pause', 'retrait'];
const PERSONNE = ['favori', 'message', 'accepter', 'refuser', 'contre', 'photo', 'reponse', 'offre', 'relance', 'agent', 'evaluation'];
const image = (u) => /^https:\/\/[\w.-]*(vinted\.net|vestiairecollective\.com|leboncoin\.fr)\//.test(String(u || ''));
const heure = (ms) => { const d = new Date(Number(ms)); return d.toDateString() === new Date().toDateString() ? heureLoc(d) : heureLoc(d, { weekday: 'short', hour: '2-digit', minute: '2-digit' }); };
const titre = (x) => x.titre || (x.type === 'programme' ? n1('n_articles', x.n) : x.num ? 'N° ' + x.num : tr(PERSONNE.includes(x.type) ? 'taches.sans_nom' : 'taches.sans_titre'));
const nom = (x) => titre(x) + (x.prix > 0 ? ' · ' + euros(x.prix) : '');   // « pseudo · 137,20 € »
const etape = (x) => { const e = x.etape || {}; return n1('e_' + e.c, e.n, { k: e.k, h: e.h ? heure(e.h) : '' }); };
// Le code d'un favori pas envoyé : dit quand VRM a le mot, sinon l'étape seule (« Refusé »).
const RAISONS_FAVORI = ['annonce_indisponible', 'article_vendu', 'favori_trop_ancien', 'notification_pas_trouvee', 'conversation_deja_contactee', 'conversation_existante', 'offre_sous_plancher', 'conversation_refusee', 'filtre', 'element_introuvable', 'identite_non_confirmee', 'fil_non_relu', 'destinataire_different', 'article_different', 'variable_manquante', 'onglet_vinted', 'compte_vinted_different', 'compte_vinted_absent', 'pause_vinted', 'vinted_robot', 'texte_refuse', 'telephone_a_verifier', 'texte_interdit', 'offre_refusee', 'offre_prix_inconnu', 'quota_extension', 'tout_arrete', 'autorisation_expiree', 'creation_non_confirmee', 'reponse_inconnue', 'offre_incertaine', 'offre_apres_message', 'historique_non_verifie', 'vrm_attend', 'offre_sans_plancher', 'vrm_muet', 'exclu', 'sous_prix_mini', 'offre_garde_prix'];
const raisonFavori = (r) => (RAISONS_FAVORI.includes(r) ? mot('r_' + r) : '');
const raison = (x) => { const r = x.rfav ? raisonFavori(x.rfav) : String(x.raison || ''); return r ? r.charAt(0).toUpperCase() + r.slice(1) : ''; };

const ROND = {
  attente: <circle cx="8" cy="8" r="6.25"/>,
  cours: <><circle cx="8" cy="8" r="6.25" opacity=".25"/><path className="tourne" d="M8 1.75A6.25 6.25 0 0 1 14.25 8"/></>,
  fait: <><circle cx="8" cy="8" r="6.25"/><path d="M5.4 8.2l1.8 1.8 3.5-3.8"/></>,
  echec: <><circle cx="8" cy="8" r="6.25"/><path d="M8 4.9v3.7M8 11h.01"/></>,
  annule: <><circle cx="8" cy="8" r="6.25"/><path d="M5.5 8h5"/></>,
};
const Rond = ({ s }) => <svg className="rond" data-rond={s} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">{ROND[s] || ROND.attente}</svg>;
const Chevron = () => <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.5 6.5L8 10l3.5-3.5"/></svg>;

// Un échec sur Vinted : la conversation, sinon l'annonce, à un toucher (l'identité de la tâche, jamais cherchée).
const voir = (x) => (x.statut !== 'echec' || x.site !== 'vinted' ? '' : /^[\w-]{4,40}$/.test(String(x.conv || '')) ? 'https://www.vinted.fr/inbox/' + x.conv : /^\d{4,20}$/.test(String(x.itemId || '')) && x.geste !== 'reprendre_retiree' ? 'https://www.vinted.fr/items/' + x.itemId : '');
// 29 déc. (<frise-suit-vinted>, Julien : « il faut un compte rendu en temps réel sur ce qui se passe réellement ») : chaque étape
//    que Vinted a ACCEPTÉE, avec SON heure (rangée par l'extension), puis l'heure prévue de la mise en ligne et le temps qui reste.
const PAS = { coffre: 'taches.f_coffre', brouillon: 'taches.f_brouillon', supprimee: 'taches.f_supprimee', enligne: 'taches.f_enligne' };
const dans = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + ' s' : Math.ceil(s / 60) + ' min'; };
function Frise({ f }) {
  const [, tic] = React.useState(0);
  React.useEffect(() => { if (!(Number(f.du) > Date.now()) || f.enligne) return undefined; const t = setInterval(() => tic((n) => n + 1), 1000); return () => clearInterval(t); }, [f.du, f.enligne]);
  const l = ['coffre', 'brouillon', 'supprimee', 'enligne'].filter((k) => Number(f[k]) > 0).map((k) => <small key={k} className="pas" data-pas={k}>✓ {tr(PAS[k], { h: heure(f[k]) })}</small>);
  if (!f.enligne && Number(f.du) > Date.now()) l.push(<small key="du" className="pas" data-pas="prevue" data-du={f.du}>{tr('taches.f_prevue', { h: heure(f.du), d: dans(f.du - Date.now()) })}</small>);
  return l.length ? <span className="frise" data-frise="">{l}</span> : null;
}
function Ligne({ x }) {
  const [rate, setRate] = React.useState(false);   // une photo qui ne s'ouvre pas : la case neutre
  const r = raison(x), dite = r && (x.statut === 'echec' || x.statut === 'annule');
  return (
    <li className="ligne" data-tache={x.id} data-statut={x.statut} data-etape={x.etape && x.etape.c}>
      <span className="ronds">{x.ronds.map((s, i) => <React.Fragment key={'rond-' + i}>{i ? <i/> : null}<Rond s={s}/></React.Fragment>)}</span>
      {image(x.photo) && !rate ? <img className="vig" src={x.photo} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setRate(true)}/> : <span className="vig" aria-hidden="true"/>}
      <span className="txt"><b title={nom(x)}>{nom(x)}</b>
        <small>{[mot('t_' + (TYPES.includes(x.type) ? x.type : 'autre')), x.compte].filter(Boolean).join(' · ')}</small>
        <small className="etape">{etape(x)}{dite ? ' · ' + r : ''}</small>
        {x.frise ? <Frise f={x.frise}/> : null}
        {x.geste ? <small>{mot('g_' + x.geste)}</small> : null}
        {voir(x) ? <a className="b" data-voir="" href={voir(x)} target="_blank" rel="noopener noreferrer">{tr('taches.voir')}</a> : null}</span>
    </li>
  );
}

// Le bloc (pur : la liste de l'extension + l'état de l'écran). `ui` : { plie, filtre, menu, vol, mot }.
export function BlocTaches({ v, ui, poser, geste, style, refBloc }) {
  const p = v.par, f = ui.filtre, vus = f === 'tous' ? v.taches : v.taches.filter((x) => x.statut === f);
  const effacer = v.finies ? n1('effacer', v.finies) : '', prets = v.taches.filter((x) => x.gardee && x.statut === 'attente').length;
  const cours = v.taches.find((x) => x.statut === 'cours');
  const menu = (m) => poser({ menu: ui.menu === m ? '' : m });
  const avance = <div className="avance"><span>{tr('taches.finies', { f: v.finies, n: v.n })}</span><i role="progressbar" aria-valuemin={0} aria-valuemax={v.n} aria-valuenow={v.finies} aria-label={tr('taches.titre')}><u style={{ width: Math.round(v.finies / v.n * 100) + '%' }}/></i></div>;
  return (
    <section ref={refBloc} className={'tac' + (ui.plie ? ' plie' : '')} data-taches={v.n} aria-label={tr('taches.titre')} style={style}
      onKeyDown={(e) => { if (e.key === 'Escape' && ui.menu) { e.stopPropagation(); poser({ menu: '' }); } }} onClick={(e) => { if (ui.menu && !e.target.closest('button')) poser({ menu: '' }); }}>
      <header><b className="t">{tr(v.echecs ? 'taches.titre_echec' : 'taches.titre')}</b><span className="n">{v.n}</span>
        <span className="g">
          {ui.plie ? null : v.annulables ? <span className="double"><button type="button" className="b" data-geste="annuler" disabled={ui.vol} onClick={() => geste('annuler')}>{n1('annuler', v.annulables)}</button>
            {effacer ? <button type="button" className="b fl" data-menu="plus" aria-haspopup="menu" aria-expanded={ui.menu === 'plus'} aria-label={tr('taches.plus')} disabled={ui.vol} onClick={() => menu('plus')}><Chevron/></button> : null}</span>
            : effacer ? <button type="button" className="b" data-geste="effacer" disabled={ui.vol} onClick={() => geste('effacer')}>{effacer}</button> : null}
          <button type="button" className={'b nu' + (ui.plie ? '' : ' ouvert')} data-plier="" aria-expanded={!ui.plie} aria-label={tr(ui.plie ? 'taches.deplier' : 'taches.plier')} onClick={() => poser({ plie: !ui.plie, menu: '' })}><Chevron/></button>
        </span>
        {ui.menu === 'plus' && !ui.plie && effacer && v.annulables ? <div className="menu droite" role="menu"><button type="button" role="menuitem" data-geste="effacer" onClick={() => geste('effacer')}>{effacer}</button></div> : null}
      </header>
      {ui.plie ? <>{v.echecs ? null : avance}{cours ? <p className="mini">{titre(cours)} · {etape(cours)}</p> : null}</> : <>
        <div className="barre" hidden={!!v.echecs && !ui.mot}>{p.cours + p.attente ? avance : null}
          <div className="filtre" hidden={!!v.echecs}><button type="button" className="b" data-menu="filtre" aria-haspopup="menu" aria-expanded={ui.menu === 'filtre'} aria-label={tr('taches.filtre') + ' : ' + mot('f_' + f)} onClick={() => menu('filtre')}>{mot('f_' + f)}<Chevron/></button>
            {ui.menu === 'filtre' ? <div className="menu" role="menu">{['tous', ...STATUTS].map((s) => <button key={s} type="button" role="menuitemradio" aria-checked={s === f} data-filtre={s} onClick={() => poser({ filtre: s, menu: '' })}><span>{mot('f_' + s)}</span><em>{s === 'tous' ? v.n : p[s]}</em></button>)}</div> : null}</div>
          {prets ? <p className="note" data-gardees={prets}>{n1('gardees', prets)}</p> : null}
          {ui.mot ? <p className="note" role="status" data-mot="">{ui.mot}</p> : null}
        </div>
        <ul className={'liste' + (vus.some((x) => x.ronds.length > 1) ? ' deux' : '')} tabIndex={0} aria-label={tr('taches.titre')}>
          {vus.length ? vus.map((x) => <Ligne key={x.id} x={x}/>) : <li className="rien">{tr('taches.vide')}</li>}
        </ul></>}
    </section>
  );
}

const CLE_PLI = 'vrm_taches_plie';   // CET appareil seulement (une préférence d'écran)
// La place : au-dessus de toute commande FIXE du bas (répondre, barre de sélection, « Acheter »…). Une commande dans une zone qui
// défile n'est pas fixe : la fin de cette zone remonte au-dessus du bloc.
function basLibre(bloc) {
  const W = window.innerWidth, H = window.innerHeight, sous = (x, y) => document.elementsFromPoint(x, y).filter((e) => !(bloc && bloc.contains(e))); let bas = 16;
  const fixe = (e) => { for (let n = e, i = 0; n && n !== document.body && n !== document.documentElement && i < 40; n = n.parentElement, i++) { const s = getComputedStyle(n); if (s.position === 'fixed' || (s.position === 'sticky' && s.bottom !== 'auto')) return n.getBoundingClientRect().height < H * 0.4; if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 4 && n.tagName !== 'TEXTAREA') return false; } return e.getRootNode() !== document || document.documentElement.scrollHeight <= H + 4; };   // la page entière défile : rien n'y est fixe
  for (let tour = 0; tour < 3; tour++) {
    let haut = bas;
    for (let y = H - bas; y > H - bas - 110; y -= 22) for (let x = W - 24; x > W - 336; x -= 36) for (const el of sous(x, y)) {
      const c = el.closest && el.closest('button, a[href], input, textarea, select, [role="button"]'); if (!c || !fixe(c)) continue;
      const q = c.getBoundingClientRect(); if (q.height && q.height < H * 0.3 && q.width < W * 0.8) haut = Math.max(haut, Math.round(H - q.top + 12));
    }
    if (haut === bas) break; bas = haut;
  }
  if (bas > H * 0.6) bas = 16;
  return bas;
}

export default function Taches() {
  const ext = useExtVivante();
  const [v, setV] = React.useState(null);
  const [bas, setBas] = React.useState(16);
  const [ui, setUi] = React.useState(() => { let plie = true; try { plie = localStorage.getItem(CLE_PLI) !== '0'; } catch (_) {}   /* replié d'abord : déplié, il couvre les « ⋯ » des lignes — SON choix est gardé */ return { plie, filtre: 'tous', menu: '', vol: false, mot: '' }; });
  const poser = (o) => { if ('plie' in o) { try { localStorage.setItem(CLE_PLI, o.plie ? '1' : '0'); } catch (_) {} } setUi((u) => ({ ...u, ...o })); };
  const refBloc = React.useRef(null), vRef = React.useRef(null), luAt = React.useRef(0), enVol = React.useRef(false);
  vRef.current = v;
  const present = !!(ext && ext.present);
  const lire = React.useCallback(async () => {
    if (enVol.current || document.hidden) return;
    enVol.current = true; luAt.current = Date.now();
    let r = null; try { r = await vmrCmd({ cmd: 'taches', sansSerie: true }, 9000); } catch (_) { r = null; }
    enVol.current = false;
    if (r && r.taches && r.taches.v === 1 && Array.isArray(r.taches.taches)) setV(r.taches);
  }, []);
  React.useEffect(() => {
    if (!present) return undefined;
    let m = null;
    const bientot = () => { if (!m) m = setTimeout(() => { m = null; lire(); }, Math.max(100, 900 - (Date.now() - luAt.current))); };
    const maj = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && d.quoi === 'taches') bientot(); };
    lire();
    window.addEventListener('vrm:ext', maj); document.addEventListener('visibilitychange', bientot);
    const t = setInterval(() => { const x = vRef.current; if (x && x.par.cours + x.par.attente) bientot(); }, 15000);
    return () => { window.removeEventListener('vrm:ext', maj); document.removeEventListener('visibilitychange', bientot); clearInterval(t); clearTimeout(m); };
  }, [present, lire]);
  const montre = !!(present && v && v.taches.length);
  React.useEffect(() => {
    if (!montre) return undefined;
    document.documentElement.setAttribute('data-taches', '');
    const f = () => setBas(basLibre(refBloc.current)); f();
    const t = setInterval(f, 1000); window.addEventListener('resize', f);
    const dehors = (e) => { if (refBloc.current && !refBloc.current.contains(e.target)) setUi((u) => (u.menu ? { ...u, menu: '' } : u)); };
    document.addEventListener('pointerdown', dehors, true);
    return () => { document.documentElement.removeAttribute('data-taches'); clearInterval(t); window.removeEventListener('resize', f); document.removeEventListener('pointerdown', dehors, true); };
  }, [montre]);
  if (!montre) return null;
  const geste = async (quoi) => {
    if (ui.vol) return;
    const ids = v.taches.filter((x) => (quoi === 'annuler' ? x.annulable : x.statut !== 'cours' && x.statut !== 'attente')).map((x) => x.id);
    poser({ vol: true, menu: '', mot: '' });
    let r = null; try { r = await vmrCmd({ cmd: 'tachesGeste', quoi, ids, sansSerie: true }, 60000); } catch (_) { r = null; }
    if (r && r.taches && Array.isArray(r.taches.taches)) setV(r.taches);
    poser({ vol: false, filtre: 'tous', mot: r && r.ok ? '' : (r && r.raison) || tr('taches.ko') });
  };
  return createPortal(<BlocTaches v={v} ui={ui} poser={poser} geste={geste} refBloc={refBloc} style={{ bottom: bas, '--place': `calc(100vh - ${bas + 24}px)` }}/>, document.body);
}
