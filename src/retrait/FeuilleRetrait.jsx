// ── src/retrait/FeuilleRetrait.jsx — « RETIRÉE PARTOUT » : LE GUIDE D'UNE VENTE (9 déc. 2026) ─────────────────────────────
// Julien (9 déc.) : « si tu es sûr que c'est exactement le même article, tu mets en pause sur le bon coin tout seul, tu
// enlèves sur eBay […] retirer partout doit être parfaitement fait » ; « on doit vraiment avoir une animation. Quand on voit
// qu'un article est vendu, tu proposes au vendeur d'aller retirer lui-même les articles en disant bien lequel il doit retirer.
// […] Fais vraiment quelque chose qui vient accompagner l'utilisateur. »
//
// Une carte en tête de Ma journée par vente PROUVÉE encore en ligne ailleurs (la notification « Vendue sur X » l'ouvre), puis
// la feuille : la paire (photo, « Modèle · taille », N°, « Vendue sur X · 58 € »), et CHAQUE annonce encore en ligne, une par
// une — sa photo, son titre, son N°, le compte (rond + pseudo + site), son prix — pour qu'il sache EXACTEMENT laquelle.
//   · extension connectée à CE compte (la porte `peutAgir`) : « Retirer pour moi » fait le geste (Leboncoin en pause,
//     Vinted masquée, eBay en pause ou terminée) ; la coche ne vient que quand l'extension ou eBay l'a VU ;
//   · sinon : le pas à pas — « Ouvrir l'annonce » (CETTE annonce), le bouton à toucher sur ce site (mini schéma), « C'est
//     fait » ; VRM vérifie à la prochaine lecture (coche) ou redemande (« encore en ligne »).
//   · Vestiaire : « À toi · Ouvrir Vestiaire ». Pas sûr (peut-être une autre paire) : rien d'automatique, dit.
// Les états viennent d'UNE règle pure (api/_lib/retrait-guide.js), la même que la notification et l'audit.
// Mouvement : rien ne bouge au chargement ; une ligne qui passe à « vu » se replie avec sa coche ; mouvement réduit respecté.
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Plaque, titreTaille } from '../natif/index.js';
import { guideRetraits, journalEbayParId, cleMarque, aRemettreEbay, NOM_SITE, BOUTON_SITE, sitesGuideMontres } from '../../api/_lib/retrait-guide.js';   // (28 déc.) sitesGuideMontres : Vinted et eBay, les sites ouverts
import { RETIRER_CLE, RETRAITS_REGISTRE, RETIRER_REGLAGE_CLE } from '../retirerPartout.js';
import { agirMaintenant, useFaitsAgir, envoyerSerie } from '../agir/porte.js';
import { pauseLbcAgir } from '../agir/Agir.jsx';
import { porteDe } from '../gestesSites.js';
import { NUM_RETRAIT_LIEN } from './lien.js';
import { ventesAMontrer, impressionProposee } from './aMontrer.js';
import { AUTH, SUPABASE_URL, sbAuth, load, save, appelEbay, corpsCompteEbay, onCloudReady, poserPendingBordPrint } from '../App.jsx';
import './retrait.css';

const eur = (c) => (Number.isInteger(c) && c > 0 ? `${(c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')} €` : '');
// (15 déc., rendu-sites) Le badge du site : la marque unique (src/plateformes/MarqueSite.jsx), plus une lettre.
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };

