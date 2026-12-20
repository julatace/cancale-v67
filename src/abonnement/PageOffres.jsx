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
// Deux directions dessinées pour le choix de Julien : `direction="a"` (les deux cartes empilées) et `"b"` (le
// portefeuille : deux cartes-objets posées l'une sur l'autre).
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
  return an
    ? { centimes: mois * MOIS_PAYES_ANNUEL, par: tr('of.parAn'), barre: mois * 12, annuel: true, moisOfferts: an.moisOfferts }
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
function Tuiles({ valeur, onChange }) {
  return (
    <div className="vrm-ofr-tuiles" role="radiogroup" aria-label={tr('plans20.plateformeAria')} data-plateformes="">
      {PLATEFORMES.map((p) => {
        const coche = valeur === p;
        return (
          <button key={p} type="button" role="radio" aria-checked={coche} aria-label={nomP(p)} data-plateforme={p} data-coche={coche ? '' : undefined}
            className="vrm-ofr-tuile" onClick={(e) => { e.stopPropagation(); onChange(p); }}>
            <MarqueSite site={p} taille={32} forme="tuile" ton="encre"/>
            <span className="vrm-ofr-tuile-nom" aria-hidden="true">{NOM_COURT[p] || nomP(p)}</span>
            <span className="vrm-ofr-tuile-coche" aria-hidden="true"><Coche/></span>
          </button>
        );
      })}
    </div>
  );
}

// Les quatre marques en filigrane sur la carte (Pro : les quatre ; Solo : celle choisie, sinon les quatre très pâles).
function Marques({ sites, pale }) {
  return <span className="vrm-ofr-marques" data-of-pale={pale ? '' : undefined} aria-hidden="true">{sites.map((s) => <MarqueSite key={s} site={s} taille={20} forme="seule" ton="encre"/>)}</span>;
}

// ── L'ÉTAPE DE PAIEMENT : une feuille. Le récapitulatif, les deux cases (CGV, accès immédiat), puis Stripe. ──────────
function FeuillePaiement({ plan, plateforme, prix, essai, essaiJours, cgv, cases, occupe, msg, onPayer, onFermer, ancien, notes }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') onFermer(); };
    window.addEventListener('keydown', f);
    const t = setTimeout(() => { const b = ref.current && ref.current.querySelector('input,button'); if (b) b.focus(); }, 60);
    return () => { window.removeEventListener('keydown', f); clearTimeout(t); };
  }, [onFermer]);
  const action = occupe ? tr('of.ouverture') : essai ? tr('of.essai.payer', { n: essaiJours }) : ancien ? tr('of.reprendrePrix', { prix: texteMontant(prix.centimes) }) : tr('of.payer', { prix: texteMontant(prix.centimes) });
  return createPortal(
    <div className="vrm-ofr-voile" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div ref={ref} className="vrm-ofr-feuille vrm-ofr-theme" role="dialog" aria-modal="true" aria-labelledby="vrm-ofr-feuille-titre" data-of-paiement={plan}>
        <span className="vrm-ofr-poignee" aria-hidden="true"/>
        <div className="vrm-ofr-feuille-tete">
          <h2 id="vrm-ofr-feuille-titre" className="vrm-ofr-feuille-titre">{tr('of.etape.titre')}</h2>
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
        {essai ? <p className="vrm-ofr-note" data-of-essai="">{tr('of.essai.note', { n: essaiJours, prix: `${texteMontant(prix.centimes)} ${prix.par}` })}</p> : null}
        <div className="vrm-ofr-cases">{cases}</div>
        {msg}
        <button type="button" className="vrm-ofr-plein" data-sabonner="" data-essai={essai ? '' : undefined} disabled={!!occupe || !cgv} aria-disabled={!cgv || undefined} onClick={onPayer}>{action}</button>
        <p className="vrm-ofr-sur">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>
          {tr('of.stripe')}
        </p>
        {notes}
      </div>
    </div>, document.body);
}

