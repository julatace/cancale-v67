#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// mesure-ia-jetons (24 déc. 2026, lot ia-jetons — Julien, 23 déc. 21 h 03 : « VRM va bien écouter l'IA… pas trop coûteux »).
// Combien coûte CHAQUE usage de l'IA en ligne, à partir des PROMPTS RÉELS du code : les vraies fonctions de VRM (annonce
// `annonceEnLigneIci`, catégorie cran par cran `proposerCategorie`, réponse `proposerReponse`, e-mail `lireParIa`), la VRAIE
// route serveur (`routeIaEnLigne`) et le VRAI fournisseur (`fournisseurGemini`) dont seul le `fetch` vers Google est remplacé :
// on relève le CORPS HTTP exact envoyé à Gemini (consigne, données, schéma, photos, `maxOutputTokens`, modèle) et on lui rend
// les réponses enregistrées du banc (scripts/ia-qualite/enregistrements/bonnes.json). Aucun réseau, aucune clé.
// Les cas sont ceux du banc qualité (INVENTÉS) : 20 annonces, 30 messages, 10 e-mails ; la catégorie sur les 20 annonces.
//
// Jetons ESTIMÉS (comme scripts/mesure-ia-annonce.cjs) : texte ÷ 4 caractères, 258 jetons par photo (une tuile Gemini 768 px).
// Prix : grille de scripts/ia-qualite/moteur.mjs (`TARIFS`, $ par million de jetons).
// Deux passes sur les MÊMES demandes (le vendeur rouvre l'écran, la page se recharge, l'extension et l'app demandent la même
// chose) : la 2e mesure ce que coûte une demande identique.
//
//   node scripts/mesure-ia-jetons.cjs          tableau lisible
//   node scripts/mesure-ia-jetons.cjs --json   le relevé en JSON (pour comparer deux arbres : copier ce script dans
//                                              l'ancien arbre, `git archive <avant> | tar -x -C <dossier>`, et l'y lancer)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const BANC = path.join(R, 'scripts', 'ia-qualite');
const imp = (...p) => import(pathToFileURL(path.join(R, ...p)).href);
const lire = (f) => JSON.parse(fs.readFileSync(path.join(BANC, f), 'utf8'));
const photo = (id, n) => fs.readFileSync(path.join(BANC, 'photos', `${id}-${n}.jpg`)).toString('base64');
const JSON_SEUL = process.argv.includes('--json');

// Un vendeur par cas (le frein en mémoire par vendeur, debit-vendeur.js, n'est pas ce qu'on mesure), le même aux deux passes.
const ownerDe = (id) => `00000000-0000-4000-8000-${String(Buffer.from(id).toString('hex')).padStart(12, '0').slice(-12)}`;
const PROPRIO = '00000000-0000-4000-8000-0000000000aa';
const FIN = '2099-12-31T00:00:00Z';
const jet = (s) => Math.ceil(String(s || '').length / 4);
const JETONS_IMAGE = 258;

