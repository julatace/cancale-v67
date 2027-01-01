// ════════════════════════════════════════════════════════════════════════════
//  src/natif/Guichet.jsx — AU COMPTOIR : LES CODES D'UN POINT, EN GRAND (24 nov., lot retrait-parfait)
//  Julien : « pour le retrait tu dois vraiment faire quelque chose de parfait ».
//  Une feuille par POINT (« un point = une carte », §5) : tous les colis de CE point, l'un après l'autre (glisser, ‹ ›,
//  points de pagination), chacun avec son CODE en très grand (chiffres groupés, chasse fixe, sur BLANC même en sombre),
//  son QR à la taille maximale (sur blanc), le nom du point et l'échéance LUE ; « Retiré » sur SON toucher (le geste
//  d'avant : `retirerRelais` ⇒ `markCollected` / `markPickupDone`, annulable), « Annuler » juste après.
//  · L'écran ne s'éteint pas tant que la feuille est ouverte (Wake Lock, `useEcranAllume`) ; la luminosité, aucune API web
//    ne la règle : une ligne le dit.
//  · Le geste RETOUR (iPhone / Android), ← et Échap ferment la feuille (`FermeAuRetourUi`, le vrai `FermeAuRetour` de l'app).
//  · HORS LIGNE : les codes sont déjà dans la page (rien n'est relu pour les montrer) ; un QR hébergé chez le transporteur
//    qui ne charge plus est redemandé à la réserve du service worker (`/hl-qr?u=…`, src/journeeHorsLigne.js, la même que
//    Ma journée hors ligne), réchauffée pendant que le réseau est là (`rechaufferQrs`). Rien gardé ⇒ « donne le code ».
//  AUCUNE règle ici : la liste vient de `colisDuPoint` (src/retraitsVue.js) ; un colis retiré ici sort de « à retirer »
//  par la règle d'avant (`pickupUnion`), la carte du point se refait toute seule ; la feuille garde sa copie (« Retiré ✓ »).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { suivantAuComptoir } from '../colis/gestesRetrait.js';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from '../i18n/index.js';
import { useEcranAllume } from '../ModeRelais.jsx';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import { adresseQrLocale } from '../journeeHorsLigne.js';
import { rangeeRetrait } from '../contenuColis.js';
import { Plaque } from './Plaque.jsx';
import './guichet.css';
import { chargerCssArgentV4 } from './cssArgentV4.js';   // (9 déc., maquette v4 11) le comptoir au téléphone : sa feuille de styles à la demande (budget d'Achats)
import { IconeV3 } from './v3.jsx';
import { copierCode } from '../copier.js';
import { useFaitsAgir } from '../agir/porte.js';
import { verrouillerDefilement } from '../verrouDefilement.js';

// « 978216 » ⇒ ['978', '216'] (la même découpe que la rangée : src/natif/RetraitsPoints.jsx `grouperCode`).
const AGENCE = /\bagence\b/i;   // (20 déc.) un point qui se dit « agence » (Chronopost, DPD…) : on s'adresse à l'accueil
function grouper(code) {
  const c = String(code || '');
  if (!c) return [];
  if (/\s/.test(c)) return c.split(/\s+/).filter(Boolean);
  const pas = c.length > 7 ? 4 : c.length === 4 ? 2 : 3;
  const out = [];
  for (let i = 0; i < c.length; i += pas) out.push(c.slice(i, i + pas));
  if (out.length > 1 && out[out.length - 1].length === 1) { const d = out.pop(); out[out.length - 1] += d; }
  return out;
}

