#!/usr/bin/env node
// ── audit-fiabilite-1dec — LES QUATRE « INADMISSIBLES » DU 1er DÉCEMBRE ─────────
// Julien : « ça ne doit plus arriver ». Exécute les VRAIES règles sur des données
// INVENTÉES à la forme mesurée dans sa base le 1er déc. (lecture seule, aucune vraie
// donnée ici) et lit les écrans pour les gardes qui vivent dans le JSX.
//   1bis. Un 440/430 lu il y a plus de 7 j (liste muette) est « à confirmer » avec son âge, jamais « Litige ».
//   1. Une vente PAYÉE (argent versé, ou détail 450) n'est jamais un litige ouvert —
//      même quand la liste « Mes ventes » (pas relue) dit encore « Retour initié » et
//      qu'un e-mail « Action requise : problème » est relié (src/litiges.js
//      <litige-clos-regle>).
//   2. Une annonce Vestiaire lue SANS compte prend celui de SA vente (même article),
//      jamais un compte deviné ; deux comptes ⇒ aucun ; le groupe « Sans compte »
//      dit pourquoi et le geste (src/articles/sources.js `compteVcAnnonce`).
//   3. Une vente sans N° le dit sur TOUS les sites (« N° en attente ») ; une vente
//      Leboncoin prend son N° par SON identité (`numeroLbcIdentite`), jamais dans
//      les fiches Vinted (Comptabilite.jsx <num-vente-lbc>).
//   4. « Colis à vérifier sur Vinted » ne se dit plus : ce qui est inconnu est nommé
//      (liste pas relue sur CE compte, ou date limite jamais reçue).
//   node scripts/audit-fiabilite-1dec.cjs                 la règle du dépôt
//   node scripts/audit-fiabilite-1dec.cjs --mutation=NOM  une règle réaffaiblie
//   node scripts/audit-fiabilite-1dec.cjs --prouve        chaque mutation doit rougir
//   AUDIT_RACINE=<arbre> node …                           juger un autre arbre (le code d'avant)
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const F = {
  litiges: path.join(RACINE, 'src', 'litiges.js'),
  sources: path.join(RACINE, 'src', 'articles', 'sources.js'),
  modele: path.join(RACINE, 'src', 'ventes', 'modeleVentes.js'),
  compta: path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'),
  annonces: path.join(RACINE, 'src', 'natif', 'ecrans', 'Annonces.jsx'),
  egalite: path.join(RACINE, 'src', 'ecrans', 'AnnoncesEgalite.jsx'),
};
// [fichier, ancre, remplacement]
const MUTATIONS = {
  'versee-ignoree': ['litiges', '  if (versee === true) return true;\n', ''],
  '450-ignore': ['litiges', '  if (etat && Number(etat.s) === 450) return true;\n', ''],
  'email-payee': ['litiges', "      if (V.includes(o) && commandeClose(o, { etat: etatDe(o), versee: payee(o) })) continue;", ''],
  'etat-perime-sur': ['litiges', '    const aConfirmer = !parListe && (age == null || age > LITIGE_ETAT_PERIME_J);', '    const aConfirmer = false;'],
  'vc-compte-ignore': ['sources', "    const compte = str(it.compte) || str(typeof compteDe === 'function' ? compteDe(id, it) : '');", '    const compte = str(it.compte);'],
  'vc-deux-comptes': ['sources', "  return vus.size === 1 ? [...vus][0] : '';", "  return vus.size ? [...vus][0] : '';"],
  'num-attendu-vinted': ['modele', 'numAttendu: !str(f.num),', 'numAttendu: !str(f.num) && !autreSite,'],
  'lbc-fiches-vinted': ['compta', "          else if (e.__autre === 'lbc') num = numVenteLbc(x.itemId);", "          else if (e.__autre === 'lbc') { const f = x.itemId ? (load('vinted_annonce_numeros', {}) || {})[x.itemId] : null; num = f && f.numero != null ? String(f.numero).trim() : ''; }"],
  'litige-sans-versement': ['compta', "      versee: (tx) => !!(versements && tx != null && versements[String(tx)]),\n", ''],
  'verifier-sur-vinted': ['compta', ": fraisV ? tr('envois.aConfirmer', { compte: fraisV.compte, heures: fraisV.heures == null ? '—' : fraisV.heures }) : verif ? tr('journee.limiteInconnue') : quand;", ": verif ? tr('journee.limiteAVerifier') : quand;"],
  'sans-compte-muet': ['annonces', "{g.cle === 'sans' && ouvertG ? <p className=\"n-ad-phrase\" data-ad-phrase-sans-compte=\"\">{tr('egalite.groupe.sansCompteRaison')}</p> : null}", ''],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let n = 0, ko = 0;
const dit = (cond, msg, detail) => { n++; if (cond) console.log('✅ ' + msg); else { ko++; console.log('❌ ' + msg + (detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 300) : '')); } };
const essaie = (nom, f) => { try { return f(); } catch (e) { n++; ko++; console.log(`❌ ${nom} : ${String(e && e.message || e).slice(0, 200)}`); return null; } };

