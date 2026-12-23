// ══════════════════════════════════════════════════════════════════════════
// vrm.center/tarifs — LA PAGE PUBLIQUE DES TARIFS (14 nov., choix de Julien n° 144)
// « Solo et Pro côte à côte, ce que comprend l'essai, ce qui se passe à la fin, sans
// surprise. » Elle dit la VÉRITÉ du moment, rien d'autre :
//   · les montants : `PRIX_MOIS` / `PRIX_PRO_MOIS` (src/accueil-reglages.js), comparés aux
//     CGV et au serveur (`PRIX_CGV`, `PRIX_PRO_CGV` d'api/compte.js) par
//     scripts/audit-accueil-nouveaux.cjs ; les phrases des offres : `OFFRES`
//     (api/_lib/plan-regle.js) — la même que Paramètres et l'accueil ;
//   · l'essai et le prix en UNE phrase : `phraseEssaiPrix` (src/offrePublique.js), la même que
//     l'accueil et /declarer — (18 déc., revue des experts, B4) ni « Gratuit pour l'instant », ni
//     « bientôt », ni supplément par compte : les offres fixées par Julien (CLAUDE.md §3) ;
//   · « Le paiement n'est pas encore ouvert » tant que l'identité
//     de l'éditeur (public/legal/editeur.js, la même source que le serveur) est incomplète.
// Aucune fonction promise qui n'existe pas. Liens CGV, confidentialité, mentions légales.
// Un morceau à part (chargé seulement sur /tarifs) ; ses textes aussi (`ajouterTextes`).
// CSP : aucun script en ligne (editeur.js est un fichier servi par VRM, `script-src 'self'`).
// ══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, langueCourante, ajouterTextes } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import ChoixLangue from '../i18n/ChoixLangue.jsx';
import { PRIX_EXTENSION_MOIS, PRIX_PRO_MOIS, PRIX_ILLIMITE_MOIS, PRIX_EXTENSION_AN, PRIX_PRO_AN, MOIS_OFFERTS_AN, ESSAI_JOURS, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, montantCourt } from '../accueil-reglages.js';
import { OFFRES_VENDUES, LIMITES_OFFRES, inclusDe } from '../abonnement/offresInclus.js';   // (21 déc.) les trois offres, de la source
import { phraseEssaiPrix } from '../offrePublique.js';
import fr from '../i18n/langues/fr/tarifs.js';
import en from '../i18n/langues/en/tarifs.js';
import es from '../i18n/langues/es/tarifs.js';
import it from '../i18n/langues/it/tarifs.js';
import de from '../i18n/langues/de/tarifs.js';
import { suivreVisites } from '../accueil/visite.js';   // (5 déc.) le trafic, anonyme, listes fermées
import './tarifs.css';
import '../abonnement/choixForfait.css';   // (21 déc. soir) l'exception de palette de l'écran des offres, portée `data-offres-vtools`
import '../design/studio-reste-public.css';   // (14 nov., Studio bleu clair) le bleu clair, le plein d'encre

ajouterTextes({ fr, en, es, it, de });

const LEGAL = [['legal.cgv', '/legal/cgv.html'], ['legal.confidentialite', '/legal/confidentialite.html'], ['legal.mentions', '/legal/mentions-legales.html'], ['legal.cgu', '/legal/cgu.html']];

// L'identité de l'éditeur, lue dans le MÊME fichier que le serveur (qui refuse d'ouvrir
// le paiement tant qu'un champ obligatoire manque). `undefined` lecture · true complète ·
// false incomplète · null pas su (fichier pas chargé) — « pas su » ne dit rien.
export function editeurComplet(E, obligatoires) {
  if (!E || typeof E !== 'object' || !Array.isArray(obligatoires)) return null;
  return obligatoires.every((k) => E[k] != null && String(E[k]).trim() !== '');
}
function useEditeur() {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    const lire = () => setV(editeurComplet(window.VRM_EDITEUR, window.VRM_EDITEUR_OBLIGATOIRES));
    if (window.VRM_EDITEUR) { lire(); return undefined; }
    const s = document.createElement('script');
    s.src = '/legal/editeur.js'; s.async = true;
    s.onload = lire; s.onerror = () => setV(null);
    document.head.appendChild(s);
    return () => { s.onload = null; s.onerror = null; };
  }, []);
  return v;
}

