// ════════════════════════════════════════════════════════════════════════════
//  BANC DES MILLIERS (7 déc., chantier « charge-milliers »)
//
//  Des MILLIERS de vendeurs inventés (2 000 puis 5 000), chacun GROS : 3 000
//  ventes, 2 000 achats, 3 000 annonces, leurs e-mails (vente, bordereau,
//  finalisation, suivi de colis) — ~20 700 lignes et ~60 Mo par vendeur
//  (`_gabarit-milliers.cjs`, partagé par tous, copie à l'écriture). Servis par
//  le faux PostgREST local (`_faux-postgrest.cjs`), qui compte chaque requête
//  et chaque octet envoyé (l'égress de Supabase). On exécute les VRAIES routes :
//    · A — le cron du matin, du soir, le widget, sur des GROS vendeurs : ce que
//      coûte UN vendeur (requêtes, Ko), qui ne doit dépendre ni de N ni monter ;
//    · B — les passages qui balaient TOUS les vendeurs (soir à l'heure, réveil,
//      groupes, colis, factures, alertes, eBay, sondes) et la réception d'un
//      e-mail, à 2 000 puis 5 000 vendeurs : le coût GLOBAL d'un passage reste
//      petit et le coût par vendeur ne grandit pas avec N ;
//    · C — les projections : égress par mois (Supabase) et durée d'un balayage
//      face à la limite Hobby de Vercel (300 s, budget du cron 240 s).
//  Chaque seuil a été posé sur la mesure du 7 déc. ET dépasse le code d'avant
//  (640285fe6) : le banc ROUGIT si une régression revient.
//
//  ⚠️ JAMAIS UN APPEL À LA PRODUCTION : `fetch` du processus ne sert que la base
//  locale (`_routes.cjs`/`brancherFetch`) ; aucune donnée réelle (tout est inventé).
//
//  Lancer :  node scripts/charge/banc-milliers.cjs              (2 000 et 5 000)
//            MILLIERS=2000 node scripts/charge/banc-milliers.cjs (un seul palier)
//            MILLIERS_PARTIES=A|B  · MILLIERS_JSON=sortie.json
//  ~3 Go de mémoire (NODE_OPTIONS=--max-old-space-size=3072) ; quelques minutes.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const { creerBase, NEUTRE } = require('./_faux-postgrest.cjs');
const { preparer, appeler, semer } = require('./_routes.cjs');
const { gabaritMilliers } = require('./_gabarit-milliers.cjs');

const PALIERS = String(process.env.MILLIERS || '2000,5000').split(',').map(Number).filter((n) => n > 0);
const PARTIES = String(process.env.MILLIERS_PARTIES || 'A,B').split(',');
const SORTIE = process.env.MILLIERS_JSON || null;
const GROS = { ventes: 3000, achats: 2000, annonces: 3000 };
const N_GROS = 6;                 // partie A : 6 gros vendeurs passés EN ENTIER
const N_WIDGET = 12, N_EMAILS = 10;

// ── Hypothèses des projections (dites dans la sortie, jamais cachées) ──
const LATENCE_MS = 30;            // aller-retour Vercel → Supabase (même région), par requête
const PARALLELE = 8;              // vendeurs traités en même temps (api/_lib/cron-lots.js)
const BUDGET_CRON_S = 240;        // VRM_CRON_BUDGET_MS par défaut ; Vercel Hobby coupe à 300 s
const PAR_JOUR = {                // passages par jour (.github/workflows/*.yml, 7 déc.)
  matin: 1,                       // curseur du jour : chaque vendeur une fois
  soir: 1,
  soirheure: 6,                   // resume-soir-heure.yml : '13 16-21 * * *'
  soirheureALHeure: 1,            // (9 déc.) au moins un de ces passages calcule le résumé (A, 20 h 30) ; « déjà envoyé » ensuite
  reveil: 18,                     // reveil-notifs.yml : '7,37 3-11 * * *'
  widget: 48,                     // hypothèse : un rafraîchissement du widget iPhone toutes les 30 min
  email: 30,                      // hypothèse : 30 e-mails reçus par vendeur et par jour (gros vendeur)
};

