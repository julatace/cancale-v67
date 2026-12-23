// ── src/ebay/VideoAnnonce.jsx — « VIDÉO » D'UNE ANNONCE eBAY EN LIGNE (9 déc., lot ebay-retour-video) ──
// eBay → Annonces → fiche d'une annonce → « Vidéo ». Sa courte vidéo (un fichier de SON téléphone ou de son
// ordinateur) :
//   1. choisie, puis JUGÉE dans le navigateur avant tout envoi (format .mp4, 150 Mo, 1 minute : les limites
//      d'eBay, src/ebay/videoEbay.js) — la durée est lue dans les métadonnées du fichier, « pas lue » ⇒ rien ne part ;
//   2. SON toucher « Envoyer » + la confirmation (nom, poids, durée, annonce) ⇒ création chez eBay (`videocreer`),
//      envoi par morceaux (`videomorceau`, barre d'avancement), puis l'état relu (`videostatut`) jusqu'à « prête »
//      (LIVE) ; la même confirmation couvre l'ajout à l'annonce (`videorattacher`), « fait » seulement relu chez eBay.
//   Bloquée / échec chez eBay ⇒ dit, rien n'est rattaché. L'id de la vidéo en cours est gardé sur l'appareil
//   (`vrm_ebay_videos`, commodité) : fermée pendant le traitement, la fiche reprend la lecture de l'état.
// Un marché où eBay ne documente pas la vidéo (hors .com / .co.uk) : DIT avant l'envoi, c'est eBay qui tranche.
// (23 déc., lot idees-dix) « Faire avec les photos » : la vidéo est FABRIQUÉE dans la page à partir des photos de l'annonce
// (ou de celles qu'il choisit) par src/ebay/videoDepuisPhotos.js — aucun service tiers, aucune clé — puis suit le MÊME chemin
// (jugée, SON « Envoyer » confirmé). Un navigateur sans .mp4 H.264 : dit, rien ne part.
import React from 'react';
import { fabriquerVideo, planVideo } from './videoDepuisPhotos.js';
import { tr, nombre } from '../i18n/index.js';
import { jugerVideo, morceaux, VIDEO_TERMINAUX, marcheVideoDocumente, VIDEO_MAX_SECONDES } from './videoEbay.js';

const CLE = 'vrm_ebay_videos';
const lireGardees = () => { try { const v = JSON.parse(localStorage.getItem(CLE) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
const garder = (itemId, v) => { try { const m = lireGardees(); if (v) m[itemId] = v; else delete m[itemId]; localStorage.setItem(CLE, JSON.stringify(m)); } catch (_) {} };
const RAISON = { format: 'ebayVideo.r.format', 'taille-pas-lue': 'ebayVideo.r.taille', 'trop-lourde': 'ebayVideo.r.lourde', 'duree-pas-lue': 'ebayVideo.r.duree', 'trop-longue': 'ebayVideo.r.longue' };
const mo = (o) => nombre(Math.round((o / (1024 * 1024)) * 10) / 10, { maximumFractionDigits: 1 });
const DELAI_STATUT = 5000, ESSAIS_STATUT = 72;   // 6 minutes au plus, puis « regarde plus tard »

// La durée d'un fichier vidéo, lue par le navigateur (null = pas lue).
export function lireDuree(fichier) {
  return new Promise((ok) => {
    let u = ''; try { u = URL.createObjectURL(fichier); } catch (_) { ok(null); return; }
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
    const fin = (d) => { try { URL.revokeObjectURL(u); } catch (_) {} ok(Number.isFinite(d) && d > 0 ? d : null); };
    const t = setTimeout(() => fin(null), 8000);
    v.onloadedmetadata = () => { clearTimeout(t); fin(v.duration); };
    v.onerror = () => { clearTimeout(t); fin(null); };
    v.src = u;
  });
}
const enBase64 = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result || '').replace(/^data:[^,]*,/, '')); r.onerror = () => ko(new Error('lecture')); r.readAsDataURL(blob); });

