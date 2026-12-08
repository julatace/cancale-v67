// ════════════════════════════════════════════════════════════════════════════
//  LES RANGEMENTS (8 déc. 2026, lot stock-400) — Julien : « Dans stock tu peux faire mieux, plus visuel », « ça bug
//  juste », et sur la maquette : « imagine une personne qui a 400 articles ». Il a validé la LISTE (gauche de
//  scratchpad stock-400.png) et choisi, pour un rangement ouvert, « B » : les cintres groupés par dizaines (« à droite le
//  numéro groupé par dizaine, mais au pire tu mets un déroulant pour tout faire dérouler »).
//
//  · `Tuiles400`        Paires · Places libres · Dorment (la publication `vrm_paires_dorment`, jamais recalculée ici).
//  · `ListeRangements`  une rangée par meuble : nom · pièce, articles/places, la plaque de SES N° (le plus petit et le plus
//                       grand qui y SONT rangés — une description, jamais un N° déduit), 7 photos à TAILLE FIXE + « +N »,
//                       une barre de remplissage fine, un chevron. Une paire sans photo : une tuile neutre.
//  · `RangementOuvert`  les places du meuble dans SON ordre (barre par barre), par paquets de dix places : un en-tête par
//                       paquet (« 69–78 · barre 1 · 9/10 », chevron, 44 px) qui se replie ; « Tout déplier / Tout replier ».
//                       Une place LIBRE est un cintre vide « libre », SANS N° (§5 : un trou n'est jamais un numéro).
//  C'est une VUE : tout vient de l'écran (src/ecrans/Stock.jsx : `resumeMeuble`, `caseInfo`, les gestes d'une case). Aucun
//  N° écrit, changé, ni deviné ; aucune case écrite ici.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Plaque, Puce, Tuiles, Tuile } from '../natif/index.js';
import { placesCase, caseHors, caseAbsorbee } from '../caseCapacite.js';
import './rangements.css';

export const PHOTOS_RANGEE = 7;
const PAQUET = 10;
// Un meuble de plus de 60 places s'ouvre sur ses 3 premiers paquets (les autres repliés, leur en-tête à sa place) :
// le DOM reste petit à 2 000 paires et rien ne bouge à l'ouverture (l'état est posé AVANT le premier dessin).
const OUVERTS_GRAND = 3, PLACES_TOUT_OUVERT = 60;

const plage = (p) => (!p ? '' : p[0] === p[1] ? String(p[0]) : `${p[0]}–${p[1]}`);
const pieceDe = (m) => (typeof m.piece === 'string' ? m.piece.trim() : '');

// Une photo de taille FIXE (la boîte est posée avant l'image : rien ne bouge quand elle arrive), chargée à la demande.
// (8 déc.) Une paire rangée SANS photo : une tuile neutre avec une basket au trait — jamais une boîte grise qu'on prendrait
// pour une place libre (les libres sont en pointillés, sans N°).
function Photo({ src, cote, Icon }) {
  const [rate, setRate] = React.useState(false);
  if (!src || rate) return <span className="s4-sans" data-s4-sans-photo="" aria-hidden="true">{Icon ? <Icon name="chaussure" size={cote > 40 ? 26 : 16}/> : null}</span>;
  return <img src={src} alt="" width={cote} height={cote} loading="lazy" decoding="async" draggable="false" onError={() => setRate(true)}/>;
}

export function Tuiles400({ s }) {
  const T = s.meubles.reduce((a, m) => { const r = s.resumeMeuble(m); return { libres: a.libres + r.libres }; }, { libres: 0 });
  const nb = s.nombres || {};
  // (8 déc., retour de la maquette) Un nombre EXACT, ou « — » : jamais « 400+ ». Un site pas lu (`nb.manque`) ⇒ le total n'est pas su.
  const exact = nb.enLigne != null && !nb.auMoins;
  const paires = exact ? nombre(nb.enLigne) : null;
  const d = s.dorment && Number.isFinite(Number(s.dorment.n)) && !(Number(s.dorment.datesKnown) < Number(s.dorment.total)) ? s.dorment : null;
  const dorment = d ? nombre(d.n) : null;
  return (
    <Tuiles className="s4-tuiles" attrs={{ 'data-s4-tuiles': '' }}>
      <Tuile libelle={s.mots.Noms} valeur={paires} enCours={nb.attente ? true : null} attrs={{ 'data-s4-tuile': 'paires', 'data-s4-n': exact ? String(nb.enLigne) : undefined, 'data-s4-manque': nb.manque || undefined }}/>
      <Tuile libelle={tr('s4.libres')} valeur={s.meubles.length ? nombre(T.libres) : null} attrs={{ 'data-s4-tuile': 'libres', 'data-s4-n': s.meubles.length ? String(T.libres) : undefined }}/>
      <Tuile libelle={tr('s4.dorment')} valeur={dorment} attrs={{ 'data-s4-tuile': 'dorment', 'data-s4-n': d ? String(d.n) : undefined }}/>
    </Tuiles>
  );
}

