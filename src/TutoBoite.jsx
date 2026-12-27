// ══════════════════════════════════════════════════════════════════════════════
// LE TUTO « RELIER MA BOÎTE » (13 déc., lot tuto-boite) — animé, lu à voix haute, sous-titré
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 13 déc. : « un tuto hyper incroyable avec une voix off, une description … simple, compréhensible,
// pour que tout le monde puisse parfaitement relier sa boîte mail ». Une feuille qui JOUE le parcours de SA
// messagerie (src/tutoBoite.js `chapitresTuto`, les MÊMES étapes et les MÊMES textes que src/RelierMaBoite.jsx) :
// une souris glisse jusqu'à la bonne ligne, touche, l'adresse s'écrit, la case se coche ; la légende reste
// toujours affichée (son coupé, ou aucune bonne voix : le tuto marche pareil, au rythme de la lecture).
//
// ⚠️ La voix : `speechSynthesis` du navigateur (src/voixOff.js), gratuite, locale, aucune clé (§2.9). Pas de
//    bonne voix dans la langue de VRM ⇒ le bouton du son est éteint et le dit ; jamais une voix robotique.
// ⚠️ Le tuto ne lit et n'écrit RIEN (aucune route) : les fenêtres sont DESSINÉES (« exemple »), l'adresse
//    montrée est la sienne (déjà affichée par le parcours), le code d'essai est un exemple.
// ⚠️ Mouvement réduit : chaque scène est posée dans son état final, aucune souris qui glisse.
// ══════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { tr, localeCourante, langueCourante } from './i18n/index.js';
import { Feuille, Bouton, Glyphe } from './natif/index.js';
import { chapitresTuto, texteAParler, dureeChapitre, ANIMATION_MS, TEMPS, tempsDe, frappe } from './tutoBoite.js';
import { voixDisponible, voixPour, dire, taire } from './voixOff.js';
import { NOM_MESSAGERIE } from './relierMaBoite.js';
import { videoTuto } from './tutoVideo.js';   // (26 déc.) le vrai film, quand il existe ; l'animation en repli

const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const CODE_EXEMPLE = '482913';
const ESSAI_EXEMPLE = 'Essai VRM K7P2';

const Souris = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 3l13 9-6 1.4L15.5 20l-2.7 1.2-3.4-6.6L5 18.5z" fill="#F5F5F7" stroke="#0B0B0D" strokeWidth="1.5" strokeLinejoin="round"/></svg>
);
const IcPause = () => <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/></svg>;
const IcLire = () => <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" fill="currentColor"/></svg>;
const IcPrec = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const IcSuiv = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const IcSon = ({ coupe }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/>
    {coupe ? <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>}
  </svg>
);

