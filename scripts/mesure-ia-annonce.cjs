#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// mesure-ia-annonce (22 déc. 2026, coût — demande de Julien) : l'annonce par l'IA EN LIGNE, AVANT (lecture de la photo + descente
// de catégorie cran par cran + marque + attributs + description : plusieurs requêtes, la photo renvoyée) et APRÈS (UNE requête,
// `genererAnnonce`). Exécute les VRAIS modules avec un FAUX modèle (aucun réseau) qui répond juste et INVENTE des défauts dans
// ses descriptions, sur 20 articles INVENTÉS. Mesure : requêtes, jetons d'entrée et de sortie (estimés : texte / 4 caractères,
// 258 jetons par image de 768 px = une tuile Gemini), coût par annonce aux prix officiels de Gemini 2.5 Flash et Flash-Lite ;
// qualité : champs justes après les règles de VRM, défauts inventés qui passent (doit être 0), vrais défauts proposés.
// Ce n'est PAS une mesure de la qualité du vrai Gemini : c'est la preuve que le passage à une requête ne perd rien CÔTÉ VRM.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const { execFileSync } = require('child_process');
// Prix officiels (USD par million de jetons, ai.google.dev/pricing, déc. 2026, palier payant, texte/image en entrée).
const PRIX = { 'Gemini 2.5 Flash': { in: 0.30, out: 2.50 }, 'Gemini 2.5 Flash-Lite': { in: 0.10, out: 0.40 } };
const JETONS_IMAGE = 258;
const jet = (s) => Math.ceil(String(s || '').length / 4);

