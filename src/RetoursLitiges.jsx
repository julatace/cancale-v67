// ══════════════════════════════════════════════════════════════════════════════
//  RETOURS ET LITIGES — L'ASSISTANT (11 nov., lot retours-litiges)
//  Julien : « pour les retours on doit avoir les bordereaux à imprimer aussi ».
//  · `RetoursAchatBloc` (Achats) : une carte par bordereau de retour reçu par e-mail —
//    N°, date limite de dépôt LUE, suivi, remboursement PROUVÉ ou « Pas encore remboursé »,
//    « Imprimer le bordereau » (tamponné « RETOUR · N°… »).
//  · `RetoursAImprimer` : la même liste, en section « Retours » de « Tout imprimer ».
//  · `PasAPasRetour` : la feuille d'une vente en retour / litige (délais avec leur source,
//    ce qu'il fait et quand, ses preuves, « Préparer mon dossier », « Paire revenue »,
//    « Pas la bonne paire / abîmée »).
//  Les règles : src/retoursAchat.js, src/retourPasAPas.js. Textes : tr().
//  Une section ajoutée — les écrans Colis (lot revue-colis) ne sont pas réécrits.
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, localeCourante } from './i18n/index.js';
import { quandLimite, etapesRetour, joursAvantLimite } from './retoursAchat.js';
import { lienSuivi } from '../api/_lib/suivi-colis.js';   // (15 nov., lot retours-suivi) la page publique du transporteur (adresses attestées)
import { LogoTransporteur, LogoInconnu } from './PastilleTransporteur.jsx';
import { BoutonBase } from './composants/Bouton.jsx';
import './styles-retours.css';
import './natif/actions.css';
import './styles-retours-cartes.css';   // (23 nov., lot retours-suivi) la carte refaite : gris clair, carte blanche, aucun orange
import { motsVendeur } from './profilVendeur.js';
import { useBaseKO } from './baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : la coque le dit, une fois
import { Feuille } from './natif/Feuille.jsx';   // (8 déc.) « N remboursés ou plus anciens › » d'Achats v3 : leur liste dans une feuille
import { BoutonTexteV3 } from './natif/v3.jsx';   // (8 déc.) le bouton de texte v3 (« Plus anciens › »)
import { attrCible } from './cibleNotif.js';   // (15 nov.) la notification « À renvoyer » ouvre CETTE carte
import { assistantLitige } from './assistantLitige.js';   // (9 déc.) l'assistant litige et retour : date limite, étapes, preuves
import { SIGNALER_JOURS_VINTED } from './retourPasAPas.js';
import { gesteDansVrm, clicGeste } from './ebay/gesteLitige.js';   // (29 déc., revue) un retour eBay que VRM sait traiter
// (intégration g1) retours-litiges × vocabulaire-article : les textes qui nomment l'article ont une variante
// `.art` (« l’article ») hors Sneakers ; un vendeur Sneakers garde « la paire » mot pour mot.
const AVEC_ART = new Set(['pap.verifier', 'pap.etape.recevoir', 'pap.etape.fait', 'pap.revenue', 'pap.revenueN', 'pap.contester', 'asl.e.verifier', 'asl.e.stock']);
const tv = (k, p) => tr(AVEC_ART.has(k) && motsVendeur().nom !== 'paire' ? k + '.art' : k, p);

const ICONE_RETOUR = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>
);


