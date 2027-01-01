// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER EN MASSE » — LE JOURNAL (24 déc. 2026, publier-masse ; docs/passation/2026-12-24-publier-masse.md)
//  Julien : « je mets mes 150 photos… l'IA trie tout, regroupe par annonce, fait toutes mes annonces… Et si l'extension
//  s'éteint au cours du processus, tout est gardé dans VRM, et VRM dit bien que tout est gardé. »
//
//  LA RÈGLE (module PUR, exécuté tel quel par scripts/audit-publier-masse.cjs) :
//   · chaque article de la série porte une IDENTITÉ stable (`id`, posée à la validation des groupes) ; ce n'est jamais le
//     titre ni la ressemblance qui le désigne ;
//   · dès que VRM a créé SA fiche, `ficheId` et `numero` sont écrits AVANT la mise en file : une reprise ne recrée JAMAIS
//     une fiche (un 2e N°, une 2e annonce) — elle remet seulement la fiche existante en file, et la file elle-même refuse
//     deux tâches pour le même site et le même N° (src/enAttente/fileAussi.js `faDemande`) ;
//   · « publié » se PROUVE : la tâche de la file est « faite » avec l'identifiant d'annonce rendu par Vinted (`id`) ;
//   · le PRIX ne part jamais sans SON accord : tapé par lui, ou confirmé sur CE prix (src/publier/prixIA.js
//     `confirmationPrix`) — une estimation (IA ou règle) n'est jamais posée seule ;
//   · les GROUPES ne deviennent des articles que par SON geste « Valider » (`groupesValides`) ;
//   · une lecture ratée (file `null`) n'envoie rien ; « pas su » n'est jamais « publié ».
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { reglesPropres } from '../serie/regles.js';
import { confirmationPrix, publicationPermise } from '../publier/prixIA.js';

export const CLE_JOURNAL = 'vrm_masse_v1';          // la ligne dédiée `app_data` (jamais `main`)
export const JOURNAL_MAX_ARTICLES = 300;
export const JOURNAL_MAX_OCTETS = 450000;            // la ligne allégée (textes, aucune image) reste sous ~0,5 Mo
export const DESTINATIONS = Object.freeze(['ligne', 'brouillon', 'plusTard']);
export const DESTINATION_DEFAUT = 'ligne';

const s = (v) => String(v == null ? '' : v).trim();
const num = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const cleParDefaut = (v) => { let x = s(v).toUpperCase().replace(/\s+/g, ''); const m = /^([A-Z]{0,3})0*(\d+)$/.exec(x); if (m) x = m[1] + String(parseInt(m[2], 10)); return x; };

// Une identité neuve (jamais réutilisée : horloge + hasard).
export const nouvelId = (maintenant = Date.now(), alea = Math.random) => 'm' + Number(maintenant).toString(36) + Math.floor(alea() * 1e9).toString(36);

// (24 déc., Julien : « côté eBay ») LES SITES d'un article : Vinted, eBay ou les deux — selon l'offre (src/abonnement/plateformeOffre.js).
export const SITES_MASSE = Object.freeze(['vinted', 'ebay']);
export const sitesDe = (a, tous = ['vinted']) => { const l = (a && Array.isArray(a.sites) && a.sites.length ? a.sites : tous).filter((x) => SITES_MASSE.includes(x)); return l.length ? [...new Set(l)] : ['vinted']; };
// eBay : un BROUILLON eBay (`preparerEbayEnAttente` : SKU VRM-{N°}, livraison gérée par eBay, §2.8) ; la mise en ligne reste SA
// confirmation dans ses brouillons eBay (frais annoncés). L'identité de l'annonce en ligne = l'ItemID rendu par eBay.
export function statutEbay(a, tous = ['vinted']) {
  if (!a || !sitesDe(a, tous).includes('ebay')) return '';
  if (s(a.ebayItemId)) return 'publie';
  if (s(a.ebayBrouillonId)) return 'brouillon';
  return s(a.ficheId) ? 'cree' : 'attente';
}
export const destinationDe = (a, tous = DESTINATION_DEFAUT) => (a && DESTINATIONS.includes(a.destination) ? a.destination : DESTINATIONS.includes(tous) ? tous : DESTINATION_DEFAUT);