// (22 déc., 17 h 55, décision de Julien) « −30 % à vie pour les 20 premiers, il en reste N » : N lu par le SERVEUR
// (`/api/compte?mode=places-lancement`, la base et les coupons Stripe). Trois états : `undefined` en cours, `null` pas su
// (rien ne s'affiche), un entier lu. Zéro place ⇒ rien non plus.
function usePlacesPremiers() {
  const [n, setN] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    fetch('/api/compte?mode=places-lancement', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { const v = j && j.lancement && j.lancement.premiers ? j.lancement.premiers.restantes : null; if (vivant) setN(Number.isInteger(v) && v >= 0 ? v : null); })
      .catch(() => { if (vivant) setN(null); });
    return () => { vivant = false; };
  }, []);
  return n;
}

export default function Tarifs() {
  const langue = useLangue();
  const editeur = useEditeur();
  const premiers = usePlacesPremiers();
  // (21 déc., landing-seo) Le titre dit les offres et leurs montants (de la source), comme celui que le build écrit dans tarifs.html.
  const nomsOffres = () => ({ nomGratuit: tr('offres.nom.gratuit'), nomExt: tr('offres.nom.extension'), nomPro: tr('offres.nom.pro') });
  React.useEffect(() => { try { document.title = tr('tarifs.titrePage', { ...nomsOffres(), ext: montantCourt(PRIX_EXTENSION_CENTIMES, langue), pro: montantCourt(PRIX_PRO_CENTIMES, langue) }); } catch (_) {} }, [langue]);
  React.useEffect(() => suivreVisites('tarifs'), []);
  // Le montant : la valeur des CGV telle quelle en français, au format de la langue ailleurs.
  const prix = (p) => (langueCourante() === 'fr' ? `${p} €` : monnaie(Number(String(p).replace(',', '.'))));
  // (21 déc., décision finale de Julien) TROIS offres — Gratuit, Extension (10 €), Tout VRM (20 €) — et rien d'autre. Ce que
  // chacune comprend : src/abonnement/offresInclus.js (nombres d'api/_lib/plan-offres.js, mots de tr()).
  const montantDe = (cle) => (cle === 'pro' ? PRIX_PRO_MOIS : cle === 'illimite' ? PRIX_ILLIMITE_MOIS : cle === 'extension' ? PRIX_EXTENSION_MOIS : '0');   // (22 déc.) + 25 €
  const L = LIMITES_OFFRES;
  const oui = tr('offres.cmp.oui'), non = tr('offres.cmp.non');
  const nb = (n) => (n == null ? tr('offres.cmp.illimite') : String(n));
  const lignes = [
    ['comptes', ...OFFRES_VENDUES.map((c) => nb(L[c].comptesVinted))],
    ['republications', ...OFFRES_VENDUES.map((c) => (L[c].republications == null ? tr('offres.cmp.illimite') : tr('offres.cmp.parMois', { n: L[c].republications })))],
    ['favoris', ...OFFRES_VENDUES.map((c) => (L[c].favoris == null ? tr('offres.cmp.illimite') : tr('offres.cmp.parMois', { n: L[c].favoris })))],
    ['offres', ...OFFRES_VENDUES.map((c) => (L[c].offresJour == null ? tr('offres.cmp.illimite') : tr('offres.cmp.parJour', { n: L[c].offresJour })))],
    // (21 déc. soir, Julien) À 10 € : les bordereaux à SON numéro ou au titre ; les numéros VRM, la compta, les achats reliés : 20 €.
    ['bordereaux', ...OFFRES_VENDUES.map((c) => (L[c].app === 'apercu' ? non : tr(L[c].numerosVrm ? 'offres.cmp.bordereaux.pro' : 'offres.cmp.bordereaux.extension')))],
    ['numeros', ...OFFRES_VENDUES.map((c) => (L[c].numerosVrm && L[c].achatsRelies ? oui : non))],
    ['compta', ...OFFRES_VENDUES.map((c) => (L[c].compta ? oui : non))],   // (23 déc.) totaux, analyses, compta : dès l’offre Tout VRM (pro)
    // (21 déc. soir) Le filigrane de VRM (ancienne annonce reconnue, N° suivi) : Tout VRM seul ; Republier à la main reste partout.
    ['filigrane', ...OFFRES_VENDUES.map((c) => (L[c].filigrane ? oui : non))],
    // (21 déc. soir, Julien) Leboncoin, Vestiaire et eBay : Tout VRM seul (`plateformes`).
    // (22 déc., grille 10 / 20 / 25 €) une plateforme au choix à 10 et 20 €, Vinted et eBay à 25 € ; l'IA dès 20 €.
    ['plateformes', ...OFFRES_VENDUES.map((c) => tr(L[c].plateformes === 'toutes' ? 'offres.cmp.toutes' : L[c].plateformes === 'une' ? 'offres.cmp.unePlateforme' : 'offres.cmp.vinted'))],
    ['ia', ...OFFRES_VENDUES.map((c) => (L[c].ia ? oui : non))],
    ['crm', ...OFFRES_VENDUES.map((c) => (L[c].crm ? oui : non))],
    ['kops', ...OFFRES_VENDUES.map((c) => (L[c].kops ? oui : non))],
  ];
  const offre = (cle) => (
    <article key={cle} className={`vt-offre vt-offre-${cle}`} data-offre={cle} data-prix-offre={montantDe(cle)}>
      {cle === 'pro' ? <span className="vf-reco" data-plus-choisi="">{tr('offres.recommande')}</span> : null}
      <div className="vt-offre-tete">
        <h2>{tr('offres.nom.' + cle)}</h2>
      </div>
      <p className="vt-montant"><b data-montant={cle}>{prix(montantDe(cle))}</b>{cle === 'gratuit' ? null : <span>{tr('accueil.prix.parMois')}</span>}</p>
      <ul className="vt-inclus" data-inclus={cle}>
        {inclusDe(cle).map(([k, p]) => <li key={k} data-inclus-ligne={k}><Coche />{tr(k, p)}</li>)}
      </ul>
      {/* (22 déc., parcours-inconnu) Un inconnu lit une offre et veut la prendre : chaque carte porte SON geste (un contour,
          le plein reste celui du bas). Avant, aucune carte ne se touchait : il fallait remonter au « Essayer » du haut. */}
      <a href="/?inscription" className="vt-btn vt-btn-neutre vt-offre-cta" data-offre-cta={cle} aria-label={tr('tarifs.offre.commencerNom', { nom: tr('offres.nom.' + cle) })}>{tr('tarifs.offre.commencer')}</a>
    </article>
  );
  return (
    <div className="vt" data-tarifs="" data-editeur={editeur === undefined ? 'lecture' : editeur === null ? 'passu' : editeur ? 'complet' : 'incomplet'}>
      <div className="vt-lumiere" aria-hidden="true" />
      <header className="vt-nav">
        <a className="vt-marque" href="/"><img src="/vrm-logo-v5-96.png" srcSet="/vrm-logo-v5-96.png 1x, /vrm-logo-v5-192.png 2x" alt="" width="28" height="28" /><b>VRM</b></a>
        <nav className="vt-nav-droite" aria-label={tr('accueil.nav.sections')}>
          <a href="/?connexion" className="vt-lien" data-cta-nav="connexion">{tr('auth.titre.in')}</a>
          <a href="/?inscription" className="vt-btn vt-btn-petit vt-btn-neutre" data-cta="inscription-nav">{tr('accueil.cta.court')}</a>
        </nav>
      </header>
      <main className="vt-in">
        <section className="vt-hero">
          <p className="vt-surtitre">{tr('tarifs.surtitre')}</p>
          <h1 className="vt-h1">{tr('tarifs.titre')}</h1>
          <p className="vt-chapo">{tr('tarifs.chapo', { e: prix(PRIX_EXTENSION_MOIS), p: prix(PRIX_PRO_MOIS), i: prix(PRIX_ILLIMITE_MOIS) })}</p>
          {editeur === false ? <div className="vt-ligne-etat" role="note" data-etat-paiement="ferme"><span data-paiement-ferme="">{tr('tarifs.etat.ferme')}</span></div> : null}
          {Number.isInteger(premiers) && premiers > 0 ? <p className="vt-ligne-etat" data-places-premiers={premiers}>{tr('vitrine.lancementPremiers', { n: premiers })}</p> : null}
        </section>

        {/* (21 déc. soir, Julien) Les cartes d’offres à la VTools : zone sombre, Tout VRM liseré et recommandé (src/abonnement/choixForfait.css, portée `data-offres-vtools`). */}
        <section className="vt-offres" data-offres-vtools="" aria-label={tr('tarifs.offres.titre')}>
          {OFFRES_VENDUES.map(offre)}
        </section>
        {/* (21 déc., landing-seo — conseils #67, #24) Sous les cartes, sans toucher à leur style : la réassurance (vraie) et
            l'année (MOIS_PAYES_ANNUEL × le mois, CGV « Formule annuelle »). Les mêmes clés que la page d'accueil. */}
        <ul className="vt-rassure" data-rassure="">
          <li data-rassure-ligne="paiement">{tr('accueil.rassure.paiement')}</li>
          <li data-rassure-ligne="engagement">{tr('accueil.rassure.engagement')}</li>
          <li data-rassure-ligne="resilier">{tr('accueil.risque.resiliable')}</li>
        </ul>
        <p className="vt-note vt-an" data-prix-an="">{tr('accueil.offres.an', { n: MOIS_OFFERTS_AN, nomExt: tr('offres.nom.extension'), ext: prix(PRIX_EXTENSION_AN), nomPro: tr('offres.nom.pro'), pro: prix(PRIX_PRO_AN) })}</p>

        <section className="vt-section" aria-labelledby="vt-cmp">
          <h2 id="vt-cmp" className="vt-h2">{tr('tarifs.cmp.titre')}</h2>
          <div className="vt-tableau" role="table" data-comparaison="">
            <div className="vt-rangee vt-rangee-tete" role="row"><span role="columnheader" />{OFFRES_VENDUES.map((c) => <span key={c} role="columnheader">{tr('offres.nom.' + c)}</span>)}</div>
            {lignes.map(([k, ...v]) => (
              <div key={k} className="vt-rangee" role="row" data-cmp={k}><span role="rowheader">{tr(`offres.cmp.${k}`)}</span>{v.map((x, i) => <span key={OFFRES_VENDUES[i]} role="cell" data-cmp-offre={OFFRES_VENDUES[i]}>{x}</span>)}</div>
            ))}
          </div>
        </section>

        <section className="vt-section" aria-labelledby="vt-essai">
          {/* (21 déc. soir) L'essai se dit UNE fois sur la page : ici, en titre de sa section (plus dans le haut). */}
          <h2 id="vt-essai" className="vt-h2 vt-h2-essai" data-offre-essai="">{phraseEssaiPrix(tr, prix)}</h2>
          <ol className="vt-frise" data-essai={ESSAI_JOURS}>
            <li><span className="vt-jour">{tr('tarifs.essai.j1')}</span><b>{tr('tarifs.essai.debut.titre')}</b><p>{tr('tarifs.essai.debut.texte')}</p></li>
            <li><span className="vt-jour">{tr('tarifs.essai.pendant', { n: ESSAI_JOURS })}</span><b>{tr('tarifs.essai.milieu.titre')}</b><p>{tr('tarifs.essai.milieu.texte')}</p></li>
            <li><span className="vt-jour">{tr('tarifs.essai.apres', { n: Number(ESSAI_JOURS) + 1 })}</span><b>{tr('tarifs.essai.fin.titre')}</b><p>{tr('tarifs.essai.fin.texte')}</p></li>
          </ol>
          <p className="vt-note">{tr('tarifs.essai.uneFois')}</p>
        </section>

        <section className="vt-section" aria-labelledby="vt-apres">
          <h2 id="vt-apres" className="vt-h2">{tr('tarifs.apres.titre')}</h2>
          <div className="vt-cartes">
            {['resilier', 'rien', 'retract'].map((k) => (
              <article key={k} className="vt-carte" data-apres={k}><b>{tr(`tarifs.apres.${k}.titre`)}</b><p>{tr(`tarifs.apres.${k}.texte`)}</p></article>
            ))}
          </div>
        </section>

        <section className="vt-fin">
          <a href="/?inscription" className="vt-btn" data-cta="inscription">{tr('accueil.cta.essayer')}</a>
          <a href="/?exemple" className="vt-btn vt-btn-neutre" data-cta="exemple">{tr('accueil.cta.exemple')}</a>
          <p className="vt-note">{tr('tarifs.stripe')}</p>
        </section>
      </main>
      <footer className="vt-pied">
        <nav aria-label={tr('accueil.pied.informations')}>
          <a href="/">{tr('tarifs.accueil')}</a>
          {LEGAL.map(([l, h]) => <a key={h} href={h} data-lien-legal={h}>{tr(l)}</a>)}
        </nav>
        <ChoixLangue className="vt-langue" />
      </footer>
    </div>
  );
}
const Coche = () => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