// ── Une scène : la fenêtre dessinée, et ce que fait la souris à l'instant `ecoule` ─────────────
// `cible` : le nœud vers lequel glisse la souris (data-cible="1"), `appuie` : le toucher en cours.
function Scene({ ch, ecoule, red, adresse, nom }) {
  const t = tempsDe(ecoule, red);
  const effet = t === 'effet';
  if (ch.k === 'idee') {
    return <div className="n-tuto-idee" data-tuto-scene="idee" data-temps={t}>
      <div className="n-tuto-noeud"><span className="n-tuto-noeud-ic"><Glyphe nom="truck" taille={26}/></span><span>{tr('tuto.sc.sources')}</span></div>
      <div className="n-tuto-fil" aria-hidden="true"><i/><i/><i/></div>
      <div className="n-tuto-noeud"><span className="n-tuto-noeud-ic"><Glyphe nom="mail" taille={26}/></span><span>{tr('tuto.sc.taBoite')}</span></div>
      <div className="n-tuto-fil" aria-hidden="true"><i/><i/><i/></div>
      <div className="n-tuto-noeud" data-cible="1"><span className="n-tuto-noeud-ic is-vrm" translate="no">VRM</span><span>{tr('tuto.sc.vrm')}</span></div>
    </div>;
  }
  if (ch.k === 'adresse') {
    const copie = ecoule > TEMPS.effet + 250 || red;
    return <div className="n-tuto-carte-adresse" data-tuto-scene="adresse" data-temps={t}>
      <p className="n-tuto-adresse" translate="no">{adresse || tr('relier.sc.tonAdresse')}</p>
      <span className="n-tuto-btn" data-cible="1" data-appuie={t === 'touche' ? '1' : undefined}>
        <Glyphe nom={copie ? 'check' : 'copy'} taille={18}/>{copie ? tr('relier.copie') : tr('relier.copierAdresse')}</span>
    </div>;
  }
  if (ch.k === 'essai') {
    const objet = frappe(ESSAI_EXEMPLE, ecoule, red);
    const fini = red || objet.length === ESSAI_EXEMPLE.length;
    const envoye = red || ecoule > TEMPS.effet + ESSAI_EXEMPLE.length * 45 + 900;
    return <div className="n-tuto-fen" data-tuto-scene="essai" data-temps={t}>
      <div className="n-tuto-fen-barre"><i/><i/><i/><span>{tr('relier.sc.exemple', { nom })}</span></div>
      <div className="n-tuto-fen-corps n-tuto-compose">
        <p className="n-tuto-ligne"><span>{tr('tuto.sc.a')}</span><b translate="no">{adresse || tr('relier.sc.tonAdresse')}</b></p>
        <p className="n-tuto-ligne" data-cible={!fini ? '1' : undefined}><span>{tr('tuto.sc.objet')}</span><b translate="no">{objet}{!fini && effet ? <i className="n-tuto-curseur"/> : null}</b></p>
        <span className="n-tuto-btn is-envoi" data-cible={fini ? '1' : undefined} data-appuie={fini && !envoye && ecoule > TEMPS.effet + ESSAI_EXEMPLE.length * 45 + 500 ? '1' : undefined}>
          <Glyphe nom="send" taille={18}/>{tr('tuto.sc.envoyer')}</span>
        {envoye ? <p className="n-tuto-recu"><Glyphe nom="check" taille={18}/>{tr('relier.recu.titre')}</p> : null}
      </div>
    </div>;
  }
  if (ch.k === 'fin') {
    return <div className="n-tuto-fin" data-tuto-scene="fin"><span className="n-tuto-fin-rond"><Glyphe nom="check" taille={40}/></span></div>;
  }
  // Une étape de messagerie : la fenêtre dessinée (les mêmes scènes que le parcours), jouée.
  const s = ch.scene || {};
  const items = s.items || [];
  let corps = null;
  if (s.k === 'menu') {
    corps = <ul className="n-tuto-menu">{items.map((k, i) => <li key={k} data-cible={i === s.surligne ? '1' : undefined} data-surligne={i === s.surligne && effet ? '1' : undefined}
      data-appuie={i === s.surligne && t === 'touche' ? '1' : undefined}>{tr(k)}</li>)}</ul>;
  } else if (s.k === 'champ' || s.k === 'regle' || s.k === 'code') {
    const texte = s.k === 'champ' ? (s.mot || adresse || tr('relier.sc.tonAdresse')) : s.k === 'regle' ? (s.mot || 'vinted') : CODE_EXEMPLE;
    const tape = frappe(texte, ecoule, red);
    const fini = red || tape.length === texte.length;
    const surBouton = fini && ecoule > TEMPS.effet + texte.length * 45 + 350;
    const appuie = surBouton && ecoule > TEMPS.effet + texte.length * 45 + 1000;
    const saisie = s.k === 'code'
      ? <div className="n-tuto-cases" data-cible={!surBouton ? '1' : undefined} data-surligne={effet ? '1' : undefined}>{[0, 1, 2, 3, 4, 5].map((k) => <i key={k}>{tape[k] || ''}</i>)}</div>
      : <div className="n-tuto-saisie" data-cible={!surBouton ? '1' : undefined} data-surligne={effet ? '1' : undefined} translate="no">{tape}{effet && !fini ? <i className="n-tuto-curseur"/> : null}</div>;
    corps = <div className="n-tuto-champ">
      {s.k === 'regle' ? <div className="n-tuto-regle"><span>{tr(items[0])}</span><span className="n-tuto-choix">{tr(items[1])}</span></div> : <p className="n-tuto-lib">{tr(items[0])}</p>}
      {saisie}
      {s.k !== 'regle' ? <span className="n-tuto-btn" data-cible={surBouton ? '1' : undefined} data-appuie={appuie && !red ? '1' : undefined}>{tr(items[1])}</span> : null}
    </div>;
  } else if (s.k === 'coche') {
    const choix = s.sansBouton ? items : items.slice(0, -1);   // (26 déc.) « Désactiver le transfert » : on laisse le choix, on n'enregistre rien
    const surBouton = !s.sansBouton && ecoule > TEMPS.effet + 900;
    corps = <div className="n-tuto-champ"><ul className="n-tuto-coches">{choix.map((k, i) => <li key={k} data-cible={i === s.surligne && !surBouton ? '1' : undefined}
      data-coche={i === s.surligne && effet ? '1' : '0'} data-appuie={i === s.surligne && t === 'touche' ? '1' : undefined}><span className="n-tuto-radio"/>{tr(k)}</li>)}</ul>
      {s.sansBouton ? null : <span className="n-tuto-btn" data-cible={surBouton ? '1' : undefined} data-appuie={!red && ecoule > TEMPS.effet + 1600 ? '1' : undefined}>{tr(items[items.length - 1])}</span>}</div>;
  }
  return <div className="n-tuto-fen" data-tuto-scene={s.k} data-temps={t}>
    <div className="n-tuto-fen-barre"><i/><i/><i/><span>{tr('relier.sc.exemple', { nom })}</span></div>
    <div className="n-tuto-fen-corps">{corps}</div>
  </div>;
}

