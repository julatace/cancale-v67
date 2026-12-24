// ── src/ebay/Demarrage.jsx — « BIEN DÉMARRER SUR eBAY » EN 3 ÉTAPES, ET « eBAY À JOUR IL Y A 2 MIN » (23 déc., lot ebay-bases) ───────
// Règles : src/ebay/demarrage.js (pures, auditées). Ici seulement les lectures (PROJETÉES : jamais `select=data`, §4.4) et les
// appels à la route eBay de l'app, UN à la fois, page visible :
//   · étape 3 « Importer » : pour chaque compte eBay relié, `importannonces` (toutes ses annonces, au-delà de 1 000) puis
//     `historique` (ses ventes passées), jusqu'à « fini » ; une pause (eBay freine, base) attend SON toucher « Réessayer » ;
//     annonces rangées ⇒ `vrm:ext {type:'maj', quoi:'ebay'}` : la numérotation de l'app repart seule (src/articles/numerosSites.js) ;
//   · « eBay à jour il y a 2 min » : la date de la lecture la plus ancienne des comptes, et « Actualiser » (la synchro de chaque
//     compte ; plus de 1 000 annonces ⇒ l'import complet repart).
// Une phrase visible par bloc ; le reste sous « Pourquoi ? ». Trois états partout : undefined lecture · null pas su (« — ») · lu.
import React from 'react';
import { tr, nombre, date as dateLangue } from '../i18n/index.js';
import { lireTout, enTeteSession, corpsCompteEbay } from '../App.jsx';
import { ListeGroupee, LigneListe, IconeV3 } from '../natif/v3.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { comptesDuRegistre, importsParCompte, etapesDemarrage, demarrageFini, prochainAppel, fraicheurEbay, minutesDepuis } from './demarrage.js';
import './demarrage.css';

const Q_COMPTES = 'id=eq.ebay_comptes&select=c:data->comptes';
const Q_ANNONCES = 'id=like.import_ebay_annonces%25&select=id,fini:data->>fini,complet:data->>complet,lues:data->>lues,total:data->>total,cause:data->>cause';
const Q_VENTES = 'id=like.import_ebay%25&select=id,fini:data->ventes->>fini,lus:data->ventes->>lus,borne:data->>borne,raisonFin:data->>raisonFin,cause:data->>cause';
const Q_LISTES = 'id=like.ebay_listings%25&select=id,at:data->>capturedAt';
const APPELS_MAX = 60;
const lire = (q) => lireTout(q).then((r) => (Array.isArray(r) ? r : null), () => null);
const signalerEbay = () => { try { window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'ebay' } })); } catch (_) {} };

async function appeler(action, compte, extra = {}) {
  try {
    const r = await fetch('/api/ebay', { method: 'POST', headers: { 'content-type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action, ...corpsCompteEbay(compte), ...extra }) });
    let j = null; try { j = await r.json(); } catch (_) {}
    return { ok: r.ok && !!(j && j.ok), corps: j || {} };
  } catch (_) { return null; }
}

// Les lectures de la carte : { comptes, imports, fraiche } ; `relire()` les refait.
export function useEtatEbayDemarrage(actif) {
  const [etat, setEtat] = React.useState({ comptes: undefined, rowsA: undefined, rowsV: undefined, rowsL: undefined });
  const [tour, setTour] = React.useState(0);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    Promise.all([lire(Q_COMPTES), lire(Q_ANNONCES), lire(Q_VENTES), lire(Q_LISTES)]).then(([c, a, v, l]) => {
      if (mort) return;
      // `import_ebay%` attrape aussi `import_ebay_annonces*` : la règle ne garde que les lignes de l'historique (compteDeLigne).
      setEtat({ comptes: comptesDuRegistre(c), rowsA: a, rowsV: v ? v.filter((x) => !/^import_ebay_annonces/.test(String(x && x.id))) : v, rowsL: l });
    });
    return () => { mort = true; };
  }, [actif, tour]);
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && (d.quoi === 'ebay' || d.quoi === 'import')) setTour((t) => t + 1); };
    window.addEventListener('vrm:ext', f);
    return () => window.removeEventListener('vrm:ext', f);
  }, []);
  const imports = importsParCompte(etat.comptes, etat.rowsA, etat.rowsV);
  const fraiche = Array.isArray(etat.comptes) && Array.isArray(etat.rowsL) ? fraicheurEbay(etat.rowsL, etat.comptes) : etat.rowsL === undefined || etat.comptes === undefined ? undefined : null;
  return { comptes: etat.comptes, imports, fraiche, relire: React.useCallback(() => setTour((t) => t + 1), []) };
}

