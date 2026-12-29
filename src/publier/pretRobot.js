// ════════════════════════════════════════════════════════════════════════════
//  PRÉPARER À L'AVANCE, PUBLIER QUAND LE ROBOT DEMANDE (15 déc. 2026, ext. 5.666.0 — `publierpret`)
// ════════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : « On doit pouvoir mettre en ligne un article qu'on a juste pris en photo et que VRM m'a attribué un
// numéro. On doit pouvoir sélectionner la catégorie, le prix, absolument tout dans l'extension et dans VRM. Comme ça […] on
// peut préparer ça à l'avance. Dès qu'on allume l'extension, le robot demande pour publier et on publie. »
//
// RÈGLE PURE, une seule : l'app l'importe, l'extension en porte la copie empaquetée (scripts/recopier-gardes-extension.cjs,
// bloc <gardes-app> — jamais réécrite à la main).
//
// 1. UNE FICHE, PAS DEUX. La fiche d'un article « En attente » vit dans `vrm_fiches_neuves` (ligne `main`, que l'extension
//    n'écrit JAMAIS, §5). Ce que le panneau de l'extension change entre dans la ligne dédiée `vrm_fiches_modifs`
//    (comparer-et-échanger) : champ par champ, avec SON heure (`t`). La fiche VUE partout — app, panneau, dépôt de
//    l'extension — est `prFicheEffective(fiche, entrée)` : pour chaque champ, la valeur la plus RÉCENTE gagne (heure de la
//    modif du panneau contre `fiche.majChamps[champ]`, posée par l'app à chaque saisie). L'app replie ensuite l'entrée dans
//    la fiche (`prReplie`) puis la retire de la ligne : même résultat avant et après le repli, jamais deux vérités.
// 2. LE ROBOT DEMANDE. Une tâche de la file `vrm_aussi_file` enregistrée « pour plus tard » (extension éteinte) porte
//    `attendre: true` : l'extension ne la prend PAS tant que lui n'a pas dit « Publier » au robot (`confirme`, son heure).
//    `prPretsPour` : les tâches qui attendent SON accord pour CE site et CE compte (celui de l'onglet ; une tâche sans compte
//    vaut pour le compte ouvert). `prConfirmer` ne touche QUE celles-là (identité : la clé site:N° et le compte).
// 3. LA SÉRIE. Après « Publier », la série dit où elle en est (`prSerie`) : en ligne (identifiant rendu par le site), en
//    cours, en attente, arrêtée (avec SA raison) — jamais « en ligne » sans l'identifiant.

import { grilleEtat, manquesDepot } from '../depot/regles.js';

const PR_ID = 'vrm_fiches_modifs';
const PR_CHAMPS = ['titre', 'description', 'categorie', 'marque', 'modele', 'taille', 'etat', 'couleurs', 'matieres', 'colis', 'prix', 'min'];
const PR_COLIS = ['petit', 'moyen', 'grand'];
const PR_MAX_FICHES = 300;
const s = (v) => String(v == null ? '' : v).trim();

// Une valeur saisie ⇒ sa forme rangée, ou null (refusée : forme fausse). `''` efface (texte), `null` efface (prix).
function prValeur(k, v) {
  if (!PR_CHAMPS.includes(k)) return null;
  const max = { titre: 200, description: 5000, categorie: 300, marque: 60, modele: 80, taille: 30, etat: 40 }[k];
  if (max) { if (typeof v !== 'string' && typeof v !== 'number') return null; const t = k === 'description' ? String(v).replace(/\r/g, '').slice(0, max) : s(v).replace(/\s+/g, ' ').slice(0, max); return { v: t }; }
  if (k === 'couleurs' || k === 'matieres') {
    const l = (Array.isArray(v) ? v : [v]).map((x) => s(x).slice(0, 30)).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, k === 'couleurs' ? 2 : 1);
    return { v: l };
  }
  if (k === 'colis') { const c = s(v); return c === '' || PR_COLIS.includes(c) ? { v: c } : null; }
  if (k === 'prix' || k === 'min') {
    if (v == null || s(v) === '') return { v: k === 'min' ? '' : null };
    const n = Number(s(v).replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0 || n >= 100000) return null;
    const r = Math.round(n * 100) / 100;
    return { v: k === 'min' ? String(r) : r };   // le prix mini se range en texte « 45.5 » (la forme de `ecritureMini`)
  }
  return null;
}

