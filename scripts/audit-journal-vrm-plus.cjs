// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « CE QUE VRM A FAIT POUR TOI » — les gestes automatiques ajoutés au journal (11 déc., lot confiance-argent)
//         node scripts/audit-journal-vrm-plus.cjs            → contrôle
//         node scripts/audit-journal-vrm-plus.cjs --prouve   → chaque mutation doit faire rougir
// ═══════════════════════════════════════════════════════════════════════════
// Exécute src/journalVrmPlus.js (factures envoyées, N° réattribués, e-mails rangés comptés par jour de Paris, fusion,
// période) et src/securiteCompte.js (`ligneJournal`, `filtrerJournal`) sur des lignes INVENTÉES (dépôt public), puis
// juge le code de l'écran (Réglages → Journal) : lectures PROJETÉES (jamais `select=data`, §4.4), e-mails bornés à 7 jours,
// le journal des N° LU (aucun second registre), « pas lu » nommé.
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const { prouver, sansCommentaires } = require('./_mutations-gardien.cjs');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['une facture pas encore envoyée comptée comme envoyée', 'src/journalVrmPlus.js', "e && e.etat === 'envoyee' ? ms(e.at) : null", 'e ? ms(e.at) : null'],
    ['toute ligne du journal des N° prise pour un doublon réglé', 'src/journalVrmPlus.js', "if (!l || l.quoi !== 'doublon') continue;", 'if (!l) continue;'],
    ['un e-mail « à vérifier » compté comme rangé', 'src/journalVrmPlus.js', "if (!x || x.etat !== 'integre') continue;", 'if (!x) continue;'],
    ['le jour d’un e-mail pris en UTC (pas Paris)', 'src/journalVrmPlus.js', 'const j = jourParis(at); if (!j) continue;', 'const j = new Date(at).toISOString().slice(0, 10); if (!j) continue;'],
    ['« 7 jours » qui en prend 14', 'src/journalVrmPlus.js', 'jourParis(maintenant - 6 * 86400000)', 'jourParis(maintenant - 13 * 86400000)'],
    ['une source pas lue rendue vide (« rien lu » = « rien »)', 'src/journalVrmPlus.js', '  if (!Array.isArray(rows)) return null;\n  const out = [];', '  if (!Array.isArray(rows)) return [];\n  const out = [];'],
    ['les factures lues en entier (select=data, PDF compris)', 'src/ecrans/Reglages.jsx', 'select=numero:data->>number,transaction:data->>transaction,envoi:data->envoi', 'select=id,data'],
    ['les e-mails lus sans borne de date', 'src/ecrans/Reglages.jsx', '&data->>at=gte.${encodeURIComponent(depuisSeptJours())}', ''],
    ['« pas lu » plus dit sous la liste', 'src/ecrans/Reglages.jsx', "const pasLuPlus = ['factures', 'numeros', 'emails', 'colis', 'retraits'].filter((k) => plus[k] === null);", 'const pasLuPlus = [];'],
  ];
  process.exit(prouver(__filename, MUT, R) ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, nom, det = '') => { if (c) { ok++; console.log('  ✅ ' + nom); } else { ko++; console.log('  ❌ ' + nom + (det ? ' — ' + det : '')); } };

