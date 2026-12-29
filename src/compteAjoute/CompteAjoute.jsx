// ── src/compteAjoute/CompteAjoute.jsx — « COMPTE AJOUTÉ » : L'ANIMATION DE L'APP (19 déc., lot compte-ajoute) ───────────────
// Julien (19 déc.) : « je veux que tu me fasses une animation dans VRM quand un compte est ajouté, lorsqu'on est sur l'app et
// quand l'extension capte un nouveau compte » ; puis : « la VRAIE photo de profil du compte, en grand, au centre ; l'initiale
// seulement s'il n'y a pas de photo ou si elle ne charge pas, et ce repli doit être beau ; pas d'image floue ».
// Monté une fois par la coque (App.jsx, à côté de l'accueil des comptes reliés), après la session. Il écoute les lectures de
// comptes (./bus.js) ; la règle (./regle.js) dit qui est NOUVEAU :
//   · une carte descend du haut (au centre de la zone de contenu, la place de l'île) ; AU CENTRE, la photo de profil en grand
//     (88 px, la plus grande taille connue, chargée AVANT de paraître : jamais floue, jamais un rond vide qui se remplit),
//     qui se pose sur un ressort ; le logo du site glisse sur elle, un anneau vert se dessine autour, puis la coche ;
//     dessous : « Compte ajouté · Vinted », le pseudo en gras, la source (« Capté par l'extension », « Ajouté depuis Kops ») ;
//   · sans photo (ou photo qui ne charge pas) : l'initiale, grande, sur un disque d'ardoise en dégradé doux ;
//   · plusieurs comptes d'un coup : UNE carte, les photos en éventail (3 montrées, « +2 »), « 3 comptes ajoutés » ;
//   · elle part seule après ~4,6 s (le temps s'arrête sous la souris, le doigt ou le focus) ; un toucher la renvoie ; la zone
//     est `pointer-events: none` (seule la carte se touche) et n'ouvre rien : elle ne bloque aucun geste ;
//   · jamais deux fois le même compte, rien au premier chargement (./regle.js) ; mouvement réduit : des fondus seulement.
// Pas d'orange, pas de rouge : la carte du thème (--n-carte, --n-encre), le vert « fait » (--n-vert) pour l'anneau et la coche.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import { CLE_MEMO_ANIM, apprendre, normaliserMemo, origineAnim, grouper, photosDesComptes } from './regle.js';
import { abonnerComptes } from './bus.js';
import './compte-ajoute.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

export const DUREE_ANIM_MS = 4600;
const SORTIE_MS = 320;
const PHOTO_MAX_MS = 1500;   // la photo pas prête à temps : la carte part avec l'initiale (jamais plus d'attente)
const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const reduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
const lireMemo = (qui) => { try { return normaliserMemo(JSON.parse(localStorage.getItem(CLE_MEMO_ANIM) || 'null'), qui); } catch (_) { return null; } };
const ecrireMemo = (m) => { try { localStorage.setItem(CLE_MEMO_ANIM, JSON.stringify(m)); return true; } catch (_) { return false; } };
// Une photo CHARGÉE avant de paraître (décodée) : vrai si elle s'affiche, faux sinon.
const precharger = (url) => new Promise((ok) => {
  if (!url || typeof Image === 'undefined') { ok(false); return; }
  const im = new Image(); let fait = false;
  const fin = (v) => { if (!fait) { fait = true; ok(v); } };
  im.onload = () => { if (im.decode) im.decode().then(() => fin(true), () => fin(true)); else fin(true); };
  im.onerror = () => fin(false);
  im.decoding = 'async'; im.src = url;
});

function Avatar({ e, i, n }) {
  const [rate, setRate] = React.useState(false);
  const ini = (String(e.nom || '').replace(/^n°\s*/i, '').replace(/^[^\p{L}\p{N}]+/u, '').charAt(0) || '?').toLocaleUpperCase();
  const photo = e.photoOk && e.photoUrl && !rate;
  return (
    <span className="n-ca-av" style={{ '--i': i, '--n': n }} data-ca-av={e.cle} data-ca-photo={photo ? 'photo' : 'initiale'}>
      <span className="n-ca-av-rond">{photo ? <img src={e.photoUrl} alt="" decoding="async" onError={() => setRate(true)}/> : <span className="n-ca-ini">{ini}</span>}</span>
      <span className="n-ca-site" data-ca-site={e.site}><LogoSite site={e.site} taille={i === 0 ? 16 : 14}/></span>
    </span>
  );
}

