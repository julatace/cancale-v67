// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « TON PREMIER RÉSULTAT » (22 déc. 2026) — docs/passation/2026-12-22-premier-resultat.md
// ═══════════════════════════════════════════════════════════════════════════
// Julien (conseil d'une vidéo) : « Dans un SaaS, une règle passe avant tout : donner un premier résultat avant de demander
// quoi que ce soit (avant le paywall). » Ce contrôle juge :
//   R  la règle (src/premierResultat/regle.js) : chaque chiffre LU, « pas su » ⇒ « — » (jamais 0 inventé), un total partiel
//      dit « au moins » (« au moins 0,00 € » jamais), les quotas de Gratuit viennent de LIMITES_OFFRES ;
//   P  le parcours (src/parcoursNouveau/regle.js) : l'offre passe APRÈS les comptes ; AUCUNE page poussée seule (Continuer,
//      Passer, Commencer, Reprendre) n'ouvre l'offre tant que le premier résultat n'a pas été LU — parcouru exhaustivement ;
//   B  le branchement : la page montée, la lecture projetée (jamais `select=data`), aucune offre ni prix sur la page ;
//   T  les textes : chaque `tr('pres.…')` existe dans les cinq langues, « article » jamais « paire ».
//
//   node scripts/audit-premier-resultat.cjs                 tout
//   node scripts/audit-premier-resultat.cjs --prouve        chaque mutation (règle réaffaiblie) doit rougir
//   node scripts/audit-premier-resultat.cjs --arbre=DOSSIER juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const argArbre = process.argv.find((a) => a.startsWith('--arbre='));
const RACINE = argArbre ? path.resolve(argArbre.slice(8)) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const MUTATIONS = [
  ['toutes les dates manquent ⇒ « 0 qui dorment »', 'src/premierResultat/regle.js', "const juge = (n, manque) => (items.length && manque === items.length ? null :", "const juge = (n, manque) => (false ? null :"],
  ['un chiffre pas su s’écrit 0', 'src/premierResultat/regle.js', "if (c === null) return { texte: '—', etat: 'passu' };", "if (c === null) return { texte: '0', etat: 'lu' };"],
  ['« au moins 0,00 € » dit', 'src/premierResultat/regle.js', "if (montant && c.auMoins && !(c.eur > 0)) return { texte: '—', etat: 'passu' };", ""],
  ['ventes pas lues ⇒ 0 €', 'src/premierResultat/regle.js', "  if (!Array.isArray(commandes)) return null;", "  if (!Array.isArray(commandes)) return { eur: 0, n: 0, auMoins: false };"],
  ['import en cours ⇒ total dit complet', 'src/premierResultat/regle.js', "return { eur: Math.round(eur * 100) / 100, n, auMoins: !!importEnCours || manque };", "return { eur: Math.round(eur * 100) / 100, n, auMoins: manque };"],
  ['porte-monnaie pas lu ⇒ 0 €', 'src/premierResultat/regle.js', "if (!w || typeof w !== 'object' || !(Number(w.accounts) > 0) || nombreLu(Number(w.total)) == null) return null;", "if (!w || typeof w !== 'object') return { eur: 0, auMoins: false };"],
  ['quota de Gratuit écrit à la main', 'src/premierResultat/regle.js', "gratuit: Math.min(d.n, L.republications), quota: L.republications,", "gratuit: Math.min(d.n, 50), quota: 50,"],
  ['résultat « lu » sans lecture aboutie', 'src/premierResultat/regle.js', "  if (donnees.etat === 'fait') return 'lu';", "  if (donnees.etat === 'fait' || donnees.etat === 'attente') return 'lu';"],
  ['l’offre redevient l’étape 2', 'src/parcoursNouveau/regle.js', "export const ETAPES_A_FAIRE = Object.freeze(['plateformes', 'extension', 'comptes', 'offre']);", "export const ETAPES_A_FAIRE = Object.freeze(['plateformes', 'offre', 'extension', 'comptes']);"],
  ['la garde laisse passer l’offre', 'src/parcoursNouveau/regle.js', "  if (r === 'fait') return 'offre';", "  return 'offre';"],
  ['après le résultat : l’offre, lu ou pas', 'src/parcoursNouveau/regle.js', "  if (etape === 'resultat') return l.includes('offre') && etats && etats.resultat && etats.resultat.etat === 'fait' ? 'offre' : 'pret';", "  if (etape === 'resultat') return 'offre';"],
  ['après les comptes : plus de premier résultat', 'src/parcoursNouveau/regle.js', "  if (etape === 'comptes' && !(etats && etats.resultat && etats.resultat.etat === 'inutile')) return 'resultat';", ""],
  ['« Commencer » sans la garde', 'src/parcoursNouveau/Demarrage.jsx', "const premiere = avantOffre(A_FAIRE.find((e) => !fait(etats[e])) || 'pret', etats);", "const premiere = A_FAIRE.find((e) => !fait(etats[e])) || 'pret';"],
  ['la lecture prend la ligne entière', 'src/App.jsx', "&select=id,cap:data->>capturedAt,payload:data->payload`).then((l) => {\n      if (!Array.isArray(l) || !l.length) return null;   // aucune ligne de ventes", "&select=data`).then((l) => {\n      if (!Array.isArray(l) || !l.length) return null;   // aucune ligne de ventes"],
  ['aucune ligne de ventes ⇒ liste vide', 'src/App.jsx', "if (!Array.isArray(l) || !l.length) return null;   // aucune ligne de ventes", "if (!Array.isArray(l) || !l.length) return { liste: [], partiel: false };   // aucune ligne de ventes"],
  ['la page pose un bouton de paiement', 'src/parcoursNouveau/Demarrage.jsx', "      </Groupe> : null}\n    </>\n  );\n}\n\n// ── 5. Le premier import", "      </Groupe> : null}\n      <Bouton variante=\"secondaire\" onClick={() => onPayer && onPayer('pro')}>{tr('pl.offre.choisir')}</Bouton>\n    </>\n  );\n}\n\n// ── 5. Le premier import"],
  ['« Ma configuration » se rouvre seule', 'src/App.jsx', "plateformes:load(CLE_PLATEFORMES,null) })) return;", "plateformes:load(CLE_PLATEFORMES,null) })) { configAuto.current=true; setConfigSeule(null); setConfigOuverte(true); }"],
  ['la configuration passe avant ses chiffres', 'src/App.jsx', "if (mode === 'cachee') return <>{sinon}<ReprendreConfiguration/></>;", "if (mode === 'cachee') return <><ReprendreConfiguration/>{sinon}</>;"],
  ['la proposition redevient un gros bouton', 'src/App.jsx', "sousLignes={2} fin=\"chevron\"\n      onClick={() => { try { window.dispatchEvent(new Event('vrm:configuration'));", "sousLignes={2} fin={<Bouton variante=\"primaire\">Commencer</Bouton>}\n      onClick={() => { try { window.dispatchEvent(new Event('vrm:configuration'));"],
  ['eBay seul : plus de premier résultat', 'src/premierResultat/regle.js', "    if (!s.includes('ebay')) return 'inutile';\n    return ebay === 'lu' ? 'lu' : ebay === 'passu' ? 'passu' : 'attend';", "    return 'inutile';"],
  ['eBay « lu » pendant l’import', 'src/premierResultat/regle.js', "(l.importFini === true || l.importFini === null)", "(l.importFini !== false)"],
  ['eBay : terminée comptée en ligne', 'src/premierResultat/regle.js', "  if (Number.isFinite(fin) && fin < maintenant) return false;\n", ""],
  ['eBay : offres pas lues ⇒ 0', 'src/premierResultat/regle.js', "offres = items.length && !lues.length ? null :", "offres = false ? null :"],
  ['eBay : offres partielles dites complètes', 'src/premierResultat/regle.js', "auMoins: partiel || lues.length < items.length };", "auMoins: partiel };"],
  ['eBay : commandes pas lues ⇒ 0', 'src/premierResultat/regle.js', "  let aExpedier = e.commandes === undefined ? undefined : null;", "  let aExpedier = e.commandes === undefined ? undefined : { n: 0, auMoins: false };"],
  ['eBay : à expédier sans la règle de Colis', 'src/premierResultat/regle.js', "aExpedier = c ? { n: c.aPoster.length,", "aExpedier = c ? { n: e.commandes.length,"],
  ['articles réunis par le titre', 'src/premierResultat/regle.js', "A.forEach((a, i) => { for (const k of a.cles) {", "A.forEach((a, i) => { for (const k of [...a.cles, 't#' + a.titre]) {"],
  ['la lecture eBay prend la ligne entière', 'src/App.jsx', "lireEbayParCompte('ebay_offres', 'items:data->items', comptes)", "lireEbayParCompte('ebay_offres', 'data', comptes)"],
  ['plus de proposition pour un compte installé', 'src/ecrans/Comptabilite.jsx', "{!exempleActif() ? <ReprendreConfiguration/> : null}", ""],
];
if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const p = path.join(RACINE, f);
    const brut = fs.readFileSync(p, 'utf8');
    if (!brut.includes(avant)) { console.log(`  ✗ mutation introuvable : ${nom}`); rates++; continue; }
    fs.writeFileSync(p, brut.replace(avant, apres));
    let r;
    try { r = spawnSync(process.execPath, [__filename], { encoding: 'utf8' }); } finally { fs.writeFileSync(p, brut); }
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✓' : '✗'} ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (la règle ne la voit pas)'}`);
    if (!rouge) rates++;
  }
  console.log(`\n${MUTATIONS.length - rates}/${MUTATIONS.length} mutations rougissent`);
  process.exit(rates ? 1 : 0);
}

let verts = 0, rouges = 0;
const dit = (ok, quoi, detail = '') => { if (ok) { verts++; console.log('  ✓ ' + quoi); } else { rouges++; console.log('  ✗ ' + quoi + (detail ? ' — ' + detail : '')); } };
const charger = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href + '?t=' + Date.now()); } catch (e) { return { __erreur: String(e && e.message || e) }; } };
const J = JSON.stringify;

(async () => {
  // ── R. LA RÈGLE ──────────────────────────────────────────────────────────
  console.log('R · La règle : des chiffres LUS, « pas su » ⇒ « — »');
  const M = await charger('src/premierResultat/regle.js');
  dit(!M.__erreur && typeof M.premierResultat === 'function', 'la règle se charge', M.__erreur);
  const PO = await charger('api/_lib/plan-offres.js');
  if (typeof M.premierResultat === 'function') {
    const now = Date.parse('2026-12-22T12:00:00Z');
    const it = (j, f, sansDate = false) => ({ id: Math.random(), ...(sansDate ? {} : { created_at_ts: Math.floor((now - j * 864e5) / 1000) }), ...(f === undefined ? {} : { favourite_count: f }) });
    const a0 = M.resumerAnnonces(undefined, now), aN = M.resumerAnnonces(null, now);
    dit(a0.enLigne === undefined && a0.dorment === undefined, 'annonces : on lit ⇒ `undefined` (un squelette, jamais un chiffre)');
    dit(aN.enLigne === null && aN.dorment === null && aN.favoris === null, 'annonces pas sues ⇒ `null` partout (« — »)', J(aN));
    const vide = M.resumerAnnonces({ items: [], partiel: false }, now);
    dit(vide.enLigne.n === 0 && vide.dorment.n === 0 && vide.favoris.n === 0 && !vide.enLigne.auMoins, '0 annonce LUE ⇒ 0, dit comme lu (rien n’est inventé)', J(vide));
    const sansDates = M.resumerAnnonces({ items: [it(0, 1, true), it(0, 0, true)], partiel: false }, now);
    dit(sansDates.dorment === null && sansDates.enLigne.n === 2, 'aucune date de mise en ligne ⇒ « qui dorment » pas su (jamais 0)', J(sansDates));
    const mix = M.resumerAnnonces({ items: [it(5, 0), it(40, 2), it(90, undefined), it(0, 1, true)], partiel: false }, now);
    dit(mix.dorment.n === 2 && mix.dorment.auMoins === true && mix.favoris.n === 2 && mix.favoris.auMoins === true, 'une date ou un favori manquant ⇒ « au moins »', J(mix));
    dit(M.resumerAnnonces({ items: [it(40, 0)], partiel: true }, now).enLigne.auMoins === true, 'une lecture « à confirmer » ⇒ en ligne « au moins »');
    dit(M.JOURS_DORT === 30, '« dorment » = plus de 30 jours en ligne');
    // Vendu ce mois : LA règle des ventes faites, mois de Paris.
    const vente = (tx, st, date, eur) => ({ transaction_id: tx, status: st, date, price: { amount: String(eur), currency_code: 'EUR' }, _acc: { vinted_user_id: '1' } });
    dit(M.venduDuMois(undefined) === undefined && M.venduDuMois(null) === null, 'ventes : on lit ⇒ undefined ; pas sues ⇒ null');
    const v = M.venduDuMois([vente(1, 'Commande finalisée', '2026-12-10T10:00:00Z', 30), vente(2, 'Commande annulée', '2026-12-11T10:00:00Z', 99), vente(3, 'Commande finalisée', '2026-11-10T10:00:00Z', 50), vente(1, 'Commande finalisée', '2026-12-10T10:00:00Z', 30)], { maintenant: now });
    dit(v && v.eur === 30 && v.n === 1 && !v.auMoins, 'vendu ce mois : annulée écartée, autre mois écarté, doublon compté une fois (ventesFaites)', J(v));
    dit(M.venduDuMois([], { maintenant: now, importEnCours: true }).auMoins === true, 'import du passé en cours ⇒ « au moins »');
    const illisible = M.venduDuMois([{ transaction_id: 9, status: 'Commande finalisée', date: '2026-12-12T10:00:00Z', price: null }], { maintenant: now });
    dit(illisible.auMoins === true && illisible.eur === 0, 'une vente au prix illisible : jamais 0 € « complet », dit « au moins »', J(illisible));
    // Argent en attente.
    dit(M.attenteDe({ total: 0, accounts: 0 }) === null && M.attenteDe(null) === null, 'aucun porte-monnaie LU ⇒ « — », jamais 0 €');
    dit(J(M.attenteDe({ total: 12.5, accounts: 1 }, 1)) === J({ eur: 12.5, auMoins: false }) && M.attenteDe({ total: 12.5, accounts: 1 }, 2).auMoins === true, 'un compte sans porte-monnaie lu ⇒ « au moins »');
    dit(M.attenteDe({ total: 5, accounts: 1, autreDevise: ['2'] }, 1).auMoins === true, 'un solde en autre devise : écarté, « au moins » (jamais converti)');
    // L'écran.
    const t = (c, o) => M.texteChiffre(c, { fmtNombre: String, fmtMontant: (e) => e.toFixed(2) + ' €', tr: (k, x) => (k === 'pres.auMoins' ? 'au moins ' + x.v : k), ...o });
    dit(t(null).texte === '—' && t(undefined).etat === 'lecture' && t({ n: 0, auMoins: false }).texte === '0', '« — » pour pas su, un squelette pour « on lit », 0 seulement LU');
    dit(t({ eur: 0, auMoins: true }, { montant: true }).texte === '—' && t({ eur: 7, auMoins: true }, { montant: true }).texte === 'au moins 7.00 €', '« au moins 0,00 € » ne se dit jamais ; « au moins 7 € » oui');
    // Ce que VRM peut en faire, et ce que Gratuit en fait déjà.
    const L = PO.LIMITES_OFFRES || {};
    const ac = M.actionsPossibles({ dorment: { n: 12, auMoins: false }, favoris: { n: 3, auMoins: false } });
    dit(ac.length === 2 && ac[0].cle === 'republier' && ac[0].n === 12 && ac[0].quota === L.gratuit.republications && ac[0].gratuit === Math.min(12, L.gratuit.republications)
      && ac[1].quota === L.gratuit.favoris && ac[1].gratuit === 3, '« 12 articles dorment » : ses nombres, les quotas de Gratuit LUS dans LIMITES_OFFRES', J(ac));
    dit(M.actionsPossibles({ dorment: null, favoris: { n: 0 } }).length === 0, 'aucune action sur un chiffre pas su ou nul (jamais « VRM peut republier — »)');
    // Quand le montrer.
    dit(M.etatResultat({ etat: 'fait', annonces: 3 }) === 'lu' && M.etatResultat({ etat: 'attente' }) === 'attend' && M.etatResultat(null) === 'attend' && M.etatResultat({ etat: 'passu' }) === 'passu' && M.etatResultat({ etat: 'fait' }, ['leboncoin']) === 'inutile',
      'le résultat se montre quand la 1re lecture a ABOUTI (pas sur « lecture en cours ») ; ni Vinted ni eBay ⇒ inutile');
    const tout = M.premierResultat({ lu: { enLigne: null, commandes: null, wallet: null }, maintenant: now });
    dit(M.CHIFFRES_RESULTAT.every((k) => tout.chiffres[k] === null) && tout.actions.length === 0, 'tout raté ⇒ les cinq chiffres « — », aucune promesse');
  }

  // ── P. LE PARCOURS : le premier résultat AVANT l'offre ────────────────────
  console.log('P · Le parcours : jamais l’offre avant le premier résultat');
  const R = await charger('src/parcoursNouveau/regle.js');
  dit(!R.__erreur, 'la règle du parcours se charge', R.__erreur);
  const A = R.ETAPES_A_FAIRE || [], N = R.ETAPES_NOUVEAU || [];
  dit(A.indexOf('offre') === A.length - 1 && A.indexOf('comptes') >= 0 && A.indexOf('comptes') < A.indexOf('offre') && A.indexOf('extension') < A.indexOf('offre'), 'l’offre est la DERNIÈRE étape comptée (après extension et comptes)', A.join());
  dit(N.includes('resultat') && N.indexOf('resultat') < N.indexOf('offre') && !A.includes('resultat'), '« resultat » est une page entre les comptes et l’offre, jamais comptée « Étape N sur 4 »', N.join());
  if (typeof R.suivanteMontree === 'function' && typeof R.etatsEtapes === 'function') {
    const base = (res, sites = ['vinted']) => ({ ...R.etatsEtapes({ session: true, plateformes: { sites }, arrivee: { route: sites.includes('vinted') ? 'vinted' : 'ebay', etapes: [{ cle: 'extension', etat: 'fait' }, { cle: 'vinted', etat: 'fait', n: 3 }] }, numerotation: {}, imports: {}, resultat: res }) });
    const re = (x) => ((base(x).resultat || {}).etat);
    dit(re('lu') === 'fait' && re('attend') === 'encours' && re(undefined) === 'encours' && re('passu') === 'passu', 'etatsEtapes lit le résultat ; absent ⇒ « on attend », jamais « fait »');
    // Toutes les pages poussées seules, tous les états du résultat sauf « lu » : jamais l'offre.
    const fuites = [];
    for (const res of ['attend', 'passu', undefined, 'inutile']) for (const sites of [['vinted'], ['ebay'], ['vinted', 'ebay'], ['leboncoin']]) {
      const e = base(res, sites);
      for (const et of N.filter((x) => x !== 'offre')) { const s = R.suivanteMontree(et, e); if (s === 'offre') fuites.push(`${et}→offre (${res}, ${sites})`); }
      if (typeof R.avantOffre === 'function' && R.avantOffre('offre', e) === 'offre') fuites.push(`avantOffre (${res}, ${sites})`);
    }
    dit(fuites.length === 0, 'premier résultat pas lu : AUCUNE page poussée seule (Continuer, Passer, Commencer) n’ouvre l’offre — parcouru pour chaque page, chaque état, chaque site', fuites.slice(0, 6).join(' · '));
    const lu = base('lu');
    dit(R.suivanteMontree('comptes', lu) === 'resultat' && R.suivanteMontree('resultat', lu) === 'offre', 'résultat LU : comptes → premier résultat → offre');
    dit(R.suivanteMontree('comptes', base('attend')) === 'resultat' && R.suivanteMontree('resultat', base('attend')) === 'pret', 'pas encore lu : « Passer » mène au résultat (qui attend), puis « Tout est prêt » (l’offre reste au sommaire, à SON toucher)');
    dit(R.suivanteMontree('comptes', base('inutile', ['leboncoin'])) === 'pret', 'ni Vinted ni eBay (aucun premier résultat lu ici) : l’offre n’est jamais poussée seule');
    dit(R.suivanteMontree('comptes', base('lu', ['ebay'])) === 'resultat' && R.suivanteMontree('resultat', base('lu', ['ebay'])) === 'offre' && R.suivanteMontree('resultat', base('attend', ['ebay'])) === 'pret',
      'eBay seul (24 déc.) : le MÊME moment — comptes → premier résultat → offre, et l’offre jamais avant qu’il soit LU');
  }

  // ── B. LE BRANCHEMENT ─────────────────────────────────────────────────────
  console.log('B · Le branchement');
  const dem = sansCommentaires(lire('src/parcoursNouveau/Demarrage.jsx'));
  const feu = sansCommentaires(lire('src/ecrans/Feuilles.jsx'));
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/etape === 'resultat' \? <PageResultat r=\{resultat\} lecture=\{lectureResultat\} sites=\{sites\}\/>/.test(dem), 'la page « Ton premier résultat » est montée dans Bien démarrer');
  dit(/const premiere = avantOffre\(/.test(dem), '« Commencer » / « Reprendre » passent par la garde (`avantOffre`)');
  dit(/etape === 'resultat'\) plein = \{ libelle: tr\('dm\.continuer'\), faire: \(\) => aller\(suivanteMontree\('resultat', etats\)\)/.test(dem), 'le plein du résultat suit la règle (offre seulement si LU)');
  dit(/lectureResultat === 'lu' && \(sites\.includes\('vinted'\) \|\| sites\.includes\('ebay'\)\)\) plein = \{ libelle: tr\('pres\.voir'\)/.test(dem) && /setTimeout\(\(\) => aller\('resultat'\), 1200\)/.test(dem), 'la lecture aboutie : « Voir mon premier résultat », et la page s’ouvre seule (une fois)');
  const page = (dem.match(/function PageResultat[\s\S]*?\n}\n/) || [''])[0];
  dit(page.length > 200 && /texteChiffre\(/.test(page) && !/onPayer|ChoixForfait|abonnement|PRIX_|€/.test(page) && !/variante="plein"/.test(page), 'la page : chiffres par `texteChiffre`, AUCUNE offre, aucun prix, aucun bouton de paiement (le seul geste : le plein du bas)');
  dit(/const resultatEtat = etatResultat\(donneesArrivees\(arrivee\), sitesChoisis, luEbay === undefined \? undefined : luEbay \? luEbay\.etat : 'passu'\)/.test(feu) && /lirePremierResultat\(uids/.test(feu) && /resultat: resultatEtat/.test(feu), 'la coque : le résultat sur la 1re lecture ABOUTIE (`donneesArrivees`), lu sur SES comptes');
  const lec = (app.match(/async function lirePremierResultat[\s\S]*?\n}\n/) || [''])[0];
  dit(lec.length > 200 && !/select=data[`&,]/.test(lec) && /lireDressings\(/.test(lec) && /lireLignesEnLigne\(/.test(lec) && /fetchWalletEscrow\(/.test(lec) && /ligneCommandes\(/.test(lec), 'la lecture : les règles de toujours (en ligne, ventes rebâties, porte-monnaie), projetée, jamais `select=data`');
  dit(/return \{ enLigne: null, commandes: null/.test(lec) && /if \(!Array\.isArray\(l\) \|\| !l\.length\) return null;/.test(lec), 'aucune ligne lue ⇒ `null` (« — »), jamais une liste vide qui ferait « 0 € »');

  // ── E. eBAY : LE MÊME MOMENT (24 déc., proposition 51) ─────────────────
  // La VRAIE forme des lignes eBay rangées : `ebay_listings{suffixe}.items` tels qu'`extraireItem` (api/ebay.js) les écrit
  // (qty / vendus en TEXTE, sku `VRM-{n°}`, fin ISO), `ebay_orders{suffixe}.orders` de l'API Fulfillment (marquées `_compte`
  // par `marquerEbay`), `ebay_offres{suffixe}.items[itemId]` = la lecture de `lectureRegleDe` (`lu`, `offresFaites`).
  console.log('E · eBay : le même moment, lu sur les données eBay déjà importées');
  if (typeof M.resumerEbay === 'function' && typeof M.etatLectureEbay === 'function' && typeof M.regrouperArticles === 'function') {
    const now = Date.parse('2026-12-24T12:00:00Z'), iso = (j) => new Date(now + j * 864e5).toISOString();
    const item = (id, o = {}) => ({ itemId: id, title: 'Nike Air Max 90 blanche 42', price: '89.00', currency: 'EUR', qty: '1', vendus: '0', vues: '3', observateurs: 3, sku: '', photo: 'https://i.ebayimg.com/x.jpg', depuis: iso(-40), fin: iso(20), url: '', ...o });
    // Ce que l'app passe à la règle (App.jsx `lirePremierResultatEbay`) : la ligne rangée + le N° lu (`numEbayLu`) + la lecture d'offres.
    const regles = { '101': { lu: true, offresActives: true, accepte: null, refuse: null, devise: 'EUR', prix: 89, offresFaites: 2, lueA: now, par: 'sync' }, '102': { lu: false, raison: 'budget', lueA: now, par: 'sync' } };
    const vers = (x, numero = '', vintedId = '') => ({ itemId: String(x.itemId), compte: 'principal', titre: x.title, fin: x.fin, qty: x.qty, vendus: x.vendus, numero, vintedId,
      offresFaites: regles[x.itemId] && regles[x.itemId].lu === true && Number.isFinite(regles[x.itemId].offresFaites) ? regles[x.itemId].offresFaites : null });
    const listings = [item('101', { sku: 'VRM-12' }), item('102'), item('103', { fin: iso(-2) }), item('104', { qty: '1', vendus: '1' })];
    const cmd = (id, o = {}) => ({ orderId: id, creationDate: iso(-1), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
      lineItems: [{ title: 'Nike', sku: 'VRM-7', legacyItemId: '90' + id, lineItemFulfillmentInstructions: { shipByDate: iso(2) } }], fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }], _compte: 'principal', ...o });
    const orders = [cmd('1'), cmd('2', { orderFulfillmentStatus: 'FULFILLED' }), cmd('3', { cancelStatus: { cancelState: 'CANCEL_REQUESTED' } }), cmd('1')];
    const e = M.resumerEbay({ annonces: listings.map((x) => vers(x, x.sku === 'VRM-12' ? '12' : '')), annoncesPartiel: false, commandes: orders, commandesPartiel: false }, now);
    dit(e.enLigne && e.enLigne.n === 2 && !e.enLigne.auMoins, 'en ligne : terminée (fin passée) et épuisée (vendus = quantité, lus en TEXTE) écartées', J(e.enLigne));
    dit(e.aExpedier && e.aExpedier.n === 1, 'à expédier : LA règle de Colis (`colisEbay`) — partie, annulation demandée et doublon ne comptent pas', J(e.aExpedier));
    dit(e.numeros && e.numeros.n === 1 && e.numeros.sur === 2, 'N° VRM posé : « 1 sur 2 » (le N° lu, jamais deviné)', J(e.numeros));
    dit(e.offres && e.offres.n === 2 && e.offres.auMoins === true, 'offres reçues : `offresFaites` LU ; une annonce sans lecture ⇒ « au moins », jamais complet', J(e.offres));
    const sansLecture = M.resumerEbay({ annonces: [vers(item('102'))], commandes: [] }, now);
    dit(sansLecture.offres === null && sansLecture.aExpedier && sansLecture.aExpedier.n === 0, 'aucune lecture d’offres ⇒ « — » (jamais « 0 offre ») ; commandes lues vides ⇒ 0 lu');
    const u = M.resumerEbay(undefined, now), nl = M.resumerEbay(null, now), cmdNull = M.resumerEbay({ annonces: [], commandes: null }, now);
    dit(Object.values(u).every((x) => x === undefined) && Object.values(nl).every((x) => x === null) && cmdNull.aExpedier === null, 'on lit ⇒ squelettes ; pas su ⇒ « — » ; commandes pas lues ⇒ « — », jamais 0');
    dit(M.resumerEbay({ annonces: [vers(item('101'))], annoncesPartiel: true, commandes: [], commandesPartiel: true }, now).enLigne.auMoins === true && M.resumerEbay({ annonces: [], commandes: [cmd('1')], commandesPartiel: true }, now).aExpedier.auMoins === true, 'un compte eBay pas lu sur deux ⇒ « au moins »');
    // L'état de la lecture : rien ne s'affiche avant qu'elle soit finie.
    const C1 = [{ ref: 'principal' }], C2 = [{ ref: 'principal' }, { ref: 'abcd' }];
    const L = (o) => new Map(Object.entries(o));
    dit(M.etatLectureEbay(undefined, L({})).etat === undefined && M.etatLectureEbay(null, L({})).etat === 'passu', 'registre en lecture ⇒ on lit ; registre illisible ⇒ « pas su »');
    dit(M.etatLectureEbay(C1, L({ principal: { annonces: null, importFini: null } })).etat === 'attend', 'aucune ligne d’annonces rangée ⇒ on attend (rien d’affiché)');
    dit(M.etatLectureEbay(C1, L({ principal: { annonces: { items: [] }, importFini: false } })).etat === 'attend', 'import des annonces EN COURS ⇒ on attend (une liste à moitié lue ne se montre pas)');
    dit(M.etatLectureEbay(C1, L({ principal: { annonces: { items: [] }, importFini: undefined } })).etat === 'attend', 'état de l’import illisible ⇒ on attend (« pas su » ne vaut pas « fini »)');
    const fini = M.etatLectureEbay(C1, L({ principal: { annonces: { items: [] }, importFini: true } })), sync = M.etatLectureEbay(C1, L({ principal: { annonces: { items: [] }, importFini: null } }));
    dit(fini.etat === 'lu' && sync.etat === 'lu' && !fini.partiel, 'import fini (ou liste rangée par la synchro, sans import) ⇒ lu');
    const p2 = M.etatLectureEbay(C2, L({ principal: { annonces: { items: [] }, importFini: true }, abcd: { annonces: null, importFini: null } }));
    dit(p2.etat === 'lu' && p2.partiel === true && p2.lus.join() === 'principal', 'deux comptes, un lu ⇒ lu « au moins »');
    dit(M.etatLectureEbay([{ ref: 'principal', implicite: true }, { ref: 'abcd' }], L({ principal: { annonces: null }, abcd: { annonces: { items: [] }, importFini: true } })).partiel === false, 'le principal sous-entendu jamais rangé n’est pas un compte attendu');
    dit(M.etatResultat(null, ['ebay'], 'lu') === 'lu' && M.etatResultat(null, ['ebay'], 'attend') === 'attend' && M.etatResultat(null, ['ebay'], undefined) === 'attend' && M.etatResultat(null, ['ebay'], 'passu') === 'passu' && M.etatResultat({ etat: 'attente' }, ['vinted', 'ebay'], 'lu') === 'attend',
      'eBay seul : le premier résultat s’ouvre quand SA lecture eBay est LUE ; Vinted et eBay : la lecture Vinted décide comme avant');
    // Un article, deux sites : par IDENTITÉ seulement — 50 annonces au même titre ne se réunissent jamais.
    const vint = [{ id: 111, title: 'Nike Air Max 90 blanche 42', _num: '12' }, { id: 222, title: 'Adidas Samba' }, ...Array.from({ length: 50 }, (_, i) => ({ id: 1000 + i, title: 'Nike Air Max 90 blanche 42' }))];
    const ebA = [vers(item('101'), '12'), vers(item('105'), '', '222'), ...Array.from({ length: 50 }, (_, i) => vers(item(String(5000 + i))))];
    const g = M.regrouperArticles(vint, ebA, now);
    dit(g && g.deux.n === 2 && g.deux.auMoins === true && g.exemples.length === 2 && g.exemples[0].numero === '12', 'réunis par le N° (fiche Vinted ↔ N° lu eBay) et par le lien posé ; 50 titres identiques sans identité : aucun réuni, « au moins »', J(g && g.deux));
    dit(M.regrouperArticles(null, ebA, now) === null && M.regrouperArticles(vint, undefined, now) === null, 'une des deux listes pas lue ⇒ « — »');
    const r1 = M.premierResultat({ lu: { enLigne: null, commandes: null, wallet: null, ebay: { annonces: listings.map((x) => vers(x, x.sku === 'VRM-12' ? '12' : '')), commandes: orders } }, sites: ['ebay'], maintenant: now });
    dit(r1.vinted === false && r1.ebay === true && r1.chiffresEbay.enLigne.n === 2 && r1.actions.some((a) => a.cle === 'ebayExpedier' && a.n === 1) && r1.actions.some((a) => a.cle === 'ebayNumeros' && a.n === 1) && !r1.actions.some((a) => a.cle === 'republier' || a.cle === 'favoris'),
      'eBay seul : ses chiffres eBay et ses gestes eBay (Colis, N°), jamais ceux de Vinted', J(r1.actions));
    const r2 = M.premierResultat({ lu: { enLigne: { items: vint, partiel: false }, commandes: [], wallet: null, ebay: { annonces: ebA, commandes: [] } }, sites: ['vinted', 'ebay'], maintenant: now });
    dit(r2.vinted && r2.ebay && r2.articles && r2.articles.deux.n === 2 && r2.actions.some((a) => a.cle === 'ebayRelier'), 'Vinted et eBay : les deux, regroupés par article ; une annonce eBay sans N° est « à relier » (jamais un 2ᵉ N°)');
    const r3 = M.premierResultat({ lu: { enLigne: { items: vint, partiel: false }, commandes: [], wallet: null, ebay: undefined }, sites: ['vinted', 'ebay'], maintenant: now });
    dit(r3.articles === undefined && Object.values(r3.chiffresEbay).every((x) => x === undefined), 'eBay pas encore lu à côté de Vinted ⇒ « … » honnête, jamais 0');
    const t = M.texteChiffre({ n: 12, sur: 20, auMoins: false }, { tr: (k, v) => (k === 'pres.sur' ? `${v.n} sur ${v.sur}` : k === 'pres.auMoins' ? `au moins ${v.v}` : k) });
    dit(t.texte === '12 sur 20', '« 12 sur 20 » pour le N° VRM posé', t.texte);
  } else dit(false, 'la règle eBay existe (resumerEbay, etatLectureEbay, regrouperArticles)');
  const lecE = (app.match(/async function lirePremierResultatEbay[\s\S]*?\n}\n/) || [''])[0];
  dit(lecE.length > 200 && !/select=data[`&,]/.test(lecE) && /SEL_EBAY_ANNONCES/.test(lecE) && /SEL_EBAY_COMMANDES/.test(lecE) && /'ebay_offres', 'items:data->items'/.test(lecE) && /'import_ebay_annonces', 'fini:data->>fini'/.test(lecE) && /numEbayLu\(/.test(lecE) && !/fetch\(['`]\/api\/ebay/.test(lecE),
    'la lecture eBay : les lignes déjà importées, projetées (jamais `select=data`), le N° par `numEbayLu`, AUCUN appel à eBay');
  dit(/lirePremierResultatEbay\(\)\.then/.test(feu) && /ebay: luEbay === undefined \? undefined/.test(feu) && /sites: sitesChoisis \}/.test(feu), 'la coque lit eBay et le passe à la règle avec SES sites');
  dit(/const CHIFFRES_EBAY = \[\['enLigne', 'pres\.e\.enLigne'\], \['aExpedier', 'pres\.e\.aExpedier'\], \['offres', 'pres\.e\.offres'\], \['numeros', 'pres\.e\.numeros'\]\]/.test(dem) && /<TuilesChiffres liste=\{CHIFFRES_EBAY\}/.test(dem) && /pres\.art\.deux/.test(dem),
    'la page : les tuiles eBay (même composant que Vinted) et « Un article, deux sites »');

  // ── K. « MA CONFIGURATION » APRÈS SES CHIFFRES (22 déc.) ────────────────
  console.log('K · « Ma configuration » : proposée après ses chiffres, jamais ouverte seule');
  const effet = (app.match(/if\(lireParcoursNouveau\(load\(CLE_PARCOURS_NOUVEAU,null\)\) \|\| parcoursNouveauAOuvrir[\s\S]*?\}\)\.catch\(\(\)=>\{\}\); \}\);/) || [''])[0];
  dit(effet.length > 100 && /plateformes:load\(CLE_PLATEFORMES,null\) \}\)\) return;/.test(effet) && !/configurationAOuvrir\([^\n]*setConfigOuverte\(true\)/.test(effet), 'le premier lancement n’ouvre plus « Ma configuration » (statut, régime) en plein écran : rien ne bloque');
  const rep = (app.match(/function ReprendreConfiguration\(\)[\s\S]*?\n}\n/) || [''])[0];
  dit(/<Natif\.Rangee [^>]*fin="chevron"/.test(rep) && /data-configuration-ouvrir/.test(rep) && !/variante="(?:plein|primaire)"|<Bouton/.test(rep) && /tr\('pres\.cfg\./.test(rep), 'elle se propose en UNE rangée calme (chevron, un toucher), aucun bouton plein, textes traduits');
  dit(/if \(mode === 'cachee'\) return <>\{sinon\}<ReprendreConfiguration\/><\/>;/.test(app), 'elle vient APRÈS le reste d’Aujourd’hui (ses chiffres d’abord)');
  const cpt = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/suggestion=\{!baseKO \? <><React\.Suspense fallback=\{null\}><SuggestionComptesMailsParesseuse onNav=\{onNav\}\/><\/React\.Suspense>\{!exempleActif\(\) \? <ReprendreConfiguration\/> : null\}<\/> : null\}/.test(cpt) && /export \{ ReprendreConfiguration \}/.test(app), 'un compte installé la voit EN BAS d’Aujourd’hui, sous ses chiffres (la place de la suggestion, rendue par les deux dessins)');
  dit(/const reglages = |Reglages/.test(app) && /dispatchEvent\(new Event\('vrm:configuration'\)\)/.test(sansCommentaires(lire('src/ecrans/Reglages.jsx'))), 'elle reste rejouable de Réglages → « Ma configuration » (rien de supprimé)');

  // ── T. LES TEXTES ─────────────────────────────────────────────────────────
  console.log('T · Les textes');
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const cles = {};
  for (const l of langues) { const m = await charger(`src/i18n/langues/${l}/premierResultat.js`); cles[l] = m && m.default ? m.default : null; }
  const ref = cles.fr ? Object.keys(cles.fr) : [];
  dit(ref.length >= 20, `les clés du premier résultat existent (${ref.length})`);
  const forme = (v) => (typeof v === 'string' ? 's' : v && typeof v === 'object' && v.one && v.other ? 'p' : '?');
  for (const l of langues) dit(!!cles[l] && ref.every((k) => cles[l][k] != null && forme(cles[l][k]) === forme(cles.fr[k]) && forme(cles[l][k]) !== '?'), `${l} : toutes les clés, même forme`);
  const utilisees = new Set([...dem.matchAll(/tr\('(pres\.[\w.]+)'/g)].map((m) => m[1]));
  const fab = ['pres.a.republier', 'pres.a.favoris', 'pres.a.ebayExpedier', 'pres.a.ebayNumeros', 'pres.a.ebayRelier', 'pres.a.ebayOffres', 'pres.sur', 'pres.e.enLigne', 'pres.e.aExpedier', 'pres.e.offres', 'pres.e.numeros', 'pres.phraseEbay', 'pres.phraseDeux', 'pres.offres.republier', 'pres.offres.republierTout', 'pres.offres.favoris', 'pres.offres.favorisTout'];
  const manquent = [...utilisees, ...fab].filter((k) => !k.endsWith('.') && !ref.includes(k));
  dit(manquent.length === 0, 'chaque tr(\'pres.…\') utilisé (et fabriqué) existe', manquent.join(', '));
  // (22 déc.) Une clé déjà posée par un autre module est ÉCRASÉE (ou écrase) à l'étalement : le titre affichait « Retours
  // et litiges par compte » (la clé `prr.titre` de parcoursRecherche.js). Aucune de nos clés n'existe ailleurs.
  const dossierFr = path.join(RACINE, 'src/i18n/langues/fr');
  const ailleurs = [];
  try { for (const f of fs.readdirSync(dossierFr)) { if (f === 'premierResultat.js' || !f.endsWith('.js')) continue; const t = fs.readFileSync(path.join(dossierFr, f), 'utf8'); for (const k of ref) if (t.includes(J(k) + ':')) ailleurs.push(k + ' (' + f + ')'); } } catch (_) { ailleurs.push('dossier fr illisible'); }
  dit(ref.length > 0 && ailleurs.length === 0, 'aucune clé du premier résultat n’est aussi posée par un autre module (sinon l’une écrase l’autre)', ailleurs.slice(0, 5).join(', '));
  dit(!Object.values(cles.fr || {}).some((v) => /\bpaires?\b/i.test(J(v))), '« article », jamais « paire »');
  for (const l of langues) { const s = lire(`src/i18n/langues/${l}.js`); dit(/\.\.\.ecran_premier_resultat,/.test(s), `${l}.js charge les textes`); }

  console.log(`\n${verts} verts, ${rouges} rouges`);
  process.exit(rouges ? 1 : 0);
})();
