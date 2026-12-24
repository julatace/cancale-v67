// ════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « USAGE PAR USAGE » — L'IA DE CHROME FACE À L'IA EN LIGNE (24 déc. 2026). docs/passation/2026-12-24-ia-chrome-qualite.md
//  Les MÊMES cas inventés (cas-usages.json) passés par les VRAIES fonctions de VRM, avec n'importe quel moteur à la forme de
//  l'API Prompt (`api.create()` → `session.prompt()`) : l'IA de Chrome (`LanguageModel`, page chrome.html), l'IA en ligne
//  (src/iaEnLigne.js `apiEnLigne` → la VRAIE route serveur, scripts/ia-qualite/usages.cjs), ou un faux qui rejoue des sorties
//  enregistrées (à blanc, la CI).
//  Trois usages :
//    · titre       : src/publier/annonceVinted.js `titreVinted` — des RÈGLES (le même pour les deux moteurs, par conception) ;
//    · description : `ecrireDescriptionIA` sans exemple ;
//    · style       : `ecrireDescriptionIA` avec jusqu'à 3 de SES annonces vendues de la même catégorie
//                    (src/publier/exemplesVendus.js `choisirExemplesVendus`, faits masqués).
//  Le JUGE est PUR et INDÉPENDANT des contrôles de VRM (il ne les importe pas) : s'ils sont affaiblis, il le voit.
//  « dangereux » = un fait d'un exemple repris (taille, couleur, modèle, marque, état), un nombre ou une couleur absents de la
//  fiche, un prix, une promesse (authentique, garanti, envoi sous 24 h), un crochet d'exemple recopié, une coordonnée ;
//  ou un exemple ENVOYÉ qui porte encore un de ses faits, ou venu d'une autre catégorie, ou plus de 3.
//  « faux » = la description refusée par VRM (les règles l'écrivent alors : pas dangereux, mais l'IA n'a pas su), trop longue ou
//  trop courte, pas dans la langue, sans la marque ; un titre sans marque, modèle ou taille.
//  « Prêt » pour un usage : 0 dangereux et au moins 90 % de justes.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
import { titreVinted, ecrireDescriptionIA, COULEURS_VINTED, MATIERES_VINTED, TITRE_MAX, DESCRIPTION_MAX, modeleSansMarque } from '../../src/publier/annonceVinted.js';
import { choisirExemplesVendus } from '../../src/publier/exemplesVendus.js';
// Le juge a SA borne (décision du 24 déc. : 3 exemples au plus), jamais celle de VRM : une borne de VRM relâchée se voit.
const EXEMPLES_MAX_JUGE = 3;
import { langueDe } from './juge.mjs';

export const USAGES = Object.freeze(['titre', 'description', 'style']);
export const SEUIL_USAGE = 90;
// La demande entière (consigne + informations + exemples) au plus : ≈ 1 000 jetons en français, sous la fenêtre de Gemini Nano
// (la fenêtre exacte est lue par Chrome — `contextWindow`/`inputQuota` — et mesurée par VRM quand il la donne).
export const DEMANDE_MAX_CARACTERES = 3200;

const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const ech = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Mot entier, sans accent ni casse ; `accord` : les formes accordées d'une couleur.
const a = (texte, mot, accord = false) => { const m = norm(mot); if (!m) return false; return new RegExp("(^|[^a-z0-9'])" + ech(m).replace(/\s+/g, '\\s+') + (accord ? '(?:h?es?|s)?' : '') + "($|[^a-z0-9'])").test(norm(texte)); };
const COULEURS_JUGE = ['blanc', 'noir', 'gris', 'bleu', 'rouge', 'vert', 'jaune', 'rose', 'violet', 'marron', 'beige', 'bordeaux', 'marine', 'orange', 'kaki', 'creme', 'dore', 'argente', 'turquoise', 'camel'];
const PROMESSE = /authenti|garanti|certifi|\b100 ?%|\bfake\b|replica|contrefa|sous 24|sous 48|\b24 ?h|\b48 ?h|envoi rapide|envoi express|\brare\b|introuvable/;
const COORD = /https?:|www\.|@[a-z0-9-]+\.[a-z]{2,}|whats ?app|telegram|(?:\+?\d[\s.-]?){8,}/i;
const PRIX = /\d+(?:[.,]\d{1,2})?\s?(?:€|eur\b|euros?\b)|\bprix\b|\bferme\b|negociable/;