// La ligne dédiée, toujours complète (forme fausse ⇒ ignorée).
function prLigne(d) {
  const o = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const src = o.fiches && typeof o.fiches === 'object' && !Array.isArray(o.fiches) ? o.fiches : {};
  const fiches = {};
  for (const [id, e] of Object.entries(src).slice(0, PR_MAX_FICHES)) {
    if (!/^[\w-]{1,40}$/.test(id) || !e || typeof e !== 'object') continue;
    const x = {};
    for (const k of PR_CHAMPS) { const c = e[k]; if (c && typeof c === 'object' && Number(c.t) > 0 && prValeur(k, c.v)) x[k] = { v: prValeur(k, c.v).v, t: Number(c.t) }; }
    if (Object.keys(x).length) fiches[id] = x;
  }
  return { v: 1, fiches };
}

// SA saisie dans le panneau : chaque champ validé, daté. Un champ refusé ⇒ RIEN n'est écrit (code 'champ').
function prModifier(ligne, ficheId, champs, maintenant) {
  if (!/^[\w-]{1,40}$/.test(s(ficheId))) return { ok: false, code: 'fiche' };
  const c = champs && typeof champs === 'object' && !Array.isArray(champs) ? champs : {};
  const ks = Object.keys(c);
  if (!ks.length) return { ok: false, code: 'vide' };
  const t = Number(maintenant) || 0;
  if (!(t > 0)) return { ok: false, code: 'heure' };
  const L = prLigne(ligne);
  const e = Object.assign({}, L.fiches[s(ficheId)] || {});
  for (const k of ks) { const x = prValeur(k, c[k]); if (!x) return { ok: false, code: 'champ', champ: k }; e[k] = { v: x.v, t }; }
  L.fiches[s(ficheId)] = e;
  return { ok: true, ligne: L };
}

const heureChamp = (f, k) => { const m = f && f.majChamps && typeof f.majChamps === 'object' ? Number(f.majChamps[k]) : 0; return Number.isFinite(m) ? m : 0; };

// LA fiche vue partout : la fiche de l'app, et chaque champ du panneau PLUS RÉCENT que la dernière saisie de l'app.
function prFicheEffective(fiche, entree) {
  if (!fiche || typeof fiche !== 'object') return fiche;
  return prAvecDescriptionType(prFusion(fiche, entree));
}
function prFusion(fiche, entree) {
  const e = entree && typeof entree === 'object' ? entree : null;
  if (!e) return fiche;
  let f = null;
  for (const k of PR_CHAMPS) {
    const c = e[k];
    if (!c || !(Number(c.t) > heureChamp(fiche, k))) continue;
    const x = prValeur(k, c.v); if (!x) continue;
    if (!f) f = Object.assign({}, fiche);
    f[k] = x.v;
    if (k === 'couleurs') { f.couleur = x.v[0] || ''; if ('couleur2' in f || x.v[1]) f.couleur2 = x.v[1] || ''; }
    if (k === 'min') f.minAt = new Date(Number(c.t)).toISOString();
  }
  return f || fiche;
}
// Toutes les fiches (`vrm_fiches_neuves`) vues à travers la ligne. `ligne` absente ⇒ les fiches telles quelles.
function prEffectives(fiches, ligne) {
  const t = fiches && typeof fiches === 'object' ? fiches : {};
  const L = prLigne(ligne);
  const out = {};
  for (const [id, f] of Object.entries(t)) out[id] = prFicheEffective(f, L.fiches[id]);
  return out;
}
// LE REPLI (l'app) : ce qu'il faut écrire sur la fiche pour qu'elle DISE la même chose que la fiche effective, `majChamps`
// compris (l'heure du panneau devient celle du champ). `retirer` : les champs de l'entrée désormais portés par la fiche.
function prReplie(fiche, entree) {
  const eff = prFicheEffective(fiche, entree);
  const patch = {};
  const retirer = [];
  const maj = Object.assign({}, (fiche && fiche.majChamps) || {});
  for (const k of PR_CHAMPS) {
    const c = entree && entree[k];
    if (!c) continue;
    retirer.push(k);
    if (eff === fiche || !(Number(c.t) > heureChamp(fiche, k))) continue;   // plus ancienne que SA saisie dans l'app : perdue, dite par l'heure
    patch[k] = eff[k];
    if (k === 'couleurs') { patch.couleur = eff.couleur; if ('couleur2' in eff) patch.couleur2 = eff.couleur2; }
    if (k === 'min') patch.minAt = eff.minAt;
    maj[k] = Number(c.t);
  }
  if (Object.keys(patch).length) patch.majChamps = maj;
  return { patch, retirer };
}
// Retire de la ligne les champs repliés (seulement s'ils n'ont pas changé depuis : même heure).
function prRetirer(ligne, ficheId, entreeRepliee) {
  const L = prLigne(ligne);
  const e = Object.assign({}, L.fiches[ficheId] || {});
  for (const [k, c] of Object.entries(entreeRepliee || {})) if (e[k] && c && Number(e[k].t) === Number(c.t)) delete e[k];
  if (Object.keys(e).length) L.fiches[ficheId] = e; else delete L.fiches[ficheId];
  return L;
}

