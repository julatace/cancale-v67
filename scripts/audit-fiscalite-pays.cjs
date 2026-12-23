#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA COMPTA PAR PAYS » (23 déc. 2026, international-ebay-23dec)
//  Exécute la VRAIE règle (src/fiscalitePays.js, src/pays.js) et lit le code qui l'affiche (PaysVendeur.jsx, Compta.jsx).
//   F1  chaque chiffre a SA source officielle : une adresse https d'un site officiel, la phrase lue (`cite`), la date ;
//   F2  le chiffre codé est CELUI de la phrase lue (1 000 £ ⇒ « £1,000 », 25 000 € ⇒ « 25 000 Euro »…) — même source ;
//   F3  « au moins » : sur l'argent reçu (un minimum), VRM dit « dépassé » au-dessus du seuil, JAMAIS « en dessous » ;
//       le seuil pile n'est pas dépassé ; rien lu ⇒ « pas su » ;
//   F4  l'année fiscale britannique va du 6 avril au 5 avril (gov.uk) ;
//   F5  chaque pays hors de France a SES seuils ou un « pas trouvé » avec un lien — jamais rien, jamais un chiffre deviné ;
//   F6  la France n'est pas ici (src/profilFiscal.js, URSSAF : inchangés) ; une jauge d'une autre devise ne se compare
//       pas à l'euro (« VRM ne convertit pas ») ;
//   F7  l'écran : « VRM n'est pas un conseiller fiscal », le lien de chaque seuil, branché dans Argent → Déclarer ;
//   F8  chaque texte (fisc.*) existe dans les 5 langues ;
//   F10 points pro hors de France (organisme, prélèvement, facture) : source officielle ou null + texte neutre ;
//   F9  Leboncoin et Vestiaire restent « Arrive bientôt » (23 déc.) : jamais listés comme ouverts dans la fiscalité d'un autre pays.
//  `--prouve` : chaque contrôle est réaffaibli sur une copie et doit passer au ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

const MUTATIONS = {
  'source-inventee': ['src/fiscalitePays.js', "url: 'https://www.irs.gov/businesses/understanding-your-form-1099-k',\n          cite:", "url: 'https://www.exemple.com/1099k',\n          cite:", 'F1'],
  'chiffre-devine': ['src/fiscalitePays.js', "devise: 'GBP', montant: 1000, cle: 'fisc.gb.trading'", "devise: 'GBP', montant: 1200, cle: 'fisc.gb.trading'", 'F2'],
  'dit-en-dessous': ['src/fiscalitePays.js', "return c(valeur) > c(seuil) ? 'atteint' : 'auMoins';", "return c(valeur) > c(seuil) ? 'atteint' : 'sous';", 'F3'],
  'pile-depasse': ['src/fiscalitePays.js', "return c(valeur) > c(seuil) ? 'atteint' : 'auMoins';", "return c(valeur) >= c(seuil) ? 'atteint' : 'auMoins';", 'F3'],
  'annee-civile-gb': ['src/fiscalitePays.js', 'const debutCetteAnnee = Date.UTC(a, 3, 6);', 'const debutCetteAnnee = Date.UTC(a, 0, 1);', 'F4'],
  'pays-oublie': ['src/fiscalitePays.js', "  HR: { raison: 'hote-ferme'", "  XX: { raison: 'hote-ferme'", 'F5'],
  'convertit': ['src/fiscalitePays.js', "return devise && devise !== regle.devise ? 'devise' : 'auMoins';", "return 'auMoins';", 'F6'],
  'sans-avertissement': ['src/PaysVendeur.jsx', "{tr('fisc.pasConseiller')}", '', 'F7'],
  'pro-facture-devinee': ['src/fiscalitePays.js', 'const facture = { valeur: null, source: null };', 'const facture = { valeur: true, source: null };', 'F10'],
  'pro-organisme-sans-source': ['src/fiscalitePays.js', "  NL: { nom: 'Belastingdienst', source: regle('NL', 'nl.kor.annee').source },", "  NL: { nom: 'Belastingdienst', source: null },\n  ES: { nom: 'AEAT', source: null },", 'F10'],
  'sites-fermes-montres': ['src/PaysVendeur.jsx', "plateformes: dac7Brut.plateformes.filter((p) => PLATEFORMES_OUVERTES.includes(p.plateforme))", "plateformes: dac7Brut.plateformes", 'F9'],
};
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const tmp = [];
const texte = (f) => { const m = MUTATIONS[mut]; const s = lire(f); if (m && m[0] === f) { if (!s.includes(m[1])) { console.error('ancre absente : ' + m[1]); process.exit(2); } return s.replace(m[1], m[2]); } return s; };
async function charger(f) {
  const m = MUTATIONS[mut];
  if (!m || m[0] !== f) return import('file://' + path.join(R, f));
  const p = path.join(R, path.dirname(f), `.audit-fisc-${process.pid}-${path.basename(f, '.js')}.mjs`);
  fs.writeFileSync(p, texte(f)); tmp.push(p);
  return import('file://' + p);
}
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };

// Les sites officiels relus le 23/12/2026 (et la page d'aide d'eBay pour la sales tax qu'eBay collecte lui-même).
const OFFICIELS = ['www.gov.uk', 'www.gesetze-im-internet.de', 'www.agenziaentrate.gov.it', 'www.belastingdienst.nl', 'www.irs.gov', 'www.ebay.com'];
// Le nombre tel qu'une page officielle l'écrit (£1,000 · 25 000 Euro · 85.000 euro · € 20.000 · $20,000 · 2,000 euros).
const formes = (x) => { const s = String(x); const g = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return [g, g.replace(/,/g, '.'), g.replace(/,/g, ' '), s]; };

async function auditer() {
  const F = await charger('src/fiscalitePays.js');
  const P = await import('file://' + path.join(R, 'src/pays.js'));

  // F1
  const regles = Object.entries(F.FISCALITE_PAYS).flatMap(([p, f]) => [...f.regles.map((r) => ({ p, ...r })), { p, id: p + '.declarer', source: f.declarer }]);
  const sansSource = regles.filter((r) => !r.source || !/^https:\/\//.test(r.source.url || '') || !OFFICIELS.includes(new URL(r.source.url).host) || (r.type && !String(r.source.cite || '').trim()));
  dit(F.LU_LE === '2026-12-23' && regles.length >= 12 && !sansSource.length, `F1 ${regles.length} règles, chacune avec sa page officielle, la phrase lue et la date (${F.LU_LE})`, sansSource.map((r) => r.id));

  // F2
  const faux = regles.filter((r) => r.montant != null).filter((r) => !formes(r.montant).some((f) => String(r.source.cite).includes(f))
    || (r.ventes != null && !String(r.source.cite).includes(String(r.ventes))));
  const imposta = regles.find((r) => r.id === 'it.imposta');
  dit(!faux.length && imposta && /15%/.test(imposta.source.cite), 'F2 chaque chiffre codé est écrit dans la phrase officielle citée (montant et nombre de ventes)', faux.map((r) => r.id + ':' + r.montant));

  // F3
  const v = [F.verdictSeuil(999.99, 1000), F.verdictSeuil(1000, 1000), F.verdictSeuil(1000.01, 1000), F.verdictSeuil(null, 1000), F.verdictSeuil(0, 1000)];
  const de = F.jaugesPays('DE', { eurAnnee: { ca: 12000, partiel: false }, eurAnneePrec: null, now: Date.UTC(2026, 11, 23) });
  const us = F.jaugesPays('US', { horsEuro: [{ ts: Date.UTC(2026, 5, 1), montant: 25000, devise: 'USD' }], now: Date.UTC(2026, 11, 23) });
  dit(JSON.stringify(v) === JSON.stringify(['auMoins', 'auMoins', 'atteint', 'passu', 'auMoins'])
    && de.find((j) => j.id === 'de.klein.annee').etat === 'auMoins' && de.find((j) => j.id === 'de.klein.prec').etat === 'passu'
    && us.find((j) => j.id === 'us.1099k').etat === 'auMoins'
    && !de.concat(us).some((j) => j.etat === 'sous'),
  'F3 au-dessus ⇒ dépassé ; en dessous ⇒ « au moins », jamais « non atteint » ; seuil pile pas dépassé ; rien lu ⇒ pas su ; 1099-K à 1 vente ⇒ « au moins »', { v, de: de.map((j) => j.etat), us: us.map((j) => j.etat) });

  // F4
  const b1 = F.bornes('anneeFiscaleGb', Date.UTC(2026, 3, 5, 12)), b2 = F.bornes('anneeFiscaleGb', Date.UTC(2026, 3, 6, 12));
  dit(b1.debut === Date.UTC(2025, 3, 6) && b1.fin === Date.UTC(2026, 3, 6) && b1.anneeFiscale === '2025-26' && b2.debut === Date.UTC(2026, 3, 6) && b2.anneeFiscale === '2026-27',
    'F4 année fiscale britannique : le 5 avril 2026 est en 2025-26, le 6 avril en 2026-27', { b1, b2 });

  // F5
  const hors = P.PAYS.filter((p) => p !== 'FR');
  const vides = hors.filter((p) => !F.fiscalitePays(p) && !(F.pasTrouve(p) && /^https:\/\//.test(F.pasTrouve(p).lien.url)));
  const doubles = hors.filter((p) => F.fiscalitePays(p) && F.PAS_TROUVE[p]);
  dit(hors.length >= 16 && !vides.length && !doubles.length, `F5 ${hors.length} pays hors de France : chacun ses seuils vérifiés ou « pas trouvé » avec un lien`, { vides, doubles });

  // F6
  const gb = F.jaugesPays('GB', { horsEuro: [{ ts: Date.UTC(2026, 5, 1), montant: 5000, devise: 'GBP' }], now: Date.UTC(2026, 11, 23) });
  const plat = gb.find((j) => j.id === 'gb.plateformes');
  dit(F.fiscalitePays('FR') === null && F.pasTrouve('FR') === null && plat && plat.etat === 'devise' && gb.find((j) => j.id === 'gb.trading').etat === 'atteint',
    'F6 la France n’est pas ici ; 5 000 £ ne se comparent pas aux 2 000 € (« VRM ne convertit pas ») mais dépassent les 1 000 £', gb.map((j) => [j.id, j.etat]));

  // F7
  const pv = texte('src/PaysVendeur.jsx'), compta = lire('src/ecrans/Compta.jsx');
  dit(/\{tr\('fisc\.pasConseiller'\)\}/.test(pv) && /href=\{j\.source\.url\}/.test(pv) && /href=\{pt\.lien\.url\}/.test(pv)
    && /<DeclarerPays pays=\{paysC\} ligne=\{ligneDeclPays\} horsEuro=\{horsEuroPays\}\/>/.test(compta) && /ventesEbayHorsEuro\(ebayCommandes/.test(compta),
  'F7 l’écran dit « VRM n’est pas un conseiller fiscal », le lien de chaque seuil, et Argent → Déclarer lui passe ses chiffres');

  // F9 — Leboncoin et Vestiaire « Arrive bientôt » (23 déc., décision de Julien) : jamais présentés comme ouverts hors de France.
  const fiscTextes = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/fisc.js`)).join('\n');
  dit(/const PLATEFORMES_OUVERTES = \['Vinted', 'eBay'\];/.test(pv) && /plateformes: dac7Brut\.plateformes\.filter\(\(p\) => PLATEFORMES_OUVERTES\.includes\(p\.plateforme\)\)/.test(pv) && !/Leboncoin|Vestiaire/i.test(fiscTextes),
    'F9 hors de France, DAC7 ne liste que Vinted et eBay ; aucun texte fisc.* ne présente Leboncoin ou Vestiaire (« Arrive bientôt »)');

  // F10 — les points pro hors de France : chaque valeur a SA source officielle, sinon null et le texte neutre.
  {
    const mauvais = [];
    for (const pays of Object.keys(F.FISCALITE_PAYS).concat(Object.keys(F.PAS_TROUVE))) for (const pl of ['vinted', 'ebay', null]) {
      const r = F.pointsPro(pays, pl); if (!r) { mauvais.push(pays + ' rien'); continue; }
      if (r.organisme && !(r.organisme.source && OFFICIELS.includes(new URL(r.organisme.source.url).host))) mauvais.push(pays + ' organisme sans source');
      if (r.prelevement.valeur !== null && !(r.prelevement.source && OFFICIELS.includes(new URL(r.prelevement.source.url).host))) mauvais.push(pays + ' prélèvement sans source');
      if (r.facture.valeur !== null) mauvais.push(pays + ' facture devinée');
      if ((r.organisme === null || r.prelevement.valeur === null || r.facture.valeur === null) !== r.neutre) mauvais.push(pays + ' neutre');
    }
    dit(!mauvais.length && F.pointsPro('FR') === null && F.pointsPro('US', 'ebay').prelevement.valeur === true && F.pointsPro('US', 'vinted').prelevement.valeur === null,
      'F10 points pro hors de France : organisme et prélèvement seulement avec leur source officielle, facture jamais devinée, inconnu ⇒ neutre', mauvais);
  }

  // F8
  const cles = Object.keys((await import('file://' + path.join(R, 'src/i18n/langues/fr/fisc.js'))).default);
  const manque = [];
  for (const l of ['en', 'es', 'it', 'de']) { const d = (await import('file://' + path.join(R, `src/i18n/langues/${l}/fisc.js`))).default; for (const k of cles) if (!String(d[k] || '').trim()) manque.push(l + ':' + k); }
  const utilisees = regles.filter((r) => r.cle).map((r) => r.cle).filter((k) => !cles.includes(k));
  dit(cles.length >= 30 && !manque.length && !utilisees.length, `F8 ${cles.length} textes fisc.* dans les 5 langues, chaque règle a son texte`, { manque: manque.slice(0, 10), utilisees });
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const { execFileSync } = require('child_process');
    let vus = 0;
    for (const [k, [, , , ctrl]] of Object.entries(MUTATIONS)) {
      let sortie = '';
      try { sortie = execFileSync(process.execPath, [__filename, '--mutation=' + k], { encoding: 'utf8' }); } catch (e) { sortie = String(e.stdout || ''); }
      const rouge = new RegExp('^KO  ' + ctrl, 'm').test(sortie);
      console.log(`${rouge ? 'OK ' : 'KO '} mutation ${k} ⇒ ${ctrl} ${rouge ? 'rouge' : 'reste vert'}`);
      if (rouge) vus++;
    }
    const total = Object.keys(MUTATIONS).length;
    console.log(`\n${vus === total ? '✅' : '❌'} audit-fiscalite-pays --prouve : ${vus}/${total}`);
    process.exit(vus === total ? 0 : 1);
  }
  try { await auditer(); } finally { for (const p of tmp) try { fs.unlinkSync(p); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-fiscalite-pays : ${n - ko} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { for (const p of tmp) try { fs.unlinkSync(p); } catch (_) {} console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
