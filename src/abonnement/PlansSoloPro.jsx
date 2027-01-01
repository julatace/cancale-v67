// ═══════════════════════════════════════════════════════════════════════════
// SOLO ET PRO À L'ÉCRAN — 19 déc. 2026 (Julien : « on peut faire 20, et 25 »)
// ═══════════════════════════════════════════════════════════════════════════
// Remplace le compte vendeur par plateforme (9 nov.) et le compte de plus (13 nov.).
//   · `OffresSoloPro` : DEUX cartes — le nom, le prix, une ligne de ce qu'on a ;
//     Solo demande la plateforme en un toucher (quatre pastilles). Une carte entière
//     se touche pour la choisir (avant de payer) ; un abonné change d'offre ou de
//     plateforme depuis la même carte (confirmation : une fois tous les 30 jours).
//   · `BandeauCompteVendeur` : la ligne de la coque tant qu'un Solo n'a pas choisi
//     sa plateforme (rien n'est bridé avant SON choix) ; porte la feuille, que
//     Paramètres → Compte et abonnement → Abonnement ouvre aussi (`ouvrirQuelCompte`).
//   · `VentesHorsPlan` / `VentesAutresHorsPlan` : les ventes des plateformes hors
//     offre en APERÇU — 3 nettes, le reste flouté, `inert`, aucun geste ; le nombre
//     de colis à envoyer est DIT (un colis caché est un colis perdu). Rien n'est supprimé.
// La règle : api/_lib/plan-regle.js. L'état : src/abonnement/planVentes.js.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { FermeAuRetourUi } from '../ui/retour.jsx';   // (1er janv.) le « retour » et le glisser la ferment aussi
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) la mention TVA
import { createPortal } from 'react-dom';
import { PLATEFORMES_EXTENSION } from '../../api/_lib/plan-regle.js';   // (23 déc.) dérivées de la liste « Bientôt »
import { comptesHorsPlan, venteHorsPlan, OFFRES, PLATEFORMES, NOMS_PLATEFORMES_SOLO, plateformeValide, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, MOIS_PAYES_ANNUEL } from '../../api/_lib/plan-regle.js';
import { abonnementPublie, publierAbonnement, suivreAbonnement } from './etatAbonnement.js';
import { reglePlanCourante, suivrePlan } from './planVentes.js';
import { APERCU_LIGNES, bloquerGestes } from './apercu.js';
import './plans.css';
import { Bouton as BoutonNatif } from '../natif/Bouton.jsx';
import { Segmente } from '../natif/Segmente.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { BoutonBase } from '../composants/Bouton.jsx';

export const dateLongue = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const uidDe = (o) => String((o && o._acc && o._acc.vinted_user_id) || '');
const nomP = (p) => NOMS_PLATEFORMES_SOLO[p] || p;
// Le montant d'une carte, dans le format de la langue (« 20 € », « €20 ») : la valeur d'api/_lib/plan-offres.js.
// Toujours avec les centimes (« 20,00 € », « 25,00 € ») : les deux cartes s'écrivent pareil, comme les CGV.
export const montant = (centimes) => { try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(centimes / 100); } catch (_) { return `${(centimes / 100).toFixed(2)} €`; } };
// Le nom court sur la pastille (« Vestiaire ») ; le nom entier est lu (aria-label).
const NOM_COURT = { vestiaire: 'Vestiaire' };
// (20 déc., vitrine) Le prix calme d'une rangée : « 15 € » (les centimes seulement s'il y en a).
export const montantCourt = (centimes) => { const entier = centimes % 100 === 0; try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(centimes / 100); } catch (_) { return `${entier ? centimes / 100 : (centimes / 100).toFixed(2)} €`; } };

export const EVT_QUEL_COMPTE = 'vrm:quel-compte';
export function ouvrirQuelCompte() { try { window.dispatchEvent(new CustomEvent(EVT_QUEL_COMPTE)); } catch (_) {} }
// La plateforme Solo CHOISIE, telle que le serveur l'a rendue (`null` = pas choisie).
export function plateformeChoisie(x) {
  const c = x && typeof x === 'object' ? x.plateformeSolo : null;
  return c && plateformeValide(c.id) ? { id: c.id, prochainChangement: c.prochainChangement || null } : null;
}

