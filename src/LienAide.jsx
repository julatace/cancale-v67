// ── LE LIEN TEMPORAIRE POUR TON AIDE (14 nov., lot 120 ; refait le 1er déc., lien-aide) ──────────
// Les garanties : api/_lib/lien-aide.js (signé, 24 h, révocable, lecture seule,
// journalisé, aucun montant — la projection est src/lienAideProjection.js).
//   · `ReglageLienAide` (Paramètres) : une phrase (le détail sous « Pourquoi ? »), « Créer un lien », puis le lien
//     en court avec Copier · Partager · QR, « Actif jusqu'à … · ouvert N fois », « Couper le lien » (sans
//     confirmation : couper se répare en recréant un lien, §2.10) et « Voir ce que voit ton aide » (la MÊME page,
//     fabriquée ici depuis la photo de l'appareil par la MÊME liste blanche, sans réseau).
//   · `useLienAideAJour` (monté par la coque) : tant qu'un lien est actif, la photo
//     de ses colis (celle de Ma journée, écrite après une lecture COMPLÈTE) est
//     renvoyée quand elle change — l'aide voit la liste d'aujourd'hui.
//   · `VueLienAide` (la page `?aide=…`, sans compte) : (1er déc., Julien : « je retrouve des bordereaux et des codes,
//     je ne comprends rien ») une page GUIDÉE : « Bonjour ! », deux missions comptées (Préparer et envoyer · Retirer
//     au relais) ; une carte par colis à envoyer (photo, N° en plaque, titre, « Imprimer le bordereau ») et UN
//     « Imprimer tous les bordereaux » ; une carte par point relais (« un point = une carte », §5 : le regroupement
//     de Ma journée hors ligne, `pointsDeRetrait`) avec nom, adresse, transporteur, date limite LUE et chaque code en
//     grand + son QR s'il est un VRAI QR hébergé (aucun QR fabriqué : Comptabilite.jsx, « ne pas le réintroduire »).
//     AUCUN geste d'envoi (« Emballé », « Déposé ») : retirés (CLAUDE.md §3), le dépôt est constaté par le suivi.
import React from 'react';
import { tr } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { projectionLienAide } from './lienAideProjection.js';
import { lirePhoto, pointsDeRetrait } from './journeeHorsLigne.js';
import { stockageCoffre, attendreCoffre } from './coffreHorsLigne.js';   // (1er déc., lot retraits-hors-ligne) la photo chiffrée
import { Plaque, Bouton, Pourquoi, Feuille } from './natif/index.js';
import { grouperCode } from './natif/grouperCode.js';   // (2 déc., main-vert) le module léger, pas l'écran des retraits (budget de vitesse)
import './styles-confort.css';
import { accompagner } from './accompagnement.js';   // (14 nov.) l'échec d'un geste en mots simples
// « 2026-11-15 » ⇒ « sam. 15 nov. » (la langue de l'appareil).
export const jourCourt = (j) => { try { return /^\d{4}-\d{2}-\d{2}$/.test(j) ? new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(j + 'T12:00:00')) : ''; } catch (_) { return j; } };

const ROUTE = '/api/compte?mode=lien-aide';
export const PARAM_AIDE = 'aide';
const CLE_ACTIFS = 'vrm_lien_aide_actifs';   // sur cet appareil : [{ id, exp }] — de quoi savoir s'il faut renvoyer la photo
const appel = async (methode, corps, entetes = {}, q = '') => {
  try {
    const r = await fetch(ROUTE + q, { method: methode, headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...entetes }, ...(corps ? { body: JSON.stringify(corps) } : {}), cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, j: j || {} };
  } catch (_) { return { status: 0, j: {} }; }
};
const lireActifs = () => { try { const l = JSON.parse(localStorage.getItem(CLE_ACTIFS) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.id && Number(x.exp) > Date.now()) : []; } catch (_) { return []; } };
const ecrireActifs = (l) => { try { localStorage.setItem(CLE_ACTIFS, JSON.stringify(l)); } catch (_) {} };
const quand = (ms) => { try { return new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); } catch (_) { return ''; } };
// « mercredi 20:54 » : le jour en entier (le réglage du vendeur).
const quandLong = (ms) => { try { return new Intl.DateTimeFormat(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); } catch (_) { return ''; } };
const quandListe = (ms) => { try { return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); } catch (_) { return ''; } };
const lienDe = (jeton) => `${location.origin}/?${PARAM_AIDE}=${jeton}`;
// « vrm.center/?aide=…1zs » : le lien tel qu'on le reconnaît, sans le mur de caractères.
export const lienCourt = (jeton) => { const h = (() => { try { return location.host; } catch (_) { return 'vrm.center'; } })(); return `${h}/?${PARAM_AIDE}=…${String(jeton || '').slice(-3)}`; };
const urlBordereau = (jeton, ligne) => `${ROUTE}&t=${encodeURIComponent(jeton)}&bord=${encodeURIComponent(ligne)}`;