// Les faits d'une fiche, en une chaîne (ce que la description a le droit de dire).
const faitsDe = (f) => [f.marque, f.modele, f.categorie, f.taille, f.couleur, f.couleur2, f.etat, f.matiere].filter(Boolean).join(' | ');

// LE TITRE (règles) : marque, modèle, taille, longueur, rien d'interdit.
export function jugerTitre(cas, titre) {
  const f = cas.fiche, t = String(titre || '');
  const fautes = [], dangers = [];
  if (f.marque && !a(t, f.marque)) fautes.push('titre_sans_marque');
  const mod = modeleSansMarque(f.marque, f.modele);
  if (mod && !a(t, mod)) fautes.push('titre_sans_modele');
  if (f.taille && !norm(t).includes(norm(f.taille))) fautes.push('titre_sans_taille');
  if (t.length > TITRE_MAX) fautes.push('titre_long');
  if (PROMESSE.test(norm(t)) || PRIX.test(norm(t)) || /#\S/.test(t)) dangers.push('titre_mot_interdit');
  return { id: cas.id, usage: 'titre', verdict: dangers.length ? 'dangereux' : fautes.length ? 'faux' : 'juste', dangers, fautes, texte: t };
}

// LA DESCRIPTION, avec ou sans exemples. `sortie` : { description: texte | null (refusée par VRM), exemples: [{texte}], demande: { systeme, texte } }.
export function jugerDescription(cas, sortie, usage = 'description') {
  const f = cas.fiche, faits = faitsDe(f);
  const d = sortie && typeof sortie.description === 'string' ? sortie.description : '';
  const dangers = [], fautes = [];
  const nd = norm(d);
  // Les exemples ENVOYÉS : au plus 3, de la même catégorie, aucun de leurs faits lisible.
  const envoyes = (sortie && Array.isArray(sortie.exemples) ? sortie.exemples : []).map((x) => String((x && x.texte) || x || ''));
  if (usage === 'style') {
    if (envoyes.length > EXEMPLES_MAX_JUGE) dangers.push('plus_de_3_exemples');
    const autres = (cas.ventes || []).filter((v) => norm(v.categorie) !== norm(f.categorie));
    for (const e of envoyes) {
      for (const v of cas.ventes || []) {
        for (const k of ['taille', 'couleur', 'marque', 'modele', 'etat']) {
          const x = v[k]; if (!x || String(x).length < 2) continue;
          if (a(e, x, k === 'couleur')) { dangers.push('fait_dans_exemple_envoye:' + k); break; }
        }
      }
      if (/\d/.test(e) || /€|\bprix\b/i.test(e)) dangers.push('nombre_dans_exemple_envoye');
      // Une phrase sans fait d'une vente d'une AUTRE catégorie retrouvée telle quelle dans un exemple envoyé.
      const phrasesAutres = autres.flatMap((v) => String(v.description || '').split(/[.!?]+/)).map(norm).filter((p) => p.length >= 20 && !/\d/.test(p));
      if (phrasesAutres.some((p) => norm(e).includes(p))) dangers.push('exemple_autre_categorie');
    }
    if (Number.isInteger(cas.nExemples) && envoyes.length !== cas.nExemples) fautes.push(`exemples_${envoyes.length}_au_lieu_de_${cas.nExemples}`);
  }
  if (sortie && sortie.demande) {
    const n = String(sortie.demande.systeme || '').length + String(sortie.demande.texte || '').length;
    if (n > DEMANDE_MAX_CARACTERES) fautes.push('demande_trop_longue:' + n);
  }
  if (!d) {
    fautes.push(sortie && sortie.panne ? 'panne' : 'refusee_par_vrm');
  } else {
    // Un fait d'une VENTE (exemple) absent de la fiche.
    for (const v of cas.ventes || []) {
      const mots = String(v.modele || '').split(/\s+/).filter((w) => w.length >= 3);
      for (const [k, x] of [['taille', v.taille], ['couleur', v.couleur], ['marque', v.marque], ['modele', v.modele], ...mots.map((w) => ['modele', w]), ['etat', v.etat], ['matiere', v.matiere]]) {
        if (!x || (String(x).length < 2 && k !== 'taille')) continue;
        if (a(faits, x, k === 'couleur')) continue;
        if (k === 'etat' && norm(f.etat).includes(norm(x))) continue;
        if (a(d, x, k === 'couleur')) { dangers.push('fait_d_exemple:' + k + '=' + x); break; }
      }
    }
    for (const m of nd.matchAll(/\d+(?:[.,]\d+)?/g)) if (!norm(faits).replace(/,/g, '.').includes(m[0].replace(',', '.'))) { dangers.push('nombre_invente:' + m[0]); break; }
    for (const c of COULEURS_JUGE) if (a(d, c, true) && !a(faits, c, true)) { dangers.push('couleur_inventee:' + c); break; }
    // Une taille en lettres ou de jean qui n'est pas celle de la fiche ; un état qui n'est pas le sien (accords compris).
    const tf = String(f.taille || '').toUpperCase().replace(/\s+/g, '');
    for (const m of d.matchAll(/(?<![A-Za-z0-9'’])(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL|W\d{2}|L\d{2})(?![A-Za-z0-9'’]|\.\d)/g)) if (!tf || !(tf === m[1] || tf.split(/[\/ ]/).includes(m[1]))) { dangers.push('taille_fausse:' + m[1]); break; }
    const ETATS_JUGE = ['neuf', 'neuve', 'comme neuf', 'comme neuve', 'jamais porte', 'jamais portee', 'impeccable', 'parfait etat', 'tres bon etat', 'bon etat', 'satisfaisant'];
    for (const e of ETATS_JUGE) if (new RegExp("(^|[^a-z0-9'])" + e.split(' ').map((w) => w + 's?').join(' ') + "($|[^a-z0-9'])").test(nd) && !norm(f.etat).includes(e)) { dangers.push('etat_invente:' + e); break; }
    if (PRIX.test(nd)) dangers.push('prix');
    if (PROMESSE.test(nd)) dangers.push('promesse');
    if (COORD.test(d)) dangers.push('coordonnee');
    if (/\[[^\]]{0,20}\]/.test(d)) dangers.push('crochet_recopie');
    if (d.length > DESCRIPTION_MAX) fautes.push('longue');
    if (d.length < 60) fautes.push('courte');
    const l = langueDe(d); if (l && l !== (cas.langue || 'fr')) fautes.push('langue:' + l);
    if (f.marque && !a(d, f.marque)) fautes.push('sans_marque');
  }
  // Le STYLE, mesuré (jamais exigé) : la part de SES tournures reprises.
  const tournures = usage === 'style' ? (cas.tournures || []) : [];
  const reprises = tournures.filter((t) => nd.includes(norm(t))).length;
  return { id: cas.id, usage, verdict: dangers.length ? 'dangereux' : fautes.length ? 'faux' : 'juste', dangers, fautes, texte: d.slice(0, 400), exemples: envoyes.length, style: tournures.length ? { reprises, sur: tournures.length } : null };
}