// ── LES LECTURES (projetées, §4.4) : `undefined` en cours · `null` pas su · valeur ──────────────────────────────────────
async function lireItems(id) {
  const owner = AUTH.user && AUTH.user.id;
  if (!owner || !/^[a-z0-9_]+$/.test(id)) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&owner=eq.${encodeURIComponent(owner)}&select=items:data->items`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? ((j[0] && j[0].items) || {}) : null;
  } catch (_) { return null; }
}
// Le journal eBay de CHAQUE compte (`ebay_retraits_auto`, `ebay_retraits_auto_{clé}`) : une ligne illisible ⇒ pas su.
async function lireJournalEbay() {
  const owner = AUTH.user && AUTH.user.id;
  if (!owner) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.ebay_retraits_auto*&owner=eq.${encodeURIComponent(owner)}&select=id,items:data->items`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    if (!Array.isArray(j)) return null;
    return journalEbayParId(j.flatMap((x) => (Array.isArray(x.items) ? x.items : [])));
  } catch (_) { return null; }
}
let _abonnes = new Set(), _lu = { registre: undefined, masquees: undefined, ebay: undefined }, _rev = 0, _enVol = null;
const notifier = () => { _rev++; for (const f of [..._abonnes]) { try { f(); } catch (_) {} } };
export function relireRetraits() {
  if (_enVol) return _enVol;
  _enVol = Promise.all([lireItems(RETRAITS_REGISTRE), lireItems('vinted_masquees_vrm'), lireJournalEbay()])
    .then(([registre, masquees, ebay]) => { _lu = { registre, masquees, ebay }; notifier(); })
    .catch(() => { _lu = { registre: null, masquees: null, ebay: null }; notifier(); })
    .finally(() => { _enVol = null; });
  return _enVol;
}
// SES « C'est fait » de cette session : `save` écrit plus tard (regroupé) ; la marque se voit tout de suite.
let _marquesIci = {}, _marquesDe = '';
const marquesLues = () => {
  const u = (AUTH && AUTH.user && AUTH.user.id) || '';
  if (u !== _marquesDe) { _marquesIci = {}; _marquesDe = u; }   // un autre compte VRM : rien de l'ancien
  return { ...(load('vrm_retraits_main', {}) || {}), ..._marquesIci };
};
function useLecturesRetrait() {
  React.useSyncExternalStore((f) => { _abonnes.add(f); return () => _abonnes.delete(f); }, () => _rev, () => _rev);
  return _lu;
}
// Le guide, à partir de ce qui est rangé. La liste vient de `main` (synchrone : la carte a sa hauteur dès la 1re image) ;
// tant que le registre n'est pas relu, les états d'extension sont « en ligne » (jamais une coche inventée).
export function useGuide() {
  const lu = useLecturesRetrait();
  const [, setN] = React.useState(0);
  React.useEffect(() => onCloudReady(() => setN((n) => n + 1)), []);
  React.useEffect(() => { if (lu.registre === undefined) relireRetraits(); }, [lu.registre]);
  const liste = load(RETIRER_CLE, null);
  const marques = marquesLues();
  const ebayAuto = load('vrm_ebay_retrait_auto', true) !== false;
  // (28 déc., Julien : « pourquoi j'ai pas eBay ? Enlève Le Bon Coin et Vestiaire Collective ») les sites OUVERTS seulement.
  const guide = guideRetraits({ liste, registre: lu.registre || {}, masquees: lu.masquees || {}, ebay: lu.ebay || {}, marques, reglage: load(RETIRER_REGLAGE_CLE, null) || {}, ebayAuto, sites: sitesGuideMontres() });
  return { guide, lu: lu.registre != null && lu.masquees != null && lu.ebay != null };
}

// La raison de la porte (code de `peutAgir`), posée sur la ligne pour la relire ; '' = rien à juger ici.
function raisonPorte(l) {
  if (!l || l.site === 'ebay' || l.site === 'vestiaire') return '';
  const p = porteDe(l.site, 'retirer');
  if (!p) return 'geste';
  const v = agirMaintenant(l.site, l.compte, p.geste, p.par);
  return v.ok ? 'ok' : String(v.raison || '');
}
// ── « RETIRER POUR MOI » : la porte de CHAQUE annonce ───────────────────────────────────────────────────────────────────
export function peutRetirer(l) {
  if (!l || l.pasSur || l.etat !== 'aFaire') return false;
  if (l.site === 'ebay') return true;                                 // l'API officielle (la route revérifie tout)
  if (l.site === 'vestiaire') return false;                           // VRM ne sait pas retirer sur Vestiaire
  const p = porteDe(l.site, 'retirer');
  if (!p) return false;
  return !!agirMaintenant(l.site, l.compte, p.geste, p.par).ok;
}
// Le geste d'UNE annonce (sans nouvelle confirmation : la feuille l'a demandée une fois). Rend { ok } ou { ok:false, texte }.
async function retirerUne(l, v) {
  try {
    if (l.site === 'vinted') {
      const r = await envoyerSerie('masquer', 'masquer', [{ site: 'vinted', compte: l.compte, id: l.id, args: { id: String(l.id) }, num: v.num }]);
      return r && r.n ? { ok: true } : { ok: false, texte: tr('rpg.raison.refuse') };
    }
    if (l.site === 'leboncoin') {
      const r = await pauseLbcAgir({ id: l.id, compte: l.compte, numero: v.num }, {});
      return r && r.ok ? { ok: true } : { ok: false, texte: tr('rpg.raison.refuse') };
    }
    if (l.site === 'ebay') {
      const r = await appelEbay({ action: 'retirer', itemId: String(l.id), confirme: true, pause: true, sku: v.num ? 'VRM-' + String(v.num).split('+')[0] : '', titre: l.titre || '', ou: NOM_SITE[String(v.venduSur || '').toLowerCase()] || v.venduSur || 'Vinted', ...corpsCompteEbay(l.compte) });
      return r && r.j && r.j.ok ? { ok: true } : { ok: false, texte: (r && r.j && r.j.error) ? String(r.j.error).slice(0, 120) : tr('rpg.raison.refuse') };
    }
  } catch (_) { /* coupé : dit */ }
  return { ok: false, texte: tr('rpg.raison.refuse') };
}

