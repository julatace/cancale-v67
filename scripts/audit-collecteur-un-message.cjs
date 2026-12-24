#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « PANNE SUR LA RÉCEPTION » DU 22 DÉCEMBRE 2026 (rejoué, données inventées)
// ════════════════════════════════════════════════════════════════════════════
// Mesuré en base (lecture seule, 22 déc. vers 16 h UTC) :
//   · `vrm_email_collecteur_passage` « erreur » à chaque passage depuis 15:09 UTC ;
//     dernier « succes » 15:08:48 ; e-mails rangés quand même à 15:09 et 15:34.
//   · `alertes_production` : « emails:script-collectif » (« Recolle le script… »),
//     55 occurrences de 15:09:50 à 16:03:48 — UNE par passage : UN e-mail de la
//     boîte collective arrivait SANS AUCUNE signature Gmail (Authentication-Results
//     absent). Le script d'aujourd'hui envoie le champ `authentification` (vide) ;
//     la route le prenait pour « l'ancien script » et répondait 503 à chaque passage.
//     Le message restait « à réessayer » pour toujours, chaque passage finissait
//     « erreur », et la sonde disait « collecteur arrêté » ⇒ « panne » notifiée.
//
//   R. La vraie route (api/email-inbound.js, exécutée sur une fausse base) :
//      R1 script d'aujourd'hui, e-mail SANS signature ⇒ 200 + accusé, quarantaine
//         NEUTRE « non authentifié » (gardé, réclamable, jamais chez un vendeur),
//         rejoué ⇒ la même ligne ; aucun geste « Recolle le script » ;
//      R2 ancien script (champ absent) ⇒ 503 « authentification-absente », inchangé ;
//      R3 script d'aujourd'hui, signature de Vinted ⇒ rangé chez le vendeur.
//   S. La règle de santé (api/_lib/etat-public.js `etatEmails`) :
//      passages « erreur » + un e-mail RANGÉ après le dernier succès ⇒ « reessai » ;
//      aucun e-mail rangé depuis le succès ⇒ « panne » ; plus aucun passage ⇒ « panne ».
//   P. Le rejeu par la vraie sonde (`sonder` + `etatApres` + `statutPublic`) :
//      P1 l'après-midi du 22 déc. ⇒ AUCUN incident, « reessai » dit sur /statut ;
//      P2 le collecteur qui ne range plus rien ⇒ UN incident (la vraie panne reste) ;
//      P3 un e-mail à réessayer ET aucun e-mail rangé depuis 20 h (silence anormal) ⇒ dégradé.
//   E. La sonde en direct (`sonderEtat`, /api/sante → etat) : même règle.
//   W. La page /statut (public/statut.js `statutSur`) garde la marque « reessai ».
//
// `--prouve` : l'arbre d'avant (d6b11350f4) ET chaque mutation ⇒ ROUGE exigé.
// Lancer : node scripts/audit-collecteur-un-message.cjs [--prouve]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
const { spawnSync, execFileSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'la route prend tout « absent » pour l’ancien script': [['api/email-inbound.js', "const scriptAncien = verdict === 'absent' && typeof (corpsBrut && corpsBrut.authentification) !== 'string';", "const scriptAncien = verdict === 'absent';"]],
  // (relecture sécurité, 22 déc.) Un e-mail NON signé ne va jamais chez un vendeur ; l'ancien script garde son 503.
  'un e-mail sans signature suit la route ordinaire (chez le vendeur)': [['api/email-inbound.js', "      if (verdict !== 'ok') {", "      if (verdict !== 'ok' && verdict !== 'absent') {"]],
  'l’ancien script perd son 503': [['api/email-inbound.js', "      if (scriptAncien) {", "      if (false) {"]],
  'un e-mail rangé ne départage plus': [['api/_lib/etat-public.js', 'const rangeDepuisSucces = Number.isFinite(dernierRange) && dernierRange > 0 && dernierRange > (tS || 0);', 'const rangeDepuisSucces = false;']],
  'un e-mail rangé AVANT le succès suffit': [['api/_lib/etat-public.js', 'dernierRange > 0 && dernierRange > (tS || 0);', 'dernierRange > 0;']],
  'la sonde dit « reessai » comme une panne': [['api/_lib/statut-sondes.js', "collecteur === 'panne' ? verdict('collecteur-arrete')", "collecteur === 'panne' || collecteur === 'reessai' ? verdict('collecteur-arrete')"]],
  'la sonde oublie le dernier e-mail rangé': [['api/_lib/statut-sondes.js', "dernierRange: typeof dernierEmail === 'number' ? dernierEmail : undefined", 'dernierRange: undefined']],
  'la projection publique perd la marque': [['api/_lib/statut-sondes.js', 'if (!perime && x.reessai === true) y.reessai = true;', '']],
  'la sonde en direct garde « panne »': [['api/_lib/etat-public.js', "=== 'reessai') emails = 'ok';", "=== 'reessai') emails = 'panne';"]],
  'la page /statut perd la marque': [['public/statut.js', "if (!perime && c === 'emails' && x.reessai === true) composants[c].reessai = true;", '']],
};

