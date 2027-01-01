// ══════════════════════════════════════════════════════════════════════════
//  « PUBLIER SUR… » — L'AGENT DE PUBLICATION, SANS IA (19 nov. 2026)
//
//  Julien : « il faut un agent capable de poster, peu importe ; s'il y a un doute il regarde, et
//  s'il ne trouve pas il demande l'information à l'utilisateur » — « sans IA » — « c'est
//  l'extension qui va publier dans tous les cas ».
//
//  Ici : les LECTURES (fiches des pages Vinted, annonces Leboncoin et eBay), la MÉMOIRE (ses réponses,
//  `vrm_agent_publier`, écrite sur SON toucher), l'ENVOI (commande `publierFiche` de l'extension, l'une
//  après l'autre ; eBay : un brouillon) et la RELECTURE. Toutes les règles sont dans src/publier/agent.js.
//  Design natif (docs/design/NATIF.md §2 bis) : barre d'outils (vue · sites · relire), « N articles »,
//  un TABLEAU à l'ordinateur (article · catégorie · un état par site), des rangées au téléphone ;
//  UNE question groupée par article (une feuille) ; UN plein « Publier N annonces ».
// ══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { vendReel } from '../profilVendeur.js';   // (11 déc.) les fonctions et exemples de Sneakers : ce qu'il vend VRAIMENT (le mot est « article » pour tous)   // (26 nov.) la pointure : Sneakers, ou un article qui en porte une
import { PagePoussee } from '../natif/Page.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee, Vignette } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Segmente } from '../natif/Segmente.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { Plaque } from '../natif/Plaque.jsx';
import { Vide } from '../natif/Vide.jsx';
import { Attente } from '../natif/Attente.jsx';
import { useOrdinateur } from '../natif/Coque.jsx';
import { ficheArticle, planSite, questionsArticle, retenirReponses, envoiPour, noterEnvoi, noterRelu, relireEnvoi, couverture, lireMemoireAgent, CLE_AGENT, SITES_AGENT } from '../publier/agent.js';
import { CATEGORIES_VRM, CLES_VRM } from '../publier/tables.js';
import { CLE_CORRESPONDANCES } from '../correspondances.js';
import { planEbay, envoiEbay } from '../ebay/planVersEbay.js';   // (1er janv. 2027, v22-vers-ebay) toute catégorie Vinted va chez eBay
import { retenirCategorieEbay } from '../ebay/versEbayApp.js';
import ChoixCategorieEbay from '../ebay/ChoixCategorieEbay.jsx';
import { estPropose, parmiProposes } from '../plateformesOuvertesApp.js';   // (27 déc., Julien) seuls les sites proposés
import { BoutonExtension } from '../BoutonExtension.jsx';   // (20 nov.) « Publier sur … dans l'extension »
import { majorationDe, prixEbayAjuste, MAJORATION_CLE } from '../ebay/automatismes.js';   // (28 nov., lot cote-entonnoir-prix) le prix eBay ajusté
import { avecToutesPhotos, lireFichesPage, lireBaseRelue, SUPABASE_URL, lireEbayTous, SEL_EBAY_ANNONCES, vmrCmd, extSait, relaisVivant, load, save, isCloudReady, appelEbay, vintedDeChrome, __vmrJobs, __vmrNotifier } from '../App.jsx';
import '../natif/jetons.css';
import '../natif/natif.css';
import './publierAgent.css';

const OFFERTS = parmiProposes(SITES_AGENT);
const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const eurPa = (n) => `${(Math.round(Number(n) * 100) / 100).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')}\u00a0€`;
const arr = (a) => (Array.isArray(a) ? a : []);
export const libelleCategorie = (cle) => { const c = CATEGORIES_VRM[cle]; if (!c) return tr('agent.sansCategorie'); return [tr('agent.type.' + c.type), c.genre ? tr('agent.genre.' + c.genre) : ''].filter(Boolean).join(' · '); };
const TON = { pret: 'accent', question: 'ambre', refus: 'neutre', deja: 'neutre', envoi: 'neutre', parti: 'neutre', attente: 'neutre', echec: 'ambre', ok: 'neutre', ecart: 'ambre', pasEncore: 'neutre', nonRelisible: 'neutre' };
function Etiquette({ etat, n = 0, aVerifier = false }) {
  return <span className="n-pa-etiquette" data-pa-ton={TON[etat] || 'neutre'} data-pa-etat={etat}>{etat === 'question' && n ? tr('agent.questions', { n }) : tr('agent.etat.' + etat) + (etat === 'pret' && aVerifier ? ' · ' + tr('cve.aVerifier') : '')}</span>;
}
// Attendre la fin d'un dépôt de l'extension (« fait » / « abandonné ») — un seul dépôt à la fois.
function attendreFin(jobId, ms = 20 * 60000) {
  return new Promise((ok) => { const t0 = Date.now(); const tic = () => { const j = __vmrJobs[jobId]; const e = j && String(j.etape || '');
    if (e === 'fait' || e === 'abandonne' || e === 'echec') { ok(e); return; } if (Date.now() - t0 > ms) { ok('delai'); return; } setTimeout(tic, 1500); }; setTimeout(tic, 1500); });
}

