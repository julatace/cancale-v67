// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE CHIFFRE D'AFFAIRES À EXPÉDIER (17 déc., places-fixes)
//
//  Julien, 17 déc. : « quand j'ai des colis expédiés, je me mette le montant du chiffre d'affaires que j'ai à expédier ».
//  « À envoyer · 18 · 612 € » sur Ventes, et sous la courbe d'Aujourd'hui. Ce qui est vérifié :
//    A · la RÈGLE (src/ventes/montantAExpedier.js), exécutée : la somme des montants connus ; un montant inconnu (absent, nul,
//        autre devise) est COMPTÉ inconnu, jamais 0 ; une vente d'un compte hors des totaux n'entre nulle part ; rien de connu ⇒ « — » ;
//        une liste pas lue ⇒ null (pas su) ; jamais « ≥ » ni « au moins » ;
//    B · UNE seule règle « à expédier » : la publication somme la liste `toShip` (bâtie sur `aExpedier`) et les listes par site
//        déjà publiées, Ventes somme SES rangées (celles de « À envoyer ») ; le fichier de la règle ne juge aucune vente
//        (aucun statut lu) ; comptes sélectionnés (`horsTotauxOf`) ;
//    C · l'écran : la ligne de Ventes et celle d'Aujourd'hui passent par `texteMontant`, par `tr()`, sans « ≥ » ;
//    M · MUTATIONS : chaque affaiblissement de la règle ou du câblage ⇒ rouge.
//    node scripts/audit-montant-a-expedier.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