export function CarteCompteAjoute({ groupe, onFin, duree = DUREE_ANIM_MS }) {
  useLangue();
  const [phase, setPhase] = React.useState('entre');
  const arret = React.useRef(false);
  const fini = React.useRef(false);
  const pauseRef = React.useRef({ pause() {}, reprise() {} });
  const finir = React.useCallback(() => { if (fini.current) return; fini.current = true; setPhase('part'); setTimeout(() => onFin && onFin(), SORTIE_MS); }, [onFin]);
  React.useEffect(() => {
    let raf = 0;
    try { raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setPhase('la')); }); } catch (_) { setPhase('la'); }
    let reste = duree, depart = Date.now(), t = null;
    const lancer = () => { depart = Date.now(); t = setTimeout(() => { if (!arret.current) finir(); }, reste); };
    lancer();
    pauseRef.current = {
      pause: () => { if (arret.current) return; arret.current = true; clearTimeout(t); reste = Math.max(1200, reste - (Date.now() - depart)); },
      reprise: () => { if (!arret.current) return; arret.current = false; lancer(); },
    };
    return () => { try { cancelAnimationFrame(raf); } catch (_) {} clearTimeout(t); };
  }, [duree, finir]);
  const { montres, total } = groupe;
  const un = total === 1 ? montres[0] : null;
  const sources = [...new Set(montres.map((e) => e.source + ':' + (e.via || '')))];
  const o = sources.length === 1 ? origineAnim(montres[0].source, montres[0]) : null;
  const sites = [...new Set(montres.map((e) => e.site))];
  const t0 = un ? tr('compteAjoute.un', { site: NOM_SITE[un.site] || '' }) : tr('compteAjoute.plusieurs', { n: total });
  const noms = montres.map((e) => e.nom || (e.id ? 'n° ' + e.id : '')).filter(Boolean);
  const t1 = un ? (noms[0] || tr('compteAjoute.sansNom')) : (noms.slice(0, 2).join(', ') + (total > 2 ? ' ' + tr('compteAjoute.etAutres', { n: total - 2 }) : ''));
  const t2 = o ? tr(o.cle, o.vars) : tr('compteAjoute.src.plusieurs');
  const avs = montres.slice(0, 3);
  return (
    <div className="n-ca" data-ca-phase={phase} data-compte-ajoute={montres.map((e) => e.cle).join(' ')} data-ca-n={String(total)}
      data-ca-source={sources.length === 1 ? montres[0].source : 'plusieurs'} data-ca-via={un && un.via ? un.via : ''} data-ca-sites={sites.join(' ')} data-ca-reduit={reduit() ? '1' : '0'}
      onPointerEnter={() => pauseRef.current.pause()} onPointerLeave={() => pauseRef.current.reprise()}
      onFocus={() => pauseRef.current.pause()} onBlur={() => pauseRef.current.reprise()}>
      <button type="button" className="n-ca-toucher" data-ca-fermer="" onClick={finir} aria-label={tr('compteAjoute.fermer') + ' — ' + t0 + ' : ' + t1}>
        <span className="n-ca-scene" data-ca-pile={String(avs.length)}>
          {avs.map((e, i) => <Avatar key={e.cle} e={e} i={i} n={avs.length}/>)}
          <svg className="n-ca-anneau" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="100"/></svg>
          <span className="n-ca-coche" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" pathLength="100"/></svg></span>
          {total > 3 ? <span className="n-ca-plus" data-ca-plus={String(total - 3)}>+{total - 3}</span> : null}
        </span>
        <span className="n-ca-t0">{t0}</span>
        <span className="n-ca-t1 vrm-sensible">{t1}</span>
        <span className="n-ca-t2">{t2}</span>
      </button>
    </div>
  );
}

// La coque : apprend chaque lecture, garde ce qui est nouveau, prépare les photos, le montre UNE fois (une carte à la fois).
// `lirePhotos(entrees)` (posé par l'app) : Promise<{ vinted: lignes | null, sites: { l, v } | null }> — projeté, jamais `select=data`.
export default function CompteAjoute({ qui = '', pret = true, lirePhotos = null }) {
  const [groupe, setGroupe] = React.useState(null);
  const attente = React.useRef([]);
  const memoVive = React.useRef(null);        // la mémoire de la page (si l'appareil ne garde rien : la session seule)
  const minuterie = React.useRef(0);
  const montre = React.useRef(false);
  const lireRef = React.useRef(lirePhotos); lireRef.current = lirePhotos;
  const lancer = React.useCallback(async () => {
    if (montre.current || !attente.current.length) return;
    const g = grouper(attente.current); attente.current = [];
    if (!g.total) return;
    montre.current = true;
    // Les photos : la plus grande connue, chargée avant de paraître (1,5 s au plus ; sinon l'initiale).
    let urls = {};
    try {
      const lu = typeof lireRef.current === 'function' ? await Promise.race([lireRef.current(g.montres), new Promise((r) => setTimeout(() => r(null), PHOTO_MAX_MS))]) : null;
      urls = photosDesComptes(g.montres, lu);
    } catch (_) { urls = {}; }
    const prets = await Promise.race([Promise.all(g.montres.slice(0, 3).map((e) => precharger(urls[e.cle]))), new Promise((r) => setTimeout(() => r(null), PHOTO_MAX_MS))]);
    const montres = g.montres.map((e, i) => ({ ...e, photoUrl: urls[e.cle] || '', photoOk: !!(prets && prets[i]) }));
    setGroupe({ ...g, montres });
  }, []);
  React.useEffect(() => {
    if (!qui || !pret) return undefined;     // pas prêt (exemple, hors ligne, Bienvenue) : rien n'est appris ni montré
    memoVive.current = null;
    const surLecture = ({ source, liste }) => {
      const avant = lireMemo(qui) || memoVive.current || normaliserMemo(null, qui);
      const r = apprendre(avant, source, liste, { qui });
      if (r.change) { memoVive.current = r.memo; ecrireMemo(r.memo); }
      if (!r.nouveaux.length) return;
      for (const e of r.nouveaux) attente.current.push({ ...e, source });
      // Une rafale (plusieurs sources lues coup sur coup) : un instant après, en UNE carte.
      clearTimeout(minuterie.current);
      minuterie.current = setTimeout(lancer, 700);
    };
    const fin = abonnerComptes(surLecture);
    return () => { fin(); clearTimeout(minuterie.current); };
  }, [qui, pret, lancer]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="n-ca-zone" role="status" aria-live="polite" data-compte-ajoute-zone="">
      {groupe ? <CarteCompteAjoute key={groupe.montres.map((e) => e.cle).join(',')} groupe={groupe}
        onFin={() => { montre.current = false; setGroupe(null); setTimeout(lancer, 200); }}/> : null}
    </div>, document.body);
}
