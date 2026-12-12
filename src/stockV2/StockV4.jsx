// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE STOCK VISUEL AU TÉLÉPHONE — maquettes v4 VALIDÉES par Julien (9 déc. : « fais exactement ça ») :
//    17a  vue d'ensemble : Paires · À ranger, puis chaque meuble vu de face (« Étagère A · 2 cases libres »), ses CASES
//         numérotées sur la planche (A1…), la paire dessinée dans sa case, la case libre vide avec son numéro ; un portant a
//         ses CROCHETS numérotés (P1…), l'article pendu ;
//    17b  une étagère ouverte (pilules des meubles, cases en grand, la paire touchée en carte dessous) ;
//    17c  un portant ouvert (même chose, crochets) ;
//    18   Ranger : « 1 sur 12 », la paire, la case proposée allumée en blanc, « Posée en B7 », « Autre case ».
//  Le reste du Stock d'hier (chercher, statuts, listes, à sortir, sortis, à écrire sur les cartons, outils) vit derrière le « ⋯ »
//  du haut (src/stockV2/StockV2.jsx) : aucune fonction n'est perdue.
//  ⚠️⚠️ AUCUN N° DE RANGEMENT N'EST ÉCRIT, CHANGÉ NI DEVINÉ ICI (§5). L'adresse d'une case (« B7 ») est la place notée dans
//  `vrm_slots` (src/stockV2/casesV4.js) ; la seule écriture est « Posée en B7 », SON toucher, par `s.poser` (src/ecrans/Stock.jsx :
//  la case prise DEMANDE, lire-fusionner-réécrire de `vrm_slots`, comparer-et-échanger sur `rev` dans `cloudPush`). Banc
//  scripts/bancs/stock-v4.cjs : en rangeant, aucun N° ne change.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { DuoCases, BoutonBlanc, Lab, VignetteV4, titreTaille, VideV4 } from '../natif/v4.jsx';
import { Pilule, RangeePilules, ListeGroupee, LigneListe, IconeV3 } from '../natif/v3.jsx';
import { cx } from '../natif/outils.js';
import { vendReel } from '../profilVendeur.js';
import { lettresMeubles, libelleCase, dimsMeuble, estPortant, placesLibres, casesLibres, caseLibreSuivante } from './casesV4.js';
import { caseUtilisable } from '../stockPlaces.js';
import '../natif/v4-stock.css';

const RES_PAR_PAGE = 30;
// La teinte d'une paire : stable pour SON N° (une distinction entre les articles, jamais une information).
const teinte = (cle) => { let h = 0; const t = String(cle || ''); for (let k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) >>> 0; return h % 6; };
const CHAUSSURE = 'M2 16c6 0 9-9 15-9 3 0 4 3 9 4 5 1 12 1 12 5z';
// (12 déc., lot stock) Chez qui ne vend PAS que des sneakers (`vendReel`, src/profilVendeur.js), un article n'est plus dessiné en
// chaussure : pendu, un vêtement sur son cintre ; posé, un carton. Chez Julien (sneakers), rien ne change.
const VETEMENT = 'M6 2h6l5 5-3 2.5V34H4V9.5L1 7z';
const CARTON = 'M10 7l3-4h14l3 4v12H10z';
function Silhouette({ cle, pendue = false }) {
  if (vendReel() !== 'sneakers') {
    return pendue
      ? <svg className="v4st-pendue" viewBox="0 0 18 36" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-v4st-forme="vetement"><path d={VETEMENT} data-t={teinte(cle)}/></svg>
      : <svg className="v4st-sil" viewBox="0 0 40 20" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false" data-v4st-forme="carton"><path d={CARTON} data-t={teinte(cle)}/></svg>;
  }
  return pendue
    ? <svg className="v4st-pendue" viewBox="3 0 15 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g transform="translate(20 0) rotate(90)"><path d={CHAUSSURE} data-t={teinte(cle)}/></g></svg>
    : <svg className="v4st-sil" viewBox="0 0 40 20" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><path d={CHAUSSURE} data-t={teinte(cle)}/></svg>;
}
const CROCHET = <svg className="v4st-j" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 0v6a3 3 0 11-3 3"/></svg>;