// Les QR hébergés (https) mis en réserve PENDANT que le réseau est là : `/hl-qr?u=…` (même origine) — le service worker
// va le chercher et le range (`x-vrm-hl-qr`, public/sw.js). Une fois par adresse et par ouverture de l'app.
const _rechauffes = new Set();
export function rechaufferQrs(urls) {
  try {
    if (typeof navigator === 'undefined' || !navigator.onLine) return;
    const sw = navigator.serviceWorker;
    if (!sw || !sw.controller) return;
    for (const u of urls || []) {
      if (!/^https:\/\//i.test(String(u || '')) || _rechauffes.has(u)) continue;
      _rechauffes.add(u);
      fetch(adresseQrLocale(u), { credentials: 'omit', headers: { 'x-vrm-hl-qr': '1' } }).catch(() => { _rechauffes.delete(u); });
    }
  } catch (_) {}
}

function useEnLigne() {
  const [en, setEn] = React.useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  React.useEffect(() => {
    const f = () => setEn(navigator.onLine !== false);
    window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  return en;
}

// (20 déc.) COPIER LE CODE au comptoir : src/copier.js (le scanner s'en sert aussi).
export { copierCode };

function BoutonCopier({ code, Icon }) {
  const [etat, setEtat] = React.useState('');   // '' · 'ok' · 'ko'
  const minuterie = React.useRef(null);
  React.useEffect(() => () => clearTimeout(minuterie.current), []);
  const copier = async (ev) => {
    if (ev) ev.stopPropagation();
    const ok = await copierCode(code);
    setEtat(ok ? 'ok' : 'ko');
    clearTimeout(minuterie.current); minuterie.current = setTimeout(() => setEtat(''), 1600);
  };
  return (
    <button type="button" className="sb-touche n-gc-copier" data-gc-copier={code} data-gc-copier-etat={etat || undefined}
      aria-label={etat === 'ok' ? tr('retraits.v.copie') : tr('retraits.v.copierAria', { code })} onClick={copier}>
      {Icon ? <Icon name={etat === 'ok' ? 'check' : 'copy'} size={18}/> : null}
      <span aria-live="polite">{etat === 'ok' ? tr('retraits.v.copie') : tr('retraits.v.copier')}</span>
    </button>
  );
}

// Le QR : l'image lue (data: ou hébergée) ; une image hébergée qui ne charge pas ⇒ la réserve hors ligne ; rien ⇒ null.
function QrGrand({ src, titre }) {
  const [etape, setEtape] = React.useState(0);   // 0 l'adresse lue · 1 la réserve · 2 rien
  React.useEffect(() => { setEtape(0); }, [src]);
  if (!src) return null;
  const heberge = /^https:\/\//i.test(String(src));
  const url = etape === 0 ? src : etape === 1 && heberge ? adresseQrLocale(src) : '';
  if (!url) return <p className="n-gc-qr-ko" data-gc-qr-ko="">{tr('retraits.g.qrHorsLigne')}</p>;
  return (
    <div className="n-gc-qr" data-gc-qr={etape === 0 ? 'lu' : 'reserve'}>
      <img src={url} alt={tr('retraits.g.qrAlt', { titre })} draggable={false} data-stream-image="code"
        onError={() => setEtape((e) => (e === 0 && heberge ? 1 : 2))}/>
    </div>
  );
}

// (26 déc.) LA TRANSITION : la photo et le QR touchés grandissent depuis leur place (240 ms ; mouvement réduit ⇒ rien). Posé par l'écran au toucher.
const DEPART = { at: 0, photo: null, qr: null };
export function noterDepart(el) { const b = (q) => { const e = el && el.querySelector(q); const r = e && e.getBoundingClientRect(); return r && r.width > 8 ? r : null; }; Object.assign(DEPART, { at: Date.now(), photo: b('.apt-photo img, .av3-photo-achat img'), qr: b('.apt-montrer.est-qr img, .av3-cr-qr img') }); }
const grandir = (boite) => {
  if (Date.now() - DEPART.at > 1200 || !boite || typeof boite.animate !== 'function') return;
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (_) {}
  for (const [q, de] of [['.n-gc-photo', DEPART.photo], ['.n-gc-qr', DEPART.qr]]) { const e = de && boite.querySelector(q), a = e && e.getBoundingClientRect(); if (!a || a.width < 8) continue;
    e.animate([{ transformOrigin: '0 0', transform: `translate(${de.left - a.left}px, ${de.top - a.top}px) scale(${de.width / a.width}, ${de.height / a.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2, 0, 0, 1)' }); }
  DEPART.at = 0;
};

function Diapo({ x, aides, Photo, Icon = null, apres = null, etat, onRetire, onAnnuler, loc, actif, nomPoint = '', transp = '' }) {
  const rg = rangeeRetrait(x) || { limite: {} };
  const conflit = Array.isArray(x.codesDesaccord) && x.codesDesaccord.length > 1;
  const code = conflit ? '' : String(x.code || '');
  const code2 = String(x.code2 || '');
  const qr = aides.qrSrc ? aides.qrSrc(x) : '';
  const titre = (rg.titre || (aides.titre ? aides.titre(x) : '') || '').trim();
  // La photo de l'achat relié PAR IDENTITÉ (pickupUnion), ou de la vente retournée — la même source que la rangée ; sinon rien.
  const srcPhoto = x.photo || (x.contenu && x.contenu.etat === 'retour' ? x.contenu.photo : null);
  const photo = srcPhoto && Photo ? Photo(srcPhoto) : null;
  const lim = rg.limite && rg.limite.source === 'lue' && rg.limite.jour ? rg.limite.jour : '';
  let limTxt = '';
  if (lim) { try { limTxt = tr('retraits.p.echAvant', { date: new Date(lim + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }) }); } catch (_) { limTxt = ''; } }
  const retire = etat && etat.fait;
  // (20 déc., Julien : « Présente ce QR au comptoir » devant une agence, le QR d'une consigne) LE GESTE DIT LE BON ENDROIT, déduit de ce
  // qui est LU pour CE colis : une consigne (`sorte`, src/retraitSorte.js) ⇒ l'écran du casier, jamais « comptoir » ; une agence (son nom
  // lu) ⇒ « à l'accueil » ; sinon rien de plus (le code se présente). Une consigne sans code ⇒ « code pas reçu » et le geste.
  const geste = (() => {
    if (x.codeAncienPoint && !code && !code2) return { cle: 'retraits.g.geste.ancien', sorte: 'ancien', sans: true };
    if (x.sorte === 'consigne') return !code && !code2 && !qr ? { cle: 'retraits.g.geste.consigneSans', sorte: 'consigne', sans: true }
      : { cle: code || code2 ? 'retraits.g.geste.consigne' : 'retraits.g.geste.consigneQr', sorte: 'consigne', sans: false };
    if (AGENCE.test(String(x.lieuNom || nomPoint || '')) && (code || qr)) return { cle: 'retraits.g.geste.agence', sorte: 'agence', sans: false };
    return { cle: '', sorte: '', sans: false };
  })();
  // (9 déc., maquette v4 11) la ligne sous le code : le transporteur LU et la date limite LUE (rien d'inventé : pas de nom de destinataire).
  const tk = x.transporteur || transp;
  let tNom = ''; try { tNom = tk && aides.nomTransporteur ? (aides.nomTransporteur(tk) || '') : ''; } catch (_) { tNom = ''; }
  return (
    <section className={'n-gc-diapo' + (retire ? ' is-retire' : '')} data-gc-diapo={x.cle || x.id} data-gc-code={code} data-gc-limite={lim} data-gc-etat={retire ? 'retire' : 'a-retirer'}
      aria-hidden={actif ? undefined : 'true'} aria-roledescription="diapositive">
      {nomPoint ? <p className="n-gc-v4-point" data-gc-v4-point="">{nomPoint}</p> : null}
      <div className="n-gc-paire">
        <span className="n-gc-photo" data-gc-photo={photo ? '1' : '0'} aria-hidden="true">{photo}</span>
        <span className="n-gc-paire-txt">
          <span className="n-gc-paire-titre" data-gc-titre="">{titre || tr('retraits.g.colis')}</span>
          <span className="n-gc-paire-meta">{x.num ? <Plaque numero={x.num}/> : null}{limTxt ? <span data-gc-limite-txt="">{limTxt}</span> : null}</span>
        </span>
      </div>
      <div className="n-gc-blanc" data-gc-blanc="">
        {code2 ? <div className="n-gc-code-bloc is-second"><span className="n-gc-code-mot">{tr('retraits.g.identifiant')}</span>
          <code className="n-gc-code vrm-sensible" data-stream-type="code" data-gc-code2={code2}>{grouper(code2).map((m, i) => <span key={'c2-' + i + '-' + m}>{m}</span>)}</code></div> : null}
        {code ? <div className="n-gc-code-bloc"><span className="n-gc-code-mot">{tr(code2 ? 'retraits.g.codeOuverture' : 'retraits.b.code')}</span>
          <code className={'n-gc-code vrm-sensible' + (code.length > 7 ? ' is-long' : '')} data-stream-type="code" data-gc-code-grand={code} aria-label={code.split('').join(' ')}>
            {grouper(code).map((m, i) => <span key={'c-' + i + '-' + m}>{m}</span>)}</code>
          <BoutonCopier code={code} Icon={Icon}/></div> : null}
        {conflit ? <div className="n-gc-code-bloc" data-gc-desaccord=""><span className="n-gc-code-mot">{tr('v2.passe.codesEnConflit')}</span>
          {x.codesDesaccord.map((d) => <code key={d.source + d.code} className="n-gc-code is-moyen vrm-sensible" data-stream-type="code">{d.code}</code>)}</div> : null}
        <QrGrand src={qr} titre={titre}/>
        {!code && !code2 && !qr && !conflit && !geste.sans ? <p className="n-gc-sans" data-gc-sans-code="">{tr('retraits.g.sansCode')}</p> : null}
        {geste.cle ? <p className={'n-gc-sans' + (geste.sans ? '' : ' is-geste')} data-gc-geste={geste.sorte} data-gc-sans-code={geste.sans ? '' : undefined}>{tr(geste.cle)}</p> : null}
        {x.reachemine && x.reachemine.de ? <p className="n-gc-v4-sous" data-gc-reachemine="1"><span>{tr('av3.reach', { de: x.reachemine.de })}</span></p> : null}
        {tNom || limTxt || x.num ? <p className="n-gc-v4-sous" data-gc-v4-sous="">{x.num ? <Plaque numero={x.num}/> : null}<span>{[tNom, limTxt].filter(Boolean).join(' · ')}</span></p> : null}
      </div>
      <div className="n-gc-geste">
        {retire ? <>
          <span className="n-gc-fait" role="status" data-gc-retire-fait=""><span aria-hidden="true">✓</span> {tr('retraits.g.retireFait')}</span>
          {apres ? <span className="n-gc-apres">
            {apres.lien ? <a className="n-gc-b" href={apres.lien} target="_blank" rel="noopener noreferrer" data-gc-bon="">{tr('gt.bon')}</a> : null}
            {apres.lien ? <a className="n-gc-b" href={apres.lien} target="_blank" rel="noopener noreferrer" data-gc-probleme="">{tr('gt.probleme')}</a> : null}
            {apres.vendre ? <button type="button" className="n-gc-b" data-gc-vendre="" onClick={apres.vendre}>{tr('gt.vendre')}</button> : null}
            {/* (31 déc.) pourquoi « Tout est bon » n'est pas là : dit, jamais un vide muet (décision du 27 déc. : seulement si l'extension est sur CE compte) */}
            {!apres.lien && apres.attend ? <span className="n-gc-pas-la" data-gc-pas-la="">{tr('gt.bon') + ' · ' + tr('agir.court.connexion')}</span> : null}</span> : null}
          {etat.id != null && onAnnuler ? <button type="button" className="n-gc-b" data-gc-annuler="" onClick={onAnnuler}>{tr('retraits.g.annuler')}</button> : null}
        </> : onRetire ? <button type="button" className="n-gc-b is-plein" data-gc-retirer={x.cle || x.id} onClick={onRetire}><span className="n-gc-v4-coche" aria-hidden="true"><IconeV3 nom="coche" taille={18}/></span>{tr('retraits.g.retire')}</button> : null}
        {aides.details && aides.details(x) ? <button type="button" className="n-gc-b is-lien" data-gc-details="" onClick={aides.details(x)}>{tr('retraits.g.details')}</button> : null}
      </div>
    </section>
  );
}

// `colis` : les colis du point (comptés puis « à vérifier » gardés), dans l'ordre de la carte ; `depart` : la clé du colis touché.
// (9 déc., budget de vitesse) Le comptoir attend SA feuille de styles v4 (src/natif/v4-argent.css) avant de se montrer : importée ici
// statiquement, elle pesait 12 Ko sur la première ouverture d'Achats. Ratée, il s'ouvre quand même (au dessin d'hier).
export function Guichet(props) {
  const [pret, setPret] = React.useState(false);
  React.useEffect(() => { let vivant = true; chargerCssArgentV4().then(() => { if (vivant) setPret(true); }); return () => { vivant = false; }; }, []);
  return pret ? <GuichetCorps {...props}/> : null;
}
function GuichetCorps({ point, colis = [], depart = '', aides, Photo, Icon, Logo, nomPoint = '', envoyer = null, onFermer }) {
  const [liste] = React.useState(() => colis.filter(Boolean));   // la copie : un colis retiré reste ici « Retiré ✓ »
  const [etats, setEtats] = React.useState({});
  const i0 = Math.max(0, liste.findIndex((x) => (x.cle || x.id) === depart));
  const [idx, setIdx] = React.useState(i0);
  const rail = React.useRef(null);
  const veille = useEcranAllume();
  useFaitsAgir();   // (31 déc.) l'extension arrive sur ce compte pendant que le comptoir est ouvert : « Tout est bon » et « Un problème » apparaissent sans rien toucher
  const enLigne = useEnLigne();
  const loc = localeCourante();
  const n = liste.length;
  const fermer = React.useRef(onFermer); fermer.current = onFermer;
  const fermerMaintenant = React.useCallback(() => { if (fermer.current) fermer.current(); }, []);
  // La page dessous ne défile plus tant que la feuille est ouverte.
  React.useEffect(() => verrouillerDefilement(document.documentElement), []);   // (30 déc.) le verrou COMPTÉ (src/verrouDefilement.js)
  React.useLayoutEffect(() => { const r = rail.current; if (r && i0) r.scrollLeft = i0 * r.clientWidth; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // Le colis affiché suit le défilement (le doigt) ; pendant un défilement lancé par ‹ › il ne bouge pas, puis il est relu à
  // l'arrêt (sinon un événement de défilement intermédiaire remettait l'ancien numéro).
  const verrou = React.useRef(0);
  const relire = () => { const r = rail.current; if (!r || !r.clientWidth) return; const k = Math.round(r.scrollLeft / r.clientWidth); if (k >= 0 && k < n) setIdx(k); };
  const surDefile = () => { if (Date.now() < verrou.current) return; relire(); };
  const aller = (k) => { const r = rail.current; if (!r || k < 0 || k >= n) return; setIdx(k); verrou.current = Date.now() + 900;
    try { r.scrollTo({ left: k * r.clientWidth, behavior: 'smooth' }); } catch (_) { r.scrollLeft = k * r.clientWidth; }
    setTimeout(() => { verrou.current = 0; const q = rail.current; if (q && Math.abs(q.scrollLeft - k * q.clientWidth) > 2) q.scrollLeft = k * q.clientWidth; relire(); }, 950); };
  const retirer = (x) => { const cle = x.cle || x.id; let id = null; try { id = aides.retirer ? aides.retirer(x) : null; } catch (_) { id = null; } setEtats((e) => ({ ...e, [cle]: { fait: true, id: id == null ? null : id } }));
    // (26 déc., mode comptoir) « Retiré » passe seul au colis suivant pas encore retiré ; le dernier reste, avec ce qu'on peut en faire.
    const faits = liste.map((y) => { const k = y.cle || y.id; return k === cle || !!(etats[k] && etats[k].fait); }), j = suivantAuComptoir(faits, liste.indexOf(x));
    clearTimeout(suite.current); if (j >= 0) suite.current = setTimeout(() => aller(j), 650); };
  const tous = aides.retirerTous && n > 1 && liste.filter((x) => !(etats[x.cle || x.id] || {}).fait).length > 1 ? () => { const reste = liste.filter((x) => !(etats[x.cle || x.id] || {}).fait); let id = null; try { id = aides.retirerTous(reste); } catch (_) { id = null; }
    if (id == null) return; setEtats((e) => { const u = { ...e }; for (const x of reste) u[x.cle || x.id] = { fait: true, id: null }; return u; }); fermerMaintenant(); } : null;
  const annuler = (x) => { const cle = x.cle || x.id; const e = etats[cle]; if (e && e.id != null && aides.annuler) { let ok = false; try { ok = aides.annuler(e.id, x) !== false; } catch (_) {} if (!ok) return; } setEtats((s) => { const u = { ...s }; delete u[cle]; return u; }); };
  const boite = React.useRef(null);
  React.useLayoutEffect(() => { grandir(boite.current && boite.current.querySelector('[data-gc-diapo][aria-hidden]:not([aria-hidden="true"]), [data-gc-diapo]:not([aria-hidden])')); }, []);
  // Pendant le comptoir, l'atelier d'arrivée attend (Comptabilite.jsx `retraitsANumeroter`) ; il passe à la fermeture.
  React.useEffect(() => { window.__vrmComptoir = true; try { window.dispatchEvent(new Event('vrm:comptoir-ouvert')); } catch (_) {} return () => { window.__vrmComptoir = false; try { window.dispatchEvent(new Event('vrm:comptoir-ferme')); } catch (_) {} }; }, []);
  const suite = React.useRef(null); React.useEffect(() => () => clearTimeout(suite.current), []);
  const transp = ((point && point.transporteurs) || [])[0] || '';
  const nRetires = Object.values(etats).filter((e) => e && e.fait).length;
  const corps = (
    <div className="n-gc-voile" data-gc-voile="" data-noswipe="1">
      <FermeAuRetourUi fermer={fermerMaintenant}/>
      <div className="n-gc" ref={boite} role="dialog" aria-modal="true" aria-label={tr('retraits.g.titre') + ' · ' + nomPoint}
        data-gc="" data-gc-point={point && (point.inconnu ? 'inconnu' : String(point.numero || point.cle || ''))} data-gc-n={String(n)} data-gc-position={n ? `${idx + 1}/${n}` : '0/0'}
        data-gc-veille={veille} data-gc-hors-ligne={enLigne ? '0' : '1'} data-gc-retires={String(nRetires)}>
        <header className="n-gc-tete">
          <span className="n-gc-logo" aria-hidden="true">{transp && Logo ? <Logo cle={transp} taille={32}/> : (Icon ? <Icon name="shop" size={20}/> : null)}</span>
          <span className="n-gc-tete-txt">
            <span className="n-gc-nom" data-gc-nom="">{nomPoint}</span>
            <span className="n-gc-sous">{n > 1 ? tr('retraits.g.position', { i: idx + 1, n }) : tr('retraits.v.nColis', { n })}</span>
          </span>
          {aides.details && liste[idx] && aides.details(liste[idx]) ? <button type="button" className="n-gc-fermer n-gc-plus" data-gc-plus="" aria-label={tr('retraits.g.details')} title={tr('retraits.g.details')} onClick={() => { const f = aides.details(liste[idx]); if (f) f(); }}><IconeV3 nom="points" taille={20}/></button> : null}
          {envoyer ? <button type="button" className="n-gc-fermer n-gc-envoyer" data-gc-envoyer="" aria-label={tr('gt.envoyer')} title={tr('gt.envoyer')} onClick={() => envoyer([liste[idx]])}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v7h14v-7"/></svg></button> : null}
          <button type="button" className="n-gc-fermer" data-gc-fermer="" aria-label={tr('retraits.g.fermer')} onClick={fermerMaintenant}>{Icon ? <Icon name="close" size={22}/> : '×'}</button>
        </header>
        {!enLigne ? <p className="n-gc-bande" data-gc-bande-hors-ligne="">{Icon ? <Icon name="cloudOff" size={16}/> : null}<span>{tr('retraits.g.horsLigne')}</span></p> : null}
        <div className="n-gc-rail" ref={rail} onScroll={surDefile} data-gc-rail="">
          {liste.map((x, k) => <Diapo key={x.cle || x.id} x={x} aides={aides} Photo={Photo} Icon={Icon} loc={loc} actif={k === idx} etat={etats[x.cle || x.id]} nomPoint={nomPoint} transp={transp}
            apres={etats[x.cle || x.id] && etats[x.cle || x.id].fait && aides.apresRetrait ? aides.apresRetrait(x) : null} onRetire={aides.retirer ? () => retirer(x) : null} onAnnuler={() => annuler(x)}/>)}
        </div>
        <footer className="n-gc-pied">
          {n > 1 ? <div className="n-gc-pages">
            <button type="button" className="n-gc-fleche" data-gc-precedent="" aria-label={tr('retraits.g.precedent')} disabled={idx === 0} onClick={() => aller(idx - 1)}>{Icon ? <Icon name="chevron" size={20} style={{ transform: 'rotate(180deg)' }}/> : '‹'}</button>
            <span className="n-gc-points" aria-hidden="true">{liste.map((x, k) => <i key={x.cle || x.id || ('p-' + k)} className={k === idx ? 'is-ici' : (etats[x.cle || x.id] ? 'is-fait' : '')}/>)}</span>
            <button type="button" className="n-gc-fleche" data-gc-suivant="" aria-label={tr('retraits.g.suivant')} disabled={idx >= n - 1} onClick={() => aller(idx + 1)}>{Icon ? <Icon name="chevron" size={20}/> : '›'}</button>
          </div> : null}
          {n > 1 ? <p className="n-gc-compte" data-gc-compte="">{tr('retraits.g.position', { i: idx + 1, n })}</p> : null}
          {tous ? <button type="button" className="n-gc-b is-lien" data-gc-tous="" onClick={tous}>{tr('gt.tousIci')}</button> : null}
          <p className="n-gc-lumiere" data-gc-lumiere="">{Icon ? <Icon name="sun" size={16}/> : null}<span>{tr('retraits.g.lumiere')}</span></p>
        </footer>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(corps, document.body) : corps;
}

export default Guichet;
