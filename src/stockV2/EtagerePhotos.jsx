// ── src/stockV2/EtagerePhotos.jsx — LE MEUBLE, DESSINÉ, AU TÉLÉPHONE (27 déc. 2026 ; 26 déc. : une grille de photos) ─────────────
// Julien (27 déc.) : « Dans le meuble, je veux vraiment qu'on voit visuellement le meuble, parce que là on ne le voit pas du tout. »
// LA CAUSE : depuis le 26 déc., au-delà de 24 cases, on ne dessinait QUE les articles, quatre par ligne, à la suite — ni montant, ni
// planche, ni rangée, ni case vide : la case 1 à côté de la 17. Maintenant le meuble est dessiné tel qu'il est : deux montants, une planche
// par rangée (celles qu'il a posées, src/stockV2/meubleVue.js) avec l'adresse de chaque case sur son chant, un carton par article (SA
// photo, SON N° sur l'étiquette), un creux par case vide ; un portant garde sa tringle et ses crochets.
// Trois tailles : « De loin » (tout le meuble dans la largeur ; trop petit pour le doigt ⇒ le toucher rapproche, à l'endroit touché) ·
// « De près » (quatre cases dans la largeur) · « Photos » (la grille du 26 déc. : seulement les articles, quatre par ligne).
// Toucher un article ouvre sa fiche, une case libre y range, une case partagée s'ouvre de face (StockV4, 17b/17c).
// Une VUE : les cases et les N° viennent de `s.caseInfo` ; aucun N° n'est écrit ni deviné ici (§5).
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { cx } from '../natif/outils.js';
import { VignetteV4 } from '../natif/v4.jsx';
import { Pilule, RangeePilules } from '../natif/v3.jsx';
import { libelleCase, dimsMeuble, estPortant } from './casesV4.js';
import { caseUtilisable } from '../stockPlaces.js';
import { caseAbsorbee, caseFusionnee, caseHors, placesCase } from '../caseCapacite.js';
import { couleurCase } from '../stockEtageres.js';
import { photoAssez, facteurEcran } from '../photoTaille.js';
import { plancheSous } from './meubleVue.js';
import { ReglesMeuble } from './ReglesMeuble.jsx';
import { PhotoSure } from './PhotoSure.jsx';

const PETIT = 24;      // jusque-là, un meuble se montre entier, cases libres comprises
const VUS = 16;        // quatre lignes, puis « Voir les N autres »
const PAS = 40;

// Deux meubles du même nom : leur lettre (celle de leurs cases) les distingue.
export const nomMeuble = (meubles, m, lettres) => (meubles.filter((x) => x.name === m.name).length > 1 ? lettres.get(String(m.id)) + ' · ' : '') + String(m.name || '—');

export function placesDuMeuble(s, m, lettre) {
  const { cols, rows } = dimsMeuble(m); const L = [];
  const petit = cols * rows <= PETIT;
  for (let i = 0; i < cols * rows; i++) {
    const o = s.caseInfo(m.id, i); const arts = o ? (o.articles || [o]) : [];
    const adr = libelleCase(lettre, i);
    if (arts.length) arts.forEach((a, j) => L.push({ cle: m.id + ':' + i + ':' + j, i, adr, a }));
    else if (petit && caseUtilisable(m, i)) L.push({ cle: m.id + ':' + i, i, adr, a: null });
  }
  return L;
}

const VUES = ['loin', 'pres', 'photos'];
const CLE_VUE = 'vrm_stock_meuble_vue';
const lireVue = () => { try { const v = localStorage.getItem(CLE_VUE); return VUES.includes(v) ? v : 'loin'; } catch (_) { return 'loin'; } };
const AU_DOIGT = 44;   // en dessous, une case ne se touche pas seule
const LISIBLE = 27;    // en dessous, le N° et l'adresse ne se lisent plus : ils restent dits au lecteur d'écran
const BATI = 14;       // les deux montants