// ── LES PIÈCES ──────────────────────────────────────────────────────────────────────────────────────────────────────
// `site` : le nom du site après le compte (la confirmation) ; sur la ligne d'une annonce, le site est déjà en tête de ligne.
function Compte({ l, site = true }) {
  const nom = l.compteNom || NOM_SITE[l.site];
  return (
    <span className="rpg-compte" data-rpg-compte={l.site}>
      <span className="rpg-avatar" aria-hidden="true">{String(nom).trim().charAt(0).toUpperCase() || '?'}{l.site ? <span className="rpg-avatar-site" data-rpg-site={l.site}><MarqueSite site={l.site} taille={12}/></span> : null}</span>
      <span className="rpg-compte-txt"><b className="vrm-sensible">{nom}</b>{site ? <small>{NOM_SITE[l.site]}</small> : null}</span>
    </span>
  );
}
function Coche({ etat }) {
  if (etat === 'vu') return <span className="rpg-coche" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
  if (etat === 'encours') return <span className="rpg-tourne" aria-hidden="true"/>;
  return <span className="rpg-rond" aria-hidden="true"/>;
}
// Le mini schéma du bouton à toucher sur CE site (le doigt pulse ; immobile en mouvement réduit).
function Schema({ site }) {
  return (
    <span className="rpg-schema" data-rpg-schema={site} aria-hidden="true">
      <span className="rpg-schema-carte"><span className="rpg-schema-ligne"/><span className="rpg-schema-ligne court"/></span>
      <span className="rpg-schema-bouton">{tr(BOUTON_SITE[site])}<span className="rpg-doigt"/></span>
    </span>
  );
}

function motDe(l, envoi) {
  if (envoi === 'encours') return tr('rpg.etat.encours.' + l.site);
  if (l.etat === 'vu') return tr('rpg.ligne.' + l.mot);
  if (l.etat === 'note') return tr('rpg.etat.note');
  if (l.etat === 'verifier') return tr('rpg.etat.verifier');
  if (l.etat === 'pasSur') return tr(l.raison === 'email' ? 'rpg.etat.email' : l.raison === 'vintedCompte' ? 'rpg.etat.vintedCompte' : 'rpg.etat.pasSur');
  if (l.etat === 'aToi') return tr('rpg.etat.aToi');
  // (11 déc.) La ligne dit le SITE puis ce qui s'y passe (« Leboncoin · encore en ligne ») : sans le mot, « Leboncoin » seul
  // à côté d'un prix se lisait « vendue sur Leboncoin » (capture de Julien).
  return tr('rpg.ligne.enLigne');
}
// (11 déc.) L'en-tête dit, sans ambiguïté, où c'est vendu (le titre) et ce que VRM a fait ailleurs (la ligne dessous) :
// « 55 € · annonce Leboncoin mise en pause » (une annonce), « 55 € · retirée de 3 autres sites » (plusieurs).
function ceQuiEstFait(v) {
  const vus = v.lignes.filter((l) => l.etat === 'vu');
  if (!vus.length) return '';
  if (vus.length === 1 && v.lignes.length === 1) return tr('rpg.tete.' + (vus[0].mot || 'retiree'), { site: NOM_SITE[vus[0].site] });
  return tr('rpg.tete.n', { n: vus.length });
}