// (15 nov., lot retours) « Quand » en mots : « avant demain 10 h », « avant lun. 23 nov. 10 h »,
// « d'ici le 23 nov. » (l'avis n'écrit pas d'heure : on n'en invente pas). Heure de Paris.
const dateMots = (jour) => {
  const t = Date.parse(String(jour || '') + 'T12:00:00Z'); if (!isFinite(t)) return '';
  try { return new Date(t).toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; }
};
export function phraseQuand(c, now = Date.now()) {
  const q = quandLimite(c, now);
  if (!q) return tr('renv.quand.nonLue');
  const date = dateMots(q.jour), h = q.heure;
  if (q.cle === 'passee') return tr('renv.quand.passee', { date });
  if (q.cle === 'auj') return h ? tr('renv.quand.aujH', { h }) : tr('renv.quand.auj');
  if (q.cle === 'demain') return h ? tr('renv.quand.demainH', { h }) : tr('renv.quand.demain');
  return h ? tr('renv.quand.dateH', { date, h }) : tr('renv.quand.date', { date });
}
const dateCourte = (iso) => { const t = Date.parse(String(iso || '')); if (!isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };

// Le nom d'un transporteur (sa clé). (15 nov., lot retour-parfait) La phrase « où en est le retour » est devenue
// les ÉTAPES (`EtapesRetour`, plus bas) : chaque coche prouvée, jamais deux fois la même date sur la carte.
const NOMS_TRANSP = { mondialrelay: 'Mondial Relay', chronopost: 'Chronopost', vinted: 'Vinted Go', colissimo: 'Colissimo', laposte: 'La Poste', ups: 'UPS', dpd: 'DPD', gls: 'GLS', relaiscolis: 'Relais Colis', shop2shop: 'Shop2Shop', inpost: 'InPost' };
export const nomTransp = (cle) => NOMS_TRANSP[String(cle || '').toLowerCase()] || '';
// D'où vient le fait : « lu dans l'e-mail Mondial Relay » / « lu chez Mondial Relay ».
function sourceFait(c) {
  const f = c.faits; if (!f) return '';
  const n = nomTransp(c.transporteur || f.carrier);
  return f.source === 'email' ? (n ? tr('renv.source.email', { t: n }) : tr('renv.source.emailSans')) : (n ? tr('renv.source.transp', { t: n }) : tr('renv.source.transpSans'));
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  (23 nov., lot retours-suivi — Julien, captures iPhone d'Achats → « À renvoyer » : « je veux que tu fasses le suivi
//  des colis retournés ») LA CARTE D'UN RETOUR, REFAITE. Gris clair, carte blanche, AUCUN orange : l'urgence se dit à
//  l'encre (gras, étiquette au contour), jamais en couleur. Une carte = la tête (photo, titre, N°, étiquette), UNE ligne
//  d'état (« Date limite de dépôt dépassée · lun. 23 nov. 10 h »), au plus une phrase courte (le détail sous
//  « Pourquoi ? »), la frise HORIZONTALE des 5 étapes (une étape postérieure prouvée coche les précédentes « date pas
//  vue », src/retoursAchat.js `etapesRetour`), le n° de suivi (logo, un toucher = copié), puis des VRAIS boutons
//  (icône + verbe : Imprimer, Déposé, Suivre, Vinted — la forme des boutons communs, `n-actions` / `n-bouton`).
//  Plus aucun bouton hors d'une carte : tout geste vit DANS sa carte. Les repères `data-retour-*` sont ceux d'avant.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const IC = {
  imprimer: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7" rx="1"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/></svg>,
  depose: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>,
  suivre: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>,
  externe: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>,
  copier: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>,
};

// Une « Pourquoi ? » repliée (la forme commune `n-pourquoi`) : le texte long n'est pas à l'écran tant qu'on ne le demande pas.
function PourquoiRetour({ children, attrs = null }) {
  if (!children) return null;
  return (
    <details className="n-pourquoi vrm-rt-pq" data-n-pourquoi="" {...(attrs || {})}>
      <summary>{tr('rt.pourquoi')}</summary>
      <div className="n-pourquoi-texte">{children}</div>
    </details>
  );
}

// Un lien qui ouvre un site, à la forme d'un geste de la carte. (25 nov., achats-retours-design) Trois formes, distinctes à
// l'œil : `plein` (LE geste de l'écran, un seul), `contour` (le geste de CETTE carte), `lien` (les autres : texte souligné,
// toujours ≥ 44 px au doigt). Jamais deux gros boutons côte à côte.
const VARIANTE = { plein: 'plein', contour: 'teinte', lien: 'texte' };
function LienBouton({ href, icone, forme = 'contour', attrs = null, children }) {
  return (
    <span className={'n-bouton-bloc vrm-rt-geste is-' + forme}>
      <a className="n-bouton n-action vrm-rt-a" data-n-variante={VARIANTE[forme] || 'teinte'} href={href} target="_blank" rel="noreferrer" {...(attrs || {})}>
        {forme !== 'lien' ? <span className="n-bouton-icone" aria-hidden="true">{icone}</span> : null}<span className="n-bouton-libelle">{children}</span>
      </a>
    </span>
  );
}

// Le n° de suivi du retour : le logo du transporteur, le n° (un toucher = copié). « Suivre » est un bouton de la carte.
function LigneSuiviRetour({ c }) {
  const [copie, setCopie] = React.useState(false);
  if (!c.suivi) return null;
  const cle = String(c.transporteur || (c.faits && c.faits.carrier) || '').toLowerCase();
  const copier = async () => { try { await navigator.clipboard.writeText(c.suivi); setCopie(true); setTimeout(() => setCopie(false), 1600); } catch (_) { setCopie(false); } };
  return (
    <div className="vrm-rt-suivi" data-retour-suivi-ligne={c.suivi} data-retour-transporteur={cle || ''}>
      <span className="vrm-rt-logo" title={nomTransp(cle) || undefined}>{cle ? <LogoTransporteur cle={cle} taille={18} repli={<LogoInconnu taille={18}/>}/> : <LogoInconnu taille={18}/>}</span>
      <button type="button" className="sb-lien vrm-rt-copier" data-retour-copier={c.suivi} aria-label={tr('renv.copierAria', { n: c.suivi })} onClick={copier}>
        <span>{copie ? tr('renv.copie') : c.suivi}</span>{copie ? null : IC.copier}
      </button>
    </div>
  );
}
// L'adresse publique de suivi du transporteur (attestée seulement ; jamais une simple recherche).
const lienSuiviRetour = (c) => {
  if (!c.suivi) return null;
  const cle = String(c.transporteur || (c.faits && c.faits.carrier) || '').toLowerCase();
  const l = cle ? lienSuivi(cle, c.suivi) : null;
  return l && l.site ? l.url : null;
};

// Le bouton d'impression : quatre états (prêt · préparation · à ouvrir · pas imprimé), jamais muet.
// (15 nov., lot retour-parfait) Sur iPhone, la feuille de partage (« Imprimer ») ne s'ouvre que DANS le
// toucher : le PDF tamponné est donc PRÉPARÉ dès que la carte s'affiche (`onPreparer`), et le toucher
// l'ouvre sans rien attendre. Pas encore prêt au moment du toucher ⇒ préparé, puis « Ouvrir » (SON second
// toucher) — jamais un téléchargement muet. La phrase d'état se pose sous les boutons (`onEtat`).
function Imprimer({ c, onImprimer, onPreparer = null, forme = 'contour', onEtat }) {
  const [etat, setEtat] = React.useState('');
  React.useEffect(() => {
    if (onPreparer && c.pdf) { try { const p = onPreparer(c); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.cle, c.num, c.titre, c.pdf]);
  React.useEffect(() => { if (onEtat) onEtat(etat); }, [etat]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fin = (r) => setEtat(r === 'ok' ? '' : r === 'bouton' ? 'bouton' : 'passu');
  const go = () => {
    if (etat === 'encours') return;
    let p; try { p = onImprimer(c); } catch (_) { p = 'passu'; }
    if (!p || typeof p.then !== 'function') { fin(p); return; }
    setEtat('encours');
    p.then(fin, () => fin('passu'));
  };
  return (
    <span className={'n-bouton-bloc vrm-ret-imprimer vrm-rt-geste is-' + forme}>
      <button type="button" className="n-bouton n-action vrm-renv-imprimer" data-n-variante={VARIANTE[forme] || 'teinte'} data-imprime="1" data-retour-imprimer={c.tx} data-retour-imprimer-etat={etat || 'pret'}
        aria-busy={etat === 'encours' ? 'true' : undefined} onClick={go}>
        {etat === 'encours' ? <span className="n-roue" aria-hidden="true"/> : forme !== 'lien' ? <span className="n-bouton-icone" aria-hidden="true">{IC.imprimer}</span> : null}
        <span className="n-bouton-libelle">{etat === 'encours' ? tr('rt.a.impression') : etat === 'bouton' ? tr('renv.pdf.ouvrir') : tr('rt.a.imprimer')}</span>
      </button>
    </span>
  );
}

// LA FRISE DES 5 ÉTAPES. (25 nov., achats-retours-design — Julien : « Livré au ven- deur » coupé, « date pas vue » sous deux
// étapes, « Remboursé » écrit trois fois.) Deux tailles, la même règle (`etapesRetour`, jamais une date inventée) :
//  · `courte` (une carte en cours) : cinq points reliés, sans libellé à l'écran — la ligne d'état, juste au-dessus, dit déjà
//    où il en est ; chaque point garde son nom et son détail pour le lecteur d'écran ;
//  · détaillée (un retour terminé, déplié) : cinq libellés COURTS qui tiennent sur une ligne (« Reçu » au lieu de « Livré au
//    vendeur »), la date sous l'étape quand elle est lue. « date pas vue » n'est plus écrit sous chaque étape : le rond au
//    contour le montre, la phrase de la carte le dit UNE fois (« Étapes d'avant faites, dates pas vues. »). Ce qui redirait la
//    ligne d'état (le montant remboursé, « avant le … ») reste pour le lecteur d'écran seulement.
// Plein + coche = prouvé et daté ; contour + coche = fait, date pas vue ; rond pointé = où il en est ; creux = à venir ;
// pointillé = passé sans preuve.
const COCHE = <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>;
function texteEtapeRetour(e, c) {
  const pasVue = e.implicite ? tr('rt.f.datePasVue') : '';
  if (e.cle === 'bordereau') return { lib: tr('rt.f.bordereau'), det: e.etat === 'ici' ? tr('rt.f.attendu') : pasVue || nomTransp(e.transporteur) };
  if (e.cle === 'deposer') return e.etat === 'fait' || e.etat === 'saute'
    ? { lib: tr('rt.f.depose'), det: pasVue || [dateCourte(e.at), e.parLui ? tr('renv.et.parToi') : ''].filter(Boolean).join(' · ') }
    : { lib: tr('rt.f.depose'), det: e.etat === 'ici' && c && c.limiteJour ? tr('rt.f.avant', { date: dateCourte(c.limiteIso) }) : '', redit: true };
  if (e.cle === 'route') return { lib: tr(e.revient ? 'rt.f.revient' : 'rt.f.route'), det: pasVue };
  if (e.cle === 'livre') return { lib: tr(e.relais && e.etat === 'ici' ? 'rt.f.relais' : 'rt.f.recu'), det: pasVue || dateCourte(e.at) };
  // Remboursé : le montant ET sa date (le retour terminé déplié ne redit plus sa ligne d'état : la frise la porte).
  const det = e.etat === 'fait' ? (e.montant != null ? monnaie(e.montant) : dateCourte(e.at)) : e.etat === 'ici' ? tr('renv.et.sous2j') : '';
  return { lib: tr('rt.f.rembourse'), det, det2: e.etat === 'fait' && e.montant != null ? dateCourte(e.at) : '' };
}
function EtapesRetour({ c, courte = false }) {
  const l = etapesRetour(c);
  if (!l.length) return null;
  return (
    <ol className={'vrm-rt-frise' + (courte ? ' is-courte' : '')} aria-label={tr('renv.et.titre')} data-retour-etapes={courte ? 'courte' : 'detail'} data-retour-phrase-etape={c.etape}>
      {l.map((e) => {
        const { lib, det, det2, redit } = texteEtapeRetour(e, c);
        const partiel = e.cle === 'rembourse' && e.etat === 'fait' && c.rembourse && c.rembourse.partiel && e.montant != null;
        // À l'écran sous l'étape : une vraie date (ou « à télécharger », « sous 2 jours ») ; « date pas vue » et ce que la ligne
        // d'état dit déjà vont au lecteur d'écran seulement.
        const detVu = !courte && det && !e.implicite && !redit;
        return (
          <li key={e.cle} className={'vrm-rt-et is-' + e.etat + (e.implicite ? ' is-implicite' : '')} data-retour-et={e.cle} data-retour-et-etat={e.etat} data-retour-et-implicite={e.implicite ? '1' : '0'} aria-current={e.etat === 'ici' ? 'step' : undefined}>
            <i aria-hidden="true">{e.etat === 'fait' ? COCHE : null}</i>
            <b className={courte ? 'vrm-sr-seul' : undefined}>{lib}</b>
            {det ? <span className={detVu ? undefined : 'vrm-sr-seul'} data-retour-et-detail="">{partiel ? tr('renv.et.partiel', { montant: det }) : det}</span> : null}
            {det && det2 ? <span className={detVu ? undefined : 'vrm-sr-seul'}>{det2}</span> : null}
          </li>);
      })}
    </ol>
  );
}

// La LIGNE D'ÉTAT de la carte : un titre (où il en est), ce qui va à droite (la date), au plus une phrase courte (≤ 8 mots)
// et sa « Pourquoi ? ». Une seule source : la carte (`c`, src/retoursAchat.js) — rien n'est recalculé ici.
function etatCarte(c, now0) {
  const now = Number.isFinite(now0) ? now0 : Date.now();   // l'appelant d'Achats ne passe pas `now` : l'heure de l'appareil
  const q = quandLimite(c, now);
  const f = c.faits;
  const montrerLimite = c.etape === 'a-deposer' && !c.faitsEnCours;
  if (montrerLimite) {
    if (q && q.cle === 'passee') return { cle: 'depassee', tag: 'depassee', titre: tr('rt.etat.depassee'), droite: [dateMots(q.jour), q.heure].filter(Boolean).join(' · '), court: tr('rt.court.depassee'), pq: tr('rt.pq.depassee'), bande: 'passee' };
    const n = joursAvantLimite(c, now);
    return { cle: 'a-deposer', tag: 'a-deposer', titre: q ? <>{tr('renv.bande.a')} <span className={'vrm-ret-limite' + (c.presse ? ' is-presse' : '')} data-retour-phrase-limite="">{phraseQuand(c, now)}</span></> : tr('renv.bande.a'),
      droite: q && n != null && n >= 2 ? tr('renv.bande.dans', { n }) : '', court: q ? tr('rt.court.sinon') : tr('renv.quand.nonLue'), pq: q ? tr('rt.pq.sinon') : '', bande: q ? q.cle : 'nonLue' };
  }
  if (c.etape === 'rembourse') {
    const r = c.rembourse || {};
    const titre = r.montant != null ? tr(r.partiel ? 'rt.etat.remboursePartiel' : 'rt.etat.rembourse', { montant: monnaie(r.montant) }) : tr('rt.etat.rembourseSans');
    const impl = etapesRetour(c).some((e) => e.implicite);
    return { cle: 'rembourse', tag: 'rembourse', titre, droite: dateCourte(r.at), court: impl ? tr('rt.court.implicite') : '', pq: impl ? tr('rt.pq.implicite') : '' };
  }
  const src = sourceFait(c);
  if (c.etape === 'recu-vendeur') return { cle: 'livre', tag: 'livre', titre: tr('renv.et.livre'), droite: f ? dateCourte(f.at) : '', court: tr('rt.court.sous2j'), pq: src };
  if (c.etape === 'relais-vendeur') return { cle: 'relais', tag: 'route', titre: tr('renv.et.relais'), droite: f && f.at ? tr('rt.depuis', { date: dateCourte(f.at) }) : '', court: src };
  if (c.etape === 'revient') return { cle: 'revient', tag: 'route', titre: tr('renv.et.revient'), droite: f ? dateCourte(f.at) : '', court: src };
  if (c.etape === 'en-route') return { cle: 'route', tag: 'route', titre: tr('renv.et.route'), droite: f && f.deposeAt ? tr('rt.deposeLe', { date: dateCourte(f.deposeAt) }) : '', court: src };
  if (c.etape === 'depose') return { cle: 'depose', tag: 'depose', titre: tr('rt.etat.deposeToi'), droite: c.depose ? dateCourte(c.depose.le) : '', court: c.faitsPasSu ? tr('renv.suiviPasLu') : '' };
  return { cle: 'lecture', tag: 'a-deposer', titre: tr('rt.etat.lecture'), droite: '', court: '' };
}
// Le TON de l'état : un point devant la ligne d'état (plus de pastille qui redisait le mot). Gris = en attente, contour d'encre =
// délai dépassé, teal = en route, encre (point plein) = livré / remboursé — (29 déc.) jamais vert : vert = hausse seule (5 déc.). Jamais orange, jamais rouge.
const TONS = { 'a-deposer': 'gris', depassee: 'contour', route: 'teal', depose: 'gris', livre: 'encre', rembourse: 'encre' };

// Sans PDF rangé : POURQUOI (replié), en une phrase courte.
function sansPdfCourt(c) {
  const s = c.sansPdf; if (!s) return null;
  if (s.raison === 'pdf-absent') return { cle: 'pdf-absent', court: tr('rt.court.pdfAbsent'), pq: tr('renv.sansPdf.pdfAbsent', { date: dateCourte(s.emailLe) || '—' }) };
  if (s.raison === 'contredit') return { cle: 'contredit', court: tr('rt.court.contredit'), pq: tr('renv.sansPdf.contredit') };
  // (21 déc., `kopsretours`) lu sur l'outil, son PDF pas encore récupéré (la page ne l'a pas téléchargé) : dit, jamais laissé croire.
  if (s.raison === 'outil-pas-recupere') return { cle: 'outil-pas-recupere', court: tr('retourAF.pasRecupereCourt'), pq: tr('retourAF.pasRecupere') };
  return { cle: 'pas-recu', court: tr('rt.court.pasRecu'), pq: tr('renv.sansPdf.pasRecu') };
}

// UNE carte « À renvoyer » (Achats et Ma journée). `principal` : c'est la carte qui porte LE geste plein de l'écran.
// `compact` (Ma journée) : la tête, l'état, les gestes — sans la frise ni le n°.
// (25 nov., achats-retours-design — Julien, iPhone, Monochrome : « un écran par carte ».) La carte tient en ~1/3 d'écran :
//  · la tête : photo, titre (2 lignes au plus), N° et compte en petit ;
//  · l'ÉTAT écrit UNE fois (un point de couleur devant, plus de pastille qui le redisait), sa date et la phrase courte dessous,
//    « Pourquoi ? » en lien discret ;
//  · la frise courte (cinq points), le n° de suivi en ligne discrète (un toucher = copié) ;
//  · UN bouton (le geste utile maintenant : plein sur la carte principale de l'écran, au contour sinon), les autres en liens
//    soulignés à côté — aucun geste perdu, aucun caché.
//  · Un retour TERMINÉ (remboursé) est une rangée repliée (photo, titre, « Remboursé · 35,98 € · 20 nov. ») ; la toucher déplie
//    la frise détaillée, le n° et ses gestes.
export function CarteRenvoyer({ c, onImprimer, onPreparer = null, onDepose = null, Photo = null, now, compact = false, principal = false }) {
  const [etatImpr, setEtatImpr] = React.useState('');
  const P = Photo || (() => null);
  const ph = c.photo || '';
  const tuile = <span className="vrm-rt-tuile" aria-hidden="true">{ICONE_RETOUR}</span>;
  // (24 déc., litiges-sites — Julien, production : « pour les achats c'est atroce ») Plus de jargon sur la carte (« nom lu dans l'e-mail
  // Vinted ») : le compte seul ; d'où il vient passe sous « Pourquoi ? ».
  const meta = c.nomCompte ? tr('renv.compte', { c: c.nomCompte }) : '';
  const aDeposer = c.etape === 'a-deposer' || c.etape === 'depose';
  const e = etatCarte(c, now);
  const sp = sansPdfCourt(c);
  const partage = c.suiviPartage ? { court: tr('rt.court.partage'), pq: tr('renv.suiviPartage') } : null;
  const court = partage ? partage.court : sp && aDeposer ? sp.court : e.court;
  const pq = partage ? partage.pq : sp && aDeposer ? sp.pq : e.pq;
  const ton = TONS[e.tag] || 'gris';
  // (24 déc., litiges-sites) LE PROCHAIN GESTE, en une phrase (≤ 8 mots) sous l'état : ce qu'il a à faire MAINTENANT, jamais « Vinted »
  // tout court. Une seule source : la carte (étape prouvée, PDF rangé ou non, délai lu).
  const outilNom = c.via === 'souk' ? 'Souk' : 'Kops';
  const prochain = e.cle === 'depassee' ? tr('rt.p.depasse')
    : c.etape === 'a-deposer' && !c.faitsEnCours ? (c.pdf ? tr('rt.p.imprimer') : sp && sp.cle === 'outil-pas-recupere' ? tr('rt.p.outil', { o: outilNom }) : sp && sp.cle === 'contredit' ? tr('rt.p.contredit') : tr('rt.p.telecharger'))
    : c.etape === 'depose' ? tr('rt.p.depose')
    : c.etape === 'en-route' || c.etape === 'revient' || c.etape === 'relais-vendeur' ? tr('rt.p.route')
    : c.etape === 'recu-vendeur' ? tr('rt.p.recu') : '';
  // Les trois faits utiles à un acheteur : l'argent à récupérer (remboursé prouvé, sinon ce qu'il a payé, lu sur SA commande, sinon « — »),
  // où déposer (transporteur et point LUS), le n° de suivi du colis retour.
  const rb = c.rembourse || {};
  const montantTxt = rb.etat === 'oui' ? (rb.montant != null ? monnaie(rb.montant) : tr('rt.f.rembourse')) : (Number.isFinite(Number(c.montantPaye)) && Number(c.montantPaye) > 0 ? monnaie(Number(c.montantPaye)) : '—');
  const depot = [nomTransp(String(c.transporteur || (c.faits && c.faits.carrier) || '').toLowerCase()) || c.transporteur || '', c.point || ''].filter(Boolean).join(' · ');
  // (27 déc., Julien : « c'est pas beau du tout ») Une case sans valeur n'est plus dessinée (jamais trois « — » côte à côte).
  const faits = montantTxt === '—' && !depot && !c.suivi ? null : (
    <dl className="vrm-rt-faits" data-retour-faits="">
      {montantTxt === '—' ? null : <div data-retour-fait-cle="montant"><dt>{tr(rb.etat === 'oui' ? 'rt.k.montantRevenu' : 'rt.k.montant')}</dt><dd data-retour-fait-montant={montantTxt === '—' ? '' : montantTxt}>{montantTxt}</dd></div>}
      {depot ? <div data-retour-fait-cle="depot"><dt>{tr('rt.k.depot')}</dt><dd>{depot}</dd></div> : null}
      {c.suivi ? <div data-retour-fait-cle="suivi"><dt>{tr('rt.k.suivi')}</dt><dd><LigneSuiviRetour c={c}/></dd></div> : null}
    </dl>);
  const suivre = lienSuiviRetour(c);
  const fini = c.etape === 'rembourse' && !compact;
  const depasse = e.cle === 'depassee';
  // Les gestes, dans l'ordre du « maintenant » : le premier est LE bouton de la carte, les autres des liens.
  const G = {
    // (24 déc.) « Vinted » seul ne disait pas quoi faire : sans bordereau reçu, c'est « Télécharger sur Vinted » (le bordereau est dans la
    // commande) ; sinon « Voir sur Vinted », un lien discret.
    v: c.vinted ? (f) => <LienBouton key="v" href={c.vinted} icone={IC.externe} forme={f} attrs={{ 'data-retour-vinted': c.tx || c.conv || '' }}>{tr(aDeposer && !c.pdf && !(c.sansPdf && c.sansPdf.raison === 'outil-pas-recupere') && !(c.sansPdf && c.sansPdf.raison === 'contredit') ? 'rt.a.telecharger' : 'rt.a.voirVinted')}</LienBouton> : null,
    o: !c.pdf && c.sansPdf && c.sansPdf.raison === 'outil-pas-recupere' && c.sansPdf.lien ? (f) => <LienBouton key="o" href={c.sansPdf.lien} icone={IC.externe} forme={f} attrs={{ 'data-retour-outil-lien': c.tx || '' }}>{tr('retourAF.ouvrirDans', { o: c.via === 'souk' ? 'Souk' : 'Kops' })}</LienBouton> : null,
    // (2 janv. 2027) Parti (prouvé, ou SON « C'est déjà parti ») ⇒ plus aucune demande d'imprimer.
    i: c.pdf && c.etape === 'a-deposer' ? (f) => <Imprimer key="i" c={c} onImprimer={onImprimer} onPreparer={onPreparer} forme={f} onEtat={setEtatImpr}/> : null,
    // « Déposé » : SON geste tant qu'aucun fait du transporteur n'est lu ; un fait lu le remplace.
    d: onDepose && aDeposer && !c.faits ? (f) => (
      <span key="d" className={'n-bouton-bloc vrm-rt-geste is-' + f}>
        <button type="button" className="n-bouton n-action vrm-renv-depose" data-n-variante={VARIANTE[f] || 'teinte'} aria-pressed={c.depose ? 'true' : 'false'} data-retour-depose={c.cle} onClick={() => onDepose(c.cle, c)}>
          {f !== 'lien' && !c.depose ? <span className="n-bouton-icone" aria-hidden="true">{IC.depose}</span> : null}<span className="n-bouton-libelle">{tr(c.depose ? 'rt.a.partiAnnuler' : 'rt.a.parti')}</span>
        </button>
      </span>) : null,
    s: suivre && c.etape !== 'a-deposer' ? (f) => <LienBouton key="s" href={suivre} icone={IC.suivre} forme={f} attrs={{ 'data-retour-suivre': suivre }}>{tr('rt.a.suivre')}</LienBouton> : null,
  };
  const ordre = aDeposer && depasse ? 'vid' : c.etape === 'a-deposer' ? 'iodv' : c.etape === 'depose' ? 'sdv' : 'sv';
  // Le bouton plein n'est QUE pour un vrai geste (imprimer, ouvrir le bordereau dans l'outil, le télécharger) ; « Voir sur Vinted » reste un lien.
  const vraiGeste = (k) => k === 'i' || k === 'o' || k === 'd' || k === 's' || (k === 'v' && aDeposer && !c.pdf && !(c.sansPdf && (c.sansPdf.raison === 'outil-pas-recupere' || c.sansPdf.raison === 'contredit')));
  const gestes = [...ordre].filter((k) => G[k]).map((k, n) => G[k](n === 0 && vraiGeste(k) ? (principal ? 'plein' : 'contour') : 'lien'));
  const attrsCarte = {
    'data-cible': attrCible(['retour', c.tx], ['achat', c.tx]), 'data-retour-achat': c.tx || '', 'data-retour-cle': c.cle, 'data-retour-source': c.source || 'bordereau',
    'data-retour-num': c.num || '', 'data-retour-limite': c.limiteIso || '', 'data-retour-presse': c.presse ? '1' : '0', 'data-retour-etape': c.etape || '', 'data-retour-etat-carte': e.cle,
    'data-retour-pdf': c.pdf ? '1' : '0', 'data-retour-rembourse': c.rembourse.etat, 'data-retour-montant': c.rembourse.montant != null ? String(c.rembourse.montant) : '',
    'data-retour-relie': c.relie ? '1' : '0', 'data-retour-avis': c.avis ? c.avis.id : '', 'data-retour-fait': c.faits ? c.faits.source : '', 'data-retour-suivi': c.suivi || '',
    'data-retour-transporteur-carte': String(c.transporteur || (c.faits && c.faits.carrier) || '').toLowerCase(),
    'data-retour-via': c.via || undefined, 'data-retour-compte': c.nomCompte || c.compte || undefined,
  };
  const photo = ph ? <P src={ph} alt="" loading="lazy" className="vrm-ret-photo vrm-rt-photo" repli={tuile}/> : tuile;
  // La date de l'état (« mer. 25 nov. · 5 h 21 », « 20 nov. ») : à droite de l'état dans la rangée repliée ; sous l'état, en tête
  // de la phrase courte, dans une carte en cours (elle ne passe plus seule à la ligne sous le titre).
  const droite = e.droite ? <span className="vrm-rt-droite" {...(e.bande ? { 'data-retour-bande-sous': '' } : {})} {...(e.cle === 'depassee' ? { 'data-retour-phrase-limite': '' } : {})}>{e.droite}</span> : null;
  const ligneEtat = (avecDroite) => (
    <span className={'vrm-rt-etat is-' + ton} {...(e.bande && avecDroite ? { 'data-retour-bande': e.bande } : {})}>
      <i className="vrm-rt-point" aria-hidden="true" data-retour-tag={e.tag}/>
      <b>{e.titre}</b>
      {avecDroite ? droite : null}
    </span>
  );
  const pqCompte = c.source === 'avis' && c.nomCompte ? tr('rt.pq.compteEmail') : '';
  const phrase = (avecDroite) => (court || prochain || (avecDroite && droite)) ? (
    <div className="vrm-rt-court" {...(c.faits && !partage && !(sp && aDeposer) ? { 'data-retour-source-fait': c.faits.source } : {})}
      {...(partage ? { 'data-retour-suivi-partage': '' } : sp && aDeposer ? { 'data-retour-sans-pdf': sp.cle } : (c.faitsPasSu && c.etape === 'depose') ? { 'data-retour-suivi-pas-su': '' } : {})}>
      {avecDroite ? droite : null}
      {prochain && avecDroite ? <span className="vrm-rt-prochain" data-retour-prochain="">{prochain}</span> : court ? <span>{court}</span> : null}
      {court || pq || pqCompte ? <PourquoiRetour>{[prochain && avecDroite ? court : '', pq, pqCompte].filter(Boolean).join(' ')}</PourquoiRetour> : null}
    </div>) : null;
  const notes = (<>
    {etatImpr === 'bouton' ? <span className="vrm-rt-note" role="status" data-retour-pdf-pret={c.tx}>{tr('renv.pdf.pret')}</span> : null}
    {etatImpr === 'passu' ? <span className="vrm-rt-note" role="status" data-retour-pas-imprime={c.tx}>{tr('retours.pasImprime')}</span> : null}
  </>);
  const actions = gestes.length ? <div className="n-actions vrm-rt-actions" data-n-actions={gestes.length}>{gestes}</div> : null;
  if (fini) return (
    <article className="vrm-rt-carte is-fini" {...attrsCarte}>
      <details className="vrm-rt-fini" data-retour-repli="">
        <summary className="vrm-rt-tete" aria-label={[c.titre || tr('retours.article'), typeof e.titre === 'string' ? e.titre : '', e.droite].filter(Boolean).join(' · ')}>
          {photo}
          <span className="vrm-rt-textes">
            <span className="vrm-ret-titre vrm-rt-titre" title={c.titre}>{c.titre || tr('retours.article')}</span>
            {ligneEtat(true)}
          </span>
          <svg className="vrm-rt-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </summary>
        <div className="vrm-rt-corps">
          <span className="vrm-ret-meta vrm-rt-meta">{c.num ? <span className="vrm-rt-num" data-retour-plaque=""><small>N°</small>{c.num}</span> : null}{meta ? <span>{meta}</span> : null}</span>
          {phrase(false)}
          <EtapesRetour c={c}/>
          <LigneSuiviRetour c={c}/>
          {actions}
        </div>
      </details>
    </article>
  );
  return (
    <article className={'vrm-rt-carte' + (compact ? ' is-compact' : '')} {...attrsCarte}>
      <div className="vrm-rt-tete">
        {photo}
        <div className="vrm-rt-textes">
          <span className="vrm-ret-titre vrm-rt-titre" title={c.titre}>{c.titre || tr('retours.article')}</span>
          <span className="vrm-ret-meta vrm-rt-meta">{c.num ? <span className="vrm-rt-num" data-retour-plaque=""><small>N°</small>{c.num}</span> : null}{meta ? <span>{meta}</span> : null}</span>
        </div>
      </div>
      {/* L'état et sa phrase : un bloc (la « bande » d'avant : `data-retour-bande` porte l'état ET sa date). */}
      <div className="vrm-rt-bloc-etat" {...(e.bande ? { 'data-retour-bande': e.bande } : {})}>
        {ligneEtat(false)}
        {phrase(true)}
      </div>
      {!compact ? faits : null}
      {/* (24 déc.) la frise NOMMÉE (Bordereau · Déposé · En route · Reçu · Remboursé) : plus cinq ronds muets */}
      {!compact ? <EtapesRetour c={c}/> : null}
      {actions}
      {notes}
    </article>
  );
}
// La carte qui porte LE geste plein : le premier retour qui attend SON geste (à déposer), sinon aucune.
const indexPrincipal = (cartes) => (cartes || []).findIndex((c) => c && c.etape === 'a-deposer' && !c.faitsEnCours);

// Achats → « À renvoyer » (au-dessus des listes). `r` : retoursAchat() ; rien à dire ⇒ rien.
// `sansAchatsSeuls` : sur « Tous », l'achat « à renvoyer » SANS bordereau a déjà sa carte et son lien dans la liste.
// (8 déc., Achats v3 — Julien : « vas-y applique ça ») `sansAnciens` : les retours terminés ne sont plus ici (le lien
// « N remboursés ou plus anciens › » est posé par la vitrine, `RetoursAnciensLien`) ; sans retour en cours, rien (jamais « À renvoyer 0 »).
// (24 déc., litiges-sites) `onVoirRetours` : « Retours et litiges › » dans l'en-tête — la case Retours d'Achats (le reste des retours et
// des litiges, avec le côté litiges du site) : « À renvoyer » et « Retours » se tiennent par la main.
export function RetoursAchatBloc({ r: rBrut, onImprimer, onPreparer = null, onDepose = null, Photo = null, now, sansAchatsSeuls = false, filtrer = null, sansAnciens = false, onVoirRetours = null }) {
  const r0 = sansAchatsSeuls && rBrut && rBrut.etat === 'lu' ? { ...rBrut, cartes: rBrut.cartes.filter((c) => c.source !== 'achat') } : rBrut;
  const r1 = filtrer && r0 && r0.etat === 'lu' ? { ...r0, cartes: filtrer(r0.cartes), aRenvoyer: filtrer(r0.aRenvoyer), anciennes: filtrer(r0.anciennes) } : r0;   // (27 déc.) le compte choisi dans Achats
  const r = sansAnciens && r1 && r1.etat === 'lu' ? { ...r1, anciennes: [] } : r1;
  const baseKO = useBaseKO();
  if (!r || r.etat === 'encours') return null;
  // (17 déc., etats-erreur — audit F4) Base injoignable : `BaseInjoignable` dit la panne UNE fois ; « pas pu être lus » se tait.
  if (r.etat === 'passu') return baseKO ? null : <p className="vrm-ret-note" data-retours-achat="passu">{tr('retours.passu')}</p>;
  if (!r.cartes.length && !r.anciennes.length) return r.manques.length ? <p className="vrm-ret-note" data-retours-manques={r.manques.join('|')}>{tr('retours.manques', { liste: r.manques.join(', ') })}</p> : null;
  const ip = indexPrincipal(r.cartes);
  return (
    <section className="vrm-rt" data-retours-achat={r.cartes.length} data-a-renvoyer-n={r.aRenvoyer.length} aria-label={tr('renv.titre')}>
      <div className="vrm-rt-h2-ligne"><h2 className="vrm-rt-h2">{tr('renv.titre')} <span>{r.cartes.length}</span></h2>{onVoirRetours ? <button type="button" className="sb-lien vrm-rt-voir-retours" data-retour-voir-retours="" onClick={onVoirRetours}>{tr('rt.voirRetours')} ›</button> : null}</div>
      <div className="vrm-rt-grille">{r.cartes.map((c, i) => <CarteRenvoyer key={c.cle} c={c} onImprimer={onImprimer} onPreparer={onPreparer} onDepose={onDepose} Photo={Photo} now={now} principal={i === ip}/>)}</div>
      {r.anciennes.length ? (
        <details className="vrm-rt-anciens" data-retours-anciens={r.anciennes.length}>
          <summary>{tr('retours.finis', { n: r.anciennes.length })}</summary>
          <div className="vrm-rt-grille">{r.anciennes.map((c) => <CarteRenvoyer key={c.cle} c={c} onImprimer={onImprimer} Photo={Photo} now={now}/>)}</div>
        </details>
      ) : null}
      {r.manques.length ? <p className="vrm-ret-note" data-retours-manques={r.manques.join('|')}>{tr('retours.manques', { liste: r.manques.join(', ') })}</p> : null}
    </section>
  );
}

// (8 déc., Achats v3) « N remboursés ou plus anciens › » : UNE ligne ; la toucher ouvre leurs cartes (les mêmes) dans une feuille.
export function RetoursAnciensLien({ r, onImprimer, Photo = null, now }) {
  const [ouverte, setOuverte] = React.useState(false);
  const l = r && r.etat === 'lu' ? r.anciennes || [] : [];
  if (!l.length) return null;
  return (
    <>
      <BoutonTexteV3 className="av3-anciens" onClick={() => setOuverte(true)} attrs={{ 'aria-haspopup': 'dialog', 'aria-expanded': ouverte ? 'true' : 'false', 'data-retours-anciens': l.length }}>
        {tr('retours.finis', { n: l.length })}<span aria-hidden="true">{' ›'}</span>
      </BoutonTexteV3>
      <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('av3.anciens.titre')} attrs={{ 'data-retours-anciens-feuille': '' }}>
        <div className="vrm-rt-grille">{l.map((c) => <CarteRenvoyer key={c.cle} c={c} onImprimer={onImprimer} Photo={Photo} now={now}/>)}</div>
      </Feuille>
    </>
  );
}

// Ma journée → « À renvoyer (N) » EN TÊTE tant qu'un retour attend son dépôt (le plus pressé
// d'abord) : la même carte qu'Achats (courte), trois au plus, puis « Voir les N retours ».
export function ARenvoyerJournee({ r, onImprimer, onPreparer = null, onDepose = null, Photo = null, onVoir = null, now }) {
  if (!r || r.etat !== 'lu' || !r.aRenvoyer.length) return null;
  const l = r.aRenvoyer, vus = l.slice(0, 3);
  return (
    <section className="vrm-rt vrm-renv-journee" data-a-renvoyer-journee={l.length} aria-label={tr('renv.titreN', { n: l.length })}>
      <h2 className="vrm-rt-h2">{tr('renv.titre')} <span>{l.length}</span></h2>
      <div className="vrm-rt-grille">{vus.map((c, i) => <CarteRenvoyer key={c.cle} c={c} onImprimer={onImprimer} onPreparer={onPreparer} onDepose={onDepose} Photo={Photo} now={now} compact principal={i === 0}/>)}</div>
      {onVoir ? <button type="button" className="sb-lien vrm-renv-voir" data-a-renvoyer-voir={l.length} onClick={onVoir}>{tr('renv.voirTous', { n: l.length })} ›</button> : null}
    </section>
  );
}

// (16 nov. 2026, lot impression-retours) LES RETOURS DANS LE LOT D'IMPRESSION. Julien : « Les colis imprimés tu peux
// mettre le retour, mais il faut bien préciser que c'est un retour et pas une vente. » Une section à part, titrée
// « Retour · tu renvoies un achat », chaque ligne marquée RETOUR (pastille neutre ; ambre seulement si la date
// limite de dépôt approche — jamais rouge, §7), son N° (par l'achat, jamais deviné), le vendeur à qui il renvoie
// (lu sur l'achat relié par le n°, sinon rien) et « À déposer … » (la date LUE, sinon rien). Une case : cochée ⇒
// le bordereau part dans le MÊME PDF que les ventes, tamponné RETOUR. Jamais compté dans « à envoyer ».
// `lignes` : `lignesRetoursLot` · `coches` : Set des clés cochées · `onBascule(cle)` · `Case` : la case de l'écran hôte.
// `section` : « retours » dans « Choisir » (la feuille), « retours-ecran » sous la liste d'À envoyer — jamais deux fois le même repère.
export function RetoursLot({ lignes, coches, onBascule, Case = null, attrs = {}, now = Date.now(), section = 'retours-ecran' }) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return null;
  const n = L.filter((l) => coches && coches.has(l.cle)).length;
  return (
    <section className="vrm-ret-lot" data-lot-section={section} data-retours-lot={L.length} data-retours-coches={n} aria-label={tr('impr.retour.section')} {...attrs}>
      <h3><b className="vrm-ret-mot" data-retour-mot="">{tr('impr.retour.mot')}</b> {tr('impr.retour.sousTitre')} <em className="vrm-ret-lot-n">{L.length}</em></h3>
      {L.map((l) => {
        const c = l.carte || l, coche = !!(coches && coches.has(l.cle)), q = quandLimite(c, now);
        const ambre = !!(q && (c.presse || c.depassee));
        const lab = tr('impr.retour.caseAria', { qui: l.num ? tr('retours.numero', { n: l.num }) : (l.titre || tr('retours.article')) });
        return (
          <div key={l.cle} className={'vrm-ret-lot-ligne' + (coche ? ' is-on' : '')} data-lot-retour={l.tx} data-lot-ligne={l.cle} data-lot-site="retour" data-coche={coche ? '1' : '0'} data-retour-ambre={ambre ? '1' : '0'}>
            {Case ? <Case coche={coche} onBascule={() => onBascule && onBascule(l.cle)} label={lab} attrs={{ 'data-retour-coche': l.cle }}/>
              : <input type="checkbox" className="vrm-tip-case" data-retour-coche={l.cle} checked={coche} aria-label={lab} onChange={() => onBascule && onBascule(l.cle)}/>}
            <span className="vrm-ret-lot-corps">
              <span className="vrm-ret-lot-tete">
                <span className={'vrm-ret-pastille' + (ambre ? ' is-presse' : '')} data-retour-pastille="">{tr('impr.retour.mot')}</span>
                <b data-retour-num={l.num || ''}>{l.num ? tr('retours.numero', { n: l.num }) : tr('retours.sansNumero')}</b>
              </span>
              <span className="vrm-ret-titre">{l.titre || tr('retours.article')}</span>
              {l.vendeur ? <span className="vrm-ret-vendeur" data-retour-vendeur={l.vendeur}>{tr('impr.retour.vendeur', { qui: l.vendeur })}</span> : null}
              {q ? <span className={'vrm-ret-limite' + (ambre ? ' is-presse' : '')} data-retour-limite={c.limiteIso || ''}>{q.cle !== 'passee' ? tr('renv.bande.a') + ' ' : ''}{phraseQuand(c, now)}</span> : null}
              {l.imprime ? <span className="vrm-ret-sous" data-retour-imprime="">{tr('impr.retour.dejaImprime')}</span> : null}
            </span>
          </div>
        );
      })}
    </section>
  );
}

// « Choisir ce qui part » → la section des retours (les mêmes lignes, la même case que l'écran).
// `r` : le résultat des retours (gardé pour l'appel d'avant) ; `lignes`/`coches`/`onBascule` : le lot.
export function RetoursAImprimer({ r, lignes = null, coches = null, onBascule = null, Case = null }) {
  if (!r || r.etat !== 'lu' || !Array.isArray(lignes)) return null;
  return <RetoursLot lignes={lignes} coches={coches} onBascule={onBascule} Case={Case} section="retours"/>;
}

const MOT_PREUVE = { transaction: 'pap.prouve.transaction', email: 'pap.prouve.email', 'commande+email': 'pap.prouve.deux', ebay: 'pap.prouve.ebay' };
const MOT_SOURCE = { email: 'pap.source.email', ebay: 'pap.source.ebay', 'non-ecrite': 'pap.source.nonEcrite', 'regle-vinted': 'pap.source.regle' };

// ── (9 déc.) L'ASSISTANT « LITIGE ET RETOUR » — la feuille « Pas à pas » prolongée (src/assistantLitige.js) ───────────
// Julien : « la DATE LIMITE pour répondre, les preuves déjà connues, et pas à pas jusqu'à la fin : réponse, retour du colis
// suivi, puis remise en stock avec SON numéro ». Trois blocs, une phrase visible chacun, le reste sous « Pourquoi ? » :
//   1. la date limite — LUE, ESTIMÉE (dite « estimation ») ou « — » avec SA raison ;
//   2. les étapes — une seule « là » (avec la remise en stock quand le colis est arrivé), SON geste à côté (un lien vers le
//      site, ou « Paire revenue · N° » : SON N°, la remise en stock existante) ;
//   3. les preuves — photo de l'annonce, messages, colis envoyé et ses étapes, colis retour et ses étapes, format du
//      colis, bordereau, carton ; « Préparer mon dossier ».
// Aucune action envoyée à Vinted : les gestes sont des LIENS (SON toucher ouvre le site) et une écriture de VRM.
// `p` : pasAPasVente(c, { retour }). `retour` : la ligne du retour (src/retoursStock.js) ou null. `extras` :
// { frise, echanges, colis } lus à l'ouverture (undefined = en lecture). `Feuille` : la SheetShell de l'app.
const MOT_PREUVE_ASL = { photo: 'asl.p.photo', messages: 'asl.p.messages', suiviAller: 'asl.p.suiviAller', suiviRetour: 'asl.p.suiviRetour', colis: 'asl.p.colis', bordereau: 'pap.bordereau', carton: 'pap.carton' };
const IC_ASL = {
  photo: <><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="12" cy="12.5" r="3.5"/></>,
  messages: <path d="M4 5h16v11H9l-5 4z"/>,
  suiviAller: <><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/></>,
  suiviRetour: <><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></>,
  colis: <><path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v9l9 4 9-4V8"/></>,
  bordereau: <><path d="M6 3h9l4 4v14H6z"/><path d="M9 13h7M9 17h5"/></>,
  carton: <><path d="M3 8l9-4 9 4-9 4z"/><path d="M12 12v9"/></>,
};
const icAsl = (k) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{IC_ASL[k]}</svg>;
const jourAsl = (ms) => { if (ms == null || !isFinite(ms)) return ''; try { return new Date(ms).toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const jourIsoAsl = (iso) => jourAsl(Date.parse(String(iso || '')));

// La valeur d'une preuve, en quelques mots (jamais « 0 » pour un pas-su : « pas lu », §5).
function valeurPreuve(x) {
  if (x.etat === 'encours') return tr('asl.v.lecture');
  if (x.etat === 'passu') return x.cle === 'suiviRetour' ? tr('vr.suivi.pasLu') : tr('asl.v.pasLu');
  if (x.etat === 'aucun') return x.cle === 'suiviRetour' ? tr('asl.v.pasDeRetour') : x.cle === 'messages' ? tr('asl.v.aucunMsg') : '—';
  if (x.cle === 'messages') return x.dernier && x.dernier.quand ? tr('asl.v.messages', { n: x.n, quand: x.dernier.quand }) : tr('asl.v.messagesN', { n: x.n });
  if (x.cle === 'suiviAller') { const der = x.etapes && x.etapes.length ? x.etapes[x.etapes.length - 1] : null; return [x.n, x.statut || (der ? der.label : '')].filter(Boolean).join(' · ') || '✓'; }
  if (x.cle === 'suiviRetour') { const e = (x.etapes || []).filter((y) => y.fait).pop(); return [x.n, e ? tr('vr.colis.' + e.cle) : ''].filter(Boolean).join(' · '); }
  if (x.cle === 'colis') return x.poids ? tr('asl.v.colis', { titre: x.titre || '—', poids: x.poids }) : x.titre;
  return '✓';
}
// Les étapes d'un colis, en petite frise lisible (la date seulement quand elle est lue).
function FriseAsl({ etapes, cleDe }) {
  if (!Array.isArray(etapes) || !etapes.length) return null;
  return (
    <ol className="vrm-asl-frise" aria-label={tr('asl.p.etapes')}>
      {etapes.map((e, i) => (
        <li key={(e.cle || '') + i} className={e.fait === false ? '' : 'is-fait'} data-asl-frise={e.cle}>
          <span>{cleDe(e)}</span>{e.at ? <small>{jourAsl(e.at)}</small> : null}
        </li>
      ))}
    </ol>
  );
}

export function PasAPasRetour({ c, p, Feuille, onClose, onRevenue, onDossier, Bouton = BoutonBase, retour = null, extras = null, Photo = null }) {
  const [dossier, setDossier] = React.useState('');
  const [revenue, setRevenue] = React.useState('');
  if (!c || !p || !Feuille) return null;
  const ex = extras || {};
  const svR = retour && retour.suiviRetour;
  const lienR = svR && svR.suivi && svR.transporteur ? (lienSuivi(String(svR.transporteur).toLowerCase(), svR.suivi) || {}) : null;
  const a = assistantLitige({ c, p, retour, frise: ex.frise, echanges: ex.echanges, colis: ex.colis, lienRetour: lienR && lienR.site ? lienR.url : null, maintenant: Date.now() });
  const faireDossier = async () => {
    if (dossier === 'encours' || !onDossier) return;
    setDossier('encours');
    let r = 'passu'; try { r = await onDossier(c, { avecBordereau: false }); } catch (_) { r = 'passu'; }
    setDossier(r === 'ok' ? 'ok' : 'passu');
  };
  const faireRevenue = async () => {
    if (!p.revenue.possible || !onRevenue) return;
    let r = false; try { r = await onRevenue(c); } catch (_) { r = false; }
    if (r) setRevenue('ok');
  };
  const L = a.limite;
  const dateLimite = L.etat === 'lue' ? L.texte : L.etat === 'estimee' ? jourIsoAsl(L.at) : '';
  const phraseLimite = L.etat === 'fini' ? tr('asl.limite.fini')
    : L.etat === 'estimee' ? tr('asl.limite.estimee')
    : L.etat === 'lue' ? tr(L.source === 'ebay' ? 'pap.source.ebay' : 'pap.source.email')
    : L.raison === 'pas-arrive' ? tv('pap.verifier', { n: SIGNALER_JOURS_VINTED })
    : L.raison === 'arrivee-sans-date' ? tr('asl.raison.arriveeSansDate') : tr('pap.source.nonEcrite');
  const remise = revenue === 'ok' || p.revenue.raison === 'deja-remise';
  const geste = (e) => {
    const g = e.geste; if (!g || e.etat === 'fait') return null;
    if (g.type === 'revenue') {
      if (remise) return <span className="vrm-ret-note is-ok" data-pap-remise="">{tr('pap.dejaRemise')}</span>;
      return (<>
        <Bouton variante="primaire" icone="check" disabled={!g.possible} data-pap-revenue={g.possible ? g.num : ''} data-assistant-geste="stock" onClick={faireRevenue}>{g.possible ? tv('pap.revenueN', { n: g.num }) : tv('pap.revenue')}</Bouton>
        {!g.possible ? <span className="vrm-ret-note" data-pap-revenue-raison={g.raison}>{tr(g.raison === 'sans-numero' ? 'pap.sansNumero' : 'pap.pasDeColis')}</span> : null}
      </>);
    }
    if (g.quoi === 'signaler') return <Bouton variante="secondaire" href={g.url} target="_blank" rel="noreferrer" data-pap-contester={g.url} data-assistant-geste="verifier">{tv('pap.contester')} ↗</Bouton>;
    if (g.quoi === 'suivre') return <Bouton variante="secondaire" href={g.url} target="_blank" rel="noreferrer" data-assistant-geste="retour">{tr('vr.suivi.suivre')}</Bouton>;
    if (e.etat !== 'la') return null;
    if (gesteDansVrm(c && c.geste)) return <Bouton variante="secondaire" onClick={clicGeste(c.geste)} data-assistant-geste="repondre" data-litige-vrm="">{tr('elit.repondreVrm')}</Bouton>;
    return <Bouton variante="secondaire" href={g.url} target="_blank" rel="noreferrer" data-assistant-geste="repondre">{tr('asl.g.repondre')} ↗</Bouton>;
  };
  const P = Photo || null;
  return (
    <Feuille onClose={onClose} maxWidth={560} z={9100} titre={tr('asl.titre')} className="vrm-pap vrm-asl" data-pap={c.cle} data-pap-etape={p.etape} data-assistant={a.prochaine} aria-label={tr('asl.titre')}>
      <p className="vrm-pap-preuve" data-pap-preuve={p.preuve}>{c.num ? tr('retours.numero', { n: c.num }) + ' · ' : ''}{tr(MOT_PREUVE[p.preuve] || MOT_PREUVE.transaction)}</p>
      {/* 1. LA DATE LIMITE — lue, estimée (dite), ou « — » avec sa raison. */}
      <section className="vrm-pap-bloc vrm-asl-limite" aria-label={tr('pap.delais')} data-assistant-limite={L.etat} data-assistant-limite-quoi={L.quoi} data-assistant-limite-at={L.at || ''} data-assistant-limite-raison={L.raison || ''}>
        <p className="vrm-asl-lab">{tr(L.quoi === 'verifier' ? 'asl.limite.verifier' : L.quoi === 'stock' ? 'asl.limite.stock' : 'asl.limite.repondre')}{L.etat === 'estimee' ? <span className="vrm-asl-estim" data-assistant-estimation=""> · {tr('asl.estimation')}</span> : null}</p>
        {L.etat !== 'fini' ? <p className="vrm-asl-date" data-assistant-date="">{dateLimite || '—'}</p> : null}
        <p className="vrm-asl-phrase">{phraseLimite}</p>
        <PourquoiRetour attrs={{ 'data-assistant-pourquoi': 'limite' }}>
          {p.delais.map((d) => (
            <span key={d.quoi} className="vrm-pap-ligne" data-pap-delai={d.quoi} data-pap-source={d.source} data-pap-quand={d.quand || ''}>
              <span>{d.quoi === 'repondre' ? (d.quand ? tr('pap.repondreAvant', { date: d.quand }) : tr('pap.repondreNonEcrite')) : tv('pap.verifier', { n: d.jours })}</span>
              <small>{tr(MOT_SOURCE[d.source])}</small>
            </span>
          ))}
          {L.etat === 'estimee' ? <span className="vrm-pap-ligne" data-assistant-pourquoi-estimee=""><span>{tr('asl.pourquoi.estimee', { n: SIGNALER_JOURS_VINTED })}</span></span> : null}
        </PourquoiRetour>
      </section>
      {/* 2. LES ÉTAPES — la première pas faite est « là », SON geste à côté. */}
      <section className="vrm-pap-bloc" aria-label={tr('pap.ceQueTuFais')}>
        <h3>{tr('pap.ceQueTuFais')}</h3>
        <ol className="vrm-asl-etapes">
          {a.etapes.map((e) => {
            const g = geste(e);
            return (
              <li key={e.cle} className={'vrm-asl-etape is-' + e.etat} data-assistant-etape={e.cle} data-assistant-etape-etat={e.etat} aria-current={e.etat === 'la' ? 'step' : undefined}>
                <span className="vrm-asl-puce" aria-hidden="true">{e.etat === 'fait' ? COCHE : null}</span>
                <span className="vrm-asl-etape-corps">
                  <span className="vrm-asl-etape-mot">{tv('asl.e.' + e.cle)}</span>
                  {g ? <span className="vrm-pap-gestes">{g}</span> : null}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
      {/* 3. LES PREUVES déjà connues, une rangée chacune. */}
      <section className="vrm-pap-bloc" aria-label={tr('pap.preuves')} data-assistant-preuves={a.nPreuves}>
        <h3>{tr('asl.preuves', { n: a.nPreuves })}</h3>
        <ul className="vrm-asl-preuves">
          {a.preuves.map((x) => (
            <li key={x.cle} className="vrm-asl-preuve" data-assistant-preuve={x.cle} data-assistant-preuve-etat={x.etat}
              {...(x.cle === 'carton' ? { 'data-pap-carton': x.etat === 'ok' ? 'ok' : 'aucun' } : x.cle === 'bordereau' ? { 'data-pap-bordereau': x.etat } : {})}>
              <span className="vrm-asl-preuve-ic">{x.cle === 'photo' && x.etat === 'ok' && P ? <P src={x.src} alt="" loading="lazy" className="vrm-asl-vignette" repli={icAsl('photo')}/> : icAsl(x.cle)}</span>
              <span className="vrm-asl-preuve-corps">
                <span className="vrm-asl-preuve-mot">{tr(MOT_PREUVE_ASL[x.cle])}</span>
                {(x.cle === 'suiviAller' || x.cle === 'suiviRetour') && x.etat === 'ok' ? (
                  <FriseAsl etapes={x.etapes} cleDe={(e) => (x.cle === 'suiviRetour' ? tr('vr.colis.' + e.cle) : e.label)}/>
                ) : null}
              </span>
              <span className={'vrm-asl-preuve-val' + (x.etat === 'ok' ? ' is-ok' : '')}>{valeurPreuve(x)}</span>
            </li>
          ))}
        </ul>
        {onDossier ? (
          <div className="vrm-pap-gestes">
            <Bouton variante="secondaire" icone="download" occupe={dossier === 'encours'} data-pap-dossier={dossier || 'pret'} onClick={faireDossier}>{tr('pap.dossier')}</Bouton>
            {dossier === 'ok' ? <span className="vrm-ret-note" role="status">{tr('pap.dossierOk')}</span> : dossier === 'passu' ? <span className="vrm-ret-note" role="status">{tr('pap.dossierPasSu')}</span> : null}
          </div>
        ) : null}
        <PourquoiRetour attrs={{ 'data-assistant-pourquoi': 'preuves' }}>{tr('asl.pourquoi.preuves')}</PourquoiRetour>
      </section>
    </Feuille>
  );
}

// Le bouton « Pas à pas » posé sur une carte de litige.
export function BoutonPasAPas({ c, onOuvrir }) {
  return (
    <button type="button" className="sb-touche vrm-pap-ouvrir" data-pap-ouvrir={c.cle} onClick={() => onOuvrir(c)}>
      {ICONE_RETOUR}<span>{tr('pap.ouvrir')}</span>
    </button>
  );
}

// ── (15 nov., refonte-journee — Julien : « tu peux mettre litige achat, vente ensemble ici ») ──────────────────
// Ma journée → UN bloc « Retours et litiges » : côté ACHAT (à renvoyer, en route vers le vendeur), côté VENTE (en route
// vers toi, revenu chez toi), les litiges et transactions suspendues. Une ligne par article : photo, N° (connu par
// identité), le sens (« tu renvoies » / « on te renvoie » / « litige »), l'étape et la date, UN geste. Les lignes sont
// préparées par Ma journée (les MÊMES règles qu'Achats, Colis et les litiges : src/retoursAchat.js, src/retoursStock.js,
// src/litiges.js) ; ce composant ne décide rien.
export function RetoursLitigesJournee({ lignes, Photo = null, max = 5, onVoirTout = null, attrs = null }) {
  const l = Array.isArray(lignes) ? lignes : [];
  if (!l.length) return null;
  const vus = l.slice(0, max);
  return (
    <section className="vrm-rl" data-retours-litiges={String(l.length)} aria-label={tr('rl.titre')} {...(attrs || {})}>
      <h2 className="vrm-rl-h2">{tr('rl.titre')} <span>· {l.length}</span></h2>
      <div className="vrm-rl-liste" role="list">
        {vus.map((x) => (
          <div key={x.cle} role="listitem" className="vrm-rl-ligne" data-rl-sens={x.sens} data-rl-cle={x.cle} data-rl-num={x.num || ''}>
            <span className="vrm-rl-ph" aria-hidden="true">{x.photo && Photo ? <Photo src={x.photo} alt="" loading="lazy" decoding="async" width={44} height={44}/> : null}</span>
            <span className="vrm-rl-mid">
              <span className="vrm-rl-l1">{x.num ? <span className="sb-plaque vrm-rl-pq"><small>N°</small>{x.num}</span> : null}<b>{x.titre || tr('retours.article')}</b></span>
              <span className={'vrm-rl-l2' + (x.ambre ? ' is-ambre' : '')}><span className="vrm-rl-sens">{tr('rl.sens.' + x.sens)}</span> · {x.etapeTexte}</span>
            </span>
            {x.geste ? <button type="button" className="sb-touche vrm-rl-geste" onClick={x.geste.faire} {...(x.geste.attrs || {})}>{x.geste.txt}</button> : null}
          </div>
        ))}
      </div>
      {l.length > vus.length && onVoirTout ? <button type="button" className="sb-lien vrm-rl-tout" data-rl-tout={String(l.length)} onClick={onVoirTout}>{tr('sortir.autres', { n: l.length - vus.length })} ›</button> : null}
    </section>
  );
}

// Achats → « À vérifier » : les retours sans nouvelles depuis plus de 7 jours après la date limite (`retourPerime`).
// (23 nov., lot retours-suivi) Réparée : la ligne était cassée sur iPhone (vignette vide qui débordait, texte en colonne
// étroite, boutons mal alignés). Une CARTE blanche : vignette 44 (tuile neutre sans photo), titre et une phrase courte
// sur toute la largeur, puis deux vrais boutons alignés sous le texte (« Vinted », « Réglé » = SON clic qui l'archive).
// (25 nov., achats-retours-design) « À vérifier » : UNE rangée par retour sans nouvelles — photo, titre, « Sans nouvelles depuis
// le … » et « Réglé » en lien sur la même ligne, « Vinted » au contour à droite (le geste utile : aller voir). Plus deux gros
// boutons empilés sous chaque ligne.
export function RetoursAVerifier({ perimes, onRegle, Photo = null }) {
  const l = Array.isArray(perimes) ? perimes : [];
  if (!l.length) return null;
  return (
    <section className="vrm-rt vrm-rt-verif" data-retours-a-verifier={String(l.length)} aria-label={tr('rl.verif.titre')}>
      <h2 className="vrm-rt-h2">{tr('rl.verif.titre')} <span>{l.length}</span></h2>
      <div className="vrm-rt-groupe">
        {l.map((c) => {
          const src = c.achat && c.achat.photo ? (typeof c.achat.photo === 'string' ? c.achat.photo : (c.achat.photo.url || '')) : '';
          const regle = (forme) => (
            <span className={'n-bouton-bloc vrm-rt-geste is-' + forme}><button type="button" className="n-bouton n-action" data-n-variante={VARIANTE[forme]} data-retour-regle={c.cle} onClick={() => onRegle && onRegle(c.cle)}>
              {forme !== 'lien' ? <span className="n-bouton-icone" aria-hidden="true">{IC.depose}</span> : null}<span className="n-bouton-libelle">{tr('rt.v.regle')}</span>
            </button></span>);
          return (
            <div key={c.cle} className="vrm-rt-verif-ligne" data-retour-perime={c.cle}>
              {src && Photo ? <Photo src={src} alt="" loading="lazy" decoding="async" width={44} height={44} className="vrm-rt-photo is-44"/> : <span className="vrm-rt-tuile is-44" aria-hidden="true">{ICONE_RETOUR}</span>}
              <div className="vrm-rt-textes">
                <span className="vrm-rt-titre">{c.num ? <span className="vrm-rt-num"><small>N°</small>{c.num}</span> : null}{c.titre || tr('retours.article')}</span>
                <span className="vrm-rt-meta vrm-rt-verif-sous">
                  <span data-retour-perime-phrase="">{c.limiteTexte ? tr('rt.v.court', { d: c.limiteTexte }) : tr('rt.v.courtSans')}</span>
                  {c.vinted ? regle('lien') : null}
                </span>
              </div>
              <div className="n-actions vrm-rt-actions" data-n-actions="1">
                {c.vinted ? <LienBouton href={c.vinted} icone={IC.externe} forme="contour" attrs={{ 'data-retour-perime-vinted': c.cle }}>{tr('rt.a.vinted')}</LienBouton> : regle('contour')}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