const ICONE_ETAT = { fait: 'coche' };
function Puce({ n, etat }) {
  return <span className={'ebd-puce is-' + etat} aria-hidden="true">{ICONE_ETAT[etat] ? <IconeV3 nom="coche" taille={14}/> : n}</span>;
}

// La carte des 3 étapes. `relie` / `politiques` : ceux de l'onglet (src/ecrans/EspaceEbay.jsx) ; `onRelier` : relier ou régler.
export function DemarrageEbay({ relie, politiques, onRelier = null, onPolitiques = null, lecture = null }) {
  const lu = lecture || { imports: undefined, relire: () => {} };
  const { imports, relire } = lu;
  const etapes = etapesDemarrage({ relie, politiques, imports });
  const [enCours, setEnCours] = React.useState(false);
  const [relance, setRelance] = React.useState(0);
  const cours = React.useRef(false);
  const prochain = relie === true ? prochainAppel(imports) : null;
  const cle = prochain ? prochain.compte + ':' + prochain.action : '';
  // UN appel à la fois, page visible ; chaque réponse relit l'état avant le suivant (la règle choisit, jamais l'écran).
  React.useEffect(() => {
    if (!cle || cours.current) return undefined;
    let mort = false;
    cours.current = true; setEnCours(true);
    (async () => {
      let suivant = prochain;
      for (let i = 0; i < APPELS_MAX && suivant && !mort; i++) {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') break;
        const r = await appeler(suivant.action, suivant.compte);
        if (!r || !r.ok) break;
        const e = r.corps.etat || {};
        if (suivant.action === 'importannonces' && (e.fini || r.corps.deja)) signalerEbay();
        if (e.cause || r.corps.deja || e.fini || e.etat === 'fini') break;   // l'état relu choisit la suite
        await new Promise((ok) => setTimeout(ok, 1200));
      }
      cours.current = false;
      if (!mort) { setEnCours(false); relire(); }
    })();
    return () => { mort = true; cours.current = false; };
  }, [cle, relance]);   // eslint-disable-line react-hooks/exhaustive-deps
  const reessayer = async () => {
    const x = Array.isArray(imports) ? imports.find((y) => (y.annonces && y.annonces.cause) || (y.ventes && y.ventes.cause)) : null;
    if (!x || cours.current) return;
    cours.current = true; setEnCours(true);
    await appeler(x.annonces && x.annonces.cause ? 'importannonces' : 'historique', x.compte);
    cours.current = false; setEnCours(false); relire(); setRelance((n) => n + 1);
  };
  if (relie !== true || demarrageFini(etapes)) return null;
  const faits = etapes.filter((x) => x.etat === 'fait').length;
  const valeur = (x) => {
    if (x.etat === 'fait') {
      // (24 déc., audit train 7 I4) « Fait » à droite pour les trois étapes ; le détail de l'import (« 1 200 · depuis le 1 mars 2024 »)
      // passe SOUS le titre (`detailImport`) : à 360 il était coupé (« Importer ann… 1200 · depui… »).
      return tr('ebd.fait');
    }
    // « Pas su » : jamais « oui » ni « non » ; l'étape « Tes règles de vente » se touche pour vérifier chez eBay.
    if (x.etat === 'passu') return x.cle === 'politiques' ? tr('ebd.averifier') : '—';
    if (x.etat === 'encours' && x.cle === 'importer') return Number.isInteger(x.annonces) && x.annonces > 0 ? tr('ebd.importer.lues', { n: nombre(x.annonces) }) : tr('ebd.lecture');
    if (x.etat === 'encours') return <span className="n-v4-os ebd-os" aria-hidden="true"/>;
    if (x.etat === 'pause') return tr('ebd.importer.pause');
    if (x.cle === 'politiques') return tr('ebd.politiques.' + (x.manque[0] || 'retour'));
    return null;
  };
  const detailImport = (x) => (x.cle === 'importer' && x.etat === 'fait' && Number.isInteger(x.annonces)
    ? (x.depuis ? tr('ebd.importer.faitDepuis', { n: nombre(x.annonces), date: dateLangue(x.depuis) }) : tr('ebd.importer.fait', { n: nombre(x.annonces) })) : null);
  const geste = (x) => {
    if (x.cle === 'relier' && x.etat === 'afaire') return onRelier;
    if (x.cle === 'politiques' && (x.etat === 'afaire' || x.etat === 'passu')) return onPolitiques || onRelier;
    if (x.cle === 'importer' && x.etat === 'pause') return enCours ? null : reessayer;
    return null;
  };
  return (
    <section className="ebd" data-ebay-demarrage={faits} data-ebay-demarrage-import={(etapes[2] && etapes[2].etat) || ''} aria-busy={enCours ? 'true' : undefined}>
      <div className="ebd-tete"><b>{tr('ebd.demarrer.titre')}</b><small data-ebay-demarrage-progres="">{tr('ebd.progres', { n: faits })}</small></div>
      <ListeGroupee attrs={{ 'data-ebay-demarrage-etapes': '' }}>
        {etapes.map((x, i) => {
          const g = geste(x);
          return <LigneListe key={x.cle} icone={<Puce n={i + 1} etat={x.etat}/>} titre={tr('ebd.e.' + x.cle)} valeur={valeur(x)} fin={g ? 'chevron' : null} onClick={g}
            sous={detailImport(x) || (x.cle === 'importer' && x.incomplet ? tr('ebd.importer.incomplet') : x.cle === 'importer' && x.comptes > 1 ? tr('ebd.importer.comptes', { n: x.comptes }) : null)}
            className={'ebd-ligne is-' + x.etat} attrsCorps={{ 'data-ebay-etape': x.cle, 'data-etat': x.etat, 'data-n': x.annonces != null ? x.annonces : undefined, 'data-depuis': x.depuis || undefined }}/>;
        })}
      </ListeGroupee>
      <Pourquoi attrs={{ 'data-ebay-demarrage-pourquoi': '' }}>{tr('ebd.pourquoi')}</Pourquoi>
    </section>
  );
}