// (12 déc., lot stock) UN MEUBLE PLUS LARGE QUE L'ÉCRAN (un portant de 24 crochets : 9 se voient au téléphone) : le bord où il
// CONTINUE s'estompe (`data-v4st-suite` = droite · gauche · deux), relu au défilement et au redimensionnement. Avant, rien ne disait
// que 15 crochets attendaient à droite (la barre de défilement est cachée). Affichage seul : aucune écriture.
function useSuiteDefile() {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const lire = () => {
      const g = el.scrollLeft > 2, d = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      const v = g && d ? 'deux' : d ? 'droite' : g ? 'gauche' : '';
      if ((el.getAttribute('data-v4st-suite') || '') !== v) { if (v) el.setAttribute('data-v4st-suite', v); else el.removeAttribute('data-v4st-suite'); }
    };
    lire();
    el.addEventListener('scroll', lire, { passive: true });
    let ro = null; try { ro = new ResizeObserver(lire); ro.observe(el); } catch (_) {}
    return () => { el.removeEventListener('scroll', lire); if (ro) ro.disconnect(); };
  }, []);
  return ref;
}

// Ce qu'une case porte, lu chez l'appelant (`s.caseInfo`) : les clés des articles, dans l'ordre côte à côte.
const articlesDe = (s, mid, i) => { const o = s.caseInfo(mid, i); return o ? (o.articles || [o]) : []; };