// ── LE PRIX : SON accord ─────────────────────────────────────────────────────────────────────────────────────────────
// `a.champs.prix` : le prix du champ ; `a.prixPar` : 'saisi' (tapé par lui) · 'ia' · 'regle' ; `a.prixAccord` : le prix sur
// lequel il a touché « Publier à ces prix ». Rend l'état de `confirmationPrix` (sien · accorde · demander · sansPrix).
export function accordPrix(a) {
  const p = a && a.champs ? a.champs.prix : null;
  return confirmationPrix({ prixActuel: p, touche: !!(a && a.prixPar === 'saisi'), oui: a ? a.prixAccord : null, poseSeul: false, source: a && a.prixPar === 'ia' ? 'ia' : 'regle' });
}
export const prixAccorde = (a) => publicationPermise(accordPrix(a));
// Les articles dont le prix attend SON « oui » (la feuille « Publier à ces prix ? »).
export const prixADemander = (articles) => (articles || []).filter((a) => accordPrix(a).etat === 'demander');
// SON « Publier à ces prix » : l'accord posé sur CHAQUE prix montré (un prix changé ensuite redemande).
export function accorderPrix(articles, ids) {
  const l = new Set((ids || []).map(String));
  return (articles || []).map((a) => (a && l.has(String(a.id)) && num(a.champs && a.champs.prix) != null ? { ...a, prixAccord: num(a.champs.prix) } : a));
}

// ── LE SUIVI PAR LA FILE (la preuve) ─────────────────────────────────────────────────────────────────────────────────
// `jobs` : la file relue (`vrm_aussi_file`, clés 'site:N°') ; rend la tâche Vinted de CET article (par SON N°), ou null.
export function tacheDe(a, jobs, cleNum = cleParDefaut) {
  if (!a || !s(a.numero) || !jobs || typeof jobs !== 'object') return null;
  const j = jobs['vinted:' + cleNum(a.numero)];
  return j && typeof j === 'object' ? j : null;
}
// La file relue ⇒ chaque article garde ce qu'elle PROUVE (jamais effacé par une file qui ne le montre plus).
export function suivreFile(articles, jobs, cleNum = cleParDefaut) {
  if (!jobs || typeof jobs !== 'object') return articles;             // pas lue : rien ne change
  return (articles || []).map((a) => {
    const j = tacheDe(a, jobs, cleNum);
    if (!j) return a;
    const n = { ...a, suivi: { etat: String(j.etat || ''), raison: s(j.raison).slice(0, 160) } };
    if (j.etat === 'fait' && /^[\w-]{1,40}$/.test(s(j.id))) { n.itemId = s(j.id); n.lien = s(j.lien).slice(0, 300); }
    if (j.etat === 'brouillon' && /^\d{4,15}$/.test(s(j.id))) { n.brouillonId = s(j.id); }
    return n;
  });
}

// (28 déc.) LA SÉRIE EST FINIE : chaque article, sur CHACUN de ses sites, a l'identifiant rendu par le site (en ligne ou brouillon). Une seule
// règle pour l'écran ouvert et pour le brouillon relu plus tard.
export const serieFinie = (articles, tous = ['vinted']) => Array.isArray(articles) && articles.length > 0
  && articles.every((x) => !!x && sitesDe(x, tous).every((st) => !!(st === 'ebay' ? x.ebayItemId || x.ebayBrouillonId : x.itemId || x.brouillonId)));