// UN ARTICLE DANS SA CASE : le carton, sa photo, SON N° sur l'étiquette (rouge = N° en double, seul) ; vendu, encore là ⇒ grisé, la flèche « à sortir ».
export function CartonMeuble({ s, a, pas, lisible = true, pendue = false, Forme }) {
  const f = s.ficheDe(a.cle); const brut = a.photoDouteuse ? '' : (f && f.photo) || a.photo || '';   // N° en double : pas de photo, elle dirait lequel des deux est là
  const photo = brut ? photoAssez(brut, Math.ceil(facteurEcran() * Math.min(pas, 90))) : '';
  return (
    <span className={cx('mf-carton', a.double && 'is-doublon', a.etat === 'vendue' && 'is-vendu')} aria-hidden="true">
      <PhotoSure src={photo} paresseuse repli={<Forme cle={a.cle} pendue={pendue}/>}/>
      {lisible ? <b className="ro-ep-num">{String(a.num)}</b> : null}
    </span>);
}

// LE MEUBLE DE FACE. `mode` : 'loin' · 'pres'. `amener` : la case à montrer (celle qu'il a touchée de loin).
function Facade({ s, m, lettre, mode, amener, rapprocher, ouvrirMeuble, ouvrirFiche, Forme }) {
  const { cols, rows } = dimsMeuble(m);
  const portant = estPortant(m);
  const ref = React.useRef(null);
  const [large, setLarge] = React.useState(() => (typeof window === 'undefined' ? 358 : Math.max(200, window.innerWidth - 32)));
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const lire = () => { const w = el.clientWidth; if (w) setLarge((x) => (Math.abs(x - w) > 1 ? w : x)); };
    lire(); let ro = null; try { ro = new ResizeObserver(lire); ro.observe(el); } catch (_) {}
    return () => { if (ro) ro.disconnect(); };
  }, []);
  const tient = (large - BATI) / cols;
  const pas = mode === 'pres' ? Math.max(tient, (large - BATI) / 4.15) : tient;
  const auDoigt = pas >= AU_DOIGT, lisible = pas >= LISIBLE;
  React.useEffect(() => {
    const el = ref.current; if (!el || amener == null || el.scrollWidth <= el.clientWidth + 2) return;
    const c = el.querySelector('[data-v4st-i="' + Number(amener) + '"]'); if (!c) return;
    const a = el.getBoundingClientRect(), b = c.getBoundingClientRect(); el.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
  }, [amener, mode, m.id]);
  const sous = plancheSous(m);
  let aSortir = false;
  const carton = (a) => { if (a.etat === 'vendue') aSortir = true; return <CartonMeuble key={a.cle || a.num} s={s} a={a} pas={pas} lisible={lisible} pendue={portant} Forme={Forme}/>; };
  const caseDe = (r, c) => {
    const i = r * cols + c; if (caseAbsorbee(m, i)) return null;
    const o = s.caseInfo(m.id, i), arts = o ? (o.articles || [o]) : [];
    const hors = caseHors(m, i), cap = placesCase(m, i), adr = libelleCase(lettre, i), dbl = arts.some((a) => a.double), vendu = arts.some((a) => a.etat === 'vendue');
    const propre = couleurCase(m, i); const n = Math.max(1, Math.min(4, Math.max(arts.length, cap)));
    const Tag = auDoigt && !(hors && !arts.length) ? 'button' : 'span';
    const toucher = () => (!arts.length ? s.toucherPlaceLibre(m.id, i) : arts.length > 1 || cap > 1 || dbl ? ouvrirMeuble(String(m.id), i) : ouvrirFiche(arts[0].cle, m.id, i));
    const premier = arts.length === 1 ? s.ficheDe(arts[0].cle) : null;
    return (
      <Tag key={i} className={cx('mf-case', !arts.length && 'is-libre', hors && 'is-hors', !sous(r + 1, c + 1) && 'is-sans-planche')} style={caseFusionnee(m, i) ? { gridColumn: 'span 2' } : undefined}
        data-v4st-case={adr} data-v4st-i={String(i)} data-v4st-etat={arts.length ? 'pleine' : hors ? 'hors' : 'libre'} data-v4st-n={String(arts.length)} data-v4st-nums={arts.length ? arts.map((a) => String(a.num)).join(',') : undefined} data-v4st-doublon={dbl ? '' : undefined}
        data-couleur={propre.couleur || undefined} data-mf-planche={sous(r + 1, c + 1) ? '' : undefined} data-mf-vendu={vendu ? '' : undefined}
        {...(Tag === 'button' ? { type: 'button', onClick: toucher, 'aria-label': [adr, arts.length ? arts.map((a) => tr('v4st.numero', { num: String(a.num) })).join(', ') : tr('v4st.libre'), dbl ? tr('sm.case.double') : '', vendu ? tr('mv.legende.sortir') : '', premier && premier.title].filter(Boolean).join(' · ') } : { 'aria-hidden': auDoigt ? undefined : 'true' })}>
        <span className="mf-creux" data-mf-n={String(n)}>{arts.slice(0, 4).map(carton)}{cap > 1 || arts.length > 4 ? <em className="mf-cap" aria-hidden="true">{arts.length}/{cap}</em> : null}</span>
        <span className="ro-ep-case" aria-hidden="true">{adr}</span>
      </Tag>);
  };
  let pris = 0, total = 0;
  for (let i = 0; i < cols * rows; i++) { const o = s.caseInfo(m.id, i); const k = o ? (o.articles || [o]).length : 0; pris += k; total += Math.max(k, placesCase(m, i)); }
  const rangs = Array.from({ length: rows }, (_, r) => <div key={r} className="mf-rang" data-mf-rang={String(r + 1)}>{portant ? <span className="mf-tringle" aria-hidden="true"/> : null}{Array.from({ length: cols }, (_, c) => caseDe(r, c))}</div>);
  const dessin = (
    <div className={cx('mf', portant && 'is-portant', !lisible && 'is-loin')} style={{ '--mf-n': cols, '--mf-pas': pas.toFixed(2) + 'px' }} data-mf={String(m.id)} data-mf-mode={mode} data-mf-cols={String(cols)} data-mf-rows={String(rows)} data-couleur={couleurCase(m, -1).couleur || undefined}>
      <div className="mf-bati">{rangs}</div>
      <span className="mf-pieds" aria-hidden="true"/>
    </div>);
  // Trop petit pour le doigt : LE MEUBLE ENTIER est la touche ; il s'agrandit là où on l'a touché.
  const pres = (e) => { const c = e.target && e.target.closest ? e.target.closest('[data-v4st-i]') : null; rapprocher(c ? Number(c.getAttribute('data-v4st-i')) : null); };
  return (<>
    <div ref={ref} className="mf-defile" data-mf-defile={pas * cols > large ? '' : undefined}>
      {auDoigt ? dessin : <button type="button" className="mf-entier" onClick={pres} data-mf-entier="" aria-label={tr('mv.agrandir', { nom: String(m.name || ''), n: nombre(pris), t: nombre(total) })}>{dessin}</button>}
    </div>
    {aSortir ? <p className="mf-legende" data-mf-legende="sortir"><i aria-hidden="true"/>{tr('mv.legende.sortir')}</p> : null}
  </>);
}

