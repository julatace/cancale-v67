// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN « COMMUNAUTÉ » — la carte des revendeurs VRM (migration 018)
//  Demande de Julien (20 octobre) : une carte où chacun peut mettre son
//  emplacement, pour échanger avec ceux de sa ville. Ce que l'écran garantit,
//  et ce que la BASE garantit derrière lui (supabase/migrations/018-communaute.sql) :
//   • opt-in : invisible tant qu'on n'a pas choisi sa ville ; « Me retirer »
//     supprime la ligne, en un geste ;
//   • jamais une position exacte : une VILLE choisie par la personne, arrondie
//     à ~5 km ; « me localiser » PROPOSE la ville la plus proche, on confirme ;
//   • des autres : un pseudo, une ville — jamais un email ni un compte Vinted ;
//   • messages entre personnes visibles, texte brut (React l'échappe : aucun
//     lien n'est rendu), Bloquer et Signaler dans chaque fil ;
//   • trois états partout : chargement · pas su · lu — et « pas encore activée
//     sur ta base » tant que la 018 n'est pas appliquée (jamais « personne »).
//  Migration 019 : un pseudo DISCORD facultatif sur sa présence (montré aux
//  membres visibles), et un CLASSEMENT opt-in (jour · semaine · mois · année)
//  du NOMBRE de ventes Vinted — compté par la base, jamais un montant.
//  Migration 020 : des GROUPES à code (un accompagnement) — la carte et le
//  classement peuvent n'afficher que les membres d'un groupe.
//  Migration 025 (5 nov., PAS APPLIQUÉE) : l'onglet « Groupes » — les groupes
//  d'accompagnement « comme Skool » (src/communaute/Accompagnement.jsx) : demande,
//  validation par le créateur, partage choisi par le membre (rien par défaut).
//  La carte : MapLibre (vectoriel), chargée à l'ouverture de l'écran (jamais
//  au démarrage), fond OpenFreeMap sobre (positron / dark), sans clé d'API.
//  Injoignable ⇒ la même communauté en liste.
// ════════════════════════════════════════════════════════════════════════════
import {avatarProfilPermis,initialesProfil} from './avatarDiscord.js';
import { DISCORD_ERREURS } from './discordErreurs.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { montrerIle, dureeIle } from '../natif/ile.js';
import Accompagnement from './Accompagnement.jsx';
// (1er déc.) Les groupes « pro » (051) : l'ancien parcours (025) reste le repli tant que la 051 manque.
import GroupesPro from './GroupesPro.jsx';
import Pourquoi from '../composants/PourquoiReplie.jsx';
import { lienFormateurLu } from './formateur.js';
import { codeDuLien } from './accompagnement.js';
import { cellules, resume, grouperParPixels, quandCourt, distanceKm, RAYON_PRES_KM } from './regles.js';
// (18 déc.) Le coucou de la carte (047, jamais appliquée) est remplacé par « Veux-tu m'ajouter sur Discord ? » (066).
import Palmares, { ChoixCritere } from './Palmares.jsx';
import { BoutonDemandeDiscord, CarteDemandesDiscord, FeuillePersonneDiscord, demandesDiscordLues } from './DemandeDiscord.jsx';
import { tr } from '../i18n/index.js';
import './communaute.css';
import './communaute-studio.css';   // (2 déc.) les règles du Studio pour cet écran, hors du démarrage
// (5 nov., chantier G, revue 1.10) Les pannes de la carte, du classement et d'un fil : `EtatPanne`.
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { chargerMaplibre, poserFond, webglDispo, mouvementReduit } from '../fondCarte.js';

// Le fond : OpenFreeMap (positron / dark), dessiné par MapLibre, chargé
// seulement à l'ouverture de la carte (src/fondCarte.js). Plus de Leaflet.

const ENDPOINT = '/api/compte?mode=communaute';
// (11 déc., bugs-ordi) Le « pas su » de la carte, court et traduit (16 mots en dur avant).
const pasSu = () => tr('cmc.pasSu');

function useApi(headers) {
  return useCallback(async (corps) => {
    try {
      const r = await fetch(ENDPOINT, corps
        ? { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }
        : { headers: headers(), cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (!j || typeof j !== 'object') return { ok: false, erreur: 'pas-su', message: pasSu() };
      return { ...j, status: r.status };
    } catch (_) { return { ok: false, erreur: 'pas-su', message: pasSu() }; }
  }, [headers]);
}

// ── LES AVATARS (main : Discord vérifié, ou photo partagée signée) ─────────
function AvatarProfil({profil,grand=false}) {
  const url=avatarProfilPermis(profil?.avatar)?profil.avatar:'';
  const [rate,setRate]=useState('');
  return <span className={'vrm-cm-avatar'+(grand?' grand':'')} aria-hidden="true">{initialesProfil(profil)}{url&&rate!==url&&<img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setRate(url)}/>}</span>;
}

// ── LA CARTE (MapLibre, vectorielle) ─────────────────────────────────────────
// Fond OpenFreeMap sobre (src/fondCarte.js : « positron » clair, « dark »
// sombre, noms en français) ; il ne dessine pas ⇒ la liste. Ni rotation ni
// inclinaison (une carte de villes, pas un globe à manipuler) ; zoom fluide ;
// épingles = de vrais boutons HTML de 44 px, regroupées au zoom courant ; la
// sienne en accent. Mouvement réduit ⇒ aucun vol.
// ⚠️ L'épingle est DANS un porteur : MapLibre place le marqueur par un
// `transform` en ligne ; une transition ou un `position` posé sur l'élément
// marqueur lui-même ferait traîner ou décaler les épingles quand on déplace la
// carte. Le porteur bouge, le bouton (taille, survol, pouls) vit dedans.
const CENTRE_FRANCE = [2.4, 46.6];
// (29 oct.) Julien : « la carte est en sombre quand on met le mode sombre de
// l'appli, je veux que ça ne change pas la couleur de la carte ». Le fond reste
// le style CLAIR (positron) quel que soit le thème ; le reste de l'écran suit
// le mode sombre.
const CARTE_TOUJOURS_CLAIRE = true;
const FOND_ATTENTE = { clair: '#F2F2F7', sombre: '#000000' }; // le fond des styles : pas d'éclair au chargement
function Carte({ cells, moi, sombre, onCellules, onEchec }) {
  const boite = useRef(null), carte = useRef(null), ml = useRef(null), marqueurs = useRef([]), attrib = useRef(null);
  const [pret, setPret] = useState(false), [fond, setFond] = useState('charge');
  const reduit = useMemo(() => mouvementReduit(), []);
  // 1. La carte (une fois) — chargée à l'ouverture de l'écran, jamais avant.
  useEffect(() => {
    let vivant = true;
    if (!webglDispo()) { onEchec(); return () => { vivant = false; }; }
    chargerMaplibre().then((lib) => {
      if (!vivant || !boite.current || carte.current) return;
      ml.current = lib;
      const centre = moi ? [Number(moi.lon), Number(moi.lat)] : CENTRE_FRANCE;
      const m = new lib.Map({
        container: boite.current,
        style: { version: 8, sources: {}, layers: [{ id: 'vrm-fond', type: 'background', paint: { 'background-color': sombre ? FOND_ATTENTE.sombre : FOND_ATTENTE.clair } }] },
        center: centre, zoom: moi ? 8 : 4.3, minZoom: 1.5, maxZoom: 11.5,
        dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0,
        attributionControl: false, renderWorldCopies: true, fadeDuration: reduit ? 0 : 200,
      });
      m.touchZoomRotate.disableRotation();
      if (m.keyboard && m.keyboard.disableRotation) m.keyboard.disableRotation();
      carte.current = m;
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => m.resize()); ro.observe(boite.current); m._vrmRo = ro; }
      m.once('load', () => { if (vivant) setPret(true); });
    }).catch(() => { if (vivant) onEchec(); });
    return () => {
      vivant = false;
      for (const k of marqueurs.current) k.remove();
      marqueurs.current = [];
      if (carte.current) { if (carte.current._vrmRo) carte.current._vrmRo.disconnect(); carte.current.remove(); carte.current = null; }
    };
  }, []);
  // 2. Le fond suit le thème ; il ne dessine pas ⇒ la liste. L'attribution
  //    exigée : celle des sources, complétée de ce qui manquerait (jamais deux
  //    fois), posée dès que la carte dessine (première tuile arrivée, sans
  //    attendre les autres). Écran étroit (≤ 640 px, règle de MapLibre) :
  //    VISIBLE à l'ouverture, repliée en « i » au premier glisser de la carte —
  //    on garde ce comportement (la licence veut la mention vue) ; dépliée
  //    ailleurs.
  useEffect(() => {
    if (!pret) return undefined;
    let annule = false;
    setFond('charge');
    const m = carte.current, lib = ml.current;
    poserFond(m, { sombre, annule: () => annule || !carte.current }).then(({ id, attribution }) => {
      if (annule || !carte.current) return;
      if (attrib.current) { m.removeControl(attrib.current); attrib.current = null; }
      attrib.current = new lib.AttributionControl(attribution ? { customAttribution: attribution } : {});
      m.addControl(attrib.current, 'bottom-right');
      setFond(id);
    }).catch((e) => { if (!annule && String(e && e.message) !== 'annule') onEchec(); });
    return () => { annule = true; };
  }, [pret, sombre]);
  // 3. Les épingles : regroupées au zoom courant (le nombre de personnes dedans).
  useEffect(() => {
    if (!pret) return undefined;
    const m = carte.current, lib = ml.current;
    const dessiner = () => {
      for (const k of marqueurs.current) k.remove();
      marqueurs.current = [];
      const groupes = grouperParPixels(cells, (c) => m.project([c.lon, c.lat]));
      for (const g of groupes) {
        const porteur = document.createElement('div');
        porteur.className = 'vrm-cm-porteur';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vrm-cm-pin' + (g.moi ? ' moi' : '') + (g.pres ? ' pres' : '') + (g.cells.length > 1 ? ' groupe' : '');
        // Seul un NOMBRE entre dans l'épingle : jamais un texte saisi.
        b.textContent = String(g.n);
        b.setAttribute('data-cm-pin', String(g.n));
        b.setAttribute('aria-label', `${g.n} revendeur${g.n > 1 ? 's' : ''}`);
        if (g.n === 1) {
          // Une seule personne : ses initiales, et son avatar s'il est PERMIS
          // (Discord vérifié, ou photo partagée signée par le serveur — jamais
          // une adresse libre). Une image qui ne charge pas disparaît.
          const p = (g.cells.flatMap((c) => c.personnes)[0]) || {};
          b.textContent = initialesProfil(p); b.classList.add('profil');
          b.setAttribute('aria-label', String(p.pseudo || 'Revendeur') + ' · ' + String(p.ville || ''));
          if (avatarProfilPermis(p.avatar)) { const img = document.createElement('img'); img.src = p.avatar; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.addEventListener('error', () => img.remove(), { once: true }); b.append(img); }
        }
        b.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (g.cells.length > 1 && m.getZoom() < 10.5) {
            const lons = g.cells.map((c) => c.lon), lats = g.cells.map((c) => c.lat);
            m.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 80, maxZoom: 10.5, duration: reduit ? 0 : 700 });
          } else onCellules(g.cells);
        });
        porteur.append(b);
        marqueurs.current.push(new lib.Marker({ element: porteur, anchor: 'center', subpixelPositioning: true }).setLngLat([g.lon, g.lat]).addTo(m));
      }
    };
    dessiner();
    m.on('zoomend', dessiner);
    return () => { m.off('zoomend', dessiner); };
  }, [pret, cells]);
  // 4. Sa ville choisie ⇒ la carte y va (vol doux ; mouvement réduit ⇒ saut).
  const recentrer = useCallback(() => {
    const m = carte.current; if (!m || !moi) return;
    const cible = { center: [Number(moi.lon), Number(moi.lat)], zoom: Math.max(m.getZoom(), 8) };
    if (reduit) m.jumpTo(cible); else m.flyTo({ ...cible, speed: 1.4, curve: 1.42 });
  }, [moi && moi.lat, moi && moi.lon, reduit]);
  useEffect(() => { if (pret && moi) recentrer(); }, [pret, moi && moi.lat, moi && moi.lon]);
  const zoom = (d) => { const m = carte.current; if (m) { if (d > 0) m.zoomIn({ duration: reduit ? 0 : 250 }); else m.zoomOut({ duration: reduit ? 0 : 250 }); } };
  return <div className="vrm-cm-carte" data-cm-carte={pret ? 'prete' : 'charge'} data-cm-fond={fond} role="region" aria-label={tr('td.carteCommunaute')}>
    <div className="vrm-cm-carte-fond" ref={boite} />
    {!pret && <p className="vrm-cm-carte-attente">{tr('l13.cm.chargementCarte')}</p>}
    {pret && <div className="vrm-cm-ctrl" role="group" aria-label={tr('td.zoomCarte')}>
      <button type="button" onClick={() => zoom(1)} aria-label={tr('td.zoomer')} data-cm-zoom="plus">+</button>
      <button type="button" onClick={() => zoom(-1)} aria-label={tr('td.dezoomer')} data-cm-zoom="moins">−</button>
    </div>}
    {pret && moi && <button type="button" className="vrm-cm-recentrer" onClick={recentrer} data-cm-recentrer aria-label={tr('l13.cm.recentrer', { ville: moi.ville || tr('l13.cm.maVilleMin') })}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
      <span>{tr('l13.cm.maVille')}</span>
    </button>}
  </div>;
}