(async () => {
  const S = await imp('api', '_lib', 'ia-en-ligne.js');
  const M = await imp('scripts', 'ia-qualite', 'moteur.mjs');
  const { annonceEnLigneIci } = await imp('src', 'publier', 'annonceEnLigne.js');
  const { proposerReponse, plancherDe } = await imp('src', 'reponseAcheteurApp.js');
  const { raReglage } = await imp('src', 'reponseAcheteur.js');
  const { proposerCategorie } = await imp('src', 'publier', 'categoriePropose.js');
  const { apiEnLigne, identiteArticle } = await imp('src', 'iaEnLigne.js');
  const { lireParIa } = await imp('api', '_lib', 'email-ia-secours.js');
  const cas = { annonces: lire('cas-annonces.json'), messages: lire('cas-messages.json'), emails: lire('cas-emails.json') };
  const rejoue = M.fournisseurRejoue(lire(path.join('enregistrements', 'bonnes.json')));

  // ── Le fournisseur : le VRAI `fournisseurGemini`, son `fetch` vers Google remplacé par un relevé ──
  const releves = [];
  let casCourant = '', passe = 0;
  const reponseChoix = (schema) => {   // une question à choix : la valeur attendue si elle est dans la liste, sinon la 1re
    const p = schema.properties.choix; const e = p.type === 'array' ? p.items.enum : p.enum;
    const c = cas.annonces.cas.find((x) => x.id === casCourant);
    const voulu = c ? [].concat(c.attendu.categorie || []).join(' > ').split(' > ') : [];
    const v = e.find((x) => voulu.includes(x)) || e[0];
    return JSON.stringify({ choix: p.type === 'array' ? [v] : v });
  };
  const fournisseur = async (d) => {
    let texte;
    if (S.questionSimple ? S.questionSimple(d.schema) : !!(d.schema && d.schema.properties && d.schema.properties.choix)) texte = reponseChoix(d.schema);
    else { rejoue.cas = casCourant; const r = await rejoue(d); if (!r.ok) return r; texte = r.texte; }
    return S.fournisseurGemini(d, async (url, init) => {
      releves.push({ passe, cas: casCourant, modele: decodeURIComponent(/models\/([^:]+):/.exec(url)[1]), corps: JSON.parse(init.body), sortie: texte });
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: texte }] } }] }) };
    });
  };
  // ── La base : abonné Tout VRM payé, crédit accordé, article connu ; banc PRÊT pour les deux modèles du banc ──
  const verdict = { pret: true, reel: true, complet: true, consignes: S.EMPREINTE_CONSIGNES };
  const cache = typeof S.creerCacheIa === 'function' ? S.creerCacheIa() : undefined;
  const deps = {
    utilisateurDe: async () => ({ id: ownerDe(casCourant) }), proprietaire: async () => PROPRIO, palier: 'payant',
    verdictsBanc: async () => ({ 'gemini-2.5-flash': verdict, 'gemini-2.5-flash-lite': verdict }),
    lireAbonnement: async () => ({ plan: 'pro', statut: 'active', fin_periode: FIN }),
    lireCompteurs: async () => ({ annonce: 0, reponse: 0 }), lireGlobal: async () => 0, lireAlertes: async () => 0,
    articleConnu: async () => true,
    rpc: async (nom) => (nom === 'vrm_ia_prendre' ? { ok: true, data: { ok: true, credit: true, utilise: 1 } } : { ok: true, data: true }),
    fournisseur, cle: 'mesure-sans-cle', modele: 'gemini-2.5-flash', cache,
  };
  const fetcher = async (_url, init) => {
    const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(o) { this.corps = o; return this; } };
    await S.routeIaEnLigne({ headers: {} }, res, JSON.parse(init.body), deps);
    return { ok: res.code < 400, status: res.code, json: async () => res.corps };
  };
  // L'arbre des catégories du banc (genre > famille > …), forme src/publier/arbres.js.
  const arbre = (() => { let id = 1; const racines = [];
    for (const ch of cas.annonces.feuilles) { let l = racines; for (const t of ch.split(' > ')) { let n = l.find((x) => x.t === t); if (!n) { n = { id: id++, t }; l.push(n); } if (!n.e) n.e = []; l = n.e; } }
    const nettoie = (l) => l.forEach((n) => { if (n.e && !n.e.length) delete n.e; else if (n.e) nettoie(n.e); }); nettoie(racines);
    return { racines }; })();

  async function unePasse() {
    for (const c of cas.annonces.cas) {
      casCourant = c.id;
      const images = c.photos.map((_, k) => photo(c.id, k + 1));
      await annonceEnLigneIci({ images, texte: c.texte, numero: c.numero, feuilles: cas.annonces.feuilles.map((chemin) => ({ chemin })), marquesSiennes: c.marquesSiennes || [], fetcher, entetes: {} }).catch(() => null);
      const api = apiEnLigne({ sorte: 'categorie', article: identiteArticle({ numero: c.numero }), fetcher, entetes: {} });
      await proposerCategorie({ site: 'vinted', arbre, article: { titre: c.texte, description: c.texte }, api, image: true, images: [images[0]] }).catch(() => null);
    }
    for (const c of cas.messages.cas) {
      casCourant = c.id;
      const chromeAbsente = { etatModele: async () => 'absente', ouvrirSession: async () => null, demanderJSON: async () => null, fermerSession: () => {} };
      await proposerReponse({ mode: 'auto', conv: String(100000 + Number(c.id.replace(/\D/g, ''))), messages: c.messages, article: c.article, pseudo: c.pseudo, enLigne: true,
        plancherC: plancherDe({ min: c.min }), reglage: raReglage({ actif: true, profil: c.profil, langueAcheteur: true }), langueUi: cas.messages.vendeur.langueUi,
        ia: chromeAbsente, iaEnLigne: { actif: true, entetes: {}, fetcher } }).catch(() => null);
    }
    for (const c of cas.emails.cas) {
      casCourant = c.id;
      await lireParIa({ owner: ownerDe(c.id), from: c.from, subject: c.subject, texte: c.texte, connus: {}, recuLe: cas.emails.recuLe }, {
        allumee: true, choixVendeur: async () => true, cle: 'mesure-sans-cle', palier: 'payant', modele: 'gemini-2.5-flash', fournisseur, cache, verdictsBanc: async () => ({ 'gemini-2.5-flash': verdict }),
        lireAbonnement: async () => ({ plan: 'pro', statut: 'active', fin_periode: FIN }), prendrePlafond: async () => ({ ok: true }), lireGabarit: async () => null,
        consigner: async () => {}, maintenant: () => Date.parse(cas.emails.recuLe) }).catch(() => null);
    }
  }
  passe = 1; await unePasse();
  passe = 2; await unePasse();

  // ── Le relevé, par usage ──
  const usageDe = (x) => {
    const p = (x.corps.generationConfig && x.corps.generationConfig.responseJsonSchema && x.corps.generationConfig.responseJsonSchema.properties) || {};
    if ('choix' in p) return 'choix (catégorie, état…)';
    if ('titre' in p) return 'annonce';
    if ('code' in p || 'suivi' in p) return 'e-mail (secours)';
    if ('texte' in p) return 'réponse acheteur';
    if ('montant' in p) return 'montant lu';
    return 'annonce (2e requête)';
  };
  const mesure = (x) => {
    const sys = x.corps.systemInstruction ? x.corps.systemInstruction.parts.map((p) => p.text || '').join('') : '';
    const parts = x.corps.contents[0].parts;
    const texte = parts.map((p) => p.text || '').join('');
    const images = parts.filter((p) => p.inline_data).length;
    const schema = x.corps.generationConfig.responseJsonSchema ? JSON.stringify(x.corps.generationConfig.responseJsonSchema) : '';
    const e = { consigne: jet(sys), donnees: jet(texte), schema: jet(schema), images: images * JETONS_IMAGE };
    const entree = e.consigne + e.donnees + e.schema + e.images, sortie = jet(x.sortie);
    const t = M.TARIFS[x.modele] || M.TARIFS['gemini-2.5-flash'];
    return { ...e, entree, sortie, plafondSortie: x.corps.generationConfig.maxOutputTokens, modele: x.modele,
      coutMicro: entree * t.entree + sortie * t.sortie, reserveSortieMicro: x.corps.generationConfig.maxOutputTokens * t.sortie };
  };
  const parUsage = {};
  for (const x of releves) {
    const u = usageDe(x), m = mesure(x);
    const g = parUsage[u] || (parUsage[u] = { appels1: 0, appels2: 0, consigne: 0, donnees: 0, schema: 0, images: 0, entree: 0, sortie: 0, plafondSortie: 0, coutMicro1: 0, coutMicro2: 0, reserveSortieMicro: 0, modeles: {} });
    if (x.passe === 1) {
      g.appels1++; for (const k of ['consigne', 'donnees', 'schema', 'images', 'entree', 'sortie', 'plafondSortie', 'reserveSortieMicro']) g[k] += m[k];
      g.coutMicro1 += m.coutMicro; g.modeles[m.modele] = (g.modeles[m.modele] || 0) + 1;
    } else { g.appels2++; g.coutMicro2 += m.coutMicro; }
  }
  const sortie = {};
  for (const [u, g] of Object.entries(parUsage)) {
    const n = g.appels1 || 1;
    sortie[u] = { appels: g.appels1, appelsRepetes: g.appels2, modeles: g.modeles,
      entreeMoy: Math.round(g.entree / n), dont: { consigne: Math.round(g.consigne / n), donnees: Math.round(g.donnees / n), schema: Math.round(g.schema / n), images: Math.round(g.images / n) },
      sortieMoy: Math.round(g.sortie / n), plafondSortieMoy: Math.round(g.plafondSortie / n),
      coutParAppelMicro: Math.round(g.coutMicro1 / n), coutRepeteMicro: Math.round(g.coutMicro2), coutPasse1Micro: Math.round(g.coutMicro1), reserveSortieMoyMicro: Math.round(g.reserveSortieMicro / n) };
  }
  const total = (k) => Object.values(sortie).reduce((s, x) => s + x[k], 0);
  const resume = { appels: total('appels'), appelsRepetes: total('appelsRepetes'), coutPasse1Micro: total('coutPasse1Micro'), coutRepeteMicro: total('coutRepeteMicro') };
  if (JSON_SEUL) { process.stdout.write(JSON.stringify({ usages: sortie, resume }, null, 1) + '\n'); return; }
  const $ = (micro) => (micro / 1e6).toFixed(5).replace('.', ',') + ' $';
  console.log('Usage                      | appels | modèle(s)                     | entrée moy. (consigne/données/schéma/photos) | sortie moy. | plafond sortie | coût/appel | 2e passe identique');
  for (const [u, x] of Object.entries(sortie)) {
    console.log(`${u.padEnd(26)} | ${String(x.appels).padStart(6)} | ${Object.entries(x.modeles).map(([m, k]) => `${m}×${k}`).join(' ').padEnd(29)} | ${String(x.entreeMoy).padStart(5)} (${x.dont.consigne}/${x.dont.donnees}/${x.dont.schema}/${x.dont.images})`.padEnd(108)
      + ` | ${String(x.sortieMoy).padStart(11)} | ${String(x.plafondSortieMoy).padStart(14)} | ${$(x.coutParAppelMicro)} | ${x.appelsRepetes} appel(s), ${$(x.coutRepeteMicro)}`);
  }
  console.log(`\nPasse 1 : ${resume.appels} appels, ${$(resume.coutPasse1Micro)} · 2e passe identique : ${resume.appelsRepetes} appels, ${$(resume.coutRepeteMicro)}`);
  console.log('Jetons ESTIMÉS (texte ÷ 4, 258 par photo) ; cas INVENTÉS du banc ; réponses enregistrées (aucun appel réel).');
})().catch((e) => { console.error('mesure-ia-jetons : panne —', e && e.stack); process.exit(1); });