export function VideoAnnonceEbay({ it, Bouton, appel, confirm, corpsCompte = {}, nomCompte = '', marche = null, onFait = null }) {
  const itemId = String((it && it.itemId) || '');
  const refFichier = React.useRef(null), refPhotos = React.useRef(null), vivant = React.useRef(true);
  const [fabrique, setFabrique] = React.useState(null);  // null · { avance } · { raison }
  const [choix, setChoix] = React.useState(null);        // { fichier, nom, taille, duree, verdict }
  const [etape, setEtape] = React.useState('');          // '' · lecture · envoi · traitement · rattache · fait · ko
  const [avance, setAvance] = React.useState(0);
  const [statut, setStatut] = React.useState('');
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => () => { vivant.current = false; }, []);
  const documente = marcheVideoDocumente(marche && marche.marketplace);

  const attendreEtRattacher = async (videoId) => {
    setEtape('traitement');
    for (let i = 0; i < ESSAIS_STATUT && vivant.current; i++) {
      const { j } = await appel({ action: 'videostatut', videoId, ...corpsCompte });
      const s = j && j.ok ? j.statut : '';
      if (s) setStatut(s);
      if (s === 'LIVE') break;
      if (VIDEO_TERMINAUX.includes(s)) { garder(itemId, null); setEtape('ko'); setMsg(tr(s === 'BLOCKED' ? 'ebayVideo.bloquee' : 'ebayVideo.echec') + (j.message ? ' · ' + j.message : '')); return; }
      await new Promise((r) => setTimeout(r, DELAI_STATUT));
      if (i === ESSAIS_STATUT - 1) { setEtape('ko'); setMsg(tr('ebayVideo.tard')); return; }
    }
    if (!vivant.current) return;
    setEtape('rattache');
    const { code, j } = await appel({ action: 'videorattacher', itemId, videoId, confirme: true, ...corpsCompte });
    if (j && j.ok) { garder(itemId, null); setEtape('fait'); setMsg(tr('ebayVideo.fait')); if (onFait) onFait(videoId); }
    else { setEtape('ko'); setMsg((j && j.error) || tr(code === 0 ? 'ebayVideo.incertain' : 'ebayVideo.refus')); }
  };

  // Une vidéo envoyée plus tôt sur cet appareil, pas encore rattachée : on reprend la lecture de son état.
  React.useEffect(() => { const g = lireGardees()[itemId]; if (g && g.videoId) attendreEtRattacher(g.videoId); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [itemId]);

  // Les photos de l'annonce, dans l'ordre d'eBay (la principale d'abord), sans doublon.
  const photosAnnonce = React.useMemo(() => [...new Set([it && it.photo, ...(((it && it.detail) || {}).photos || [])].filter((u) => typeof u === 'string' && /^https:\/\//.test(u)))], [it]);
  const faireAvec = async (sources) => {
    if (etape) return;
    setMsg(''); setChoix(null); setFabrique({ avance: 0 });
    const r = await fabriquerVideo(sources, { nom: `video-${itemId || 'article'}.mp4`, surAvance: (a) => { if (vivant.current) setFabrique({ avance: a }); } });
    if (!vivant.current) return;
    if (!r.ok) { setFabrique({ raison: r.raison }); return; }
    setFabrique(null);
    await choisir(r.fichier, r.duree);
  };
  const choisir = async (fichier, dureeFaite = null) => {
    if (!fichier) return;
    setMsg(''); setEtape('lecture'); setChoix(null);
    // Une vidéo faite ici : sa durée est celle du plan (sous la minute par construction) si le navigateur ne la relit pas.
    const lue = await lireDuree(fichier);
    const duree = lue != null ? lue : (Number(dureeFaite) > 0 ? Number(dureeFaite) : null);
    const verdict = jugerVideo({ taille: fichier.size, duree, type: fichier.type, nom: fichier.name });
    setChoix({ fichier, nom: String(fichier.name || '').slice(0, 80), taille: fichier.size, duree, verdict }); setEtape('');
  };
  const envoyer = async () => {
    if (!choix || !choix.verdict.ok || etape) return;
    const ok = await confirm({ title: tr('ebayVideo.conf.titre'), desc: tr('ebayVideo.conf.desc', { nom: choix.nom, mo: mo(choix.taille), s: String(Math.round(choix.duree)), titre: (it.title || itemId) + (nomCompte ? ' · ' + nomCompte : '') }), ok: tr('ebayVideo.conf.ok'), cancel: tr('ebayVideo.annuler') });
    if (!ok) return;
    setEtape('envoi'); setAvance(0); setMsg('');
    const c = await appel({ action: 'videocreer', itemId, titre: it.title || '', taille: choix.taille, duree: choix.duree, type: choix.fichier.type || 'video/mp4', nom: choix.nom, confirme: true, ...corpsCompte });
    if (!c.j || !c.j.ok || !c.j.videoId) { setEtape('ko'); setMsg((c.j && c.j.error) || tr(c.code === 0 ? 'ebayVideo.incertain' : 'ebayVideo.refus')); return; }
    const videoId = c.j.videoId;
    garder(itemId, { videoId, at: new Date().toISOString() });
    const parts = morceaux(choix.taille);
    for (let i = 0; i < parts.length; i++) {
      if (!vivant.current) return;
      const p = parts[i];
      let donnees = '';
      try { donnees = await enBase64(choix.fichier.slice(p.debut, p.fin + 1)); } catch (_) { setEtape('ko'); setMsg(tr('ebayVideo.r.lecture')); return; }
      const m = await appel({ action: 'videomorceau', videoId, debut: p.debut, fin: p.fin, total: choix.taille, donnees, confirme: true, ...corpsCompte });
      if (!m.j || !m.j.ok) { setEtape('ko'); setMsg((m.j && m.j.error) || tr(m.code === 0 ? 'ebayVideo.incertain' : 'ebayVideo.refus')); return; }
      setAvance(Math.round(((i + 1) / parts.length) * 100));
    }
    await attendreEtRattacher(videoId);
  };

  const occupe = ['lecture', 'envoi', 'traitement', 'rattache'].includes(etape) || !!(fabrique && fabrique.avance != null);
  const planAnnonce = planVideo(photosAnnonce.length);
  const v = choix && choix.verdict;
  return (
    <div className="vrm-eb-video" data-ebay-video={itemId} data-ebay-video-etape={etape || (v ? (v.ok ? 'pret' : 'refuse') : 'choisir')} data-ebay-video-documente={documente == null ? 'pas-su' : documente ? 'oui' : 'non'}>
      <div className="vrm-eb-photos-aide">{tr('ebayVideo.aide', { s: String(VIDEO_MAX_SECONDES) })}</div>
      {documente === false && <div className="vrm-eb-video-note" data-ebay-video-marche="">{tr('ebayVideo.marche', { site: (marche && marche.nom) || '—' })}</div>}
      {choix && (
        <div className="vrm-eb-video-choix" data-ebay-video-verdict={v.ok ? 'ok' : v.raison}>
          <span className="vrm-eb-video-nom">{choix.nom || tr('ebayVideo.sansNom')}</span>
          <span className="vrm-eb-video-meta">{tr('ebayVideo.meta', { mo: mo(choix.taille), s: choix.duree == null ? '—' : String(Math.round(choix.duree)) })}</span>
          {!v.ok && <span className="vrm-eb-video-note" data-ebay-video-raison={v.raison}>{tr(RAISON[v.raison] || 'ebayVideo.r.format')}</span>}
        </div>
      )}
      {fabrique && fabrique.avance != null && (
        <div className="vrm-eb-video-avance" role="status" data-ebay-video-fabrique={fabrique.avance}>
          <progress max="100" value={fabrique.avance} aria-label={tr('ebayVideo.fab.aria')}/>
          <span>{tr('ebayVideo.fab.encours', { pct: String(fabrique.avance) })}</span>
        </div>
      )}
      {fabrique && fabrique.raison && <div className="vrm-eb-video-note" role="status" data-ebay-video-fabrique-raison={fabrique.raison}>{tr('ebayVideo.fab.r.' + (['navigateur', 'trop-peu', 'photos-illisibles'].includes(fabrique.raison) ? fabrique.raison : 'echec'))}</div>}
      {(etape === 'envoi' || etape === 'traitement' || etape === 'rattache') && (
        <div className="vrm-eb-video-avance" role="status" data-ebay-video-avance={avance}>
          <progress max="100" value={etape === 'envoi' ? avance : 100} aria-label={tr('ebayVideo.avanceAria')}/>
          <span>{etape === 'envoi' ? tr('ebayVideo.envoi', { pct: String(avance) }) : etape === 'traitement' ? tr('ebayVideo.traitement', { statut: tr('ebayVideo.statut.' + (statut || 'PROCESSING')) }) : tr('ebayVideo.rattache')}</span>
        </div>
      )}
      <div className="vrm-eb-fiche-gestes">
        <input ref={refFichier} type="file" accept=".mp4,video/mp4" hidden data-ebay-video-fichier={itemId} onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; choisir(f); }}/>
        <input ref={refPhotos} type="file" accept="image/*" multiple hidden data-ebay-video-photos-fichiers={itemId} onChange={(e) => { const l = Array.from(e.target.files || []); e.target.value = ''; if (l.length) faireAvec(l); }}/>
        {planAnnonce.ok && !(fabrique && fabrique.raison === 'photos-illisibles')
          ? <Bouton variante="secondaire" taille="petit" icone="film" data-ebay-video-faire={itemId} data-ebay-video-photos={planAnnonce.photos} disabled={occupe} onClick={() => faireAvec(photosAnnonce)}>{tr('ebayVideo.fab.annonce')}</Bouton>
          : <Bouton variante="secondaire" taille="petit" icone="film" data-ebay-video-faire-choisir={itemId} disabled={occupe} onClick={() => refPhotos.current && refPhotos.current.click()}>{tr('ebayVideo.fab.choisir')}</Bouton>}
        <Bouton variante="secondaire" taille="petit" icone="play" data-ebay-video-choisir={itemId} disabled={occupe} onClick={() => refFichier.current && refFichier.current.click()}>{tr(choix ? 'ebayVideo.autre' : 'ebayVideo.choisir')}</Bouton>
        {v && v.ok && etape !== 'fait' && <Bouton variante="secondaire" taille="petit" data-ebay-video-envoyer={itemId} disabled={occupe} occupe={occupe} onClick={envoyer}>{tr('ebayVideo.envoyer')}</Bouton>}
      </div>
      {msg && <div role="status" data-ebay-video-msg={etape === 'fait' ? 'ok' : 'ko'} className="vrm-eb-photos-msg">{msg}</div>}
    </div>
  );
}

export default VideoAnnonceEbay;
