#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « AJOUTER UN COMPTE » (2 déc., lot ajout-compte) — l'identité, jamais la ressemblance ; rien écrit sur un « pas su »
// ═══════════════════════════════════════════════════════════════════════════
// (1er janv. 2027, Julien : « arrête de mettre la possibilité d'ajouter des comptes juste avec un lien ») Cet audit EXÉCUTE la
// vraie règle src/comptesAjoutes.js et la vraie écriture src/ligneCas.js, et vérifie :
//   A. PLUS AUCUN ajout par lien ou par pseudo (ni champ, ni lecture, ni texte, dans tout src/) ; un parcours clair à la place
//      (Vinted ouvert avec l'extension, eBay officiel, sites fermés pas proposés) ; les comptes déjà ajoutés ainsi RESTENT ;
//   B. jamais relié par ressemblance : 50 comptes vus au même pseudo, un ajout « à confirmer » au même pseudo ⇒ AUCUN
//      n'est relié, l'ajout reste « Pas encore connecté » ; seul SON toucher (`confirmerCompte`) pose l'identifiant ;
//   C. compté UNE fois : un ajout dont l'identifiant est vu par l'extension est UNE rangée (« Connecté »), les compteurs
//      des onglets font la somme exacte ; ajouter deux fois le même compte (deux formes du lien) n'ajoute rien ;
//   D. pas su ≠ pas connecté : la liste d'un site pas lue ⇒ « À vérifier », jamais « Pas encore connecté » ;
//   E. hors offre : la règle existante (plan-regle.js) — Solo, un vendeur choisi, un autre compte de vente ⇒ « Hors
//      offre » ; un compte d'achats, un compte sans identifiant, Pro, pas su ⇒ jamais ; rien n'est supprimé ;
//   F. l'écriture : lecture KO ⇒ RIEN écrit (ni POST ni PATCH) ; lecture OK ⇒ écrite à SON nom (withOwner) et gardée par
//      `data->>rev` (comparer-et-échanger) ; la ligne est `vrm_comptes_ajoutes`, jamais `main`, jamais écrite par l'extension ;
//   G. l'écran : le bouton plein « Ajouter un compte », les quatre onglets, aucun champ de mot de passe, aucune requête de
//      VRM vers Vinted, les animations en transform/opacity seulement, la coche < 1,2 s, le mouvement réduit respecté,
//      chaque texte dans les cinq langues, la ligne de « Quoi de neuf ».
//
//   node scripts/audit-ajout-compte.cjs                  tout
//   node scripts/audit-ajout-compte.cjs --mutation=NOM   une règle réaffaiblie (doit rougir)
//   node scripts/audit-ajout-compte.cjs --prouve         chaque mutation doit rougir
//   node scripts/audit-ajout-compte.cjs --arbre=DOSSIER  juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

// [fichier, avant, après]
const MUTATIONS = {
  'pseudo-relie': ['src/comptesAjoutes.js', '    const k = cleAjout(x);\n    if (index.has(k)) continue;',
    "    const k = cleAjout(x);\n    if (index.has(k)) continue;\n    const sosie = out.find((r) => !r.ajoute && r.site === x.site && x.pseudo && String(r.nom).toLowerCase() === String(x.pseudo).toLowerCase()); if (sosie) { sosie.ajoute = true; continue; }"],
  'compte-deux-fois': ['src/comptesAjoutes.js', 'if (deja) {', 'if (false) {'],
  'passu-attente': ['src/comptesAjoutes.js', "const statut = Array.isArray(liste) ? 'attente' : 'averifier';", "const statut = 'attente';"],
  'lien-revenu': ['src/aDistance/AjoutCompte.jsx', "          <AnimConnecter site={site}/>\n          <Groupe>", "          <AnimConnecter site={site}/>\n          <Champ libelle={tr('aj.ext.titre')}/>\n          <Groupe>"],
  'site-ferme': ['src/aDistance/AjoutCompte.jsx', 'parmiProposes(SITES_AJOUT)', 'SITES_AJOUT'],
  'achats-hors-offre': ['src/comptesAjoutes.js', "return role(r.id) === 'vente' && ", 'return '],
  'confirmer-deux': ['src/comptesAjoutes.js', 'if (l.some((x) => x.site === site && x.id === sid)) return undefined;', ''],
  'lecture-ko-ecrit': ['src/ligneCas.js', '    if (!r.ok) return null;\n    const j = await r.json();\n    if (!Array.isArray(j)) return null;\n    return { existe: !!j[0]', '    if (!r.ok) return { existe: false, data: null };\n    const j = await r.json();\n    if (!Array.isArray(j)) return null;\n    return { existe: !!j[0]'],
  'pas-de-plein': ['src/aDistance/EcranADistance.jsx', "attrs={{ 'data-aj-ajouter': '' }}", "attrs={{ 'data-aj-autre': '' }}"],
  'mouvement-largeur': ['src/aDistance/aDistance.css', '@keyframes nAjRond { from { opacity: 0; transform: scale(.6); }', '@keyframes nAjRond { from { opacity: 0; width: 0; }'],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };
const sources = {};
const lire = (rel) => {
  if (rel in sources) return sources[rel];
  let s = null; try { s = fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { s = null; }
  if (mut && MUTATIONS[mut] && MUTATIONS[mut][0] === rel && s != null) {
    if (!s.includes(MUTATIONS[mut][1])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    s = s.replace(MUTATIONS[mut][1], MUTATIONS[mut][2]);
  }
  sources[rel] = s; return s;
};
if (mut && !MUTATIONS[mut]) { console.log('mutation inconnue : ' + mut); process.exit(2); }
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

(async () => {
  const srcRegle = lire('src/comptesAjoutes.js');
  const srcCas = lire('src/ligneCas.js');
  dit(!!srcRegle, 'la règle existe : src/comptesAjoutes.js (identité du lien, liste fondue, compteurs)');
  let R = null, C = null, PR = null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ajout-'));
  try {
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    if (srcRegle) { fs.writeFileSync(path.join(dir, 'comptesAjoutes.js'), srcRegle); R = await import(pathToFileURL(path.join(dir, 'comptesAjoutes.js')).href); }
    if (srcCas) {
      fs.writeFileSync(path.join(dir, 'ligneCas.js'), srcCas);
      fs.writeFileSync(path.join(dir, 'fusionNuage.js'), lire('src/fusionNuage.js') || 'export const fusion3 = () => null; export const egal = () => false;');
      C = await import(pathToFileURL(path.join(dir, 'ligneCas.js')).href);
    }
    const srcPlan = lire('api/_lib/plan-regle.js');
    if (srcPlan) { fs.mkdirSync(path.join(dir, 'api'), { recursive: true }); for (const f of fs.readdirSync(path.join(arbre, 'api/_lib'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(arbre, 'api/_lib', f), path.join(dir, 'api', f)); fs.writeFileSync(path.join(dir, 'api', 'package.json'), '{"type":"module"}'); PR = await import(pathToFileURL(path.join(dir, 'api', 'plan-regle.js')).href).catch(() => null); }
  } finally { /* le dossier est retiré à la fin */ }

  // ── A. Plus aucun ajout par lien ni par pseudo (1er janv. 2027, Julien : « arrête de mettre la possibilité d'ajouter des comptes juste avec un lien ») ──
  {
    dit(!/lireSaisieCompte|urlDe\(|RE_VINTED/.test(sansCommentaires(srcRegle || '')) && (!R || R.lireSaisieCompte === undefined), 'A la règle ne lit plus aucun lien ni pseudo collé');
    const f = sansCommentaires(lire('src/aDistance/AjoutCompte.jsx') || '');
    const e = sansCommentaires(lire('src/aDistance/EcranADistance.jsx') || '');
    dit(!/<Champ\b|<input\b|<textarea\b|AnimLienProfil|data-aj-champ|data-aj-valider/.test(f), 'A la feuille « Ajouter un compte » n’a AUCUN champ (ni lien, ni pseudo, ni mot de passe)');
    dit(!/ajouterCompteIci|onAjouter=/.test(e), 'A l’écran ne range plus un compte tapé à la main');
    dit(/parmiProposes\(SITES_AJOUT\)/.test(f), 'A seuls les sites OUVERTS sont proposés (ni Leboncoin ni Vestiaire tant qu’ils « arrivent bientôt »)');
    dit(/URLS\[site\]/.test(f) && /data-aj-ouvrir/.test(f) && /data-aj-extension/.test(f) && /onExtension=/.test(e), 'A Vinted : ouvrir le site avec l’extension, ou la brancher — jamais un cul-de-sac');
    dit(/onEbay=[^]{0,140}LIEN_RELIER_EBAY/.test(e), 'A eBay : la connexion officielle');
    dit(/'passu'/.test(f) && /appelsFinis/.test(f), 'A extension qui n’a pas encore répondu ⇒ « Pas encore su », jamais « absente »');
    const restes = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/brancher.js`) || ''; for (const k of ['aj.lien.', 'aj.err.', 'aj.anim.copier', 'aj.trouve']) if (t.includes('"' + k)) restes.push(l + ':' + k); }
    dit(!restes.length, 'A plus aucun texte « lien du profil ou pseudo » dans les cinq langues', restes.join(' '));
    // Partout ailleurs dans src/ : aucun autre écran n'importe l'ancienne lecture.
    const tous = []; const parcours = (d) => { for (const x of fs.readdirSync(path.join(arbre, d), { withFileTypes: true })) { const q = d + '/' + x.name; if (x.isDirectory()) parcours(q); else if (/\.jsx?$/.test(x.name)) tous.push(q); } }; parcours('src');
    const qui = tous.filter((q) => /\blireSaisieCompte\b|aj\.lien\.libelle/.test(fs.readFileSync(path.join(arbre, q), 'utf8')));
    dit(tous.length > 300 && !qui.length, `A aucun des ${tous.length} fichiers de src/ ne propose l’ajout par lien`, qui.join(' '));
  }
  // Les comptes DÉJÀ ajoutés par un lien ou un pseudo restent : même ligne, mêmes règles. Les entrées telles qu'elles ont été rangées.
  const S = (site, id, pseudo) => ({ ok: true, site, id, pseudo, lien: id ? `https://www.vinted.fr/member/${id}` : null });
  if (R) {
    const l = R.comptesDeLigne({ v: 1, rev: 3, comptes: [{ site: 'vinted', id: '55', pseudo: 'x', lien: 'https://www.vinted.fr/member/55-x', at: 1 }, { site: 'leboncoin', id: null, pseudo: 'atelier', lien: 'https://www.leboncoin.fr/profil/atelier', at: 2 }, { site: 'vinted', id: null, pseudo: 'tape', lien: null, at: 3 }] });
    dit(l.length === 3 && R.listeComptes({ vus: { vinted: [], leboncoin: [] }, ajoutes: l }).length === 3, 'A les comptes déjà ajoutés par lien ou pseudo sont toujours lus et montrés (aucun perdu)', JSON.stringify(l));
  }

  // ── B. Jamais relié par ressemblance ──
  if (R) {
    const vus = Array.from({ length: 50 }, (_, i) => ({ id: String(41000000 + i), nom: 'boutique', etat: 'branche' }));
    const ajout = R.ajouterCompte(null, S('vinted', null, 'boutique'), 1000);
    const l = R.listeComptes({ vus: { vinted: vus, leboncoin: [], vestiaire: [], ebay: [] }, ajoutes: R.comptesDeLigne(ajout) });
    const a = l.find((r) => r.ajoute);
    dit(l.length === 51 && a && a.statut === 'attente' && a.aConfirmer && l.filter((r) => r.ajoute).length === 1 && a.id === null,
      'B 50 comptes vus au MÊME pseudo, un ajout « à confirmer » au même pseudo ⇒ aucun relié, l’ajout reste « Pas encore connecté »', JSON.stringify(l.slice(-2)));
    const exact = R.listeComptes({ vus: { vinted: [{ id: '7', nom: 'boutique_a', etat: 'branche' }] }, ajoutes: R.comptesDeLigne(R.ajouterCompte(null, S('vinted', null, 'boutique_a'), 1)) });
    dit(exact.length === 2 && exact.find((r) => r.ajoute).statut === 'attente', 'B même un pseudo identique au caractère près ne relie rien tout seul', JSON.stringify(exact));
    const prop = R.propositions(exact.find((r) => r.ajoute), exact);
    dit(prop.length === 1 && prop[0].id === '7', 'B le compte vu est PROPOSÉ (« C’est lequel ? »), c’est son toucher qui relie', JSON.stringify(prop));
    const data = R.ajouterCompte(null, S('vinted', null, 'boutique_a'), 1);
    const conf = R.confirmerCompte(data, 'vinted:p:boutique_a', 'vinted', '7');
    const apres = R.listeComptes({ vus: { vinted: [{ id: '7', nom: 'boutique_a', etat: 'branche' }] }, ajoutes: R.comptesDeLigne(conf) });
    dit(!!conf && apres.length === 1 && apres[0].statut === 'connecte' && apres[0].ajoute, 'B après SON toucher (« C’est lui ») : une seule rangée, « Connecté »', JSON.stringify(apres));
    const deux = R.ajouterCompte(R.ajouterCompte(null, S('vinted', null, 'a1'), 1), S('vinted', null, 'a2'), 2);
    const c1 = R.confirmerCompte(deux, 'vinted:p:a1', 'vinted', '7');
    dit(c1 && R.confirmerCompte(c1, 'vinted:p:a2', 'vinted', '7') === undefined, 'B un identifiant ne se pose que sur UNE entrée (deux ajouts ne désignent jamais le même compte)');
    dit(R.confirmerCompte(data, 'vinted:p:boutique_a', 'leboncoin', '7') === undefined, 'B « C’est lui » refusé si le site diffère');
  }

  // ── C. Compté une fois ──
  if (R) {
    let d = R.ajouterCompte(null, S('vinted', '41000001', 'boutique_a'), 1);
    d = R.ajouterCompte(d, S('vinted', '55', 'nouveau'), 2);
    d = R.ajouterCompte(d, S('leboncoin', null, 'atelier_lbc'), 3);
    const vus = { vinted: [{ id: '41000001', nom: 'boutique_a', etat: 'branche' }, { id: '41000002', nom: 'atelier_b', etat: 'aouvrir' }], leboncoin: [], vestiaire: [], ebay: [] };
    const l = R.listeComptes({ vus, ajoutes: R.comptesDeLigne(d) });
    const n = R.compteurs(l);
    dit(l.length === 4 && l.filter((r) => r.id === '41000001').length === 1 && l.find((r) => r.id === '41000001').statut === 'connecte' && l.find((r) => r.id === '41000001').ajoute,
      'C un ajout dont l’identifiant est vu ⇒ UNE rangée « Connecté » (jamais deux)', JSON.stringify(l.map((r) => [r.cle, r.statut])));
    dit(n.tous === 4 && n.connecte === 2 && n.attente === 2 && n.averifier === 0 && n.connecte + n.attente + n.averifier === n.tous, 'C les compteurs des onglets : Tous = Connectés + Pas encore + À vérifier', JSON.stringify(n));
    dit(R.ajouterCompte(d, S('vinted', '55', null), 9) === undefined, 'C le même compte ajouté par une autre forme du lien n’ajoute rien');
    dit(R.ajouterCompte(d, S('leboncoin', null, 'Atelier_LBC'), 9) === undefined, 'C le même pseudo ajouté deux fois (casse) n’ajoute rien');
    const masque = R.listeComptes({ vus, ajoutes: R.comptesDeLigne(d), masques: new Set(['vinted:41000001']) });
    dit(!masque.some((r) => r.id === '41000001'), 'C un compte retiré de ses totaux n’est ni montré ni compté, même ajouté', JSON.stringify(masque.map((r) => r.cle)));
    const r = R.retirerCompte(d, 'vinted:id:55');
    dit(r && R.comptesDeLigne(r).length === 2 && R.retirerCompte(r, 'vinted:id:55') === undefined, '« Retirer de VRM » enlève UNE entrée de la ligne ; rien d’autre ; une 2ᵉ fois n’écrit rien');
    const rien = R.ajouterCompte(null, { ok: false, raison: 'secret' }, 1);
    dit(rien === undefined, 'C une saisie refusée n’écrit rien');
  }

  // ── D. Pas su ≠ pas connecté ──
  if (R) {
    const d = R.ajouterCompte(null, S('vinted', '55', 'nouveau'), 1);
    const l1 = R.listeComptes({ vus: { vinted: null }, ajoutes: R.comptesDeLigne(d) });
    const l2 = R.listeComptes({ vus: { vinted: undefined }, ajoutes: R.comptesDeLigne(d) });
    const l3 = R.listeComptes({ vus: { vinted: [] }, ajoutes: R.comptesDeLigne(d) });
    dit(l1[0].statut === 'averifier' && l2[0].statut === 'averifier' && l3[0].statut === 'attente', 'D la liste du site pas lue ⇒ « À vérifier » ; lue sans lui ⇒ « Pas encore connecté »', JSON.stringify([l1[0].statut, l2[0].statut, l3[0].statut]));
    const p = R.listeComptes({ vus: { vinted: [{ id: '9', nom: 'x', etat: 'passu' }] } });
    dit(p[0].statut === 'averifier', 'D un compte vu dont l’état est « pas su » ⇒ « À vérifier »');
  }

  // ── E. Hors offre (la règle existante) ──
  if (R && PR) {
    // (19 déc., offres 20/25) Solo = UNE plateforme : `solo` vend sur Leboncoin (tous ses comptes), `soloV` sur Vinted.
    const solo = PR.regleVentes({ plan: 'solo', plateformeSolo: 'leboncoin' });
    const soloV = PR.regleVentes({ plan: 'solo', plateformeSolo: 'vinted' });
    const pro = PR.regleVentes({ plan: 'pro' });
    const opts = (regle, role = () => 'vente') => ({ venteHorsPlan: PR.venteHorsPlan, venteAutreHorsPlan: PR.venteAutreHorsPlan, regle, role });
    const B = { site: 'vinted', id: '55' }, A = { site: 'vinted', id: '41000001' };
    dit(R.horsOffre(B, opts(solo)) === true && R.horsOffre(A, opts(solo)) === true && R.horsOffre(A, opts(soloV)) === false && R.horsOffre(B, opts(soloV)) === false, 'E Solo Leboncoin : un compte Vinted qui vend ⇒ « Hors offre » ; Solo Vinted : tous ses comptes Vinted vendent');
    dit(R.horsOffre(B, opts(solo, () => 'achats')) === false, 'E un compte d’achats n’est jamais hors offre (comptes d’achat illimités)');
    dit(R.horsOffre({ site: 'vinted', id: null }, opts(solo)) === false, 'E sans identifiant (« à confirmer ») ⇒ jamais hors offre');
    dit(R.horsOffre(B, opts(pro)) === false && R.horsOffre(B, opts(PR.regleVentes(null))) === false, 'E Pro ou « pas su » ⇒ rien n’est bridé');
    dit(R.horsOffre({ site: 'leboncoin', id: 'L2' }, opts(solo)) === false && R.horsOffre({ site: 'leboncoin', id: 'L1' }, opts(solo)) === false && R.horsOffre({ site: 'leboncoin', id: 'L2' }, opts(soloV)) === true, 'E Leboncoin : la règle est la PLATEFORME (tous les comptes de la plateforme choisie vendent)');
    // (19 déc., coordinateur) Un compte vu par Kops / V-Tools est un compte VINTED : Solo Vinted ⇒ autorisé ; Solo Leboncoin ⇒ achats gardés.
    const K = { site: 'vinted', id: '77', via: 'kops', statut: 'attente', achat: true };
    dit(R.horsOffre(K, opts(soloV)) === false && R.horsOffre(K, opts(solo)) === false, 'E un compte vu par Kops reste un compte d’ACHAT, jamais hors offre');
  }

  // ── F. L'écriture : lecture KO ⇒ rien écrit ; à SON nom ; comparer-et-échanger ──
  if (C && R) {
    const essai = async (lecture) => {
      const appels = [];
      const fetcher = async (url, o = {}) => {
        const m = (o.method || 'GET').toUpperCase(); appels.push({ m, url, corps: o.body });
        if (m === 'GET') { if (lecture === 'jette') throw new Error('réseau'); if (lecture === '500') return { ok: false, status: 500, json: async () => ({}) }; return { ok: true, status: 200, json: async () => (lecture === 'existe' ? [{ id: 'vrm_comptes_ajoutes', data: { v: 1, rev: 4, comptes: [] } }] : []) }; }
        return { ok: true, status: 201, json: async () => [{ id: 'x' }] };
      };
      const ctx = { url: 'https://base.exemple', entetes: () => ({}), avecOwner: (r) => ({ ...r, owner: 'u-moi', updated_at: 't' }), owner: 'u-moi', cloisonne: true, fetcher };
      const r = await C.modifierLigne(R.LIGNE_COMPTES_AJOUTES, (d) => R.ajouterCompte(d, S('vinted', '55', 'x'), 1), ctx);
      return { r, appels };
    };
    for (const k of ['500', 'jette']) {
      const { r, appels } = await essai(k);
      dit(r === null && !appels.some((a) => a.m !== 'GET'), `F lecture ${k === '500' ? 'refusée (500)' : 'coupée (réseau)'} ⇒ RIEN écrit (ni POST ni PATCH) et « pas su » rendu`, JSON.stringify(appels.map((a) => a.m)));
    }
    const neuf = await essai('vide');
    const post = neuf.appels.find((a) => a.m === 'POST');
    dit(!!post && /"owner":"u-moi"/.test(post.corps || '') && /"id":"vrm_comptes_ajoutes"/.test(post.corps || '') && /"rev":1/.test(post.corps || ''), 'F ligne absente ⇒ créée à SON nom (withOwner), rev 1', post && post.corps);
    const maj = await essai('existe');
    const patch = maj.appels.find((a) => a.m === 'PATCH');
    dit(!!patch && /data-%3E%3Erev=eq\.4|data->>rev=eq\.4/.test(patch.url) && /owner=eq\.u-moi/.test(patch.url) && /"rev":5/.test(patch.corps || ''), 'F ligne présente ⇒ PATCH gardé par data->>rev (comparer-et-échanger), à SON nom, rev+1', patch && patch.url);
    dit(R.LIGNE_COMPTES_AJOUTES === 'vrm_comptes_ajoutes' && R.LIGNE_COMPTES_AJOUTES !== 'main', 'F la ligne dédiée est `vrm_comptes_ajoutes`, jamais `main`');
    const ext = ['background.js', 'content.js', 'inject.js', 'bridge.js'].map((f) => lire('vinted-sync-extension/' + f) || '').join('\n');
    dit(!ext.includes('vrm_comptes_ajoutes'), 'F l’extension n’écrit jamais cette ligne');
  } else dit(false, 'F l’écriture n’a pas pu être jouée (règle ou src/ligneCas.js absent)');

  // ── G. L'écran ──
  const ecran = lire('src/aDistance/EcranADistance.jsx') || '';
  const forme = lire('src/aDistance/AjoutCompte.jsx') || '';
  const css = lire('src/aDistance/aDistance.css') || '';
  const code = sansCommentaires(ecran + '\n' + forme + '\n' + (srcRegle || ''));
  // (9 déc., v4) le plein de la page est le grand bouton blanc de la v3/v4 (`Pilule grand`), toujours dans la case `plein` de la page.
  // (12 déc., une-verite) l'écran sert deux vues : « Mes comptes » (`vue === 'comptes'`, ?tab=vintedaccounts) porte le plein ;
  // « À distance » ne répète pas la liste (aucun plein). Le plein de « Mes comptes » reste « Ajouter un compte ».
  dit(/plein=\{(?:comptesV4 \? )?<(?:Bouton variante="plein"|Pilule grand)[^]*?data-aj-ajouter[^]*?tr\('aj\.ajouter'\)/.test(ecran)
    && (!/plein=\{comptesV4 \?/.test(ecran) || /const comptesV4 = vue === 'comptes'/.test(ecran)), 'G « Ajouter un compte » est LE bouton plein de « Mes comptes »');
  dit(/\['tous', 'connecte', 'attente', 'averifier'\]/.test(ecran) && /<Segmente[^]*?aj\.seg\./.test(ecran), 'G quatre onglets d’état avec compteurs : Tous · Connectés · Pas encore · À vérifier');
  dit(/listeComptes\(/.test(ecran) && /compteursComptes\(/.test(ecran), 'G l’écran range et compte par LA règle (listeComptes, compteurs) — jamais une seconde règle');
  dit(/<FeuilleAjout/.test(ecran) && /<FeuilleConnecter/.test(ecran) && /useComptesAjoutes/.test(ecran), 'G la feuille d’ajout et la feuille « Le connecter » sont rendues');
  dit(/IllustrationVide/.test(ecran) && /aj\.vide\.titre/.test(ecran), 'G l’état vide : une illustration et « Ajoute ton premier compte »');
  dit(!/type=["']password["']|current-password|new-password|autoComplete=["']password/i.test(code) && !/tr\('aj\.[a-z.]*(mdp|motdepasse|password)/i.test(code), 'G aucun champ de mot de passe, aucun texte qui en demande un');
  dit(!/fetch\([^)]*vinted\.|vintedApiCall|vintedGet|requeteVinted|api\.vinted/.test(sansCommentaires(forme + '\n' + (srcRegle || ''))), 'G aucune requête de VRM vers Vinted (la règle et la feuille ne lisent que la ligne du propriétaire)');
  // les animations : transform et opacity seulement, la coche < 1,2 s, mouvement réduit
  const blocs = [...css.matchAll(/@keyframes\s+(nAj\w+)\s*\{([^]*?\})\s*\}/g)];
  const props = new Set(); for (const b of blocs) for (const m of b[2].matchAll(/([a-z-]+)\s*:/g)) props.add(m[1]);
  dit(blocs.length >= 13 && [...props].every((p) => p === 'transform' || p === 'opacity'), `G ${blocs.length} animations « nAj* » : transform et opacity seulement`, [...props].join(', '));
  const t = (re) => { const m = css.match(re); return m ? Number(m[1]) + Number(m[2] || 0) : Infinity; };
  const fin1 = t(/\.n-aj-coche-long \{ animation: nAjLong (\d+)ms (\d+)ms/);
  const fin2 = t(/nAjEtiq (\d+)ms (\d+)ms/);
  dit(fin1 < 1200 && fin2 < 1200, `G la coche se dessine en ${fin1} ms, « Connecté » posé à ${fin2} ms (< 1,2 s)`);
  dit(/@media \(prefers-reduced-motion: reduce\)\s*\{[^]*?\.n-aj-anim-joue \{ display: none; \}[^]*?\.n-aj-anim-fixes \{ display: grid; \}/.test(css) && /reduit\(\)/.test(forme), 'G mouvement réduit : l’animation est remplacée par les trois étapes en images fixes ; le glissement aussi est coupé');
  dit(/AnimConnecter/.test(forme) && /data-aj-fixe/.test(forme), 'G l’animation « comment le connecter » et ses images fixes');
  // les textes dans les cinq langues
  const cles = [...new Set([...(ecran + forme).matchAll(/tr\('(aj\.[\w.-]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')))];
  cles.push(...['connecte', 'attente', 'aconfirmer', 'averifier', 'horsoffre'].map((k) => 'aj.e.' + k), ...['vinted', 'ebay'].map((k) => 'aj.par.' + k), ...['oui', 'non', 'passu', 'ordi'].map((k) => 'aj.ext.' + k), ...['ouvrir', 'extension', 'connecte'].map((k) => 'aj.co.' + k), ...['tous', 'connecte', 'attente', 'averifier'].map((k) => 'aj.seg.' + k));
  const manque = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const s = lire(`src/i18n/langues/${l}/brancher.js`) || ''; for (const k of cles) if (!s.includes(`"${k}"`)) manque.push(l + ':' + k); }
  dit(cles.length > 30 && !manque.length, `G ${cles.length} textes, chacun dans les cinq langues`, manque.slice(0, 8).join(' '));
  dit(/id: 'ajout-sans-lien'/.test(lire('src/nouveautes.js') || '') && !/id: 'ajout-compte'/.test(lire('src/nouveautes.js') || ''), 'G « Quoi de neuf » dit le nouvel ajout et n’annonce plus l’ajout par lien');

  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  fin();
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
