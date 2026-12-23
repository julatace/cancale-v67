// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — MODÈLES DE DESCRIPTION PAR SITE ET FICHE DEPUIS LA PHOTO (9 déc. 2026, lot modeles-fiche-photo)
//
//  EXÉCUTE les vraies règles (aucune copie), sur des données INVENTÉES (dépôt public) :
//    M · src/modelesSite.js (+ src/modelesDescription.js) : le remplissage par l'ARTICLE, un champ inconnu reste
//        visible, un seul défaut par site, l'ordre modèle > marque > site > défaut, jamais un texte écrit remplacé ;
//    P · src/fichePhoto/regles.js (+ src/iaNavigateur.js) : la PORTE « IA du navigateur absente ⇒ se tait » (aucune
//        session ouverte), téléphone ⇒ rien, toujours une proposition validée par SON toucher, jamais de prix ;
//    B · les branchements (eBay, Vinted, synchronisation, lazySur, textes traduits).
//
//  `--prouve` (CLAUDE.md §6.1) : (1) les mêmes contrôles sur origin/main (ou `--avant <ref>`) doivent être ROUGES ;
//  (2) chaque MUTATION des règles, une à la fois sur une copie, doit rendre au moins un contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

async function charger(racine) {
  const imp = async (rel) => { try { return await import(pathToFileURL(path.join(racine, rel)).href + '?t=' + Date.now() + Math.random()); } catch (e) { return { __erreur: String(e && e.message || e).slice(0, 200) }; } };
  // (23 déc., intégration IA) « pas su » ferme l'IA (plan-regle.js `iaPermise`) : le banc publie une offre qui la comprend (19,99 €).
  try { const PO = await import(pathToFileURL(path.join(racine, 'src/abonnement/porteIa.js')).href); if (typeof PO.poserPlanIA === 'function') PO.poserPlanIA('pro'); } catch (_) {}
  return { S: await imp('src/modelesSite.js'), D: await imp('src/modelesDescription.js'), P: await imp('src/fichePhoto/regles.js') };
}
const lire = (racine, rel) => { try { return fs.readFileSync(path.join(racine, rel), 'utf8'); } catch (_) { return ''; } };

