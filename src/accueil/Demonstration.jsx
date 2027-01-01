// ══════════════════════════════════════════════════════════════════════════
// « REGARDE VRM TRAVAILLER » — la démonstration animée de l'accueil public (23 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « le site en premier, là où les gens sont reçus, avec toutes les explications, les animations ».
// Cinq scènes courtes, une par geste que VRM fait vraiment : le dressing lu, les chiffres calculés, la republication
// (l'ordre de VRM : coffre → brouillon → suppression → mise en ligne, §3), les messages aux favoris (délai au hasard),
// les colis (bordereau tamponné de son N°).
// ⚠️ AUCUNE PREUVE INVENTÉE (§2.3) : ce sont des DONNÉES D'EXEMPLE, et la scène le dit (« Données d'exemple »).
//    Aucun nombre de clients, aucun résultat promis.
// ⚠️ LÉGÈRE : un morceau à part, demandé à l'approche de sa section (src/Accueil.jsx). Mouvement en CSS + un compteur
//    (requestAnimationFrame) ; « Réduire les animations » ⇒ chaque scène est posée dans son état final, rien ne défile
//    seul ; on change de scène au toucher. Hors de l'écran ou onglet caché ⇒ rien ne tourne.
// ⚠️ Les contrats `data-demo-*` sont lus par le banc accueil-demo : ne pas les retirer.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useMoinsDeMouvement } from '../accueil-media.js';
import './demonstration.css';

export const SCENES_DEMO = Object.freeze(['dressing', 'chiffres', 'republier', 'favoris', 'colis']);
const DUREE_SCENE = 6500;

// Un nombre qui monte jusqu'à sa valeur (une fois par scène) ; mouvement réduit ⇒ la valeur tout de suite.
function Compteur({ vers, moins, duree = 1400, format = (n) => String(n) }) {
  const [n, setN] = React.useState(moins ? vers : 0);
  React.useEffect(() => {
    if (moins) { setN(vers); return undefined; }
    let raf = 0; const t0 = performance.now();
    const pas = (t) => { const p = Math.min(1, (t - t0) / duree); const e = 1 - Math.pow(1 - p, 3); setN(Math.round(vers * e)); if (p < 1) raf = requestAnimationFrame(pas); };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [vers, moins, duree]);
  return <span className="dm-nb" data-demo-compteur={vers}>{format(n)}</span>;
}

const euros = (n) => new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 0 }).format(n) + '\u00a0€';
const Coche = () => <svg viewBox="0 0 16 16" aria-hidden="true" className="dm-coche"><path d="M3.5 8.5l3 3 6-7" /></svg>;

// (1er janv.) Un nom de modèle et SA photo (public/exemple/, demandées avec ce morceau, paresseuses) : plus de carrés de couleur vides.
const Vignette = ({ f, grande = false }) => <img className={`dm-vignette${grande ? ' dm-vignette-grande' : ''}`} src={`/exemple/${f}-120.webp`} alt="" width={grande ? 56 : 36} height={grande ? 56 : 36} loading="lazy" decoding="async" />;
const ARTICLES = [
  { t: 'Nike Air Max 90', p: 85, f: 'nike-air-max-90-blanche' }, { t: 'New Balance 574', p: 48, f: 'new-balance-574-grise' },
  { t: 'New Balance 550', p: 95, f: 'new-balance-550-blanche-bordeaux' }, { t: 'Puma Suede', p: 38, f: 'puma-suede-noire' },
  { t: 'Adidas Samba OG', p: 70, f: 'adidas-samba-og-blanche' }, { t: 'Nike Dunk Low', p: 80, f: 'nike-dunk-low-noire-blanche' },
];

function SceneDressing({ moins }) {
  return (
    <div className="dm-ecran" data-demo-scene-corps="dressing">
      <div className="dm-tete"><b>{tr('accueil.demo.dressing.ecran')}</b><span className="dm-etat"><span className="dm-point" />{tr('accueil.demo.dressing.lu')}</span></div>
      <ul className="dm-liste">
        {ARTICLES.map((a, i) => (
          <li key={a.t} className="dm-rangee" style={{ '--i': i }}>
            <Vignette f={a.f} />
            <span className="dm-titre">{a.t}</span>
            <span className="dm-num">N°&nbsp;{120 + i}</span>
            <span className="dm-prix">{euros(a.p)}</span>
          </li>
        ))}
      </ul>
      <div className="dm-pied"><Compteur vers={42} moins={moins} /> {tr('accueil.demo.dressing.annonces')}</div>
    </div>
  );
}

function SceneChiffres({ moins }) {
  return (
    <div className="dm-ecran" data-demo-scene-corps="chiffres">
      <div className="dm-tuiles">
        <div className="dm-tuile"><span>{tr('accueil.demo.chiffres.vendu')}</span><b><Compteur vers={1284} moins={moins} format={euros} /></b></div>
        <div className="dm-tuile"><span>{tr('accueil.demo.chiffres.benefice')}</span><b><Compteur vers={412} moins={moins} format={euros} /></b></div>
        <div className="dm-tuile"><span>{tr('accueil.demo.chiffres.urssaf')}</span><b><Compteur vers={159} moins={moins} format={euros} /></b></div>
      </div>
      <svg className="dm-courbe" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M0 70 L30 62 L60 64 L90 50 L120 54 L150 40 L180 42 L210 28 L240 30 L270 16 L300 12" />
      </svg>
      <div className="dm-pied">{tr('accueil.demo.chiffres.pied')}</div>
    </div>
  );
}