// Les lectures : fiches des pages Vinted (projetées, par clé), annonces Leboncoin et eBay. `null` = pas su.
export async function lireSources(articles) {
  const ids = [...new Set(arr(articles).flatMap((a) => arr(a.annonces).filter((x) => x.site === 'vinted').map((x) => String(x.id))))];
  const [vinted, lbc, eb, formes, listes] = await Promise.all([
    // (27 déc., vers-ebay) toutes les photos : la fiche de la page, complétée par l'annonce enregistrée (null reste « pas su »).
    ids.length ? lireFichesPage(ids).then((v) => (v === null ? null : avecToutesPhotos(v, arr(articles).flatMap((a) => arr(a.annonces).filter((x) => x.site === 'vinted').map((x) => ({ id: String(x.id), uid: x.compte, nPhotos: x.nPhotos, couverture: x.photo })))))).catch(() => null) : Promise.resolve({}),
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_listings&select=items:data->items`).catch(() => null),
    lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items').catch(() => null),
    // Les formulaires de dépôt Leboncoin appris (petite ligne, écrite par l'extension) et les couleurs de Vinted (libellés du site).
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_formulaires&select=data`).catch(() => null),
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_listes&select=c:data->couleurs`).catch(() => null),
  ]);
  // La relecture Vinted : la catégorie du brouillon devenu annonce, lue sur SA page, par N° de l'article.
  const vintedParNumero = {};
  for (const a of arr(articles)) { const x = arr(a.annonces).find((y) => y.site === 'vinted'); const d = x && vinted && vinted[x.id]; if (a.numero && d && d.codes && d.codes.catalog_id != null) vintedParNumero[String(a.numero)] = { catalog_id: String(d.codes.catalog_id) }; }
  const ebay = eb && Array.isArray(eb.items) ? Object.fromEntries(eb.items.filter((x) => x && x.itemId != null).map((x) => [String(x.itemId), x.detail || {}])) : null;
  // Le chemin des catégories Vinted de ces articles (l'arbre public embarqué).
  const cheminsVinted = {};
  try { const { cheminArbreVinted } = await import('../ebay/arbreVinted.js'); for (const d of Object.values(vinted || {})) { const c = d && d.codes && d.codes.catalog_id != null ? String(d.codes.catalog_id) : ''; if (c && !cheminsVinted[c]) cheminsVinted[c] = cheminArbreVinted(c); } } catch (_) {}
  return { cheminsVinted, formulairesLbc: Array.isArray(formes) ? ((formes[0] && formes[0].data) || {}) : {}, couleursVinted: Array.isArray(listes) && listes[0] && listes[0].c && typeof listes[0].c === 'object' ? listes[0].c : null,
    listesLues: Array.isArray(listes), vintedParNumero: vinted ? vintedParNumero : null, vinted: vinted || {}, leboncoin: Array.isArray(lbc) ? ((lbc[0] && lbc[0].items) || {}) : null, ebay, ebayItems: eb && Array.isArray(eb.items) ? eb.items : null, manque: [vinted ? '' : 'vinted', Array.isArray(lbc) ? '' : 'leboncoin', ebay ? '' : 'ebay'].filter(Boolean) };
}

// La feuille de la question groupée d'un article.
function FeuilleQuestion({ cible, onFermer, onEnregistrer }) {
  const [rep, setRep] = React.useState({});
  React.useEffect(() => { setRep({}); }, [cible && cible.fiche.cle]);
  if (!cible) return <Feuille ouverte={false} onFermer={onFermer}/>;
  const { fiche, q } = cible;
  const cle = (x) => (x.site || '') + ':' + x.champ;
  const poser = (x, val) => setRep((r) => ({ ...r, [cle(x)]: val }));
  const enregistrer = () => {
    const reponses = q.questions.map((x) => ({ champ: x.champ, site: x.site, valeur: rep[cle(x)] })).filter((x) => x.valeur != null && x.valeur !== '');
    onEnregistrer(fiche, reponses);
  };
  const nRep = q.questions.filter((x) => rep[cle(x)] != null && rep[cle(x)] !== '').length;
  const libChamp = (x) => tr('agent.champ.' + x.champ) + (x.bloque ? '' : ' · ' + tr('agent.facultatif'));
  const champ = (x) => {
    const id = 'pa-' + cle(x).replace(/[^\w]/g, '-');
    if (x.champ === 'categorieEbay') {
      return <div className="n-pa-q" key={cle(x)} data-pa-q={cle(x)}>
        <span className="n-pa-q-nom">{libChamp(x)}</span>
        <ChoixCategorieEbay M={{ load, save, isCloudReady, appelEbay }} catalogId={x.catalogId || ''} chemin={x.chemin || ''} titre={(fiche.champs.titre && fiche.champs.titre.v) || ''} valeur={rep[cle(x)] || null} onChoisir={(c) => poser(x, c)}/>
      </div>;
    }
    if (x.saisie === 'pointure' || x.saisie === 'texte') {
      return <label className="n-pa-q n-pa-q-ligne" key={cle(x)} htmlFor={id} data-pa-q={cle(x)}>
        <span className="n-pa-q-nom">{libChamp(x)}</span>
        <input id={id} className="n-pa-entree" type="text" inputMode={x.saisie === 'pointure' ? 'decimal' : 'text'} autoComplete="off" placeholder={x.saisie === 'pointure' ? tr('agent.pointure.aide') : ''}
          value={rep[cle(x)] || ''} onChange={(e) => poser(x, e.target.value)}/>
      </label>;
    }
    const lib = (val) => (x.champ === 'categorie' ? libelleCategorie(val) : x.libelles ? (x.libelles[val] || val) : val);
    const cands = x.champ === 'categorie' && arr(x.candidates).length ? x.candidates : null;
    return <label className="n-pa-q n-pa-q-ligne" key={cle(x)} htmlFor={id} data-pa-q={cle(x)}>
      <span className="n-pa-q-nom">{libChamp(x)}</span>
      <select id={id} className="n-pa-choix" value={rep[cle(x)] || ''} onChange={(e) => poser(x, e.target.value)}>
        <option value="">{tr('agent.choisir')}</option>
        {cands ? <optgroup label={tr('agent.candidates')}>{cands.map((c) => <option key={'c' + c} value={c}>{lib(c)}</option>)}</optgroup> : null}
        {(cands ? x.choix.filter((c) => !cands.includes(c)) : x.choix).map((c) => <option key={c} value={c}>{lib(c)}</option>)}
      </select>
    </label>;
  };
  const tous = q.questions.filter((x) => !x.site);
  const parSite = OFFERTS.map((s) => [s, q.questions.filter((x) => x.site === s)]).filter(([, l]) => l.length);
  const refus = cible.plans.filter((p) => p.refus && p.refus.code === 'marque-hors-liste');
  return (
    <Feuille ouverte onFermer={onFermer} titre={fiche.numero ? tr('agent.question.titre', { n: fiche.numero }) : tr('agent.question.titreSans')} detentes={['moitie', 'pleine']} attrs={{ 'data-pa-question': fiche.cle }}
      pied={<Bouton variante="plein" indisponible={!nRep} raison={!nRep ? tr('agent.question.aucune') : ''} onClick={enregistrer} attrs={{ 'data-pa-enregistrer': String(nRep) }}>{tr('agent.enregistrer')}</Bouton>}>
      {tous.length ? <Groupe titre={tr('agent.question.pourTous')}><div className="n-pa-qs">{tous.map(champ)}</div></Groupe> : null}
      {parSite.map(([s, l]) => <Groupe key={s} titre={tr('agent.question.pourSite', { site: NOM[s] })}
        pied={s === 'vestiaire' && refus.length ? tr('agent.refus.marque-hors-liste', { marque: refus[0].refus.marque }) : ''}><div className="n-pa-qs">{l.map(champ)}</div></Groupe>)}
      <Groupe nu pied={tr('agent.question.retenu')}/>
    </Feuille>
  );
}

export default function PublierAgent({ ouverte = true, articles = [], onRetour }) {
  const ordinateur = useOrdinateur();
  const [vue, setVue] = React.useState('articles');
  const [lu, setLu] = React.useState(undefined);
  const [tic, setTic] = React.useState(0);
  const [mem, setMem] = React.useState(() => lireMemoireAgent(load(CLE_AGENT, null)));
  const [choix, setChoix] = React.useState(() => new Set(OFFERTS));
  const [menuSites, setMenuSites] = React.useState(false);
  const [question, setQuestion] = React.useState('');
  const [envois, setEnvois] = React.useState({});           // 'cle|site' → { etat, texte }
  const [enCours, setEnCours] = React.useState(false);
  const [questionsVinted, setQuestionsVinted] = React.useState({});   // cle → { champ, options } : ce que Vinted a demandé
  const listesDemandees = React.useRef(false);
  const arret = React.useRef(false);
  const lance = React.useRef(false), depart = React.useRef(0);   // (29 déc., revue) garde du double toucher de « Publier N »
  // (28 nov., lot cote-entonnoir-prix) LE PRIX eBAY AJUSTÉ (+x %, SON réglage eBay › Automatismes, compte principal — celui
  // des brouillons) : proposé, allumé d'office quand le réglage existe, pour eBay SEUL ; les autres sites gardent le prix de
  // la fiche. Le plancher ne change pas (le prix ajusté n'est jamais sous la base).
  const kEbay = majorationDe(load(MAJORATION_CLE, null), 'principal');
  const [ajusteEbay, setAjusteEbay] = React.useState(true);
  const prixEbayDe = (v) => { if (!(ajusteEbay && kEbay > 0)) return v; const a = prixEbayAjuste(v, kEbay); return a ? a.prix : v; };
  const cleListe = arr(articles).map((a) => a.cle).join(',');
  React.useEffect(() => { let vivant = true; setLu(undefined); lireSources(articles).then((r) => { if (vivant) setLu(r); }).catch(() => { if (vivant) setLu(null); }); return () => { vivant = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleListe, tic]);
  const extOk = (relaisVivant() ? 'ok' : extSait('publierfiche')) === 'ok';
  const corr = load(CLE_CORRESPONDANCES, null);
  const vc = vintedDeChrome();
  const ctxBase = { corr, ext: { vinted: extOk, leboncoin: extOk, vestiaire: extOk }, compteVinted: vc || null, formulairesLbc: lu ? lu.formulairesLbc : {}, questionsVinted,
    reglagesVinted: { etiquette: load('vrm_num_vinted', null), numeroEcrit: load('vrm_numero_ecrit', null) } };
  // Les couleurs de Vinted pas encore publiées : l'extension les lit UNE fois (onglet vinted.fr, budget de lecture), puis on relit.
  React.useEffect(() => {
    if (!lu || lu.couleursVinted || !lu.listesLues || listesDemandees.current || extSait('listesvinted') !== 'ok') return;
    listesDemandees.current = true;
    vmrCmd({ cmd: 'listesVinted' }, 60000).then((r) => { if (r && r.accepte) setTic((t) => t + 1); }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lu]);
  const lignes = React.useMemo(() => {
    if (!lu) return lu;
    return arr(articles).map((a) => {
      const f = ficheArticle(a, lu, mem);
      const deja = Object.fromEntries(SITES_AGENT.map((s) => [s, arr(a.annonces).some((x) => x.site === s && ['enligne', 'aconfirmer', 'masquee', 'pause'].includes(x.etat))]));
      // Un site fermé n'a son plan que pour un envoi DÉJÀ parti de cet article : sa relecture reste dite, rien n'est proposé.
      const xv = arr(a.annonces).find((x) => x.site === 'vinted'), dv = xv && lu.vinted ? lu.vinted[xv.id] : null, idCat = dv && dv.codes && dv.codes.catalog_id != null ? String(dv.codes.catalog_id) : '';
      const deVinted = { catalogId: idCat, chemin: (lu.cheminsVinted && lu.cheminsVinted[idCat]) || (dv && dv.chemin) || '' };
      const plans = SITES_AGENT.filter((s) => choix.has(s) || (!estPropose(s) && f.numero && mem.envois[s + ':' + f.numero])).map((s) => (s === 'ebay' ? planEbay(f, mem, { ...ctxBase, deja }, deVinted, { facultatif: true }) : planSite(f, s, mem, { ...ctxBase, deja })));
      return { a, f, plans, q: questionsArticle(f, plans.filter((p) => estPropose(p.site))) };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lu, mem, choix, extOk, questionsVinted, vc && vc.uid]);
  const etatCase = (l, p) => {
    const e = envois[l.f.cle + '|' + p.site]; if (e) return e.etat;
    const env = l.f.numero ? mem.envois[p.site + ':' + l.f.numero] : null;
    if (env && lu) { const r = relireEnvoi(env, { leboncoin: lu.leboncoin, ebay: lu.ebayItems, vinted: lu.vintedParNumero }); return { ok: 'ok', ecart: 'ecart', 'pas-encore': 'pasEncore', 'non-relisible': 'nonRelisible', 'pas-su': 'pasEncore' }[r.etat] || 'pasEncore'; }
    return p.etat;
  };
  const texteRelu = (l, p) => {
    const env = l.f.numero ? mem.envois[p.site + ':' + l.f.numero] : null;
    if (!env || !lu || envois[l.f.cle + '|' + p.site]) return (envois[l.f.cle + '|' + p.site] || {}).texte || '';
    const r = relireEnvoi(env, { leboncoin: lu.leboncoin, ebay: lu.ebayItems, vinted: lu.vintedParNumero });
    if (r.etat === 'ok') return tr('agent.relu.ok', { site: NOM[p.site], cat: (r.relu && (r.relu.categorie || r.relu.nom)) || '' });
    if (r.etat === 'ecart') return tr('agent.relu.ecart', { site: NOM[p.site], relu: (r.relu && (r.relu.categorie || r.relu.nom || r.relu.id)) || '', voulu: (r.voulu && (r.voulu.categorie || r.voulu.nom || r.voulu.id)) || '' });
    if (r.etat === 'non-relisible') return tr('agent.relu.nonRelisible');
    return tr('agent.relu.pasEncore', { site: NOM[p.site] });
  };
  const prets = (lignes || []).flatMap((l) => l.plans.filter((p) => estPropose(p.site) && p.etat === 'pret' && !envois[l.f.cle + '|' + p.site]).map((p) => ({ l, p })));
  const marquer = (l, site, etat, texte = '') => setEnvois((x) => ({ ...x, [l.f.cle + '|' + site]: { etat, texte } }));
  const publier = async () => {
    // (29 déc., revue vinted-annonces) Une garde SYNCHRONE (un double toucher arrive avant le rendu d'`enCours`) ; l'heure du
    // départ, pour qu'« Annuler », posé à la même place, ne prenne pas le 2e toucher du même geste.
    if (enCours || lance.current || !prets.length) return;
    lance.current = true; depart.current = Date.now();
    setEnCours(true); arret.current = false;
    // (20 nov., décision de Julien) Vinted, Leboncoin, Vestiaire : le dépôt se fait dans le panneau de l'extension
    // (« Publier dans l'extension », plus bas). Seul eBay (API serveur) part d'ici.
    const file = prets.filter(({ p }) => p.site === 'ebay');
    file.forEach(({ l, p }) => marquer(l, p.site, 'attente'));
    for (const { l, p } of file) {
      if (arret.current) break;
      marquer(l, p.site, 'envoi');
      const e = p.site === 'ebay' ? envoiEbay(l.f, p) : envoiPour(l.f, p, ctxBase);
      if (!e) { marquer(l, p.site, 'echec'); continue; }
      let r = null;
      if (e.voie === 'vinted') {
        // LE chemin de « Créer sur Vinted » : un brouillon depuis l'onglet vinted.fr, compte de l'onglet ; il publie lui-même.
        try { r = await vmrCmd(e.msg, 480000); } catch (_) { r = null; }
        if (r && r.code === 'question' && r.question && Array.isArray(r.question.options)) {
          const qv = { champ: String(r.question.champ || ''), options: r.question.options.slice(0, 4000) };
          setQuestionsVinted((x) => ({ ...x, [l.f.cle]: qv }));
          marquer(l, 'vinted', 'echec', tr('agent.envoi.vintedQuestion', { champ: tr('agent.champ.' + qv.champ) }));
        } else if (r && r.accepte && r.draftId) {
          const m2 = noterEnvoi(load(CLE_AGENT, null), 'vinted', l.f.numero, p); if (isCloudReady()) save(CLE_AGENT, m2); setMem(m2);
          marquer(l, 'vinted', 'parti', tr('agent.envoi.vinted'));
        } else marquer(l, 'vinted', 'echec', (r && r.raison) || tr('agent.pasSu'));
        continue;
      }
      if (e.voie === 'extension') {
        try { r = await vmrCmd(e.msg, 30000); } catch (_) { r = null; }
        if (r && r.accepte && r.jobId) {
          __vmrJobs[r.jobId] = { ...(__vmrJobs[r.jobId] || {}), etape: r.etape, at: Date.now() }; __vmrNotifier();
          const m2 = noterEnvoi(load(CLE_AGENT, null), p.site, l.f.numero, p); if (isCloudReady()) save(CLE_AGENT, m2); setMem(m2);
          marquer(l, p.site, 'parti', tr('agent.envoi.parti', { site: NOM[p.site] }));
          const fin = await attendreFin(r.jobId);                // un dépôt à la fois : le suivant attend la fin de celui-ci
          // Vestiaire : la catégorie lue par l'extension dans la réponse du dépôt (job `relu`) ⇒ gardée pour la relecture.
          const jr = __vmrJobs[r.jobId];
          if (p.site === 'vestiaire' && jr && jr.relu) { const m3 = noterRelu(load(CLE_AGENT, null), 'vestiaire', l.f.numero, jr.relu); if (isCloudReady()) save(CLE_AGENT, m3); setMem(m3); }
          marquer(l, p.site, fin === 'fait' ? 'parti' : 'echec', fin === 'fait' ? tr('agent.envoi.fini', { site: NOM[p.site] }) : tr('agent.envoi.abandonne', { site: NOM[p.site] }));
        } else marquer(l, p.site, 'echec', (r && r.raison) || tr('agent.pasSu'));
      } else {
        try { const m = await import('./Ebay.jsx'); r = await m.preparerBrouillonPartout(e.p, { prix: prixEbayDe(l.f.champs.prix.v), titre: e.p.title, categorie: e.categorie }); } catch (_) { r = null; }
        if (r && r.accepte) { const m2 = noterEnvoi(load(CLE_AGENT, null), 'ebay', l.f.numero, r.categorie && !p.valeurs.categorie ? { ...p, valeurs: { ...p.valeurs, categorie: { id: String(r.categorie.id), nom: r.categorie.nom || '' } } } : p); if (isCloudReady()) save(CLE_AGENT, m2); setMem(m2); marquer(l, 'ebay', 'parti', tr('agent.envoi.brouillon')); }
        else marquer(l, 'ebay', 'echec', (r && r.raison) || tr('agent.pasSu'));
      }
    }
    // (29 déc., revue) Arrêtée en route : les rangées jamais parties (« en attente ») redeviennent prêtes — jamais coincées.
    const restees = new Set(file.map(({ l, p }) => l.f.cle + '|' + p.site));
    setEnvois((x) => { const n = { ...x }; for (const k of Object.keys(n)) if (restees.has(k) && n[k] && n[k].etat === 'attente') delete n[k]; return n; });
    lance.current = false;
    setEnCours(false);
  };
  const enregistrer = (fiche, reponses) => {
    const m2 = retenirReponses(load(CLE_AGENT, null), fiche, reponses);
    if (isCloudReady()) save(CLE_AGENT, m2);
    setMem(m2); setQuestion('');
    // La catégorie eBay vaut aussi pour les autres écrans et la publication automatique (par catégorie Vinted).
    { const r = reponses.find((x) => x.champ === 'categorieEbay' && x.valeur && x.valeur.id); const l = r && (lignes || []).find((y) => y.f.cle === fiche.cle); const pe = l && l.plans.find((y) => y.site === 'ebay'); if (pe && pe.catalogId) retenirCategorieEbay({ load, save, isCloudReady }, pe.catalogId, r.valeur); }
    if (reponses.some((x) => x.site === 'vinted')) { setQuestionsVinted((x) => { const n = { ...x }; delete n[fiche.cle]; return n; }); setEnvois((x) => { const n = { ...x }; delete n[fiche.cle + '|vinted']; return n; }); }
  };
  const lq = question && lignes ? lignes.find((l) => l.f.cle === question) : null;
  const sitesVus = OFFERTS.filter((s) => choix.has(s));
  const colonnes = SITES_AGENT.filter((s) => sitesVus.includes(s) || (Array.isArray(lignes) && lignes.some((l) => l.plans.some((p) => p.site === s))));
  const cellule = (l, p) => { const e = etatCase(l, p); const nq = p.questions.filter((x) => x.bloque).length;
    return <td key={p.site} className="n-pa-td" data-pa-col={p.site} data-pa-etat={e} title={p.refus ? tr('agent.refus.' + p.refus.code, { marque: p.refus.marque || '', champ: p.refus.champ || '' }) : texteRelu(l, p) || undefined}><Etiquette etat={e} n={nq} aVerifier={p.questions.some((x) => x.champ === 'categorieEbay')}/></td>; };
  const ouvrir = (l) => setQuestion(l.f.cle);
  // Au téléphone : la catégorie, puis les sites prêts ; l'étiquette dit ce qui reste à faire (une question l'emporte).
  const sousDe = (l) => { const prets = l.plans.filter((p) => etatCase(l, p) === 'pret').map((p) => NOM[p.site]);
    return [l.f.champs.categorie ? libelleCategorie(l.f.champs.categorie.v) : tr('agent.sansCategorie'), prets.length ? tr('agent.etat.pret') + ' : ' + prets.join(', ') : ''].filter(Boolean).join(' · '); };
  const resume = (l) => { const e = l.plans.map((p) => etatCase(l, p)); const nq = l.q.questions.filter((x) => x.bloque).length;
    if (e.includes('question') && nq) return <Etiquette etat="question" n={nq}/>; if (e.includes('ecart')) return <Etiquette etat="ecart"/>;
    for (const k of ['envoi', 'attente', 'parti', 'pret', 'ok', 'echec', 'pasEncore', 'nonRelisible', 'deja', 'refus']) if (e.includes(k)) return <Etiquette etat={k}/>; return null; };

  const outils = (
    <div className="n-pa-outils" data-pa-outils="">
      <Segmente libelle={tr('agent.vue.libelle')} valeur={vue} onChange={setVue} options={[{ cle: 'articles', libelle: tr('agent.vue.articles') }, { cle: 'couverture', libelle: tr('agent.vue.couverture') }]}/>
      <div className="n-pa-outils-d">
        <Bouton variante="teinte" onClick={() => setMenuSites(true)} attrs={{ 'data-pa-sites': sitesVus.join(',') }}>{tr('agent.sitesChoisis', { liste: ordinateur ? (sitesVus.map((s) => NOM[s]).join(', ') || '—') : String(sitesVus.length) })}</Bouton>
        <Bouton variante="texte" onClick={() => setTic((t) => t + 1)} attrs={{ 'data-pa-relire': '' }}>{tr('agent.relire')}</Bouton>
      </div>
    </div>
  );
  const nPret = prets.filter(({ p }) => p.site === 'ebay').length;
  const sitesExt = ['vinted', 'leboncoin', 'vestiaire'].map((site) => ({ site, ids: [...new Set(prets.filter(({ p }) => p.site === site).map(({ l }) => String(l.f.numero || l.f.cle)))] })).filter((x) => x.ids.length);
  const plein = vue === 'articles' && Array.isArray(lignes) && lignes.length
    ? (enCours ? <Bouton variante="plein" onClick={() => { if (Date.now() - depart.current < 700) return; arret.current = true; }} attrs={{ 'data-pa-arreter': '' }}>{tr('egalite.selection.annuler')}</Bouton>
      : <>
        {sitesExt.map((x) => <BoutonExtension key={x.site} action="publier" site={x.site} ids={x.ids} libelle={tr('actionsExt.publierSur', { site: NOM[x.site] })}/>)}
        {nPret || !sitesExt.length ? <Bouton variante="plein" indisponible={!nPret} raison={!nPret ? tr('agent.rienAPublier') : ''} onClick={publier} attrs={{ 'data-pa-publier': String(nPret) }}>{tr('agent.publier', { n: nPret })}</Bouton> : null}
      </>)
    : null;

  const tableau = () => (
    <Groupe attrs={{ 'data-pa-tableau': '' }}>
      <table className="n-pa-table">
        <thead><tr>
          <th scope="col" className="n-pa-th">{tr('agent.col.article')}</th>
          <th scope="col" className="n-pa-th">{tr('agent.col.categorie')}</th>
          {colonnes.map((s) => <th key={s} scope="col" className="n-pa-th" data-pa-th={s}>{NOM[s]}</th>)}
        </tr></thead>
        <tbody>{lignes.map((l) => (
          <tr key={l.f.cle} className="n-pa-tr" tabIndex={0} data-pa-article={l.f.cle} data-pa-questions={String(l.q.questions.length)} onClick={() => ouvrir(l)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(l); } }}>
            <td className="n-pa-td"><div className="n-pa-td-article"><Vignette src={l.a.photo || ''} alt="" taille={44}/><span className="n-pa-article"><span className="n-pa-article-titre">{l.a.titre || '—'}</span>
              <span className="n-pa-article-sous">{[l.f.numero ? 'N°' + l.f.numero : '', l.f.champs.pointure ? l.f.champs.pointure.v : '', l.f.champs.marque ? l.f.champs.marque.v : ''].filter(Boolean).join(' · ') || ' '}</span></span></div></td>
            <td className="n-pa-td" data-pa-col="categorie" data-pa-vide={l.f.champs.categorie ? undefined : '1'}>{l.f.champs.categorie ? libelleCategorie(l.f.champs.categorie.v) : tr('agent.sansCategorie')}</td>
            {colonnes.map((s) => { const p = l.plans.find((x) => x.site === s); return p ? cellule(l, p) : <td key={s} className="n-pa-td"/>; })}
          </tr>))}</tbody>
      </table>
    </Groupe>
  );
  const rangees = () => (
    <Groupe attrs={{ 'data-pa-liste': '' }}>{lignes.map((l) => <Rangee key={l.f.cle} vignette={<Vignette src={l.a.photo || ''} alt=""/>} titre={l.a.titre || '—'} lignes={2} sousTitre={sousDe(l)} sousLignes={2}
      plaque={l.f.numero ? <Plaque numero={l.f.numero}/> : null} pastille={resume(l)} fin="chevron" onClick={() => ouvrir(l)}
      attrs={{ 'data-pa-article': l.f.cle, 'data-pa-questions': String(l.q.questions.length) }}/>)}</Groupe>
  );
  const cv = Array.isArray(lignes) ? couverture(lignes.map((l) => l.f), mem, { corr }) : null;
  const vueCouverture = () => (!cv || !cv.lignes.length ? <Vide phrase={tr('agent.couv.vide')}/> : ordinateur ? (
    <Groupe pied={tr('agent.couv.pied')} attrs={{ 'data-pa-couverture': String(cv.lignes.length) }}>
      <table className="n-pa-table">
        <thead><tr><th scope="col" className="n-pa-th">{tr('agent.col.categorie')}</th><th scope="col" className="n-pa-th n-pa-th-n">{tr('agent.vue.articles')}</th>
          {OFFERTS.map((s) => <th key={s} scope="col" className="n-pa-th">{NOM[s]}</th>)}</tr></thead>
        <tbody>{cv.lignes.map((x) => <tr key={x.cle} className="n-pa-tr n-pa-tr-fixe" data-pa-cat={x.cle}>
          <td className="n-pa-td"><span className="n-pa-article-titre">{libelleCategorie(x.cle)}</span><span className="n-pa-article-sous">{x.chemin}</span></td>
          <td className="n-pa-td n-pa-td-n">{x.n}</td>
          {OFFERTS.map((s) => <td key={s} className="n-pa-td" data-pa-couv={s + ':' + x.sites[s]}><span className="n-pa-etiquette" data-pa-ton={x.sites[s] === 'sure' ? 'accent' : x.sites[s] === 'demander' ? 'ambre' : 'neutre'}>{tr('agent.couv.' + x.sites[s])}</span></td>)}
        </tr>)}</tbody>
      </table>
    </Groupe>
  ) : (
    <Groupe pied={tr('agent.couv.pied')} attrs={{ 'data-pa-couverture': String(cv.lignes.length) }}>{cv.lignes.map((x) => <Rangee key={x.cle} titre={libelleCategorie(x.cle)} valeur={String(x.n)} lignes={2} sousLignes={2}
      sousTitre={OFFERTS.map((s) => NOM[s] + ' ' + tr('agent.couv.' + x.sites[s]).toLowerCase()).join(' · ')} attrs={{ 'data-pa-cat': x.cle }}/>)}</Groupe>
  ));

  return (
    <>
      <PagePoussee ouverte={ouverte} titre={tr('agent.titre')} libelleRetour={tr('agent.retour')} onRetour={onRetour} plein={plein} attrs={{ 'data-pa-ecran': '', 'data-pa-vue': vue, 'data-pa-mise': ordinateur ? 'tableau' : 'liste' }}>
        {outils}
        {kEbay > 0 && choix.has('ebay') ? (
          <Groupe pied={tr('agent.ebayAjuste.pied')} attrs={{ 'data-pa-ebay-ajuste': ajusteEbay ? '1' : '0', 'data-pa-ebay-pct': String(kEbay) }}>
            <Rangee titre={tr('agent.ebayAjuste.titre', { pct: kEbay })} sousTitre={tr('agent.ebayAjuste.sous')} sousLignes={2}
              interrupteur={{ actif: ajusteEbay, onChange: setAjusteEbay, libelle: tr('agent.ebayAjuste.titre', { pct: kEbay }) }} attrs={{ 'data-pa-ebay-ajuste-rangee': '' }}/>
          </Groupe>
        ) : null}
        {lignes === undefined ? <Attente forme="rangees" n={4} vignette={56} titre/>
          : lignes === null ? <Vide phrase={tr('agent.pasSu')}/>
          : !lignes.length ? <Vide phrase={tr('agent.vide')}/>
          : <>
            <p className="n-pa-compte" data-pa-n={String(lignes.length)}>{tr('agent.n', { n: lignes.length })}</p>
            {vue === 'couverture' ? vueCouverture() : ordinateur ? tableau() : rangees()}
            {vue === 'articles' && cv && cv.sansCategorie ? <Groupe nu pied={tr('agent.couv.sans', { n: cv.sansCategorie })}/> : null}
          </>}
      </PagePoussee>
      <Feuille ouverte={menuSites} onFermer={() => setMenuSites(false)} titre={tr('agent.sites')} attrs={{ 'data-pa-menu-sites': '' }}>
        <Groupe>{OFFERTS.map((s) => <Rangee key={s} titre={NOM[s]} fin={choix.has(s) ? 'coche' : null}
          onClick={() => setChoix((c) => { const n = new Set(c); if (n.has(s)) n.delete(s); else n.add(s); return n; })} attrs={{ 'data-pa-site-choix': s, 'data-pa-coche': choix.has(s) ? '1' : '0' }}/>)}</Groupe>
      </Feuille>
      {lq ? <FeuilleQuestionOuFiche l={lq} onFermer={() => setQuestion('')} onEnregistrer={enregistrer} texteRelu={texteRelu} etatCase={etatCase}
        prixEbay={lq.f.champs.prix && kEbay > 0 && ajusteEbay ? prixEbayDe(lq.f.champs.prix.v) : null}/> : null}
    </>
  );
}

// Un article sans question : sa fiche neutre (ce qui est lu, d'où) et l'état de chaque site.
function FeuilleQuestionOuFiche({ l, onFermer, onEnregistrer, texteRelu, etatCase, prixEbay = null }) {
  if (l.q.questions.length) return <FeuilleQuestion cible={{ fiche: l.f, q: l.q, plans: l.plans }} onFermer={onFermer} onEnregistrer={onEnregistrer}/>;
  const ch = l.f.champs;
  const val = (k) => { const x = ch[k]; if (!x) return null; const v = Array.isArray(x.v) ? (k === 'photos' ? String(x.v.length) : x.v.join(', ')) : k === 'categorie' ? libelleCategorie(x.v) : String(x.v); return v; };
  const de = (k) => (ch[k] ? (ch[k].de === 'reponse' ? tr('agent.fiche.reponse') : tr('agent.fiche.lu', { site: NOM[String(ch[k].de).replace(/-vignette$/, '')] || ch[k].de })) : tr('agent.fiche.pasLu'));
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('agent.fiche.titre')} detentes={['moitie', 'pleine']} attrs={{ 'data-pa-fiche': l.f.cle }}>
      <Groupe>{['categorie', 'marque', ...(vendReel() === 'sneakers' || ch.pointure ? ['pointure'] : []), 'etat', 'couleurs', 'matieres', 'photos', 'prix'].map((k) => <Rangee key={k} titre={tr('agent.champ.' + k)}
        sousTitre={de(k)} valeur={val(k) || '—'} attrs={{ 'data-pa-champ': k, 'data-pa-lu': ch[k] ? '1' : '0' }}/>)}</Groupe>
      <Groupe>{l.plans.map((p) => <Rangee key={p.site} titre={tr('agent.fiche.sur', { site: NOM[p.site] })} lignes={2} sousLignes={3}
        sousTitre={p.refus ? tr('agent.refus.' + p.refus.code, { marque: p.refus.marque || '', champ: p.refus.champ || '' }) : texteRelu(l, p) || Object.entries(p.valeurs).filter(([k, v]) => typeof v === 'string' && !['rubrique', 'sous'].includes(k)).map(([k, v]) => v + ' (' + tr('agent.origine.' + (p.origine[k] || 'fiche')) + ')').join(' · ')}
        pastille={<Etiquette etat={etatCase(l, p)}/>} valeur={p.site === 'ebay' && prixEbay != null ? eurPa(prixEbay) : undefined}
        attrs={{ 'data-pa-plan': p.site, ...(p.site === 'ebay' && prixEbay != null ? { 'data-pa-prix-ebay': String(prixEbay) } : {}) }}/>)}</Groupe>
    </Feuille>
  );
}
