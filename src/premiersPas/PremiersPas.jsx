// ═══════════════════════════════════════════════════════════════════════════
// « PREMIERS PAS » — LA PAGE ET LA CARTE (15 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (étapes, preuves, qui voit la carte) : ./regle.js ; les lectures : ./usePremiersPas.js. Ici seulement ce qui se
// dessine, en composants natifs (docs/design/NATIF.md) :
//   · `EcranPremiersPas` (`?tab=premierspas`, menu du compte) : la progression, l'étape en cours (une petite scène,
//     UN bouton plein qui mène au geste), puis toutes les étapes — une coche SEULEMENT quand VRM l'a constaté ;
//   · `CartePremiersPas` (Aujourd'hui) : « Premiers pas · 6 sur 9 », l'étape suivante, son « × » (pour de bon).
// Rien n'est coché par un toucher : un toucher OUVRE le geste (extension, vinted.fr, Mes comptes…). Rien ne s'ouvre seul.
// Le mouvement : la scène de l'étape en cours se dessine une fois (≤ 900 ms), une coche qui vient d'être PROUVÉE entre en
// douceur ; `prefers-reduced-motion` ⇒ tout est posé.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Groupe, Rangee, Progression, Actions, Pourquoi, BoutonIcone, Glyphe, LogoSite } from '../natif/index.js';
import { Icon, load, save, useStateCle, useEstProprietaire, AUTH, ouvrirEmailsRelier } from '../App.jsx';
import { LIEN_RELIER_EBAY } from '../liensEcrans.js';
import { CLE_BIEN_DEMARRER, reglageMasque } from '../bienDemarrer/regle.js';
import { exempleActif } from '../modeExemple.js';
import { usePremiersPas } from './usePremiersPas.js';
import { LIENS_PREMIERS_PAS, carteAMontrer, clePhrase, requise } from './regle.js';
import './premiers-pas.css';

const SITES = new Set(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
const ICONES = { extension: 'device', brancher: 'link', achats: 'cart', kops: 'pulse', emails: 'mail', abonnement: 'wallet' };

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
const ouvrirSite = (url) => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} };
// LE geste d'une étape : il OUVRE, il ne coche rien.
export function faireGeste(geste) {
  if (geste === 'brancher') return aller('?tab=extension');
  if (geste === 'comptes') return aller('?tab=vintedaccounts');
  if (geste === 'ebay') return aller(LIEN_RELIER_EBAY);
  if (geste === 'emails') { try { ouvrirEmailsRelier('adresses'); } catch (_) {} return aller('?tab=emails'); }
  if (geste === 'abonnement') return aller('?tab=settings&reglage=abonnement');
  if (LIENS_PREMIERS_PAS[geste]) return ouvrirSite(LIENS_PREMIERS_PAS[geste]);
  return undefined;
}

const iconeEtape = (cle, taille = 22) => (SITES.has(cle) ? <span className="pp-logo"><LogoSite site={cle} taille={taille}/></span> : <Icon name={ICONES[cle] || 'check'} size={taille}/>);
const phrase = (x) => tr(clePhrase(x), { n: x.n || 0, total: x.total || 0, compte: x.compte || '', jours: x.jours == null ? '' : x.jours });