function useAbonnementPublie() {
  const [x, setX] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setX), []);
  return x;
}
function useRegle() {
  const [r, setR] = React.useState(() => reglePlanCourante());
  React.useEffect(() => suivrePlan(setR), []);
  return r;
}

// (29 déc., revue api) Le refus du serveur dit DANS LA LANGUE choisie, par son code stable (`erreur`) — jamais sa phrase
// française ; la date du prochain changement au format de la langue. Code inconnu ⇒ la phrase du serveur, puis le texte générique.
const ERREURS_PLATEFORME = { aucun: 'plansErr.aucun', 'base-injoignable': 'plansErr.base', stripe: 'plansErr.stripe', extension: 'plansErr.extension',
  confirmation: 'plansErr.confirmation', pro: 'plansErr.tout', 'pro-illimite': 'plansErr.tout', proprietaire: 'plansErr.tout', plan: 'plansErr.tout', plateforme: 'plansErr.plateforme' };
export function messageRefusPlateforme(j) {
  const code = j && typeof j.erreur === 'string' ? j.erreur : '';
  if (code === 'trop-tot' && j.prochainChangement && Number.isFinite(Date.parse(j.prochainChangement))) {
    let date = '';
    try { date = new Date(j.prochainChangement).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { date = ''; }
    if (date) return tr('plansErr.tropTot', { date });
  }
  if (ERREURS_PLATEFORME[code]) return tr(ERREURS_PLATEFORME[code]);
  return (j && j.message) || tr('plans20.erreur');
}

// Envoie le choix au serveur (qui vérifie tout) ; rend { ok, message }.
// (22 déc., grille) `confirme` : SON toucher confirmé (exigé par le serveur pour les offres à 10 € et 20 €).
export async function choisirPlateforme(plateforme, enTete, { confirme = false } = {}) {
  try {
    const r = await fetch('/api/compte?mode=compte-vendeur', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(enTete ? enTete() : {}) }, body: JSON.stringify({ plateforme, ...(confirme ? { confirme: true } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.ok && j.plateformeSolo) {
      const x = abonnementPublie();
      if (x && typeof x === 'object') publierAbonnement({ ...x, plateformeSolo: j.plateformeSolo });
      // (29 déc., revue compte) Les droits (`droits.app`, `plateformes`) dépendent du site : la porte relit le serveur (cache compris).
      try { window.dispatchEvent(new Event('vrm-abonnement-relire')); } catch (_) {}
      return { ok: true };
    }
    return { ok: false, message: messageRefusPlateforme(j) };
  } catch (_) { return { ok: false, message: tr('plans20.horsLigne') }; }
}

// Les quatre pastilles de plateforme : UN toucher choisit. `attendre` : un changement trop tôt ⇒ les autres éteintes.
// (22 déc.) `liste` : les plateformes proposées (10 € et 20 € : celles ouvertes aux clients ; défaut : les quatre).
export function Pastilles({ valeur, onChange, attendre, desactive, logos = false, liste = PLATEFORMES }) {
  return (
    <div className={logos ? 'vrm-plan-pf vrm-plan-pf-logos' : 'vrm-plan-pf'} role="radiogroup" aria-label={tr('plans20.plateformeAria')} data-plateformes="">
      {liste.map((p) => {
        const coche = valeur === p;
        // (23 déc., train 6) Une plateforme « Bientôt » (hors `PLATEFORMES_EXTENSION`, dérivée de la liste « Bientôt ») ne se choisit pas.
        const bientot = !PLATEFORMES_EXTENSION.includes(p) && !coche;
        return (
          <button type="button" role="radio" aria-checked={coche} key={p} className="vrm-plan-pf-choix" data-plateforme={p} data-coche={coche ? '' : undefined} data-plateforme-bientot={bientot ? '' : undefined}
            disabled={desactive || bientot || (!!attendre && !coche)} onClick={(e) => { e.stopPropagation(); if (!coche && !bientot) onChange(p); }}
            aria-label={bientot ? `${nomP(p)} · ${tr('pf.bientot')}` : nomP(p)} title={logos ? (bientot ? `${nomP(p)} · ${tr('pf.bientot')}` : nomP(p)) : undefined}>
            <LogoSite site={p} taille={logos ? 20 : 16}/>{logos ? null : <span aria-hidden="true">{NOM_COURT[p] || nomP(p)}{bientot ? <small> · {tr('pf.bientot')}</small> : null}</span>}
          </button>
        );
      })}
    </div>
  );
}

// La feuille « Ta plateforme Solo » (bandeau de la coque, Paramètres → Compte et abonnement → Abonnement).
export function QuellePlateforme({ enTete, onFerme }) {
  const x = useAbonnementPublie();
  const ch = plateformeChoisie(x);
  const attendre = ch && ch.prochainChangement ? ch.prochainChangement : null;
  const [choix, setChoix] = React.useState(ch ? ch.id : '');
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { const f = (e) => { if (e.key === 'Escape') onFerme(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onFerme]);
  const valider = async () => {
    if (!choix || (ch && choix === ch.id)) return;
    setOccupe(true); setMsg('');
    const r = await choisirPlateforme(choix, enTete);
    setOccupe(false);
    if (r.ok) onFerme(); else setMsg(r.message);
  };
  return createPortal(
    <div className="vrm-plan-voile" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onFerme(); }}>
      <FermeAuRetourUi fermer={onFerme}/>
      <div className="vrm-plan-feuille" role="dialog" aria-modal="true" aria-labelledby="vrm-plan-titre" data-quelle-plateforme="" data-actuelle={ch ? ch.id : ''}>
        <div className="vrm-plan-feuille-titre" id="vrm-plan-titre">{tr('plans20.feuille.titre')}</div>
        <div className="vrm-plan-phrase">{tr('plans20.feuille.phrase')}</div>
        <Pastilles valeur={choix} onChange={setChoix} attendre={attendre} desactive={occupe}/>
        {attendre ? <div className="vrm-plan-phrase" data-prochain-changement="">{tr('plans20.prochain', { date: dateLongue(attendre) })}</div> : null}
        {msg && <div role="alert" className="vrm-plan-alerte">{msg}</div>}
        <div className="vrm-plan-actions">
          <BoutonBase variante="secondaire" onClick={onFerme}>{tr('plans20.plusTard')}</BoutonBase>
          <BoutonBase variante="primaire" data-valider-plateforme="" disabled={occupe || !choix || (ch && choix === ch.id)} onClick={valider}>{occupe ? tr('plans20.unInstant') : tr('plans20.feuille.valider')}</BoutonBase>
        </div>
      </div>
    </div>, document.body);
}

// La ligne de la coque + la feuille. Les anciennes props (`comptes`, `ventes`, `autres`) ne servent plus.
export function BandeauCompteVendeur({ enTete }) {
  const x = useAbonnementPublie();
  const [ouvert, setOuvert] = React.useState(false);
  React.useEffect(() => { const f = () => setOuvert(true); window.addEventListener(EVT_QUEL_COMPTE, f); return () => window.removeEventListener(EVT_QUEL_COMPTE, f); }, []);
  const manque = !!(x && x.plan === 'solo' && !plateformeChoisie(x));
  return (<>
    {manque && (
      <div className="vrm-bandeau-abo" role="status" data-bandeau-compte-vendeur="" data-bandeau-plateforme="">
        <span className="vrm-bandeau-abo-texte">{tr('plans20.bandeau')}</span>
        <BoutonNatif variante="texte" taille="compact" className="vrm-bandeau-abo-geste" onClick={() => setOuvert(true)}>{tr('plans20.choisir')}</BoutonNatif>
      </div>
    )}
    {ouvert && <QuellePlateforme enTete={enTete} onFerme={() => setOuvert(false)}/>}
  </>);
}

// Un bloc d'aperçu (3 nettes, le reste flouté, `inert`).
function BlocHors({ cle, site, nom, lignes, aEnvoyer, plateforme, onPro, attrs }) {
  return (
    <section key={cle} className="vrm-plan-bloc" {...attrs} data-hors-plan-n={lignes.length} data-hors-plan-a-envoyer={aEnvoyer} aria-label={tr('plans20.hors.titre', { site: nomP(site), nom })}>
      <div className="vrm-plan-bloc-tete">
        <h3 className="vrm-plan-bloc-titre">{tr('plans20.hors.titre', { site: nomP(site), nom })}</h3>
        <div className="vrm-plan-phrase">{tr('plans20.hors.phrase', { n: lignes.length, plateforme: nomP(plateforme) })}{aEnvoyer ? ' ' + tr('plans20.hors.colis', { n: aEnvoyer }) : ''}</div>
      </div>
      <ul className="vrm-plan-lignes">
        {/* (29 déc., revue compte) Les lignes nettes et quelques floutées : le nombre caché est déjà dit (`data-hors-plan-n`, la phrase). */}
        {lignes.slice(0, APERCU_LIGNES + 3).map((l, i) => (
          <li key={l.cle} className="vrm-plan-ligne" {...(i < APERCU_LIGNES ? {} : { 'data-apercu-floute': '', 'aria-hidden': 'true' })}>
            <span className="vrm-plan-ligne-titre">{l.titre || 'Article'}</span>
            <span className="vrm-plan-ligne-prix">{l.prix || ''}</span>
          </li>
        ))}
      </ul>
      <BoutonBase variante="secondaire" data-apercu-garde="" data-passer-pro="" onClick={onPro}>{tr('plans20.hors.pro', { prix: montant(PRIX_PRO_CENTIMES) })} <MentionTva/></BoutonBase>
    </section>
  );
}
const signatureBlocs = (blocs) => blocs.map((b) => b.lignes.slice(0, APERCU_LIGNES + 3).map((l) => l.cle).join(',')).join('|');
function useInert(ref, n, cle = '') {
  React.useEffect(() => { const r = ref.current; if (!r) return undefined; return bloquerGestes(r, null); }, [n]);
  // `inert` posé sur le DOM (React 18 ne connaît pas l'attribut) : ni focus, ni clic, ni lecture.
  // (29 déc., revue compte) Reposé quand les lignes changent (`n`, `cle`), plus à chaque rendu de la coque.
  React.useEffect(() => { const r = ref.current; if (r) r.querySelectorAll('[data-apercu-floute]').forEach((e) => { try { e.inert = true; } catch (_) {} e.setAttribute('inert', ''); }); }, [n, cle]);
}

// Les ventes Leboncoin / eBay / Vestiaire hors offre (« Tous » de Ventes). `lignes` :
// [{ cle, site, compteId, compte, titre, prix, aEnvoyer }] — déjà jugées hors offre (`venteAutreHorsPlan`).
export function VentesAutresHorsPlan({ lignes, onPro }) {
  const regle = useRegle();
  const blocs = React.useMemo(() => {
    const par = new Map();
    for (const l of Array.isArray(lignes) ? lignes : []) {
      if (!l || !l.compteId) continue;
      const k = l.site + ':' + l.compteId;
      const b = par.get(k) || { cle: k, site: l.site, compteId: l.compteId, nom: l.compte || (l.compteId === 'principal' ? 'compte principal' : `n° ${String(l.compteId).slice(0, 12)}`), lignes: [], aEnvoyer: 0 };
      b.lignes.push(l); if (l.aEnvoyer) b.aEnvoyer += 1;
      par.set(k, b);
    }
    return [...par.values()];
  }, [lignes]);
  const ref = React.useRef(null);
  useInert(ref, blocs.length, signatureBlocs(blocs));
  if (!blocs.length) return null;
  return (
    <div ref={ref} className="vrm-plan-hors" data-ventes-autres-hors-plan={blocs.length}>
      {blocs.map((b) => <BlocHors key={b.cle} cle={b.cle} site={b.site} nom={b.nom} lignes={b.lignes} aEnvoyer={b.aEnvoyer} plateforme={regle.plateforme} onPro={onPro}
        attrs={{ 'data-hors-plan-site': b.site, 'data-hors-plan-compte': b.compteId }}/>)}
    </div>
  );
}

// Les ventes VINTED hors offre (Solo sur une autre plateforme), en aperçu. `comptes` : [{uid, nom}] ;
// `aEnvoyer(o)` : la vente attend son colis (DIT, jamais caché).
export function VentesHorsPlan({ ventes, comptes, aEnvoyer, prix, onPro }) {
  const regle = useRegle();
  const blocs = React.useMemo(() => {
    if (!regle.bride || !Array.isArray(ventes)) return [];
    return comptesHorsPlan(regle, comptes).map((c) => {
      const u = String(c.uid);
      const siennes = ventes.filter((o) => uidDe(o) === u && venteHorsPlan(regle, u));
      return { uid: u, nom: c.nom, lignes: siennes.map((o, i) => ({ cle: String(o.transaction_id != null ? o.transaction_id : i), titre: o.title, prix: prix ? prix(o) : '' })), aEnvoyer: aEnvoyer ? siennes.filter(aEnvoyer).length : 0 };
    }).filter((b) => b.lignes.length);
  }, [regle, ventes, comptes, aEnvoyer, prix]);
  const ref = React.useRef(null);
  useInert(ref, blocs.length, signatureBlocs(blocs));
  if (!blocs.length) return null;
  return (
    <div ref={ref} className="vrm-plan-hors" data-ventes-hors-plan={blocs.length}>
      {blocs.map((b) => <BlocHors key={b.uid} cle={b.uid} site="vinted" nom={b.nom} lignes={b.lignes} aEnvoyer={b.aEnvoyer} plateforme={regle.plateforme} onPro={onPro}
        attrs={{ 'data-hors-plan-compte': b.uid }}/>)}
    </div>
  );
}

// (21 déc.) Les cartes des offres (`OffresSoloPro`), la vitrine (`HerosOffres`) et `phraseEssai` vivent dans ./OffresVitrine.jsx :
// Paramètres → Compte et abonnement → Abonnement les charge avec son écran ; App (les ventes hors offre, au démarrage) ne charge plus leurs textes.

// ── (1er déc., lot formule-annuelle — Julien : « 2 mois offerts ») MENSUEL / ANNUEL ─────────────────────────────────
// L'option annuelle d'un plan, telle que le serveur l'a rendue (`offres.<plan>.annuel`) : ouverte ⇒ { texte, moisOfferts },
// sinon null. Le serveur ne l'ouvre que si le prix Stripe existe et vaut 10 × le mois : sans lui, RIEN ne se montre.
export function annuelDe(x, plan = 'pro') {
  const a = x && x.offres && x.offres[plan] && x.offres[plan].annuel;
  return a && a.ouvert === true && typeof a.texte === 'string' && a.texte ? { texte: a.texte, moisOfferts: Number.isFinite(a.moisOfferts) ? a.moisOfferts : 2 } : null;
}
// Le choix Mensuel / Annuel avant de payer. Rien quand l'annuel n'est pas ouvert (jamais un bouton mort).
// `remiseMensuel` : il a une remise de filleul (−10 % le 1er mois), qui ne vaut que pour le mensuel — dit, en une ligne.
export function ChoixFormule({ x, plan = 'pro', valeur, onChange, remiseMensuel = false, compact = false }) {
  const a = annuelDe(x, plan);
  if (!a) return null;
  // (20 déc., vitrine) En tête de la liste : Mensuel | Annuel, « 2 mois offerts » sur l'annuel ; les prix des rangées suivent.
  if (compact) return (
    <div className="vrm-plan-formule vrm-plan-formule-compacte" data-formule-choix={valeur}>
      <div className="vrm-plan-bascule" role="radiogroup" aria-label={tr('formule.libelle')}>
        {[['mensuel', tr('formule.mensuel'), null], ['annuel', tr('formule.annuel'), tr('vitrine.moisOfferts', { n: a.moisOfferts })]].map(([cle, lib, tag]) => (
          <button type="button" key={cle} role="radio" aria-checked={valeur === cle} data-formule={cle} className="vrm-plan-bascule-choix" onClick={() => onChange(cle)}>
            <span>{lib}</span>{tag ? <span className="vrm-plan-bascule-tag" data-formule-prix="">{tag}</span> : null}
          </button>
        ))}
      </div>
      {valeur === 'annuel' && remiseMensuel ? <div className="vrm-plan-phrase" data-formule-remise="">{tr('formule.remiseMensuel')}</div> : null}
    </div>
  );
  return (
    <div className="vrm-plan-formule" data-formule-choix={valeur}>
      <Segmente libelle={tr('formule.libelle')} valeur={valeur} onChange={onChange}
        options={[{ cle: 'mensuel', libelle: tr('formule.mensuel'), attrs: { 'data-formule': 'mensuel' } }, { cle: 'annuel', libelle: tr('formule.annuel'), attrs: { 'data-formule': 'annuel' } }]}/>
      <div className="vrm-plan-phrase" data-formule-prix="">{tr('formule.prixAn', { prix: a.texte, n: a.moisOfferts })} <MentionTva x={x}/></div>
      {valeur === 'annuel' && remiseMensuel ? <div className="vrm-plan-phrase" data-formule-remise="">{tr('formule.remiseMensuel')}</div> : null}
    </div>
  );
}