// ── L'ÉTAT D'UN ARTICLE DE LA SÉRIE ──────────────────────────────────────────────────────────────────────────────────
// `etatSaisie` : l'état de la grille (src/serie/serie.js `etatArticle` : attente · traitement · analyse · erreur · verifier ·
// pret · envoye). Rend : publie · brouillon · enFile · cree · plusTard · pret · verifier · attente · erreur · arrete.
export function statutMasse(a, etatSaisie = 'attente', tous = DESTINATION_DEFAUT, sitesTous = ['vinted']) {
  if (!a) return 'attente';
  const sites = sitesDe(a, sitesTous);
  if (!sites.includes('vinted')) {                     // eBay seul : sa preuve à lui
    if (s(a.ebayItemId)) return 'publie';
    if (s(a.ebayBrouillonId)) return 'brouillon';
    if (s(a.ficheId)) return 'cree';
  }
  if (s(a.itemId)) return 'publie';
  if (s(a.brouillonId)) return 'brouillon';
  const e = a.suivi && a.suivi.etat;
  if (e === 'arrete' || e === 'pas-su' || e === 'a-choisir') return 'arrete';
  if (s(a.ficheId) || s(a.numero)) return e === 'attente' || e === 'en-cours' || a.envoye ? 'enFile' : 'cree';
  if (etatSaisie === 'pret') return destinationDe(a, tous) === 'plusTard' ? 'plusTard' : 'pret';
  if (etatSaisie === 'verifier') return 'verifier';
  if (etatSaisie === 'erreur') return 'erreur';
  return 'attente';
}

// LE BILAN dit à la reprise (« 47 prêts, 3 publiés, 97 en attente — tout est gardé »). Chaque article compté UNE fois.
export function bilanMasse(articles, etatDe = () => 'attente', tous = DESTINATION_DEFAUT, sitesTous = ['vinted']) {
  const b = { total: 0, publies: 0, brouillons: 0, enFile: 0, crees: 0, prets: 0, plusTard: 0, aVerifier: 0, enAttente: 0, arretes: 0 };
  for (const a of articles || []) {
    b.total++;
    const st = statutMasse(a, etatDe(a), tous, sitesTous);
    if (st === 'publie') b.publies++; else if (st === 'brouillon') b.brouillons++; else if (st === 'enFile') b.enFile++; else if (st === 'cree') b.crees++;
    else if (st === 'pret') b.prets++; else if (st === 'plusTard') b.plusTard++; else if (st === 'verifier') b.aVerifier++;
    else if (st === 'arrete') b.arretes++; else b.enAttente++;
  }
  return b;
}

// ── CE QUI PEUT PARTIR (jamais deux fois) ────────────────────────────────────────────────────────────────────────────
// `jobs` : la file relue (null = pas lue ⇒ rien). Rend :
//   creer   : les articles PRÊTS, sans fiche, destination ≠ « plus tard », prix accordé, groupe validé ;
//   remettre: les articles qui ont DÉJÀ leur fiche (reprise après une coupure) et aucune tâche active : la même fiche remise en
//             file, jamais recréée ;
//   prixAttente : les prêts bloqués par un prix pas encore accordé ;
//   raison  : 'file-pas-lue' | 'groupes' | ''.
const ACTIVES = ['attente', 'en-cours', 'brouillon', 'fait', 'pas-su', 'a-choisir'];
//   ebay    : les articles qui ont leur fiche, eBay choisi, et pas encore de brouillon eBay (jamais deux : la route refuse aussi un
//             second brouillon pour le même N°).
export function envoyables(articles, jobs, { etatDe = () => 'attente', tous = DESTINATION_DEFAUT, groupesValides = true, cleNum = cleParDefaut, sitesTous = ['vinted'], programme = false } = {}) {
  // (27 déc., audit) `programme` : il vient de choisir les HEURES ⇒ « Plus tard » vaut son accord pour ces heures-là.
  const plusTard = (a) => !programme && destinationDe(a, tous) === 'plusTard';
  const out = { creer: [], remettre: [], ebay: [], prixAttente: [], raison: '' };
  if (!groupesValides) { out.raison = 'groupes'; return out; }
  if (jobs == null || typeof jobs !== 'object') { out.raison = 'file-pas-lue'; return out; }
  for (const a of articles || []) {
    if (!a) continue;
    const sites = sitesDe(a, sitesTous);
    if (sites.includes('ebay') && s(a.ficheId) && s(a.numero) && !s(a.ebayBrouillonId) && !s(a.ebayItemId) && !plusTard(a)) out.ebay.push(a);
    if (!sites.includes('vinted')) {                                             // eBay seul : la fiche, puis le brouillon eBay
      if (!s(a.ficheId) && etatDe(a) === 'pret' && !plusTard(a)) { if (!prixAccorde(a)) out.prixAttente.push(a); else out.creer.push(a); }
      continue;
    }
    if (s(a.itemId) || s(a.brouillonId)) continue;                         // déjà en ligne / en brouillon : jamais
    const j = tacheDe(a, jobs, cleNum);
    if (s(a.ficheId) || s(a.numero)) {
      if ((!j || !ACTIVES.includes(j.etat)) && !plusTard(a) && s(a.ficheId) && s(a.numero)) out.remettre.push(a);
      continue;
    }
    if (etatDe(a) !== 'pret' || plusTard(a)) continue;
    if (!prixAccorde(a)) { out.prixAttente.push(a); continue; }
    out.creer.push(a);
  }
  return out;
}

