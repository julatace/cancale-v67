// ════════════════════════════════════════════════════════════════════════════
//  src/natif/GuichetDepot.jsx — AU DÉPÔT : LE QR À PRÉSENTER, EN GRAND (9 déc., Julien : « Ok pour les envois sans
//  impression, notamment avec Vinted Go et Leboncoin »)
//  La sœur de la feuille du retrait (src/natif/Guichet.jsx, ses classes `n-gc-*`) : un envoi au QR par diapositive
//  (glisser, ‹ ›), le QR REÇU pour CE colis à la taille maximale sur blanc, le N° gravé, le titre, le transporteur et la
//  date limite si elle a été LUE (sinon rien). AUCUNE règle ici : la liste vient de src/envoiDepot.js (`entreeEnvoiQr`).
//  · L'écran reste allumé (Wake Lock, `useEcranAllume`) ; la luminosité, aucune API web ne la règle : la ligne le dit.
//  · HORS LIGNE : l'image hébergée qui ne répond plus est redemandée à la réserve du service worker (`/hl-qr?u=…`),
//    réchauffée pendant que le réseau est là (`rechaufferQrs`) ; rien gardé ⇒ la phrase le dit, jamais un faux QR.
//  · Aucun geste « Je dépose » (retiré, décision du 19 nov.) : le dépôt est constaté par le suivi du transporteur.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from '../i18n/index.js';
import { useEcranAllume } from '../ModeRelais.jsx';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import { adresseQrLocale } from '../journeeHorsLigne.js';
import { rechaufferQrs } from './Guichet.jsx';
import { Plaque } from './Plaque.jsx';
import './guichet.css';
import { verrouillerDefilement } from '../verrouDefilement.js';

