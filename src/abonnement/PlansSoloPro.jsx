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
//     Paramètres → Abonnement ouvre aussi (`ouvrirQuelCompte`).
//   · `VentesHorsPlan` / `VentesAutresHorsPlan` : les ventes des plateformes hors
//     offre en APERÇU — 3 nettes, le reste flouté, `inert`, aucun geste ; le nombre
//     de colis à envoyer est DIT (un colis caché est un colis perdu). Rien n'est supprimé.
// La règle : api/_lib/plan-regle.js. L'état : src/abonnement/planVentes.js.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { comptesHorsPlan, venteHorsPlan, OFFRES, PLATEFORMES, NOMS_PLATEFORMES_SOLO, plateformeValide, PRIX_EXTENSION_CENTIMES, PRIX_SOLO_CENTIMES, PRIX_PRO_CENTIMES, MOIS_PAYES_ANNUEL } from '../../api/_lib/plan-regle.js';
import { abonnementPublie, publierAbonnement, suivreAbonnement } from './etatAbonnement.js';
import { reglePlanCourante, suivrePlan } from './planVentes.js';
import { APERCU_LIGNES, bloquerGestes } from './apercu.js';
import './plans.css';
import { Bouton as BoutonNatif } from '../natif/Bouton.jsx';
import { Segmente } from '../natif/Segmente.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { BoutonBase } from '../composants/Bouton.jsx';

const dateLongue = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const uidDe = (o) => String((o && o._acc && o._acc.vinted_user_id) || '');
const nomP = (p) => NOMS_PLATEFORMES_SOLO[p] || p;
// Le montant d'une carte, dans le format de la langue (« 20 € », « €20 ») : la valeur d'api/_lib/plan-offres.js.
// Toujours avec les centimes (« 20,00 € », « 25,00 € ») : les deux cartes s'écrivent pareil, comme les CGV.
const montant = (centimes) => { try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(centimes / 100); } catch (_) { return `${(centimes / 100).toFixed(2)} €`; } };
// Le nom court sur la pastille (« Vestiaire ») ; le nom entier est lu (aria-label).
const NOM_COURT = { vestiaire: 'Vestiaire' };
// (20 déc., vitrine) Le prix calme d'une rangée : « 15 € » (les centimes seulement s'il y en a).
const montantCourt = (centimes) => { const entier = centimes % 100 === 0; try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(centimes / 100); } catch (_) { return `${entier ? centimes / 100 : (centimes / 100).toFixed(2)} €`; } };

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

// Envoie le choix au serveur (qui vérifie tout) ; rend { ok, message }.
export async function choisirPlateforme(plateforme, enTete) {
  try {
    const r = await fetch('/api/compte?mode=compte-vendeur', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(enTete ? enTete() : {}) }, body: JSON.stringify({ plateforme }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.ok && j.plateformeSolo) {
      const x = abonnementPublie();
      if (x && typeof x === 'object') publierAbonnement({ ...x, plateformeSolo: j.plateformeSolo });
      return { ok: true };
    }
    return { ok: false, message: (j && j.message) || tr('plans20.erreur') };
  } catch (_) { return { ok: false, message: tr('plans20.horsLigne') }; }
}

// Les quatre pastilles de plateforme : UN toucher choisit. `attendre` : un changement trop tôt ⇒ les autres éteintes.
function Pastilles({ valeur, onChange, attendre, desactive, logos = false }) {
  return (
    <div className={logos ? 'vrm-plan-pf vrm-plan-pf-logos' : 'vrm-plan-pf'} role="radiogroup" aria-label={tr('plans20.plateformeAria')} data-plateformes="">
      {PLATEFORMES.map((p) => {
        const coche = valeur === p;
        return (
          <button type="button" role="radio" aria-checked={coche} key={p} className="vrm-plan-pf-choix" data-plateforme={p} data-coche={coche ? '' : undefined}
            disabled={desactive || (!!attendre && !coche)} onClick={(e) => { e.stopPropagation(); if (!coche) onChange(p); }}
            aria-label={nomP(p)} title={logos ? nomP(p) : undefined}>
            <LogoSite site={p} taille={logos ? 20 : 16}/>{logos ? null : <span aria-hidden="true">{NOM_COURT[p] || nomP(p)}</span>}
          </button>
        );
      })}
    </div>
  );
}