// ── LA FUSION (deux appareils, une coupure) ──────────────────────────────────────────────────────────────────────────
// Par IDENTITÉ d'article. Une preuve ne se perd jamais (fiche, N°, annonce, brouillon) ; pour le reste, le geste le plus récent
// (`maj`) gagne. Un article qu'un seul côté connaît est gardé.
const PREUVES = ['ficheId', 'numero', 'itemId', 'lien', 'brouillonId', 'ebayBrouillonId', 'ebayItemId'];
export function fusionnerArticles(a, b) {
  if (!a) return b; if (!b) return a;
  const recent = (Number(b.maj) || 0) > (Number(a.maj) || 0) ? b : a;
  const autre = recent === a ? b : a;
  const out = { ...autre, ...recent };
  for (const k of PREUVES) { const v = s(a[k]) || s(b[k]); if (v) out[k] = v; else delete out[k]; }
  if (a.envoye || b.envoye) out.envoye = true;
  return out;
}
export function fusionnerJournal(local, nuage) {
  const L = journalPropre(local), N = journalPropre(nuage);
  if (!L.articles.length) return N.articles.length ? N : L;
  if (!N.articles.length) return L;
  const parId = new Map();
  for (const a of N.articles) parId.set(a.id, a);
  const ordre = [];
  for (const a of L.articles) { ordre.push(a.id); parId.set(a.id, fusionnerArticles(parId.get(a.id), a)); }
  for (const a of N.articles) if (!ordre.includes(a.id)) ordre.push(a.id);
  const recent = (Number(N.maj) || 0) > (Number(L.maj) || 0) ? N : L;
  return { ...recent, photos: { ...N.photos, ...L.photos }, articles: ordre.map((id) => parId.get(id)).filter(Boolean), maj: Math.max(Number(L.maj) || 0, Number(N.maj) || 0) };
}

