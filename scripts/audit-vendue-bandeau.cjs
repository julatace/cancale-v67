// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA RANGÉE « VENDUE SUR X » DE MA JOURNÉE NE PROPOSE QUE CE QUI RESTE À FAIRE (20 déc., bug de Julien)
//  Julien, à l'ordinateur : « pourquoi vendu sur Vinted, Adidas Spezial vert 39,5 […] pareil les Shox, ça fait que me proposer
//  ça tout en haut en défilé. C'est assez chiant, faut que je mette fait, ça me propose même d'imprimer le bordereau […] alors
//  que la vente a été expédiée depuis très longtemps. Si j'ouvre Le Bon Coin, ça va rien me faire […] alors que les annonces ne
//  sont même plus en ligne. »
//  SES cas, rejoués avec des données INVENTÉES de la même forme (dépôt public) : une annonce Leboncoin au dernier état capté
//  « active » (vue en septembre), une lecture complète de « Mes annonces » (`lbc_listings.lectures`), une vente Vinted prouvée.
//  Les VRAIES règles, chargées depuis le dépôt : src/retrait/aMontrer.js, src/enLigneLbc.js, src/retirerPartout.js,
//  api/_lib/retrait-guide.js.
//   V1 Adidas Spezial vendue sur Vinted il y a des semaines, expédiée et livrée, son annonce Leboncoin ABSENTE de la dernière
//      lecture complète (< 24 h) ⇒ aucune carte, la vente est « retirée partout » toute seule, aucun « Imprimer » ;
//   V2 Shox, le même cas ⇒ rien ;
//   V3 une vente fraîche dont l'annonce Leboncoin EST dans la dernière lecture complète ⇒ UNE carte, « Retirer de Leboncoin » ;
//   V4 une vente fraîche, Leboncoin JAMAIS lu ⇒ rien dans la rangée (« pas su ») — la feuille la garde, « encore en ligne » ;
//   V5 lecture complète vieille de plus de 24 h ⇒ rien ; eBay : lecture complète fraîche ⇒ proposé, partielle ou vieille ⇒ rien ;
//      Vinted : ouverte dans un dressing frais ⇒ proposé, masquée ⇒ constatée ;
//   V6 SON « C'est fait », une vente « pas sûre », une pause faite par l'extension ⇒ rien dans la rangée ;
//   V7 « Imprimer le bordereau » seulement pour un N° à EXPÉDIER (publication de Ventes fraîche) ; parti, vieux, pas su ⇒ jamais ;
//   V8 la place n'est réservée (1re image) que pour une annonce prouvée en ligne ;
//   V9 le câblage : Ma journée calcule la preuve de chaque site et la liste la porte ; la feuille garde le bouton d'impression
//      derrière la règle ; la rangée ne montre que `ventesAMontrer` (plus de « Fait », plus de « Retraits à jour »).
//  `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const H = 3600000, J = 24 * H;
const LBC = 'aaaaaaaa-1111-4222-8333-444444444444';

async function chargerRegles(mut = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vendue-bandeau-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
  fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
  const lib = path.join(RACINE, 'api', '_lib');
  for (const f of fs.readdirSync(lib)) if (f.endsWith('.js')) { let t = fs.readFileSync(path.join(lib, f), 'utf8'); if (mut['api/_lib/' + f]) t = mut['api/_lib/' + f](t); fs.writeFileSync(path.join(dir, 'api', '_lib', f), t); }
  fs.cpSync(path.join(RACINE, 'src'), path.join(dir, 'src'), { recursive: true, filter: (s) => fs.statSync(s).isDirectory() || s.endsWith('.js') });
  for (const [k, f] of Object.entries(mut)) if (k.startsWith('src/')) { const p = path.join(dir, k); fs.writeFileSync(p, f(fs.readFileSync(p, 'utf8'))); }
  const imp = (p) => import(pathToFileURL(path.join(dir, p)).href);
  return { am: await imp('src/retrait/aMontrer.js'), rp: await imp('src/retirerPartout.js'), g: await imp('api/_lib/retrait-guide.js'), fr: (await imp('src/i18n/langues/fr/retraitGuide.js')).default, dir };
}