export function ListeRangements({ s, ouvrir, ajouter }) {
  if (!s.meubles.length) return null;
  return (
    <section className="s4-liste" data-s4-rangements={s.meubles.length} aria-label={tr('s4.rangements')}>
      {/* (8 déc.) Un site choisi : seuls les meubles qui portent une paire de CE site (src/ecrans/Stock.jsx `garderCle`). */}
      {s.meubles.filter((m) => !s.filtreSites || s.resumeMeuble(m).vus > 0).map((m) => {
        const r = s.resumeMeuble(m);
        const piece = pieceDe(m);
        const pct = r.t ? Math.min(100, Math.round((r.n / r.t) * 100)) : 0;
        return (
          <button key={m.id} type="button" className="n-s4b s4-rangee" onClick={() => ouvrir(String(m.id))}
            data-s4-rangement={m.id} data-s4-vus={String(r.vus)} data-s4-occ={r.n + '/' + r.t} data-s4-nums={plage(r.plage)} data-s4-plus={String(r.reste)}
            aria-label={[m.name, piece, tr('s4.occ', { n: r.n, t: r.t }), r.plage ? tr('s4.plage', { p: plage(r.plage) }) : ''].filter(Boolean).join(' · ')}>
            <span className="s4-rangee-corps">
              <span className="s4-rangee-tete">
                <span className="s4-nom">{m.name}{piece ? <span className="s4-piece"> · {piece}</span> : null}</span>
                <span className="s4-occ">{nombre(r.n)}/{nombre(r.t)}</span>
              </span>
              <span className="s4-plaque-ligne">{r.plage ? <span data-s4-plaque=""><Plaque numero={plage(r.plage)}/></span> : <span className="s4-vide">{tr('s4.vide')}</span>}</span>
              {/* La bande est TOUJOURS là (vide pour un rangement vide) : chaque rangée a la même hauteur, celle que le navigateur
                  réserve avant de la dessiner (`contain-intrinsic-size`) — rien ne bouge quand elle entre à l'écran. */}
              <span className="s4-bande" aria-hidden="true">
                {r.photos.map((p) => <span key={p.cle} className="s4-vig" data-s4-vignette={p.cle} data-s4-sans-photo={p.photo ? undefined : ''}><Photo src={p.photo} cote={30} Icon={s.Icon}/></span>)}
                {r.reste ? <span className="s4-plus" data-s4-plus-txt="">+{r.reste}</span> : null}
              </span>
              <span className="s4-barre" data-s4-barre={pct} aria-hidden="true"><i style={{ width: pct + '%' }}/></span>
            </span>
            <span className="s4-chevron" data-s4-chevron="" aria-hidden="true">›</span>
          </button>
        );
      })}
      {ajouter ? <button type="button" className="n-s4b s4-rangee s4-ajout" data-creer-meuble="" data-stp-ajouter="" onClick={ajouter}>+ {tr('sr.places.ajouter')}</button> : null}
    </section>
  );
}

// Les places d'un meuble, dans son ordre, en paquets de dix par barre (étage) : [{ cle, r, places: [{ i, a | null }] }].
export function paquetsDe(m, info) {
  const cols = Math.max(1, Number(m.cols) || 1), rows = Math.max(1, Number(m.rows) || 1);
  const out = [];
  for (let r = 0; r < rows; r++) {
    const barre = [];
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (caseHors(m, i) || caseAbsorbee(m, i)) continue;
      const o = info(i);
      const arts = o ? (Array.isArray(o.articles) ? o.articles : [o]) : [];
      arts.forEach((a) => barre.push({ i, a }));
      for (let k = arts.length; k < Math.max(1, placesCase(m, i)); k++) barre.push({ i, a: null, k });
    }
    for (let j = 0; j < barre.length; j += PAQUET) out.push({ cle: r + ':' + j, r, places: barre.slice(j, j + PAQUET) });
  }
  return out;
}