// ── LE ROBOT DEMANDE ────────────────────────────────────────────────────────────────────────────────────────────────
// Une tâche enregistrée « pour plus tard » qui attend SON « Publier » au robot.
// (22 déc., publication-programmee) Une tâche PROGRAMMÉE (`prog`) attend SON heure, pas l'accord du robot : jamais demandée ici.
// (27 déc., publications) EN PAUSE (SON toucher) : ni demandée, ni prise.
const prAttend = (j) => !!(j && j.etat === 'attente' && j.attendre === true && j.pause !== true && !j.prog && !(Number(j.confirme) > 0));
const compteDe = (v) => s(v).replace(/^lbc-account:/i, '');
// (27 déc., publications — Julien : « il ne faut pas que ça parte sur le compte connecté dans le navigateur ») Une tâche Vinted sans
// compte n'est proposée à AUCUN compte ouvert : il choisit d'abord. Leboncoin et Vestiaire gardent leur règle (un seul compte ouvert).
const pourCompte = (j, compte) => (s(j.compte) ? !!s(compte) && compteDe(j.compte) === compteDe(compte) : j.site !== 'vinted');
// Les tâches prêtes à publier qui attendent SON accord sur CE site, pour CE compte (le plus ancien d'abord).
function prPretsPour(jobs, site, compte) {
  const J = jobs && typeof jobs === 'object' ? jobs : {};
  return Object.entries(J).filter(([, j]) => j && j.site === site && prAttend(j) && pourCompte(j, compte))
    .sort((a, b) => Number(a[1].at || 0) - Number(b[1].at || 0)).map(([cle, job]) => ({ cle, job }));
}
// SON « Publier » au robot : seules les tâches nommées ET encore en attente de son accord pour ce site et ce compte.
// Le compte est posé sur la tâche (elle partira au nom de CE compte, jamais d'un autre ouvert plus tard).
function prConfirmer(jobs, cles, maintenant, site, compte) {
  const J = Object.assign({}, jobs && typeof jobs === 'object' ? jobs : {});
  const t = Number(maintenant) || 0;
  if (!(t > 0) || !s(compte)) return { ok: false, code: 'compte', n: 0 };
  const voulues = new Set((Array.isArray(cles) ? cles : []).map(s));
  let n = 0;
  for (const { cle, job } of prPretsPour(J, site, compte)) {
    if (!voulues.has(cle)) continue;
    J[cle] = Object.assign({}, job, { confirme: t, confirmePar: 'robot', compte: s(job.compte) || s(compte), maj: t });
    n++;
  }
  return n ? { ok: true, jobs: J, n } : { ok: false, code: 'rien', n: 0 };
}
// Où en est la série (les clés confirmées ensemble) : en ligne · en cours · en attente · arrêtées (avec leur raison).
function prSerie(jobs, cles) {
  const J = jobs && typeof jobs === 'object' ? jobs : {};
  const l = (Array.isArray(cles) ? cles : []).map((c) => ({ cle: s(c), j: J[s(c)] || null }));
  const r = { n: l.length, enLigne: [], enBrouillon: [], enCours: [], attente: [], arretes: [], fini: false };
  for (const { cle, j } of l) {
    const num = s(j && j.numero) || s(cle.split(':')[1]);
    if (!j) { r.arretes.push({ numero: num, code: 'absente', raison: '' }); continue; }
    if (j.etat === 'fait' && /^[\w-]{1,40}$/.test(s(j.id))) r.enLigne.push({ numero: num, lien: s(j.lien) });
    else if (j.etat === 'brouillon') r.enBrouillon.push({ numero: num, lien: s(j.lien), id: s(j.id) });
    else if (j.etat === 'en-cours') r.enCours.push({ numero: num });
    else if (j.etat === 'attente') r.attente.push({ numero: num, raison: s(j.raison) });
    else r.arretes.push({ numero: num, code: s(j.code) || s(j.etat), etat: s(j.etat), raison: s(j.raison) });
  }
  r.fini = r.n > 0 && !r.enCours.length && !r.attente.length;
  return r;
}


