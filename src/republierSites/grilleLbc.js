// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER SUR LEBONCOIN, TOUTES LES CATÉGORIES — LA GRILLE LUE CHEZ LEBONCOIN (15 déc. 2026, ext. 5.662.0 `lbcgrille`)
// ════════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : « La republication sur Leboncoin avec toutes les catégories […] tout doit être absolument parfait. »
//
// Jusqu'ici la copie d'une annonce Leboncoin ne gardait que six critères (taille, marque, état, couleur, univers, type) :
// une console, un meuble, un vélo, un téléphone perdaient leurs critères à la republication, et le dépôt s'arrêtait
// APRÈS la suppression (« X : à choisir »).
//
// LA GRILLE N'EST JAMAIS DEVINÉE : c'est la configuration du dépôt que Leboncoin sert lui-même pour CETTE catégorie
// (`api.leboncoin.fr/api/adsubmit/dynamic-deposit/config?…&category={id}`, forme MESURÉE le 15 déc. dans
// `lbc_catalogue` : `definitions.items[]` → question, libellé du champ, `static_rules.mandatory`,
// `answer_modelization.representation.associated_key` = la clé de l'attribut de l'annonce, `multiple_answers.choices`
// = { label, identifier }). L'annonce d'origine porte ses attributs sous la MÊME clé (`attributes[].key`, `value` =
// l'identifiant, `value_label` = le libellé ; forme mesurée dans `lbc_recon`).
//
// La règle, AVANT toute suppression :
//   · chaque question de la grille reçoit l'option dont l'IDENTIFIANT est celui de l'annonce (sinon le libellé exact,
//     s'il n'y en a qu'un) ; SA réponse (donnée dans le panneau) gagne, à condition d'être une option de la grille ;
//   · une question OBLIGATOIRE sans option sûre ⇒ « à demander » (le panneau montre les options de Leboncoin) : rien
//     n'est supprimé tant qu'il n'a pas répondu ;
//   · une option qui n'existe pas dans la grille n'est jamais posée (jamais une option voisine).
// Le dépôt (lbc.js) pose chaque option sur le champ au libellé EXACT de la grille, et refuse de publier tant qu'une
// option de la copie n'est pas posée.
//
// L'espacement et l'ordre du lot (comme l'atelier de Vinted) : SON ordre (celui où il a coché), un espacement AU HASARD
// dans la plage qu'il choisit (jamais deux fois le même temps), 15 s au moins entre deux annonces.
//
// La fiche de la copie porte les MÊMES noms de champs que la fiche « En attente » (src/publier/pretRobot.js, chantier
// « Publier préparé » #2107 : titre, description, categorie, marque, taille, etat, couleurs, prix) + `attributs`
// (TOUS ceux du site, à ses libellés) : un seul modèle d'article.
//
// Texte identique dans vinted-sync-extension/background.js (bloc <repub-grille-lbc-regle>), comparé et EXÉCUTÉ des deux
// côtés par scripts/audit-lbc-grille.cjs.

