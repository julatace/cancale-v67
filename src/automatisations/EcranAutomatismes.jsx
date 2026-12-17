// ── src/automatisations/EcranAutomatismes.jsx — LE tableau des automatismes (13 déc., automatismes-clairs) ─────────────
// Julien (13 déc.) : « tout ce qui est automatisation […] que tout soit clair, précis, simple et traçable ». Un groupe par
// famille, une rangée par automatisme de la liste fermée (src/automatisations/cles.js) :
//   · à droite : Allumé · Éteint · Toujours · « — » (lu, jamais deviné) ;
//   · dessous : sa phrase (≤ 8 mots), puis « Dernier geste · il y a 12 min · N°45 · Offre acceptée 52 € », « Rien fait encore »
//     (jamais « 0 »), « Dernier geste : — » (pas lu), ou « Arrêté · vérification de Vinted » ;
//   · toucher la rangée ⇒ le journal « Ce que VRM a fait » (le MÊME, `JournalVrm` de Réglages) filtré sur CET automatisme.
// Les réglages restent où ils sont : « Régler » ouvre le panneau de l'extension, ou Paramètres → eBay. Aucune animation.
// Les règles (pures) : src/automatisations/tableau.js.
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { Page, Groupe, Rangee, Bouton, Feuille } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { tr } from '../i18n/index.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { reglagesPaliers } from '../negociationPaliers.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
import { tableauAutomatismes, depuis, resumeDuJour } from './tableau.js';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import './automatismes.css';   // (14 déc., simplifier-reglages) la colonne de 720 px à l'ordinateur

const JournalVrm = lazySur(() => import('../ecrans/Reglages.jsx').then((m) => ({ default: m.JournalVrm })));

// true/false par section `vinted_bleam` sur TOUS ses comptes Vinted ; `null` si la ligne n'est pas lue.
function bleamLu(load) {
  let b = null;
  try { b = load('vinted_bleam', null); } catch (_) { return null; }
  if (!b || typeof b !== 'object' || !b.comptes || typeof b.comptes !== 'object') return null;
  const sec = {};
  for (const uid of Object.keys(b.comptes)) { const r = bleamDe(b, uid); for (const s of Object.keys(r)) sec[s] = sec[s] === true || (r[s] && r[s].actif === true); }
  return (s) => (Object.prototype.hasOwnProperty.call(sec, s) ? sec[s] : false);
}

const eur = (n) => `${Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} €`;
function quand(at) {
  const d = depuis(at);
  if (!d) return '—';
  return d.u === 'now' ? tr('autoT.maintenant') : tr('autoT.' + d.u, { n: d.n });
}
// « N°45 · Offre acceptée · 52 € » : l'article par son IDENTITÉ (N° noté, sinon la fiche de son identifiant), jamais un titre.
function resume(e, numeroDeItem) {
  const morceaux = [];
  const num = e.num || (e.cle && e.cle.item && numeroDeItem(e.cle.item)) || null;
  if (num) morceaux.push('N°' + num);
  morceaux.push(e.type === 'ebay_auto' ? tr('autoJ.m.' + e.moteur) : tr('autoJ.r.' + e.resultat));
  if (e.resultat !== 'ok' && e.type === 'ebay_auto') morceaux.push(tr('autoJ.r.' + e.resultat));
  if (e.raison && e.resultat !== 'ok') morceaux.push(tr('autoRaison.' + e.raison));
  const px = e.prix;
  if (px && Number.isFinite(px.de) && Number.isFinite(px.vers)) morceaux.push(`${eur(px.de)} → ${eur(px.vers)}`);
  else if (px && Number.isFinite(px.p)) morceaux.push(eur(px.p));
  return morceaux.join(' · ');
}

