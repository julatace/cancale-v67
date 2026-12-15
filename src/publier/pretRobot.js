// ════════════════════════════════════════════════════════════════════════════
//  PRÉPARER À L'AVANCE, PUBLIER QUAND LE ROBOT DEMANDE (15 déc. 2026, ext. 5.656.0 — `publierpret`)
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
const prAttend = (j) => !!(j && j.etat === 'attente' && j.attendre === true && !(Number(j.confirme) > 0));
const compteDe = (v) => s(v).replace(/^lbc-account:/i, '');
const pourCompte = (j, compte) => !s(j.compte) || (!!s(compte) && compteDe(j.compte) === compteDe(compte));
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
  const r = { n: l.length, enLigne: [], enCours: [], attente: [], arretes: [], fini: false };
  for (const { cle, j } of l) {
    const num = s(j && j.numero) || s(cle.split(':')[1]);
    if (!j) { r.arretes.push({ numero: num, code: 'absente', raison: '' }); continue; }
    if (j.etat === 'fait' && /^[\w-]{1,40}$/.test(s(j.id))) r.enLigne.push({ numero: num, lien: s(j.lien) });
    else if (j.etat === 'en-cours') r.enCours.push({ numero: num });
    else if (j.etat === 'attente') r.attente.push({ numero: num, raison: s(j.raison) });
    else r.arretes.push({ numero: num, code: s(j.code) || s(j.etat), etat: s(j.etat), raison: s(j.raison) });
  }
  r.fini = r.n > 0 && !r.enCours.length && !r.attente.length;
  return r;
}

export { PR_ID, PR_CHAMPS, PR_COLIS, prValeur, prLigne, prModifier, prFicheEffective, prEffectives, prReplie, prRetirer, prAttend, prPretsPour, prConfirmer, prSerie };