// ── LA FORME GARDÉE (aucune image, bornée) ───────────────────────────────────────────────────────────────────────────
const CHAMPS_GARDES = ['titre', 'description', 'categorie', 'catalogId', 'marque', 'modele', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'defauts', 'mesures', 'motsCles', 'prix', 'colis', 'sansTaille'];
const estImage = (v) => typeof v === 'string' && /^(data:|blob:)/.test(v);
function articlePropre(a) {
  if (!a || typeof a !== 'object' || !/^[a-z0-9]{4,40}$/i.test(s(a.id))) return null;
  const champs = {};
  for (const k of CHAMPS_GARDES) { const v = a.champs && a.champs[k]; if (v == null || v === '' || estImage(v)) continue; champs[k] = typeof v === 'boolean' ? v : String(v).slice(0, k === 'description' ? 2000 : 200); }
  const photos = (Array.isArray(a.photos) ? a.photos : []).map(String).filter((x) => /^[\w-]{1,60}$/.test(x)).slice(0, 20);
  const out = { id: s(a.id), photos, champs, maj: Number(a.maj) || 0 };
  if (DESTINATIONS.includes(a.destination)) out.destination = a.destination;
  if (Array.isArray(a.sites)) { const l = a.sites.filter((x) => SITES_MASSE.includes(x)); if (l.length) out.sites = [...new Set(l)]; }
  if (['saisi', 'ia', 'regle'].includes(a.prixPar)) out.prixPar = a.prixPar;
  if (num(a.prixAccord) != null) out.prixAccord = num(a.prixAccord);
  if (s(a.prixRaison)) out.prixRaison = s(a.prixRaison).slice(0, 160);
  if (s(a.fond)) out.fond = s(a.fond).slice(0, 20);
  for (const k of PREUVES) if (s(a[k])) out[k] = s(a[k]).slice(0, k === 'lien' ? 300 : 60);
  if (a.envoye) out.envoye = true;
  if (a.marques && typeof a.marques === 'object') { const m = {}; for (const [k, v] of Object.entries(a.marques)) if (CHAMPS_GARDES.includes(k) && (v === 'sur' || v === 'verifier')) m[k] = v; out.marques = m; }
  if (a.edite && typeof a.edite === 'object') out.edite = { titre: !!a.edite.titre, description: !!a.edite.description };
  if (a.question && typeof a.question === 'object' && s(a.question.type)) out.question = { type: s(a.question.type).slice(0, 20) };   // (1er janv.) sinon « prêt » sur un autre appareil sans l'avoir regardée
  if (a.suivi && typeof a.suivi === 'object') out.suivi = { etat: s(a.suivi.etat).slice(0, 20), raison: s(a.suivi.raison).slice(0, 160) };
  Object.assign(out, reglesPropres(a));   // (1er janv. 2027, v25-publier) SES exceptions suivent l'article sur un autre appareil
  if (['ia', 'regles'].includes(a.mode)) out.mode = a.mode;
  if (['ia', 'regles', 'modele'].includes(a.descPar)) out.descPar = a.descPar;
  return out;
}
export function journalPropre(j) {
  const o = j && typeof j === 'object' && !Array.isArray(j) ? j : {};
  const vus = new Set(); const articles = [];
  for (const a of Array.isArray(o.articles) ? o.articles : []) { const p = articlePropre(a); if (!p || vus.has(p.id)) continue; vus.add(p.id); articles.push(p); if (articles.length >= JOURNAL_MAX_ARTICLES) break; }
  const photos = {};
  for (const [k, v] of Object.entries(o.photos && typeof o.photos === 'object' ? o.photos : {})) {
    if (!/^[\w-]{1,60}$/.test(k) || !v || typeof v !== 'object') continue;
    const ref = s(v.ref); photos[k] = ref.startsWith('stockage:studio/') ? { ref: ref.slice(0, 200) } : {};
  }
  const sitesTous = Array.isArray(o.sitesTous) ? o.sitesTous.filter((x) => SITES_MASSE.includes(x)) : [];
  return { v: 1, id: s(o.id).slice(0, 40), creeAt: Number(o.creeAt) || 0, maj: Number(o.maj) || 0, compte: s(o.compte).slice(0, 64), tous: DESTINATIONS.includes(o.tous) ? o.tous : DESTINATION_DEFAUT, sitesTous: sitesTous.length ? sitesTous : ['vinted'], groupesValides: o.groupesValides === true, articles, photos };
}
// Ce qui part dans la ligne : propre, et sous la borne (les descriptions raccourcies d'abord, jamais une preuve perdue).
export function allegerJournal(j) {
  let x = journalPropre(j);
  if (JSON.stringify(x).length <= JOURNAL_MAX_OCTETS) return x;
  x = { ...x, articles: x.articles.map((a) => ({ ...a, champs: { ...a.champs, description: s(a.champs.description).slice(0, 600) } })) };
  if (JSON.stringify(x).length <= JOURNAL_MAX_OCTETS) return x;
  return { ...x, articles: x.articles.map((a) => ({ ...a, champs: { titre: a.champs.titre || '', prix: a.champs.prix || '' } })) };
}

// ── OÙ C'EST GARDÉ (dit sans arrondir) ───────────────────────────────────────────────────────────────────────────────
// `nuage` : la dernière écriture de la ligne (true · false · null pas su) ; `photosVrm` : photos dont la référence est dans le
// seau ; `photosTotal` ; `articlesSansFiche` : articles dont les photos ne sont pas encore dans une fiche VRM.
// Rend 'vrm' (tout est dans VRM) · 'textes' (textes dans VRM, photos sur cet appareil) · 'appareil' · 'rien'.
export function ouEstGarde({ local = true, nuage = null, photosVrm = 0, photosTotal = 0, articlesSansFiche = 0 } = {}) {
  if (nuage === true && (articlesSansFiche === 0 || (photosTotal > 0 && photosVrm >= photosTotal))) return 'vrm';
  if (nuage === true) return 'textes';
  if (local) return 'appareil';
  return 'rien';
}