// Les icônes (trait fin, comme l'app) : la page de l'aide n'a pas la coque, elle les porte.
const TRACES = {
  printer: <><path d="M7 9V4h10v5"/><path d="M7 17.5H5a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 5 10.5h14a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-2"/><path d="M7 14.5h10V20H7z"/></>,
  box: <><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></>,
  store: <><path d="M4 9.5V20h16V9.5"/><path d="M3 9.5 5 4h14l2 5.5a2.5 2.5 0 0 1-4.5 1.3 2.5 2.5 0 0 1-4.5 0 2.5 2.5 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9.5Z"/><path d="M10 20v-5h4v5"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></>,
  share: <><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></>,
  qr: <><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h3v3h-3zM20.5 14v3M17.5 20.5h3"/></>,
  eye: <><path d="M2.5 12S6 6.2 12 6.2 21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/></>,
  stop: <><circle cx="12" cy="12" r="8.5"/><path d="M8.5 8.5l7 7"/></>,
  check: <path d="M5 12.5 10 17l9-10"/>,
  link: <><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></>,
};
const Ic = ({ n, t = 18 }) => <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{TRACES[n]}</svg>;

export function useLienAideAJour(uid, entetes) {
  React.useEffect(() => {
    if (!uid) return undefined;
    let dernier = '';
    const envoyer = async () => {
      const actifs = lireActifs();
      if (!actifs.length) return;
      await attendreCoffre(uid);
      const photo = lirePhoto(uid, stockageCoffre(uid));
      if (!photo) return;
      const proj = projectionLienAide(photo);
      const sig = JSON.stringify(proj);
      if (sig === dernier) return;
      dernier = sig;
      for (const a of actifs) await appel('POST', { action: 'maj', id: a.id, projection: proj }, entetes());
    };
    const t = setInterval(envoyer, 5 * 60000);
    const f = () => { setTimeout(envoyer, 1500); };
    window.addEventListener('vrm:save', f);
    envoyer();
    return () => { clearInterval(t); window.removeEventListener('vrm:save', f); };
  }, [uid, entetes]);
}

// Le QR du lien (pour que l'aide le scanne sur l'écran du vendeur) : fabriqué ICI, rien ne part.
// (2 déc., main-vert) qrcode-generator est chargé À LA DEMANDE (audit-morceau-app : jamais en statique dans le morceau App).
const qrDuLien = (qrcode, url) => { try { const q = qrcode(0, 'M'); q.addData(url, 'Byte'); q.make(); return q.createDataURL(6, 2); } catch (_) { return ''; } };