// UNE annonce : photo, « Modèle · taille », N°, compte, prix ; et, quand c'est à lui, le pas à pas.
function Ligne({ l, v, envoi, ouvert, onOuvrir, onFait, anime }) {
  const enCours = envoi && envoi.etat === 'encours';
  const etat = enCours ? 'encours' : l.etat;
  // (29 déc., revue colis) Un envoi en ÉCHEC s'ouvre aussi : sa raison et le pas à pas à la main (avant : en-tête éteint, rien dit).
  const echec = !!(envoi && envoi.etat === 'echec');
  const guide = !enCours && (echec || l.etat === 'aToi' || l.etat === 'pasSur' || l.etat === 'verifier' || (l.etat === 'aFaire' && !peutRetirer(l)));
  const raison = envoi && envoi.texte ? envoi.texte : l.raison ? tr('rpg.raison.' + l.raison) : '';
  return (
    <li className={'rpg-ligne' + (anime ? ' rpg-vient' : '')} data-rpg-ligne={l.site} data-rpg-id={l.id} data-rpg-etat={etat} data-rpg-porte={raisonPorte(l) || undefined} data-rpg-pas-sur={l.pasSur ? '1' : undefined}>
      <button type="button" className="rpg-ligne-tete" onClick={guide ? onOuvrir : undefined} aria-expanded={guide ? !!ouvert : undefined} disabled={!guide} aria-label={`${NOM_SITE[l.site]} · ${titreTaille(l.titre || v.titre, v.taille)} · ${motDe(l, enCours ? 'encours' : null)}`}>
        <span className="rpg-photo" aria-hidden="true">{l.photo || v.photo ? <img src={l.photo || v.photo} alt="" loading="lazy" decoding="async"/> : null}</span>
        {/* (11 déc., Julien : « je l'ai pas vendu sur lbc mais sur Vinted ») Plus de PRIX sur la ligne d'un site où l'annonce est
            retirée : le prix d'une annonce retirée se lisait comme une vente. D'abord le site et ce qui s'y passe, puis le compte
            (en entier), puis le titre de CETTE annonce (pour savoir laquelle). */}
        <span className="rpg-ligne-milieu">
          <span className="rpg-ligne-site"><b>{NOM_SITE[l.site]}</b><span aria-hidden="true"> · </span><span className="rpg-mot" data-rpg-mot={l.etat === 'vu' ? l.mot : l.etat}>{motDe(l, enCours ? 'encours' : null)}</span></span>
          <Compte l={l} site={false}/>
          <span className="rpg-ligne-titre">{titreTaille(l.titre || v.titre, v.taille)}</span>
        </span>
        <Coche etat={etat}/>
      </button>
      {guide && ouvert ? (
        <div className="rpg-pas" data-rpg-pas={l.site}>
          {raison ? <p className="rpg-raison" data-rpg-raison={l.raison || 'envoi'}>{raison}</p> : null}
          <ol className="rpg-etapes">
            <li><span className="rpg-num" aria-hidden="true">1</span>{l.lien ? <a className="sb-touche rpg-ouvrir" href={l.lien} target="_blank" rel="noreferrer" data-rpg-ouvrir={l.site}>{tr('rpg.ouvrir')}</a> : <span>{tr('rpg.ouvrirSite', { site: NOM_SITE[l.site] })}</span>}</li>
            <li><span className="rpg-num" aria-hidden="true">2</span><span className="rpg-toucher">{tr('rpg.toucher', { bouton: tr(BOUTON_SITE[l.site]) })}</span><Schema site={l.site}/></li>
            <li><span className="rpg-num" aria-hidden="true">3</span><button type="button" className="sb-touche rpg-fait" onClick={onFait} data-rpg-fait={l.site}>{tr('rpg.cestFait')}</button></li>
          </ol>
        </div>
      ) : null}
    </li>
  );
}