// ── A · la règle, exécutée (sur une COPIE du fichier, pour pouvoir la muter) ──
async function jugerRegle(source) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-mae-'));
  fs.mkdirSync(path.join(d, 'ventes'));
  // (24 déc., report dans le train) src/format.js lit désormais src/i18n/ : la copie importe le VRAI format.js (seule la règle est mutée).
  fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(d, 'ventes', 'montantAExpedier.js'), source.replace(/(['"])\.\.\/format\.js\1/, JSON.stringify(pathToFileURL(path.join(RACINE, 'src/format.js')).href)));
  const R = await import(pathToFileURL(path.join(d, 'ventes', 'montantAExpedier.js')).href + '?v=' + Math.random());
  const fautes = [];
  const ok = (c, l) => { if (!c) fautes.push(l); };
  // A1 la somme des connus
  let m = R.montantAExpedier([{ eur: 48 }, { eur: 32 }, { eur: 110.5 }]);
  ok(m && m.centimes === 19050 && m.connus === 3 && m.inconnus === 0, 'A1 la somme des montants connus (48 + 32 + 110,50 = 190,50)');
  // A2 un inconnu n'est pas 0 : il est compté inconnu, la somme reste celle des connus
  m = R.montantAExpedier([{ eur: 48 }, { eur: null }, { eur: 0 }, { eur: NaN }, { eur: -5 }]);
  ok(m && m.centimes === 4800 && m.connus === 1 && m.inconnus === 4, 'A2 un montant absent, nul ou négatif est INCONNU (jamais compté 0)');
  // A3 un compte hors des totaux n'entre nulle part (ni dans la somme, ni dans les inconnus)
  m = R.montantAExpedier([{ eur: 48 }, { eur: 500, horsTotaux: true }, { eur: null, horsTotaux: true }]);
  ok(m && m.centimes === 4800 && m.connus === 1 && m.inconnus === 0, 'A3 une vente d’un compte écarté ou personnel n’est pas comptée');
  // A4 rien de connu ⇒ « — » ; pas lu ⇒ null
  m = R.montantAExpedier([{ eur: null }, { eur: null }]);
  ok(m && m.centimes === null && m.inconnus === 2 && R.texteMontant(m) === '\u2014', 'A4 rien de connu ⇒ « — » (jamais « 0 € »)');
  ok(R.montantAExpedier(null) === null && R.montantAExpedier(undefined) === null, 'A5 une liste pas lue ⇒ null (pas su), jamais une somme');
  // A6 les montants par site : une autre devise ⇒ inconnu
  ok(R.eurVinted({ price: { amount: '48.0', currency_code: 'EUR' } }) === 48, 'A6 Vinted : le prix de la vente (objet {amount})');
  ok(R.eurVinted({ price: { amount: '48.0', currency_code: 'GBP' } }) === null, 'A6 Vinted : une autre devise ⇒ inconnu (jamais convertie)');
  ok(R.eurLeboncoin({ price: 4500 }) === 45 && R.eurLeboncoin({ price: '' }) === null, 'A6 Leboncoin : le prix en centimes ; vide ⇒ inconnu');
  ok(R.eurEbay({ eur: 54 }) === 54 && R.eurEbay({ eur: null, raison: 'devise USD' }) === null && R.eurEbay(null) === null, 'A6 eBay : ce que la vente rapporte (montantRecuEbay, le montant de la RANGÉE) ; autre devise ou frais pas lus ⇒ inconnu');
  { const d = R.autresDevises([{ autreDevise: { v: 10.1, devise: 'GBP' } }, { autreDevise: { v: 0.2, devise: 'GBP' } }, { eur: 5 }, { autreDevise: { v: 9, devise: 'USD' }, horsTotaux: true }]);
    ok(d.length === 1 && d[0].devise === 'GBP' && d[0].montant === 10.3, 'A6b un compte eBay en livres : son total à part, jamais mélangé aux euros'); }
  ok(R.montantAExpedier([{ eur: 5 }, { autreDevise: { v: 9, devise: 'GBP' } }]).n === 1, 'A6c … et elle n’est pas dite « montant inconnu » : son montant est écrit à côté');
  ok(R.eurVestiaire({ eur: 180.5 }) === 180.5 && R.eurVestiaire(null) === null, 'A6 Vestiaire : ce que Vestiaire verse ; pas su ⇒ inconnu');
  // A7 le texte : 6 chiffres lisibles, jamais « ≥ » ni « au moins »
  const t = R.texteMontant({ centimes: 12345678, connus: 1, inconnus: 3 });
  ok(/123.456.€/.test(t.replace(/\s/g, '.')) || /123[\s\u202f\u00a0]457/.test(t), 'A7 un montant à 6 chiffres s’écrit groupé (« 123 457 € ») : ' + JSON.stringify(t));
  ok(!/[≥]|au moins/i.test(t), 'A7 jamais « ≥ » ni « au moins » devant le montant');
  // A8 la publication relue sans confiance
  ok(R.lireMontantPublie({ centimes: 61200, connus: 17, inconnus: 1 }).centimes === 61200, 'A8 la publication relue');
  ok(R.lireMontantPublie({ centimes: 'x', connus: 2, inconnus: 0 }) === null && R.lireMontantPublie(null) === null, 'A8 une publication mal formée ⇒ null (pas su)');
  ok(R.lireMontantPublie({ centimes: null, connus: 0, inconnus: 3 }).centimes === null, 'A8 aucun connu publié ⇒ « — »');
  // (29 déc., revue « ventes ») les ventes dans une autre devise passent dans la publication (Aujourd'hui = Ventes : « 90 € + 40 £ »)
  { const p = R.lireMontantPublie({ centimes: 9000, connus: 3, inconnus: 0, autresDevises: [{ devise: 'GBP', montant: 40 }, { devise: 'EUR', montant: 5 }, { devise: 'x', montant: 3 }] });
    ok(p && Array.isArray(p.autres) && p.autres.length === 1 && p.autres[0].devise === 'GBP' && p.autres[0].montant === 40 && p.inconnus === 0, 'A8b une vente eBay en livres publiée dans SA devise (jamais « montant inconnu »), le reste écarté'); }
  fs.rmSync(d, { recursive: true, force: true });
  return fautes;
}

// ── B · le câblage, sur le source (commentaires retirés) ──
function jugerCablage({ regle, compta, ventes, journee, modele }) {
  const fautes = [];
  const ok = (c, l) => { if (!c) fautes.push(l); };
  const R = sansCommentaires(regle), C = sansCommentaires(compta), V = sansCommentaires(ventes), J = sansCommentaires(journee), M = sansCommentaires(modele);
  ok(!/aExpedier|transaction_user_status|status_title|statut|etat\s*===/.test(R.replace(/montantAExpedier/g, '')), 'B1 la règle du montant ne juge aucune vente (aucun statut lu : une seule règle « à expédier »)');
  // la liste `toShip` est bâtie sur `aExpedier` (la règle unique)
  const iTo = C.indexOf('const toShip = useMemo(');
  ok(iTo > 0 && /if \(!aExpedier\(o\)\) continue;/.test(C.slice(iTo, iTo + 3000)), 'B2 `toShip` reste bâtie sur `aExpedier`');
  // la publication somme `toShip` et les listes par site déjà publiées, rien d'autre
  const iPub = C.indexOf('v.montant = m ?');
  const bloc = iPub > 0 ? C.slice(Math.max(0, iPub - 1400), iPub) : '';
  ok(/montantAExpedier\(\[/.test(bloc), 'B3 la publication passe par `montantAExpedier`');
  ok(/\.\.\.toShip\.map\(/.test(bloc) && !/sales\.items/.test(bloc), 'B3 la publication somme `toShip` (la liste de `aExpedier`), jamais toutes les ventes');
  ok(/\.\.\.eb\.map\(/.test(bloc) && /\.\.\.lb\.map\(/.test(bloc) && /\.\.\.vc\.map\(/.test(bloc), 'B3 et les listes par site déjà publiées (eBay, Leboncoin, Vestiaire)');
  ok(/autreDevise:\s*ebDevise\(/.test(bloc) && /autresDevises:\s*autresDevisesEnv\(/.test(C.slice(iPub, iPub + 400)), 'B3c (29 déc.) eBay en £ / $ : `autreDevise` posé sur la rangée et publié par devise (la règle de Ventes)');
  ok(/eurEbay\(montantRecuEbay\(/.test(bloc), 'B3b (27 déc.) eBay : le montant de la rangée (reçu), pas le sous-total — le total est la somme des rangées');
  ok(/horsTotaux:\s*!!\(t\.o && horsTotauxOf\(t\.o\)\)/.test(bloc), 'B4 comptes sélectionnés : `horsTotauxOf` posé sur chaque vente Vinted');
  ok(/if \(!eb \|\| !lb \|\| !vc\) v\.montant = null;/.test(bloc), 'B5 un site pas lu ⇒ pas de montant (jamais une somme incomplète présentée comme complète)');
  ok(/JSON\.stringify\(avant\.montant \|\| null\) !== JSON\.stringify\(v\.montant \|\| null\)/.test(C), 'B6 un montant changé est republié');
  // les rangées portent le montant de LEUR prix, et `horsTotaux`
  ok(/eur:\s*Number\.isFinite\(f\.eur\)/.test(M) && /horsTotaux:\s*f\.horsTotaux === true/.test(M), 'B7 la rangée porte `eur` et `horsTotaux`');
  ok(/rangeeEnvoyer\(\{ cle, site: 'vinted', eur: o \? eurVinted\(o\) : null, horsTotaux: !!\(o && horsTotauxOf\(o\)\)/.test(C), 'B7 rangée Vinted : `eurVinted` et `horsTotauxOf`');
  // Ventes somme SES rangées « À envoyer » (celles montrées, filtre compris)
  ok(/montantAExpedier\(eRangsP\)/.test(V), 'B8 Ventes somme les rangées montrées sous « À envoyer » (`eRangsP`)');
  // C · l'écran
  ok(/texteMontant\(mE\)/.test(V) && /tr\('vq\.montantsInconnus'/.test(V), 'C1 Ventes : le montant par `texteMontant`, le manque NOMMÉ par tr()');
  ok(/lireMontantPublie\(pub\.montant\)/.test(J) && /texteMontant\(m\)/.test(J) && /tr\('vq\.montantsInconnus'/.test(J), 'C2 Aujourd’hui : la publication, `texteMontant`, le manque nommé');
  const zoneV = V.slice(Math.max(0, V.indexOf('montantAExpedier(eRangsP)') - 200), V.indexOf('montantAExpedier(eRangsP)') + 2200);
  const zoneJ = J.slice(Math.max(0, J.indexOf('function LigneAEnvoyer')), J.indexOf('function LigneAEnvoyer') + 1800);
  // (24 déc., barre-sites) un compte pas lu : le NOMBRE d'envois dit « au moins » et nomme le compte (`auMoinsIci`, sa note
  // `n-vn-au-moins`) ; le montant se tait alors (`!auMoinsIci`). Cette note du nombre est retirée avant de chercher ; le montant
  // ne porte jamais ni « ≥ » ni « au moins ».
  const zoneV3 = zoneV.replace(/ data-vn-au-moins=\{auMoinsIci [^}]*\}/, '').replace(/ data-vn-manque=\{auMoinsIci [^}]*\}/, '')
    .replace(/\{auMoinsIci \? <span className="n-vn-au-moins"[^\n]*?<\/span> : null\}/, '').replace(/ && !auMoinsIci \?/, ' ?');
  ok(/sommeE && !auMoinsIci \? <>/.test(zoneV) || !/auMoinsIci/.test(zoneV), 'C3b un compte pas lu ⇒ le montant se tait');
  ok(!/≥|\\u2265|auMoins/.test(zoneV3) && !/≥|\\u2265|auMoins/.test(zoneJ), 'C3 aucun « ≥ » ni « au moins » sur les deux lignes');
  ok(/className="n-v4-espace-geste n-v4-a-envoyer"/.test(J), 'C4 Aujourd’hui : la ligne vit DANS la place du geste (28 px, toujours posée : rien ne bouge)');
  ok(/tr\('vq\.montantEnvoyer'\)/.test(zoneJ) && !/tr\('vq\.aEnvoyer'|nombre\(nT\)|\{nT\}/.test(zoneJ), 'C5 Aujourd’hui : le montant SANS le nombre (la section « À envoyer » le dit déjà : un nombre une fois par écran)');
  return fautes;
}

(async () => {
  const S = { regle: lire('src/ventes/montantAExpedier.js'), compta: lire('src/ecrans/Comptabilite.jsx'), ventes: lire('src/natif/ecrans/Ventes.jsx'), journee: lire('src/natif/ecrans/Aujourdhui.jsx'), modele: lire('src/ventes/modeleVentes.js') };
  let rouges = 0;
  const fA = await jugerRegle(S.regle), fB = jugerCablage(S);
  for (const f of [...fA, ...fB]) { console.log('❌ ' + f); rouges++; }
  console.log(`${fA.length + fB.length ? '❌' : '✅'} règle et câblage : ${fA.length + fB.length} faute(s)`);
  // ── M · mutations : chacune doit rougir ──
  const remplacer = (s, a, b) => { if (!s.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 60)); return s.split(a).join(b); };
  const MUT = [
    ['inconnu compté 0', 'regle', (s) => remplacer(s, 'if (v == null) { inconnus++; continue; }', 'if (v == null) { connus++; continue; }')],
    ['inconnu sommé comme 0 (Number(null))', 'regle', (s) => remplacer(s, 'const v = positif(Number(e.eur));', 'const v = Number.isFinite(Number(e.eur)) ? Math.max(0, Number(e.eur)) : 0;')],
    ['compte exclu compté', 'regle', (s) => remplacer(s, "if (!e || e.horsTotaux === true) continue;", 'if (!e) continue;')],
    ['autre devise acceptée', 'regle', (s) => remplacer(s, 'if (p == null || devise(p) !== DEVISE_EUR) return null;', 'if (p == null) return null;')],
    ['rien de connu ⇒ 0 €', 'regle', (s) => remplacer(s, 'return { centimes: connus ? centimes : null,', 'return { centimes,')],
    ['liste pas lue ⇒ 0', 'regle', (s) => remplacer(s, 'if (!Array.isArray(entrees)) return null;', 'if (!Array.isArray(entrees)) entrees = [];')],
    ['texte « ≥ »', 'regle', (s) => remplacer(s, "return montant(m.centimes / 100, { centimes: 'jamais' });", "return '≥ ' + montant(m.centimes / 100, { centimes: 'jamais' });")],
    ['mauvaise règle : toutes les ventes', 'compta', (s) => remplacer(s, '...toShip.map((t) => ({ eur: eurVinted(t.o)', '...(sales.items || []).map((t) => ({ eur: eurVinted(t.o)')],
    ['publication sans comptes sélectionnés', 'compta', (s) => remplacer(s, 'horsTotaux: !!(t.o && horsTotauxOf(t.o))', 'horsTotaux: false')],
    ['seconde règle dans le fichier du montant', 'regle', (s) => remplacer(s, 'if (!e || e.horsTotaux === true) continue;', "if (!e || e.horsTotaux === true || (e.o && e.o.transaction_user_status !== 'needs_action')) continue;")],
    ['Ventes somme toutes les rangées (filtre ignoré)', 'ventes', (s) => remplacer(s, 'montantAExpedier(eRangsP)', 'montantAExpedier(E.rangs)')],
    ['Ventes sans le manque nommé', 'ventes', (s) => remplacer(s, "tr('vq.montantsInconnus', { n: mE.inconnus })", "''")],
    ['Aujourd’hui hors de la place fixe', 'journee', (s) => remplacer(s, 'className="n-v4-espace-geste n-v4-a-envoyer"', 'className="n-v4-a-envoyer"')],
    ['Aujourd’hui répète le nombre', 'journee', (s) => remplacer(s, "<span>{tr('vq.montantEnvoyer')}</span>", "<span>{tr('vq.aEnvoyer', { n: nombre(nT) })}</span>")],
    ['site pas lu sommé quand même', 'compta', (s) => remplacer(s, 'if (!eb || !lb || !vc) v.montant = null;', 'if (false) v.montant = null;')],
  ];
  let tues = 0;
  for (const [nom, cle, f] of MUT) {
    const T = { ...S, [cle]: f(S[cle]) };
    const fautes = cle === 'regle' ? [...await jugerRegle(T.regle), ...jugerCablage(T)] : jugerCablage(T);
    if (fautes.length) tues++; else { console.log(`❌ mutation « ${nom} » : rien n'a rougi`); rouges++; }
  }
  console.log(`${tues === MUT.length ? '✅' : '❌'} mutations : ${tues}/${MUT.length} rouges`);
  console.log(`\n${rouges ? '❌' : '✅'} audit-montant-a-expedier : ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