// ── SES CAS (inventés, la forme de la base) ──────────────────────────────────────────────────────────────────────────────
// Une annonce Leboncoin telle que `lbc_listings.items` la range : dernier état capté « active », vue en septembre.
const adLbc = (id, titre, vue) => ({ id, subject: titre, status: 'active', account: 'lbc-account:' + LBC, seenAt: new Date(vue).toISOString(), url: `https://www.leboncoin.fr/vi/${id}.htm` });
// La lecture complète de « Mes annonces » de SON compte (`lbc_listings.lectures`), avec ses `ids`.
const lecture = (at, ids) => ({ ['lbc-account:' + LBC]: { at: new Date(at).toISOString(), total: ids.length, n: ids.length, ids } });

function donnees(R, t, { lectures = 'fraiche', ebay = null, vinted = null } = {}) {
  const ads = {
    adidas: adLbc('2600000031', 'Adidas Spezial vert 39,5', t - 90 * J),
    shox: adLbc('2600000044', 'Nike Shox TL 42', t - 80 * J),
    fraiche: adLbc('2600000052', 'New Balance 550 41', t - 3 * H),
    jamais: adLbc('2600000060', 'Asics Gel 1130 43', t - 2 * H),
  };
  // La dernière lecture complète (il y a 2 h) porte 9 annonces, dont la fraîche ; ni l'Adidas, ni la Shox.
  const enLecture = ['2600000052', '2600000060', '2600000901', '2600000902', '2600000903', '2600000904', '2600000905', '2600000906', '2600000907'];
  const lec = lectures === 'fraiche' ? lecture(t - 2 * H, enLecture) : lectures === 'vieille' ? lecture(t - 3 * J, enLecture) : null;
  const enVente = () => true;   // la règle `<lbc-en-vente-regle>` : aucune n'est morte d'après son dernier état (le piège)
  const annonces = [], numeros = {}, ventes = [];
  const pose = (cle, num, opts = {}) => {
    const ad = ads[cle];
    // Leboncoin « jamais lu » : SON compte n'a aucune lecture complète (la vente N°60 seule — les autres ont la lecture).
    const L = opts.jamais ? null : lec;
    annonces.push({ id: ad.id, numero: num, plateforme: 'Leboncoin', compte: LBC, compteNom: 'Atelier Sophie', titre: ad.subject, active: true, capture: ad.seenAt,
      lien: ad.url, preuve: R.am.preuveLbc(ad, { enVente, lectures: L, maintenant: t }) });
    const idV = String(9105000000 + Number(num));
    numeros[idV] = { numero: num, accountId: '111' };
    annonces.push({ id: idV, numero: num, plateforme: 'Vinted', compte: '111', titre: ad.subject, active: false });
    ventes.push({ id: idV, numero: num, plateforme: 'Vinted', engagee: true, montant: { amount: '55.00' } });
  };
  pose('adidas', '31'); pose('shox', '44'); pose('fraiche', '52'); pose('jamais', '60', { jamais: true });
  if (ebay) {
    numeros['9105000070'] = { numero: '70', accountId: '111' };
    ventes.push({ id: '9105000070', numero: '70', plateforme: 'Vinted', engagee: true });
    annonces.push({ id: '330000000070', numero: '70', plateforme: 'eBay', compte: 'principal', titre: 'Puma Suede 44', active: true,
      preuve: R.am.preuveEbay({ active: true, complet: ebay.complet, capturedAt: t - ebay.age, maintenant: t }) });
  }
  if (vinted) {
    ventes.push({ id: '2600000080', numero: '80', plateforme: 'Leboncoin', engagee: true });
    numeros['9105000080'] = { numero: '80', accountId: '111' };
    annonces.push({ id: '9105000080', numero: '80', plateforme: 'Vinted', compte: '111', titre: 'Vans Old Skool 40', active: true,
      preuve: R.am.preuveVinted({ id: 9105000080, is_hidden: !!vinted.masquee }, { complete: true, lu: t - vinted.age, maintenant: t }) });
  }
  return { numeros, annonces, ventes, manques: [], memes: [] };
}