// Un navigateur INVENTÉ : `api` (le LanguageModel) ou rien ; compte les sessions ouvertes et les questions posées.
function fauxNavigateur({ api = true, image = 'available', reponse = null } = {}) {
  const compte = { create: 0, prompt: 0, recu: null };
  if (!api) return { w: {}, compte };
  const LanguageModel = {
    availability: async (o) => (o && Array.isArray(o.expectedInputs) && o.expectedInputs.some((x) => x.type === 'image') ? image : 'available'),
    create: async () => { compte.create++; return { prompt: async (m) => { compte.prompt++; compte.recu = m; return JSON.stringify(reponse || {}); }, destroy() {} }; },
  };
  return { w: { LanguageModel }, compte };
}
const ORDI = { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36', maxTouchPoints: 0 };
const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', maxTouchPoints: 5 };
const IMAGE = { taille: 3, type: 'image/jpeg' };   // un Blob inventé : le faux modèle ne le lit pas

async function controles(racine, silencieux) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, msg, d) => { if (c) ok++; else { ko++; rouges.push(msg); } if (!silencieux) console.log((c ? '✅ ' : '❌ ') + msg + (!c && d ? '  → ' + String(d).slice(0, 240) : '')); };
  const essai = async (msg, f) => { try { const r = await f(); dit(r === true, msg, r === true ? '' : JSON.stringify(r)); } catch (e) { dit(false, msg, e && e.message); } };
  const { S, D, P } = await charger(racine);
  dit(typeof S.remplirArticle === 'function' && typeof S.descriptionPourSite === 'function', 'M0 · src/modelesSite.js se charge', S.__erreur);
  dit(typeof P.proposerDepuisPhoto === 'function' && typeof P.etatPhoto === 'function', 'P0 · src/fichePhoto/regles.js se charge', P.__erreur);

  // ── M · le remplissage ──
  const ART = { marque: 'Nike', modele: 'Air Max 90', taille: '42', etat: 'Très bon état', numero: '27', titre: 'Nike Air Max 90', couleurs: ['Blanc'] };
  await essai('M1 · les champs connus de l’ARTICLE sont posés, accents ou pas ({modèle} = {modele})', () => {
    const r = S.remplirArticle('{marque} {modèle} / {modele} · T{taille} · {état} · {couleur} · {N°}', ART);
    return r.texte === 'Nike Air Max 90 / Air Max 90 · T42 · Très bon état · Blanc · N°27' && r.manques.length === 0 ? true : r;
  });
  await essai('M2 · un champ que l’article ne connaît pas RESTE écrit, il est nommé, et la garde du dépôt le voit', async () => {
    const r = S.remplirArticle('Défauts : {défauts}. Type : {type}.', ART);
    const G = await import(pathToFileURL(path.join(racine, 'src/depot/regles.js')).href);
    return r.texte === 'Défauts : {defauts}. Type : {type}.' && r.manques.join('|') === 'defauts|type' && G.variablesRestantes(r.texte).join('|') === 'defauts|type' ? true : r;
  });
  await essai('M3 · rien n’est inventé : article vide ⇒ le texte ne change pas, tout est « à compléter »', () => {
    const r = S.remplirArticle('{marque} {modèle} {taille} {état} {défauts} {N°}', {});
    return r.texte === '{marque} {modele} {taille} {etat} {defauts} {N°}' && r.manques.length === 6 ? true : r;
  });
  await essai('M4 · un nom inconnu reste aussi, dans `inconnues` (jamais effacé)', () => {
    const r = S.remplirArticle('Semelle {semelle} · {marque}', ART);
    return r.texte === 'Semelle {semelle} · Nike' && r.inconnues.includes('semelle') ? true : r;
  });
  await essai('M5 · {défauts} posé quand l’ARTICLE le connaît (liste ou texte)', () => {
    const a = S.remplirArticle('{défauts}', { defauts: ['tache au talon', 'lacet usé'] }).texte;
    const b = S.remplirArticle('{defauts}', { defauts: 'aucun' }).texte;
    return a === 'tache au talon, lacet usé' && b === 'aucun' ? true : { a, b };
  });
  const L0 = [{ id: 'a', nom: 'A', texte: 'A {marque}', majAt: '2026-12-01' }, { id: 'b', nom: 'B', texte: 'B {taille} {défauts}', majAt: '2026-12-02' },
    { id: 'm', nom: 'M', texte: 'Spécial {marque}', portee: 'marque', marque: 'Nike', majAt: '2026-11-01' }, { id: 'd', nom: 'D', texte: 'Défaut général {marque}', portee: 'defaut', majAt: '2026-11-01' }];
  await essai('M6 · UN modèle par défaut par site : poser B sur eBay le retire de A, A garde Vinted', () => {
    let l = S.poserDefautSite(L0, 'a', 'ebay', true); l = S.poserDefautSite(l, 'a', 'vinted', true); l = S.poserDefautSite(l, 'b', 'ebay', true);
    const A = l.find((x) => x.id === 'a'), B = l.find((x) => x.id === 'b');
    return JSON.stringify(A.defautPour) === '["vinted"]' && JSON.stringify(B.defautPour) === '["ebay"]' && S.modeleDuSite(l, 'ebay').id === 'b' ? true : l;
  });
  await essai('M7 · rangé puis relu (`lireModeles`) : `defautPour` survit, un site inconnu tombe', () => {
    const l = D.lireModeles([{ id: 'x', texte: 'X', defautPour: ['ebay', 'depop', 'leboncoin'] }]);
    return JSON.stringify(l[0].defautPour) === '["ebay","leboncoin"]' ? true : l;
  });
  await essai('M8 · l’ordre : marque > défaut du SITE > défaut général ; un autre site ne prend pas le défaut d’eBay', () => {
    const l = S.poserDefautSite(L0, 'b', 'ebay', true);
    const e1 = S.descriptionPourSite(l, { ...ART, marque: 'Adidas' }, 'ebay');
    const e2 = S.descriptionPourSite(l, ART, 'ebay');
    const e3 = S.descriptionPourSite(l, { marque: 'Adidas' }, 'leboncoin');
    const e4 = S.descriptionPourSite(L0.filter((m) => !m.portee), { marque: 'Adidas' }, 'vestiaire');
    return e1 && e1.modeleId === 'b' && e1.portee === 'site' && e1.texte === 'B 42 {defauts}' && e1.manques.join() === 'defauts'
      && e2 && e2.modeleId === 'm' && e3 && e3.modeleId === 'd' && e4 === null ? true : { e1, e2, e3, e4 };
  });
  await essai('M9 · à la création : une description déjà écrite n’est JAMAIS remplacée', () => {
    const l = S.poserDefautSite(L0, 'b', 'ebay', true);
    const A2 = { ...ART, marque: 'Adidas' };
    const vide = S.descriptionACreation(l, A2, 'ebay', '  ');
    const ecrite = S.descriptionACreation(l, A2, 'ebay', 'Mon texte');
    return vide && vide.modeleId === 'b' && ecrite === null ? true : { vide, ecrite };
  });

  // ── P · la photo ──
  await essai('P1 · PORTE : aucune IA du navigateur ⇒ « absente », AUCUNE session ouverte', async () => {
    const f = fauxNavigateur({ api: false });
    const e = await P.etatPhoto({ w: f.w, n: ORDI });
    const r = await P.proposerDepuisPhoto({ image: IMAGE, w: f.w, n: ORDI });
    return e === 'absente' && r.ok === false && r.raison === 'absente' ? true : { e, r };
  });
  await essai('P2 · PORTE : l’API sans entrée image ici ⇒ « absente », create() jamais appelé', async () => {
    const f = fauxNavigateur({ image: 'unavailable', reponse: { marque: 'Nike' } });
    const e = await P.etatPhoto({ w: f.w, n: ORDI });
    const r = await P.proposerDepuisPhoto({ image: IMAGE, w: f.w, n: ORDI });
    return e === 'absente' && r.raison === 'absente' && f.compte.create === 0 && f.compte.prompt === 0 ? true : { e, r, c: f.compte };
  });
  await essai('P3 · téléphone ⇒ « mobile » (aucune mention d’IA), rien n’est appelé', async () => {
    const f = fauxNavigateur({ reponse: { marque: 'Nike' } });
    const e = await P.etatPhoto({ w: f.w, n: IPHONE });
    const r = await P.proposerDepuisPhoto({ image: IMAGE, w: f.w, n: IPHONE });
    return e === 'mobile' && r.ok === false && f.compte.create === 0 ? true : { e, r, c: f.compte };
  });
  await essai('P4 · IA prête : la photo part AU MODÈLE LOCAL, la proposition revient (marque, type, couleur, titre)', async () => {
    const f = fauxNavigateur({ reponse: { marque: 'Nike', type: 'Baskets', couleur: 'Blanc', titre: 'Nike Air Max 90 blanche' } });
    const r = await P.proposerDepuisPhoto({ image: IMAGE, w: f.w, n: ORDI });
    const contenu = f.compte.recu && f.compte.recu[0] && f.compte.recu[0].content;
    return r.ok && r.proposition.marque === 'Nike' && r.proposition.titre === 'Nike Air Max 90 blanche' && f.compte.create === 1
      && Array.isArray(contenu) && contenu.some((x) => x.type === 'image' && x.value === IMAGE) ? true : { r, c: f.compte };
  });
  await essai('P5 · JAMAIS de prix : clé « prix » ignorée, prix retiré du titre', async () => {
    const f = fauxNavigateur({ reponse: { marque: 'Nike', titre: 'Nike Air Max 90 — 45 €', prix: '45', couleur: '30 euros' } });
    const r = await P.proposerDepuisPhoto({ image: IMAGE, w: f.w, n: ORDI });
    const tout = JSON.stringify(r.proposition || {});
    return r.ok && !('prix' in r.proposition) && !/€|euro|45|30/i.test(tout) && r.proposition.titre === 'Nike Air Max 90' && !('couleur' in r.proposition) ? true : r;
  });
  await essai('P6 · toujours une PROPOSITION : tout arrive « proposé », SON toucher valide un champ à la fois', () => {
    const p = P.enPropositions({ marque: 'Nike', type: 'Baskets', prix: '40' });
    const v1 = P.valider(p, 'marque');
    const v2 = P.valider(v1.propositions, 'marque');
    const v3 = P.valider(p, 'prix');
    return Object.values(p).every((x) => x.etat === 'propose') && !('prix' in p) && JSON.stringify(v1.patch) === '{"marque":"Nike"}'
      && v1.propositions.marque.etat === 'valide' && v1.propositions.type.etat === 'propose' && !Object.keys(v2.patch).length && !Object.keys(v3.patch).length
      && JSON.stringify(P.valider(p, 'type').patch) === '{"categorie":"Baskets"}' ? true : { p, v1, v2, v3 };
  });
  await essai('P7 · réponse vide ou illisible ⇒ « rien de sûr », jamais un champ inventé', async () => {
    const f = fauxNavigateur({ reponse: { marque: 'inconnue', type: '', couleur: 'N/A', titre: '' } });
    const r = await P.proposerDepuisPhoto({ image: IMAGE, w: f.w, n: ORDI });
    return r.ok === false && r.raison === 'forme' ? true : r;
  });

  // ── B · les branchements ──
  const REG = lire(racine, 'src/fichePhoto/regles.js'), IA = lire(racine, 'src/iaNavigateur.js');
  dit(!!REG && !/fetch\(|['"`]\/api\/|https?:\/\/[^'"`\s]*\/api\/|apiKey|api_key|Authorization/i.test(REG + IA),   // (23 déc.) un import « ../api/_lib/plan-regle.js » (la règle d'offre) n'est pas un appel réseau
     'B1 · §2.9 : aucune clé, aucun service, rien ne part de l’appareil (regles.js, iaNavigateur.js)');
  const PF = lire(racine, 'src/depot/PreparerFiche.jsx');
  dit(/descriptionPourSite\(modeles, ficheVue, 'vinted'\)/.test(PF) && /lazySur\(\(\) => import\('\.\.\/fichePhoto\/FicheDepuisPhoto\.jsx'\)\)/.test(PF) && !/React\.lazy/.test(PF),
    'B2 · Préparer la fiche (Vinted) : modèle par défaut de Vinted, fiche depuis la photo par lazySur (jamais React.lazy)');
  const EB = lire(racine, 'src/ecrans/Ebay.jsx');
  dit(/<ChipsModeles site="ebay" valeur=\{desc\}/.test(EB), 'B3 · eBay, nouvelle annonce : le modèle par défaut d’eBay se pose dans la description vide');
  let APP = ''; try { APP = require(path.join(racine, 'scripts', '_source-app.cjs')).sourceAppDe(path.join(racine, 'src', 'App.jsx')); } catch (_) { APP = lire(racine, 'src/App.jsx'); }
  dit(/'vrm_modeles_desc'/.test(APP) && /function ChipsModeles\(\{[^}]*site[^}]*\}\)[\s\S]{0,400}onCloudReady\(f\)[\s\S]{0,400}site=\{site\}/.test(APP),
    'B4 · synchronisés (SYNC_KEYS `vrm_modeles_desc`), relus par onCloudReady, le site passé jusqu’à la rangée');
  const UI = lire(racine, 'src/fichePhoto/FicheDepuisPhoto.jsx');
  dit(/etat !== 'pret'[\s\S]{0,200}tr\('fp\.absente'\)/.test(UI) && /etat === 'mobile'\) return null/.test(UI), 'B5 · l’écran : absente ⇒ la phrase seule (aucun bouton), téléphone ⇒ rien');
  const fr = lire(racine, 'src/i18n/langues/fr/modelesFiche.js');
  const langues = ['en', 'es', 'it', 'de'].map((l) => lire(racine, `src/i18n/langues/${l}/modelesFiche.js`));
  const cles = [...fr.matchAll(/"((?:fp|mfs)\.[^"]+)"/g)].map((m) => m[1]);
  dit(cles.length >= 20 && /IA du navigateur absente sur cet appareil/.test(fr) && langues.every((t) => cles.every((k) => t.includes('"' + k + '"'))), 'B6 · textes par tr() : fr, puis en/es/it/de (« IA du navigateur absente sur cet appareil »)');
  return { ok, ko, rouges };
}