// Les coches qui viennent de passer « faites » SOUS SES YEUX (pas celles déjà faites à l'ouverture).
function useNeuves(etapes) {
  const avant = React.useRef(null);
  const [neuves, setNeuves] = React.useState(() => new Set());
  const cle = etapes.map((x) => x.cle + ':' + x.etat).join('|');
  React.useEffect(() => {
    const prec = avant.current;
    avant.current = new Map(etapes.map((x) => [x.cle, x.etat]));
    if (!prec) return;
    const n = etapes.filter((x) => x.etat === 'fait' && prec.get(x.cle) && prec.get(x.cle) !== 'fait').map((x) => x.cle);
    if (n.length) setNeuves((s) => new Set([...s, ...n]));
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return neuves;
}

// La petite scène de l'étape en cours : quelques traits qui se dessinent une fois (CSS), à l'encre du thème.
function Scene({ cle }) {
  const p = { className: 'pp-scene', viewBox: '0 0 160 72', 'aria-hidden': 'true', 'data-pp-scene': cle };
  const site = SITES.has(cle) || cle === 'kops' || cle === 'achats';
  if (cle === 'extension') return (
    <svg {...p}><rect x="22" y="10" width="116" height="52" rx="10" className="pp-t pp-t1"/><path d="M22 24h116" className="pp-t pp-t2"/>
      <path d="M112 36h8a4 4 0 1 1 0 8h-8v8h-12v-8a4 4 0 1 0-8 0v8" className="pp-t pp-t3 pp-fort"/></svg>
  );
  if (cle === 'brancher') return (
    <svg {...p}><path d="M20 36h34" className="pp-t pp-t1"/><rect x="54" y="26" width="18" height="20" rx="4" className="pp-t pp-t2"/>
      <path d="M72 31h8M72 41h8" className="pp-t pp-t2"/><rect x="92" y="24" width="22" height="24" rx="5" className="pp-t pp-t3 pp-fort"/><path d="M114 36h26" className="pp-t pp-t3 pp-fort"/></svg>
  );
  if (cle === 'emails') return (
    <svg {...p}><rect x="40" y="14" width="80" height="46" rx="8" className="pp-t pp-t1"/><path d="M42 18l38 26 38-26" className="pp-t pp-t2"/>
      <path d="M104 50l6 6 12-14" className="pp-t pp-t3 pp-fort"/></svg>
  );
  if (cle === 'abonnement') return (
    <svg {...p}><rect x="38" y="16" width="84" height="44" rx="8" className="pp-t pp-t1"/><path d="M38 28h84" className="pp-t pp-t2"/>
      <path d="M50 46h22" className="pp-t pp-t3 pp-fort"/></svg>
  );
  if (site) return (
    <svg {...p}><rect x="14" y="16" width="132" height="46" rx="8" className="pp-t pp-t1"/><path d="M14 28h132M26 10h34l6 6" className="pp-t pp-t2"/>
      {[0, 1, 2].map((i) => <rect key={i} x={30 + i * 38} y="36" width="28" height="18" rx="4" className="pp-t pp-t3 pp-fort"/>)}</svg>
  );
  return null;
}

// ── LA PAGE ──────────────────────────────────────────────────────────────────
export function EcranPremiersPas({ comptesVinted, ecarte }) {
  useLangue();
  const etat = usePremiersPas({ comptesVinted, ecarte });
  const neuves = useNeuves(etat.etapes);
  const req = etat.etapes.filter(requise);
  const autres = etat.etapes.filter((x) => !requise(x));
  const cour = etat.etapes.find((x) => x.cle === etat.courante) || null;
  const pct = etat.total ? Math.round((etat.faites / etat.total) * 100) : 0;
  const ligne = (x) => {
    const fait = x.etat === 'fait';
    const peut = !fait && x.etat !== 'lecture' && x.etat !== 'attend';
    return (
      <Rangee key={x.cle} icone={iconeEtape(x.cle)} titre={tr('pp.t.' + x.cle)} sousTitre={phrase(x)}
        fin={fait ? 'coche' : peut ? 'chevron' : undefined} onClick={peut ? () => faireGeste(x.geste) : undefined}
        attrs={{ 'data-pp-etape': x.cle, 'data-pp-etat': x.etat, ...(fait && neuves.has(x.cle) ? { 'data-pp-neuf': '' } : {}) }}/>
    );
  };
  return (
    <Page titre={tr('pp.titre')} attrs={{ 'data-premiers-pas': `${etat.faites}/${etat.total}`, 'data-pp-fini': etat.fini ? '1' : '0' }}>
      <Progression pct={etat.enLecture && !etat.faites ? null : pct} texte={etat.enLecture ? tr('pp.s.lecture') : tr('pp.rang', { n: etat.faites, total: etat.total })}
        attrs={{ 'data-pp-progression': String(etat.faites) }}/>
      {etat.fini ? (
        <Groupe attrs={{ 'data-pp-tout': '' }}>
          <div className="pp-courante pp-fini" role="status">
            <span className="pp-fini-coche" aria-hidden="true"><Glyphe nom="check" taille={26}/></span>
            <h2 className="pp-courante-titre">{tr('pp.fini')}</h2>
          </div>
        </Groupe>
      ) : cour ? (
        <Groupe attrs={{ 'data-pp-courante': cour.cle }}>
          <div className="pp-courante" key={cour.cle}>
            <Scene cle={cour.cle}/>
            <h2 className="pp-courante-titre">{tr('pp.t.' + cour.cle)}</h2>
            <p className="pp-courante-phrase">{phrase(cour)}</p>
            <Actions elements={[{ cle: 'geste', plein: true, icone: <Icon name="chevron" size={18}/>, libelle: tr('pp.b.' + cour.geste), onClick: () => faireGeste(cour.geste), attrs: { 'data-pp-geste': cour.geste } }]}/>
          </div>
        </Groupe>
      ) : null}
      <Groupe titre={tr('pp.g.etapes')} attrs={{ 'data-pp-liste': '' }}>{req.map(ligne)}</Groupe>
      {autres.length ? <Groupe titre={tr('pp.g.autres')} attrs={{ 'data-pp-autres': '' }}>{autres.map(ligne)}</Groupe> : null}
      <Pourquoi>{tr('pp.pourquoi')}</Pourquoi>
    </Page>
  );
}

// ── LA CARTE D'AUJOURD'HUI ───────────────────────────────────────────────────
// Montée seulement pour un compte NOUVEAU (la coque l'a déjà vérifié) : les lectures ne partent que là.
function CarteLue({ comptesVinted, onMasquer }) {
  useLangue();
  const etat = usePremiersPas({ comptesVinted });
  const proprio = useEstProprietaire();
  const montrer = carteAMontrer({ etat, reglage: load(CLE_BIEN_DEMARRER, null), proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif() });
  if (!montrer) return null;
  const cour = etat.etapes.find((x) => x.cle === etat.courante) || null;
  return (
    <Groupe titre={tr('pp.titre') + ' · ' + tr('pp.rang', { n: etat.faites, total: etat.total })}
      action={<BoutonIcone libelle={tr('pp.masquer')} icone={<Glyphe nom="close" taille={16}/>} onClick={onMasquer} attrs={{ 'data-pp-masquer': '' }}/>}
      attrs={{ 'data-pp-carte': `${etat.faites}/${etat.total}` }}>
      <Progression pct={etat.total ? Math.round((etat.faites / etat.total) * 100) : 0}/>
      {cour ? <Rangee icone={iconeEtape(cour.cle)} titre={tr('pp.t.' + cour.cle)} sousTitre={phrase(cour)} fin="chevron"
        onClick={() => aller('?tab=premierspas')} attrs={{ 'data-pp-carte-suivante': cour.cle }}/> : null}
    </Groupe>
  );
}
export function CartePremiersPas({ comptesVinted, bienDemarrer = false }) {
  const proprio = useEstProprietaire();
  const [reglage, setReglage] = useStateCle(CLE_BIEN_DEMARRER, () => load(CLE_BIEN_DEMARRER, null));
  // Les conditions qui ne demandent aucune lecture, d'abord : rien n'est lu pour Julien, un compte d'avant ou une carte fermée.
  const avant = carteAMontrer({ etat: { total: 1 }, reglage, proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), bienDemarrer });
  if (!avant) return null;
  return <CarteLue comptesVinted={comptesVinted} onMasquer={() => { const v = reglageMasque(); save(CLE_BIEN_DEMARRER, v); setReglage(v); }}/>;
}
export default EcranPremiersPas;