(async () => {
  let J = null, S = null;
  try { J = await import('file://' + path.join(R, 'src/journalVrmPlus.js')); S = await import('file://' + path.join(R, 'src/securiteCompte.js')); } catch (e) { dit(false, 'les modules se chargent', e.message); }
  if (J && S) {
    const t = (s) => Date.parse(s);
    // Factures
    const F = J.evenementsFactures([
      { numero: 'FA-2026-0040', transaction: '91001', envoi: { etat: 'envoyee', at: '2026-12-11T09:15:00Z', auto: true } },
      { numero: 'FA-2026-0041', transaction: '91002', envoi: { etat: 'en-cours', at: '2026-12-11T09:16:00Z' } },
      { numero: 'FA-2026-0042', transaction: '91003', envoi: { etat: 'refusee', at: '2026-12-11T09:17:00Z' } },
      { numero: 'FA-2026-0043', transaction: '91004', envoi: null },
    ]);
    dit(Array.isArray(F) && F.length === 1 && F[0].cle.facture === 'FA-2026-0040' && F[0].auto === true && F[0].at === t('2026-12-11T09:15:00Z'), 'factures : seule l’envoyée est un geste fait (en cours, refusée, jamais envoyée : non)', JSON.stringify(F));
    dit(J.evenementsFactures(null) === null && Array.isArray(J.evenementsFactures([])) && J.evenementsFactures([]).length === 0, 'factures : pas lues ⇒ null (dit), lues sans envoi ⇒ []');
    // N°
    const N = J.evenementsNumeros([
      { at: '2026-12-10T08:00:00Z', id: '5550001', num: '45', de: '12', quoi: 'doublon' },
      { at: '2026-12-10T08:01:00Z', id: '5550002', num: '46', quoi: 'main' },
      { at: '2026-12-10T08:02:00Z', id: '5550003', num: '47', quoi: 'auto' },
      { at: '2026-12-10T08:03:00Z', id: '5550004', num: '48', de: '30', quoi: 'reprise' },
    ]);
    dit(Array.isArray(N) && N.length === 1 && N[0].num === '45' && N[0].de === '12' && N[0].cle.item === '5550001', 'N° : seul le doublon réglé par VRM (une saisie, une reprise, un N° neuf ne le sont pas)', JSON.stringify(N));
    dit(J.evenementsNumeros(undefined) === null, 'N° : journal pas lu ⇒ null');
    // E-mails : comptés par jour de PARIS
    const E = J.evenementsEmails([
      { at: '2026-12-10T22:30:00Z', etat: 'integre' },   // 23 h 30 à Paris, le 10
      { at: '2026-12-10T23:30:00Z', etat: 'integre' },   // 0 h 30 à Paris, le 11
      { at: '2026-12-11T10:00:00Z', etat: 'integre' },
      { at: '2026-12-11T10:05:00Z', etat: 'a-verifier' },
      { at: '2026-12-11T10:06:00Z', etat: 'erreur' },
    ]);
    const parN = Array.isArray(E) ? E.map((e) => e.n).sort().join(',') : '';
    dit(Array.isArray(E) && E.length === 2 && parN === '1,2', 'e-mails : comptés par jour de Paris (0 h 30 le 11 compte le 11), seuls les rangés', JSON.stringify(E));
    dit(J.evenementsEmails(null) === null, 'e-mails : pas lus ⇒ null');
    // Fusion + période
    const base = [{ at: t('2026-12-09T12:00:00Z'), type: 'offre_acceptee', resultat: 'ok', compte: '111', cle: { item: '777' } }, { at: null, type: 'republication', resultat: 'en_cours', cle: {} }];
    const tous = J.fusionnerJournal(base, F, N, E, null);
    dit(tous.length === 6 && tous[0].at == null && tous.slice(1).every((e, i, a) => i === 0 || Number(a[i - 1].at) >= Number(e.at)), 'fusion : du plus récent au plus ancien, « en cours » en tête, une source null n’ajoute rien', tous.map((e) => e.type).join(','));
    const M = t('2026-12-11T15:00:00Z');
    const jour = J.filtrerPeriode(tous, 'jour', M).filter((e) => e.at != null);
    dit(jour.length === 2 && jour.every((e) => ['facture_envoyee', 'ranges_emails'].includes(e.type)), 'période « aujourd’hui » : depuis minuit à Paris', jour.map((e) => e.type).join(','));
    const vieux = { at: t('2026-12-04T10:00:00Z'), type: 'baisse_prix', resultat: 'ok', cle: {} };
    const limite = { at: t('2026-12-05T10:00:00Z'), type: 'baisse_prix', resultat: 'ok', cle: {} };
    const sem = J.filtrerPeriode([vieux, limite], 'semaine', M);
    dit(sem.length === 1 && sem[0] === limite, 'période « 7 jours » : aujourd’hui + les 6 jours d’avant (le 5 oui, le 4 non)', JSON.stringify(sem.map((e) => e.at)));
    dit(J.filtrerPeriode([vieux], 'tout', M).length === 1, 'période « tout » : rien retiré');
    // La ligne lisible
    const L = S.ligneJournal(N[0], { numeroDeItem: (id) => (id === '5550001' ? '45' : null) });
    dit(L.article === 'N°45' && L.montant === 'avant N°12', 'ligne : l’article par son N° actuel (sa fiche), l’ancien N° dit, jamais deux fois le même', JSON.stringify(L));
    const Lf = S.ligneJournal(F[0], {});
    dit(Lf.article === 'FA-2026-0040' && Lf.resultat === 'Fait', 'ligne : la facture par SON numéro, « Fait »', JSON.stringify(Lf));
    dit(S.filtrerJournal(tous, { type: 'factures' }).length === 1 && S.filtrerJournal(tous, { type: 'numeros' }).length === 1 && S.filtrerJournal(tous, { type: 'emails' }).length === 2, 'filtres : Factures, N°, E-mails');
  }
  // Le code de l'écran
  const REG = sansCommentaires(fs.readFileSync(path.join(R, 'src/ecrans/Reglages.jsx'), 'utf8'));
  const jv = (REG.match(/function JournalVrm\([^)]*\) \{[\s\S]*?\n\}\n/) || [''])[0];
  const lectures = jv.match(/lireTout\(`[^`]*`/g) || [];
  dit(lectures.length === 2 && lectures.every((q) => !/select=(id,)?data(&|`|,|$)/.test(q) && /select=[a-z]+:data->/.test(q)), 'écran : factures et e-mails lus PROJETÉS (jamais select=data, jamais le PDF)', lectures.join(' | '));
  dit(/email_reception_\*&data->>at=gte\.\$\{encodeURIComponent\(depuisSeptJours\(\)\)\}/.test(jv), 'écran : les e-mails bornés aux 7 derniers jours');
  dit(/load\(CLE_JOURNAL_NUMEROS_VU, \[\]\)/.test(jv) && !/save\(/.test(jv), 'écran : le journal des N° est LU (aucun second registre, rien écrit)');
  dit(/const pasLuPlus = \['factures', 'numeros', 'emails', 'colis', 'retraits'\]\.filter\(\(k\) => plus\[k\] === null\);/.test(jv) && /data-journal-pas-lu-plus/.test(jv), 'écran : une source pas lue est nommée sous la liste');
  dit(/PERIODES_JOURNAL\.map/.test(jv) && /useState\((?:'semaine'|periode === 'jour' \|\| periode === 'tout' \? periode : 'semaine')\)/.test(jv), 'écran : la période (aujourd’hui · 7 jours · tout), 7 jours d’abord');
  console.log(ko ? `\n❌ journal-vrm-plus : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ journal-vrm-plus : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