const ETAPES_REPUB = ['coffre', 'brouillon', 'suppression', 'enligne'];
const REPUB_EXEMPLE = { titre: ARTICLES[2].t, num: 'N°\u00a0122' };   // une donnée d'exemple (un nom de modèle)
function SceneRepublier() {
  return (
    <div className="dm-ecran" data-demo-scene-corps="republier">
      <div className="dm-carte-annonce">
        <Vignette f={ARTICLES[2].f} grande />
        <div><b>{REPUB_EXEMPLE.titre}</b><span className="dm-sous">{REPUB_EXEMPLE.num + ' · ' + euros(95)}</span></div>
      </div>
      <ol className="dm-etapes" data-demo-ordre={ETAPES_REPUB.join(',')}>
        {ETAPES_REPUB.map((e, i) => (
          <li key={e} style={{ '--i': i }}><span className="dm-pastille"><Coche /></span>{tr(`accueil.demo.repub.${e}`)}</li>
        ))}
      </ol>
      <div className="dm-pied">{tr('accueil.demo.repub.pied')}</div>
    </div>
  );
}

const MEMBRES = [{ m: 'lea_92', d: 34 }, { m: 'thomas.v', d: 51 }, { m: 'camille-s', d: 27 }];
function SceneFavoris() {
  return (
    <div className="dm-ecran" data-demo-scene-corps="favoris">
      <ul className="dm-bulles">
        {MEMBRES.map((x, i) => (
          <li key={x.m} className="dm-bulle" style={{ '--i': i }}>
            <span className="dm-avatar" aria-hidden="true">{x.m[0].toUpperCase()}</span>
            <div><b>{x.m}</b><span className="dm-sous">{tr('accueil.demo.favoris.message')}</span></div>
            <span className="dm-envoye"><Coche />{tr('accueil.demo.favoris.envoye', { s: x.d })}</span>
          </li>
        ))}
      </ul>
      <div className="dm-pied">{tr('accueil.demo.favoris.pied')}</div>
    </div>
  );
}

function SceneColis() {
  return (
    <div className="dm-ecran" data-demo-scene-corps="colis">
      <div className="dm-bordereaux">
        {[0, 1, 2].map((i) => (
          <div key={i} className="dm-bordereau" style={{ '--i': i }}>
            <span className="dm-code" aria-hidden="true" />
            <span className="dm-lignes" aria-hidden="true"><i /><i /><i /></span>
            <span className="dm-tampon">N°&nbsp;{124 + i}</span>
          </div>
        ))}
      </div>
      <div className="dm-pied">{tr('accueil.demo.colis.pied')}</div>
    </div>
  );
}

const CORPS = { dressing: SceneDressing, chiffres: SceneChiffres, republier: SceneRepublier, favoris: SceneFavoris, colis: SceneColis };

export default function Demonstration() {
  const moins = useMoinsDeMouvement();
  const [scene, setScene] = React.useState(0);
  const [tour, setTour] = React.useState(0);        // relance les animations d'une même scène
  const [visible, setVisible] = React.useState(false);
  const [pause, setPause] = React.useState(false);
  const zone = React.useRef(null);
  React.useEffect(() => {
    let io = null;
    try { io = new IntersectionObserver((es) => setVisible(es[es.length - 1].isIntersecting), { threshold: 0.35 }); if (zone.current) io.observe(zone.current); } catch (_) { setVisible(true); }
    return () => { try { io && io.disconnect(); } catch (_) {} };
  }, []);
  // Défilement seul : visible, pas en pause, onglet affiché, mouvement permis.
  React.useEffect(() => {
    if (moins || !visible || pause) return undefined;
    const t = setTimeout(() => { if (document.visibilityState !== 'hidden') { setScene((s) => (s + 1) % SCENES_DEMO.length); setTour((n) => n + 1); } }, DUREE_SCENE);
    return () => clearTimeout(t);
  }, [scene, tour, visible, pause, moins]);
  const choisir = (i) => { setScene(i); setTour((n) => n + 1); };
  const id = SCENES_DEMO[scene];
  const Corps = CORPS[id];
  const clavier = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (scene + (e.key === 'ArrowRight' ? 1 : SCENES_DEMO.length - 1)) % SCENES_DEMO.length;
    choisir(n);
    const b = document.getElementById(`dm-onglet-${SCENES_DEMO[n]}`); if (b) b.focus();
  };
  return (
    <div className="dm" ref={zone} data-demo="" data-demo-scene={id} data-demo-anime={moins ? 'non' : 'oui'}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPause(true); }} onPointerLeave={() => setPause(false)}>
      <div className="dm-onglets" role="tablist" aria-label={tr('accueil.demo.titre')} onKeyDown={clavier}>
        {SCENES_DEMO.map((s, i) => (
          <button key={s} id={`dm-onglet-${s}`} type="button" role="tab" aria-selected={i === scene} aria-controls="dm-panneau" tabIndex={i === scene ? 0 : -1}
            className={`dm-onglet${i === scene ? ' actif' : ''}`} data-demo-onglet={s} onClick={() => choisir(i)}>
            <span>{tr(`accueil.demo.${s}.onglet`)}</span>
            {i === scene && !moins && visible && !pause ? <i key={tour} className="dm-jauge" style={{ animationDuration: `${DUREE_SCENE}ms` }} /> : null}
          </button>
        ))}
      </div>
      <div className="dm-scene" id="dm-panneau" role="tabpanel" aria-labelledby={`dm-onglet-${id}`}>
        <div className="dm-texte" key={`t-${id}`}>
          <h3>{tr(`accueil.demo.${id}.titre`)}</h3>
          <p>{tr(`accueil.demo.${id}.texte`)}</p>
        </div>
        <div className="dm-cadre">
          <Corps key={`${id}-${tour}`} moins={moins} />
          <span className="dm-exemple" data-demo-exemple="">{tr('accueil.demo.exemple')}</span>
        </div>
      </div>
    </div>
  );
}