// <repub-grille-lbc-regle> — LA MÊME RÈGLE DANS L'APP ET L'EXTENSION (15 déc., `lbcgrille`) ; ne pas réécrire à la main d'un côté.
const GRILLE_LBC_MAX_QUESTIONS = 40;
const GRILLE_LBC_MAX_CHOIX = 1500;
const GRILLE_LBC_CLE = /^[a-z][a-z0-9_]{0,59}$/;
const grilleTexte = (v, max) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return t && t.length <= max && !/[<>\u0000-\u001f]/.test(t) ? t : ''; };
// La configuration du dépôt (objet ou texte JSON) ⇒ { questions: [{ cle, libelle, obligatoire, choix: [{ id, label }] }] },
// ou null (forme inconnue : la grille n'est pas lue, rien ne sera supprimé sur elle).
function grilleDepotLbc(config) {
  let o = config;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch (_) { return null; } }
  const items = o && typeof o === 'object' && o.definitions && Array.isArray(o.definitions.items) ? o.definitions.items : null;
  if (!items) return null;
  const questions = [];
  for (const it of items.slice(0, 400)) {
    if (!it || typeof it !== 'object' || it.type !== 'ITEM_TYPE_QUESTION') continue;
    const am = it.answer_modelization && typeof it.answer_modelization === 'object' ? it.answer_modelization : {};
    const rep = am.representation && typeof am.representation === 'object' ? am.representation : {};
    if (rep.codec_type !== 'CODEC_TYPE_ATTRIBUTES') continue;              // titre, texte, prix, photos : la copie les porte
    const dec = it.decoration && typeof it.decoration === 'object' ? it.decoration : {};
    if (!/SELECT/.test(String(dec.visual_representation || ''))) continue; // un menu de Leboncoin ; caché, bascule, don : non
    const cle = String(rep.associated_key || '');
    const libelle = grilleTexte(dec.label, 80);
    const brut = am.multiple_answers && Array.isArray(am.multiple_answers.choices) ? am.multiple_answers.choices : null;
    if (!GRILLE_LBC_CLE.test(cle) || !libelle || !brut) continue;
    const choix = [];
    for (const c of brut.slice(0, GRILLE_LBC_MAX_CHOIX)) {
      const id = grilleTexte(c && c.identifier, 80), label = grilleTexte(c && c.label, 80);
      if (id && label && !choix.some((x) => x.id === id)) choix.push({ id, label });
    }
    if (!choix.length || questions.some((q) => q.cle === cle)) continue;
    questions.push({ cle, libelle, obligatoire: !!(it.static_rules && typeof it.static_rules === 'object' && it.static_rules.mandatory), choix });
    if (questions.length >= GRILLE_LBC_MAX_QUESTIONS) break;
  }
  return { questions };
}
// La grille + les attributs de l'annonce d'origine + SES réponses ({ [cle]: identifiant }) ⇒
//   { remplie: [{ cle, champ, option, id }], manque: [{ cle, libelle, obligatoire, choix, raison }] }.
// `manque` non vide ⇒ rien n'est supprimé (le panneau demande). Une réponse hors grille n'est jamais posée.
function remplirGrilleLbc(grille, attributs, reponses) {
  const qs = grille && Array.isArray(grille.questions) ? grille.questions : [];
  const attrs = (Array.isArray(attributs) ? attributs : []).filter((a) => a && typeof a === 'object' && GRILLE_LBC_CLE.test(String(a.key || '')));
  const rep = reponses && typeof reponses === 'object' && !Array.isArray(reponses) ? reponses : {};
  const remplie = [], manque = [];
  for (const q of qs) {
    let c = null, raison = '';
    if (Object.prototype.hasOwnProperty.call(rep, q.cle) && String(rep[q.cle] == null ? '' : rep[q.cle]) !== '') {
      c = q.choix.find((x) => x.id === String(rep[q.cle])) || null;
      if (!c) raison = 'reponse';                                            // une réponse qui n'est pas une option : refusée
    } else {
      const a = attrs.find((x) => String(x.key) === q.cle);
      if (a) {
        const parId = q.choix.find((x) => x.id === String(a.value == null ? '' : a.value));
        const lib = grilleTexte(a.value_label, 80);
        const parLib = lib ? q.choix.filter((x) => x.label === lib) : [];
        c = parId || (parLib.length === 1 ? parLib[0] : null);
        if (!c) raison = 'inconnue';                                         // la valeur de l'annonce n'est plus une option
      } else raison = 'absente';
    }
    if (c) remplie.push({ cle: q.cle, champ: q.libelle, option: c.label, id: c.id });
    else if (q.obligatoire || raison === 'reponse') manque.push({ cle: q.cle, libelle: q.libelle, obligatoire: !!q.obligatoire, choix: q.choix, raison });
  }
  return { remplie, manque };
}
// Les plages d'espacement proposées (secondes), toujours AU HASARD ; 15 s au moins (le plancher du fond).
const ESPACEMENT_LOT_LBC = { court: [15, 40], moyen: [60, 180], long: [300, 600] };
// n annonces ⇒ n-1 attentes (ms), au hasard dans la plage, jamais deux fois la même d'affilée. `hasard` : () => [0,1).
function espacementLotLbc(plage, n, hasard) {
  const p = ESPACEMENT_LOT_LBC[plage] || ESPACEMENT_LOT_LBC.court;
  const h = typeof hasard === 'function' ? hasard : Math.random;
  const out = [];
  for (let i = 0; i < Math.max(0, Number(n) - 1); i++) {
    let ms = 0;
    for (let k = 0; k < 6; k++) { ms = Math.round((p[0] + h() * (p[1] - p[0])) * 1000); if (!out.length || ms !== out[out.length - 1]) break; }
    if (out.length && ms === out[out.length - 1]) ms = ms + (ms + 1000 <= p[1] * 1000 ? 1000 : -1000);
    out.push(Math.min(p[1] * 1000, Math.max(p[0] * 1000, ms)));
  }
  return out;
}
// Où en est le lot : { total, faites, arretees, restantes: [ids jamais touchés], prochaineA } — `etat` = vrmLbcRepub.
function progressionLotLbc(lot, etat) {
  const ids = lot && Array.isArray(lot.ids) ? lot.ids.map(String) : [];
  const e = etat && typeof etat === 'object' ? etat : {};
  const depuis = Number(lot && lot.at) || 0;
  const touche = (id) => e[id] && Number(e[id].at || 0) >= depuis;
  const faites = ids.filter((id) => touche(id) && e[id].etape === 'fait').length;
  const arretees = ids.filter((id) => touche(id) && ['refuse', 'incertain', 'a-remettre'].includes(e[id].etape)).length;
  const restantes = ids.filter((id) => !touche(id));
  return { total: ids.length, faites, arretees, restantes, prochaineA: lot && lot.fini !== true && Number(lot.prochaineA) > 0 ? Number(lot.prochaineA) : null };
}
// La copie ⇒ la fiche, aux noms de champs de la fiche « En attente » (un seul modèle d'article) + TOUS les attributs du site.
function ficheRepubLbc(copie, remplie) {
  const c = copie && typeof copie === 'object' ? copie : {};
  const opt = (re) => { const x = (Array.isArray(remplie) ? remplie : []).find((r) => re.test(r.cle)); return x ? x.option : ''; };
  return {
    titre: String(c.titre || ''), description: String(c.description || ''), categorie: String(c.categorie || ''),
    marque: opt(/brand/), taille: opt(/size/), etat: opt(/condition/), couleurs: opt(/colou?r/) ? [opt(/colou?r/)] : [],
    prix: Number.isFinite(Number(c.prix)) ? Number(c.prix) : null,
    attributs: (Array.isArray(remplie) ? remplie : []).map((r) => ({ cle: r.cle, champ: r.champ, option: r.option, id: r.id })),
  };
}
// </repub-grille-lbc-regle>

export { grilleDepotLbc, remplirGrilleLbc, espacementLotLbc, progressionLotLbc, ficheRepubLbc, ESPACEMENT_LOT_LBC, GRILLE_LBC_MAX_CHOIX };