export function RangementOuvert({ s, m, vise, fermer, personnaliser, triNum }) {
  const { Icon } = s;
  const info = (i) => s.caseInfo(m.id, i);
  const paquets = paquetsDe(m, info);
  const total = paquets.reduce((a, p) => a + p.places.length, 0);
  const [filtre, setFiltre] = React.useState('tout');
  // L'état de chaque paquet, posé AVANT le premier dessin (aucun saut) : tout ouvert jusqu'à 60 places, sinon les 3 premiers.
  const [ouverts, setOuverts] = React.useState(() => new Set(paquets.filter((_, k) => total <= PLACES_TOUT_OUVERT || k < OUVERTS_GRAND).map((p) => p.cle)));
  // Un saut de la recherche : SON paquet s'ouvre, puis SA place défile au centre.
  const cleVise = vise && String(vise.m) === String(m.id) ? (paquets.find((p) => p.places.some((x) => x.i === vise.i)) || {}).cle : null;
  if (cleVise && !ouverts.has(cleVise)) { const n = new Set(ouverts); n.add(cleVise); setOuverts(n); }
  React.useEffect(() => {
    if (!vise || String(vise.m) !== String(m.id)) return undefined;
    const t = setTimeout(() => { try { const el = document.querySelector(`[data-s4-place][data-sm-case="${m.id}:${vise.i}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {} }, 60);
    return () => clearTimeout(t);
  }, [vise && vise.m, vise && vise.i, m.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const r = s.resumeMeuble(m);
  const piece = pieceDe(m);
  const portant = m.type === 'portant';
  const nEnLigne = paquets.reduce((a, p) => a + p.places.filter((x) => x.a && (x.a.statut === 'enligne')).length, 0);
  const garde = (x) => filtre === 'tout' || (filtre === 'libres' ? !x.a : !!x.a && x.a.statut === 'enligne');
  const tousOuverts = paquets.every((p) => ouverts.has(p.cle));
  const basculer = (cle) => { const n = new Set(ouverts); if (n.has(cle)) n.delete(cle); else n.add(cle); setOuverts(n); };
  const pct = r.t ? Math.min(100, Math.round((r.n / r.t) * 100)) : 0;
  const puce = (k, n) => <Puce key={k} className="n-i29-puce" presse={filtre === k} onClick={() => setFiltre(k)} attrs={{ 'data-s4-filtre': k, 'data-s4-n': String(n) }}>
    <span className="n-i29-pilule">{tr('s4.f.' + k)} <span className="n-i29-n">{nombre(n)}</span></span></Puce>;
  return (
    <section className="s4-ouvert" data-sm-zoom={m.id} data-s4-ouvert={m.id} data-ouvert="1" aria-label={m.name}>
      {/* (8 déc.) « ‹ Stock » et le nom sont LA tête de l'écran (StockV2, `rackOuvert`) : pas une seconde ici. */}
      <p className="s4-ouvert-sous">{piece ? <>{piece} · </> : null}{r.plage ? <><Plaque numero={plage(r.plage)}/> · </> : null}<span data-s4-occ={r.n + '/' + r.t}>{nombre(r.n)}/{nombre(r.t)}</span></p>
      <span className="s4-barre s4-barre-ouvert" aria-hidden="true"><i style={{ width: pct + '%' }}/></span>
      <div className="s4-pilules" role="toolbar" aria-label={tr('s4.filtres')}>
        {puce('tout', total)}{puce('enligne', nEnLigne)}{puce('libres', r.libres)}
      </div>
      {paquets.length > 1 ? (
        <div className="s4-deplier">
          <button type="button" className="n-s4b s4-deplier-b" data-s4-tout={tousOuverts ? 'replier' : 'deplier'} aria-expanded={tousOuverts ? 'true' : 'false'}
            onClick={() => setOuverts(tousOuverts ? new Set() : new Set(paquets.map((p) => p.cle)))}>{tr(tousOuverts ? 's4.toutReplier' : 's4.toutDeplier')}</button>
        </div>) : null}
      {paquets.map((p) => {
        const arts = p.places.filter((x) => x.a);
        const nums = arts.filter((x) => !x.a.hors).map((x) => String(x.a.num)).sort(triNum);
        const ouvert = ouverts.has(p.cle);
        const vus = p.places.filter(garde);
        const tete = nums.length ? plage([nums[0], nums[nums.length - 1]]) : arts.length ? '—' : tr('s4.paquetLibre');
        const idCorps = 's4p-' + m.id + '-' + p.cle.replace(':', '-');
        return (
          <div key={p.cle} className="s4-paquet" data-s4-paquet={p.cle} data-s4-paquet-ouvert={ouvert ? '1' : '0'} data-s4-nums={nums.length ? tete : ''}>
            <button type="button" className="n-s4b s4-paquet-tete" aria-expanded={ouvert ? 'true' : 'false'} aria-controls={idCorps} data-s4-paquet-bouton={p.cle} onClick={() => basculer(p.cle)}>
              <span className="s4-paquet-titre"><b>{tete}</b> · {tr(portant ? 's4.barre' : 's4.etage', { r: p.r + 1 })}</span>
              <span className="s4-paquet-n">{arts.length}/{p.places.length}</span>
              <span className="s4-paquet-chevron" aria-hidden="true">{Icon ? <Icon name={ouvert ? 'chevronHaut' : 'chevronBas'} size={16}/> : null}</span>
            </button>
            {ouvert ? (
              <div className="s4-paquet-corps" id={idCorps}>
                {portant ? <span className="s4-tringle" aria-hidden="true"/> : null}
                <div className={'s4-cintres' + (portant ? ' is-portant' : '')}>
                  {vus.map((x, j) => {
                    if (!x.a) return (
                      <button key={'l' + x.i + ':' + (x.k || 0) + ':' + j} type="button" className="n-s4b s4-cintre is-libre" data-s4-place="" data-s4-libre="" data-sm-case={m.id + ':' + x.i}
                        aria-label={tr('s4.libreAria', { r: p.r + 1 })} onClick={() => (placesCase(m, x.i) > 1 ? s.toucherPlaceLibre(m.id, x.i) : s.toucherCase(m.id, x.i))}>
                        {portant ? <span className="s4-crochet" aria-hidden="true"/> : null}
                        <span className="s4-cintre-ph s4-cintre-vide" aria-hidden="true"/>
                        <span className="s4-cintre-lib">{tr('s4.libre')}</span>
                      </button>);
                    // Une place PRISE par une paire d'un autre site (le filtre des sites) : prise, muette — ni N° ni photo, rien à toucher.
                    if (x.a.hors) return (
                      <span key={'h' + x.i + ':' + j} className="s4-cintre is-hors" data-s4-place="" data-s4-hors="" data-sm-case={m.id + ':' + x.i} role="img" aria-label={tr('s4.horsFiltre')}>
                        {portant ? <span className="s4-crochet" aria-hidden="true"/> : null}
                        <span className="s4-cintre-ph s4-cintre-hors" aria-hidden="true"/>
                        <span className="s4-cintre-lib" aria-hidden="true">·</span>
                      </span>);
                    const a = x.a; const visee = vise && String(vise.m) === String(m.id) && vise.i === x.i;
                    const st = a.double ? 'doublon' : a.etat === 'vendue' ? 'vendue' : '';
                    return (
                      <button key={a.cle + ':' + j} type="button" className="n-s4b s4-cintre" data-s4-place="" data-sm-case={m.id + ':' + x.i} data-case-num={a.cle} data-s4-etat={st || undefined} data-vise={visee ? '' : undefined}
                        aria-label={[tr('natif.plaque.numero', { numero: String(a.num) }), a.titre, st === 'vendue' ? tr('et.case.vendue') : ''].filter(Boolean).join(' · ')}
                        onClick={() => s.toucherArticle(m.id, x.i, a.cle)}>
                        {portant ? <span className="s4-crochet" aria-hidden="true"/> : null}
                        <span className="s4-cintre-ph" aria-hidden="true"><Photo src={a.photo} cote={64} Icon={Icon}/>{st === 'vendue' ? <span className="s4-mot" data-s4-mot="vendue">{tr('s4.aSortir')}</span> : null}</span>
                        <span className="s4-cintre-n" aria-hidden="true"><Plaque numero={a.num} doublon={!!a.double}/></span>
                      </button>);
                  })}
                </div>
              </div>) : null}
          </div>);
      })}
      {personnaliser ? <div className="sm-gestes"><button type="button" className="n-s4b s4-lien" data-sm-perso-ouvrir={m.id} onClick={personnaliser}>{tr('cqm.meuble.personnaliser')}</button></div> : null}
    </section>
  );
}