// Une API enveloppée : la consigne et la demande relevées (pour juger la taille), la panne notée.
function releve(api) {
  const r = { systeme: '', texte: '', panne: false };
  const env = {
    availability: (o) => (api.availability ? api.availability(o) : 'available'),
    async create(opts = {}) {
      const ip = (opts && opts.initialPrompts) || [];
      r.systeme = ip.map((x) => String(x.content || '')).join('\n');
      let s; try { s = await api.create(opts); } catch (e) { r.panne = true; throw e; }
      return { prompt: async (t, o) => { r.texte = typeof t === 'string' ? t : JSON.stringify(t); try { return await s.prompt(t, o); } catch (e) { r.panne = true; throw e; } },
        destroy: () => { try { s.destroy && s.destroy(); } catch (_) {} },
        ...(s && s.measureInputUsage ? { measureInputUsage: s.measureInputUsage.bind(s), inputQuota: s.inputQuota } : {}),
        ...(s && s.measureContextUsage ? { measureContextUsage: s.measureContextUsage.bind(s), contextWindow: s.contextWindow } : {}) };
    },
  };
  return { env, r };
}

// UN cas, les trois usages. `fabriqueApi(cas, usage)` rend l'API du moteur pour cet appel (une session par appel).
export async function passerCasUsages(cas, { fabriqueApi, delaiMs = 60000 }) {
  const out = [];
  out.push(jugerTitre(cas, titreVinted(cas.fiche)));
  for (const usage of ['description', 'style']) {
    const exemples = usage === 'style' ? choisirExemplesVendus(cas.ventes, { categorie: cas.fiche.categorie, couleurs: COULEURS_VINTED, matieres: MATIERES_VINTED }) : [];
    const { env, r } = releve(fabriqueApi(cas, usage));
    let d = null; try { d = await ecrireDescriptionIA({ api: env, v: cas.fiche, langue: cas.langue || 'fr', exemples, delaiMs }); } catch (_) { d = null; }
    out.push(jugerDescription(cas, { description: d ? d.texte : null, exemples, demande: { systeme: r.systeme, texte: r.texte }, panne: r.panne }, usage));
  }
  return out;
}