// La feuille « Ta plateforme Solo » (bandeau de la coque, Paramètres → Abonnement).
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
        {lignes.map((l, i) => (
          <li key={l.cle} className="vrm-plan-ligne" {...(i < APERCU_LIGNES ? {} : { 'data-apercu-floute': '', 'aria-hidden': 'true' })}>
            <span className="vrm-plan-ligne-titre">{l.titre || 'Article'}</span>
            <span className="vrm-plan-ligne-prix">{l.prix || ''}</span>
          </li>
        ))}
      </ul>
      <BoutonBase variante="secondaire" data-apercu-garde="" data-passer-pro="" onClick={onPro}>{tr('plans20.hors.pro', { prix: montant(PRIX_PRO_CENTIMES) })}</BoutonBase>
    </section>
  );
}
function useInert(ref, n) {
  React.useEffect(() => { const r = ref.current; if (!r) return undefined; return bloquerGestes(r, null); }, [n]);
  // `inert` posé sur le DOM (React 18 ne connaît pas l'attribut) : ni focus, ni clic, ni lecture.
  React.useEffect(() => { const r = ref.current; if (r) r.querySelectorAll('[data-apercu-floute]').forEach((e) => { try { e.inert = true; } catch (_) {} e.setAttribute('inert', ''); }); });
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
  useInert(ref, blocs.length);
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
  useInert(ref, blocs.length);
  if (!blocs.length) return null;
  return (
    <div ref={ref} className="vrm-plan-hors" data-ventes-hors-plan={blocs.length}>
      {blocs.map((b) => <BlocHors key={b.uid} cle={b.uid} site="vinted" nom={b.nom} lignes={b.lignes} aEnvoyer={b.aEnvoyer} plateforme={regle.plateforme} onPro={onPro}
        attrs={{ 'data-hors-plan-compte': b.uid }}/>)}
    </div>
  );
}

