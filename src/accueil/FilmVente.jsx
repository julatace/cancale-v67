// ══════════════════════════════════════════════════════════════════════════
// LE FILM DE 30 S DE LA PAGE D'ACCUEIL (22 déc. 2026, lot accueil-iphone)
// ══════════════════════════════════════════════════════════════════════════
// Demandé par Julien (conversation B, docs/passation/2026-12-22-conversation-B-video.md §6) : « une vente qui arrive,
// le bordereau capté, le robot qui fête », tourné avec de FAUSSES données.
//   · Aucune vidéo, aucun service : un téléphone dessiné en HTML/CSS (le robot est celui de l'app, src/robot/dessin.js),
//     trois scènes de 10 s sur UNE ligne de temps CSS de 30 s (`--fl-duree`), quelques Ko dans un morceau à part.
//   · Rien ne bouge tout seul (Julien, 1er déc. : « les motion design, c'est nul » ; banc accueil `immobile`) : le film part
//     sur SON toucher (« Lire · 30 s »), se met en pause, reprend, se revoit. Avant : l'affiche (la scène 1 posée).
//   · « Réduire les animations » ⇒ aucun mouvement : les trois scènes en trois planches fixes, côte à côte.
//   · Données INVENTÉES et dites (« Données d'exemple ») : un modèle courant, un prix rond, un N° quelconque, aucun pseudo.
//   · Le lecteur d'écran lit une phrase qui décrit le film (`accueil.film.description`) ; les étapes sont une liste.
// Contrats lus par le banc scripts/bancs/accueil-film.cjs : data-section="film", data-film-etat (attente · lecture · pause ·
// fin · planches), data-film-etape (1 · 2 · 3), data-film-geste, data-planche.
import React from 'react';
import { tr, ajouterTextes } from '../i18n/index.js';
import fr from '../i18n/langues/fr/accueilFilm.js';
import en from '../i18n/langues/en/accueilFilm.js';
import es from '../i18n/langues/es/accueilFilm.js';
import it from '../i18n/langues/it/accueilFilm.js';
import de from '../i18n/langues/de/accueilFilm.js';
import { useLangue } from '../i18n/react.js';
import { useMoinsDeMouvement } from '../accueil-media.js';
import { ROBOT_VIEWBOX, ROBOT_CORPS } from '../robot/dessin.js';
// (24 déc.) les barres du code dessiné : une identité chacune (clé React stable).
const BARRES_CODE = Array.from({ length: 22 }, (_, i) => ({ id: 'b' + i, w: (i * 7) % 3 + 1 }));

// La page publique se charge SANS le dictionnaire de l'app : les textes du film arrivent avec lui (≈ 3 Ko les cinq langues).
ajouterTextes({ fr, en, es, it, de });

// (1er janv.) Un NOM DE MODÈLE et SA photo (public/exemple/, paresseuses, 1 à 3 Ko) : la « veste en jean » portait une photo de basket.
const PHOTO = (nom) => `/exemple/${nom}-120.webp`;
const NEUVE = ['nike-air-max-90-blanche', 'Nike Air Max 90 · 39'];
const AVANT = [
  ['new-balance-574-grise', 'New Balance 574 · 42', 123, 48], ['adidas-samba-og-blanche', 'Adidas Samba OG · 40', 122, 70],
  ['nike-dunk-low-noire-blanche', 'Nike Dunk Low · 43', 121, 80], ['puma-suede-noire', 'Puma Suede · 41', 120, 38],
  ['adidas-campus-00s-marron', 'Adidas Campus 00s · 38', 119, 55], ['nike-cortez-blanche-rouge', 'Nike Cortez · 40', 118, 60],
];

export const FILM_DUREE_S = 30;
const ETAPES = [1, 2, 3];
const NOM_ETAPE = { 1: () => tr('accueil.film.etape1'), 2: () => tr('accueil.film.etape2'), 3: () => tr('accueil.film.etape3') };
// Les confettis : un angle et une distance chacun (décor). Neutres et UN vert (« fait »), jamais d'orange ni de violet.
const CONFETTIS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const d = 74 + (i % 3) * 22;
  return { dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d), r: (i * 47) % 180, t: i % 3 };
});