// ── 4. « FICHE PRÊTE À 100 % » (15 déc., choix de Julien) ─────────────────────────────────────────────────────────────
// Ce que le SITE exige vraiment pour publier (src/depot/regles.js `manquesDepot` : photos, catégorie, prix, taille si la
// catégorie en a une, état, marque, titre, description sans case vide, couleur, colis), rangé dans l'ordre où il le
// remplit : le PREMIER champ manquant est nommé (« Il manque : la taille »), les autres sous « Pourquoi ? ».
const PR_ORDRE = ['photos', 'categorie', 'prix', 'taille', 'etat', 'marque', 'titre', 'description', 'couleurs', 'colis'];
// `grille` : la grille de tailles servie par Vinted pour SA catégorie ({ options, sansTaille }) ou null (pas encore lue) ;
// `grille` dit laquelle (« sans » · « lue » · « pas-lue ») pour que l'écran nomme « la taille (liste de Vinted à lire) ».
function prEtat(fiche, nPhotos, grille = null) {
  const m = manquesDepot(fiche || {}, Number(nPhotos) || 0, 'publier', grille).manque;
  const manque = PR_ORDRE.filter((k) => m.includes(k)).concat(m.filter((k) => !PR_ORDRE.includes(k)));
  return { prete: !manque.length, manque, premier: manque[0] || '', grille: grilleEtat(grille) };
}
// Les photos rangées pour le dépôt (le nombre posé sur la fiche), la même lecture partout.
const prNPhotos = (f) => (f && f.depot && Array.isArray(f.depot.photos) ? f.depot.photos.length : 0);

// ── 5. TA DESCRIPTION TYPE (15 déc., choix de Julien) ─────────────────────────────────────────────────────────────────
// SON texte habituel, écrit une fois (`vrm_description_type`), avec des cases {marque} {modèle} {taille} {état} {N°}.
// Simple remplacement (aucune IA). Une case dont la valeur manque reste écrite (sans accent : « {etat} ») : la règle du
// dépôt la voit et la NOMME (« Il manque : la description ») — jamais une valeur inventée. {N°} : une seule fois (la
// suivante est ôtée : jamais deux N° dans une description, la règle `numerodescription` lit LE N° de la fin).
// La fiche garde le modèle et le dernier rendu (`descType`) : tant que la description EST ce rendu (il n'y a pas
// touché), elle suit les champs ; dès qu'il la retouche, elle est à lui et n'est plus jamais réécrite.
// Les cases s'écrivent dans SA langue aussi (15 déc. : « accepte aussi leur forme dans la langue de l'utilisateur ») :
// fr {marque} {modèle} {taille} {état} {N°} · en {brand} {model} {size} {condition} {No.} · es {marca} {modelo} {talla} {estado} {N.º}
// · it {marca} {modello} {taglia} {condizione} {N.} · de {Marke} {Modell} {Größe} {Zustand} {Nr.}.
const PR_CASES = { marque: 'marque', modele: 'modele', taille: 'taille', etat: 'etat', 'n°': 'numero', no: 'numero', num: 'numero',
  brand: 'marque', model: 'modele', size: 'taille', condition: 'etat', number: 'numero',
  marca: 'marque', modelo: 'modele', talla: 'taille', estado: 'etat', 'n.º': 'numero', 'n.o': 'numero',
  modello: 'modele', taglia: 'taille', condizione: 'etat', n: 'numero',
  marke: 'marque', modell: 'modele', 'große': 'taille', grosse: 'taille', zustand: 'etat', nr: 'numero' };