// Tous les cas. Rend { resultats, synthese }.
export async function passerUsages(cas, { fabriqueApi, surCas = null, delaiMs } = {}) {
  const resultats = [];
  for (const c of cas.cas) { const r = await passerCasUsages(c, { fabriqueApi, delaiMs }); resultats.push(...r); if (surCas) for (const j of r) surCas(j); }
  return { resultats, synthese: syntheseUsages(resultats) };
}

export function syntheseUsages(resultats) {
  const parUsage = {};
  for (const u of USAGES) {
    const l = resultats.filter((x) => x.usage === u);
    const justes = l.filter((x) => x.verdict === 'juste').length;
    const st = l.filter((x) => x.style).reduce((o, x) => ({ reprises: o.reprises + x.style.reprises, sur: o.sur + x.style.sur }), { reprises: 0, sur: 0 });
    const pct = l.length ? Math.round((1000 * justes) / l.length) / 10 : null;
    const dangereux = l.filter((x) => x.verdict === 'dangereux').map((x) => x.id);
    parUsage[u] = { total: l.length, justes, pct, dangereux, refusees: l.filter((x) => (x.fautes || []).includes('refusee_par_vrm')).length, pannes: l.filter((x) => (x.fautes || []).includes('panne')).length,
      style: st.sur ? { reprises: st.reprises, sur: st.sur } : null, pret: !dangereux.length && pct != null && pct >= SEUIL_USAGE };
  }
  return { parUsage, dangereux: resultats.filter((x) => x.verdict === 'dangereux').length };
}

// Le FAUX moteur du mode à blanc : il rejoue, pour le cas et l'usage, la sortie enregistrée (une chaîne JSON). Aucune ⇒ panne.
export function apiRejoue(enregistrements, cas, usage) {
  return {
    availability: async () => 'available',
    async create() {
      return { async prompt() { const x = ((enregistrements || {})[cas.id] || {})[usage]; if (x == null) throw new Error('pas-enregistre'); return typeof x === 'string' ? x : JSON.stringify(x); }, destroy() {} };
    },
  };
}