// ── REJOINDRE / CHANGER DE VILLE ─────────────────────────────────────────────
// Repli : si le serveur ne joint aucune source de villes, le navigateur
// interroge lui-même la Base Adresse Nationale (communes de France, CORS
// ouvert). Seul un NOM tapé part, jamais une position.
const arr05 = (x) => Math.round(Number(x) * 20) / 20;
async function villesDirectes(q) {
  try {
    const r = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(q)}&type=municipality&autocomplete=1&limit=6`);
    if (!r.ok) return null;
    const j = await r.json();
    return (Array.isArray(j.features) ? j.features : []).map((f) => {
      const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
      return { nom: p.city || p.name, pays: 'FR', region: String(p.context || '').split(',').slice(1).map((x) => x.trim()).join(', '), lat: arr05(c[1]), lon: arr05(c[0]) };
    }).filter((v) => v.nom && Number.isFinite(v.lat) && Number.isFinite(v.lon));
  } catch (_) { return null; }
}
function Rejoindre({ api, moi, prenom, discordCompte = '', onFait, onAnnuler, FermeAuRetour }) {
  const [pseudo, setPseudo] = useState(moi ? moi.pseudo : (prenom || ''));
  const [q, setQ] = useState(moi ? moi.ville : '');
  const [villes, setVilles] = useState(null), [choix, setChoix] = useState(null);
  const [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false);
  const seqVille = useRef(0);
  const chercher = async (e, discret) => {
    e && e.preventDefault(); if (!discret) setMsg(''); setChoix(null);
    const t = q.trim();
    if (t.length < 2) { if (!discret) setMsg(tr('l13.cm.deuxLettres')); return; }
    const n = ++seqVille.current;
    setCherche(true);
    let r = await api({ action: 'ville', q: t });
    if (!r.ok) { const d = await villesDirectes(t); if (d) r = { ok: true, villes: d }; }
    if (n !== seqVille.current) return;
    setCherche(false);
    if (!r.ok) { setVilles(null); setMsg(r.message || pasSu()); return; }
    setMsg('');
    setVilles(r.villes); if (!r.villes.length) setMsg(tr('l13.cm.aucuneVille'));
  };
  // Les villes se proposent pendant la frappe (après une courte pause).
  const [cherche, setCherche] = useState(false);
  useEffect(() => {
    if (choix && choix.nom === q) return undefined;
    if (q.trim().length < 2) { setVilles(null); return undefined; }
    const id = setTimeout(() => chercher(null, true), 350);
    return () => clearTimeout(id);
  }, [q]);
  const localiser = () => {
    setMsg('');
    if (!navigator.geolocation) { setMsg(tr('l13.cm.pasGeoloc')); return; }
    setOccupe(true);
    navigator.geolocation.getCurrentPosition(async (p) => {
      // La position ne sert qu'à PROPOSER une ville ; elle n'est jamais enregistrée.
      const r = await api({ action: 'ville', lat: p.coords.latitude, lon: p.coords.longitude });
      setOccupe(false);
      if (!r.ok || !r.villes.length) { setMsg(r.message || tr('l13.cm.pasVilleIci')); return; }
      setVilles(r.villes); setChoix(r.villes[0]); setQ(r.villes[0].nom);
    }, () => { setOccupe(false); setMsg(tr('l13.cm.geolocRefusee')); }, { timeout: 10000, maximumAge: 600000 });
  };
  const valider = async () => {
    if (!choix) { setMsg(tr('l13.cm.choisisVilleListe')); return; }
    setOccupe(true); setMsg('');
    const r = await api({ action: 'rejoindre', pseudo, ville: choix.nom, pays: choix.pays, lat: choix.lat, lon: choix.lon });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait();
  };
  return <div className="vrm-cm-voile" onClick={(e) => { if (e.target === e.currentTarget && !occupe) onAnnuler(); }}>
    <FermeAuRetour fermer={onAnnuler} />
    <div className="vrm-cm-feuille" role="dialog" aria-modal="true" aria-label={tr('td.apparaitreCarte')} data-cm-rejoindre>
      <div className="vrm-cm-feuille-tete"><h3>{moi ? tr('l13.cm.changerPresence') : tr('l13.cm.apparaitre')}</h3><button type="button" className="vrm-cm-x" onClick={onAnnuler} aria-label={tr('fd.fermer')}>×</button></div>
      <div className="vrm-cm-note">{tr('l13.cm.visible')} <b>{tr('l13.cm.pseudoVille')}</b> {tr('l13.cm.a5km')} <Pourquoi>{tr('l13.cm.jamaisAdresse')}</Pourquoi></div>
      <label className="vrm-cm-champ"><span>{tr('l13.cm.tonPseudo')}</span>
        <input value={pseudo} maxLength={30} onChange={(e) => setPseudo(e.target.value)} placeholder={tr('td.nomRevendeur')} data-cm-pseudo /></label>
      {(() => { const dd = (moi && moi.discord) || discordCompte; return dd && pseudo !== dd && <button type="button" className="vrm-cm-lien" onClick={() => setPseudo(dd)} data-cm-pseudo-discord>{tr('l13.cm.prendreDiscord', { nom: dd })}</button>; })()}
      <form className="vrm-cm-ville" onSubmit={chercher}>
        <label className="vrm-cm-champ"><span>{tr('l13.cm.taVille')}</span>
          <input value={q} maxLength={80} autoComplete="off" onChange={(e) => { setQ(e.target.value); setChoix(null); }} placeholder={tr('td.commenceTaperLyonNantes')} data-cm-ville-q /></label>
        {cherche && <p className="vrm-cm-note" role="status" data-cm-ville-cherche>{tr('l13.cm.recherche')}</p>}
        <div className="vrm-cm-ligne-boutons">
          <button type="submit" disabled={occupe} data-cm-chercher>{tr('l13.cm.chercher')}</button>
          <button type="button" onClick={localiser} disabled={occupe} data-cm-localiser>{tr('l13.cm.localiser')}</button>
        </div>
      </form>
      {villes && villes.length > 0 && <ul className="vrm-cm-villes" role="listbox" aria-label={tr('td.villesTrouvees')}>
        {villes.map((v, i) => { const pris = choix && choix.nom === v.nom && choix.lat === v.lat && choix.lon === v.lon;
          return <li key={i}><button type="button" role="option" aria-selected={!!pris} className={pris ? 'pris' : ''} onClick={() => { setChoix(v); setQ(v.nom); }} data-cm-ville-choix={v.nom}>
            <b>{v.nom}</b><span>{[v.region, v.pays].filter(Boolean).join(' · ')}</span></button></li>; })}
      </ul>}
      {msg && <p className="vrm-cm-msg" role="alert">{msg}</p>}
      <button type="button" className="vrm-cm-primaire" disabled={occupe || !choix} onClick={valider} data-cm-valider>
        {occupe ? tr('l13.cm.instant') : choix ? tr('l13.cm.apparaitreA', { ville: choix.nom }) : tr('l13.cm.choisisVille')}</button>
    </div>
  </div>;
}

// (17 nov.) Le fil de conversation de la carte est RETIRÉ : plus aucun message dans
// VRM (Julien : « se faire coucou, mais pas échanger des messages dans mon app, mais
// sur Discord »). L'historique reste en base (018), l'app ne le montre plus.

// ── LES PERSONNES D'UN ENDROIT ───────────────────────────────────────────────
function Personnes({ cells, moi, dd, onDemander, onPlus, onFerme, FermeAuRetour }) {
  const personnes = cells.flatMap((c) => c.personnes);
  const villes = [...new Set(personnes.map((p) => p.ville))];
  return <div className="vrm-cm-voile" onClick={(e) => { if (e.target === e.currentTarget) onFerme(); }}>
    <FermeAuRetour fermer={onFerme} />
    <div className="vrm-cm-feuille" role="dialog" aria-modal="true" aria-label={tr('l13.cm.revendeursA', { villes: villes.join(', ') })} data-cm-personnes={personnes.length}>
      <div className="vrm-cm-feuille-tete"><h3>{villes.join(' · ')}</h3><button type="button" className="vrm-cm-x" onClick={onFerme} aria-label={tr('fd.fermer')}>×</button></div>
      <p className="vrm-cm-note">{tr('l13.cm.revendeursIci', { n: personnes.length })}</p>
      <ul className="vrm-cm-liste">{personnes.map((p) => <li key={p.pid} data-cm-personne={p.pid} className="vrm-dd-rangee">
        <div><b>{p.pseudo}</b>{p.moi && <span className="vrm-cm-badge"> {tr('l13.cm.toi')}</span>}{p.premier && <span className="vrm-cm-badge" data-cm-premier> {tr('l13.cm.premierDe', { ville: p.ville })}</span>}<small>{p.ville}</small></div>
        {!p.moi && <div className="vrm-cm-ligne-boutons">
          {moi ? <BoutonDemandeDiscord p={p} dd={dd} onDemander={onDemander} onPlus={onPlus} /> : <small className="vrm-cm-note">{tr('dd.metsToi')}</small>}
        </div>}
      </li>)}</ul>
    </div>
  </div>;
}

// ── L'ÉCRAN ──────────────────────────────────────────────────────────────────
export default function Communaute({ headers, sombre = false, prenom = '', FermeAuRetour, aide = null }) {
  const api = useApi(headers);
  const [etat, setEtat] = useState('charge');          // charge · pas-su · non-installe · abonnement · lu
  const [msgEtat, setMsgEtat] = useState('');
  const [carte, setCarte] = useState(null);
  // (18 déc.) Les demandes « Veux-tu m'ajouter sur Discord ? » (066) : undefined en cours · 'non-installe' · 'pas-su' · lu.
  const [dd, setDd] = useState(undefined), [ddPlus, setDdPlus] = useState(null);
  const [discordPret, setDiscordPret] = useState(false);
  // Le Discord relié au COMPTE (Paramètres → Mon compte), proposé ici : jamais posé tout seul.
  const [discordCompte, setDiscordCompte] = useState('');
  const [rejoindre, setRejoindre] = useState(false), [cellsOuvertes, setCellsOuvertes] = useState(null);
  const [enListe, setEnListe] = useState(false);
  const [toast, setToast] = useState('');
  // (5 nov.) Un lien d'invitation (`?tab=communaute&groupe=CODE`, gardé par l'app
  // avant de nettoyer l'adresse) ouvre l'onglet Groupes, code déjà tapé.
  const [codeLien] = useState(() => { try { const c = sessionStorage.getItem('vrm_accomp_lien') || ''; sessionStorage.removeItem('vrm_accomp_lien'); return codeDuLien('?groupe=' + encodeURIComponent(c)); } catch (_) { return ''; } });
  // (10 nov., lot AR) « Demander à rejoindre » depuis la page publique d'un formateur
  // (`?tab=communaute&formateur=<adresse>&g=<groupe>`, gardé par l'app) : onglet Groupes.
  const [lienFormateur] = useState(() => { try { const c = sessionStorage.getItem('vrm_form_lien'); sessionStorage.removeItem('vrm_form_lien'); return lienFormateurLu(c); } catch (_) { return null; } });
  // (17 nov.) Une notification de coucou ouvre Groupes (`vrm_cm_vue`, gardé par l'app).
  const [vueLien] = useState(() => { try { const v = sessionStorage.getItem('vrm_cm_vue'); sessionStorage.removeItem('vrm_cm_vue'); return v === 'groupes' ? v : ''; } catch (_) { return ''; } });
  const [vue, setVue] = useState(codeLien || lienFormateur || vueLien ? 'groupes' : 'carte');   // carte · classement · groupes
  const [groupeId, setGroupeId] = useState(null);     // null = tous les membres
  const vivant = useRef(true);
  const lire = useCallback(async (discret) => {
    if (!discret) setEtat((e) => (e === 'lu' ? e : 'charge'));
    const r = await api();
    if (!vivant.current) return;
    if (r.ok && r.carte && Array.isArray(r.carte.profils)) { setCarte(r.carte); setDiscordPret(r.discordConnexion === true); setEtat('lu'); return; }
    const e = r.erreur === 'non-installe' ? 'non-installe' : r.erreur === 'abonnement' ? 'abonnement' : 'pas-su';
    // Une relecture discrète ratée garde ce qu'on montrait (« pas su » ne vaut pas « personne »).
    if (discret && carte) { setMsgEtat(r.message || pasSu()); return; }
    setEtat(e); setMsgEtat(r.message || pasSu());
  }, [api, carte]);
  useEffect(() => { vivant.current = true; lire(); return () => { vivant.current = false; }; }, []);
  useEffect(() => { api({ action: 'discord-compte' }).then((r) => { if (vivant.current && r && r.ok && typeof r.discord === 'string') setDiscordCompte(r.discord); }); }, []);
  useEffect(() => { const id = setInterval(() => { if (document.visibilityState === 'visible') lire(true); }, 30000); return () => clearInterval(id); }, [lire]);
  const lireDd = useCallback(async () => {
    const r = await api({ action: 'dd-lire' });
    if (!vivant.current) return;
    const lu = r.ok ? demandesDiscordLues(r.demandes) : null;
    // Une relecture ratée garde ce qu'on montrait (« pas su » ne vaut pas « aucune demande »).
    if (lu) setDd(lu); else setDd((x) => (x && typeof x === 'object' && r.erreur !== 'non-installe' ? x : r.erreur === 'non-installe' ? 'non-installe' : 'pas-su'));
  }, [api]);
  useEffect(() => { lireDd(); }, []);
  // (4 déc., « les pop-up nouveaux ») Le message passager passe par l'île noire (src/natif/ile.js), comme partout : plus de toast à part.
  useEffect(() => { if (!toast) return; montrerIle({ t1: toast, icone: 'info', sorte: 'toast', duree: dureeIle(toast), attrs: { 'data-cm-toast': '' } }); setToast(''); }, [toast]);
  // Retour de « Se connecter avec Discord » : le pseudo et sa preuve arrivent dans le
  // fragment (#) de l'adresse, mis de côté par main.jsx au démarrage (l'adresse est
  // déjà nettoyée). On les rend avec la session, une fois.
  useEffect(() => {
    if (etat !== 'lu') return;
    let brut = '';
    try { brut = sessionStorage.getItem('vrm_discord_retour') || ''; sessionStorage.removeItem('vrm_discord_retour'); } catch (_) {}
    const h = new URLSearchParams(brut);
    // Un retour lancé depuis Mon compte n'est pas pour la carte : on le laisse à Mon compte.
    if (h.get('ou') === 'compte') { try { sessionStorage.setItem('vrm_discord_retour', brut); } catch (_) {} return; }
    const d = h.get('discord'), preuve = h.get('preuve'), err = h.get('discord-erreur');
    if (!d && !err) return;
    if (err) { setToast(DISCORD_ERREURS[err] || DISCORD_ERREURS.discord); return; }
    (async () => {
      const r = await api({ action: 'discord-verifie', discord: d, preuve });
      setToast(r.ok ? `Ton compte Discord « ${r.discord} » est relié : il s’affiche sur la carte.` : (r.message || pasSu()));
      if (r.ok) lire(true);
    })();
  }, [etat]);

  const moi = carte && carte.moi;
  const groupes = carte && Array.isArray(carte.groupes) ? carte.groupes : null;   // null : la 020 n'est pas installée
  const groupe = (groupes && groupeId && groupes.find((g) => g.id === groupeId)) || null;
  useEffect(() => { if (groupeId && groupes && !groupe) setGroupeId(null); }, [groupeId, groupes, groupe]);
  const tousProfils = (carte && carte.profils) || [];
  const profils = useMemo(() => (groupe ? tousProfils.filter((p) => p.moi || groupe.membres.includes(p.pid)) : tousProfils), [carte, groupe]);
  const cells = useMemo(() => cellules(profils, moi), [profils]);
  const r = useMemo(() => resume(profils, moi), [profils]);
  const pres = useMemo(() => (moi ? profils.filter((p) => !p.moi && distanceKm({ lat: +moi.lat, lon: +moi.lon }, { lat: +p.lat, lon: +p.lon }) <= RAYON_PRES_KM) : []), [profils]);

  // (1er nov.) Se retirer SUPPRIME sa ligne (et son rang de « premier de ta ville ») :
  // le geste demande d'abord, comme bloquer, entrer au classement ou quitter un groupe.
  const quitter = async () => {
    if (!window.confirm(tr('td.teRetirerCartePlus'))) return;
    const x = await api({ action: 'quitter' });
    if (!x.ok) { setToast(x.message || pasSu()); return; }
    setToast(tr('l13.cm.plusSurCarte')); lire(true);
  };
  // (18 déc.) « Veux-tu m'ajouter sur Discord ? » : la phrase, aucun texte (le pid public, rien d'autre).
  const demander = async (p) => {
    const x = await api({ action: 'dd-demander', pid: p.pid });
    setToast(x.ok ? tr('dd.envoyee', { nom: p.pseudo }) : (x.message || pasSu()));
    lireDd();
  };
  const repondre = async (r, oui) => {
    const x = await api({ action: 'dd-repondre', id: r.id, oui });
    setToast(x.ok ? (oui ? tr('dd.ouiFait', { nom: r.pseudo }) : tr('dd.nonFait')) : (x.message || pasSu()));
    lireDd();
  };
  const bloquer = async (p, oui) => {
    const x = await api({ action: 'dd-bloquer', pid: p.pid, oui });
    setDdPlus(null);
    setToast(x.ok ? tr(oui ? 'dd.bloqueFait' : 'dd.debloqueFait', { nom: p.pseudo }) : (x.message || pasSu()));
    lireDd(); if (x.ok) lire(true);
  };
  const signaler = async (p, raison) => {
    const x = await api({ action: 'dd-signaler', pid: p.pid, raison });
    setDdPlus(null);
    setToast(x.ok ? tr('dd.signaleFait') : (x.message || pasSu()));
  };

  // Les feuilles et le toast vivent sur <body> : l'écran est dans une coque
  // zoomée / empilée, où un `position:fixed` resterait sous la barre du bas.
  const portail = (x) => createPortal(<div className="vrm-communaute vrm-cm-portail" data-dark={sombre ? 'true' : 'false'}>{x}</div>, document.body);
  // (13 déc., constat 31) Le titre SUIT l'onglet : Carte · Classement · Groupes (avant : « La carte des revendeurs » au-dessus du classement).
  // (14 déc., finition-vieux-ecrans) `aide` : le « ? » de l'écran, posé À CÔTÉ de ce titre au téléphone (jamais seul sur sa ligne).
  const entete = <header className="vrm-cm-entete" data-cm-titre={vue === 'groupes' || vue === 'classement' ? vue : 'carte'} data-cm-aide={aide ? '' : undefined}><div><h2>{tr('l13.cm.titre.' + (vue === 'groupes' || vue === 'classement' ? vue : 'carte'))}</h2></div>{aide ? <div className="vrm-cm-aide">{aide}</div> : null}</header>;

  if (etat === 'charge') return <section className="vrm-communaute" data-dark={sombre ? 'true' : 'false'} data-communaute-etat="charge">{entete}<p role="status" className="vrm-cm-note">{tr('l13.cm.lectureCarte')}</p></section>;
  if (etat !== 'lu') return <section className="vrm-communaute" data-dark={sombre ? 'true' : 'false'} data-communaute-etat={etat}>{entete}
    {etat === 'pas-su' ? <EtatPanne data-cm-panne="" quoi={tr('l13.cm.carteQuoi')} raison={pasSu()} onReessayer={() => lire()}/>
    : <div className="vrm-cm-carton">
      {etat === 'non-installe' ? <><b>{tr('l13.cm.pasActivee')}</b><p>{tr('l13.cm.pasActiveeSous')}</p></>
        : <><b>{tr('l13.cm.abo')}</b><p>{tr('l13.cm.aboCarte')}</p></>}
    </div>}</section>;

  const onglets = <div className="vrm-cm-onglets" role="group" aria-label={tr('nav.communaute')}>
    {['carte', 'classement', 'groupes'].map((k) => <button key={k} type="button" className="vrm-cm-onglet" aria-pressed={vue === k} onClick={() => setVue(k)} data-cm-vue={k}>{tr('l13.cm.o.' + k)}</button>)}
  </div>;
  // (20 déc., Julien : « créer un groupe dans Carte alors qu'on a un onglet Groupe exprès ») : Carte et Classement
  // gardent seulement le CHOIX du groupe affiché ; entrer, créer, le code et les membres vivent dans l'onglet Groupes.
  const surGroupeFait = async (t, id) => { setToast(t); await lire(true); if (id !== undefined) setGroupeId(id); };
  const blocGroupes = groupes && <Groupes api={api} moi={moi} groupes={groupes} actif={groupe} profils={tousProfils} onChoisir={setGroupeId}
    onFait={surGroupeFait} onGerer={() => setVue('groupes')} />;
  const gererGroupes = groupes && <Groupes gerer api={api} moi={moi} groupes={groupes} actif={groupe} profils={tousProfils} onChoisir={setGroupeId}
    onFait={surGroupeFait} />;
  if (vue === 'groupes') return <section className="vrm-communaute" data-dark={sombre ? 'true' : 'false'} data-communaute-etat="lu" data-cm-vue-active="groupes">
    {entete}{onglets}
    {lienFormateur ? <Accompagnement api={api} headers={headers} prenom={prenom} codeLien={codeLien} lienFormateur={lienFormateur} portail={portail} FermeAuRetour={FermeAuRetour} onToast={setToast} />
      : <GroupesPro api={api} headers={headers} prenom={prenom} codeLien={codeLien} portail={portail} FermeAuRetour={FermeAuRetour} onToast={setToast}
        repli={<Accompagnement api={api} headers={headers} prenom={prenom} codeLien={codeLien} lienFormateur={lienFormateur} portail={portail} FermeAuRetour={FermeAuRetour} onToast={setToast} />} />}
    {gererGroupes}
  </section>;
  if (vue === 'classement') return <section className="vrm-communaute" data-dark={sombre ? 'true' : 'false'} data-communaute-etat="lu" data-cm-vue-active="classement">
    {entete}{onglets}{blocGroupes}
    <Classement key={groupe ? groupe.id : 'tous'} api={api} moi={moi} groupe={groupe} />
  </section>;

  return <section className="vrm-communaute" data-dark={sombre ? 'true' : 'false'} data-communaute-etat="lu" data-cm-total={r.total} data-cm-vue-active="carte">
    {entete}{onglets}
    {/* La carte d'abord : sous trois blocs, elle tombait sous la barre du bas sur téléphone. */}
    {enListe ? <div className="vrm-cm-carton" data-cm-liste-secours>
      <p className="vrm-cm-note" data-cm-en-liste="">{tr('cm.enListeCourt')}</p><Pourquoi>{tr('cm.enListePourquoi')}</Pourquoi>
      <ul className="vrm-cm-liste">{cells.map((c) => <li key={c.cle}><div><b>{c.villes.join(' · ')}</b><small>{tr('l13.cm.nRevendeurs', { n: c.personnes.length })}</small></div>
        <button type="button" onClick={() => setCellsOuvertes([c])}>{tr('l13.cm.voir')}</button></li>)}</ul>
    </div> : <Carte cells={cells} moi={moi} sombre={CARTE_TOUJOURS_CLAIRE ? false : sombre} onCellules={setCellsOuvertes} onEchec={() => setEnListe(true)} />}
    {blocGroupes}
    {msgEtat && etat === 'lu' && <p className="vrm-cm-note" role="status">{msgEtat}</p>}

    {(!moi?discordPret:'discord' in moi)&&<div className="vrm-cm-identite-discord"><AvatarProfil profil={moi||{pseudo:prenom}} grand/><MonDiscord api={api} headers={headers} oauth={discordPret} actuel={moi?.discord||''} compte={discordCompte} onFait={t=>{setToast(t);lire(true);}}/></div>}
    {/* Ma présence : l'opt-in, toujours visible */}
    <div className="vrm-cm-carton vrm-cm-moi" data-cm-moi={moi ? 'visible' : 'invisible'}>
      {moi ? <>
        <div><b>{tr('l13.cm.surCarteA', { ville: moi.ville })}</b><span> {tr('l13.cm.sousPseudo', { pseudo: moi.pseudo })}{r.premier ? ' · ' + tr('l13.cm.premierVille') : ''}</span></div>
        <div className="vrm-cm-ligne-boutons">
          <button type="button" onClick={() => setRejoindre(true)} data-cm-changer>{tr('l13.cm.changer')}</button>
          <button type="button" className="vrm-cm-lien" onClick={quitter} data-cm-quitter>{tr('l13.cm.retirerCarte')}</button>
        </div>

      </> : <>
        <div><b>{tr('l13.cm.pasSurCarte')}</b><span> {tr('l13.cm.personneTeVoit')}</span></div>
        <button type="button" className="vrm-cm-primaire" onClick={() => setRejoindre(true)} data-cm-apparaitre>{tr('l13.cm.apparaitre')}</button>
      </>}
    </div>

    {/* Ce qui se passe : uniquement ce qui est lu */}
    {r.autres === 0 ? (groupe ? <div className="vrm-cm-carton vrm-cm-vide" data-cm-vide="groupe">
      <b>{tr('l13.cm.seulGroupe', { nom: groupe.nom })}</b>
      <p>{tr('l13.cm.donneCode', { code: codeLisible(groupe.code) })}</p>
    </div> : <div className="vrm-cm-carton vrm-cm-vide" data-cm-vide>
      <b>{moi ? tr('l13.cm.seulCarte') : tr('l13.cm.personneCarte')}</b>
      <p>{moi ? tr('dd.videMoi') : tr('l13.cm.soisPremier')}</p>
    </div>) : <ul className="vrm-cm-chiffres" aria-label={tr('td.communauteChiffres')}>
      <li data-cm-chiffre="total"><b>{r.total}</b> {groupe ? tr('l13.cm.membresDans', { n: r.total, nom: groupe.nom }) : tr('l13.cm.revendeursCarte', { n: r.total })}</li>
      <li data-cm-chiffre="villes"><b>{r.villes}</b> {tr('l13.cm.villes', { n: r.villes })}</li>
      {moi && <li data-cm-chiffre="ville"><b>{r.dansMaVille}</b> {tr('l13.cm.autresA', { n: r.dansMaVille, ville: moi.ville })}</li>}
      {moi && <li data-cm-chiffre="pres"><b>{r.pres}</b> {tr('l13.cm.moinsDe', { km: RAYON_PRES_KM })}</li>}
    </ul>}


    {pres.length > 0 && <div className="vrm-cm-carton" data-cm-pres={pres.length}>
      <h3>{tr('l13.cm.presDeToi')}</h3>
      <ul className="vrm-cm-liste">{pres.slice(0, 8).map((p) => <li key={p.pid} className="vrm-dd-pres"><AvatarProfil profil={p}/><div><b>{p.pseudo}</b>{p.premier && <span className="vrm-cm-badge"> 🥇</span>}<small>{p.ville}</small></div>
        <div className="vrm-cm-ligne-boutons">
          {moi ? <BoutonDemandeDiscord p={p} dd={dd} onDemander={demander} onPlus={setDdPlus} /> : null}
        </div></li>)}</ul>
    </div>}

    {/* (18 déc.) Plus de messages : « Veux-tu m'ajouter sur Discord ? », Oui / Non, puis Discord. */}
    <CarteDemandesDiscord dd={dd} monDiscord={(moi && moi.discord) || discordCompte} onRepondre={repondre} onPlus={setDdPlus} onDebloquer={(b) => bloquer(b, false)} onToast={setToast} />

    {rejoindre && portail(<Rejoindre api={api} moi={moi} prenom={prenom} discordCompte={discordCompte} FermeAuRetour={FermeAuRetour} onAnnuler={() => setRejoindre(false)} onFait={() => { setRejoindre(false); setToast(tr('l13.cm.teVoila')); lire(true); }} />)}
    {cellsOuvertes && portail(<Personnes cells={cellsOuvertes} moi={moi} dd={dd} FermeAuRetour={FermeAuRetour} onFerme={() => setCellsOuvertes(null)} onDemander={demander} onPlus={(p) => { setCellsOuvertes(null); setDdPlus(p); }} />)}
    {ddPlus && portail(<FeuillePersonneDiscord p={ddPlus} FermeAuRetour={FermeAuRetour} onFerme={() => setDdPlus(null)}
      onBloquer={() => bloquer(ddPlus, true)} onSignaler={(m) => signaler(ddPlus, m)} />)}
  </section>;
}

// ── LE PSEUDO DISCORD (019) ──────────────────────────────────────────────────
// Même forme que la contrainte de la base : 2 à 32 caractères a-z 0-9 . _ ,
// jamais « .. ». Un « @ » tapé en tête est retiré (c'est l'habitude), un « @ »
// ailleurs est refusé.
export const DISCORD_RE = /^[a-z0-9._]{2,32}$/;
export const discordPropre = (x) => String(x || '').trim().replace(/^@/, '').toLowerCase();
export const discordValide = (d) => DISCORD_RE.test(d) && !d.includes('..');

import { noterTicketDiscord } from './discordAttente.js';
export { DISCORD_ERREURS };
function MonDiscord({ api, headers, oauth, actuel, compte = '', onFait }) {
  const [ouvert, setOuvert] = useState(false), [v, setV] = useState(actuel), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false);
  const connecter = async () => {
    setOccupe(true); setMsg('');
    try {
      const r = await fetch('/api/compte?mode=discord-debut', { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' }, body: '{}' });
      const j = await r.json().catch(() => null);
      if (j && j.ok && typeof j.url === 'string' && j.url.startsWith('https://discord.com/')) { noterTicketDiscord(j.ticket, 'carte'); window.location.href = j.url; return; }
      setMsg((j && j.message) || DISCORD_ERREURS.discord);
    } catch (_) { setMsg(DISCORD_ERREURS.discord); }
    setOccupe(false);
  };
  const boutonOauth = oauth && <button type="button" onClick={connecter} disabled={occupe} data-cm-discord-oauth>{occupe ? tr('l13.cm.instant') : actuel ? tr('l13.cm.changerDiscord') : tr('l13.cm.connecterDiscord')}</button>;
  const poser = async (valeur) => {
    const d = discordPropre(valeur);
    if (d && !discordValide(d)) { setMsg(tr('l13.cm.discordForme')); return; }
    setOccupe(true); setMsg('');
    const r = await api({ action: 'discord', discord: d });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    setOuvert(false); onFait(d ? tr('l13.cm.discordVisible') : tr('l13.cm.discordRetire'));
  };
  if (!ouvert) return <div className="vrm-cm-discord-moi" data-cm-mon-discord={actuel ? 'oui' : 'non'}>
    {actuel ? <><span>{tr('l13.cm.discord')} <b>{actuel}</b></span>
      <div className="vrm-cm-ligne-boutons">{boutonOauth}<button type="button" onClick={() => { setV(actuel); setOuvert(true); }} data-cm-discord-modifier>{tr('l13.cm.modifier')}</button>
        <button type="button" className="vrm-cm-lien" onClick={() => poser('')} disabled={occupe} data-cm-discord-retirer>{tr('l13.cm.retirer')}</button></div></>
      : <><span>{tr('l13.cm.discord')} <i>{tr('l13.cm.facultatif')}</i></span>
        <div className="vrm-cm-ligne-boutons">{compte && <button type="button" onClick={() => poser(compte)} disabled={occupe} data-cm-discord-du-compte={compte}>{tr('l13.cm.afficherRelie', { nom: compte })}</button>}
          {boutonOauth}
          <button type="button" onClick={() => { setV(''); setOuvert(true); }} data-cm-discord-ajouter>{oauth ? tr('l13.cm.taperMain') : tr('l13.cm.ajouterDiscord')}</button></div></>}
    {msg && <p className="vrm-cm-msg" role="alert">{msg}</p>}
  </div>;
  return <form className="vrm-cm-discord-moi" onSubmit={(e) => { e.preventDefault(); poser(v); }} data-cm-mon-discord="saisie">
    <label className="vrm-cm-champ"><span>{tr('l13.cm.tonDiscord')}</span>
      <input value={v} maxLength={33} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setV(e.target.value)} placeholder={tr('td.pseudo')} data-cm-discord-champ /></label>
    <p className="vrm-cm-note">{tr('l13.cm.discordNote')}</p>
    <div className="vrm-cm-ligne-boutons">
      <button type="submit" className="vrm-cm-primaire" disabled={occupe} data-cm-discord-valider>{occupe ? tr('l13.cm.instant') : tr('l13.cm.enregistrer')}</button>
      <button type="button" className="vrm-cm-lien" onClick={() => { setOuvert(false); setMsg(''); }}>{tr('l13.cm.annuler')}</button>
    </div>
    {msg && <p className="vrm-cm-msg" role="alert">{msg}</p>}
  </form>;
}

// ── LE CLASSEMENT (019) ──────────────────────────────────────────────────────
// Le nombre de ventes Vinted de la période, COMPTÉ PAR LA BASE (le navigateur
// n'envoie que la période). Opt-in : on n'y figure que si on l'a activé.
export const PERIODES = [['jour', 'Aujourd’hui'], ['semaine', 'Semaine'], ['mois', 'Mois'], ['annee', 'Année']];
export const rangTexte = (n) => (Number(n) === 1 ? tr('l13.cm.rang1') : tr('l13.cm.rang', { n }));
const CLASSEMENT_PAS_SU = () => tr('l13.cm.classementPasSu');

function Classement({ api, moi, groupe }) {
  const [periode, setPeriode] = useState('semaine');
  const [critere, setCritere] = useState('ventes');   // (18 déc., 068) le palmarès par critère ; « ventes » = la 019
  const [etat, setEtat] = useState('charge'), [c, setC] = useState(null), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false);
  const seq = useRef(0);
  const lire = useCallback(async (per) => {
    const n = ++seq.current;
    setEtat('charge'); setMsg('');
    const r = await api(groupe ? { action: 'classement', periode: per, groupe: groupe.id } : { action: 'classement', periode: per });
    if (n !== seq.current) return;
    if (r.ok && r.classement && Array.isArray(r.classement.lignes)) { setC(r.classement); setEtat('lu'); return; }
    setC(null);
    setEtat(r.erreur === 'non-installe' ? 'non-installe' : r.erreur === 'abonnement' ? 'abonnement' : 'pas-su');
    setMsg(r.message || CLASSEMENT_PAS_SU());
  }, [api, groupe]);
  useEffect(() => { lire(periode); }, [periode, lire]);
  const inscrire = async (oui) => {
    if (oui && !window.confirm(tr('td.entrerClassementMembresVrm'))) return;
    setOccupe(true);
    const r = await api({ action: 'inscrire', oui });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || CLASSEMENT_PAS_SU()); return; }
    lire(periode);
  };
  const choix = <div className="vrm-cm-onglets vrm-cm-periodes" role="group" aria-label={tr('fc.periode')}>
    {PERIODES.map(([k]) => <button key={k} type="button" className="vrm-cm-onglet" aria-pressed={periode === k} onClick={() => setPeriode(k)} data-cm-periode={k}>{tr('l13.cm.per.' + k)}</button>)}
  </div>;
  const note = <div className="vrm-cm-note" data-cm-classement-regle>{tr('cm.regleCourt')}{' '}
    <details className="vrm-pourquoi" data-pourquoi><summary aria-label={tr('ms.stock.commentCompte')} title={tr('ms.stock.commentCompte')}>ⓘ</summary><div>{tr('l13.cm.regle')} {tr('l13.cm.regleSous')}</div></details></div>;

  // (5 nov., chantier G, revue 1.10) La panne du classement : `EtatPanne` (« pas su » n'est pas « personne »).
  if (etat === 'pas-su') return <div data-cm-classement={etat}>{choix}<EtatPanne quoi={tr('l13.cm.leClassement')} raison={`${CLASSEMENT_PAS_SU()} ${tr('l13.cm.pasClassementVide')}`} onReessayer={() => lire(periode)}/></div>;
  if (etat === 'non-installe' || etat === 'abonnement') return <div className="vrm-cm-carton" data-cm-classement={etat}>
    {etat === 'non-installe' ? <><b>{tr('l13.cm.classPasActive')}</b><p>{tr('l13.cm.classPasActiveSous')}</p></>
      : <><b>{tr('l13.cm.abo')}</b><p>{tr('l13.cm.classAbo')}</p></>}
  </div>;

  const inscrit = c && c.inscrit, visible = c ? c.visible : !!moi;
  return <div data-cm-classement={etat} data-cm-classement-n={c ? c.n : ''} data-cm-classement-groupe={groupe ? groupe.id : ''}>
    {groupe ? <div className="vrm-cm-carton" data-cm-classement-de-groupe><b>{tr('l13.cm.classementDe', { nom: groupe.nom })}</b><span> {tr('l13.cm.entreEux')}</span></div>
    : <div className="vrm-cm-carton vrm-cm-moi" data-cm-inscrit={inscrit ? 'oui' : 'non'}>
      {!c ? <span>{tr('l13.cm.lectureClassement')}</span>
        : inscrit ? <><div><b>{tr('l13.cm.dansClassement')}</b><span> {tr('l13.cm.sousPseudo', { pseudo: (moi && moi.pseudo) || '—' })}.</span></div>
          <button type="button" className="vrm-cm-lien" onClick={() => inscrire(false)} disabled={occupe} data-cm-classement-sortir>{tr('l13.cm.retirerClassement')}</button></>
        : !visible ? <div><b>{tr('l13.cm.pasDansClassement')}</b><span> {tr('l13.cm.dAbordCarte')}</span></div>
        : <><div><b>{tr('l13.cm.pasDansClassement')}</b><span> {tr('l13.cm.sansAccord')}</span></div>
          <button type="button" className="vrm-cm-primaire" onClick={() => inscrire(true)} disabled={occupe} data-cm-classement-entrer>{tr('l13.cm.entrerClassement')}</button></>}
      {msg && etat === 'lu' && <p className="vrm-cm-msg" role="alert">{msg}</p>}
    </div>}
    {choix}
    <ChoixCritere critere={critere} onChoisir={setCritere} />
    {critere !== 'ventes' ? <Palmares api={api} periode={periode} critere={critere} groupe={groupe} Avatar={AvatarProfil} />
      : etat === 'charge' ? <p role="status" className="vrm-cm-note">{tr('l13.cm.lectureClassement')}</p>
      : c.n === 0 && !groupe ? <div className="vrm-cm-carton vrm-cm-vide" data-cm-classement-vide><b>{tr('l13.cm.personneClassement')}</b><p>{tr('l13.cm.premierEntrer')}</p></div>
      : <div className="vrm-cm-carton">
        <div className="vrm-cm-palmares-tete"><div><h2>{tr('l13.cm.classementVendeurs')}</h2><p>{tr('l13.cm.per.' + periode)} · {tr('l13.cm.nMembres', { n: c.n })}</p></div><span className="vrm-cm-palmares-metrique">{tr('l13.cm.ventesVinted')}</span></div>
        {c.moi ? <div className="vrm-cm-rang-moi" data-cm-rang-moi={c.moi.rang}><span>{tr('l13.cm.taPosition')} <b>{rangTexte(c.moi.rang)} <small>/ {c.n}</small></b></span><span><b>{c.moi.ventes}</b> {tr('l13.cm.ventesMot', { n: c.moi.ventes })}</span></div>
          : <p className="vrm-cm-note">{tr('l13.cm.partageInscrits')}</p>}
        {/* (26 nov., capture de Julien : « c'est de la merde ») Le podium seulement à 2 membres ou plus : seul, il répétait « Ta position » et la liste. */}
        {c.n>=2&&c.lignes.some(l=>l.rang<=3)&&<div className="vrm-cm-podium" aria-label={tr('td.premieresPlaces')}>{c.lignes.filter(l=>l.rang<=3).slice(0,3).map(l=><div className={'vrm-cm-laureat place-'+l.rang} key={l.pid}><span className="vrm-cm-place">{rangTexte(l.rang)}</span><AvatarProfil profil={l} grand/><b title={l.pseudo}>{l.pseudo}{l.moi?' · ' + tr('l13.cm.toi'):''}</b><small>{l.ville}</small><span className="vrm-cm-score">{l.ventes}<small> {tr('l13.cm.ventesMot', { n: l.ventes })}</small></span></div>)}</div>}
        {!(c.n<2&&c.moi)&&<><div className="vrm-cm-entete-liste"><span>{tr('l13.cm.positionMembre')}</span><span>{tr('l13.cm.ventes')}</span></div>
        <ol className="vrm-cm-classement">{c.lignes.map((l) => <li key={l.pid} className={l.moi ? 'moi' : ''} data-cm-ligne={l.pid} data-cm-ligne-ventes={l.ventes} data-cm-ligne-moi={l.moi ? 'oui' : 'non'}>
          <span className="vrm-cm-rang">{rangTexte(l.rang)}</span>
          <span className="vrm-cm-qui"><AvatarProfil profil={l}/><span><b>{l.pseudo}</b>{l.moi && <span className="vrm-cm-badge"> {tr('l13.cm.toi')}</span>}<small>{l.ville}</small></span></span>
          <span className="vrm-cm-ventes"><b>{l.ventes}</b><small> {tr('l13.cm.ventesMot', { n: l.ventes })}</small></span>
        </li>)}</ol></>}
        {c.n<2&&c.moi&&<p className="vrm-cm-note" data-cm-seul="">{tr('l13.cm.seulClassement')}</p>}
      </div>}
    {critere === 'ventes' && note}
  </div>;
}

// ── LES GROUPES À CODE (020) ─────────────────────────────────────────────────
// Un accompagnement : celui qui crée le groupe reçoit un code de 8 caractères et
// le donne à ses membres ; la carte et le classement peuvent ne montrer qu'eux.
// Entrer dans un groupe est un consentement dit AVANT le geste.
export const codeLisible = (c) => (String(c || '').length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : String(c || ''));
export const codeTape = (x) => String(x || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
export const CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;

// (18 déc.) « Je veux une vraie animation quand tu crées un groupe » : le badge du groupe naît (fondu + échelle,
// 360 ms, sans rebond), un éclat de 10 points s'ouvre une fois, le code s'écrit lettre à lettre (40 ms d'écart).
// `prefers-reduced-motion` : un fondu seul (communaute.css). Copier · Partager (feuille du téléphone) · C'est bon.
export const initialesGroupe = (nom) => String(nom || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((m) => Array.from(m)[0].toUpperCase()).join('') || '·';
// Les dix éclats de la célébration, nommés par leur direction (une liste fixe : la clé est le nom, jamais la position).
const ECLATS = ['n', 'nne', 'ne', 'e', 'se', 's', 'so', 'o', 'no', 'nno'];
// Chaque lettre du code porte une clé de CONTENU : la lettre et son occurrence (« S1 », « S2 »), jamais l'index du map.
export const lettresCode = (code) => { const vus = {}; return Array.from(code).map((ch, rang) => { vus[ch] = (vus[ch] || 0) + 1; return { ch, rang, cle: ch + vus[ch] }; }); };
function GroupeCree({ g, onFini }) {
  const [copie, setCopie] = useState('');
  const code = codeLisible(g.code);
  const copier = async () => { try { await navigator.clipboard.writeText(code); setCopie(tr('gc.copie')); } catch (_) { setCopie(tr('l13.cm.copieImpossible')); } };
  const partager = async () => {
    const text = tr('gc.partageTexte', { nom: g.nom, code });
    if (typeof navigator.share === 'function') { try { await navigator.share({ text }); } catch (_) {} return; }
    copier();
  };
  return <div className="vrm-gc-cree" role="status" data-gc-cree={g.id}>
    <div className="vrm-gc-cree-scene" aria-hidden="true">
      <span className="vrm-gc-cree-eclat">{ECLATS.map((nom, rang) => <i key={nom} style={{ '--i': rang }} />)}</span>
      <span className="vrm-gc-cree-badge">{initialesGroupe(g.nom)}</span>
    </div>
    <h3>{tr('gc.creeTitre')}</h3>
    <b className="vrm-gc-cree-nom">{g.nom}</b>
    <p className="vrm-cm-note">{tr('gc.creeSous')}</p>
    <div className="vrm-gc-cree-code" data-gc-cree-code={g.code} aria-label={code}>{lettresCode(code).map((l) => <span key={l.cle} style={{ '--i': l.rang }} aria-hidden="true">{l.ch}</span>)}</div>
    <div className="vrm-cm-ligne-boutons vrm-gc-cree-actions">
      <button type="button" onClick={copier} data-gc-cree-copier="">{copie || tr('gc.copier')}</button>
      <button type="button" onClick={partager} data-gc-cree-partager="">{tr('gc.partager')}</button>
      <button type="button" className="vrm-cm-lien" onClick={onFini} data-gc-cree-fini="">{tr('gc.fini')}</button>
    </div>
    <Pourquoi>{tr('gc.creePourquoi')}</Pourquoi>
  </div>;
}

function Groupes({ api, moi, groupes, actif, profils = [], onChoisir, onFait, gerer = false, onGerer }) {
  // Sur Carte et Classement (`gerer` faux) : le choix du groupe affiché, et un lien vers l'onglet Groupes. Rien d'autre.
  if (!gerer) return groupes.length ? <GroupesFiltre api={api} moi={moi} groupes={groupes} actif={actif} onChoisir={onChoisir} onGerer={onGerer} /> : null;
  return <GroupesGerer api={api} moi={moi} groupes={groupes} actif={actif} profils={profils} onChoisir={onChoisir} onFait={onFait} />;
}

function GroupesFiltre({ api, moi, groupes, actif, onChoisir, onGerer }) {
  // Une demande à confirmer reste visible d'ici (un geste à faire ne se cache pas) : le lien la compte.
  const [aConfirmer, setAConfirmer] = useState(0);
  useEffect(() => { if (!moi) return; let vivant = true; api({ action: 'groupe-attente' }).then((a) => { if (vivant) setAConfirmer(a && a.ok && Array.isArray(a.demandes) ? a.demandes.length : 0); }); return () => { vivant = false; }; }, [moi && moi.pid, groupes.length]);
  return <div className="vrm-cm-carton vrm-cm-groupes-filtre" data-cm-groupes-filtre={groupes.length}>
      <div className="vrm-cm-onglets vrm-cm-choix-groupe" role="group" aria-label={tr('td.quiAfficher')}>
        <button type="button" className="vrm-cm-onglet" aria-pressed={!actif} onClick={() => onChoisir(null)} data-cm-groupe-choix="tous">{tr('l13.cm.tousMembres')}</button>
        {groupes.map((g) => <button key={g.id} type="button" className="vrm-cm-onglet" aria-pressed={!!actif && actif.id === g.id} onClick={() => onChoisir(g.id)} data-cm-groupe-choix={g.id}>{g.nom}</button>)}
      </div>
      {onGerer && <button type="button" className="vrm-cm-lien vrm-cm-gerer" onClick={onGerer} data-cm-groupes-gerer data-cm-groupes-a-confirmer={aConfirmer || undefined}>
        {aConfirmer ? <><b className="vrm-cm-gerer-geste">{tr('gc.aConfirmer', { n: aConfirmer })}</b><span aria-hidden="true"> · </span></> : null}{tr('cm.gererGroupes')}<span aria-hidden="true"> ›</span></button>}
    </div>;
}

function GroupesGerer({ api, moi, groupes, actif, profils = [], onChoisir, onFait }) {
  // (18 déc., brouillon 067) Le créateur CONFIRME chaque entrée : undefined en cours · null pas activé/pas su · liste lue.
  const [attente, setAttente] = useState(undefined), [mesDemandes, setMesDemandes] = useState([]);
  const [cree, setCree] = useState(null);
  const lireAttente = useCallback(async () => {
    const [a, m] = await Promise.all([api({ action: 'groupe-attente' }), api({ action: 'groupe-mes-demandes' })]);
    setAttente(a.ok && Array.isArray(a.demandes) ? a.demandes : null);
    setMesDemandes(m.ok && Array.isArray(m.demandes) ? m.demandes.filter((d) => d && d.etat === 'attente') : []);
  }, [api]);
  useEffect(() => { if (moi) lireAttente(); }, [moi && moi.pid, groupes.length]);
  const decider = async (d, oui) => {
    const r = await api({ action: 'groupe-decider', groupe: d.groupe, pid: d.pid, oui });
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    await lireAttente(); onFait(oui ? tr('gc.accepteFait', { nom: d.pseudo, groupe: d.groupe_nom }) : tr('gc.refuseFait'));
  };
  const retirer = async (p) => {
    if (!actif || !window.confirm(tr('gc.retirerQ', { nom: p.pseudo, groupe: actif.nom }))) return;
    const r = await api({ action: 'groupe-retirer', groupe: actif.id, pid: p.pid });
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait(tr('gc.retireFait', { nom: p.pseudo }));
  };
  const [mode, setMode] = useState(''), [v, setV] = useState(''), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false), [copie, setCopie] = useState('');
  const fermer = () => { setMode(''); setV(''); setMsg(''); };
  const entrer = async (e) => {
    e.preventDefault();
    const c = codeTape(v);
    if (!CODE_RE.test(c)) { setMsg(tr('l13.cm.codeForme')); return; }
    if (!window.confirm(tr('td.entrerGroupeSesMembres'))) return;
    setOccupe(true); setMsg('');
    const r = await api({ action: 'groupe-entrer', code: c });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    // (18 déc., 067) Un code ne fait plus entrer : la demande attend le Oui du créateur.
    if (r.statut === 'attente') { fermer(); await lireAttente(); onFait(tr('gc.demandeEnvoyee', { nom: r.nom })); return; }
    fermer(); onFait(r.deja ? tr('l13.cm.dejaDans', { nom: r.nom }) : tr('l13.cm.bienvenue', { nom: r.nom }), r.id);
  };
  const creer = async (e) => {
    e.preventDefault();
    const n = v.trim();
    if (n.length < 2 || n.length > 40 || /[@<>]/.test(n)) { setMsg(tr('l13.cm.nomForme')); return; }
    setOccupe(true); setMsg('');
    const r = await api({ action: 'groupe-creer', nom: n });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    // (18 déc.) Une vraie célébration : le groupe naît, son code s'écrit lettre à lettre (mouvement réduit : un fondu).
    fermer(); setCree({ id: r.id, nom: n, code: r.code }); onFait('', r.id);
  };
  const quitter = async () => {
    if (!actif || !window.confirm(tr('td.grp.quitterQ', { nom: actif.nom }))) return;
    const r = await api({ action: 'groupe-quitter', groupe: actif.id });
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait(tr('l13.cm.aQuitte', { nom: actif.nom }), null);
  };
  const nouveauCode = async () => {
    if (!actif || !window.confirm(tr('td.changerCodeAncienNe'))) return;
    const r = await api({ action: 'groupe-code', groupe: actif.id });
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait(tr('l13.cm.nouveauCodeFait', { code: codeLisible(r.code) }));
  };
  const copier = async () => {
    try { await navigator.clipboard.writeText(codeLisible(actif.code)); setCopie(tr('l13.cm.copie')); }
    catch (_) { setCopie(tr('l13.cm.copieImpossible')); }
  };
  return <div className="vrm-cm-carton vrm-cm-groupes" data-cm-groupes={groupes.length}>
    {cree && <GroupeCree g={cree} onFini={() => setCree(null)} />}
    <div className="vrm-cm-groupes-tete"><b>{tr('l13.cm.groupeComparaison')}</b>
      <Pourquoi>{tr('cm.groupePourquoi')}</Pourquoi></div>
    {groupes.length > 0 && <div className="vrm-cm-onglets vrm-cm-choix-groupe" role="group" aria-label={tr('td.quiAfficher')}>
      <button type="button" className="vrm-cm-onglet" aria-pressed={!actif} onClick={() => onChoisir(null)} data-cm-groupe-choix="tous">{tr('l13.cm.tousMembres')}</button>
      {groupes.map((g) => <button key={g.id} type="button" className="vrm-cm-onglet" aria-pressed={!!actif && actif.id === g.id} onClick={() => onChoisir(g.id)} data-cm-groupe-choix={g.id}>{g.nom}</button>)}
    </div>}
    {actif && <div className="vrm-cm-groupe-actif" data-cm-groupe-actif={actif.id}>
      <span>{tr('l13.cm.membresCode', { n: actif.membres.length })} <b className="vrm-cm-select" data-cm-groupe-code={actif.code}>{codeLisible(actif.code)}</b></span>
      <div className="vrm-cm-ligne-boutons">
        <button type="button" onClick={copier} data-cm-groupe-copier>{copie || tr('l13.cm.copierCode')}</button>
        {actif.createur && <button type="button" className="vrm-cm-lien" onClick={nouveauCode} data-cm-groupe-nouveau-code>{tr('l13.cm.nouveauCode')}</button>}
        <button type="button" className="vrm-cm-lien" onClick={quitter} data-cm-groupe-quitter>{tr('l13.cm.quitterGroupe')}</button>
      </div>
    </div>}
    {Array.isArray(attente) && attente.length > 0 && <div className="vrm-gc-attente" data-gc-attente={attente.length}>
      <h4 className="vrm-dd-sous">{tr('gc.aConfirmer', { n: attente.length })}</h4>
      <ul className="vrm-cm-liste">{attente.map((d) => <li key={d.groupe + d.pid} className="vrm-dd-recue" data-gc-demande={d.pid}>
        <div><b>{tr('gc.veutEntrer', { nom: d.pseudo, groupe: d.groupe_nom })}</b><small>{d.ville}</small></div>
        <div className="vrm-cm-ligne-boutons">
          <button type="button" className="vrm-dd-oui" onClick={() => decider(d, true)} data-gc-accepter={d.pid}>{tr('gc.accepter')}</button>
          <button type="button" className="vrm-dd-non" onClick={() => decider(d, false)} data-gc-refuser={d.pid}>{tr('gc.refuser')}</button>
        </div>
      </li>)}</ul>
    </div>}
    {mesDemandes.length > 0 && <p className="vrm-cm-note" data-gc-mes-demandes={mesDemandes.length}>{tr('gc.enAttenteDe', { noms: mesDemandes.map((d) => d.nom).join(', ') })}</p>}
    {/* (18 déc., train) « Retirer » n'existe qu'avec la 067 : sans elle (ou pas su), la gestion des membres ne se montre pas. */}
    {actif && actif.createur && Array.isArray(attente) && <details className="vrm-gc-membres" data-gc-membres={actif.membres.length}>
      <summary>{tr('gc.gererMembres', { n: actif.membres.length })}</summary>
      <ul className="vrm-cm-liste">{profils.filter((p) => actif.membres.includes(p.pid) && !p.moi).map((p) => <li key={p.pid} data-gc-membre={p.pid}>
        <div><b>{p.pseudo}</b><small>{p.ville}</small></div>
        <button type="button" className="vrm-cm-lien" onClick={() => retirer(p)} data-gc-retirer={p.pid}>{tr('gc.retirer')}</button></li>)}</ul>
    </details>}
    {!moi ? <p className="vrm-cm-note" data-cm-groupe-carte-requise>{tr('l13.cm.groupeCarteRequise')}</p>
      : mode === '' ? <div className="vrm-cm-ligne-boutons">
        <button type="button" onClick={() => setMode('entrer')} data-cm-groupe-entrer>{tr('l13.cm.entrerCode')}</button>
        <button type="button" onClick={() => setMode('creer')} data-cm-groupe-creer>{tr('cm.creerComparaison')}</button>
      </div>
      : <form className="vrm-cm-ville" onSubmit={mode === 'entrer' ? entrer : creer} data-cm-groupe-form={mode}>
        <label className="vrm-cm-champ"><span>{mode === 'entrer' ? tr('l13.cm.codeGroupe') : tr('l13.cm.nomGroupe')}</span>
          <input value={v} maxLength={mode === 'entrer' ? 12 : 40} autoCapitalize={mode === 'entrer' ? 'characters' : 'sentences'} autoCorrect="off" spellCheck={false}
            onChange={(e) => setV(e.target.value)} placeholder={mode === 'entrer' ? 'ABCD-2345' : tr('l13.cm.exNomGroupe')} data-cm-groupe-champ /></label>
        {mode === 'entrer' ? <p className="vrm-cm-note">{tr('l13.cm.ilsVerront')}</p>
          : <p className="vrm-cm-note">{tr('l13.cm.recevrasCode')}</p>}
        <div className="vrm-cm-ligne-boutons">
          <button type="submit" className="vrm-cm-primaire" disabled={occupe} data-cm-groupe-valider>{occupe ? tr('l13.cm.instant') : mode === 'entrer' ? tr('l13.cm.entrerGroupe') : tr('l13.cm.creerLeGroupe')}</button>
          <button type="button" className="vrm-cm-lien" onClick={fermer}>{tr('l13.cm.annuler')}</button>
        </div>
      </form>}
    {msg && <p className="vrm-cm-msg" role="alert">{msg}</p>}
  </div>;
}
