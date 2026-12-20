// ═══════════════════════════════════════════════════════════════════════════
// LA PAGE DES OFFRES — 20 déc. 2026 (Julien, sur l'écran du 19 : « c'est quoi cette merde », « beaucoup trop simple,
// pas de texture, ça donne pas envie, regarde Revolut »).
// ═══════════════════════════════════════════════════════════════════════════
// Remplace, AVANT de payer (pas d'abonnement, abonnement terminé), le panneau gris d'avant (deux cartes en formulaire,
// pastilles grises, cases légales tout de suite). Ce qui change : l'ÉCRAN seul. Les prix, l'accès, la règle (api/_lib/
// plan-regle.js), la porte du paiement (Reglages.jsx `agir('checkout')`) et les CGV ne changent pas.
//   · deux cartes pleine largeur : Pro, la plus complète, en MÉTAL (ardoise → noir, reflet, grain, halo) ; Solo mate ;
//   · le prix en grand (il défile quand on passe de Mensuel à Annuel) ; 4 points VRAIS par offre (plan-regle.js) ;
//   · la bascule Mensuel / Annuel (« 2 mois offerts ») seulement si le serveur a ouvert l'annuel (jamais un bouton mort) ;
//   · la plateforme de Solo APRÈS avoir choisi Solo, en tuiles de site (`MarqueSite` forme « tuile ») ;
//   · UN bouton plein, collé en bas, qui dit l'action et le prix ; il ouvre l'ÉTAPE DE PAIEMENT (une feuille) où se
//     cochent les deux cases légales (CGV, accès immédiat) — toujours obligatoires, jamais cochées d'avance ;
//   · « gratuit pour l'instant » (l'abonnement n'est pas encore obligatoire) : un bandeau discret, une phrase claire.
// Direction retenue par Julien le 20 déc. (« c'est pas mal, applique ») : « Empilées » — les deux cartes l'une sous l'autre.
// Le même dessin sert l'abonné qui change d'offre (`OffresAbonne`) et la porte « abonnement obligatoire » (App.jsx).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { OFFRES, PLATEFORMES, NOMS_PLATEFORMES_SOLO, PRIX_SOLO_CENTIMES, PRIX_PRO_CENTIMES, MOIS_PAYES_ANNUEL } from '../../api/_lib/plan-regle.js';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { annuelDe } from './PlansSoloPro.jsx';
import './page-offres.css';

const CENTIMES = { solo: PRIX_SOLO_CENTIMES, pro: PRIX_PRO_CENTIMES };
const NOM_COURT = { vestiaire: 'Vestiaire' };
const nomP = (p) => NOMS_PLATEFORMES_SOLO[p] || p;

// Un montant en morceaux (« 25 » + « € », « € » + « 25 ») : sans centimes quand il tombe rond, comme une étiquette.
export function morceauxMontant(centimes) {
  const rond = centimes % 100 === 0;
  try {
    const parts = new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: rond ? 0 : 2, maximumFractionDigits: 2 }).formatToParts(centimes / 100);
    const i = parts.findIndex((p) => p.type === 'currency');
    const avant = i === 0;
    const nombre = parts.filter((p) => p.type !== 'currency' && p.type !== 'literal').map((p) => p.value).join('');
    return { nombre, symbole: parts[i] ? parts[i].value : '€', avant };
  } catch (_) { return { nombre: rond ? String(centimes / 100) : (centimes / 100).toFixed(2).replace('.', ','), symbole: '€', avant: false }; }
}
const texteMontant = (centimes) => { const m = morceauxMontant(centimes); return m.avant ? m.symbole + m.nombre : `${m.nombre} ${m.symbole}`; };

// Le prix d'une offre selon la formule. L'année = 10 × le mois (plan-regle.js) ; montrée seulement si le serveur l'a ouverte.
export function prixOffre(x, plan, formule) {
  const mois = CENTIMES[plan];
  const an = formule === 'annuel' && annuelDe(x, plan);
  // Le prix de l'année est celui que le serveur lit chez Stripe (`annuel.texte`, « 200,00 € / an ») ; illisible ⇒ la règle (10 mois).
  const lu = an && typeof an.texte === 'string' ? an.texte.replace(/\s/g, '').match(/^€?(\d+)(?:[,.](\d{2}))?(?:€|\/)/) : null;
  const centAn = lu ? Number(lu[1]) * 100 + Number(lu[2] || 0) : mois * MOIS_PAYES_ANNUEL;
  return an
    ? { centimes: centAn, par: tr('of.parAn'), barre: mois * 12, annuel: true, moisOfferts: an.moisOfferts }
    : { centimes: mois, par: tr('of.parMois'), barre: null, annuel: false, moisOfferts: 0 };
}