function sousTitre(r, numeroDeItem) {
  const phrase = tr('autoCle.' + r.a.cle + '.p');
  // (16 déc., fusion — demande du tri) « Dernier geste » n'est écrit que s'il est SU (un geste, ou « Rien fait encore ») ou si
  // l'automatisme est arrêté ; en lecture ou pas lu, la rangée ne dit que sa phrase (le « pas lu » est dit une fois : le jour en tête).
  let ligne = null;
  if (r.arret) ligne = tr('autoT.arret', { raison: tr('autoRaison.' + (r.arret.raison || 'autre')) });
  else if (r.dernier === false) ligne = tr('autoT.rien');
  else if (r.dernier && typeof r.dernier === 'object') ligne = tr('autoT.dernier', { quand: quand(r.dernier.at) }) + ' · ' + resume(r.dernier, numeroDeItem);
  if (ligne == null) return <span data-auto-p="">{phrase}</span>;
  return <><span data-auto-p="">{phrase}</span><br/><span data-auto-ligne="">{ligne}</span></>;
}

// « Aujourd'hui : Messages aux favoris · 14 · Accepter les offres · 3 » — chaque morceau ouvre SON journal filtré.
function ResumeJour({ jour, ouvrir }) {
  const etat = jour === undefined ? 'lecture' : jour === null ? 'passu' : jour.length ? 'lu' : 'rien';
  // (16 déc., tri des PR) Journal pas lu : la ligne se tait (plus de « — (journal pas lu) »).
  if (etat === 'passu') return <div hidden data-auto-jour="passu"/>;
  return (
    <div style={{ padding: '0 var(--n-marge, 22px) 12px' }} data-auto-jour={etat}>
      {etat === 'lecture' ? <p style={{ margin: 0 }}>{tr('autoJour.lecture')}</p>
        : etat === 'passu' ? <p style={{ margin: 0 }}>{tr('autoJour.passu')}</p>
        : etat === 'rien' ? <p style={{ margin: 0 }}>{tr('autoJour.rien')}</p>
        : <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
            <strong style={{ marginRight: 4 }}>{tr('autoJour.titre')}</strong>
            {jour.map((x) => <Bouton key={x.cle} variante="texte" onClick={() => ouvrir(x.cle)} attrs={{ 'data-auto-jour-cle': x.cle, 'data-auto-jour-n': String(x.n) }}>{tr('autoJour.morceau', { nom: tr('autoCle.' + x.cle), n: x.n })}</Bouton>)}
          </div>}
    </div>
  );
}