function useEnLigne() {
  const [en, setEn] = React.useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  React.useEffect(() => {
    const f = () => setEn(navigator.onLine !== false);
    window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  return en;
}

function QrDepot({ src, titre }) {
  const [etape, setEtape] = React.useState(0);   // 0 l'adresse reçue · 1 la réserve hors ligne · 2 rien
  React.useEffect(() => { setEtape(0); }, [src]);
  if (!src) return null;
  const url = etape === 0 ? src : etape === 1 ? adresseQrLocale(src) : '';
  if (!url) return <p className="n-gc-qr-ko" data-gd-qr-ko="">{tr('envoiQr.qrKo')}</p>;
  return (
    <div className="n-gc-qr" data-gd-qr={etape === 0 ? 'lu' : 'reserve'}>
      <img src={url} alt={tr('envoiQr.alt', { titre })} draggable={false} data-stream-image="code" referrerPolicy="no-referrer"
        onError={() => setEtape((e) => (e === 0 ? 1 : 2))}/>
    </div>
  );
}

function Diapo({ x, actif, loc }) {
  let limTxt = '';
  if (x.limite) { try { limTxt = tr('envoiQr.limite', { date: new Date(x.limite + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }) }); } catch (_) { limTxt = ''; } }
  return (
    <section className="n-gc-diapo" data-gd-diapo={x.cle} data-gd-tx={x.txId} data-gd-site={x.site} data-gd-num={x.num || ''}
      aria-hidden={actif ? undefined : 'true'} aria-roledescription="diapositive">
      <div className="n-gc-paire">
        <span className="n-gc-paire-txt">
          <span className="n-gc-paire-titre" data-gd-titre="">{x.titre || tr('retraits.g.colis')}</span>
          <span className="n-gc-paire-meta">{x.num ? <Plaque numero={x.num}/> : null}{x.tr ? <span data-gd-transporteur="">{x.tr}</span> : null}{limTxt ? <span data-gd-limite="">{limTxt}</span> : null}</span>
        </span>
      </div>
      <div className="n-gc-blanc" data-gd-blanc="">
        <QrDepot src={x.url} titre={x.titre || ''}/>
      </div>
    </section>
  );
}

// `envois` : les entrées `entreeEnvoiQr` (src/envoiDepot.js) ; `depart` : la clé de l'envoi touché.
export function GuichetDepot({ envois = [], depart = '', Icon, onFermer }) {
  const [liste] = React.useState(() => (envois || []).filter((x) => x && x.url && x.txId));
  const i0 = Math.max(0, liste.findIndex((x) => x.cle === depart));
  const [idx, setIdx] = React.useState(i0);
  const rail = React.useRef(null);
  const veille = useEcranAllume();
  const enLigne = useEnLigne();
  const loc = localeCourante();
  const n = liste.length;
  const fermer = React.useRef(onFermer); fermer.current = onFermer;
  const fermerMaintenant = React.useCallback(() => { if (fermer.current) fermer.current(); }, []);
  React.useEffect(() => { rechaufferQrs(liste.map((x) => x.url)); }, [liste]);
  React.useEffect(() => verrouillerDefilement(document.documentElement), []);   // (30 déc.) le verrou COMPTÉ (src/verrouDefilement.js)
  React.useLayoutEffect(() => { const r = rail.current; if (r && i0) r.scrollLeft = i0 * r.clientWidth; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const relire = () => { const r = rail.current; if (!r || !r.clientWidth) return; const k = Math.round(r.scrollLeft / r.clientWidth); if (k >= 0 && k < n) setIdx(k); };
  const aller = (k) => { const r = rail.current; if (!r || k < 0 || k >= n) return; setIdx(k);
    try { r.scrollTo({ left: k * r.clientWidth, behavior: 'smooth' }); } catch (_) { r.scrollLeft = k * r.clientWidth; } };
  const x0 = liste[idx] || {};
  const corps = (
    <div className="n-gc-voile" data-gd-voile="" data-noswipe="1">
      <FermeAuRetourUi fermer={fermerMaintenant}/>
      <div className="n-gc" role="dialog" aria-modal="true" aria-label={tr('envoiQr.titre')}
        data-gd="" data-gd-n={String(n)} data-gd-position={n ? `${idx + 1}/${n}` : '0/0'} data-gd-veille={veille} data-gd-hors-ligne={enLigne ? '0' : '1'}>
        <header className="n-gc-tete">
          <span className="n-gc-logo" aria-hidden="true">{Icon ? <Icon name="qr" size={20}/> : null}</span>
          <span className="n-gc-tete-txt">
            <span className="n-gc-nom" data-gd-nom="">{tr('envoiQr.titre')}{x0.site === 'leboncoin' ? ' · Leboncoin' : ''}</span>
            <span className="n-gc-sous">{n > 1 ? tr('retraits.g.position', { i: idx + 1, n }) : tr('retraits.v.nColis', { n })}</span>
          </span>
          <button type="button" className="n-gc-fermer" data-gd-fermer="" aria-label={tr('retraits.g.fermer')} onClick={fermerMaintenant}>{Icon ? <Icon name="close" size={22}/> : '×'}</button>
        </header>
        {!enLigne ? <p className="n-gc-bande" data-gd-bande-hors-ligne="">{Icon ? <Icon name="cloudOff" size={16}/> : null}<span>{tr('envoiQr.horsLigne')}</span></p> : null}
        <div className="n-gc-rail" ref={rail} onScroll={relire} data-gd-rail="">
          {liste.map((x, k) => <Diapo key={x.cle} x={x} actif={k === idx} loc={loc}/>)}
        </div>
        <footer className="n-gc-pied">
          {n > 1 ? <div className="n-gc-pages">
            <button type="button" className="n-gc-fleche" data-gd-precedent="" aria-label={tr('retraits.g.precedent')} disabled={idx === 0} onClick={() => aller(idx - 1)}>{Icon ? <Icon name="chevron" size={20} style={{ transform: 'rotate(180deg)' }}/> : '‹'}</button>
            <span className="n-gc-points" aria-hidden="true">{liste.map((x, k) => <i key={x.cle} className={k === idx ? 'is-ici' : ''}/>)}</span>
            <button type="button" className="n-gc-fleche" data-gd-suivant="" aria-label={tr('retraits.g.suivant')} disabled={idx >= n - 1} onClick={() => aller(idx + 1)}>{Icon ? <Icon name="chevron" size={20}/> : '›'}</button>
          </div> : null}
          <p className="n-gc-lumiere" data-gd-lumiere="">{Icon ? <Icon name="sun" size={16}/> : null}<span>{tr('retraits.g.lumiere')}</span></p>
        </footer>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(corps, document.body) : corps;
}

export default GuichetDepot;