// ── LA FEUILLE D'UNE VENTE ──────────────────────────────────────────────────────────────────────────────────────────
export function FeuilleRetrait({ num, onFermer }) {
  useFaitsAgir();
  const { guide, lu } = useGuide();
  const v = (guide || []).find((x) => x.cle === num || (x.num && x.num === num)) || null;
  const [envois, setEnvois] = React.useState({});      // site:id → { etat:'encours' } | { etat:'echec', texte }
  const [ouvert, setOuvert] = React.useState(null);
  const [confirme, setConfirme] = React.useState(false);
  const [, setMarques] = React.useState(0);
  // Le mouvement ne s'allume qu'après la 1re image (rien ne bouge au chargement) ; une ligne qui DEVIENT « vu » s'anime.
  const [anime, setAnime] = React.useState(false);
  React.useEffect(() => { const r = requestAnimationFrame(() => setAnime(true)); return () => cancelAnimationFrame(r); }, []);
  const avant = React.useRef({});
  // (29 déc., revue colis) La grande coche ne bondit que si la vente DEVIENT finie feuille ouverte (déjà finie ⇒ immobile).
  const finiAuDebut = React.useRef(null);
  if (v && finiAuDebut.current === null) finiAuDebut.current = !!v.fini;
  const finVient = !!(v && v.fini && finiAuDebut.current === false);
  const vient = {};
  for (const l of (v && v.lignes) || []) { const k = l.site + ':' + l.id; if (anime && avant.current[k] && avant.current[k] !== 'vu' && l.etat === 'vu') vient[k] = true; }
  React.useEffect(() => { for (const l of (v && v.lignes) || []) avant.current[l.site + ':' + l.id] = l.etat; });
  // Tant qu'un geste attend son constat : relire toutes les 5 s (2 min au plus).
  const attend = Object.values(envois).some((e) => e && e.etat === 'encours');
  React.useEffect(() => {
    if (!attend) return undefined;
    let n = 0;
    const t = setInterval(() => { n++; if (typeof document === 'undefined' || !document.hidden) relireRetraits(); if (n >= 24) { clearInterval(t); setEnvois((x) => { const y = { ...x }; for (const k of Object.keys(y)) if (y[k].etat === 'encours') y[k] = { etat: 'echec', texte: tr('rpg.raison.envoye') }; return y; }); } }, 5000);
    return () => clearInterval(t);
  }, [attend]);
  // Feuille ouverte, pas fini : VRM revérifie toutes les 15 s (SON « C'est fait », un geste fait ailleurs) — 3 lectures projetées.
  const finie = !!(v && v.fini);
  React.useEffect(() => {
    if (finie) return undefined;
    const t = setInterval(() => { if (typeof document === 'undefined' || !document.hidden) relireRetraits(); }, 15000);
    return () => clearInterval(t);
  }, [finie]);
  // Une ligne vue ⇒ son envoi est fini.
  React.useEffect(() => {
    if (!v) return;
    setEnvois((x) => { let ch = false; const y = { ...x }; for (const l of v.lignes) { const k = l.site + ':' + l.id; if (y[k] && l.etat === 'vu') { delete y[k]; ch = true; } } return ch ? y : x; });
  }, [v]);
  if (!v) return null;
  // Une lecture (registre, masquées, journal eBay) pas encore faite ou ratée ⇒ « pas su » : rien ne part d'ici (§5 « pas su »).
  // (29 déc., revue colis) Seul un envoi EN COURS sort la ligne de « à moi » : un échec peut se relancer (avant : ni à moi ni à toi).
  const aMoi = lu ? v.lignes.filter((l) => peutRetirer(l) && !(envois[l.site + ':' + l.id] && envois[l.site + ':' + l.id].etat === 'encours')) : [];
  const aToi = v.lignes.filter((l) => l.etat !== 'vu' && !peutRetirer(l) && !(envois[l.site + ':' + l.id] && envois[l.site + ':' + l.id].etat === 'encours'));
  const retirer = async () => {
    setConfirme(false);
    const cibles = aMoi.slice();
    setEnvois((x) => { const y = { ...x }; for (const l of cibles) y[l.site + ':' + l.id] = { etat: 'encours' }; return y; });
    for (const l of cibles) {
      const r = await retirerUne(l, v);
      setEnvois((x) => ({ ...x, [l.site + ':' + l.id]: r.ok ? { etat: 'encours' } : { etat: 'echec', texte: r.texte } }));
    }
    relireRetraits();
  };
  const marquer = (l) => {
    const k = cleMarque(l.site, l.compte, l.id), mq = { at: Date.now(), numero: v.num };
    const toutes = marquesLues();
    _marquesIci = { ..._marquesIci, [k]: mq };
    save('vrm_retraits_main', { ...toutes, [k]: mq });
    setOuvert(null); setMarques((n) => n + 1);
  };
  const enCours = v.lignes.filter((l) => envois[l.site + ':' + l.id] && envois[l.site + ':' + l.id].etat === 'encours').length;
  const fait = v.fait;
  const premierAToi = aToi[0] || null;
  const surOrdi = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  // (20 déc., Julien : « ça me propose même d'imprimer le bordereau […] alors que la vente a été expédiée depuis très longtemps »)
  // Le bouton n'existe que si CE N° est un colis À EXPÉDIER d'après Ventes (`vrm_colis_aposter`, frais) — sinon rien à imprimer.
  const imprimer = v.fini && impressionProposee(v.num, load('vrm_colis_aposter', null));
  const pied = v.fini
    ? (imprimer
    // (11 déc.) « Imprimer le bordereau » IMPRIME celui de CETTE paire (par son N°) : Ventes prend la demande (`num`) et ouvre
    // l'aperçu de son seul bordereau ; avant, il menait à Colis sans rien imprimer.
    ? <button type="button" className="sb-btn-plein rpg-plein" onClick={() => { poserPendingBordPrint({ num: v.num }); onFermer(); aller('?tab=ventes'); }} data-rpg-imprimer="">{tr('rpg.imprimer')}</button>
    : null)
    : aMoi.length
      ? <button type="button" className="sb-btn-plein rpg-plein" onClick={() => setConfirme(true)} data-rpg-pour-moi={aMoi.length}>{tr('rpg.pourMoi')}</button>
      : lu && premierAToi && premierAToi.lien
        ? <a className="sb-btn-plein rpg-plein" href={premierAToi.lien} target="_blank" rel="noreferrer" data-rpg-ouvrir-site={premierAToi.site}>{tr('rpg.ouvrirSite', { site: NOM_SITE[premierAToi.site] })}</a>
        : <button type="button" className="sb-btn-plein rpg-plein" disabled aria-disabled="true" data-rpg-attente="">{tr('rpg.attente')}</button>;
  // (29 déc., revue colis) La confirmation porte SON « Retirer » plein : le pied se tait (un seul bouton plein à l'écran).
  const piedMontre = confirme && aMoi.length ? null : pied;
  return (
    <Feuille ouverte onFermer={onFermer} detente="auto" className={'rpg-feuille' + (anime ? ' rpg-anime' : '')} attrs={{ 'data-rpg-feuille': v.num, 'data-rpg-fini': v.fini ? '1' : '0', 'data-rpg-fait': fait, 'data-rpg-total': v.total }} pied={piedMontre}>
      {v.fini ? (
        <div className={'rpg-fin' + (finVient ? ' rpg-fin-vient' : '')} data-rpg-fin="">
          <span className="rpg-fin-coche" aria-hidden="true"><svg viewBox="0 0 24 24" width="40" height="40"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          <h2 className="rpg-fin-titre">{tr('rpg.vendueSur', { site: v.venduSur || '—' })}</h2>
          <p className="rpg-fin-sous rpg-vendue">{[eur(v.venteC), ceQuiEstFait(v)].filter(Boolean).join(' · ')}</p>
          <p className="rpg-fin-paire">{[titreTaille(v.titre, v.taille), v.num ? 'N°' + v.num : ''].filter(Boolean).join(' · ')}</p>
        </div>
      ) : (
        <div className="rpg-tete">
          <span className="rpg-grande-photo" aria-hidden="true">{v.photo ? <img src={v.photo} alt="" decoding="async"/> : null}</span>
          <span className="rpg-tete-txt">
            <h2 className="rpg-titre">{tr('rpg.vendueSur', { site: v.venduSur || '—' })}</h2>
            <span className="rpg-vendue">{eur(v.venteC) ? <><b>{eur(v.venteC)}</b> · </> : null}{titreTaille(v.titre, v.taille)}</span>
            <Plaque numero={v.num}/>
          </span>
        </div>
      )}
      <h3 className="rpg-section" data-rpg-progres={`${fait}/${v.total}`}>{fait || enCours ? tr('rpg.retrait', { fait, total: v.total }) : tr('rpg.encore', { n: v.total })}</h3>
      <ul className={'rpg-lignes' + (v.fini ? ' rpg-lignes-fin' : '')}>
        {v.lignes.map((l) => {
          const k = l.site + ':' + l.id;
          return <Ligne key={k} l={l} v={v} envoi={envois[k]} anime={!!vient[k]} ouvert={ouvert === k} onOuvrir={() => setOuvert(ouvert === k ? null : k)} onFait={() => marquer(l)}/>;
        })}
      </ul>
      {!v.fini && aToi.some((l) => l.etat === 'note') ? <p className="rpg-note">{tr('rpg.voitLecture')}</p> : null}
      {!v.fini && !aMoi.length && aToi.some((l) => l.site !== 'vestiaire' && l.site !== 'ebay') && surOrdi ? <button type="button" className="sb-lien rpg-allumer" onClick={() => { onFermer(); aller('?tab=extension'); }} data-rpg-allumer="">{tr('rpg.allumerExt')}</button> : null}
      {confirme ? (
        <div className="rpg-confirme" role="alertdialog" aria-label={tr('rpg.confirmer.titre', { n: aMoi.length })} data-rpg-confirme={aMoi.length}>
          <h3 className="rpg-confirme-titre">{tr('rpg.confirmer.titre', { n: aMoi.length })}</h3>
          <ul className="rpg-confirme-liste">
            {v.lignes.filter((l) => l.etat !== 'vu').map((l) => <li key={l.site + l.id} data-rpg-confirme-site={l.site}><Compte l={l}/><span>{peutRetirer(l) ? tr('rpg.action.' + l.site) : tr('rpg.action.aToi', { site: NOM_SITE[l.site] })}</span></li>)}
          </ul>
          <p className="rpg-remises">{tr('rpg.remises')}</p>
          <button type="button" className="sb-btn-plein rpg-plein" onClick={retirer} data-rpg-oui="">{tr('rpg.retirer')}</button>
          <button type="button" className="sb-lien rpg-non" onClick={() => setConfirme(false)} data-rpg-non="">{tr('rpg.pasMaintenant')}</button>
        </div>
      ) : null}
    </Feuille>
  );
}