// UN MEUBLE VU DE FACE. `taille` : 'compact' (vue d'ensemble), 'grand' (ouvert, Ranger). `choisie` : la case touchée ;
// `vise` : la case proposée (Ranger) ; `onCase(i)` : le toucher d'une case (absent ⇒ le meuble entier se touche, chez l'appelant).
function MeubleFace({ s, m, lettre, taille = 'compact', choisie = null, vise = null, onCase = null }) {
  const { cols, rows } = dimsMeuble(m);
  const portant = estPortant(m);
  const refDefile = useSuiteDefile();
  const Tag = onCase ? 'button' : 'span';
  const caseEl = (i) => {
    const arts = articlesDe(s, m.id, i);
    const hors = !caseUtilisable(m, i);
    const lib = libelleCase(lettre, i);
    const etat = i === vise ? 'vise' : arts.length ? (i === choisie ? 'choisie' : 'pleine') : hors ? 'hors' : (i === choisie ? 'choisie-libre' : 'libre');
    // (11 déc., stock-400-v4) DEUX PAIRES PRÉSENTES SOUS UN N° (`double`, lu chez l'appelant : `vrm_num_doublons`) : la case est
    // cerclée de ROUGE — le seul rouge de l'app (§5, §7). Avant, le Stock du téléphone ne le montrait nulle part.
    const dbl = arts.some((a) => a && a.double);
    const attrs = { key: i, 'data-v4st-case': lib, 'data-v4st-i': String(i), 'data-v4st-etat': etat, 'data-v4st-n': String(arts.length),
      'data-v4st-nums': arts.length ? arts.map((a) => String(a.num)).join(',') : undefined, 'data-v4st-doublon': dbl ? '' : undefined,
      ...(onCase ? { type: 'button', onClick: () => onCase(i), 'aria-label': [lib, arts.length ? arts.map((a) => tr('v4st.numero', { num: String(a.num) })).join(', ') : tr(hors ? 'v4st.hors' : 'v4st.libre'), dbl ? tr('sm.case.double') : ''].filter(Boolean).join(' · '), 'aria-pressed': i === choisie || i === vise ? 'true' : 'false', disabled: hors && !arts.length ? true : undefined } : {}) };
    const sils = arts.slice(0, 3).map((a) => <Silhouette key={a.cle} cle={a.cle} pendue={portant}/>);
    if (portant) {
      return (
        <Tag className={cx('v4st-crochet', 'is-' + etat, dbl && 'is-doublon')} {...attrs}>
          <b className="v4st-lib">{lib}</b>{CROCHET}
          {etat === 'vise' ? <span className="v4st-vise-txt">{lib}</span> : arts.length ? <span className="v4st-habits">{sils}</span> : hors ? <span className="v4st-creux is-hors"/> : <span className="v4st-creux"/>}
        </Tag>
      );
    }
    return (
      <Tag className={cx('v4st-case', 'is-' + etat, dbl && 'is-doublon')} {...attrs}>
        {etat === 'vise' ? <span className="v4st-vise-txt">{lib}</span> : <span className="v4st-sils" data-n={String(Math.min(3, arts.length))}>{sils}</span>}
      </Tag>
    );
  };
  const style = { '--v4st-n': cols };
  if (portant) {
    return (
      <div ref={refDefile} className={cx('v4st-meuble-defile', cols > 8 && 'is-large')} data-v4st-meuble={String(m.id)} data-v4st-type="portant">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className={cx('v4st-portant', 'is-' + taille)} style={style} data-v4st-barre={String(r + 1)}>
            <span className="v4st-pied is-g" aria-hidden="true"/><span className="v4st-pied is-d" aria-hidden="true"/>
            <span className="v4st-tige" aria-hidden="true"/>
            <div className="v4st-crochets">{Array.from({ length: cols }, (_, c) => caseEl(r * cols + c))}</div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div ref={refDefile} className={cx('v4st-meuble-defile', cols > 8 && 'is-large')}>
      <div className={cx('v4st-meuble', 'is-' + taille)} style={style} data-v4st-meuble={String(m.id)} data-v4st-type="etagere">
        {Array.from({ length: rows }, (_, r) => (
          <React.Fragment key={r}>
            <div className="v4st-cases">{Array.from({ length: cols }, (_, c) => caseEl(r * cols + c))}</div>
            <div className="v4st-planche" aria-hidden="true">{Array.from({ length: cols }, (_, c) => { const i = r * cols + c; return <b key={i} className={i === choisie || i === vise ? 'on' : undefined}>{libelleCase(lettre, i)}</b>; })}</div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// LA CARTE D'UNE PAIRE (17b, 17c, 18) : vignette, « titre · taille », la ligne grise ; à droite la plaque blanche de la case.
function CartePaire({ s, a, sous, plaque = '', doublon = false, onClick = null, attrs = null }) {
  const f = a && a.cle ? s.ficheDe(a.cle) : null;
  const brut = (f && f.title) || (a && a.titre) || ''; const titre = brut ? titreTaille(brut, (a && a.taille) || null) : '—';   // (9 déc.) « Modèle · taille », affichage seul
  const photo = (f && f.photo) || (a && a.photo) || '';
  return (
    <LigneListe image={<VignetteV4 src={photo} alt=""/>}
      titre={titre} sous={sous}
      fin={plaque ? <span className={cx('v4st-plaque', doublon && 'is-doublon')} data-v4st-plaque={plaque}>{plaque}</span> : null} onClick={onClick} attrs={attrs}/>
  );
}

// ── RANGER (maquette 18) ────────────────────────────────────────────────────────────────────────────────────────────────
function Ranger({ s, file, lettres, fermer, publierTitre }) {
  const [faits, setFaits] = React.useState([]);
  const [choix, setChoix] = React.useState(null);        // { meubleId, i } : la case choisie à la main (« Autre case », un toucher)
  const [derniere, setDerniere] = React.useState(null);  // le meuble de la dernière pose : la case proposée le suit
  const [enCours, setEnCours] = React.useState(false);
  const cle = file.find((k) => !faits.includes(k)) || null;
  const total = file.length;
  const rang = Math.min(total, faits.length + 1);
  React.useEffect(() => { publierTitre(cle ? tr('v4st.surN', { n: rang, t: total }) : '', true); }, [rang, total, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!cle) { const t = setTimeout(fermer, 900); return () => clearTimeout(t); } return undefined; }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { setChoix(null); }, [cle]);
  const nArt = (mid, i) => articlesDe(s, mid, i).length;
  const prop = cle ? (choix || s.caseProposee(cle, derniere) || null) : null;
  const m = prop ? s.meubles.find((x) => String(x.id) === String(prop.meubleId)) : (s.meubles[0] || null);
  const lettre = m ? lettres.get(String(m.id)) : '';
  const lib = prop && m ? libelleCase(lettre, prop.i) : '';
  const f = cle ? s.ficheDe(cle) : null;
  const poser = async () => {
    if (!cle || !prop || enCours) return;
    setEnCours(true);
    let ok = false;
    try { ok = await s.poser(cle, String(prop.meubleId), prop.i, { muet: true }); } finally { setEnCours(false); }
    if (ok === false) return;
    setDerniere(String(prop.meubleId)); setFaits((x) => (x.includes(cle) ? x : [...x, cle]));
  };
  const autre = () => { const n = caseLibreSuivante(s.meubles, prop, nArt); if (n) setChoix(n); };
  if (!cle) return <div className="v4st-ranger" data-v4st-ranger="fin" role="status"><Lab>{tr('v4st.toutRange')}</Lab></div>;
  return (
    <div className="v4st-ranger" data-v4st-ranger={cle} data-v4st-rang={String(rang)} data-v4st-total={String(total)}>
      <ListeGroupee attrs={{ 'data-v4st-carte': 'ranger' }}>
        <CartePaire s={s} a={{ cle }} sous={tr('v4st.num', { num: String(f ? f.numero : cle) })}/>
      </ListeGroupee>
      <div className="v4st-sec"><Lab>{m ? String(m.name || '') : ''}</Lab></div>
      {m ? <MeubleFace s={s} m={m} lettre={lettre} taille="grand" vise={prop ? prop.i : null}
        onCase={(i) => setChoix({ meubleId: String(m.id), i })}/> : <div className="v4st-meuble-vide" aria-hidden="true"/>}
      <BoutonBlanc icone={<IconeV3 nom="coche" taille={19}/>} onClick={prop && !enCours ? poser : null} attrs={{ 'data-v4st-poser': lib || '' }}>
        {lib ? tr('v4st.posee', { c: lib }) : tr('v4st.poser')}
      </BoutonBlanc>
      <p className="v4st-autre-l"><button type="button" className="v4st-autre" onClick={autre} disabled={!prop} data-v4st-autre="">{tr('v4st.autre')}</button></p>
    </div>
  );
}

// ── L'ÉCRAN ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// `ranger` : les clés « à ranger » (figées à l'ouverture de Ranger) ; `ouvrirFiche(cle)` : LA fiche de la paire.
export default function StockV4({ s, aRangerCles, nAffiche, ouvrirFiche, ouvrirPlus, vueDemandee = null }) {
  const [vue, setVue] = React.useState(null);            // null = vue d'ensemble · { m: id } = un meuble ouvert · { ranger: [...] }
  const [choisie, setChoisie] = React.useState(null);    // la case touchée du meuble ouvert
  const lettres = React.useMemo(() => lettresMeubles(s.meubles), [s.meubles]);
  React.useEffect(() => { if (vueDemandee) setVue(vueDemandee); }, [vueDemandee]);
  // Le titre, le retour et le « ⋯ » de la tête du téléphone (src/App.jsx `TeteNative`, onglet garage).
  const publierTitre = React.useCallback((titre, centre = false) => {
    try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: titre || centre ? { tab: 'garage', titre: titre || ' ', centre, sansLoupe: !!titre, sansPlus: centre } : null })); } catch (_) {}
  }, []);
  const mOuvert = vue && vue.m ? s.meubles.find((x) => String(x.id) === String(vue.m)) : null;
  React.useEffect(() => { if (vue && vue.m && !mOuvert) setVue(null); }, [vue, mOuvert]);
  React.useEffect(() => { if (!vue) publierTitre(''); else if (mOuvert) publierTitre(String(mOuvert.name || '')); else if (vue.chercher || vue.sansCase) publierTitre(tr('nav.garage')); }, [vue, mOuvert && mOuvert.name]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => publierTitre(''), [publierTitre]);
  React.useEffect(() => { setChoisie(vue && vue.m && vue.choisie != null ? vue.choisie : null); }, [vue && vue.m, vue && vue.choisie]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ouvrirChercher = React.useCallback(() => setVue({ chercher: true }), []);
  const [nRes, setNRes] = React.useState(RES_PAR_PAGE);   // les résultats montrés (30, puis « Voir N de plus »)
  React.useEffect(() => { setNRes(RES_PAR_PAGE); }, [s.q]);
  // Le rond « retour » de la tête : d'un meuble ouvert ou de Ranger, retour à la vue d'ensemble (sinon la tête ramène au Menu).
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.tab === 'garage' && vue) { e.preventDefault(); setVue(null); } };
    window.addEventListener('vrm:v4-retour', f); return () => window.removeEventListener('vrm:v4-retour', f);
  }, [vue]);
  // Le « ⋯ » et la loupe de la tête : la feuille du Stock, la recherche.
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.tab === 'garage') { e.preventDefault(); ouvrirPlus(); } };
    const g = (e) => { if (e && e.detail && e.detail.tab === 'garage') { e.preventDefault(); ouvrirChercher(); } };
    window.addEventListener('vrm:v4-plus', f); window.addEventListener('vrm:v4-chercher', g);
    return () => { window.removeEventListener('vrm:v4-plus', f); window.removeEventListener('vrm:v4-chercher', g); };
  }, [ouvrirPlus, ouvrirChercher]);

  const nArtDe = (mid) => (i) => articlesDe(s, mid, i).length;
  const lancerRanger = () => { if (aRangerCles && aRangerCles.length) setVue({ ranger: aRangerCles.slice() }); };

  // ── LA RECHERCHE (Julien, 9 déc. : « la loupe ouvre directement l'étagère ou le portant de la paire, sa case allumée ») ──
  // Un N° EXACT (même `cleNum`, §5) désigne une paire ; un modèle propose des paires (la liste) — c'est SON toucher qui choisit.
  // La CASE vient toujours de la place notée pour CE N° (`s.ouEst`, `vrm_slots`), jamais d'une ressemblance. Sans case : « À ranger ».
  const montrerPaire = (f) => {
    const k = s.cleDe(f); const ou = s.ouEst(f);
    if (ou && ou.meuble) setVue({ m: String(ou.meuble.id), choisie: Number(ou.i), depuis: k });
    else setVue({ sansCase: k });
  };
  if (vue && vue.chercher) {
    const exact = s.qEstNum ? s.resultats.filter((f) => s.exactNum(f)) : [];
    // (11 déc., stock-400-v4) À 400 paires, un modèle en porte des dizaines (§5 : 50 au même titre) : le NOMBRE est dit et
    // « Voir N de plus » ouvre les suivants — avant, la liste s'arrêtait à 30 sans le dire (des paires introuvables).
    const L = s.resultats.slice(0, nRes);
    const reste = s.resultats.length - L.length;
    return (
      <section className="v4st" data-v4st-vue="chercher" data-v4st-resultats={String(s.resultats.length)}>
        <form className="v4st-champ" role="search" onSubmit={(e) => { e.preventDefault(); const un = exact.length === 1 ? exact[0] : (s.resultats.length === 1 ? s.resultats[0] : null); if (un) montrerPaire(un); }}>
          <IconeV3 nom="loupe" taille={17}/>
          <input autoFocus type="search" enterKeyHint="search" autoComplete="off" value={s.q} onChange={(e) => s.setQ(e.target.value)} placeholder={tr('v4st.chercher')} aria-label={tr('v4st.chercher')} data-v4st-cherche=""/>
        </form>
        {s.q.trim() && L.length ? <div className="v4st-sec"><Lab attrs={{ 'data-v4st-res-total': String(s.resultats.length) }}>{tr(s.resultats.length === 1 ? 'v4st.resultat' : 'v4st.resultats', { n: nombre(s.resultats.length) })}</Lab></div> : null}
        {s.q.trim() && L.length ? (
          <ListeGroupee attrs={{ 'data-v4st-res': String(L.length) }}>
            {L.map((f) => { const k = s.cleDe(f); const ou = s.ouEst(f); const adr = ou && ou.meuble ? libelleCase(lettres.get(String(ou.meuble.id)), ou.i) : '';
              // (12 déc., lot stock) Un N° porté par DEUX articles présents (§5) : DIT sur la ligne et la plaque cerclée de rouge — avant,
              // chercher ce N° montrait UN article, comme si de rien n'était.
              const dbl = typeof s.estDouble === 'function' && s.estDouble(k);
              return <CartePaire key={k} s={s} a={{ cle: k }} sous={tr('v4st.num', { num: String(f.numero) }) + ' · ' + (dbl ? tr('sm.case.double') : adr ? tr(estPortant(ou.meuble) ? 'v4st.crochetX' : 'v4st.caseX', { m: String(ou.meuble.name || ''), n: nombre(ou.i + 1) }) : tr('v4st.aRanger'))}
                plaque={adr || (dbl ? tr('v4st.num', { num: String(f.numero) }) : '')} doublon={dbl} onClick={() => montrerPaire(f)} attrs={{ 'data-v4st-res-paire': k, 'data-v4st-res-case': adr || 'aranger', 'data-v4st-res-doublon': dbl ? '' : undefined }}/>; })}
          </ListeGroupee>) : null}
        {s.q.trim() && reste > 0 ? <p className="v4st-autre-l"><button type="button" className="v4st-autre" onClick={() => setNRes((n) => n + RES_PAR_PAGE)} data-v4st-res-plus={String(reste)}>{tr('sr.liste.plus', { n: nombre(Math.min(RES_PAR_PAGE, reste)) })}</button></p> : null}
        {s.q.trim() && !L.length ? <Lab attrs={{ 'data-v4st-rien': '' }}>{tr('v4st.rien')}</Lab> : null}
      </section>
    );
  }
  if (vue && vue.sansCase) {
    const k = vue.sansCase; const f = s.ficheDe(k);
    const peut = s.peutRanger(k);
    return (
      <section className="v4st" data-v4st-vue="sans-case" data-v4st-paire={k}>
        <ListeGroupee attrs={{ 'data-v4st-carte': 'aranger' }}>
          <CartePaire s={s} a={{ cle: k }} sous={tr('v4st.num', { num: String(f ? f.numero : k) }) + ' · ' + tr('v4st.aRanger')} onClick={() => ouvrirFiche(k)}/>
        </ListeGroupee>
        <div className="v4st-sec"/>
        <BoutonBlanc icone={<IconeV3 nom="colis" taille={19}/>} onClick={peut ? () => setVue({ ranger: [k, ...(aRangerCles || []).filter((x) => x !== k)] }) : null} attrs={{ 'data-v4st-ranger-paire': k }}>{tr('v4st.ranger')}</BoutonBlanc>
      </section>
    );
  }

  if (vue && vue.ranger) {
    return <section className="v4st" data-v4st-vue="ranger"><Ranger s={s} file={vue.ranger} lettres={lettres} fermer={() => setVue(null)} publierTitre={publierTitre}/></section>;
  }

  if (mOuvert) {
    const m = mOuvert; const lettre = lettres.get(String(m.id)); const portant = estPortant(m);
    const arts = choisie != null ? articlesDe(s, m.id, choisie) : [];
    const lib = choisie != null ? libelleCase(lettre, choisie) : '';
    const toucher = (i) => {
      const a = articlesDe(s, m.id, i);
      if (a.length) { setChoisie(i); return; }
      setChoisie(null); s.toucherPlaceLibre(m.id, i);   // une case libre : y ranger (la liste « à ranger », chez l'appelant)
    };
    return (
      <section className="v4st" data-v4st-vue="meuble" data-v4st-ouvert={String(m.id)}>
        <RangeePilules defile libelle={tr('sm.seg.meubles')} className="v4st-pilules">
          {s.meubles.map((x) => <Pilule key={x.id} actif={String(x.id) === String(m.id)} onClick={() => setVue({ m: String(x.id) })} attrs={{ 'data-v4st-pilule': String(x.id) }}>{x.name || '—'}</Pilule>)}
        </RangeePilules>
        <MeubleFace s={s} m={m} lettre={lettre} taille="grand" choisie={choisie} onCase={toucher}/>
        {arts.length ? (
          <ListeGroupee attrs={{ 'data-v4st-carte': lib }}>
            {arts.map((a) => <CartePaire key={a.cle} s={s} a={a} plaque={lib}
              sous={tr(portant ? 'v4st.crochetX' : 'v4st.caseX', { m: String(m.name || ''), n: nombre(choisie + 1) })} onClick={() => ouvrirFiche(a.cle, m.id, choisie)}
              attrs={{ 'data-v4st-article': a.cle }}/>)}
          </ListeGroupee>) : null}
      </section>
    );
  }

  // 17a — la vue d'ensemble.
  const lit = s.nombres.attente && s.nombres.enLigne == null;
  return (
    <section className="v4st" data-v4st-vue="ensemble" data-v4st-meubles={String(s.meubles.length)}>
      <DuoCases attrs={{ 'data-v4st-duo': '' }} cases={[
        { cle: 'paires', valeur: lit ? undefined : (nAffiche == null ? null : nombre(nAffiche)), libelle: s.mots.Noms, attrs: { 'data-v4st-paires': nAffiche == null ? '' : String(nAffiche) } },
        { cle: 'aranger', valeur: lit ? undefined : nombre(aRangerCles.length), libelle: tr('v4st.aRanger'), onClick: aRangerCles.length ? lancerRanger : null, attrs: { 'data-v4st-a-ranger': String(aRangerCles.length) } },
      ]}/>
      {/* (10 déc., bugs iPhone) Aucun meuble : rien sous les deux cases (ni phrase ni geste). L'état vide v4 et SON geste. */}
      {!s.meubles.length && typeof s.creerMeuble === 'function' ? <VideV4 titre={tr('v4st.vide.titre')} ligne={tr('v4st.vide.ligne')} bouton={tr('v4st.vide.creer')}
        icone={<IconeV3 nom="plus" taille={18}/>} onClick={s.creerMeuble} attrs={{ 'data-v4-vide': 'stock', 'data-creer-meuble': '' }}/> : null}
      {s.meubles.map((m) => {
        const lettre = lettres.get(String(m.id)); const portant = estPortant(m);
        const n = casesLibres(m, nArtDe(m.id));
        return (
          <React.Fragment key={m.id}>
            <Lab attrs={{ 'data-v4st-titre': String(m.id), 'data-v4st-libres': String(n) }}>{String(m.name || '') + ' · ' + tr(portant ? (n === 1 ? 'v4st.crochetLibre' : 'v4st.crochetsLibres') : (n === 1 ? 'v4st.caseLibre' : 'v4st.casesLibres'), { n: nombre(n) })}</Lab>
            <button type="button" className="v4st-ouvrir" onClick={() => setVue({ m: String(m.id) })} data-v4st-ouvrir={String(m.id)} aria-label={tr('v4st.ouvrir', { nom: String(m.name || '') })}>
              <MeubleFace s={s} m={m} lettre={lettre} taille="compact"/>
            </button>
          </React.Fragment>
        );
      })}
    </section>
  );
}

// La place d'un N° (pour la fiche, Annonces) dite en adresse de case : « B7 » (null si pas rangée).
export function adresseCase(meubles, slot) {
  if (!slot || !Array.isArray(meubles)) return null;
  const l = lettresMeubles(meubles).get(String(slot.m));
  return l ? libelleCase(l, slot.i) : null;
}
export { placesLibres };