export function ReglageLienAide({ uid, entetes, toast = () => {}, Photo = null }) {
  useLangue();
  const [liens, setLiens] = React.useState(undefined);
  const [neuf, setNeuf] = React.useState(null);   // { id, jeton } du lien créé à l'instant
  const [voirQr, setVoirQr] = React.useState(false);
  const [apercu, setApercu] = React.useState(false);
  const charger = React.useCallback(async () => {
    const r = await appel('GET', null, entetes());
    setLiens(r.status === 200 && Array.isArray(r.j.liens) ? r.j.liens : null);
  }, [entetes]);
  React.useEffect(() => { charger(); }, [charger]);
  const [coffre, setCoffre] = React.useState(0);
  React.useEffect(() => { let vivant = true; attendreCoffre(uid).then(() => { if (vivant) setCoffre((x) => x + 1); }, () => {}); return () => { vivant = false; }; }, [uid]);
  const photo = React.useMemo(() => { try { return lirePhoto(uid, stockageCoffre(uid)); } catch (_) { return null; } }, [uid, liens, coffre]);
  const actifs = Array.isArray(liens) ? liens.filter((l) => l.actif) : [];
  const anciens = Array.isArray(liens) ? liens.filter((l) => !l.actif && !(neuf && l.id === neuf.id)) : [];
  // Le lien montré : celui créé à l'instant, sinon l'actif le plus récent (le serveur rend son jeton à SON vendeur).
  // (Le lien créé à l'instant que la liste relue ne montre pas encore : montré quand même, 0 ouverture.)
  const principal = (neuf && (actifs.find((l) => l.id === neuf.id) || { id: neuf.id, exp: neuf.exp, actif: true, ouvertures: 0, journal: [] })) || actifs[0] || null;
  const jeton = principal ? ((neuf && neuf.id === principal.id && neuf.jeton) || principal.jeton || '') : '';
  const url = jeton ? lienDe(jeton) : '';
  const [qrSrc, setQrSrc] = React.useState('');
  React.useEffect(() => {
    if (!(voirQr && url)) { setQrSrc(''); return undefined; }
    let vivant = true;
    import('qrcode-generator').then(({ default: qrcode }) => { if (vivant) setQrSrc(qrDuLien(qrcode, url)); }, () => {});
    return () => { vivant = false; };
  }, [voirQr, url]);
  const creer = async () => {
    if (!photo) return undefined;
    const r = await appel('POST', { action: 'creer', projection: projectionLienAide(photo) }, entetes());
    // (14 nov., lot accompagnement) Un refus dit sa raison en mots simples, et le geste qui répare.
    if (r.status !== 200 || !r.j.jeton) { if (r.j.erreur === 'trop') toast(tr('confort.aide.trop')); else accompagner('lien.partage').echec({ status: r.status, raison: '' }, { reessayer: creer }); return undefined; }
    ecrireActifs([...lireActifs(), { id: r.j.id, exp: r.j.exp }]);
    setNeuf({ id: r.j.id, jeton: r.j.jeton, exp: r.j.exp });
    setVoirQr(false);
    await charger();
    return undefined;
  };
  // « Couper le lien » : sans confirmation (on en recrée un d'un toucher ; §2.10).
  const couper = async (id) => {
    const r = await appel('POST', { action: 'revoquer', id }, entetes());
    if (r.status !== 200) throw new Error(tr('confort.erreur'));
    ecrireActifs(lireActifs().filter((x) => x.id !== id));
    if (neuf && neuf.id === id) setNeuf(null);
    setVoirQr(false);
    await charger();
    toast(tr('confort.aide.r.coupeOk'));
    return undefined;
  };
  const copier = async () => {
    try { await navigator.clipboard.writeText(url); return tr('confort.aide.copie'); } catch (_) { throw new Error(tr('confort.erreur')); }
  };
  const partager = async () => {
    try { if (typeof navigator.share === 'function') { await navigator.share({ title: tr('confort.aide.partageTitre'), url }); return undefined; } } catch (_) { return undefined; }
    return copier();
  };
  const projApercu = React.useMemo(() => (apercu && photo ? projectionLienAide(photo) : null), [apercu, photo]);
  return (
    <div className="vrm-cf vrm-lar" data-lien-aide="" data-lien-aide-etat={principal ? 'actif' : 'aucun'}>
      <p className="vrm-lar-phrase" data-acc-avant="lien.partage">{tr('confort.aide.r.phrase')}</p>
      <Pourquoi attrs={{ 'data-lien-aide-pourquoi': '' }}>{tr('confort.aide.r.pourquoi')}</Pourquoi>
      {!photo ? <p className="vrm-lar-doux" data-lien-aide-sans-photo="">{tr('confort.aide.sansPhoto')}</p> : null}
      {!jeton && liens !== undefined ? <Bouton variante="plein" icone={<Ic n="qr"/>} indisponible={!photo} onClick={creer} attrs={{ 'data-lien-aide-creer': '' }}>{tr('confort.aide.r.creer')}</Bouton> : null}
      {principal ? <section className="vrm-lar-carte" data-lien-aide-neuf={url} data-lien-aide-ligne="actif" data-acc-apres="lien.partage" aria-label={tr('confort.aide.r.lienCourt')}>
        {jeton ? <>
          <p className="vrm-lar-lien"><span className="vrm-lar-lien-ic" aria-hidden="true"><Ic n="link" t={16}/></span><code data-lien-aide-court="">{lienCourt(jeton)}</code></p>
          <div className="n-actions vrm-lar-actions" data-n-actions="3">
            <Bouton icone={<Ic n="copy"/>} onClick={copier} attrs={{ 'data-lien-aide-copier': '' }}>{tr('confort.aide.r.copier')}</Bouton>
            <Bouton icone={<Ic n="share"/>} onClick={partager} attrs={{ 'data-lien-aide-partager': '' }}>{tr('confort.aide.r.partager')}</Bouton>
            <Bouton icone={<Ic n="qr"/>} onClick={() => setVoirQr((v) => !v)} attrs={{ 'data-lien-aide-qr': '', 'aria-pressed': voirQr ? 'true' : 'false' }}>{tr('confort.aide.r.qr')}</Bouton>
          </div>
          {voirQr && qrSrc ? <div className="vrm-lar-qr" data-lien-aide-qr-image=""><img src={qrSrc} alt={tr('confort.aide.r.qrAlt')} width="208" height="208"/></div> : null}
        </> : <p className="vrm-lar-doux" data-lien-aide-sans-jeton="">{tr('confort.aide.r.jetonPerdu')}</p>}
        <p className="vrm-lar-etat" data-lien-aide-ouvertures={principal.ouvertures}>
          <span className="vrm-lar-diode" aria-hidden="true"/>
          <span>{tr('confort.aide.r.actif', { quand: quandLong(principal.exp) })} · {tr('confort.aide.r.ouvert', { n: principal.ouvertures })}</span>
        </p>
        <div className="n-actions vrm-lar-actions vrm-lar-pile" data-n-actions={photo ? 2 : 1}>
          {photo ? <Bouton icone={<Ic n="eye"/>} onClick={() => setApercu(true)} attrs={{ 'data-lien-aide-apercu': '' }}>{tr('confort.aide.r.voir')}</Bouton> : null}
          <Bouton icone={<Ic n="stop"/>} onClick={() => couper(principal.id)} attrs={{ 'data-lien-aide-couper': principal.id }}>{tr('confort.aide.r.couper')}</Bouton>
        </div>
      </section> : (photo && liens !== undefined ? <Bouton variante="texte" icone={<Ic n="eye"/>} onClick={() => setApercu(true)} attrs={{ 'data-lien-aide-apercu': '' }}>{tr('confort.aide.r.voir')}</Bouton> : null)}
      {actifs.filter((l) => !principal || l.id !== principal.id).map((l) => (
        <div key={l.id} className="vrm-lar-autre" data-lien-aide-ligne="actif">
          <span>{tr('confort.aide.r.autreActif', { quand: quandLong(l.exp) })} · {tr('confort.aide.r.ouvert', { n: l.ouvertures })}</span>
          <Bouton variante="texte" onClick={() => couper(l.id)} attrs={{ 'data-lien-aide-couper': l.id }}>{tr('confort.aide.r.couper')}</Bouton>
        </div>))}
      {liens === undefined ? <p className="vrm-lar-doux" role="status">{tr('confort.lecture')}</p>
        : liens === null ? <p className="vrm-lar-doux" data-lien-aide-pas-su="">— {tr('confort.erreur')}</p> : null}
      {anciens.length ? <details className="n-pourquoi vrm-lar-anciens" data-lien-aide-anciens={anciens.length}>
        <summary>{tr('confort.aide.r.precedents')} · {anciens.length}</summary>
        <ul className="vrm-lar-anciens-liste">{anciens.map((l) => (
          <li key={l.id} data-lien-aide-ligne={l.revoque ? 'coupe' : 'expire'}>
            <b>{l.revoque ? tr('confort.aide.coupe') : tr('confort.aide.expire')}</b> · {tr('confort.aide.r.ouvert', { n: l.ouvertures })}{l.journal && l.journal.length ? ` · ${tr('confort.aide.dernier', { quand: quand(l.journal[l.journal.length - 1].at) })}` : ''}
          </li>))}</ul>
      </details> : null}
      <Feuille ouverte={!!apercu} onFermer={() => setApercu(false)} titre={tr('confort.aide.r.apercuTitre')} detente="pleine" attrs={{ 'data-lien-aide-feuille': '' }}>
        {projApercu ? <ContenuAide p={projApercu} exp={principal ? principal.exp : 0} apercu Photo={Photo}/> : null}
      </Feuille>
    </div>
  );
}