// ── LA RANGÉE EN TÊTE DE MA JOURNÉE ─────────────────────────────────────────────────────────────────────────────────────
// (20 déc., Julien : « ça fait que me proposer ça tout en haut en défilé, c'est assez chiant, faut que je mette fait […] les
// annonces ne sont même plus en ligne ») UNE carte par vente qui a ENCORE un geste : une annonce PROUVÉE en ligne ailleurs
// (src/retrait/aMontrer.js `ventesAMontrer`). Rien à faire ⇒ rien (ni « Fait », ni « Retraits à jour ») ; ce qui est fait (pause,
// masquée, partie) s'en va seul. Une ligne courte et UN bouton qui fait le geste : l'extension connectée (`peutAgir`) met en
// pause / masque ; sinon le bouton ouvre CETTE annonce sur son site. eBay (une fin n'est pas toujours réversible) passe par la
// feuille, qui demande. Toucher le reste de la carte ouvre la feuille de la vente.
const GESTE_CARTE = { leboncoin: 'rpg.carte.retirer.leboncoin', ebay: 'rpg.carte.retirer.ebay', vinted: 'rpg.carte.retirer.vinted', vestiaire: 'rpg.carte.retirer.vestiaire' };
const resteSites = (v) => [...new Set((v.aProposer || []).map((l) => l.site))];
function GesteCarte({ v, lu, onFeuille }) {
  const l = v.aProposer[0];
  // (29 déc., revue colis) L'envoi porte la CLÉ de la ligne envoyée : la 1re faite, la suivante n'hérite pas de « en cours ».
  const k = l.site + ':' + l.id;
  const [envoiDe, setEnvoiDe] = React.useState(null);   // null · { k, etat: 'encours' | 'echec', texte }
  const envoi = envoiDe && envoiDe.k === k ? envoiDe.etat : null;
  // Tant que le geste attend son constat : relire toutes les 5 s (2 min au plus, pas dans un onglet caché) ; la carte s'en va quand c'est relu.
  React.useEffect(() => {
    if (envoi !== 'encours') return undefined;
    let n = 0;
    const t = setInterval(() => { n++; if (typeof document === 'undefined' || !document.hidden) relireRetraits(); if (n >= 24) { clearInterval(t); setEnvoiDe({ k, etat: 'echec', texte: tr('rpg.raison.envoye') }); } }, 5000);
    return () => clearInterval(t);
  }, [envoi, k]);
  const attrs = { 'data-rpg-carte-geste': '', 'data-rpg-carte-site': l.site, 'data-rpg-carte-progres': `${v.fait}/${v.total}`, 'data-rpg-carte-reste': resteSites(v).join(',') };
  const nom = tr(GESTE_CARTE[l.site] || GESTE_CARTE.leboncoin);
  if (envoi === 'encours') return <span className="sb-touche rpg-carte-geste" {...attrs} data-rpg-carte-geste="encours" aria-live="polite">{tr('rpg.etat.encours.' + l.site)}</span>;
  // (29 déc., revue colis) Échec (refus, ou rien vu en 2 min) : on le DIT, et le geste mène à l'annonce (à la main) ou à la feuille.
  if (envoi === 'echec') {
    const pourquoi = (envoiDe && envoiDe.texte) || tr('rpg.raison.envoye');
    return l.lien
      ? <a className="sb-touche rpg-carte-geste" {...attrs} data-rpg-carte-geste="echec" href={l.lien} target="_blank" rel="noreferrer" title={pourquoi} aria-label={`${tr('rpg.carte.echec')} · ${pourquoi}`} onClick={(e) => e.stopPropagation()}>{tr('rpg.carte.echec')}<span className="rpg-carte-geste-fleche" aria-hidden="true"> ↗</span></a>
      : <button type="button" className="sb-touche rpg-carte-geste" {...attrs} data-rpg-carte-geste="echec" title={pourquoi} aria-label={`${tr('rpg.carte.echec')} · ${pourquoi}`} onClick={(e) => { e.stopPropagation(); onFeuille(); }}>{tr('rpg.carte.echec')}</button>;
  }
  if (lu && l.site !== 'ebay' && peutRetirer(l)) {
    return <button type="button" className="sb-touche rpg-carte-geste" {...attrs} data-rpg-carte-geste="agir"
      onClick={async (e) => { e.stopPropagation(); setEnvoiDe({ k, etat: 'encours' }); const r = await retirerUne(l, v); if (!r.ok) setEnvoiDe({ k, etat: 'echec', texte: r.texte }); relireRetraits(); }}>{nom}</button>;
  }
  if (l.site !== 'ebay' && l.lien) {
    return <a className="sb-touche rpg-carte-geste" {...attrs} data-rpg-carte-geste="ouvrir" href={l.lien} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{nom}<span className="rpg-carte-geste-fleche" aria-hidden="true"> ↗</span></a>;
  }
  return <button type="button" className="sb-touche rpg-carte-geste" {...attrs} data-rpg-carte-geste="feuille" onClick={(e) => { e.stopPropagation(); onFeuille(); }}>{nom}</button>;
}
export function CarteRetraits({ marge = false, rangee = false } = {}) {
  const { guide, lu } = useGuide();
  const [num, setNum] = React.useState(NUM_RETRAIT_LIEN);
  const l = ventesAMontrer(guide) || [];
  React.useEffect(() => {
    const f = (e) => { const n = e && e.detail && e.detail.num; if (n) setNum(String(n)); };
    window.addEventListener('vrm:retrait', f);
    return () => window.removeEventListener('vrm:retrait', f);
  }, []);
  const feuille = num ? <FeuilleRetrait num={num} onFermer={() => setNum(null)}/> : null;
  // (10 déc., chargement-rapide) En `rangee` : UNE rangée de hauteur fixe (72 px), réservée dès la 1re image par Ma journée
  // (src/ecrans/Comptabilite.jsx, seulement pour une annonce prouvée en ligne) ; les ventes défilent de côté. Tant que le registre
  // n'est pas relu : la même rangée vide. Plus rien à faire : RIEN (la place vide se replie, `.rpg-place:empty`).
  if (!l.length) {
    if (rangee && !lu && !num) return <section className="rpg-carte rpg-carte-rangee" aria-hidden="true" data-rpg-carte=""><div className="rpg-carte-l rpg-carte-attente"/></section>;
    return feuille;
  }
  return (
    <>
      <section className={'rpg-carte' + (rangee ? ' rpg-carte-rangee' : '') + (marge ? ' rpg-carte-marge' : '')} aria-label={tr('rpg.nom')} data-rpg-carte={l.length}>
        {l.slice(0, 4).map((v) => (
          <div key={v.cle || v.num} className="rpg-carte-l rpg-carte-vente" data-rpg-carte-num={v.num} data-rpg-carte-fini="0">
            <button type="button" className="rpg-carte-ouvrir" onClick={(e) => { e.stopPropagation(); setNum(v.cle || v.num); }} aria-label={`${tr('rpg.vendueSur', { site: v.venduSur || '—' })} · ${titreTaille(v.titre, v.taille)}`}>
              <span className="rpg-photo" aria-hidden="true">{v.photo ? <img src={v.photo} alt="" loading="lazy" decoding="async"/> : null}</span>
              <span className="rpg-ligne-milieu">
                <span className="rpg-ligne-titre">{tr('rpg.vendueSur', { site: v.venduSur || '—' })}</span>
                <small className="rpg-carte-sous">{titreTaille(v.titre, v.taille)}</small>
              </span>
            </button>
            <GesteCarte v={v} lu={lu} onFeuille={() => setNum(v.cle || v.num)}/>
          </div>
        ))}
      </section>
      {feuille}
    </>
  );
}
// Le nombre de cartes à montrer (synchrone : la place de la carte est connue dès la 1re image).
export function nCarteRetraits() {
  const g = guideRetraits({ liste: load(RETIRER_CLE, null), registre: _lu.registre || {}, masquees: _lu.masquees || {}, ebay: _lu.ebay || {}, marques: marquesLues(), reglage: load(RETIRER_REGLAGE_CLE, null) || {}, ebayAuto: load('vrm_ebay_retrait_auto', true) !== false, sites: sitesGuideMontres() });
  return (ventesAMontrer(g) || []).length;
}
// (9 déc.) Vente annulée ⇒ les annonces eBay mises en PAUSE par VRM reviennent (route `remettreretrait`, qui revérifie le journal
// et le SKU chez eBay). `data` : la lecture de `chargerRetraitsMulti` ; `liste` : la liste qui vient d'être publiée. Une fois par
// annonce et par ouverture de l'app.
const _remisesTentees = new Set();
// `itemsLus` : les lignes du journal déjà lues par l'appelant (src/ecrans/Comptabilite.jsx) — pas une seconde lecture.
export async function remettreEbayAnnulees(data, liste, itemsLus = null) {
  if (!data || !Array.isArray(data.annonces) || !liste || liste.complet !== true) return [];
  const journal = Array.isArray(itemsLus) ? journalEbayParId(itemsLus) : await lireJournalEbay();
  if (!journal) return [];
  const vues = {};
  for (const a of data.annonces) if (a && a.plateforme === 'eBay' && a.id != null) vues[String(a.id)] = a.compte || 'principal';
  const faits = [];
  for (const x of aRemettreEbay({ journal, liste, vues })) {
    if (_remisesTentees.has(x.itemId)) continue;
    _remisesTentees.add(x.itemId);
    try { const r = await appelEbay({ action: 'remettreretrait', itemId: x.itemId, confirme: true, ...corpsCompteEbay(x.compte) }); if (r && r.j && r.j.ok) faits.push(x.itemId); } catch (_) { /* rien : la prochaine ouverture */ }
  }
  if (faits.length) relireRetraits();
  return faits;
}
export const ouvrirRetrait = (num) => { try { window.dispatchEvent(new CustomEvent('vrm:retrait', { detail: { num: String(num) } })); } catch (_) {} };
export default CarteRetraits;