// ── LES DEUX CARTES (Paramètres → Abonnement) ──────────────────────────────
// `x` : la réponse du serveur. Avant de payer (`x.plan` absent) : les cartes se TOUCHENT pour choisir l'offre
// (`choix`, `onChoix`) et Solo demande la plateforme (`plateforme`, `onPlateforme`) ; le seul bouton plein de
// l'écran (payer) est dessous, chez l'appelant. Abonné : sa carte porte « Ton offre » ; l'autre, un bouton
// secondaire (`onChoisirPro` / `onChoisirSolo(plateforme)`) ; une autre pastille de Solo = changer de plateforme.
export function OffresSoloPro({ x, choix, onChoix, plateforme, onPlateforme, prixActuel, onChoisirPro, onChoisirSolo, onChangerPlateforme, occupe, formule = 'mensuel', quotas = null }) {
  // (20 déc., offres 10/15/20) TROIS offres payantes : Extension 10 €, Une plateforme 15 € (`solo`), Toutes 20 € (`pro`).
  // (20 déc., vitrine — Julien : « c'est immense », « ça ne donne pas envie ») UNE LISTE COMPACTE : une rangée par offre
  // (le nom et une ligne à gauche, le prix calme à droite), le Gratuit en tête, la diode sur l'offre choisie ; les quatre
  // plateformes (logos) n'apparaissent que sous « Une plateforme » choisie.
  const plan = x && (x.plan === 'solo' || x.plan === 'pro' || x.plan === 'extension') ? x.plan : null;
  const pro = (x && x.offres && x.offres.pro) || { ouvert: false };
  const ext = (x && x.offres && x.offres.extension) || { ouvert: false };
  const ch = plateformeChoisie(x);
  const choisir = !plan && typeof onChoix === 'function';
  const pfSolo = plan === 'solo' ? (ch ? ch.id : '') : (plateforme || '');
  const [pourquoiGratuit, setPourquoiGratuit] = React.useState(false);
  const prixRangee = (cle, centimes) => {
    const an = formule === 'annuel' && annuelDe(x, cle);
    return (
      <div className="vrm-plan-offre-prix" data-prix={cle} data-prix-centimes={centimes} data-prix-formule={an ? 'annuel' : 'mensuel'}>
        <span className="vrm-plan-montant">{montantCourt(an ? centimes * MOIS_PAYES_ANNUEL : centimes)}</span>
        <span className="vrm-plan-par">{tr(an ? 'vitrine.parAn' : 'vitrine.parMois')}</span>
      </div>
    );
  };
  const rangee = (cle, centimes, ligne, ouverte, corps, recommandee = false) => {
    const actuelle = plan === cle;
    const choisie = choisir && choix === cle;
    const props = choisir && ouverte
      ? { role: 'radio', 'aria-checked': choisie, tabIndex: 0, onClick: () => onChoix(cle), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoix(cle); } }, 'aria-label': tr('plans20.choisirOffre', { nom: OFFRES[cle].nom }) }
      : {};
    return (
      <div className="vrm-plan-offre" data-offre={cle} data-offre-actuelle={actuelle ? '' : undefined} data-offre-choisie={choisie ? '' : undefined} data-offre-fermee={ouverte ? undefined : ''} {...props}>
        <span className="vrm-plan-diode" aria-hidden="true" data-coche={choisie || actuelle ? '' : undefined}/>
        <div className="vrm-plan-offre-texte">
          <div className="vrm-plan-offre-tete">
            <span className="vrm-plan-offre-nom">{OFFRES[cle].nom}</span>
            {actuelle ? <span className="vrm-plan-pastille" data-ton-offre="">{tr('plans20.tonOffre')}</span> : null}
          </div>
          {/* « Le plus choisi » ouvre la ligne (le nom n'est jamais coupé pour lui faire place). */}
          <div className="vrm-plan-offre-ligne">{!actuelle && recommandee ? <span className="vrm-plan-reco" data-plus-choisi="">{tr('vitrine.plusChoisi')}</span> : null}{ouverte ? ligne : tr('plans20.ferme')}</div>
        </div>
        {prixRangee(cle, centimes)}
        {corps ? <div className="vrm-plan-offre-corps" onClick={(e) => e.stopPropagation()}>{corps}</div> : null}
      </div>
    );
  };
  const attendre = plan === 'solo' && ch && ch.prochainChangement ? ch.prochainChangement : null;
  // Les plateformes : en Solo, changer de plateforme ; avant de payer (Une plateforme choisie) ou en Pro (pour « Passer à
  // une plateforme »), la choisir. Des tuiles à logo, rien d'autre.
  const montrerPf = plan === 'solo' || (choisir && choix === 'solo') || (plan === 'pro' && onChoisirSolo);
  const pastilles = montrerPf ? (
    <Pastilles logos valeur={pfSolo} attendre={attendre} desactive={!!occupe}
      onChange={(p) => { if (plan === 'solo') { if (onChangerPlateforme) onChangerPlateforme(p); } else { if (onPlateforme) onPlateforme(p); if (choisir) onChoix('solo'); } }}/>
  ) : null;
  const corpsSolo = (pastilles || (plan === 'solo' && !ch) || attendre || (plan === 'pro' && onChoisirSolo)) ? (<>
    {pastilles}
    {plan === 'solo' && !ch ? <div className="vrm-plan-phrase vrm-plan-geste" data-solo-a-choisir="">{tr('plans20.choisis')}</div> : null}
    {attendre ? <div className="vrm-plan-phrase" data-prochain-changement="">{tr('plans20.prochain', { date: dateLongue(attendre) })}</div> : null}
    {plan === 'pro' && onChoisirSolo ? <BoutonBase variante="secondaire" disabled={!!occupe || !plateforme} onClick={() => onChoisirSolo(plateforme)} data-passer-solo="">{occupe === 'solo' ? tr('plans20.unInstant') : tr('plans20.passerSolo')}</BoutonBase> : null}
  </>) : null;
  const corpsPro = pro.ouvert && plan === 'solo' && onChoisirPro
    ? <BoutonBase variante="secondaire" disabled={!!occupe} onClick={onChoisirPro} data-passer-pro="">{occupe === 'pro' ? tr('plans20.unInstant') : tr('plans20.passerPro')}</BoutonBase> : null;
  const gratuitActuel = x && x.plan === 'gratuit';
  return (
    <div className="vrm-plan-zone">
      <div className="vrm-plan-offres" data-offres="" data-plan={plan || 'pas-su'} data-pro-ouvert={pro.ouvert ? '' : undefined} data-extension-ouverte={ext.ouvert ? '' : undefined} role={choisir ? 'radiogroup' : undefined}>
        {!plan ? (
          <div className="vrm-plan-offre vrm-plan-gratuit" data-offre-gratuite="" data-offre-actuelle-gratuit={gratuitActuel ? '' : undefined}>
            {/* Le Gratuit ne se choisit pas (on y est sans rien payer) : sa diode reste vide, « Ton offre » dit où on en est ;
                une seule diode pleine à l'écran, celle de l'offre choisie. */}
            <span className="vrm-plan-diode" aria-hidden="true"/>
            <div className="vrm-plan-offre-texte">
              <div className="vrm-plan-offre-tete">
                <span className="vrm-plan-offre-nom">{tr('offres20.gratuit.nom')}</span>
                {gratuitActuel ? <span className="vrm-plan-pastille" data-ton-offre-gratuit="">{tr('plans20.tonOffre')}</span> : null}
                <button type="button" className="vrm-plan-pourquoi" data-gratuit-pourquoi="" aria-expanded={pourquoiGratuit} onClick={() => setPourquoiGratuit((v) => !v)}>{tr('offres20.pourquoi')}</button>
              </div>
              <div className="vrm-plan-offre-ligne">{tr('vitrine.gratuit.ligne')}</div>
            </div>
            <div className="vrm-plan-offre-prix" data-prix="gratuit" data-prix-centimes="0"><span className="vrm-plan-montant">{montantCourt(0)}</span></div>
            {pourquoiGratuit ? <div className="vrm-plan-offre-corps" data-gratuit-detail="">
              <div className="vrm-plan-phrase">{tr('offres20.gratuit.ligne')}</div>
              {quotas}
            </div> : null}
          </div>
        ) : null}
        {rangee('extension', PRIX_EXTENSION_CENTIMES, tr('vitrine.extension.ligne'), !!ext.ouvert, null)}
        {rangee('solo', PRIX_SOLO_CENTIMES, tr('vitrine.solo.ligne'), true, corpsSolo, !plan)}
        {rangee('pro', PRIX_PRO_CENTIMES, tr('vitrine.pro.ligne'), !!pro.ouvert, corpsPro)}
      </div>
      <div className="vrm-plan-phrase vrm-plan-achats" data-achats-illimites="">{tr('plans20.achats')}</div>
    </div>
  );
}