// Un écran du téléphone. `planche` : 1 · 2 · 3 (une scène posée, sans mouvement) ou 'anime' (la ligne de temps).
function Ecran({ planche, etat }) {
  return (
    <div className="fl-tel" data-planche={planche} data-film-anim={planche === 'anime' ? etat : undefined} aria-hidden="true">
      <div className="fl-ecran">
        <div className="fl-statut"><span>9:41</span><i /></div>
        <div className="fl-titre-app">{tr('accueil.film.ventes')}</div>
        <div className="fl-liste">
          <div className="fl-rangee fl-neuve">
            <img className="fl-photo" src={PHOTO(NEUVE[0])} alt="" width="44" height="44" loading="lazy" decoding="async" />
            <span className="fl-texte"><b>{NEUVE[1]}</b><span><em className="fl-n">124</em>{tr('accueil.film.aEnvoyer')}</span></span>
            <span className="fl-prix">{tr('accueil.film.prix')}</span>
          </div>
          {AVANT.map(([photo, nom, num, prix]) => (
            <div key={num} className="fl-rangee fl-avant">
              <img className="fl-photo" src={PHOTO(photo)} alt="" width="44" height="44" loading="lazy" decoding="async" />
              <span className="fl-texte"><b>{nom}</b><span><em className="fl-n">{num}</em>{tr('accueil.film.enRoute')}</span></span>
              <span className="fl-prix">{prix}{'\u00a0'}€</span>
            </div>
          ))}
        </div>
        <div className="fl-notif"><span className="fl-notif-ic"><svg viewBox={ROBOT_VIEWBOX} focusable="false" dangerouslySetInnerHTML={{ __html: ROBOT_CORPS }} /></span><span><b>{tr('accueil.film.notifTitre')}</b><span>{NEUVE[1] + ' · ' + tr('accueil.film.prix')}</span></span></div>
        <div className="fl-bord">
          <div className="fl-etiquette">
            <span className="fl-lignes"><i /><i /><i /></span>
            <span className="fl-code">{BARRES_CODE.map((b) => <i key={b.id} style={{ width: b.w }} />)}</span>
            <span className="fl-tampon">{tr('accueil.film.numero', { n: 124 })}</span>
          </div>
          <div className="fl-pret"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>{tr('accueil.film.pret')}</div>
        </div>
        <div className="fl-fete">
          <span className="fl-robot"><svg viewBox={ROBOT_VIEWBOX} focusable="false" dangerouslySetInnerHTML={{ __html: ROBOT_CORPS }} /></span>
          {CONFETTIS.map((c) => <i key={`${c.t}:${c.dx}:${c.dy}:${c.r}`} className={`fl-conf fl-conf-${c.t}`} style={{ '--dx': c.dx + 'px', '--dy': c.dy + 'px', '--r': c.r + 'deg' }} />)}
          <b className="fl-bravo">{tr('accueil.film.bravo')}</b>
        </div>
        <i className="fl-progres" />
      </div>
    </div>
  );
}

export default function FilmVente() {
  useLangue();
  const moins = useMoinsDeMouvement();
  // attente (l'affiche) · lecture · pause · fin
  const [etat, setEtat] = React.useState('attente');
  const [etape, setEtape] = React.useState(1);
  const [tour, setTour] = React.useState(0);   // « Revoir » remonte la ligne de temps
  const scene = React.useRef(null);
  // L'étape affichée sous le film suit la VRAIE ligne de temps (l'animation de la barre de progression), pause comprise.
  React.useEffect(() => {
    if (etat !== 'lecture') return undefined;
    const t = setInterval(() => {
      const barre = scene.current && scene.current.querySelector('.fl-progres');
      const a = barre && barre.getAnimations ? barre.getAnimations()[0] : null;
      const ms = a && a.currentTime != null ? Number(a.currentTime) : null;
      if (ms == null) return;
      setEtape(Math.min(3, 1 + Math.floor(ms / (FILM_DUREE_S * 1000 / 3))));
    }, 200);
    return () => clearInterval(t);
  }, [etat, tour]);
  const geste = () => {
    if (etat === 'lecture') { setEtat('pause'); return; }
    if (etat === 'fin') { setTour((n) => n + 1); setEtape(1); }
    setEtat('lecture');
  };
  const fini = (e) => { if (e.target && e.target.classList && e.target.classList.contains('fl-progres')) { setEtat('fin'); setEtape(3); } };
  const libelle = etat === 'lecture' ? tr('accueil.film.pause') : etat === 'pause' ? tr('accueil.film.reprendre') : etat === 'fin' ? tr('accueil.film.revoir') : tr('accueil.film.lire', { n: FILM_DUREE_S });
  return (
    <section className="av-film" id="film" data-section="film" data-film-etat={moins ? 'planches' : etat} aria-labelledby="av-film-titre">
      <div className="av-in">
        <div className="av-tete av-tete-centre">
          <h2 className="av-h2" id="av-film-titre">{tr('accueil.film.titre', { n: FILM_DUREE_S })}</h2>
          <p className="av-chapo">{tr('accueil.film.chapo')}</p>
        </div>
        <p className="av-cache">{tr('accueil.film.description')}</p>
        {moins ? (
          <ol className="fl-planches" data-film-planches="">
            {ETAPES.map((n) => <li key={n}><Ecran planche={n} /><span className="fl-etape-nom"><span className="fl-etape-n">{n}</span>{NOM_ETAPE[n]()}</span></li>)}
          </ol>
        ) : (
          <div className="fl-scene" ref={scene} onAnimationEnd={fini}>
            <Ecran key={tour} planche={etat === 'attente' ? 1 : 'anime'} etat={etat} />
            <div className="fl-cote">
              <ol className="fl-etapes" data-film-etape={etat === 'attente' ? 0 : etape}>
                {ETAPES.map((n) => <li key={n} data-actif={etat !== 'attente' && etape === n ? '' : undefined} aria-current={etat !== 'attente' && etape === n ? 'step' : undefined}><span className="fl-etape-n">{n}</span>{NOM_ETAPE[n]()}</li>)}
              </ol>
              <button type="button" className="av-btn av-btn-exemple fl-geste" data-film-geste={etat} onClick={geste} aria-pressed={etat === 'lecture' ? 'true' : undefined}>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">{etat === 'lecture' ? <path d="M5 3.5v9M11 3.5v9" /> : etat === 'fin' ? <path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3M3.5 2.5v2.6h2.6" /> : <path d="M5 3.2v9.6L12.6 8z" className="fl-plein" />}</svg>
                {libelle}
              </button>
              <p className="fl-exemple">{tr('accueil.film.exemple')}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