export function EtagerePhotos({ s, lettres, ouvrirMeuble, ouvrirFiche, Forme, regler = null }) {
  // Le premier meuble qui contient quelque chose ; un N° en double (§5) l'emporte : il doit se voir sans chercher.
  const parMeuble = React.useMemo(() => s.meubles.map((m) => ({ m, id: String(m.id), L: placesDuMeuble(s, m, lettres.get(String(m.id))) })), [s, lettres]);
  const defaut = parMeuble.find((x) => x.L.some((p) => p.a && p.a.double)) || parMeuble.find((x) => x.L.some((p) => p.a)) || parMeuble[0];
  const [choix, setChoix] = React.useState('');
  const [max, setMax] = React.useState(VUS);
  const [vue, setVueEtat] = React.useState(lireVue);
  const [amener, setAmener] = React.useState(null);
  const setVue = (v) => { setVueEtat(v); try { localStorage.setItem(CLE_VUE, v); } catch (_) {} };
  const g = parMeuble.find((x) => x.id === choix) || defaut;
  if (!g) return null;
  // Un article en double au-delà des premières lignes est montré quand même.
  const vus = g.L.filter((p, k) => k < max || (p.a && p.a.double));
  const reste = g.L.length - vus.length;
  const nom = (m) => nomMeuble(s.meubles, m, lettres);
  return (
    <section className="ro-ep" data-ro-etagere={g.id} data-ro-etagere-n={String(g.L.filter((p) => p.a).length)} data-v4st-type={estPortant(g.m) ? 'portant' : 'etagere'} data-mv-vue={vue} aria-label={nom(g.m)}>
      <div className="ro-ep-tete">
        {s.meubles.length > 1 ? (
          <RangeePilules defile libelle={tr('sm.seg.meubles')} className="ro-ep-meubles">
            {s.meubles.map((m) => <Pilule key={m.id} actif={String(m.id) === g.id} onClick={() => { setChoix(String(m.id)); setMax(VUS); setAmener(null); }} attrs={{ 'data-ro-ep-meuble': String(m.id) }}>{nom(m)}</Pilule>)}
          </RangeePilules>) : <h2 className="ro-titre">{nom(g.m)}</h2>}
        <button type="button" className="ro-ep-face" onClick={() => ouvrirMeuble(g.id)} data-v4st-ouvrir={g.id} aria-label={tr('v4st.ouvrir', { nom: nom(g.m) })}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></button>
      </div>
      {vue !== 'photos' ? <Facade key={g.id} s={s} m={g.m} lettre={lettres.get(g.id)} mode={vue} amener={amener} rapprocher={(i) => { setAmener(i); setVue('pres'); }} ouvrirMeuble={ouvrirMeuble} ouvrirFiche={ouvrirFiche} Forme={Forme}/>
      : vus.length ? <div className="ro-ep-grille">
        {vus.map((p) => { const a = p.a, dbl = !!(a && a.double); const f = a ? s.ficheDe(a.cle) : null; const photo = (f && f.photo) || (a && a.photo) || '';
          return (
            <button key={p.cle} type="button" className={cx('ro-ep-place', !a && 'is-libre', dbl && 'is-doublon')} data-v4st-case={p.adr} data-v4st-i={String(p.i)} data-v4st-etat={a ? 'pleine' : 'libre'} data-v4st-nums={a ? String(a.num) : undefined} data-v4st-n={a ? '1' : '0'} data-v4st-doublon={dbl ? '' : undefined}
              onClick={() => (a ? (dbl ? ouvrirMeuble(g.id, p.i) : ouvrirFiche(a.cle, g.m.id, p.i)) : s.toucherPlaceLibre(g.m.id, p.i))}
              aria-label={[p.adr, a ? tr('v4st.numero', { num: String(a.num) }) : tr('v4st.libre'), dbl ? tr('sm.case.double') : '', f && f.title].filter(Boolean).join(' · ')}>
              <span className="ro-ep-photo" aria-hidden="true">{a ? (photo ? <VignetteV4 src={photo} alt=""/> : <Forme cle={a.cle} pendue={estPortant(g.m)}/>) : null}{a ? <b className="ro-ep-num">{String(a.num)}</b> : null}</span>
              <span className="ro-ep-case" aria-hidden="true">{p.adr}</span>
            </button>); })}
      </div> : <p className="ro-ep-vide">{tr('ro.stock.vide')}</p>}
      {vue === 'photos' && reste > 0 ? <button type="button" className="ro-suite" onClick={() => setMax((n) => n + PAS)} data-ro-ep-suite={String(reste)}>{tr('ro.voirAutres', { n: nombre(reste) })}</button> : null}
      <div className="mv-tailles" role="group" aria-label={tr('mv.vue')} data-mv-tailles={vue}>
        {VUES.map((v) => <button key={v} type="button" className="mv-taille" aria-pressed={vue === v} onClick={() => { setAmener(null); setVue(v); }} data-mv-taille={v}>{tr(v === 'photos' ? 'mv.vue.photos' : 'etag.zoom.' + v)}</button>)}
      </div>
      <ReglesMeuble m={g.m} regler={regler}/>
    </section>
  );
}