// ── (1er déc., lot formule-annuelle — Julien : « 2 mois offerts ») MENSUEL / ANNUEL ─────────────────────────────────
// L'option annuelle d'un plan, telle que le serveur l'a rendue (`offres.<plan>.annuel`) : ouverte ⇒ { texte, moisOfferts },
// sinon null. Le serveur ne l'ouvre que si le prix Stripe existe et vaut 10 × le mois : sans lui, RIEN ne se montre.
export function annuelDe(x, plan = 'solo') {
  const a = x && x.offres && x.offres[plan] && x.offres[plan].annuel;
  return a && a.ouvert === true && typeof a.texte === 'string' && a.texte ? { texte: a.texte, moisOfferts: Number.isFinite(a.moisOfferts) ? a.moisOfferts : 2 } : null;
}
// Le choix Mensuel / Annuel avant de payer. Rien quand l'annuel n'est pas ouvert (jamais un bouton mort).
// `remiseMensuel` : il a une remise de filleul (−10 % le 1er mois), qui ne vaut que pour le mensuel — dit, en une ligne.
export function ChoixFormule({ x, plan = 'solo', valeur, onChange, remiseMensuel = false, compact = false }) {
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
      <div className="vrm-plan-phrase" data-formule-prix="">{tr('formule.prixAn', { prix: a.texte, n: a.moisOfferts })}</div>
      {valeur === 'annuel' && remiseMensuel ? <div className="vrm-plan-phrase" data-formule-remise="">{tr('formule.remiseMensuel')}</div> : null}
    </div>
  );
}

// ── (20 déc., vitrine — Julien : « ça ne donne pas du tout envie d'acheter ») LA VALEUR D'ABORD ───────────────────────
// Une phrase, trois atouts (icône + 3 ou 4 mots), puis la liste des offres. Aucun prix ici.
const ICONES_ATOUTS = {
  capte: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg>,
  offre: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 12.5 12 21l-8.5-8.5V4h8.5z"/><circle cx="8" cy="8" r="1.4"/><path d="m10 13 2 2 4-4"/></svg>,
  benefice: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 19h16"/><path d="m5 15 4.5-4.5 3 3L19 7"/><path d="M15 7h4v4"/></svg>,
};
export function HerosOffres() {
  return (
    <div className="vrm-vitrine-heros" data-vitrine-heros="">
      <div className="vrm-vitrine-titre">{tr('vitrine.titre')}</div>
      <ul className="vrm-vitrine-atouts">
        {[['capte', 'vitrine.atout1'], ['offre', 'vitrine.atout2'], ['benefice', 'vitrine.atout3']].map(([ic, k]) => (
          <li key={k} className="vrm-vitrine-atout" data-atout={ic}><span className="vrm-vitrine-ic">{ICONES_ATOUTS[ic]}</span><span>{tr(k)}</span></li>
        ))}
      </ul>
    </div>
  );
}
// LA phrase de l'essai, d'une seule source : abonnement pas encore exigé ⇒ « VRM est gratuit pour l'instant », sans un mot
// d'essai ; exigé et essai ouvert ⇒ « 3 jours gratuits sur 15 € et 20 €, sans carte » (la durée : celle du SERVEUR).
export function phraseEssai(e, joursParDefaut) {
  if (!e || typeof e !== 'object') return null;
  if (!e.obligatoire) return { cle: 'libre', texte: tr('vitrine.libre') };
  if (e.essaiDispo) return { cle: 'essai', texte: tr('vitrine.essai', { n: e.essaiJours || joursParDefaut }) };
  return null;
}