// ── Seuils (mesure du 7 déc. → seuil ; entre crochets : le code d'avant) ──
const SEUILS = {
  // A — un GROS vendeur
  matinKo: 21000,       // 17,6 Mo mesurés (dont 5,3 Mo de PDF rattrapés une fois) [27,8 Mo]
  matinReq: 430,        // ~375 [~490]
  soirKo: 6000,         // ~4,8 Mo
  soirReq: 160,
  soirheureKo: 3200,    // (9 déc.) le passage horaire À L'HEURE (20 h 30) : le résumé seul, ~2,7 Mo et 58 requêtes mesurés
  soirheureReq: 70,
  widgetKo: 1700,       // 1,6 Mo par rafraîchissement [1,8 Mo : toutes les ventes de l'histoire]
  widgetReq: 40,
  // B — les balayages, à N vendeurs
  balayageGlobalKoParMille: 70,   // lectures globales d'UN passage (liste des vendeurs, curseurs, baux) : ~48 Ko par millier de vendeurs
  balayageGlobalKoFixe: 20,
  balayageReqParVendeur: 7,       // réveil : 6 requêtes par vendeur ; soir à l'heure : 4
  balayageKoParVendeur: 1,        // quelques dizaines d'octets par vendeur
  emailKo: 30,                    // octets lus pour RANGER un e-mail [734 Ko à 2 000 vendeurs, 1,8 Mo à 5 000 : tout le registre]
  emailReq: 30,
  // C — projections
  balayageS: BUDGET_CRON_S,       // un balayage de TOUS les vendeurs tient dans le budget du cron
};