// ── Les icônes des points (au trait, 20 px, la couleur du texte) ───────────────────────────────────────────────
const ICONES = {
  sites: <><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></>,
  un: <><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M10.2 10l1.8-1.5"/></>,
  comptes: <><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.6 14.5c1.6.6 2.6 2.1 2.9 4.5"/></>,
  achats: <><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></>,
  tout: <><path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/></>,
  outils: <><path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5L12 14.5 7.5 16.8l.9-5L4.8 8.3l5-.7z"/></>,
};
function IconePoint({ nom }) {
  return <svg className="vrm-ofr-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONES[nom]}</svg>;
}
const Coche = () => <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>;

// Ce que chaque offre donne — VRAI dans le code (api/_lib/plan-regle.js) : Solo = UNE plateforme, tous ses comptes
// vendeurs dessus ; Pro = toutes ; les achats jamais limités ; le reste de VRM pareil dans les deux.
const POINTS = {
  solo: [['un', 'of.solo.p1'], ['comptes', 'of.solo.p2'], ['achats', 'of.p.achats', true], ['outils', 'of.p.outils']],
  pro: [['sites', 'of.pro.p1'], ['comptes', 'of.pro.p2'], ['achats', 'of.p.achats', true], ['tout', 'of.pro.p4']],
};
function Points({ plan }) {
  return (
    <ul className="vrm-ofr-points" data-of-points={plan}>
      {POINTS[plan].map(([ic, cle, achats]) => (
        <li key={cle} className="vrm-ofr-point" {...(achats ? { 'data-achats-illimites': '' } : {})}>
          <span className="vrm-ofr-point-ic"><IconePoint nom={ic}/></span><span>{tr(cle)}</span>
        </li>
      ))}
    </ul>
  );
}

// Le prix en grand : le nombre défile quand il change (clé = le texte), le symbole plus petit, « / mois » à côté.
function Prix({ centimes, par, barre, taille = 'grand' }) {
  const m = morceauxMontant(centimes);
  const sym = <span className="vrm-ofr-sym">{m.symbole}</span>;
  return (
    <div className="vrm-ofr-prix" data-of-taille={taille} data-prix-centimes={centimes} aria-label={`${texteMontant(centimes)} ${par}`} role="text">
      <span className="vrm-ofr-prix-chiffre" aria-hidden="true">
        <span key={m.nombre} className="vrm-ofr-roule">{m.avant ? sym : null}{m.nombre}{m.avant ? null : sym}</span>
      </span>
      <span className="vrm-ofr-par" aria-hidden="true">
        {barre ? <s className="vrm-ofr-barre">{texteMontant(barre)}</s> : null}
        <span>{par}</span>
      </span>
    </div>
  );
}

// Mensuel / Annuel : deux choix sur un rail de verre, le curseur glisse. Rien sans annuel ouvert (jamais un bouton mort).
function Bascule({ valeur, onChange, mois }) {
  const opts = [['mensuel', tr('formule.mensuel')], ['annuel', tr('formule.annuel')]];
  const ref = React.useRef(null);
  const clavier = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const k = valeur === 'mensuel' ? 'annuel' : 'mensuel';
    onChange(k);
    requestAnimationFrame(() => { const b = ref.current && ref.current.querySelector(`[data-formule="${k}"]`); if (b) b.focus(); });
  };
  return (
    <div ref={ref} className="vrm-ofr-bascule" role="radiogroup" aria-label={tr('formule.libelle')} data-formule-choix={valeur} data-of-pos={valeur} onKeyDown={clavier}>
      <span className="vrm-ofr-bascule-curseur" aria-hidden="true"/>
      {opts.map(([k, lib]) => (
        <button key={k} type="button" role="radio" aria-checked={valeur === k} tabIndex={valeur === k ? 0 : -1} data-formule={k} className="vrm-ofr-bascule-choix" onClick={() => onChange(k)}>
          <span>{lib}</span>
          {k === 'annuel' ? <span className="vrm-ofr-offert">{tr('of.moisOfferts', { n: mois })}</span> : null}
        </button>
      ))}
    </div>
  );
}