const MUTATIONS = [
  ['un champ manquant effacé (inventé vide)', 'src/modelesSite.js', "if (!val[k]) { if (!manques.includes(k)) manques.push(k); return '{' + k + '}'; }", "if (!val[k]) return '';"],
  ['trou laissé sous une forme que la garde ne voit pas', 'src/modelesSite.js', "return '{' + k + '}'; }", 'return tout; }'],
  ['deux défauts sur un site', 'src/modelesSite.js', 'const l = (m.defautPour || []).filter((x) => x !== site);', 'const l = (m.defautPour || []).slice();'],
  ['texte écrit remplacé à la création', 'src/modelesSite.js', 'if (str(descriptionActuelle)) return null;', ''],
  ['défaut du site oublié', 'src/modelesSite.js', "else if (duSite) { m = duSite; portee = 'site'; }", ''],
  ['defautPour perdu à la relecture', 'src/modelesDescription.js', '...(defautPour.length ? { defautPour } : {})', ''],
  ['porte image supposée', 'src/fichePhoto/regles.js', "return (await imageDisponible({ w })) ? 'pret' : 'absente';", "return 'pret';"],
  ['porte retirée de proposer', 'src/fichePhoto/regles.js', "if (etat !== 'pret') return { ok: false, raison: etat };", ''],
  ['téléphone non reconnu', 'src/fichePhoto/regles.js', "if (appareilMobile(n)) return 'mobile';", ''],
  ['prix gardé', 'src/fichePhoto/regles.js', 'if (RE_PRIX.test(v)) {', 'if (false) {'],
  ['validation sans proposition', 'src/fichePhoto/regles.js', "if (!p || p.etat !== 'propose' || !CIBLE_CHAMP[champ])", 'if (!p)'],
];