// La durée minimale de l'animation d'un chapitre (une adresse longue se frappe plus longtemps).
function animationDe(ch, adresse) {
  const s = ch.scene || {};
  const n = ch.k === 'essai' ? ESSAI_EXEMPLE.length : s.k === 'champ' ? (s.mot || adresse || '').length || 16 : s.k === 'regle' ? (s.mot || 'vinted').length : s.k === 'code' ? 6 : 0;
  return Math.max(ANIMATION_MS, TEMPS.effet + n * 45 + 1600);
}

// ══ LA FEUILLE ════════════════════════════════════════════════════════════════
export default function TutoBoite({ ouverte, onFermer, messagerie = '', adresse = '', depart = 0 }) {
  const chapitres = useMemo(() => chapitresTuto(messagerie), [messagerie]);
  const nom = NOM_MESSAGERIE[messagerie] || tr('relier.taMessagerie');
  const red = useMemo(() => reduit(), []);
  const [i, setI] = useState(0);
  const [lecture, setLecture] = useState(true);
  const [ecoule, setEcoule] = useState(0);
  const [voix, setVoix] = useState(() => voixPour(localeCourante()));
  const [son, setSon] = useState(true);
  const [voixFinie, setVoixFinie] = useState(false);
  // Le film de Julien, s'il existe pour cette messagerie : il remplace l'animation ; illisible ici ⇒ l'animation reprend sa place.
  const [filmKo, setFilmKo] = useState(false);
  const film = filmKo ? null : videoTuto(messagerie, langueCourante());
  const ch = chapitres[Math.min(i, chapitres.length - 1)];
  const dernier = i >= chapitres.length - 1;

  // À chaque ouverture : on repart du chapitre demandé, en lecture.
  useEffect(() => { if (ouverte) { setI(Math.max(0, Math.min(depart, chapitres.length - 1))); setEcoule(0); setLecture(true); } else taire(); }, [ouverte, depart, chapitres.length]);
  useEffect(() => () => taire(), []);
  // Les voix arrivent après le chargement (Chrome) : on écoute `voiceschanged`.
  useEffect(() => {
    if (!voixDisponible()) return undefined;
    const maj = () => setVoix(voixPour(localeCourante()));
    try { window.speechSynthesis.addEventListener('voiceschanged', maj); } catch (_) { /* rien */ }
    maj();
    return () => { try { window.speechSynthesis.removeEventListener('voiceschanged', maj); } catch (_) { /* rien */ } };
  }, []);
  const parle = !!(voix && son && !film);

  const titre = tr(ch.cle + '.titre', { nom });
  const phrase = tr(ch.cle + '.phrase', { nom });
  const aDire = useMemo(() => texteAParler(`${titre}. ${phrase}`, { roue: tr('tuto.roue'), puis: tr('tuto.puis') }), [titre, phrase]);

  // Le temps qui passe (50 ms), seulement en lecture et feuille ouverte (jamais sous le film).
  useEffect(() => {
    if (!ouverte || !lecture || film) return undefined;
    const ici = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());
    let avant = ici();
    const h = setInterval(() => { const n = ici(); setEcoule((e) => e + (n - avant)); avant = n; }, 50);
    return () => clearInterval(h);
  }, [ouverte, lecture, i, !!film]);   // eslint-disable-line react-hooks/exhaustive-deps

  // La voix : dite au début de chaque chapitre (et à la reprise) ; coupée en pause, au son coupé, à la fermeture.
  useEffect(() => {
    setVoixFinie(!parle);
    if (!ouverte || !lecture || !parle) { taire(); return undefined; }
    const couper = dire(aDire, { voix, locale: localeCourante(), onFin: () => setVoixFinie(true) });
    return couper;
  }, [ouverte, lecture, parle, aDire, voix, i]);

  // Le chapitre suivant : quand la voix a fini ET l'animation est jouée ; sans voix, au temps de lecture.
  const anim = animationDe(ch, adresse);
  useEffect(() => {
    if (!ouverte || !lecture || dernier) return;
    const pret = parle ? (voixFinie && ecoule >= anim + 700) : ecoule >= Math.max(anim + 900, dureeChapitre(`${titre} ${phrase}`));
    if (pret) { setI((x) => x + 1); setEcoule(0); }
  }, [ouverte, lecture, dernier, parle, voixFinie, ecoule, anim, titre, phrase]);

  const aller = useCallback((k) => { setI(Math.max(0, Math.min(chapitres.length - 1, k))); setEcoule(0); setLecture(true); }, [chapitres.length]);
  const revoir = () => aller(0);

  // La souris : elle glisse vers la cible du moment (mesurée dans la scène), touche, puis reste posée.
  const scene = useRef(null);
  const [souris, setSouris] = useState(null);
  const t = tempsDe(ecoule, red);
  useLayoutEffect(() => {
    const z = scene.current;
    const poser = (n) => setSouris((s) => (s === n || (s && n && s.x === n.x && s.y === n.y && s.cache === n.cache && s.appuie === n.appuie) ? s : n));
    if (!z || red) { poser(null); return; }
    const rz = z.getBoundingClientRect();
    const c = z.querySelector('[data-cible="1"]');
    const appuie = !!z.querySelector('[data-appuie="1"]');
    // Sans cible (la fin) : pas de souris ; au début, elle entre par le coin bas droit.
    if (t === 'debut' || t === 'arrive' || !c) { poser({ x: Math.round(rz.width - 34), y: Math.round(rz.height - 30), cache: t === 'debut' || !c, appuie: false }); return; }
    const rc = c.getBoundingClientRect();
    poser({ x: Math.round(rc.left - rz.left + Math.min(rc.width * 0.72, rc.width - 18)), y: Math.round(rc.top - rz.top + rc.height * 0.55), cache: false, appuie });
  });

  const pied = <div className="n-tuto-pied">
    {dernier
      ? <Bouton variante="plein" large onClick={onFermer} attrs={{ 'data-tuto-commencer': '' }}>{tr('tuto.commencer')}</Bouton>
      : <Bouton variante="texte" onClick={onFermer} attrs={{ 'data-tuto-passer': '' }}>{tr('tuto.passer')}</Bouton>}
  </div>;

  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('tuto.titre', { nom })} detente="pleine" pied={pied} className="n-tuto-feuille"
      attrs={{ 'data-tuto-boite': messagerie || 'inconnue', 'data-tuto-chapitre': ch.id, 'data-tuto-lecture': lecture ? '1' : '0', 'data-tuto-voix': voix ? (son ? 'on' : 'off') : 'aucune' }}>
      {film ? <video className="n-tuto-film" data-tuto-film="" controls playsInline preload="metadata" poster={film.affiche} src={film.src} onError={() => setFilmKo(true)} style={{ display: 'block', width: '100%', borderRadius: 8, background: '#000' }}>
        {film.pistes.map((p) => <track key={p.langue} kind="subtitles" srcLang={p.langue} label={p.nom} src={p.src} default={p.defaut || undefined}/>)}
      </video> : <div className="n-tuto">
        <div className="n-tuto-progres" role="progressbar" aria-valuemin={1} aria-valuemax={chapitres.length} aria-valuenow={i + 1} aria-label={tr('relier.etape', { n: i + 1, total: chapitres.length })}>
          {chapitres.map((c, k) => <button key={c.id} type="button" className="n-tuto-seg" data-fait={k < i ? '1' : k === i ? 'en-cours' : '0'} onClick={() => aller(k)}
            aria-label={tr('relier.etape', { n: k + 1, total: chapitres.length })}>
            <i style={k === i ? { width: `${dernier ? 100 : Math.min(100, Math.round((ecoule / Math.max(anim + 700, dureeChapitre(`${titre} ${phrase}`))) * 100))}%` } : undefined}/></button>)}
        </div>
        <div className="n-tuto-scene" ref={scene} data-reduit={red ? '1' : undefined} aria-hidden="true">
          <Scene ch={ch} ecoule={ecoule} red={red} adresse={adresse} nom={nom}/>
          {souris ? <span className="n-tuto-souris" data-cache={souris.cache ? '1' : undefined} data-appuie={souris.appuie ? '1' : undefined} style={{ transform: `translate(${souris.x}px, ${souris.y}px)` }}><Souris/></span> : null}
          {!lecture && !dernier ? <span className="n-tuto-voile"><IcLire/></span> : null}
        </div>
        <div className="n-tuto-legende" aria-live="polite" data-tuto-legende="">
          <h3 className="n-tuto-titre">{titre}</h3>
          <p className="n-tuto-phrase">{phrase}</p>
        </div>
        <div className="n-tuto-commandes">
          <button type="button" className="n-tuto-rond" onClick={() => aller(i - 1)} disabled={i === 0} aria-label={tr('tuto.precedent')} data-tuto-precedent=""><IcPrec/></button>
          {dernier
            ? <button type="button" className="n-tuto-rond is-grand" onClick={revoir} aria-label={tr('tuto.revoir')} data-tuto-revoir=""><Glyphe nom="revoir" taille={24}/></button>
            : <button type="button" className="n-tuto-rond is-grand" onClick={() => setLecture((l) => !l)} aria-label={tr(lecture ? 'tuto.pause' : 'tuto.lire')} aria-pressed={!lecture} data-tuto-lire="">{lecture ? <IcPause/> : <IcLire/>}</button>}
          <button type="button" className="n-tuto-rond" onClick={() => aller(i + 1)} disabled={dernier} aria-label={tr('tuto.suivant')} data-tuto-suivant=""><IcSuiv/></button>
          <button type="button" className="n-tuto-rond is-son" onClick={() => voix && setSon((x) => !x)} disabled={!voix} aria-pressed={!!voix && son}
            aria-label={!voix ? tr('tuto.sansVoix') : tr(son ? 'tuto.couperSon' : 'tuto.mettreSon')} title={!voix ? tr('tuto.sansVoix') : undefined} data-tuto-son={voix ? (son ? 'on' : 'off') : 'aucune'}><IcSon coupe={!voix || !son}/></button>
        </div>
        {!voix ? <p className="n-tuto-note" data-tuto-sans-voix="">{tr('tuto.sansVoixCourt')}</p> : null}
      </div>}
    </Feuille>
  );
}
