#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « AJOUTER UN COMPTE » (2 déc., lot ajout-compte) — l'identité, jamais la ressemblance ; rien écrit sur un « pas su »
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Je veux que les comptes soient ajoutés à VRM même s'ils ne sont pas connectés à Vinted. » Cet audit
// EXÉCUTE la vraie règle src/comptesAjoutes.js et la vraie écriture src/ligneCas.js, et vérifie :
//   A. l'identité tirée du lien : `vinted.fr/member/123456-pseudo` ⇒ 123456 (tous les pays, avec ou sans https, /fr/) ;
//      un pseudo seul, un nombre tapé seul, un lien Leboncoin/eBay/Vestiaire ⇒ « à confirmer », sans identifiant ;
//      un lien d'un autre site ⇒ refusé ; un texte qui ressemble à un mot de passe ou à un e-mail ⇒ refusé, pas gardé ;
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
  'nombre-identite': ['src/comptesAjoutes.js', "return { ok: true, site, id: null, pseudo: s, lien: null, aConfirmer: true };\n}", "return { ok: true, site, id: /^\\d+$/.test(s) ? s : null, pseudo: s, lien: null, aConfirmer: !/^\\d+$/.test(s) };\n}"],
  'compte-deux-fois': ['src/comptesAjoutes.js', 'if (deja) {', 'if (false) {'],
  'passu-attente': ['src/comptesAjoutes.js', "const statut = Array.isArray(liste) ? 'attente' : 'averifier';", "const statut = 'attente';"],
  'secret-garde': ['src/comptesAjoutes.js', "if (motDePasseProbable(s)) return { ok: false, raison: 'secret' };", ''],
  'autre-domaine': ['src/comptesAjoutes.js', "const bon = site === 'vinted' ? RE_VINTED.test(hote) : DOMAINES[site].test(hote);", 'const bon = true;'],
  'achats-hors-offre': ['src/comptesAjoutes.js', "return role(r.id) === 'vente' && ", 'return '],
  'confirmer-deux': ['src/comptesAjoutes.js', 'if (l.some((x) => x.site === site && x.id === sid)) return undefined;', ''],
  'lecture-ko-ecrit': ['src/ligneCas.js', '    if (!r.ok) return null;\n    const j = await r.json();\n    if (!Array.isArray(j)) return null;\n    return { existe: !!j[0]', '    if (!r.ok) return { existe: false, data: null };\n    const j = await r.json();\n    if (!Array.isArray(j)) return null;\n    return { existe: !!j[0]'],
  // (17 déc., sites-suite — décision : la rangée par site suffit) Une rangée « Ajouter » qui manque dans le groupe d'un site ⇒ rouge ;
  // le grand bouton en doublon qui revient ⇒ rouge.
  'ajouter-manque': ['src/aDistance/EcranADistance.jsx', "{x.site !== 'autre' ? <Rangee icone={<Icon name=\"plus\" size={20}/>}", "{x.site === 'zzz' ? <Rangee icone={<Icon name=\"plus\" size={20}/>}"],
  'ajouter-sans-attribut': ['src/aDistance/EcranADistance.jsx', "'data-aj-ajouter': x.site,", ''],
  'doublon-revient': ['src/aDistance/EcranADistance.jsx', "<Page titre={comptesV4 ? tr('v4.pm.l.mes-comptes') : tr('adist.titre')} ", "<Page titre={comptesV4 ? tr('v4.pm.l.mes-comptes') : tr('adist.titre')} plein={comptesV4 ? <Pilule grand onClick={() => setAjoutOuvert(true)} attrs={{ 'data-aj-ajouter': '' }}>{tr('aj.ajouter')}</Pilule> : null} "],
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

  // ── A. L'identité tirée du lien ──
  if (R) {
    const L = R.lireSaisieCompte;
    const cas = [
      ['https://www.vinted.fr/member/123456-boutique_a', '123456', 'boutique_a'],
      ['vinted.fr/member/123456-boutique_a', '123456', 'boutique_a'],
      ['https://www.vinted.co.uk/member/987654321-sneaker.box?referrer=share', '987654321', 'sneaker.box'],
      ['https://www.vinted.be/fr/member/42', '42', null],
      ['www.vinted.de/member/77-x', '77', 'x'],
    ];
    for (const [t, id, pseudo] of cas) { const r = L('vinted', t); dit(r.ok && r.id === id && r.pseudo === pseudo && r.aConfirmer === false, `A lien « ${t} » ⇒ identifiant ${id}`, JSON.stringify(r)); }
    const p = L('vinted', 'boutique_a');
    dit(p.ok && p.id === null && p.aConfirmer === true && p.pseudo === 'boutique_a', 'A un pseudo seul ⇒ « à confirmer », sans identifiant (jamais le pseudo comme identité)', JSON.stringify(p));
    const n = L('vinted', '123456');
    dit(n.ok && n.id === null && n.aConfirmer === true, 'A un nombre tapé seul n’est PAS une identité (un pseudo peut être fait de chiffres) ⇒ « à confirmer »', JSON.stringify(n));
    for (const [site, t] of [['leboncoin', 'https://www.leboncoin.fr/profil/5a1b2c3d-4e5f'], ['ebay', 'https://www.ebay.fr/usr/sneakers_julien'], ['vestiaire', 'https://www.vestiairecollective.com/profile/12345678/']]) {
      const r = L(site, t); dit(r.ok && r.id === null && r.aConfirmer === true, `A ${site} : un lien de profil ⇒ « à confirmer » (aucune identité supposée)`, JSON.stringify(r));
    }
    dit(L('vinted', 'https://www.leboncoin.fr/profil/abc').raison === 'autre-site', 'A un lien Leboncoin collé sous Vinted ⇒ « lien d’un autre site »', JSON.stringify(L('vinted', 'https://www.leboncoin.fr/profil/abc')));
    dit(L('vinted', 'https://vinted.fr.arnaque.example/member/123').ok === false, 'A un domaine qui imite Vinted n’est pas Vinted', JSON.stringify(L('vinted', 'https://vinted.fr.arnaque.example/member/123')));
    for (const t of ['moi@exemple.fr', 'boutique_a:MonMotDePasse1', 'mot de passe : abc', 'password123']) dit(L('vinted', t).ok === false && L('vinted', t).raison === 'secret', `A « ${t} » ⇒ refusé comme secret, jamais gardé`, JSON.stringify(L('vinted', t)));
    dit(L('vinted', '').raison === 'vide' && L('vinted', 'deux mots').ok === false, 'A vide ⇒ rien ; un texte avec espaces ⇒ illisible');
  }

  // ── B. Jamais relié par ressemblance ──
  if (R) {
    const vus = Array.from({ length: 50 }, (_, i) => ({ id: String(41000000 + i), nom: 'boutique', etat: 'branche' }));
    const ajout = R.ajouterCompte(null, R.lireSaisieCompte('vinted', 'boutique'), 1000);
    const l = R.listeComptes({ vus: { vinted: vus, leboncoin: [], vestiaire: [], ebay: [] }, ajoutes: R.comptesDeLigne(ajout) });
    const a = l.find((r) => r.ajoute);
    dit(l.length === 51 && a && a.statut === 'attente' && a.aConfirmer && l.filter((r) => r.ajoute).length === 1 && a.id === null,
      'B 50 comptes vus au MÊME pseudo, un ajout « à confirmer » au même pseudo ⇒ aucun relié, l’ajout reste « Pas encore connecté »', JSON.stringify(l.slice(-2)));
    const exact = R.listeComptes({ vus: { vinted: [{ id: '7', nom: 'boutique_a', etat: 'branche' }] }, ajoutes: R.comptesDeLigne(R.ajouterCompte(null, R.lireSaisieCompte('vinted', 'boutique_a'), 1)) });
    dit(exact.length === 2 && exact.find((r) => r.ajoute).statut === 'attente', 'B même un pseudo identique au caractère près ne relie rien tout seul', JSON.stringify(exact));
    const prop = R.propositions(exact.find((r) => r.ajoute), exact);
    dit(prop.length === 1 && prop[0].id === '7', 'B le compte vu est PROPOSÉ (« C’est lequel ? »), c’est son toucher qui relie', JSON.stringify(prop));
    const data = R.ajouterCompte(null, R.lireSaisieCompte('vinted', 'boutique_a'), 1);
    const conf = R.confirmerCompte(data, 'vinted:p:boutique_a', 'vinted', '7');
    const apres = R.listeComptes({ vus: { vinted: [{ id: '7', nom: 'boutique_a', etat: 'branche' }] }, ajoutes: R.comptesDeLigne(conf) });
    dit(!!conf && apres.length === 1 && apres[0].statut === 'connecte' && apres[0].ajoute, 'B après SON toucher (« C’est lui ») : une seule rangée, « Connecté »', JSON.stringify(apres));
    const deux = R.ajouterCompte(R.ajouterCompte(null, R.lireSaisieCompte('vinted', 'a1'), 1), R.lireSaisieCompte('vinted', 'a2'), 2);
    const c1 = R.confirmerCompte(deux, 'vinted:p:a1', 'vinted', '7');
    dit(c1 && R.confirmerCompte(c1, 'vinted:p:a2', 'vinted', '7') === undefined, 'B un identifiant ne se pose que sur UNE entrée (deux ajouts ne désignent jamais le même compte)');
    dit(R.confirmerCompte(data, 'vinted:p:boutique_a', 'leboncoin', '7') === undefined, 'B « C’est lui » refusé si le site diffère');
  }

  // ── C. Compté une fois ──
  if (R) {
    let d = R.ajouterCompte(null, R.lireSaisieCompte('vinted', 'https://www.vinted.fr/member/41000001-boutique_a'), 1);
    d = R.ajouterCompte(d, R.lireSaisieCompte('vinted', 'https://www.vinted.fr/member/55-nouveau'), 2);
    d = R.ajouterCompte(d, R.lireSaisieCompte('leboncoin', 'atelier_lbc'), 3);
    const vus = { vinted: [{ id: '41000001', nom: 'boutique_a', etat: 'branche' }, { id: '41000002', nom: 'atelier_b', etat: 'aouvrir' }], leboncoin: [], vestiaire: [], ebay: [] };
    const l = R.listeComptes({ vus, ajoutes: R.comptesDeLigne(d) });
    const n = R.compteurs(l);
    dit(l.length === 4 && l.filter((r) => r.id === '41000001').length === 1 && l.find((r) => r.id === '41000001').statut === 'connecte' && l.find((r) => r.id === '41000001').ajoute,
      'C un ajout dont l’identifiant est vu ⇒ UNE rangée « Connecté » (jamais deux)', JSON.stringify(l.map((r) => [r.cle, r.statut])));
    dit(n.tous === 4 && n.connecte === 2 && n.attente === 2 && n.averifier === 0 && n.connecte + n.attente + n.averifier === n.tous, 'C les compteurs des onglets : Tous = Connectés + Pas encore + À vérifier', JSON.stringify(n));
    dit(R.ajouterCompte(d, R.lireSaisieCompte('vinted', 'vinted.fr/member/55'), 9) === undefined, 'C le même compte ajouté par une autre forme du lien n’ajoute rien');
    dit(R.ajouterCompte(d, R.lireSaisieCompte('leboncoin', 'Atelier_LBC'), 9) === undefined, 'C le même pseudo ajouté deux fois (casse) n’ajoute rien');
    const masque = R.listeComptes({ vus, ajoutes: R.comptesDeLigne(d), masques: new Set(['vinted:41000001']) });
    dit(!masque.some((r) => r.id === '41000001'), 'C un compte retiré de ses totaux n’est ni montré ni compté, même ajouté', JSON.stringify(masque.map((r) => r.cle)));
    const r = R.retirerCompte(d, 'vinted:id:55');
    dit(r && R.comptesDeLigne(r).length === 2 && R.retirerCompte(r, 'vinted:id:55') === undefined, '« Retirer de VRM » enlève UNE entrée de la ligne ; rien d’autre ; une 2ᵉ fois n’écrit rien');
    const rien = R.ajouterCompte(null, { ok: false, raison: 'secret' }, 1);
    dit(rien === undefined, 'C une saisie refusée n’écrit rien');
  }

  // ── D. Pas su ≠ pas connecté ──
  if (R) {
    const d = R.ajouterCompte(null, R.lireSaisieCompte('vinted', 'https://www.vinted.fr/member/55-nouveau'), 1);
    const l1 = R.listeComptes({ vus: { vinted: null }, ajoutes: R.comptesDeLigne(d) });
    const l2 = R.listeComptes({ vus: { vinted: undefined }, ajoutes: R.comptesDeLigne(d) });
    const l3 = R.listeComptes({ vus: { vinted: [] }, ajoutes: R.comptesDeLigne(d) });
    dit(l1[0].statut === 'averifier' && l2[0].statut === 'averifier' && l3[0].statut === 'attente', 'D la liste du site pas lue ⇒ « À vérifier » ; lue sans lui ⇒ « Pas encore connecté »', JSON.stringify([l1[0].statut, l2[0].statut, l3[0].statut]));
    const p = R.listeComptes({ vus: { vinted: [{ id: '9', nom: 'x', etat: 'passu' }] } });
    dit(p[0].statut === 'averifier', 'D un compte vu dont l’état est « pas su » ⇒ « À vérifier »');
  }

  // ── E. Hors offre (la règle existante) ──
  if (R && PR) {
    const solo = PR.regleVentes({ plan: 'solo', compteVendeur: '41000001', comptesVendeurs: { leboncoin: 'L1' } });
    const pro = PR.regleVentes({ plan: 'pro' });
    const opts = (regle, role = () => 'vente') => ({ venteHorsPlan: PR.venteHorsPlan, venteAutreHorsPlan: PR.venteAutreHorsPlan, regle, role });
    const B = { site: 'vinted', id: '55' }, A = { site: 'vinted', id: '41000001' };
    dit(R.horsOffre(B, opts(solo)) === true && R.horsOffre(A, opts(solo)) === false, 'E Solo, vendeur choisi : un autre compte de vente ⇒ « Hors offre » ; le vendeur ⇒ non');
    dit(R.horsOffre(B, opts(solo, () => 'achats')) === false, 'E un compte d’achats n’est jamais hors offre (comptes d’achat illimités)');
    dit(R.horsOffre({ site: 'vinted', id: null }, opts(solo)) === false, 'E sans identifiant (« à confirmer ») ⇒ jamais hors offre');
    dit(R.horsOffre(B, opts(pro)) === false && R.horsOffre(B, opts(PR.regleVentes(null))) === false, 'E Pro ou « pas su » ⇒ rien n’est bridé');
    dit(R.horsOffre({ site: 'leboncoin', id: 'L2' }, opts(solo)) === true && R.horsOffre({ site: 'leboncoin', id: 'L1' }, opts(solo)) === false, 'E Leboncoin : même règle par plateforme');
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
      const r = await C.modifierLigne(R.LIGNE_COMPTES_AJOUTES, (d) => R.ajouterCompte(d, R.lireSaisieCompte('vinted', 'vinted.fr/member/55-x'), 1), ctx);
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
  // (17 déc., sites-suite — décision : « la rangée par site suffit, retire le grand bouton du bas », CLAUDE.md §7 aucun doublon) On ajoute
  // un compte DEPUIS LE GROUPE DE CHAQUE SITE de « Mes comptes » (vue `comptes`) : une rangée « Ajouter un compte » par groupe, même un
  // site « Pas relié » (`data-aj-ajouter` = le site), et UNE seule entrée par site — plus de grand bouton plein qui la redouble.
  dit(/\{groupes\.map\(\(x, k\) => \(/.test(ecran) && /\{x\.site !== 'autre' \? <Rangee icone=\{<Icon name="plus"[^]*?titre=\{tr\('aj\.ajouter'\)\}[^]*?onClick=\{\(\) => ajouterSurSite\(x\.site\)\} attrs=\{\{[^}]*'data-aj-ajouter': x\.site/.test(ecran)
    && /const comptesV4 = vue === 'comptes'/.test(ecran), 'G « Ajouter un compte » : une rangée dans le groupe de CHAQUE site (même « Pas relié »)');
  dit(!/plein=\{[^}]*aj\.ajouter/.test(ecran) && !/<Pilule[^]*?tr\('aj\.ajouter'\)/.test(ecran) && (ecran.match(/tr\('aj\.ajouter'\)/g) || []).length === 1, 'G UNE entrée « Ajouter » par site : aucun grand bouton en doublon');
  dit(/\['tous', 'connecte', 'attente', 'averifier'\]/.test(ecran) && /<Segmente[^]*?aj\.seg\./.test(ecran), 'G quatre onglets d’état avec compteurs : Tous · Connectés · Pas encore · À vérifier');
  dit(/listeComptes\(/.test(ecran) && /compteursComptes\(/.test(ecran), 'G l’écran range et compte par LA règle (listeComptes, compteurs) — jamais une seconde règle');
  dit(/<FeuilleAjout/.test(ecran) && /<FeuilleConnecter/.test(ecran) && /useComptesAjoutes/.test(ecran), 'G la feuille d’ajout et la feuille « Le connecter » sont rendues');
  dit(/IllustrationVide/.test(ecran) && /aj\.vide\.titre/.test(ecran), 'G l’état vide : une illustration et « Ajoute ton premier compte »');
  dit(!/type=["']password["']|current-password|new-password|autoComplete=["']password/i.test(code) && !/tr\('aj\.[a-z.]*(mdp|motdepasse|password)/i.test(code), 'G aucun champ de mot de passe, aucun texte qui en demande un');
  dit(!/fetch\([^)]*vinted\.|vintedApiCall|vintedGet|requeteVinted|api\.vinted/.test(sansCommentaires(forme + '\n' + (srcRegle || ''))), 'G aucune requête de VRM vers Vinted (la règle et la feuille ne lisent que la ligne du propriétaire)');
  // les animations : transform et opacity seulement, la coche < 1,2 s, mouvement réduit
  const blocs = [...css.matchAll(/@keyframes\s+(nAj\w+)\s*\{([^]*?\})\s*\}/g)];
  const props = new Set(); for (const b of blocs) for (const m of b[2].matchAll(/([a-z-]+)\s*:/g)) props.add(m[1]);
  dit(blocs.length >= 15 && [...props].every((p) => p === 'transform' || p === 'opacity'), `G ${blocs.length} animations « nAj* » : transform et opacity seulement`, [...props].join(', '));
  const t = (re) => { const m = css.match(re); return m ? Number(m[1]) + Number(m[2] || 0) : Infinity; };
  const fin1 = t(/\.n-aj-coche-long \{ animation: nAjLong (\d+)ms (\d+)ms/);
  const fin2 = t(/nAjEtiq (\d+)ms (\d+)ms/);
  dit(fin1 < 1200 && fin2 < 1200, `G la coche se dessine en ${fin1} ms, « Connecté » posé à ${fin2} ms (< 1,2 s)`);
  dit(/@media \(prefers-reduced-motion: reduce\)\s*\{[^]*?\.n-aj-anim-joue \{ display: none; \}[^]*?\.n-aj-anim-fixes \{ display: grid; \}/.test(css) && /reduit\(\)/.test(forme), 'G mouvement réduit : l’animation est remplacée par les trois étapes en images fixes ; le glissement aussi est coupé');
  dit(/AnimLienProfil/.test(forme) && /AnimConnecter/.test(forme) && /data-aj-fixe/.test(forme), 'G les deux animations explicatives (où copier le lien · comment le connecter) et leurs images fixes');
  // les textes dans les cinq langues
  const cles = [...new Set([...(ecran + forme).matchAll(/tr\('(aj\.[\w.-]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')))];
  cles.push(...['connecte', 'attente', 'aconfirmer', 'averifier', 'horsoffre'].map((k) => 'aj.e.' + k), ...['autre-site', 'illisible', 'secret'].map((k) => 'aj.err.' + k), ...['profil', 'partager', 'copier'].map((k) => 'aj.anim.' + k), ...['ouvrir', 'extension', 'connecte'].map((k) => 'aj.co.' + k), ...['tous', 'connecte', 'attente', 'averifier'].map((k) => 'aj.seg.' + k));
  const manque = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const s = lire(`src/i18n/langues/${l}/brancher.js`) || ''; for (const k of cles) if (!s.includes(`"${k}"`)) manque.push(l + ':' + k); }
  dit(cles.length > 30 && !manque.length, `G ${cles.length} textes, chacun dans les cinq langues`, manque.slice(0, 8).join(' '));
  dit(/id: 'ajout-compte'/.test(lire('src/nouveautes.js') || ''), 'G « Quoi de neuf » annonce l’ajout de compte');
  dit(/aucun champ de mot de passe|jamais/i.test(srcRegle || '') && /motDePasseProbable/.test(srcRegle || ''), 'G la règle dit et applique « aucun mot de passe, jamais »');

  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  fin();
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