// Les quatre tuiles de site (la plateforme de Solo). UN toucher choisit ; rien n'est choisi d'avance.
function Tuiles({ valeur, onChange, attendre = null, desactive = false }) {
  return (
    <div className="vrm-ofr-tuiles" role="radiogroup" aria-label={tr('plans20.plateformeAria')} data-plateformes="">
      {PLATEFORMES.map((p) => {
        const coche = valeur === p;
        return (
          <button key={p} type="button" role="radio" aria-checked={coche} aria-label={nomP(p)} data-plateforme={p} data-coche={coche ? '' : undefined}
            className="vrm-ofr-tuile" disabled={desactive || (!!attendre && !coche)} onClick={(e) => { e.stopPropagation(); onChange(p); }}>
            <MarqueSite site={p} taille={32} forme="tuile" ton="encre"/>
            <span className="vrm-ofr-tuile-nom" aria-hidden="true">{NOM_COURT[p] || nomP(p)}</span>
            <span className="vrm-ofr-tuile-coche" aria-hidden="true"><Coche/></span>
          </button>
        );
      })}
    </div>
  );
}

// ── L'ÉTAPE DE CONFIRMATION (une feuille) : le récapitulatif, les deux cases (CGV, accès immédiat), puis le geste. ──
// Sert au paiement (`data-sabonner`) et au changement d'offre d'un abonné (`data-confirmer-offre`).
function FeuilleEtape({ plan, plateforme, prix, cgv, cases, occupe, msg, action, onValider, onFermer, avant = null, notes = null, attrs = null, titre = null }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') onFermer(); };
    window.addEventListener('keydown', f);
    const t = setTimeout(() => { const b = ref.current && ref.current.querySelector('input,button'); if (b) b.focus(); }, 60);
    return () => { window.removeEventListener('keydown', f); clearTimeout(t); };
  }, [onFermer]);
  return createPortal(
    <div className="vrm-ofr-voile" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div ref={ref} className="vrm-ofr-feuille vrm-ofr-theme" role="dialog" aria-modal="true" aria-labelledby="vrm-ofr-feuille-titre" data-of-paiement={plan}>
        <span className="vrm-ofr-poignee" aria-hidden="true"/>
        <div className="vrm-ofr-feuille-tete">
          <h2 id="vrm-ofr-feuille-titre" className="vrm-ofr-feuille-titre">{titre || tr('of.etape.titre')}</h2>
          <button type="button" className="vrm-ofr-fermer" onClick={onFermer} aria-label={tr('of.fermer')}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
        <div className={'vrm-ofr-recap' + (plan === 'pro' ? ' is-metal' : '')} data-of-recap={plan}>
          <div className="vrm-ofr-recap-g">
            <span className="vrm-ofr-recap-nom">VRM {OFFRES[plan].nom}</span>
            <span className="vrm-ofr-recap-detail">{plan === 'solo' && plateforme ? tr('of.recap.solo', { site: nomP(plateforme) }) : tr('of.recap.pro')}</span>
          </div>
          <div className="vrm-ofr-recap-d">
            <span className="vrm-ofr-recap-prix">{texteMontant(prix.centimes)}</span>
            <span className="vrm-ofr-recap-par">{prix.par}</span>
          </div>
        </div>
        {avant}
        <div className="vrm-ofr-cases">{cases}</div>
        {msg}
        <button type="button" className="vrm-ofr-plein" {...(attrs || {})} disabled={!!occupe || !cgv} aria-disabled={!cgv || undefined} onClick={onValider}>{action}</button>
        <p className="vrm-ofr-sur">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>
          {tr('of.stripe')}
        </p>
        {notes}
      </div>
    </div>, document.body);
}