const textes = {};
for (const [k, p] of Object.entries(F)) textes[k] = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
if (mut) {
  const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue : ' + mut); process.exit(2); }
  if (!textes[m[0]] || !textes[m[0]].includes(m[1])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
  textes[m[0]] = textes[m[0]].replace(m[1], m[2]);
}
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fiab1dec-')); require('./_i18n-copie.cjs').copierI18n(dir);
  const charger = async (cle, remplacements = {}) => {
    if (textes[cle] == null) return null;
    let s = textes[cle];
    for (const [rel, abs] of Object.entries(remplacements)) s = s.split(rel).join(JSON.stringify(pathToFileURL(abs).href));
    const f = path.join(dir, cle + '.mjs'); fs.writeFileSync(f, s);
    try { return await import(pathToFileURL(f).href); } catch (e) { console.log(`❌ ${cle} ne se charge pas : ${String(e && e.message || e).slice(0, 160)}`); n++; ko++; return null; }
  };
  try {
    // ── 1. Litige d'une vente payée ────────────────────────────────────────
    const L = await charger('litiges', { "'../api/_lib/achat-arrive-relais.js'": path.join(RACINE, 'api', '_lib', 'achat-arrive-relais.js') });
    essaie('litiges', () => {
      if (!L) { dit(false, 'src/litiges.js absent'); return; }
      const now = Date.parse('2026-12-01T12:00:00Z');
      const conv = '01a1ab5b-0000-7000-8000-000000000001';
      const vente = { transaction_id: 9001, conversation_id: conv, title: 'paire A', status: 'Retour initié', transaction_user_status: 'waiting', date: '2026-11-05T12:00:00Z' };
      const email = { id: 'email_inconnu_t1', subject: 'Action requise : problème avec la commande « paire A »', receivedAt: '2026-11-18T21:00:00Z', brut: `Voir https://www.vinted.fr/inbox/${conv}` };
      const base = { ventes: [vente], achats: [], emails: [email], etats: () => ({ s: 230 }), maintenant: now };
      const brut = L.litigesEnCours(base);
      dit(brut.lignes.some((l) => l.tx === '9001'), 'témoin : sans preuve de paiement, la vente « Retour initié » + e-mail « problème » est un litige ouvert', brut.lignes.map((l) => l.cle));
      const paye = L.litigesEnCours({ ...base, versee: (tx) => tx === '9001' });
      dit(!paye.lignes.some((l) => l.tx === '9001' || l.conv === conv), 'argent VERSÉ (e-mail « Transaction finalisée », relevé, 450) ⇒ plus de litige ouvert, même si la liste dit encore « Retour initié »', paye.lignes.map((l) => l.cle));
      const t450 = L.litigesEnCours({ ...base, emails: [], etats: (tx) => (tx === '9001' ? { s: 450 } : null) });
      dit(!t450.lignes.some((l) => l.tx === '9001'), 'détail de transaction 450 « Commande finalisée » ⇒ la liste périmée ne rouvre pas de litige', t450.lignes.map((l) => l.cle));
      const t450m = L.litigesEnCours({ ...base, etats: (tx) => (tx === '9001' ? { s: 450 } : null) });
      dit(!t450m.lignes.some((l) => l.tx === '9001'), 'détail 450 + e-mail « problème » relié ⇒ aucun litige', t450m.lignes.map((l) => l.cle));
      const autre = L.litigesEnCours({ ...base, versee: (tx) => tx === '9999' });
      dit(autre.lignes.some((l) => l.tx === '9001'), 'l’argent d’une AUTRE vente ne clôt rien (identité : le n° de transaction)', autre.lignes.map((l) => l.cle));
      // (1er déc., audit des données) Un 440 lu il y a des semaines, la liste muette : « à confirmer » avec son âge, jamais « Litige ».
      const venteMuette = { ...vente, transaction_id: 9003, conversation_id: 'c-9003', status: 'Le paiement a été validé' };
      const vieux = L.litigesEnCours({ ventes: [venteMuette], achats: [], emails: [], etats: () => ({ s: 440, cap: '2026-10-15T12:00:00Z' }), maintenant: now });
      const lv = vieux.lignes.find((l) => l.tx === '9003');
      dit(lv && lv.aConfirmer === true && lv.ageEtatJ === 47, '440 lu il y a 47 j, liste muette ⇒ « à confirmer » avec son âge', lv && { a: lv.aConfirmer, j: lv.ageEtatJ });
      const frais = L.litigesEnCours({ ventes: [venteMuette], achats: [], emails: [], etats: () => ({ s: 440, cap: '2026-11-30T12:00:00Z' }), maintenant: now });
      dit(frais.lignes.some((l) => l.tx === '9003' && !l.aConfirmer), '440 lu hier ⇒ litige (retour) sûr', frais.lignes.map((l) => [l.cle, l.aConfirmer]));
      const sansDate = L.litigesEnCours({ ventes: [venteMuette], achats: [], emails: [], etats: () => ({ s: 440 }), maintenant: now });
      dit(sansDate.lignes.some((l) => l.tx === '9003' && l.aConfirmer && l.ageEtatJ == null), '440 sans date de lecture ⇒ « à confirmer » (pas su ≠ oui)');
      const achat = L.litigesEnCours({ ventes: [], achats: [{ ...vente, transaction_id: 9002 }], emails: [], etats: () => null, versee: () => true, maintenant: now });
      dit(achat.lignes.some((l) => l.tx === '9002'), 'un ACHAT en retour n’est pas clos par « argent versé » (notion de vendeur)', achat.lignes.map((l) => l.cle));
    });

    // ── 2. Annonce Vestiaire sans compte ─────────────────────────────────────
    const S = await charger('sources', { "'../ebay/espace.js'": path.join(RACINE, 'src', 'ebay', 'espace.js') });   // (24 déc.) sources.js lit aussi les observateurs eBay
    essaie('vestiaire', () => {
      if (!S || typeof S.annoncesVestiaire !== 'function') { dit(false, 'src/articles/sources.js illisible'); return; }
      const items = { 72989201: { statut: 'published', compte: '', titre: 'paire B', vuAt: '2026-11-02T20:00:00Z' }, 72990242: { statut: 'published', compte: '37451417', titre: 'paire C' }, 70000001: { statut: 'published', compte: '' } };
      const ventes = { 72989201: { productId: '72989201', compte: '37451417', etat: 'CANCELLED' }, 70000001: { productId: '70000001', compte: '111' }, 70000002: { productId: '70000001', compte: '222' } };
      const cDe = typeof S.compteVcAnnonce === 'function' ? (id, it) => S.compteVcAnnonce(id, it, ventes) : null;
      dit(!!cDe, '`compteVcAnnonce` existe (le compte par identité)');
      const L2 = S.annoncesVestiaire(items, { etatDe: () => 'en-ligne', numeroDe: () => '', compteDe: cDe });
      const a = L2.find((x) => x.id === '72989201');
      dit(a && a.compte === '37451417' && a.pseudo, 'annonce lue sans compte ⇒ le compte de SA vente (même article), même annulée', a);
      dit(L2.find((x) => x.id === '72990242').compte === '37451417', 'un compte lu reste le sien');
      const b = L2.find((x) => x.id === '70000001');
      dit(b && b.compte === '', 'deux ventes du même article sur deux comptes ⇒ aucun compte (jamais choisi au hasard)', b);
      dit(cDe ? S.compteVcAnnonce('123', { compte: '' }, null) === '' : false, 'ventes pas lues ⇒ aucun compte (rien deviné)');
      const eg = sansCommentaires(textes.egalite);
      dit(/compteDe:\s*\(id, it\) => compteVcAnnonce\(id, it,/.test(eg), 'l’écran Annonces passe la règle d’identité à la lecture Vestiaire');
      const an = textes.annonces || '';
      dit(/g\.cle === 'sans' && ouvertG \? <p[^>]*data-ad-phrase-sans-compte[^>]*>\{tr\('egalite\.groupe\.sansCompteRaison'\)\}/.test(an), 'le groupe « Sans compte » n’est jamais muet : une phrase dit pourquoi et le geste');
    });

    // ── 3. Ventes sans N° ───────────────────────────────────────────────────
    const M = await charger('modele', { "'../ventesVerre.js'": path.join(RACINE, 'src', 'ventesVerre.js') });
    essaie('ventes', () => {
      if (!M) { dit(false, 'modeleVentes absent'); return; }
      dit(M.rangeeEnvoyer({ cle: 'lbc:1', site: 'leboncoin', autreSite: true }).numAttendu === true, 'une vente Leboncoin/Vestiaire/eBay sans N° dit « N° en attente » (plus de silence)');
      dit(M.rangeeEnvoyer({ cle: 'lbc:2', site: 'leboncoin', autreSite: true, num: '42' }).numAttendu === false, 'N° posé ⇒ rien');
      const c = sansCommentaires(textes.compta);
      dit(!/vinted_annonce_numeros', \{\}\) \|\| \{\}\)\[x\.(x\.)?itemId\]/.test(c), 'Colis ne cherche plus le N° d’une vente Leboncoin dans les fiches VINTED');
      dit((c.match(/numVenteLbc\(/g) || []).length >= 3 && /const numVenteLbc = \(itemId\) => \{[^\n]*numeroLbcIdentite\(\{ itemId \}/.test(c), 'les rangées Leboncoin (Ventes, tournée, carte) prennent le N° par `numeroLbcIdentite`');
    });

    // ── 1bis + 4. Les gardes de l'écran ─────────────────────────────────────
    essaie('écran', () => {
      const c = sansCommentaires(textes.compta);
      dit(/return litigesEnCours\(\{[\s\S]{0,1600}?versee: \(tx\) => !!\(versements && tx != null && versements\[String\(tx\)\]\)/.test(c), 'Ventes passe l’argent VERSÉ à la règle des litiges');
      dit(/const quandJ = [^\n]*fraisV \? tr\('envois\.aConfirmer'[^\n]*verif \? tr\('journee\.limiteInconnue'\)/.test(c), 'Ma journée : un colis « à vérifier » nomme ce qui est inconnu (Vinted pas relu sur CE compte, ou date limite jamais reçue)');
      dit(!/const quandJ = [^\n]*journee\.limiteAVerifier'/.test(c), 'Ma journée ne dit plus « à vérifier sur Vinted »');
    });
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  }
  console.log(`\n${n - ko}/${n} contrôles verts.`);
  process.exit(ko ? 1 : 0);
})();