const copieArbre = (src) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mfp-'));
  cp.execSync(`cp -r ${JSON.stringify(path.join(src, 'src'))} ${JSON.stringify(path.join(src, 'scripts'))} ${JSON.stringify(d)}/`);
  fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  return d;
};

(async () => {
  const prouve = process.argv.includes('--prouve');
  console.log('— Modèles par site et fiche depuis la photo, sur ' + RACINE);
  const r = await controles(RACINE, false);
  console.log(`\n${r.ko ? '❌' : '✅'} audit-modeles-fiche-photo : ${r.ok} vert(s), ${r.ko} rouge(s)`);
  if (!prouve) process.exit(r.ko ? 1 : 0);
  const ia = process.argv.indexOf('--avant'); const avant = ia > 0 ? process.argv[ia + 1] : 'origin/main';
  const dAv = fs.mkdtempSync(path.join(os.tmpdir(), 'mfp-avant-'));
  cp.execSync(`git -C ${JSON.stringify(RACINE)} archive ${avant} src scripts | tar -x -C ${JSON.stringify(dAv)}`);
  fs.writeFileSync(path.join(dAv, 'package.json'), '{"type":"module"}');
  const av = await controles(dAv, true);
  const avRouge = av.ko > 0;
  console.log(`${avRouge ? '✅' : '❌'} sur ${avant} : ${av.ko} rouge(s) (doit être > 0)`);
  let tenues = 0;
  for (const [nom, f, de, vers] of MUTATIONS) {
    const d = copieArbre(RACINE);
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable dans ${f}`); continue; }
    fs.writeFileSync(p, s.replace(de, vers));
    const m = await controles(d, true);
    if (m.ko > 0) { tenues++; console.log(`✅ mutation « ${nom} » ⇒ rouge (${m.rouges[0]})`); } else console.log(`❌ mutation « ${nom} » : tout reste vert`);
    fs.rmSync(d, { recursive: true, force: true });
  }
  fs.rmSync(dAv, { recursive: true, force: true });
  const bon = avRouge && tenues === MUTATIONS.length;
  console.log(`\n${bon ? '✅' : '❌'} --prouve : ${tenues}/${MUTATIONS.length} mutations rougissent, avant ${avRouge ? 'rouge' : 'VERT'}`);
  process.exit(r.ko || !bon ? 1 : 0);
})();