export function jetonAideDeLAdresse() {
  try { const v = new URL(window.location.href).searchParams.get(PARAM_AIDE); return v && /^[A-Za-z0-9_-]{22}\.\d{13}\.[A-Za-z0-9_-]{43}$/.test(v) ? v : ''; } catch (_) { return ''; }
}

// « Relais Pressing du Marché, 4 place …, 75011 Paris » ⇒ nom « Relais Pressing du Marché », adresse « 4 place …, 75011 Paris ».
// Le lieu LU, coupé à sa première virgule (affichage seulement) ; sans lieu : le nom du transporteur.
export function nomEtAdresse(carte) {
  const lieu = String((carte && carte.lieu) || '');
  if (!lieu) return { nom: (carte && carte.colis && carte.colis[0] && carte.colis[0].transporteur) || '', adresse: '' };
  const i = lieu.search(/\s*(?:,|\s[—–]\s)/);
  return i > 0 ? { nom: lieu.slice(0, i).trim(), adresse: lieu.slice(i).replace(/^\s*(?:,|[—–])\s*/, '').trim() } : { nom: lieu, adresse: '' };
}
const plusTot = (colis) => colis.map((c) => c.limite).filter(Boolean).sort()[0] || '';

// La page de l'aide elle-même (aussi l'aperçu du vendeur : `apercu`, aucune impression).
// `Photo` : le PhotoVinted de l'app (passé par l'appelant : ce fichier est dans le morceau App, il n'importe pas App.jsx) ;
// absent ⇒ le pictogramme. La photo de l'article EST une photo Vinted/eBay (PHOTO_OK) : jamais un <img> nu (audit-photos-vinted).
export function ContenuAide({ p, exp = 0, jeton = '', apercu = false, Photo = null }) {
  const envoyer = (p && p.envoyer) || [];
  const retirer = (p && p.retirer) || [];
  const points = React.useMemo(() => pointsDeRetrait(retirer), [retirer]);
  const nEnv = Number.isFinite(p && p.nEnvoyer) ? p.nEnvoyer : envoyer.length;
  const nRet = Number.isFinite(p && p.nRetirer) ? p.nRetirer : retirer.length;
  const avecBord = envoyer.filter((e) => e.pdf && e.pdf[0]);
  const imprimerTout = async () => {
    // La fenêtre s'ouvre AU TOUCHER (sinon le navigateur la bloque), le PDF assemblé y arrive ensuite.
    const w = window.open('', '_blank');
    let lus = 0, manque = 0;
    try {
      const { PDFDocument } = await import('pdf-lib');
      const out = await PDFDocument.create();
      for (const e of avecBord) {
        try {
          const r = await fetch(urlBordereau(jeton, e.pdf[0]), { cache: 'no-store' });
          if (!r.ok) { manque++; continue; }
          const d = await PDFDocument.load(await r.arrayBuffer(), { ignoreEncryption: true });
          (await out.copyPages(d, d.getPageIndices())).forEach((pg) => out.addPage(pg));
          lus++;
        } catch (_) { manque++; }
      }
      if (!lus) throw new Error(tr('confort.aide.v.imprimeRien'));
      const u = URL.createObjectURL(new Blob([await out.save()], { type: 'application/pdf' }));
      if (w) w.location.href = u; else window.location.href = u;
    } catch (err) { try { if (w && !lus) w.close(); } catch (_) {} throw err; }
    return manque ? tr('confort.aide.v.imprimeManque', { n: manque }) : tr('confort.aide.v.imprimeOk', { n: lus });
  };
  const rien = !envoyer.length && !retirer.length && !nEnv && !nRet;
  return (
    <div className="vrm-lav" data-aide-contenu={rien ? 'rien' : 'ok'} data-aide-apercu={apercu ? '1' : undefined}>
      {apercu ? <p className="vrm-lav-bandeau" data-aide-bandeau-apercu="">{tr('confort.aide.v.apercu')}</p> : null}
      <header className="vrm-lav-tete">
        <h1>{tr('confort.aide.v.bonjour')}</h1>
        <p className="vrm-lav-intro">{tr('confort.aide.v.intro')}</p>
      </header>
      {rien ? <div className="vrm-lav-vide" data-aide-rien="">
        <span className="vrm-lav-vide-ic" aria-hidden="true"><Ic n="check" t={28}/></span>
        <h2>{tr('confort.aide.v.toutFait')}</h2>
        <p>{tr('confort.aide.v.toutFaitSous')}</p>
      </div> : <>
        <nav className="vrm-lav-missions" aria-label={tr('confort.aide.v.intro')}>
          <a href="#aide-envoyer" className="vrm-lav-mission" data-aide-mission="envoyer" data-aide-n={nEnv} aria-disabled={nEnv ? undefined : 'true'}>
            <span className="vrm-lav-mission-ic" aria-hidden="true"><Ic n="box" t={22}/></span>
            <b className="vrm-lav-mission-n">{nEnv}</b>
            <span className="vrm-lav-mission-t">{tr('confort.aide.v.tPreparer', { n: nEnv })}</span>
          </a>
          <a href="#aide-retirer" className="vrm-lav-mission" data-aide-mission="retirer" data-aide-n={nRet} aria-disabled={nRet ? undefined : 'true'}>
            <span className="vrm-lav-mission-ic" aria-hidden="true"><Ic n="store" t={22}/></span>
            <b className="vrm-lav-mission-n">{nRet}</b>
            <span className="vrm-lav-mission-t">{tr('confort.aide.v.tRetirer', { n: nRet })}</span>
          </a>
        </nav>
        {envoyer.length ? <section id="aide-envoyer" className="vrm-lav-section" data-aide-section="envoyer">
          <h2>{tr('confort.aide.v.sPreparer')}</h2>
          <p className="vrm-lav-aide">{tr('confort.aide.v.trouver')}</p>
          {avecBord.length ? <Bouton variante="plein" icone={<Ic n="printer" t={20}/>} indisponible={apercu} raison={apercu ? tr('confort.aide.v.apercuBord') : ''} onClick={imprimerTout} attrs={{ 'data-aide-tout-imprimer': avecBord.length }}>{tr('confort.aide.v.toutImprimer')}</Bouton> : null}
          <ul className="vrm-lav-liste">{envoyer.map((e, i) => {
            const lim = e.limite ? (e.heure ? tr('confort.aide.v.avantHeure', { jour: jourCourt(e.limite), heure: e.heure }) : tr('confort.aide.v.avant', { jour: jourCourt(e.limite) })) : '';
            return (
              <li key={'e' + i + e.numero} className="vrm-lav-colis" data-aide-envoyer={e.numero}>
                <div className="vrm-lav-colis-haut">
                  <span className="vrm-lav-photo">{e.photo && Photo ? <Photo src={e.photo} alt="" loading="lazy" width="72" height="72"/> : <Ic n="box" t={26}/>}</span>
                  <div className="vrm-lav-colis-txt">
                    {e.numero ? <Plaque numero={e.numero} grand className="vrm-lav-plaque"/> : <span className="vrm-lav-sans-num">—</span>}
                    <b className="vrm-lav-titre">{e.titre || tr('confort.sansTitre')}</b>
                    {lim || e.transporteur ? <small>{[lim, e.transporteur].filter(Boolean).join(' · ')}</small> : null}
                  </div>
                </div>
                {e.pdf && e.pdf[0]
                  ? (apercu
                    ? <span className="vrm-lav-bord vrm-lav-bord-off" data-aide-bordereau="">{tr('confort.aide.v.imprimer')}</span>
                    : <a className="n-bouton vrm-lav-bord" data-n-variante="teinte" href={urlBordereau(jeton, e.pdf[0])} target="_blank" rel="noopener noreferrer" data-aide-bordereau={urlBordereau(jeton, e.pdf[0])}><Ic n="printer"/><span>{tr('confort.aide.v.imprimer')}</span></a>)
                  : <span className="vrm-lav-bord-absent" data-aide-sans-bordereau="">{tr('confort.aide.v.pasBordereau')}</span>}
              </li>);
          })}</ul>
        </section> : null}
        {points.length ? <section id="aide-retirer" className="vrm-lav-section" data-aide-section="retirer">
          <h2>{tr('confort.aide.v.sRetirer')}</h2>
          <p className="vrm-lav-aide">{tr('confort.aide.v.montrer')}</p>
          {points.map((pt) => {
            const { nom, adresse } = nomEtAdresse(pt);
            const tra = [...new Set(pt.colis.map((c) => c.transporteur).filter(Boolean))].join(' · ');
            const lim = plusTot(pt.colis);
            return (
              <article key={pt.cle} className="vrm-lav-point" data-aide-point={pt.colis.length}>
                <header className="vrm-lav-point-tete">
                  <span className="vrm-lav-point-ic" aria-hidden="true"><Ic n="store" t={20}/></span>
                  <div className="vrm-lav-point-txt">
                    <b>{nom || tr('confort.aide.v.colis')}</b>
                    {adresse ? <span>{adresse}</span> : null}
                    {tra || lim ? <small>{[tra, lim ? tr('confort.aide.v.retirerAvant', { jour: jourCourt(lim) }) : ''].filter(Boolean).join(' · ')}</small> : null}
                  </div>
                </header>
                <ul className="vrm-lav-billets">{pt.colis.map((r, i) => (
                  <li key={'r' + i + r.code} className="vrm-lav-billet" data-aide-retirer="" data-aide-code={r.code || ''}>
                    <p className="vrm-lav-billet-titre">{r.titre || r.transporteur || tr('confort.aide.v.colis')}</p>
                    <div className={'vrm-lav-billet-code' + (r.qr ? ' avec-qr' : '')}>
                      <div className="vrm-lav-code-col">
                        <span className="vrm-lav-code-mot">{tr('confort.aide.v.code')}</span>
                        {r.code ? <code className="vrm-lav-code" data-aide-code-grand="">{(/^\d+$/.test(r.code) ? grouperCode(r.code) : [r.code]).map((m, k) => <span key={k}>{m}</span>)}</code>
                          : <span className="vrm-lav-code-absent">{tr('confort.aide.v.codePasLu')}</span>}
                      </div>
                      {r.qr ? <img className="vrm-lav-qr" src={r.qr} alt={tr('confort.aide.v.qr')} width="112" height="112" loading="lazy" decoding="async" referrerPolicy="no-referrer" data-aide-qr=""/> : null}
                    </div>
                  </li>))}</ul>
              </article>);
          })}
        </section> : null}
      </>}
      {exp ? <p className="vrm-lav-pied"><span>{tr('confort.aide.v.pied', { quand: quand(exp) })}</span>{p && p.at ? <span>{tr('confort.aide.v.liste', { quand: quandListe(p.at) })}</span> : null}</p> : null}
    </div>
  );
}