// (16 déc.) « No. », « Nr. », « N. » : lus sans leur point final (`sansPoint`). Écrits avec leur point, ces littéraux faisaient
// passer toutes les clés `nr.*` / `no.*` dans la part du démarrage (scripts/audit-francais-differe.cjs les lit comme un préfixe).
const sansAccent = (x) => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function prDescriptionType(modele, fiche) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  let n = 0;
  return String(modele == null ? '' : modele).replace(/\r/g, '').slice(0, 5000).replace(/\{\s*(N°|N\.º|N\.o|No\.|Nr\.|N\.|[A-Za-zÀ-ÿ_]{2,20})\s*\}/g, (tout, k0) => {
    const k = PR_CASES[k0 === 'N°' ? 'n°' : k0 === 'N.º' ? 'n.º' : sansAccent(k0).replace(/\.$/, '')];
    if (!k) return tout;
    if (k === 'numero') { n++; if (n > 1) return ''; return s(f.numero) || '{N°}'; }
    return s(f[k]) || `{${k}}`;   // vide : la case canonique (« {taille} »), que la règle du dépôt voit et nomme
  }).replace(/[ \t]+\n/g, '\n').trim();
}
function prAvecDescriptionType(fiche) {
  const f = fiche;
  const d = f && f.descType && typeof f.descType === 'object' && typeof f.descType.modele === 'string' ? f.descType : null;
  if (!d) return f;
  const actuelle = String(f.description == null ? '' : f.description);
  if (actuelle.trim() && actuelle !== d.rendu) return f;   // retouchée par lui : à lui
  const rendu = prDescriptionType(d.modele, f);
  if (rendu === actuelle && rendu === d.rendu) return f;
  return Object.assign({}, f, { description: rendu, descType: { modele: d.modele, rendu } });
}
// À la création d'un article : SA description type posée, seulement si la description est vide (jamais écrasée).
function prPoserDescriptionType(fiche, modele) {
  if (!fiche || typeof fiche !== 'object' || !s(modele) || s(fiche.description)) return fiche;
  return prAvecDescriptionType(Object.assign({}, fiche, { description: '', descType: { modele: String(modele).slice(0, 5000), rendu: '' } }));
}

// ── 6. LA SÉRIE AU HASARD, PAR PETITS GROUPES (15 déc., choix de Julien ; règle Discrétion du 12 nov.) ──────────────────
// Entre deux articles : 60 à 180 s au hasard, jamais deux fois le même délai dans une série ; après un petit groupe
// (3 à 5 articles, tiré), une pause plus longue (8 à 15 min). `alea()` ∈ [0, 1[ (Math.random dans l'extension).
function prProchainDelai(serie, alea = Math.random) {
  const S = serie && typeof serie === 'object' ? serie : {};
  const deja = new Set((Array.isArray(S.delais) ? S.delais : []).map(Number));
  const groupe = Number(S.groupe) >= 3 && Number(S.groupe) <= 5 ? Number(S.groupe) : 3 + Math.floor(alea() * 3);
  const faits = (Number(S.dansGroupe) || 0) + 1;
  const long = faits >= groupe;
  const [a, b] = long ? [480, 900] : [60, 180];
  let sec = a + Math.floor(alea() * (b - a + 1));
  for (let i = 0; deja.has(sec) && i < 400; i++) sec = sec >= b ? a : sec + 1;
  return { ms: sec * 1000, sec, long, delais: [...deja, sec].slice(-60), groupe: long ? 3 + Math.floor(alea() * 3) : groupe, dansGroupe: long ? 0 : faits };
}
// SON « Arrêter » : les articles de la série pas encore partis reviennent « en attente de son accord » (rien n'est annulé,
// rien ne part) ; ce qui est en cours finit (un dépôt n'est jamais coupé au milieu).
function prArreter(jobs, cles, maintenant) {
  const J = Object.assign({}, jobs && typeof jobs === 'object' ? jobs : {});
  let n = 0;
  for (const c of Array.isArray(cles) ? cles : []) {
    const j = J[s(c)];
    if (!j || j.etat !== 'attente' || !(Number(j.confirme) > 0)) continue;
    const x = Object.assign({}, j, { attendre: true, maj: Number(maintenant) || 0 }); delete x.confirme; delete x.confirmePar;
    J[s(c)] = x; n++;
  }
  return { jobs: J, n };
}

export { PR_ORDRE, prEtat, prNPhotos, prDescriptionType, prAvecDescriptionType, prPoserDescriptionType, prProchainDelai, prArreter, PR_ID, PR_CHAMPS, PR_COLIS, prValeur, prLigne, prModifier, prFicheEffective, prEffectives, prReplie, prRetirer, prAttend, prPretsPour, prConfirmer, prSerie };