// ── UNE CARTE D'OFFRE (Pro en métal, Solo mate) ─────────────────────────────
function CarteOffre({ k, prix, ouverte = true, choisie = false, actuelle = false, radio = null, chip = null, enfants = null }) {
  const metal = k === 'pro';
  return (
    <div className={'vrm-ofr-carte' + (metal ? ' is-metal' : ' is-mat')} data-offre={k} data-offre-choisie={choisie ? '' : undefined} data-offre-actuelle={actuelle ? '' : undefined}
      data-offre-fermee={ouverte ? undefined : ''} {...(radio || {})}>
      <span className="vrm-ofr-grain" aria-hidden="true"/>
      {metal ? <span className="vrm-ofr-reflet" aria-hidden="true"/> : null}
      {metal ? <span className="vrm-ofr-filigrane" aria-hidden="true">{OFFRES[k].nom}</span> : null}
      <div className="vrm-ofr-carte-tete">
        <span className="vrm-ofr-nom"><span className="vrm-ofr-nom-vrm">VRM</span> {OFFRES[k].nom}</span>
        {chip}
        {radio ? <span className="vrm-ofr-rond" aria-hidden="true"><Coche/></span> : null}
      </div>
      <Prix centimes={prix.centimes} par={prix.par} barre={prix.barre}/>
      <p className="vrm-ofr-accroche">{tr(metal ? 'of.pro.accroche' : 'of.solo.accroche')}</p>
      <Points plan={k}/>
      {enfants}
      {!ouverte ? <div className="vrm-ofr-ferme" data-pro-ferme="">{tr('plans20.ferme')}</div> : null}
    </div>
  );
}
const ORDRE = ['pro', 'solo'];

// La lueur qui suit une carte : mesurée sur la carte, elle glisse d'une carte à l'autre.
function useLueur(zone, cle, deps) {
  const [lueur, setLueur] = React.useState(null);
  React.useLayoutEffect(() => {
    const mesurer = () => {
      const z = zone.current; const c = z && cle && z.querySelector(`[data-offre="${cle}"]`);
      if (!c) { setLueur(null); return; }
      setLueur({ x: c.offsetLeft, y: c.offsetTop, l: c.offsetWidth, h: c.offsetHeight });
    };
    mesurer();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(mesurer) : null;
    if (ro && zone.current) ro.observe(zone.current);
    return () => { if (ro) ro.disconnect(); };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return lueur ? <span className="vrm-ofr-lueur" aria-hidden="true" style={{ transform: `translate(${lueur.x}px, ${lueur.y}px)`, width: lueur.l, height: lueur.h }} data-of-lueur={cle}/> : null;
}

// ── LA PAGE (avant de payer) ─────────────────────────────────────────────────
// x : la réponse du serveur (offres, essai, obligatoire). offre/onOffre, plateforme/onPlateforme, formule/onFormule :
// l'état tenu par l'appelant (la porte du paiement y reste). cases : les deux cases (CaseCgv) ; cgv : cochées.
// onPayer : le paiement. remise : la carte du filleul (au-dessus du bouton). msg : l'erreur. notes : mode test…
export function PageOffres({ x, offre, onOffre, plateforme, onPlateforme, formule, onFormule, cases, cgv, occupe, msg, onPayer, remise, notes, ancien = false, titreEtat = null, sansGratuit = false }) {
  const proOuvert = !!(x && x.offres && x.offres.pro && x.offres.pro.ouvert);
  const plan = proOuvert ? offre : 'solo';
  const annuelOuvert = !!(annuelDe(x, 'solo') || annuelDe(x, 'pro'));
  const f = annuelOuvert ? formule : 'mensuel';
  const moisOfferts = (annuelDe(x, plan) || annuelDe(x, 'solo') || annuelDe(x, 'pro') || { moisOfferts: 2 }).moisOfferts;
  const essai = !!(x && x.essaiDispo);
  const essaiJours = (x && x.essaiJours) || 7;
  const gratuit = !sansGratuit && !!(x && x.obligatoire === false);
  const [etape, setEtape] = React.useState(false);
  const pret = plan === 'pro' || !!plateforme;
  const prixChoisi = prixOffre(x, plan, f);
  const zone = React.useRef(null);
  const lueur = useLueur(zone, plan, [plan, plateforme, f]);

  const choisir = (k) => { if (k === 'pro' && !proOuvert) return; onOffre(k); };
  const radio = (k) => ({
    role: 'radio', 'aria-checked': plan === k, tabIndex: plan === k ? 0 : -1, 'aria-label': `${OFFRES[k].nom}, ${texteMontant(prixOffre(x, k, f).centimes)} ${prixOffre(x, k, f).par}`,
    onClick: () => choisir(k),
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(k); }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && proOuvert) { e.preventDefault(); const autre = k === 'pro' ? 'solo' : 'pro'; choisir(autre); requestAnimationFrame(() => { const n = zone.current && zone.current.querySelector(`[data-offre="${autre}"]`); if (n) n.focus(); }); }
    },
  });
  const libelleBouton = !pret ? tr('of.choisisSite')
    : essai ? tr('of.essai.bouton', { n: essaiJours })
    : tr('of.continuer', { nom: OFFRES[plan].nom, prix: `${texteMontant(prixChoisi.centimes)} ${prixChoisi.par}` });
  const action = occupe ? tr('of.ouverture') : essai ? tr('of.essai.payer', { n: essaiJours }) : ancien ? tr('of.reprendrePrix', { prix: texteMontant(prixChoisi.centimes) }) : tr('of.payer', { prix: texteMontant(prixChoisi.centimes) });

  return (
    <div className="vrm-ofr vrm-ofr-theme" data-offres="" data-plan="pas-su" data-pro-ouvert={proOuvert ? '' : undefined} data-of-choix={plan}>
      <header className="vrm-ofr-tete">
        {titreEtat ? <div className="vrm-ofr-sur-titre">{titreEtat}</div> : null}
        <h2 className="vrm-ofr-titre">{essai ? tr('of.titre.essai', { n: essaiJours }) : tr('of.titre.a')}</h2>
        <p className="vrm-ofr-sous">{tr('of.sous')}</p>
      </header>
      {gratuit ? (
        <div className="vrm-ofr-gratuit" role="status" data-of-gratuit="">
          <span className="vrm-ofr-gratuit-ic" aria-hidden="true"><Coche/></span>
          <span><b>{tr('of.gratuit.titre')}</b> {tr('of.gratuit.phrase')}</span>
        </div>
      ) : null}
      {annuelOuvert ? <Bascule valeur={f} onChange={onFormule} mois={moisOfferts}/> : null}
      <div ref={zone} className="vrm-ofr-cartes" role="radiogroup" aria-label={tr('of.offresAria')}>
        {lueur}
        {ORDRE.map((k) => {
          const ouverte = k === 'solo' || proOuvert;
          return (
            <CarteOffre key={k} k={k} prix={prixOffre(x, k, f)} ouverte={ouverte} choisie={plan === k} radio={ouverte ? radio(k) : null}
              chip={k === 'pro' && ouverte ? <span className="vrm-ofr-chip">{tr('of.complet')}</span> : null}
              enfants={k === 'solo' && plan === 'solo' ? (
                <div className="vrm-ofr-site" data-of-site="">
                  <div className="vrm-ofr-site-titre">{tr('of.quelSite')}</div>
                  <Tuiles valeur={plateforme} onChange={onPlateforme}/>
                </div>
              ) : null}/>
          );
        })}
      </div>
      {remise}
      {msg && !etape ? msg : null}
      <div className="vrm-ofr-barre-action" data-of-action="">
        <button type="button" className="vrm-ofr-plein" data-continuer="" data-essai={essai ? '' : undefined} disabled={!pret || !!occupe} onClick={() => setEtape(true)}>{libelleBouton}</button>
        <p className="vrm-ofr-barre-note">{essai ? tr('of.essai.rien') : tr('of.sansEngagement')}</p>
      </div>
      {etape ? (
        <FeuilleEtape plan={plan} plateforme={plateforme} prix={prixChoisi} cgv={cgv} cases={cases} occupe={occupe} msg={msg} action={action} onValider={onPayer} onFermer={() => setEtape(false)}
          attrs={{ 'data-sabonner': '', 'data-essai': essai ? '' : undefined }} notes={notes}
          avant={essai ? <p className="vrm-ofr-note" data-of-essai="">{tr('of.essai.note', { n: essaiJours, prix: `${texteMontant(prixChoisi.centimes)} ${prixChoisi.par}` })}</p> : null}/>
      ) : null}
    </div>
  );
}