// ── LA PAGE ──────────────────────────────────────────────────────────────────
// x : la réponse du serveur (offres, essai, obligatoire). offre/onOffre, plateforme/onPlateforme, formule/onFormule :
// l'état tenu par Reglages.jsx (la porte du paiement y reste). cases : les deux cases (CaseCgv) ; cgv : cochées.
// onPayer : `agir('checkout')`. remise : la carte du filleul (au-dessus du bouton). msg : l'erreur. notes : mode test…
export function PageOffres({ direction = 'a', x, offre, onOffre, plateforme, onPlateforme, formule, onFormule, cases, cgv, occupe, msg, onPayer, remise, notes, ancien = false, titreEtat = null }) {
  const proOuvert = !!(x && x.offres && x.offres.pro && x.offres.pro.ouvert);
  const plan = proOuvert ? offre : 'solo';
  const annuelOuvert = !!(annuelDe(x, 'solo') || annuelDe(x, 'pro'));
  const f = annuelOuvert ? formule : 'mensuel';
  const moisOfferts = (annuelDe(x, plan) || annuelDe(x, 'solo') || annuelDe(x, 'pro') || { moisOfferts: 2 }).moisOfferts;
  const essai = !!(x && x.essaiDispo);
  const essaiJours = (x && x.essaiJours) || 7;
  const gratuit = !!(x && x.obligatoire === false);
  const [etape, setEtape] = React.useState(false);
  const pret = plan === 'pro' || !!plateforme;
  const prixChoisi = prixOffre(x, plan, f);

  // La lueur qui suit la carte choisie (direction A) : mesurée sur la carte, glisse d'une carte à l'autre.
  const zone = React.useRef(null);
  const [lueur, setLueur] = React.useState(null);
  React.useLayoutEffect(() => {
    if (direction !== 'a') return undefined;
    const mesurer = () => {
      const z = zone.current; const c = z && z.querySelector(`[data-offre="${plan}"]`);
      if (!c) return;
      setLueur({ x: c.offsetLeft, y: c.offsetTop, l: c.offsetWidth, h: c.offsetHeight });
    };
    mesurer();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(mesurer) : null;
    if (ro && zone.current) ro.observe(zone.current);
    return () => { if (ro) ro.disconnect(); };
  }, [direction, plan, plateforme, f]);

  const choisir = (k) => { if (k === 'pro' && !proOuvert) return; onOffre(k); };
  const propsCarte = (k, ouverte) => (ouverte ? {
    role: 'radio', 'aria-checked': plan === k, tabIndex: plan === k ? 0 : -1, 'aria-label': `${OFFRES[k].nom}, ${texteMontant(prixOffre(x, k, f).centimes)} ${prixOffre(x, k, f).par}`,
    onClick: () => choisir(k),
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(k); }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && proOuvert) { e.preventDefault(); const autre = k === 'pro' ? 'solo' : 'pro'; choisir(autre); requestAnimationFrame(() => { const n = zone.current && zone.current.querySelector(`[data-offre="${autre}"]`); if (n) n.focus(); }); }
    },
  } : {});

  const libelleBouton = !pret ? tr('of.choisisSite')
    : essai ? tr('of.essai.bouton', { n: essaiJours })
    : tr('of.continuer', { nom: OFFRES[plan].nom, prix: `${texteMontant(prixChoisi.centimes)} ${prixChoisi.par}` });

  const carte = (k) => {
    const p = prixOffre(x, k, f);
    const ouverte = k === 'solo' || proOuvert;
    const choisie = plan === k;
    const metal = k === 'pro';
    const sitesCarte = k === 'pro' ? PLATEFORMES : (plateforme ? [plateforme] : PLATEFORMES);
    return (
      <div key={k} className={'vrm-ofr-carte' + (metal ? ' is-metal' : ' is-mat')} data-offre={k} data-offre-choisie={choisie ? '' : undefined} data-offre-fermee={ouverte ? undefined : ''} {...propsCarte(k, ouverte)}>
        <span className="vrm-ofr-grain" aria-hidden="true"/>
        {metal ? <span className="vrm-ofr-reflet" aria-hidden="true"/> : null}
        {direction === 'a' && metal ? <span className="vrm-ofr-filigrane" aria-hidden="true">{OFFRES[k].nom}</span> : null}
        <div className="vrm-ofr-carte-tete">
          <span className="vrm-ofr-nom"><span className="vrm-ofr-nom-vrm">VRM</span> {OFFRES[k].nom}</span>
          {metal && ouverte ? <span className="vrm-ofr-chip">{tr('of.complet')}</span> : null}
          {direction === 'b' && !choisie ? <span className="vrm-ofr-prix-mini" aria-hidden="true">{texteMontant(p.centimes)} {p.par}</span> : null}
          <span className="vrm-ofr-rond" aria-hidden="true"><Coche/></span>
        </div>
        {direction === 'b' ? (<>
          <p className="vrm-ofr-devise">{tr(k === 'pro' ? 'of.pro.accroche' : 'of.solo.accroche')}</p>
          <div className="vrm-ofr-objet-bas">
            <Prix centimes={p.centimes} par={p.par} barre={p.barre}/>
            <Marques sites={sitesCarte} pale={k === 'solo' && !plateforme}/>
          </div>
        </>) : (<>
          <Prix centimes={p.centimes} par={p.par} barre={p.barre}/>
          <p className="vrm-ofr-accroche">{tr(k === 'pro' ? 'of.pro.accroche' : 'of.solo.accroche')}</p>
          <Points plan={k}/>
          {k === 'solo' && choisie ? (
            <div className="vrm-ofr-site" data-of-site="">
              <div className="vrm-ofr-site-titre">{tr('of.quelSite')}</div>
              <Tuiles valeur={plateforme} onChange={onPlateforme}/>
            </div>
          ) : null}
        </>)}
        {!ouverte ? <div className="vrm-ofr-ferme" data-pro-ferme="">{tr('plans20.ferme')}</div> : null}
      </div>
    );
  };

  const ordre = ['pro', 'solo'];
  return (
    <div className="vrm-ofr vrm-ofr-theme" data-offres="" data-of-direction={direction} data-plan="pas-su" data-pro-ouvert={proOuvert ? '' : undefined} data-of-choix={plan}>
      <header className="vrm-ofr-tete">
        {titreEtat ? <div className="vrm-ofr-sur-titre">{titreEtat}</div> : null}
        <h2 className="vrm-ofr-titre">{essai ? tr('of.titre.essai', { n: essaiJours }) : tr(direction === 'b' ? 'of.titre.b' : 'of.titre.a')}</h2>
        <p className="vrm-ofr-sous">{tr('of.sous')}</p>
      </header>
      {gratuit ? (
        <div className="vrm-ofr-gratuit" role="status" data-of-gratuit="">
          <span className="vrm-ofr-gratuit-ic" aria-hidden="true"><Coche/></span>
          <span><b>{tr('of.gratuit.titre')}</b> {tr('of.gratuit.phrase')}</span>
        </div>
      ) : null}
      {annuelOuvert && direction === 'a' ? <Bascule valeur={f} onChange={onFormule} mois={moisOfferts}/> : null}

      {direction === 'a' ? (
        <div ref={zone} className="vrm-ofr-cartes" role="radiogroup" aria-label={tr('of.offresAria')}>
          {lueur ? <span className="vrm-ofr-lueur" aria-hidden="true" style={{ transform: `translate(${lueur.x}px, ${lueur.y}px)`, width: lueur.l, height: lueur.h }} data-of-lueur={plan}/> : null}
          {ordre.map(carte)}
        </div>
      ) : (
        <div className="vrm-ofr-b">
          <div className="vrm-ofr-b-g">
            <div ref={zone} className="vrm-ofr-pile" role="radiogroup" aria-label={tr('of.offresAria')} data-of-devant={plan}>
              <span className="vrm-ofr-halo" aria-hidden="true"/>
              {ordre.map(carte)}
            </div>
            {proOuvert ? <p className="vrm-ofr-indice" aria-hidden="true">{tr('of.toucheAutre', { nom: OFFRES[plan === 'pro' ? 'solo' : 'pro'].nom })}</p> : null}
          </div>
          <div className="vrm-ofr-b-d">
            {annuelOuvert ? <Bascule valeur={f} onChange={onFormule} mois={moisOfferts}/> : null}
            <section className="vrm-ofr-inclus" aria-label={tr('of.inclus')}>
              <div className="vrm-ofr-inclus-tete">
                <span className="vrm-ofr-inclus-titre">{tr('of.inclus')}</span>
                <span className="vrm-ofr-inclus-plan">VRM {OFFRES[plan].nom}</span>
              </div>
              <Points key={plan} plan={plan}/>
            </section>
            {plan === 'solo' ? (
              <section className="vrm-ofr-site is-b" data-of-site="">
                <div className="vrm-ofr-site-titre">{tr('of.quelSite')}</div>
                <Tuiles valeur={plateforme} onChange={onPlateforme}/>
              </section>
            ) : null}
          </div>
        </div>
      )}

      {remise}
      {msg && !etape ? msg : null}
      <div className="vrm-ofr-barre-action" data-of-action="">
        <button type="button" className="vrm-ofr-plein" data-continuer="" data-essai={essai ? '' : undefined} disabled={!pret || !!occupe} onClick={() => setEtape(true)}>{libelleBouton}</button>
        <p className="vrm-ofr-barre-note">{essai ? tr('of.essai.rien') : tr('of.sansEngagement')}</p>
      </div>
      {etape ? <FeuillePaiement plan={plan} plateforme={plateforme} prix={prixChoisi} essai={essai} essaiJours={essaiJours} cgv={cgv} cases={cases} occupe={occupe} msg={msg} onPayer={onPayer} onFermer={() => setEtape(false)} ancien={ancien} notes={notes}/> : null}
    </div>
  );
}