async function controles({ mut = {} } = {}) {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : (typeof d === 'string' ? d : JSON.stringify(d).slice(0, 700)) });
  let R;
  try { R = await chargerRegles(mut); } catch (e) { dit(false, 'les règles se chargent (src/retrait/aMontrer.js, src/retirerPartout.js, api/_lib/retrait-guide.js)', String(e && e.message)); return res; }
  try {
    const t = Date.now();
    const vues = (o = {}, g = {}) => {
      const liste = R.rp.listeRetirerPartout(donnees(R, t, o), t);
      const guide = R.g.guideRetraits(Object.assign({ liste, registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} }, g));
      return { liste, guide, montre: R.am.ventesAMontrer(guide) };
    };
    const nums = (m) => (m || []).map((v) => v.num).sort();
    const A = vues();
    const vente = (num) => (A.guide || []).find((v) => v.num === num);
    // V1 — l'Adidas.
    const ad = vente('31');
    dit(ad && ad.fini === true && ad.lignes.every((l) => l.etat === 'vu' && l.prouve === false) && !nums(A.montre).includes('31'),
      'V1 Adidas Spezial (vendue sur Vinted il y a des semaines) : son annonce Leboncoin absente de la dernière lecture complète ⇒ retrait CONSTATÉ, aucune carte', { ad, montre: nums(A.montre) });
    dit(!R.am.impressionProposee('31', { at: t - H, total: 1, liste: [{ num: '52', nom: 'New Balance 550' }] }, t),
      'V1 Adidas déjà expédiée (pas dans les colis À EXPÉDIER de Ventes) ⇒ jamais « Imprimer le bordereau »');
    // V2 — la Shox.
    const sx = vente('44');
    dit(sx && sx.fini === true && !nums(A.montre).includes('44'), 'V2 Shox, le même cas ⇒ rien dans la rangée', { sx, montre: nums(A.montre) });
    // V3 — la vente fraîche, annonce dans la lecture.
    const fr = (A.montre || []).find((v) => v.num === '52');
    dit(fr && fr.aProposer.length === 1 && fr.aProposer[0].site === 'leboncoin' && fr.aProposer[0].lien === 'https://www.leboncoin.fr/vi/2600000052.htm' && R.fr['rpg.carte.retirer.leboncoin'] === 'Retirer de Leboncoin',
      'V3 vente fraîche, annonce Leboncoin DANS la dernière lecture complète ⇒ une carte, « Retirer de Leboncoin », SON lien', fr);
    // V4 — Leboncoin jamais lu.
    const jm = vente('60');
    dit(jm && !jm.fini && jm.lignes[0].prouve === null && jm.lignes[0].etat === 'aFaire' && !nums(A.montre).includes('60'),
      'V4 vente fraîche, Leboncoin jamais lu ⇒ rien dans la rangée (la feuille la garde « encore à retirer » : pas su ≠ fait)', { jm, montre: nums(A.montre) });
    dit(JSON.stringify(nums(A.montre)) === '["52"]', 'V1-V4 la rangée de SES quatre ventes : la N°52 seule', nums(A.montre));
    // V6b — l'extension l'a mise en pause (registre relu) avant la prochaine lecture de Leboncoin : la carte s'en va seule.
    const pause = vues({}, { registre: { 'leboncoin:2600000052': { site: 'leboncoin', id: '2600000052', num: '52', etat: 'retiree', voulu: true, at: t - 60000 } } });
    dit(Array.isArray(pause.montre) && !pause.montre.length, 'V6 mise en pause par l\'extension (registre relu) ⇒ la carte s\'en va seule, sans « Fait »', nums(pause.montre));
    // V5 — lecture vieille, eBay, Vinted.
    const V = vues({ lectures: 'vieille' });
    dit(Array.isArray(V.montre) && !V.montre.length, 'V5 lecture complète de plus de 24 h ⇒ rien dans la rangée', nums(V.montre));
    const e1 = vues({ ebay: { complet: true, age: 2 * H } }), e2 = vues({ ebay: { complet: false, age: 2 * H } }), e3 = vues({ ebay: { complet: true, age: 30 * H } });
    const aEbay = (x) => (x.montre || []).some((v) => v.num === '70' && v.aProposer.some((l) => l.site === 'ebay'));
    dit(aEbay(e1) && !aEbay(e2) && !aEbay(e3), 'V5 eBay : lecture complète fraîche ⇒ proposé ; partielle ou de plus de 24 h ⇒ rien', { e1: nums(e1.montre), e2: nums(e2.montre), e3: nums(e3.montre) });
    const v1 = vues({ vinted: { age: H } }), v2 = vues({ vinted: { age: H, masquee: true } });
    const ligneV = (x) => ((x.guide || []).find((v) => v.num === '80') || { lignes: [] }).lignes.find((l) => l.site === 'vinted');
    dit((v1.montre || []).some((v) => v.num === '80') && ligneV(v2) && ligneV(v2).etat === 'vu' && !(v2.montre || []).some((v) => v.num === '80'),
      'V5 Vinted : ouverte dans un dressing frais ⇒ proposée ; masquée ⇒ constatée, rien', { v1: nums(v1.montre), v2: ligneV(v2) });
    // V6 — SON « C'est fait », pas sûr.
    const note = vues({}, { marques: { [R.g.cleMarque('leboncoin', LBC, '2600000052')]: { at: t - 60000, numero: '52' } } });
    dit(Array.isArray(note.montre) && !note.montre.length, 'V6 SON « C\'est fait » sur la N°52 ⇒ plus rien dans la rangée (VRM vérifie à la lecture)', nums(note.montre));
    const lp = R.rp.listeRetirerPartout(donnees(R, t), t);
    const ps = { ...lp, items: lp.items.filter((x) => x.num !== '52'), pasSurs: lp.items.filter((x) => x.num === '52').map((x) => ({ ...x, raison: 'email' })) };
    const gps = R.g.guideRetraits({ liste: ps, registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} });
    dit(Array.isArray(R.am.ventesAMontrer(gps)) && !R.am.ventesAMontrer(gps).length, 'V6 une vente « pas sûre » (vue par e-mail) ⇒ rien dans la rangée', nums(R.am.ventesAMontrer(gps)));
    dit(R.am.ventesAMontrer(null) === null, 'V6 guide pas su ⇒ « pas su » (null), jamais une rangée');
    // V7 — l'impression.
    const pub = (at, liste) => ({ at, total: liste.length, liste });
    dit(R.am.impressionProposee('52', pub(t - H, [{ num: '52' }]), t) && R.am.impressionProposee('12', pub(t - H, [{ num: '12+15' }]), t)
      && !R.am.impressionProposee('52', pub(t - 13 * H, [{ num: '52' }]), t) && !R.am.impressionProposee('52', null, t) && !R.am.impressionProposee('52', { at: t, total: 1 }, t) && !R.am.impressionProposee('52', pub(t, [{ num: '520' }]), t),
      'V7 « Imprimer » seulement pour un N° à expédier (un lot « 12+15 » compris) ; publication vieille, absente, sans liste, autre N° ⇒ jamais');
    // V8 — la place.
    const vide = R.rp.listeRetirerPartout(donnees(R, t, { lectures: 'vieille' }), t);
    // (29 déc., revue colis) + sur un site MONTRÉ (Vinted, eBay : `sitesGuideMontres`) et pas déjà « C'est fait » : une annonce
    // Leboncoin prouvée en ligne ne réserve plus la place (la rangée ne la montre plus), comme la carte.
    const eb = vues({ ebay: { complet: true, age: 2 * H } });
    const lEb = (eb.liste.items || []).find((e) => e.site === 'ebay' && e.prouve === true);
    const marqueEb = lEb ? { [R.g.cleMarque('ebay', lEb.compte, lEb.id)]: { at: t, numero: lEb.num } } : null;
    dit(!!lEb && R.am.listeAProposer(eb.liste) && !R.am.listeAProposer(A.liste) && !R.am.listeAProposer(vide) && !R.am.listeAProposer(null) && !R.am.listeAProposer(eb.liste, marqueEb),
      'V8 la place n\'est réservée que pour une annonce prouvée en ligne, sur un site montré, pas déjà « C\'est fait »', { eb: R.am.listeAProposer(eb.liste), lbc: R.am.listeAProposer(A.liste), sans: R.am.listeAProposer(vide), marque: marqueEb && R.am.listeAProposer(eb.liste, marqueEb) });
  } catch (e) { dit(false, 'les contrôles s\'exécutent', String(e && e.stack || e).slice(0, 500)); }
  // V9 — le câblage (commentaires retirés).
  const sans = (p) => fs.readFileSync(path.join(RACINE, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
  const cpt = (mut['src/ecrans/Comptabilite.jsx'] || ((x) => x))(sans('src/ecrans/Comptabilite.jsx'));
  const fe = (mut['src/retrait/FeuilleRetrait.jsx'] || ((x) => x))(sans('src/retrait/FeuilleRetrait.jsx'));
  dit(/preuve:\s*preuveLbc\(/.test(cpt) && /preuve:\s*\(\(\)\s*=>[^\n]*preuveEbay\(/.test(cpt) && /preuve:\s*preuveVinted\(/.test(cpt) && /preuve:\s*preuveVestiaire\(/.test(cpt) && /return\s+listeAProposer\(load\(RETIRER_CLE/.test(cpt),
    'V9 Ma journée pose la preuve « en ligne » de chaque site (Leboncoin, eBay, Vinted, Vestiaire) et ne réserve la place que sur elle');
  dit(/const\s+imprimer\s*=\s*v\.fini\s*&&\s*impressionProposee\(/.test(fe) && /\(imprimer\s*\?\s*<button[\s\S]{0,400}?data-rpg-imprimer/.test(fe) && (fe.match(/data-rpg-imprimer/g) || []).length === 1,
    'V9 la feuille : « Imprimer le bordereau » derrière la règle (un seul bouton)');
  dit(/const\s+l\s*=\s*ventesAMontrer\(guide\)/.test(fe) && !/rpg\.carte\.fait|rpg\.aJour|vrm_retrait_fini_vu/.test(fe),
    'V9 la rangée ne montre que `ventesAMontrer` : plus de « Fait », plus de « Retraits à jour », plus de « vu » par appareil');
  return res;
}

const MUTATIONS = {
  'la rangée oublie « prouvée en ligne »': { 'src/retrait/aMontrer.js': (t) => t.replace("l.prouve === true && (l.etat", "(l.etat") },
  'Leboncoin « à confirmer » compté comme en ligne': { 'src/retrait/aMontrer.js': (t) => t.replace("return e.etat === 'enligne' ? true :", "return e.etat === 'enligne' || e.etat === 'aconfirmer' ? true :") },
  'une ligne déjà constatée reste proposée (l\'ancienne carte « Fait »)': { 'src/retrait/aMontrer.js': (t) => t.replace("(l.etat === 'aFaire' ||", "(l.etat === 'vu' || l.etat === 'aFaire' ||").replace('guide.filter((v) => v && !v.fini)', 'guide.filter((v) => v)') },
  'impression sans regarder les colis à expédier': { 'src/retrait/aMontrer.js': (t) => t.replace("if (!num || !pub || typeof pub !== 'object' || !Array.isArray(pub.liste)) return false;", 'return true;') },
  'la liste ne porte plus la preuve': { 'src/retirerPartout.js': (t) => t.replace('if (l.preuve === true || l.preuve === false) o.prouve = l.preuve;', '') },
  'une annonce prouvée partie n\'est plus un retrait constaté': { 'api/_lib/retrait-guide.js': (t) => t.replace("if (it.prouve === false) return { etat: 'vu'", "if (false) return { etat: 'vu'") },
  'le guide perd la preuve': { 'api/_lib/retrait-guide.js': (t) => t.replace('prouve: e.prouve === true ? true : e.prouve === false ? false : null,', 'prouve: true,') },
  'Ma journée ne pose plus la preuve Leboncoin': { 'src/ecrans/Comptabilite.jsx': (t) => t.replace(/preuve:\s*preuveLbc\(/, 'x: preuveLbc(') },
  'la feuille propose l\'impression sans la règle': { 'src/retrait/FeuilleRetrait.jsx': (t) => t.replace(/const\s+imprimer\s*=\s*v\.fini\s*&&\s*impressionProposee\(/, 'const imprimer = v.fini || impressionProposee(') },
};

(async () => {
  const res = await controles();
  let ko = 0;
  for (const r of res) { console.log(`${r.ok ? '✓' : '✗'} ${r.m}${r.ok ? '' : '\n    ' + r.d}`); if (!r.ok) ko++; }
  console.log(`\n${res.length - ko}/${res.length} contrôles verts`);
  if (process.argv.includes('--prouve')) {
    let tenues = 0;
    for (const [nom, mut] of Object.entries(MUTATIONS)) {
      const r = await controles({ mut });
      const rouge = r.some((x) => !x.ok);
      console.log(`${rouge ? '✓ rougit' : '✗ RESTE VERT'} — mutation : ${nom}`);
      if (rouge) tenues++;
    }
    console.log(`${tenues}/${Object.keys(MUTATIONS).length} mutations attrapées`);
    if (tenues !== Object.keys(MUTATIONS).length) ko++;
  }
  process.exit(ko ? 1 : 0);
})();