// « eBay à jour il y a 2 min » + « Actualiser ». `lecture` : useEtatEbayDemarrage(...).
export function FraicheurEbay({ lecture }) {
  const { fraiche, comptes, relire } = lecture;
  const [occupe, setOccupe] = React.useState(false);
  const [, battre] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { const t = setInterval(battre, 30000); return () => clearInterval(t); }, []);
  const actualiser = async () => {
    if (occupe || !Array.isArray(comptes)) return;
    setOccupe(true);
    for (const k of comptes) {
      const r = await appeler('sync', k);
      // Plus de 1 000 annonces : la synchro n'en lit qu'une partie ⇒ l'import complet repart, un appel à la fois.
      if (r && r.ok && r.corps.complet && r.corps.complet.annonces === false) {
        let depart = true;
        for (let i = 0; i < APPELS_MAX; i++) {
          const x = await appeler('importannonces', k, depart ? { depuisDebut: true } : {});
          depart = false;
          const e = x && x.ok ? (x.corps.etat || {}) : null;
          if (!e || e.fini || e.cause || x.corps.deja) break;
          await new Promise((ok) => setTimeout(ok, 1200));
        }
      }
    }
    signalerEbay(); relire(); setOccupe(false);
  };
  const min = minutesDepuis(fraiche);
  const texte = occupe ? tr('ebd.fraiche.lecture') : fraiche === undefined ? tr('ebd.lecture') : min == null ? tr('ebd.fraiche.passu') : min < 1 ? tr('ebd.fraiche.instant') : min < 60 ? tr('ebd.fraiche.min', { n: min }) : min < 1440 ? tr('ebd.fraiche.h', { n: Math.floor(min / 60) }) : tr('ebd.fraiche.j', { n: Math.floor(min / 1440) });
  return (
    <div className="ebd-fraiche" data-ebay-fraiche={min == null ? (fraiche === undefined ? 'lecture' : 'passu') : String(min)} aria-live="polite">
      <span className="ebd-fraiche-t">{texte}</span>
      <button type="button" className="sb-lien ebd-actualiser" onClick={actualiser} disabled={occupe || !Array.isArray(comptes)} aria-busy={occupe ? 'true' : undefined} data-ebay-actualiser-accueil="">{tr('ebd.actualiser')}</button>
    </div>
  );
}