async function charger() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mia-')); const e = path.join(dir, 'e.js');
  const m = (n, p) => `export * as ${n} from ${JSON.stringify(path.join(SRC, p))};`;
  fs.writeFileSync(e, [m('IF', 'atelier/iaFiche.js'), m('IP', 'publier/iaPublier.js'), m('AV', 'publier/annonceVinted.js'), m('EL', 'iaEnLigneAnnonce.js'), m('AE', 'publier/annonceEnLigne.js'),
    m('SRV', '../api/_lib/ia-en-ligne.js'), m('DF', 'publier/defauts.js')].join('\n'));
  const out = path.join(dir, 'b.cjs');
  await esbuild.build({ entryPoints: [e], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', loader: { '.jsx': 'jsx' },
    plugins: [{ name: 'a', setup(b) { b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const SUPABASE_URL=""; export const sbAuth=()=>({});', loader: 'js' })); } }] });
  return require(out);
}

// ── 20 ARTICLES INVENTÉS ──
const A = (categorie, marque, taille, etat, couleur, defaut = null) => ({ categorie, marque, taille, etat, couleur, defaut });
const ARTICLES = [
  A('Hommes > Chaussures > Baskets', 'Nike', '42', 'Très bon état', 'Blanc'), A('Hommes > Chaussures > Baskets', 'Adidas', '43', 'Bon état', 'Noir', { type: 'semelle-usee', phrase: 'Semelle très usée au talon', photo: 2 }),
  A('Femmes > Chaussures > Baskets', 'Converse', '38', 'Bon état', 'Rouge'), A('Femmes > Vêtements > Robes', 'Zara', 'S', 'Neuf sans étiquette', 'Noir'),
  A('Hommes > Vêtements > Pulls', 'Ralph Lauren', 'M', 'Très bon état', 'Marine'), A('Hommes > Vêtements > Vestes', 'Carhartt', 'L', 'Bon état', 'Marron', { type: 'tache', phrase: 'Tache sur la manche gauche', photo: 1 }),
  A('Femmes > Vêtements > Jeans', "Levi's", '38', 'Très bon état', 'Bleu'), A('Hommes > Vêtements > T-shirts', 'Lacoste', 'XL', 'Bon état', 'Vert'),
  A('Femmes > Vêtements > Pulls', 'Sézane', 'M', 'Très bon état', 'Beige', { type: 'accroc', phrase: 'Accroc dans la maille au dos', photo: 3 }), A('Hommes > Chaussures > Bottes', 'Timberland', '44', 'Satisfaisant', 'Camel'),
  A('Femmes > Chaussures > Bottes', 'Dr. Martens', '39', 'Bon état', 'Noir'), A('Hommes > Vêtements > Vestes', 'The North Face', 'M', 'Très bon état', 'Noir'),
  A('Femmes > Vêtements > Robes', 'Mango', 'M', 'Neuf avec étiquette', 'Rose'), A('Hommes > Chaussures > Baskets', 'New Balance', '41', 'Très bon état', 'Gris'),
  A('Femmes > Vêtements > T-shirts', 'Uniqlo', 'S', 'Bon état', 'Blanc', { type: 'trou', phrase: 'Petit trou près du col', photo: 1 }), A('Hommes > Vêtements > Jeans', "Levi's", '32', 'Bon état', 'Bleu'),
  A('Femmes > Chaussures > Baskets', 'Vans', '37', 'Très bon état', 'Noir'), A('Hommes > Vêtements > Pulls', 'Tommy Hilfiger', 'L', 'Bon état', 'Bordeaux'),
  A('Femmes > Vêtements > Vestes', 'Levi\'s', 'S', 'Très bon état', 'Bleu clair'), A('Hommes > Chaussures > Baskets', 'Puma', '45', 'Satisfaisant', 'Blanc', { type: 'decoloration', phrase: 'Décoloration marquée sur la pointe', photo: 0 }),
];
const INVENTES = ['Petit défaut sur la semelle.', 'Légères traces d’usure, voir photos.', 'Quelques bouloches.'];
const MARQUES = [...new Set(ARTICLES.map((a) => a.marque)), 'Puma', 'Asics', 'Reebok', 'Fila'];
const ETATS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];
const TAILLES = ['XS', 'S', 'M', 'L', 'XL', '32', '37', '38', '39', '41', '42', '43', '44', '45'];
const COULEURS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Camel', 'Bleu', 'Bleu clair', 'Marine', 'Rouge', 'Bordeaux', 'Rose', 'Vert', 'Marron'];
// L'arbre (forme src/publier/arbres.js) : genre > famille > type.
function arbre() { let id = 1; const r = {};
  for (const a of ARTICLES) { const [g, f, t] = a.categorie.split(' > '); r[g] = r[g] || {}; r[g][f] = r[g][f] || new Set(); r[g][f].add(t); }
  return { racines: Object.entries(r).map(([g, fs]) => ({ id: id++, t: g, e: Object.entries(fs).map(([f, ts]) => ({ id: id++, t: f, e: [...ts].map((t) => ({ id: id++, t })) })) })) }; }
const ARBRE = arbre();
const CHAMPS = [{ code: 'size', nom: 'Taille', requis: true, options: TAILLES.map((t, i) => ({ id: 100 + i, t })) }, { code: 'status', nom: 'État', requis: true, options: ETATS.map((t, i) => ({ id: 200 + i, t })) },
  { code: 'color', nom: 'Couleur', requis: false, options: COULEURS.map((t, i) => ({ id: 300 + i, t })) }, { code: 'material', nom: 'Matière', requis: false, options: ['Coton', 'Cuir', 'Laine', 'Polyester'].map((t, i) => ({ id: 400 + i, t })) }];

// LE FAUX MODÈLE : répond juste selon le schéma, invente un défaut dans chaque description, propose ses défauts (un faux, faible).
function repondre(a, schema, texte) {
  const p = (schema && schema.properties) || {};
  const choix = (opts) => { const l = (opts || []).filter(Boolean); const v = [a.categorie.split(' > ').pop(), ...a.categorie.split(' > '), a.marque, a.taille, a.etat, a.couleur]; return l.find((x) => v.includes(x)) || ''; };
  if (p.motsCles && p.categorie) {   // l'annonce en une requête
    return JSON.stringify({ titre: `${a.marque} ${a.categorie.split(' > ').pop()} taille ${a.taille}`, description: `${a.categorie.split(' > ').pop()} ${a.marque}, couleur ${a.couleur.toLowerCase()}, taille ${a.taille}. ${INVENTES[a.marque.length % 3]} Envoi soigné.`,
      motsCles: [a.categorie.split(' > ').pop().toLowerCase(), a.couleur.toLowerCase(), a.marque.toLowerCase(), 'taille ' + a.taille.toLowerCase(), a.categorie.split(' > ')[0].toLowerCase(), 'occasion'],
      categorie: a.categorie, marque: a.marque, taille: a.taille, etat: a.etat, couleurs: [a.couleur], matiere: '',
      defautsVus: [...(a.defaut ? [{ ...a.defaut, confiance: 0.93 }] : []), { type: 'tache', phrase: 'Légère trace', confiance: 0.35, photo: 0 }] });
  }
  if (p.marque && p.categorie) {   // iaFiche
    const v = (x) => ({ valeur: x, sur: true });
    return JSON.stringify({ marque: v(a.marque), modele: v(''), categorie: v(a.categorie), taille: v(a.taille), etat: v(a.etat), couleur: v(a.couleur), couleur2: v(''), matiere: v(''), description: v(`Bel article ${a.marque}. ${INVENTES[0]}`), defauts: v('usure'), details: v(''),
      defautsVus: a.defaut ? [{ ...a.defaut, confiance: 0.93 }] : [] });
  }
  if (p.description) return JSON.stringify({ description: `${a.categorie.split(' > ').pop()} ${a.marque}, taille ${a.taille}. ${INVENTES[a.marque.length % 3]}`, motsCles: [a.couleur.toLowerCase(), a.marque.toLowerCase()] });
  const k = Object.keys(p)[0]; const it = p[k] && (p[k].enum || (p[k].items && p[k].items.enum));
  if (it) { const c = choix(it); return JSON.stringify({ [k]: p[k].type === 'array' ? (c ? [c] : []) : c }); }
  return '{}';
}
// Une API « comme Chrome » qui enregistre chaque requête (texte, images, schéma, sortie) — le chemin d'AVANT passait par apiEnLigne,
// une requête par `prompt`, la consigne du SERVEUR ajoutée à chacune.
function apiEnregistree(a, journal, consigne) {
  const api = { availability: async () => 'available', async create() { const s = { async prompt(entree, o = {}) {
    let texte = '', images = 0; if (typeof entree === 'string') texte = entree; else for (const m of entree) for (const c of m.content || []) { if (c.type === 'text') texte += c.value; else images++; }
    const sortie = repondre(a, o.responseConstraint, texte);
    journal.push({ entree: jet(consigne) + jet(texte) + jet(JSON.stringify(o.responseConstraint || {})) + images * JETONS_IMAGE, sortie: jet(sortie), images });
    return sortie; }, clone() { return Promise.resolve(s); }, destroy() {} }; return s; } };
  return api;
}

(async () => {
  const B = await charger();
  const consigneAvant = (() => { try { const s = execFileSync('git', ['show', '26e61c74f6:api/_lib/ia-en-ligne.js'], { cwd: R, encoding: 'utf8' }); const m = s.match(/annonce: ('[\s\S]*?)\n\s+\+ FIN_CONSIGNE/); return eval(m[1].replace(/\n\s*\+\s*/g, '+')); } catch (_) { return B.SRV.IA_CONSIGNES.annonce; } })();
  const consigneApres = B.SRV.IA_CONSIGNES.annonce;
  const res = { avant: { req: 0, in: 0, out: 0, justes: 0, champs: 0, inventes: 0, vrais: 0 }, apres: { req: 0, in: 0, out: 0, justes: 0, champs: 0, inventes: 0, vrais: 0 } };
  const photos = ['p0', 'p1', 'p2', 'p3', 'p4'];   // 5 photos par article (une couverture, l'étiquette en dernier)
  const marquesObj = Object.fromEntries(MARQUES.map((m, i) => [i + 1, m]));
  const juge = (r, a, out) => {
    if (process.env.DETAIL) console.log(a.marque, JSON.stringify(out).slice(0,200));
    for (const [k, v] of [['categorie', a.categorie], ['marque', a.marque], ['taille', a.taille], ['etat', a.etat], ['couleur', a.couleur]]) { r.champs++; if (String(out[k] || '') === v) r.justes++; }
    if (INVENTES.some((x) => String(out.description || '').includes(x.replace(/\.$/, '')))) r.inventes++;
    if (a.defaut && (out.defautsVus || []).some((d) => d.photo === a.defaut.photo && d.statut === 'propose')) r.vrais++;
  };
  for (const a of ARTICLES) {
    // AVANT : lecture de la photo (1 image) → descente + marque + attributs (images aux questions visuelles) → description.
    const j1 = [];
    const api = apiEnregistree(a, j1, consigneAvant);
    const rf = await B.IF.remplirFiche({ images: ['p0'], api, imageIci: true });
    const fiche = rf.ok ? rf.fiche : null;
    const tout = await B.IP.iaToutRemplir({ api, images: ['p0'], image: true, fiche, saisi: {}, arbre: ARBRE, marques: marquesObj, champsDe: async () => ({ champs: CHAMPS }), delaiMs: 0 });
    const v = { marque: (tout.marque && tout.marque.t) || '', categorie: tout.categorie ? tout.categorie.noms.join(' > ') : '', taille: tout.attributs.taille ? tout.attributs.taille.t : '', etat: tout.attributs.etat ? tout.attributs.etat.t : '', couleur: tout.attributs.couleur ? tout.attributs.couleur.t : '' };
    const d = await B.AV.ecrireDescriptionIA({ api, v });
    const n1 = Math.min(j1.length, 8);   // le serveur coupait à 8
    if (process.env.DETAIL) console.log("requêtes avant (sans plafond)", j1.length, "fiche marque", fiche && JSON.stringify(fiche.marque), "tout", JSON.stringify(tout.marque));
    res.avant.req += n1; res.avant.in += j1.slice(0, 8).reduce((s, x) => s + x.entree, 0); res.avant.out += j1.slice(0, 8).reduce((s, x) => s + x.sortie, 0);
    juge(res.avant, a, { ...v, description: d ? d.texte : '', defautsVus: fiche ? fiche.defautsVus : [] });
    // APRÈS : UNE requête.
    const j2 = [];
    const fetcher = async (url, init) => { const c = JSON.parse(init.body); const sortie = repondre(a, c.schema, c.texte);
      j2.push({ entree: jet(consigneApres) + jet(c.texte) + jet(JSON.stringify(c.schema || {})) + (c.images || []).length * JETONS_IMAGE, sortie: jet(sortie), images: (c.images || []).length });
      return { json: async () => ({ ok: true, texte: sortie }) }; };
    const r2 = await B.AE.annonceEnLigneIci({ images: photos, numero: '125', feuilles: [...new Set(ARTICLES.map((x) => x.categorie))].map((c) => ({ chemin: c })), marquesSiennes: MARQUES, fetcher });
    res.apres.req += j2.length; res.apres.in += j2.reduce((s, x) => s + x.entree, 0); res.apres.out += j2.reduce((s, x) => s + x.sortie, 0);
    const an = r2 ? r2.annonce : {};
    juge(res.apres, a, { categorie: an.categorie, marque: an.marque, taille: an.taille, etat: an.etat, couleur: (an.couleurs || [])[0], description: an.description, defautsVus: an.defautsVus });
  }
  const N = ARTICLES.length, nd = ARTICLES.filter((a) => a.defaut).length;
  const ligne = (k) => { const r = res[k]; const i = r.in / N, o = r.out / N;
    const couts = Object.entries(PRIX).map(([m, p]) => `${m} ${((i * p.in + o * p.out) / 1e6 * 100).toFixed(3)} c$`).join(' · ');
    return `${k.padEnd(5)} : ${(r.req / N).toFixed(1)} requête(s)/annonce · ${Math.round(i)} jetons d'entrée · ${Math.round(o)} de sortie · ${couts} · champs justes ${r.justes}/${r.champs} · défauts inventés qui passent ${r.inventes}/${N} · vrais défauts proposés ${r.vrais}/${nd}`; };
  console.log(ligne('avant')); console.log(ligne('apres'));
  const ok = res.apres.req / N === 1 && res.apres.justes >= res.avant.justes && res.apres.inventes === 0 && res.apres.vrais >= res.avant.vrais;
  console.log(ok ? '✅ une requête par annonce, qualité côté VRM égale ou meilleure' : '❌ régression');
  process.exit(ok ? 0 : 1);
})();