let ok = 0, ko = 0;
const rapport = { hypotheses: { LATENCE_MS, PARALLELE, BUDGET_CRON_S, PAR_JOUR, GROS }, seuils: SEUILS, A: {}, B: {}, C: {} };
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d !== undefined ? ` — ${d}` : ''}`); };
const kio = (o) => Math.round(o / 1024);

function classer(J) {
  const glob = J.filter((x) => !x.owner || x.owner === NEUTRE);
  const parV = J.filter((x) => x.owner && x.owner !== NEUTRE);
  const somme = (L) => L.reduce((a, x) => a + (x.sortis || 0), 0);
  return { glob: glob.length, globOctets: somme(glob), parV: parV.length, parVOctets: somme(parV), vendeurs: new Set(parV.map((x) => x.owner)).size, total: J.length };
}
const CRON = { matin: {}, soir: { moment: 'soir' }, soirheure: { moment: 'soir', passage: 'heure' }, reveil: { moment: 'reveil' }, groupe: { moment: 'groupe' }, colis: { moment: 'colis' }, factures: { moment: 'factures' }, alertes: { moment: 'alertes' }, ebayveille: { moment: 'ebayveille' }, ebayauto: { moment: 'ebayauto' }, sondes: { moment: 'sondes' } };
const cron = (B, m) => appeler(B, 'ship-reminders', { query: CRON[m], headers: { authorization: 'Bearer secret-cron-banc' } }, m);
// (9 déc., main au vert) LE PASSAGE HORAIRE DU SOIR DÉPEND DE L'HEURE DE PARIS : avant l'heure du résumé (20 h par
// défaut, api/_lib/notif-textes.js), il ne lit que le mémo et les préférences (quelques octets par vendeur) ; à
// l'heure, il CALCULE le résumé (les colis du vendeur, ~400 Ko pour un gros vendeur, comme le cron du soir). Le banc
// lisait l'horloge du conteneur : vert le jour, rouge chaque soir de 20 h à minuit (le code d'avant le 9 déc.
// aussi, à 19 h). Chaque régime est donc joué à SON heure, fixée, et jugé par SES seuils : B « avant l'heure »
// (15 h), A « à l'heure » (20 h 30, gros vendeurs, seuils du soir). Comme scripts/_horloge-notif.cjs.
function instantParis(h, mn = 0) {
  // (13 déc., train) Le DIMANCHE soir, le cron ajoute le bilan de la semaine (api/ship-reminders.js) : mesuré 6,9 Mo et 162 requêtes
  // par gros vendeur, au-dessus des seuils d'un soir ordinaire — le banc était rouge chaque dimanche (main compris). Le jour joué
  // est donc un jour ORDINAIRE : aujourd'hui, ou la veille si l'on est dimanche à Paris.
  const fmtJour = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
  const dimanche = (t) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short' }).format(t) === 'Sun';
  const jour = fmtJour(dimanche(new Date()) ? new Date(Date.now() - 86400000) : new Date());
  const heureParis = (t) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).format(t));
  for (const dec of [1, 2]) { const t = Date.parse(`${jour}T${String(h - dec).padStart(2, '0')}:${String(mn).padStart(2, '0')}:00Z`); if (heureParis(t) === h) return t; }
  throw new Error('heure de Paris introuvable');
}
async function aLHeure(t, f) {
  const D = global.Date, ecart = t - D.now();
  class Horloge extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ecart); } static now() { return D.now() + ecart; } }
  global.Date = Horloge;
  try { return await f(); } finally { global.Date = D; }
}
const AVANT_HEURE = () => instantParis(15, 0), A_L_HEURE = () => instantParis(20, 30);
const cronA = (B, m, t) => aLHeure(t, () => cron(B, m));
async function mesurer(B, f) { B.remettre(); B.journaliser(true); const r = await f(); const c = classer(B.journal() || []); B.journaliser(false); return { r, c }; }
async function emails(B, gr, n, N) {
  const res = [];
  for (let k = 0; k < n; k++) {
    const i = Math.floor((k * 7919) % N);
    res.push(await appeler(B, 'email-inbound', { method: 'POST', headers: { 'x-vrm-email-key': 'secret-reception-banc' }, body: { messageId: `<milliers-${N}-${k}@banc.invalid>`, to: gr.adresse(i), from: 'Vinted <no-reply@vinted.fr>', subject: 'Nouveau message de acheteur' + k, text: 'Toujours dispo ? ' + k, html: '', attachments: [] } }, 'email'));
  }
  return res;
}

(async () => {
  const t0 = Date.now();
  const gabarit = gabaritMilliers(GROS);

  // ═══ A — ce que coûte UN gros vendeur ═══
  if (PARTIES.includes('A')) {
    process.env.VRM_CRON_BUDGET_MS = '600000';   // les N_GROS passent EN ENTIER (aucun arrêt par le budget)
    const B = creerBase({ vendeurs: N_GROS, gabarit });
    const octetsVendeur = B.gabarit.reduce((a, r) => a + Buffer.byteLength(JSON.stringify(r.data)), 0);
    console.log(`\n═══ A · ${N_GROS} gros vendeurs : ${B.gabarit.length} lignes, ${Math.round(octetsVendeur / 1048576)} Mo chacun ═══`);
    preparer(B); const gr = await semer(B, { table: true });
    const A = rapport.A;
    for (const m of ['matin', 'soir', 'soirheure']) {
      // Le soir et le passage horaire À L'HEURE du résumé (20 h 30, Paris) : leur coût entier, quelle que soit
      // l'heure du conteneur. Le passage horaire sur une base neuve : le cron du soir y a déjà posé le mémo du jour.
      const Bm = m === 'soirheure' ? creerBase({ vendeurs: N_GROS, gabarit }) : B;
      if (Bm !== B) { preparer(Bm); await semer(Bm, { table: true }); }
      const { r, c } = await mesurer(Bm, () => (m === 'matin' ? cron(Bm, m) : cronA(Bm, m, A_L_HEURE())));
      if (m === 'soirheure') {
        // Le régime est bien celui annoncé : chaque gros vendeur a CALCULÉ son résumé (pas « pas encore 20 h »).
        const bl = (r.corps && Array.isArray(r.corps.bilans)) ? r.corps.bilans : [];
        const calcules = bl.filter((x) => x && typeof x.soir === 'string' && !/^pas encore/.test(x.soir) && !/pas lues|illisible/.test(x.soir)).length;
        dit(calcules === N_GROS, `A soirheure : à 20 h 30 (Paris), chaque gros vendeur a calculé son résumé`, `${calcules}/${N_GROS} · ${[...new Set(bl.map((x) => x && x.soir))].slice(0, 3).join(' | ')}`);
      }
      const parVKo = c.parVOctets / 1024 / N_GROS, parVReq = c.parV / N_GROS;
      A[m] = { code: r.code, ms: r.ms, vendeurs: c.vendeurs, koParVendeur: Math.round(parVKo), reqParVendeur: Math.round(parVReq), globalKo: kio(c.globOctets), globalReq: c.glob };
      console.log(`   ${m} : ${r.code} en ${r.ms} ms · ${c.vendeurs}/${N_GROS} vendeurs · ${Math.round(parVReq)} req et ${Math.round(parVKo)} Ko par vendeur · global ${c.glob} req ${kio(c.globOctets)} Ko`);
      dit(r.code === 200 && !r.erreur && c.vendeurs === N_GROS, `A ${m} : la route répond et passe les ${N_GROS} vendeurs`, r.erreur ? r.erreur.slice(0, 200) : `${c.vendeurs} vendeurs`);
      dit(parVKo <= SEUILS[m + 'Ko'], `A ${m} : au plus ${SEUILS[m + 'Ko']} Ko lus par gros vendeur`, `${Math.round(parVKo)} Ko`);
      dit(parVReq <= SEUILS[m + 'Req'], `A ${m} : au plus ${SEUILS[m + 'Req']} requêtes par gros vendeur`, `${Math.round(parVReq)}`);
    }
    {
      const { r, c } = await mesurer(B, async () => { const L = []; for (let i = 0; i < N_WIDGET; i++) L.push(await appeler(B, 'widget', { query: { k: gr.jetonWidget(i % N_GROS) } }, 'widget')); return L; });
      const koUn = (c.globOctets + c.parVOctets) / 1024 / N_WIDGET, reqUn = c.total / N_WIDGET;
      const tousOk = r.every((x) => x.code === 200 && !x.erreur);
      A.widget = { koParRafraichissement: Math.round(koUn), reqParRafraichissement: Math.round(reqUn), msMoyen: Math.round(r.reduce((a, x) => a + x.ms, 0) / r.length) };
      console.log(`   widget : ${Math.round(reqUn)} req et ${Math.round(koUn)} Ko par rafraîchissement`);
      dit(tousOk, 'A widget : 200 à chaque rafraîchissement', r.filter((x) => x.code !== 200).map((x) => x.code).join(',') || 'ok');
      dit(koUn <= SEUILS.widgetKo, `A widget : au plus ${SEUILS.widgetKo} Ko par rafraîchissement (les ventes du MOIS, pas toute l'histoire)`, `${Math.round(koUn)} Ko`);
      dit(reqUn <= SEUILS.widgetReq, `A widget : au plus ${SEUILS.widgetReq} requêtes par rafraîchissement`, `${Math.round(reqUn)}`);
    }
  }

  // ═══ B — les balayages de TOUS les vendeurs, à 2 000 puis 5 000 ═══
  if (PARTIES.includes('B')) {
    process.env.VRM_CRON_BUDGET_MS = '200000';
    for (const N of PALIERS) {
      const tN = Date.now();
      const B = creerBase({ vendeurs: N, gabarit });
      preparer(B); const gr = await semer(B, { table: true });
      console.log(`\n═══ B · ${N} vendeurs (×${B.gabarit.length} lignes : ${(N * B.gabarit.length / 1e6).toFixed(1)} M de lignes servies) ═══`);
      const res = rapport.B[N] = {};
      for (const m of ['soirheure', 'reveil', 'groupe', 'colis', 'factures', 'alertes', 'ebayveille', 'ebayauto', 'sondes']) {
        // Le passage horaire du soir AVANT l'heure du résumé (15 h, Paris) : ce que coûtent ses 6 passages de la
        // journée chez les vendeurs pas encore à leur heure. À l'heure, il est jugé en A (seuils du soir).
        const { r, c } = await mesurer(B, () => (m === 'soirheure' ? cronA(B, m, AVANT_HEURE()) : cron(B, m)));
        if (m === 'soirheure') {
          const bl = (r.corps && Array.isArray(r.corps.bilans)) ? r.corps.bilans : [];
          const avant = bl.filter((x) => x && typeof x.soir === 'string' && /^pas encore/.test(x.soir)).length;
          dit(avant === N, `B${N} soirheure : à 15 h (Paris), aucun résumé calculé (« pas encore 20 h » pour chaque vendeur)`, `${avant}/${N}`);
        }
        const reqV = c.parV / N, koV = c.parVOctets / 1024 / N;
        // Les requêtes d'un vendeur sont en série, PARALLELE vendeurs à la fois ; les lectures globales en série.
        const proj = (Math.ceil(c.parV / PARALLELE) + c.glob) * LATENCE_MS / 1000;
        const plafondGlobal = SEUILS.balayageGlobalKoFixe + SEUILS.balayageGlobalKoParMille * N / 1000;
        res[m] = { code: r.code, ms: r.ms, globalReq: c.glob, globalKo: kio(c.globOctets), vendeurs: c.vendeurs, reqParVendeur: +reqV.toFixed(2), koParVendeur: +koV.toFixed(3), projectionS: Math.round(proj) };
        console.log(`   ${m.padEnd(10)} : ${r.code} en ${r.ms} ms · global ${c.glob} req ${kio(c.globOctets)} Ko · ${c.vendeurs} vendeurs touchés, ${reqV.toFixed(2)} req et ${(koV * 1024).toFixed(0)} o par vendeur · en prod ≈ ${Math.round(proj)} s`);
        dit(r.code === 200 && !r.erreur, `B${N} ${m} : la route répond`, r.erreur ? r.erreur.slice(0, 200) : undefined);
        // Un seuil « au plus » ne passe jamais sur une base qui n'a rien reçu : chaque passage lit la base,
        // et ceux qui balaient les vendeurs un par un les passent TOUS (budget large).
        dit(c.total > 0 && (!['soirheure', 'reveil'].includes(m) || c.vendeurs === N), `B${N} ${m} : la base a bien servi le passage${['soirheure', 'reveil'].includes(m) ? ` et ses ${N} vendeurs` : ''}`, `${c.total} req · ${c.vendeurs} vendeurs`);
        dit(kio(c.globOctets) <= plafondGlobal, `B${N} ${m} : au plus ${Math.round(plafondGlobal)} Ko de lectures GLOBALES par passage (${SEUILS.balayageGlobalKoParMille} Ko par millier de vendeurs)`, `${kio(c.globOctets)} Ko`);
        dit(reqV <= SEUILS.balayageReqParVendeur && koV <= SEUILS.balayageKoParVendeur, `B${N} ${m} : par vendeur au plus ${SEUILS.balayageReqParVendeur} requêtes et ${SEUILS.balayageKoParVendeur} Ko`, `${reqV.toFixed(2)} req · ${(koV * 1024).toFixed(0)} o`);
        dit(proj <= SEUILS.balayageS, `B${N} ${m} : projeté en production (${LATENCE_MS} ms/req, ${PARALLELE} en parallèle), le balayage tient dans ${SEUILS.balayageS} s`, `${Math.round(proj)} s`);
      }
      {
        const { r, c } = await mesurer(B, () => emails(B, gr, N_EMAILS, N));
        const koUn = (c.globOctets + c.parVOctets) / 1024 / N_EMAILS, reqUn = c.total / N_EMAILS;
        const ranges = r.filter((x) => x.code === 200 && !x.erreur).length;
        res.email = { koParEmail: Math.round(koUn), reqParEmail: Math.round(reqUn), ranges };
        console.log(`   email      : ${ranges}/${N_EMAILS} rangés · ${Math.round(reqUn)} req et ${Math.round(koUn)} Ko lus par e-mail`);
        dit(ranges === N_EMAILS && c.parV > 0, `B${N} email : chaque e-mail rangé (200) et écrit chez son vendeur`, `${ranges}/${N_EMAILS} · ${c.parV} req chez les vendeurs`);
        dit(koUn <= SEUILS.emailKo, `B${N} email : au plus ${SEUILS.emailKo} Ko lus pour ranger un e-mail, quel que soit N (table indexée des adresses, marqueur de la migration 055)`, `${Math.round(koUn)} Ko`);
        dit(reqUn <= SEUILS.emailReq, `B${N} email : au plus ${SEUILS.emailReq} requêtes par e-mail`, `${Math.round(reqUn)}`);
      }
      console.log(`   (palier ${N} en ${Math.round((Date.now() - tN) / 1000)} s)`);
    }
    // Le coût par vendeur ne grandit pas avec N.
    if (PALIERS.length >= 2) {
      const [a, b] = [rapport.B[PALIERS[0]], rapport.B[PALIERS[PALIERS.length - 1]]];
      for (const m of ['soirheure', 'reveil']) dit(b[m].reqParVendeur <= a[m].reqParVendeur * 1.1 + 0.05, `B ${m} : requêtes par vendeur stables de ${PALIERS[0]} à ${PALIERS[PALIERS.length - 1]}`, `${a[m].reqParVendeur} → ${b[m].reqParVendeur}`);
      dit(b.email.koParEmail <= a.email.koParEmail * 1.2 + 2, `B email : Ko par e-mail stables de ${PALIERS[0]} à ${PALIERS[PALIERS.length - 1]}`, `${a.email.koParEmail} → ${b.email.koParEmail}`);
    }
  }

  // ═══ C — projections (informatives : les hypothèses sont en tête du fichier) ═══
  if (rapport.A.matin && Object.keys(rapport.B).length) {
    const NB = PALIERS[PALIERS.length - 1], b = rapport.B[NB];
    const koJour = rapport.A.matin.koParVendeur * PAR_JOUR.matin + rapport.A.soir.koParVendeur * PAR_JOUR.soir
      + b.soirheure.koParVendeur * PAR_JOUR.soirheure + (rapport.A.soirheure ? rapport.A.soirheure.koParVendeur : 0) * PAR_JOUR.soirheureALHeure + b.reveil.koParVendeur * PAR_JOUR.reveil
      + rapport.A.widget.koParRafraichissement * PAR_JOUR.widget + b.email.koParEmail * PAR_JOUR.email;
    const goMois = (n) => +(koJour * 30 * n / 1048576).toFixed(0);
    const sMatin = rapport.A.matin.reqParVendeur * LATENCE_MS / 1000;
    const vendeursParPassage = Math.floor(BUDGET_CRON_S / Math.max(0.001, sMatin)) * PARALLELE;
    rapport.C = { koParGrosVendeurParJour: Math.round(koJour), goParMois: { 1000: goMois(1000), 2000: goMois(2000), 5000: goMois(5000) }, secondesMatinParVendeur: +sMatin.toFixed(1), vendeursMatinParPassage: vendeursParPassage, passagesMatinParJour: 10 };
    console.log(`\n═══ C · projections (gros vendeurs : ${GROS.ventes} ventes, ${GROS.achats} achats, ${GROS.annonces} annonces) ═══`);
    console.log(`   égress Supabase des crons, widget et e-mails : ${Math.round(koJour / 1024)} Mo par gros vendeur et par jour → ${goMois(1000)} Go/mois à 1 000, ${goMois(2000)} à 2 000, ${goMois(5000)} à 5 000`);
    console.log(`   matin : ~${sMatin.toFixed(1)} s de requêtes par gros vendeur → ~${vendeursParPassage} vendeurs par passage de ${BUDGET_CRON_S} s (10 passages par jour : ${vendeursParPassage * 10})`);
  }

  console.log(`\n${ok} ✅ · ${ko} ❌   (${Math.round((Date.now() - t0) / 1000)} s)`);
  if (SORTIE) fs.writeFileSync(path.resolve(SORTIE), JSON.stringify(rapport, null, 2));
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