export function EcranAutomatismes({ load, lireJournal = null, ouvrirReglage = null }) {
  // Relu à CHAQUE rendu : les réglages arrivent du nuage APRÈS le premier rendu.
  const [, relu] = React.useState(0);
  React.useEffect(() => { const f = () => relu((n) => n + 1); window.addEventListener('vrm:nuage-relu', f); window.addEventListener('vrm:save', f);
    return () => { window.removeEventListener('vrm:nuage-relu', f); window.removeEventListener('vrm:save', f); }; }, []);
  // Le journal : `undefined` en cours · `null` pas lu · { evenements, pasLu, etatsAuto }.
  const [journal, setJournal] = React.useState(typeof lireJournal === 'function' ? undefined : null);
  React.useEffect(() => {
    if (typeof lireJournal !== 'function') return undefined;
    let mort = false;
    lireJournal().then((j) => { if (!mort) setJournal(j && Array.isArray(j.evenements) ? j : null); }, () => { if (!mort) setJournal(null); });
    return () => { mort = true; };
  }, [lireJournal]);
  const [ouvert, setOuvert] = React.useState(null);   // la clé dont le journal est ouvert
  let fiches = {};
  try { fiches = load('vinted_annonce_numeros', {}) || {}; } catch (_) { fiches = {}; }
  const numeroDeItem = (id) => (fiches[id] && fiches[id].numero) || null;
  let groupes = [];
  try {
    // SES plateformes, si elles sont choisies (Paramètres) : un automatisme d'aucune d'elles n'est pas montré ; pas choisies ⇒ tout.
    const pl = lirePlateformes(load(CLE_PLATEFORMES, null));
    groupes = tableauAutomatismes({ load, bleam: bleamLu(load), paliersActif: (x) => reglagesPaliers(x).actif, journal, sites: pl && pl.sites.length ? pl.sites : null,
      etatsAuto: journal === undefined ? undefined : journal ? journal.etatsAuto : null });
  } catch (_) { groupes = []; }
  // (16 déc.) Un état pas lu n'a plus de « — » à droite : le groupe le dit UNE fois en pied (« Pas encore lu par l'extension »).
  const valeur = (etat) => (etat === true ? tr('auto.e.on') : etat === false ? tr('auto.e.off') : etat === 'toujours' ? tr('autoT.toujours') : '');
  const piedGroupe = (g) => (g.rangees.some((r) => nomEtat(r.etat) === 'passu') ? tr('auto.e.passuTous') : '');
  const nomEtat = (etat) => (etat === true ? 'on' : etat === false ? 'off' : etat === 'toujours' ? 'toujours' : 'passu');
  let jour = null; try { jour = resumeDuJour(journal); } catch (_) { jour = null; }
  const n = groupes.reduce((k, g) => k + g.rangees.filter((r) => r.etat === true).length, 0);
  const ancien = groupes.some((g) => g.rangees.some((r) => r.dernier === null)) && journal && journal.evenements.some((e) => e && e.source === 'extension' && e.auto === true && !e.cleAuto);
  const regler = (g) => {
    const r0 = g.rangees.find((r) => r.a.regler);
    const rg = r0 && r0.a.regler;
    if (!rg) return null;
    if (rg.ou === 'extension') return <BoutonExtension action="automatisations" variante="texte" libelle={tr('autoT.regler')} sansRaison attrs={{ 'data-auto-regler': g.groupe }}/>;
    const aller = () => { if (rg.ancre === 'ebay-automatismes') { try { window.dispatchEvent(new Event('vrm:ebay-automatismes')); } catch (_) {} } else if (typeof ouvrirReglage === 'function') ouvrirReglage(rg.ancre); };
    return <Bouton variante="texte" onClick={aller} attrs={{ 'data-auto-regler': g.groupe }}>{tr('autoT.regler')}</Bouton>;
  };
  return (
    <Page titre={tr('auto.titre')} attrs={{ 'data-ecran-automatismes': '', 'data-auto-actives': String(n), 'data-auto-journal': journal === undefined ? 'lecture' : journal ? 'lu' : 'passu' }}>
      <div className="n-auto-colonne">
      <div style={{ padding: '0 var(--n-marge, 22px) 8px' }}>
        <p style={{ margin: '0 0 6px' }} data-auto-phrase="">{tr('autoT.phrase')}</p>
        <Pourquoi>{tr('autoT.pourquoi')}{ancien ? <><br/>{tr('autoT.ancien')}</> : null}</Pourquoi>
      </div>
      {/* (13 déc.) Ici, une rangée d'action en tête (« Tout arrêter », posée par l'extension — session N3). */}
      <ResumeJour jour={jour} ouvrir={setOuvert}/>
      {groupes.map((g) => (
        <Groupe key={g.groupe} titre={tr('autoGrp.' + g.groupe)} action={regler(g)} pied={piedGroupe(g)} attrs={{ 'data-auto-groupe': g.groupe }}>
          {g.rangees.map((r) => (
            <Rangee key={r.a.cle} titre={tr('autoCle.' + r.a.cle)} sousTitre={sousTitre(r, numeroDeItem)} sousLignes={2} valeur={valeur(r.etat)}
              fin="chevron" onClick={() => setOuvert(r.a.cle)}
              attrs={{ 'data-auto-type': r.a.cle, 'data-auto-etat': nomEtat(r.etat),
                'data-auto-dernier': r.dernier === undefined ? 'lecture' : r.dernier === null ? 'passu' : r.dernier === false ? 'rien' : String(r.dernier.at || ''),
                'data-auto-arret': r.arret ? (r.arret.raison || 'autre') : undefined }}/>
          ))}
        </Groupe>
      ))}
      {ouvert ? (
        <Feuille ouverte detente="pleine" titre={tr('autoCle.' + ouvert) + ' · ' + tr('autoT.journal')} onFermer={() => setOuvert(null)} attrs={{ 'data-auto-journal-feuille': ouvert }}>
          <React.Suspense fallback={<p>{tr('autoT.lecture')}</p>}>
            <JournalVrm auto={ouvert}/>
          </React.Suspense>
        </Feuille>
      ) : null}
      </div>
    </Page>
  );
}