export function VueLienAide({ jeton, Photo = null }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const charger = React.useCallback(async () => {
    const r = await appel('GET', null, {}, `&t=${encodeURIComponent(jeton)}`);
    setD(r.status === 200 && r.j.projection ? r.j : r.status === 404 ? { fin: true } : { panne: r.status === 0 ? 'reseau' : 'serveur' });
  }, [jeton]);
  React.useEffect(() => { charger(); const t = setInterval(charger, 5 * 60000); return () => clearInterval(t); }, [charger]);
  const etat = d === undefined ? 'lecture' : d.panne ? 'pas-su' : d.fin ? 'fin' : 'ok';
  return (
    <div className="vrm-la" data-vue-lien-aide={etat}>
      <div className="vrm-la-col">
        {etat === 'lecture' ? <p className="vrm-lav-doux" role="status">{tr('confort.lecture')}</p>
          : etat === 'pas-su' ? <div className="vrm-lav-vide" data-lien-aide-panne={d.panne}>
            <span className="vrm-lav-tiret" aria-hidden="true">—</span>
            <h2>{tr('confort.aide.v.panne')}</h2>
            <p>{tr(d.panne === 'reseau' ? 'confort.aide.v.raisonReseau' : 'confort.aide.v.raisonServeur')}</p>
            <Bouton onClick={charger}>{tr('confort.reessayer')}</Bouton>
          </div>
          : etat === 'fin' ? <div className="vrm-lav-vide" data-lien-aide-fin="">
            <span className="vrm-lav-vide-ic is-fin" aria-hidden="true"><Ic n="stop" t={28}/></span>
            <h2>{tr('confort.aide.v.fin')}</h2>
            <p>{tr('confort.aide.v.finSous')}</p>
          </div>
          : <ContenuAide p={d.projection} exp={d.exp} jeton={jeton} Photo={Photo}/>}
      </div>
    </div>
  );
}