if (process.argv.includes('--prouve')) {
  const nmLien = (t) => { const nm = path.join(R, 'node_modules'); if (fs.existsSync(nm)) fs.symlinkSync(fs.realpathSync(nm), path.join(t, 'node_modules')); };
  const DOSSIERS = ['api', 'src', 'scripts', 'public', 'package.json'];
  const copie = () => {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'collecteur-'));
    for (const x of DOSSIERS) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true, filter: (s) => !s.includes(path.join('public', 'VRM-')) });
    nmLien(t); return t;
  };
  const lancer = (racine) => spawnSync(process.execPath, [path.join(racine, 'scripts', path.basename(__filename))], { env: { ...process.env, AUDIT_RACINE: racine }, encoding: 'utf8' });
  let faux = 0;
  const base = process.env.AUDIT_AVANT || 'd6b11350f4';
  const avant = fs.mkdtempSync(path.join(os.tmpdir(), 'collecteur-avant-'));
  try {
    execFileSync('bash', ['-c', `git -C "${R}" archive ${base} api src scripts public/statut.js package.json | tar -x -C "${avant}"`]);
    for (const f of ['scripts/audit-collecteur-un-message.cjs', 'scripts/_faux-inbound.cjs', 'scripts/_horloge-notif.cjs']) fs.copyFileSync(path.join(R, f), path.join(avant, f));
    nmLien(avant);
    const r = lancer(avant);
    console.log((r.status ? '✅' : '❌') + ` l'arbre d'avant (${base}) est ROUGE` + (r.status ? '' : ' — il passe, le contrôle ne prouve rien'));
    if (!r.status) faux++;
  } finally { fs.rmSync(avant, { recursive: true, force: true }); }
  for (const [nom, subs] of Object.entries(MUTATIONS)) {
    const t = copie();
    try {
      let applique = true;
      for (const [f, a, b] of subs) { const p = path.join(t, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { applique = false; break; } fs.writeFileSync(p, s.replace(a, b)); }
      if (!applique) { console.log(`❌ mutation « ${nom} » : texte introuvable (la mutation ne mord plus)`); faux++; continue; }
      const r = lancer(t);
      console.log((r.status ? '✅' : '❌') + ` mutation « ${nom} » ⇒ ROUGE`);
      if (!r.status) faux++;
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  process.exit(faux ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, `${nom} planté`, String((e && e.stack) || e).slice(0, 400)); } };
const MN = 60e3;
const iso = (t) => new Date(t).toISOString();
const NEUTRE = '00000000-0000-0000-0000-000000000000';

(async () => {
  // ── R. La vraie route ──────────────────────────────────────────────────────
  console.log('── R. api/email-inbound.js : un e-mail sans signature Gmail');
  await essaie('R', async () => {
    const { fauxInbound, A } = require(path.join(R, 'scripts', '_faux-inbound.cjs'));
    const fi = fauxInbound(R);
    const COLLECTIVE = 'vrm.exemple00@gmail.com';
    const vente = { from: 'Vinted <no-reply@vinted.fr>', deliveredTo: COLLECTIVE, headers: { 'delivered-to': COLLECTIVE }, source: 'gmail-shared',
      subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Article de banc 45,00 €' };
    const alertes = () => (fi.base.get(`${A}|alertes_production`) || {}).alertes || {};
    const quarantaines = () => [...fi.base.keys()].filter((k) => /\|email_quarantaine_/.test(k));

    // R1 — le script d'aujourd'hui (champ présent, vide : Gmail n'a posé aucune signature).
    fi.vider();
    const r1 = await fi.recoit({ ...vente, authentification: '', messageId: '<sans-signature-1@banc>' });
    const r1b = await fi.recoit({ ...vente, authentification: '', messageId: '<sans-signature-1@banc>' });
    const q = quarantaines();
    const ligneQ = q.length ? fi.base.get(q[0]) : null;
    dit(r1.code === 200 && r1.corps && r1.corps.quarantaine === true, 'R1 script d’aujourd’hui, aucune signature ⇒ 200 quarantaine (plus de 503 rejoué chaque minute)', [r1.code, r1.corps && (r1.corps.erreur || r1.corps.raison)]);
    dit(!!(r1.corps && r1.corps.reception && r1.corps.reception.stocke === true && r1.corps.reception.messageId === '<sans-signature-1@banc>'), 'R1 l’accusé est rendu : le script classe le message, il ne reste plus « à réessayer »', r1.corps && r1.corps.reception);
    dit(q.length === 1 && q[0].startsWith(NEUTRE + '|') && r1b.code === 200, 'R1 gardé UNE fois chez le propriétaire NEUTRE (rejoué ⇒ la même ligne), jamais jeté', q);
    dit(!!(ligneQ && ligneQ.nonAuthentifie === true), 'R1 marqué « non authentifié » : seul le vendeur qui a PROUVÉ l’adresse le réclame, après avertissement', ligneQ && Object.keys(ligneQ));
    dit(![...fi.base.keys()].some((k) => k.startsWith(A + '|email_reception_')), 'R1 rien rangé chez le vendeur (pas de signature ⇒ jamais chez un vendeur)');
    dit(!alertes()['emails:script-collectif'], 'R1 aucun « Recolle le script » (le script en service est le bon)', Object.keys(alertes()));

    // R2 — l'ancien script (aucun champ `authentification`) : inchangé.
    fi.vider();
    const r2 = await fi.recoit({ ...vente, messageId: '<ancien-script@banc>' });
    dit(r2.code === 503 && r2.corps && r2.corps.erreur === 'authentification-absente', 'R2 ancien script ⇒ 503 « authentification-absente » (rien rangé, rejoué depuis Gmail)', [r2.code, r2.corps]);
    dit(!!alertes()['emails:script-collectif'] && quarantaines().length === 0, 'R2 le geste « Recolle le script » est dit ; aucune quarantaine', Object.keys(alertes()));

    // R3 — le script d'aujourd'hui, signature de Vinted : rangé chez le vendeur.
    fi.vider();
    const r3 = await fi.recoit({ ...vente, authentification: 'mx.google.com; dkim=pass header.d=vinted.fr header.s=s1; dmarc=pass (p=REJECT) header.from=vinted.fr', messageId: '<signe@banc>' });
    dit(r3.code === 200 && !(r3.corps && r3.corps.quarantaine) && [...fi.base.keys()].some((k) => k.startsWith(A + '|email_reception_')), 'R3 signé par Vinted ⇒ rangé chez le vendeur, pas en quarantaine', [r3.code, r3.corps && (r3.corps.raison || r3.corps.type)]);
  });

  const ETAT = await import(path.join(R, 'api/_lib/etat-public.js'));
  const S = await import(path.join(R, 'api/_lib/statut-sondes.js'));
  const L = (passage, succes) => [passage && { id: 'vrm_email_collecteur_passage', ...passage }, succes && { id: 'vrm_email_collecteur_succes', etat: 'succes', ...succes }].filter(Boolean);

  // ── S. La règle pure ───────────────────────────────────────────────────────
  console.log('\n── S. etatEmails : un message à réessayer n’est pas un collecteur arrêté');
  await essaie('S', async () => {
    const t = Date.parse('2026-12-22T15:58:00Z');
    const succes = { at: iso(Date.parse('2026-12-22T15:08:48Z')) };
    const cas = [
      ['passages « erreur », e-mail rangé APRÈS le dernier succès', L({ at: iso(t - MN), etat: 'erreur' }, succes), Date.parse('2026-12-22T15:34:50Z'), 'reessai'],
      ['passage en cours, e-mail rangé après le dernier succès', L({ at: iso(t - 10e3), etat: 'debut' }, succes), Date.parse('2026-12-22T15:34:50Z'), 'reessai'],
      ['passages « erreur », dernier e-mail rangé AVANT le succès (plus rien ne passe)', L({ at: iso(t - MN), etat: 'erreur' }, succes), Date.parse('2026-12-22T14:50:00Z'), 'panne'],
      ['passages « erreur », aucun e-mail rangé lu', L({ at: iso(t - MN), etat: 'erreur' }, succes), null, 'panne'],
      ['plus aucun passage depuis 45 min, même avec un e-mail rangé', L({ at: iso(t - 45 * MN), etat: 'erreur' }, { at: iso(t - 50 * MN) }), t - 46 * MN, 'panne'],
      ['passages réussis : ok', L({ at: iso(t - MN), etat: 'debut' }, { at: iso(t - 2 * MN) }), t - 30 * MN, 'ok'],
    ];
    for (const [nom, lignes, dernierRange, attendu] of cas) {
      const v = ETAT.etatEmails({ secret: true, lignes, maintenant: t, dernierRange });
      dit(v === attendu, `S ${nom} ⇒ ${attendu}`, v);
    }
    dit(ETAT.etatEmails({ secret: true, lignes: L({ at: iso(t - MN), etat: 'erreur' }, succes), maintenant: t }) === 'panne', 'S sans le dernier e-mail rangé : la règle d’avant (« panne »)');
  });

  // Une fausse base pour la sonde : le collecteur, le dernier e-mail rangé, l'extension.
  let lu = null, dernierRange = null;
  const fetcher = async (url) => {
    const u = decodeURIComponent(String(url));
    const J = (x) => ({ ok: true, status: 200, json: async () => x });
    if (/\/auth\/v1\/settings$/.test(u)) return J({ external: {} });
    if (/id=in\.\(vrm_email_collecteur_passage,vrm_email_collecteur_succes\)/.test(u)) return J(lu);
    if (/id=like\.email_reception_\*/.test(u)) return J(dernierRange ? [{ at: iso(dernierRange) }] : []);
    if (/id=like\.ext_appareil_\*/.test(u)) return J([{ at: iso(Date.now()) }]);
    return J([]);
  };
  const env = { SUPABASE_SERVICE_KEY: 'k', EMAIL_INBOUND_SECRET: 's' };
  const rejouer = async ({ debut, fin, succesA, rangeA, hist }) => {
    let precedent = hist ? { activite: { emails: hist } } : null, ouverts = 0, dernier = null;
    for (let s = debut; s <= fin; s += 10 * MN) {
      lu = L({ at: iso(s - 30e3), etat: 'erreur' }, { at: iso(succesA) });
      dernierRange = typeof rangeA === 'function' ? rangeA(s) : rangeA;
      const resultats = await S.sonder({ env, fetcher, pushPret: true, etat: precedent || {}, maintenant: s });
      const { etat, aNotifier } = S.etatApres(precedent, resultats, s);
      if (aNotifier.includes('emails')) ouverts++;
      precedent = etat; dernier = { resultats, s };
    }
    return { ouverts, etat: precedent, dernier };
  };

  // ── P. Le rejeu par la vraie sonde ────────────────────────────────────────
  console.log('\n── P. sonder + etatApres : l’après-midi du 22 déc.');
  await essaie('P', async () => {
    const succesA = Date.parse('2026-12-22T15:08:48Z');
    // Un historique de 14 jours : des silences normaux de 3 h au plus.
    const hist = (t0) => ({ depuis: iso(t0 - 14 * 864e5), dernier: iso(t0 - 3 * 3600e3), silences: [[iso(t0 - 2 * 864e5), 3 * 3600e3]] });
    const t0 = Date.parse('2026-12-22T15:10:00Z');
    const p1 = await rejouer({ debut: t0, fin: Date.parse('2026-12-22T18:00:00Z'), succesA, hist: hist(t0),
      rangeA: (s) => (s >= Date.parse('2026-12-22T15:34:50Z') ? Date.parse('2026-12-22T15:34:50Z') : Date.parse('2026-12-22T15:09:48Z')) });
    const e1 = p1.etat.composants.emails;
    dit(p1.ouverts === 0 && !e1.incident, 'P1 un seul e-mail refusé à chaque passage, les autres rangés ⇒ AUCUN incident, aucune notification « panne »', { ouverts: p1.ouverts, e: e1 });
    dit(e1.etat === 'ok' && e1.raison !== 'collecteur-arrete' && e1.reessai === true, 'P1 « fonctionne », avec la marque « un e-mail à réessayer »', e1);
    const pub = S.statutPublic(p1.etat, Date.parse('2026-12-22T18:00:00Z'));
    dit(pub && pub.composants.emails.reessai === true && pub.composants.emails.etat === 'ok', 'P1 la projection publique (/api/sante → /statut) porte la marque', pub && pub.composants.emails);

    const p2 = await rejouer({ debut: t0, fin: Date.parse('2026-12-22T16:30:00Z'), succesA, hist: hist(t0), rangeA: Date.parse('2026-12-22T14:50:50Z') });
    dit(p2.ouverts === 1 && p2.etat.composants.emails.raison === 'collecteur-arrete', 'P2 plus aucun e-mail rangé depuis le dernier succès ⇒ UN incident « collecteur arrêté » (la vraie panne reste dite)', { ouverts: p2.ouverts, e: p2.etat.composants.emails });

    const t3 = Date.parse('2026-12-23T12:00:00Z');
    const p3 = await rejouer({ debut: t3, fin: t3 + 30 * MN, succesA: t3 - 21 * 3600e3, hist: hist(t3 - 20 * 3600e3), rangeA: t3 - 20 * 3600e3 });
    const e3 = p3.etat.composants.emails;
    dit(e3.etat === 'degrade' && e3.raison === 'silence' && p3.ouverts === 1, 'P3 « à réessayer » ET aucun e-mail rangé depuis 20 h (d’habitude 4 h au plus) ⇒ dégradé, UN incident', { ouverts: p3.ouverts, e: e3 });
  });

  // ── E. La sonde en direct ─────────────────────────────────────────────────
  console.log('\n── E. sonderEtat (/api/sante → etat)');
  await essaie('E', async () => {
    const t = Date.parse('2026-12-22T15:58:00Z');
    lu = L({ at: iso(t - MN), etat: 'erreur' }, { at: iso(Date.parse('2026-12-22T15:08:48Z')) });
    dernierRange = Date.parse('2026-12-22T15:34:50Z');
    const a = await ETAT.sonderEtat({ env, fetcher, pushPret: true, maintenant: t });
    dernierRange = Date.parse('2026-12-22T14:50:50Z');
    const b = await ETAT.sonderEtat({ env, fetcher, pushPret: true, maintenant: t });
    dit(a.emails === 'ok' && b.emails === 'panne', 'E un e-mail rangé après le dernier succès ⇒ « ok » ; aucun ⇒ « panne »', [a.emails, b.emails]);
  });

  // ── W. La page /statut ────────────────────────────────────────────────────
  console.log('\n── W. public/statut.js');
  await essaie('W', async () => {
    const ctx = { window: {}, Date, JSON, Math, Number, String, Array, Object };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(R, 'public', 'statut.js'), 'utf8'), ctx);
    const sur = ctx.window.VRM_STATUT && ctx.window.VRM_STATUT.statutSur;
    const t = Date.parse('2026-12-22T16:00:00Z');
    const comp = { etat: 'ok', raison: 'recent', silenceH: 0, seuilH: 6, reessai: true };
    const v = sur ? sur({ at: iso(t - MN), composants: { emails: comp, base: { etat: 'ok', raison: 'repond', reessai: true } }, jours: [], incidents: [] }, t) : null;
    dit(!!(v && v.composants.emails.reessai === true && v.composants.emails.etat === 'ok'), 'W la page garde « un e-mail à réessayer » sur la réception', v && v.composants.emails);
    dit(!!(v && !v.composants.base.reessai), 'W et nulle part ailleurs (un champ inconnu ne sort pas)', v && v.composants.base);
    const vp = sur ? sur({ at: iso(t - 60 * MN), composants: { emails: comp }, jours: [], incidents: [] }, t) : null;
    dit(!!(vp && !vp.composants.emails.reessai), 'W état périmé ⇒ rien de dit (pas su)', vp && vp.composants.emails);
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