// ── L'ABONNÉ (Paramètres → Abonnement) : les mêmes cartes, « Ton offre » sur la sienne ─────────────────────────
// Solo : les tuiles changent SA plateforme (une fois tous les 30 jours ; confirmation chez l'appelant). L'autre offre porte
// un bouton secondaire (« Passer à Pro » / « Passer à Solo ») qui ouvre la feuille : récapitulatif, les deux cases, la
// confirmation (prorata calculé par Stripe). Aucun bouton plein sur l'écran : le seul plein est dans la feuille.
export function OffresAbonne({ x, occupe, plateforme, onPlateforme, onChangerPlateforme, onChoisirPro, onChoisirSolo, cases, cgv, msg, plateformeActuelle = null, prochainChangement = null }) {
  const plan = x && (x.plan === 'solo' || x.plan === 'pro') ? x.plan : null;
  const proOuvert = !!(x && x.offres && x.offres.pro && x.offres.pro.ouvert);
  const formule = x && x.prixAbonnement && x.prixAbonnement.intervalle === 'year' ? 'annuel' : 'mensuel';
  const [etape, setEtape] = React.useState(null);   // 'pro' | 'solo' | null
  const zone = React.useRef(null);
  const lueur = useLueur(zone, plan, [plan, plateformeActuelle, plateforme]);
  const attendre = plan === 'solo' && plateformeActuelle && prochainChangement ? prochainChangement : null;
  const date = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
  const second = (cle, attrs, desactive, texte) => <button type="button" className="vrm-ofr-second" {...attrs} disabled={desactive} onClick={(e) => { e.stopPropagation(); setEtape(cle); }}>{texte}</button>;
  const pfVers = plan === 'pro' ? plateforme : null;
  return (
    <div className="vrm-ofr vrm-ofr-theme is-abonne" data-offres="" data-plan={plan || 'pas-su'} data-pro-ouvert={proOuvert ? '' : undefined}>
      <div ref={zone} className="vrm-ofr-cartes">
        {lueur}
        {ORDRE.map((k) => {
          const actuelle = plan === k;
          const ouverte = k === 'solo' || proOuvert;
          let enfants = null;
          if (k === 'solo' && plan === 'solo') {
            enfants = (
              <div className="vrm-ofr-site" data-of-site="">
                <div className="vrm-ofr-site-titre">{plateformeActuelle ? tr('of.tonSite') : tr('plans20.choisis')}</div>
                <Tuiles valeur={plateformeActuelle || ''} onChange={(p) => { if (p !== plateformeActuelle && !attendre && onChangerPlateforme) onChangerPlateforme(p); }} attendre={attendre} desactive={!!occupe}/>
                {!plateformeActuelle ? <div className="vrm-ofr-note vrm-ofr-geste" data-solo-a-choisir="">{tr('plans20.choisis')}</div> : null}
                {attendre ? <div className="vrm-ofr-note" data-prochain-changement="">{tr('plans20.prochain', { date: date(attendre) })}</div> : null}
              </div>
            );
          } else if (k === 'solo' && plan === 'pro' && onChoisirSolo) {
            enfants = (
              <div className="vrm-ofr-site" data-of-site="">
                <div className="vrm-ofr-site-titre">{tr('of.quelSite')}</div>
                <Tuiles valeur={plateforme || ''} onChange={onPlateforme} desactive={!!occupe}/>
                {second('solo', { 'data-passer-solo': '' }, !!occupe || !plateforme, occupe === 'solo' ? tr('plans20.unInstant') : tr('plans20.passerSolo'))}
              </div>
            );
          } else if (k === 'pro' && plan === 'solo' && proOuvert && onChoisirPro) {
            enfants = second('pro', { 'data-passer-pro': '' }, !!occupe, occupe === 'pro' ? tr('plans20.unInstant') : tr('plans20.passerPro'));
          }
          return (
            <CarteOffre key={k} k={k} prix={prixOffre(x, k, formule)} ouverte={ouverte} actuelle={actuelle} choisie={actuelle}
              chip={actuelle ? <span className="vrm-ofr-chip is-ton" data-ton-offre="">{tr('plans20.tonOffre')}</span> : k === 'pro' && ouverte ? <span className="vrm-ofr-chip">{tr('of.complet')}</span> : null}
              enfants={enfants}/>
          );
        })}
      </div>
      {etape ? (
        <FeuilleEtape plan={etape} plateforme={etape === 'solo' ? pfVers : null} prix={prixOffre(x, etape, formule)} cgv={cgv} cases={cases} occupe={occupe} msg={msg}
          titre={etape === 'pro' ? tr('plans20.confPro.titre') : tr('plans20.confSolo.titre', { nom: nomP(pfVers || '') })}
          avant={<p className="vrm-ofr-note">{etape === 'pro' ? tr('plans20.confPro.desc') : tr('plans20.confSolo.desc', { nom: nomP(pfVers || '') })}</p>}
          action={occupe ? tr('plans20.unInstant') : etape === 'pro' ? tr('plans20.passerPro') : tr('plans20.passerSolo')}
          attrs={{ 'data-confirmer-offre': etape }}
          onValider={async () => { const ok = etape === 'pro' ? await onChoisirPro() : await onChoisirSolo(pfVers); if (ok !== false) setEtape(null); }}
          onFermer={() => setEtape(null)}/>
      ) : null}
    </div>
  );
}
