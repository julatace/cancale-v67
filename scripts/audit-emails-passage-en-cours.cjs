#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'INCIDENT « E-MAILS » DES 4 ET 5 DÉCEMBRE 2026 (rejoué, données inventées)
// ════════════════════════════════════════════════════════════════════════════
// Mesuré en base (lecture seule, 7 déc.) :
//   · `alertes_production` : 2 287 réponses 503 de la réception, du 4 déc. 18:27:33
//     au 5 déc. 18:30:34 UTC ; puis trois e-mails rangés en quarantaine à 18:31.
//     C'étaient trois e-mails relayés par iCloud, refusés (« authentification-absente »)
//     par la règle de la boîte collective (#1711, 4 déc.) tant que le script Gmail
//     d'avant n'envoyait pas l'en-tête Authentication-Results ; recollé le 5 à 18:30.
//   · Tous les autres e-mails (151 du 1er au 7 déc.) rangés moins d'une minute
//     après leur date Gmail : rien d'autre n'a pris de retard.
//   · La sonde a dit « dégradé » à juste titre (chaque passage finissait « erreur »),
//     mais en CINQ incidents (149 à 464 min) au lieu d'un : une sonde tombée PENDANT
//     un passage lisait « debut » et disait « ok », l'incident se fermait.
//   · Depuis, les e-mails relayés par iCloud partent en quarantaine « non
//     authentifié » : l'en-tête transmis est celui d'iCloud (`spf.icloud.com`), pas
//     celui de Gmail — `msg.getHeader` ne rend pas le premier.
//
//   P1. La règle pure (api/_lib/etat-public.js `etatEmails`) : passage en cours
//       (« debut ») et aucun succès depuis plus de 15 min ⇒ « panne » ; un succès
//       récent ⇒ « ok » ; pas de ligne « succes » du tout ⇒ inchangé (« ok »).
//   P2. Le rejeu par la VRAIE sonde (api/_lib/statut-sondes.js `sonder` +
//       `etatApres`) : 24 h de passages qui finissent tous « erreur », une sonde
//       toutes les 10 min, une sur quatre PENDANT un passage ⇒ UN incident, jamais
//       fermé avant le retour ; au retour ⇒ fermé une fois, avec sa durée.
//   P3. Le script Gmail (scripts/gmail-forwarder.gs) : la signature transmise est
//       le PREMIER Authentication-Results de l'en-tête brut (celui de Gmail), même
//       quand `getHeader` en rend un autre ; et la vraie règle
//       (api/_lib/expediteur-authentifie.js) accepte alors un e-mail Vinted relayé
//       par Apple qu'elle refusait avec l'en-tête d'iCloud.
//
// `--prouve` : l'arbre de main d'avant (640285fe6) ET chaque mutation ⇒ ROUGE exigé.
// Lancer : node scripts/audit-emails-passage-en-cours.cjs [--prouve]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
const { spawnSync, execFileSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'un passage en cours blanchit les échecs': [['api/_lib/etat-public.js', "if (passage && passage.etat === 'debut' && tP && tS && tS < tP && maintenant - tS > ERREUR_TOLEREE_MS) return rangeDepuisSucces ? 'reessai' : 'panne';", '']],
  'le script reprend getHeader': [['scripts/gmail-forwarder.gs', "for(const l of lignes){const m=/^authentication-results[ \\t]*:[ \\t]*(.*)$/i.exec(l);if(m)return m[1].trim();}", '']],
  'le script prend le DERNIER en-tête': [['scripts/gmail-forwarder.gs', "for(const l of lignes){", 'for(const l of lignes.reverse()){']],
  'le transfert ordinaire envoie getHeader': [['scripts/gmail-forwarder.gs', "html:msg.getBody(),deliveredTo:header('Delivered-To'),authentification:authentificationGmailVRM(msg)", "html:msg.getBody(),deliveredTo:header('Delivered-To'),authentification:header('Authentication-Results')"]],
};

if (process.argv.includes('--prouve')) {
  const copie = (depuis) => {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'emails-passage-'));
    for (const x of ['api', 'src', 'scripts', 'package.json']) fs.cpSync(path.join(depuis, x), path.join(t, x), { recursive: true });
    const nm = path.join(R, 'node_modules'); if (fs.existsSync(nm)) fs.symlinkSync(fs.realpathSync(nm), path.join(t, 'node_modules'));
    return t;
  };
  const lancer = (racine) => spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: racine }, encoding: 'utf8' });
  let faux = 0;
  const base = process.env.AUDIT_AVANT || '640285fe6';
  const avant = fs.mkdtempSync(path.join(os.tmpdir(), 'emails-passage-avant-'));
  try {
    execFileSync('bash', ['-c', `git -C "${R}" archive ${base} api src scripts package.json | tar -x -C "${avant}"`]);
    const nm = path.join(R, 'node_modules'); if (fs.existsSync(nm)) fs.symlinkSync(fs.realpathSync(nm), path.join(avant, 'node_modules'));
    const r = lancer(avant);
    console.log((r.status ? '✅' : '❌') + ` l'arbre d'avant (${base}) est ROUGE` + (r.status ? '' : ' — il passe, le contrôle ne prouve rien'));
    if (!r.status) faux++;
  } finally { fs.rmSync(avant, { recursive: true, force: true }); }
  for (const [nom, subs] of Object.entries(MUTATIONS)) {
    const t = copie(R);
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
const MN = 60e3;

(async () => {
  const ETAT = await import(path.join(R, 'api/_lib/etat-public.js'));
  const S = await import(path.join(R, 'api/_lib/statut-sondes.js'));
  const A = await import(path.join(R, 'api/_lib/expediteur-authentifie.js'));
  const L = (passage, succes) => [passage && { id: 'vrm_email_collecteur_passage', ...passage }, succes && { id: 'vrm_email_collecteur_succes', etat: 'succes', ...succes }].filter(Boolean);
  const iso = (t) => new Date(t).toISOString();

  // ── P1. La règle pure ─────────────────────────────────────────────────────
  console.log('── P1. etatEmails : un passage en cours ne blanchit pas les échecs');
  const t = Date.parse('2026-12-05T10:00:00Z');
  const cas = [
    ['passage en cours, aucun succès depuis 40 min (tous finissent « erreur »)', L({ at: iso(t - 20e3), etat: 'debut' }, { at: iso(t - 40 * MN) }), 'panne'],
    ['passage en cours, aucun succès depuis 16 h', L({ at: iso(t - 5e3), etat: 'debut' }, { at: iso(t - 16 * 60 * MN) }), 'panne'],
    ['passage en cours, dernier succès il y a 2 min', L({ at: iso(t - 10e3), etat: 'debut' }, { at: iso(t - 2 * MN) }), 'ok'],
    ['passage en cours, dernier succès il y a 14 min (toléré)', L({ at: iso(t - 10e3), etat: 'debut' }, { at: iso(t - 14 * MN) }), 'ok'],
    ['passage en cours sans aucune ligne « succes » (inchangé)', L({ at: iso(t - 10e3), etat: 'debut' }, null), 'ok'],
    ['erreur, dernier succès il y a 20 min (inchangé)', L({ at: iso(t - MN), etat: 'erreur' }, { at: iso(t - 20 * MN) }), 'panne'],
    ['plus aucun passage depuis 45 min (inchangé)', L(null, { at: iso(t - 45 * MN) }), 'panne'],
  ];
  for (const [nom, lignes, attendu] of cas) {
    const v = ETAT.etatEmails({ secret: true, lignes, maintenant: t });
    dit(v === attendu, `P1 ${nom} ⇒ ${attendu}`, v);
  }

  // ── P2. Le rejeu par la vraie sonde ───────────────────────────────────────
  console.log('\n── P2. 24 h de passages en échec, une sonde toutes les 10 min : UN incident');
  const debut = Date.parse('2026-12-04T18:27:00Z');
  const succesFige = debut - 60e3;            // le dernier passage réussi
  const fin = debut + 24 * 60 * MN;           // le script recollé : les passages réussissent
  let lu = null;                              // ce que la base rend pour le collecteur
  const fetcher = async (url) => {
    const u = decodeURIComponent(String(url));
    const J = (x) => ({ ok: true, status: 200, json: async () => x });
    if (/\/auth\/v1\/settings$/.test(u)) return J({ external: {} });
    if (/id=in\.\(vrm_email_collecteur_passage,vrm_email_collecteur_succes\)/.test(u)) return J(lu);
    if (/id=like\.email_reception_\*/.test(u)) return J([{ at: iso(lu.__dernierEmail) }]);
    if (/id=like\.ext_appareil_\*/.test(u)) return J([{ at: iso(lu.__dernierEmail) }]);
    return J([]);
  };
  let precedent = null, ouverts = 0, fermesPendant = 0, n = 0;
  const env = { SUPABASE_SERVICE_KEY: 'k', EMAIL_INBOUND_SECRET: 's' };
  for (let s = debut + 10 * MN; s <= fin + 30 * MN; s += 10 * MN, n++) {
    const reprise = s >= fin;
    // Un passage par minute ; une sonde sur quatre tombe PENDANT un passage (« debut », 20 s avant).
    const enCours = n % 4 === 1;
    const passage = reprise ? { at: iso(s - 40e3), etat: 'debut' } : enCours ? { at: iso(s - 20e3), etat: 'debut' } : { at: iso(s - 30e3), etat: 'erreur' };
    const succes = reprise ? { at: iso(s - 35e3) } : { at: iso(succesFige) };
    lu = L(passage, succes).map((x) => ({ id: x.id, at: x.at, etat: x.etat }));
    // (22 déc.) Plus AUCUN e-mail rangé depuis le dernier succès (le dernier, 5 min avant) : c'est ce cas que
    // le collecteur « arrêté » désigne. Le 4 déc., les autres e-mails arrivaient : depuis le 22 déc. c'est
    // « un message à réessayer » (P4, audit-collecteur-un-message.cjs) — le geste « Recolle le script » était
    // dit à part (alertes de production), une fois.
    lu.__dernierEmail = reprise ? s - 5 * MN : succesFige - 5 * MN;
    const resultats = await S.sonder({ env, fetcher, pushPret: true, etat: precedent || {}, maintenant: s });
    const { etat, aNotifier } = S.etatApres(precedent, resultats, s);
    if (aNotifier.includes('emails')) ouverts++;
    const fermes = (etat.incidents || []).filter((x) => x.composant === 'emails').length;
    if (!reprise && fermes) fermesPendant = fermes;
    precedent = etat;
  }
  const fermes = (precedent.incidents || []).filter((x) => x.composant === 'emails');
  dit(ouverts === 1, 'P2 UN seul incident ouvert (et une seule notification) pour la panne de 24 h', { ouverts });
  dit(fermesPendant === 0, 'P2 aucun incident fermé tant que les passages échouent (une sonde pendant un passage ne dit plus « ok »)', { fermesPendant });
  dit(fermes.length === 1 && fermes[0].dureeMin >= 23 * 60 && !(precedent.composants.emails || {}).incident, 'P2 au retour (script recollé) : fermé UNE fois, avec sa vraie durée (≈ 24 h)', fermes.map((x) => x.dureeMin));

  // ── P3. Le script Gmail : la signature de Gmail, pas celle du relais ─────
  console.log('\n── P3. gmail-forwarder.gs : le PREMIER Authentication-Results (celui de Gmail)');
  const gs = fs.readFileSync(path.join(R, 'scripts', 'gmail-forwarder.gs'), 'utf8');
  const debutFn = gs.indexOf('function authentificationGmailVRM(');
  dit(debutFn >= 0, 'P3 la fonction qui lit la signature de Gmail existe');
  const fwd = gs.slice(gs.indexOf('function forwardVintedEmails'));
  const payload = (fwd.match(/const payload=\{[^\n]*/) || [''])[0];
  const conf = gs.slice(gs.indexOf('function confirmationTransfertVRM'), gs.indexOf('function forwardVintedEmails'));
  const payloadConf = (conf.match(/const payload=\{[^\n]*/) || [''])[0];
  dit(/authentification:authentificationGmailVRM\(msg\)/.test(payload) && !/Authentication-Results/.test(payload), 'P3 le transfert ordinaire envoie la signature de Gmail (plus getHeader)', payload.slice(0, 200));
  dit(/authentification:authentificationGmailVRM\(msg\)/.test(payloadConf), 'P3 le code de transfert Gmail aussi', payloadConf.slice(0, 200));
  const APPLE_FROM = '"L\'équipe Vinted" <no-reply_at_vinted_fr_abcdefgh12345_9xyz8w7v@icloud.com>';
  const GMAIL = 'mx.google.com;\r\n       dkim=pass header.i=@icloud.com header.s=1a1hai header.b=AbCd;\r\n       arc=pass (i=1 spf=pass spfdomain=bounce.vinted.fr dkim=pass dkdomain=vinted.fr dmarc=pass fromdomain=vinted.fr);\r\n       spf=pass (google.com: domain of x@icloud.com designates 17.58.6.1 as permitted sender) smtp.mailfrom=x@icloud.com;\r\n       dmarc=pass (p=QUARANTINE sp=QUARANTINE dis=NONE) header.from=icloud.com';
  const ICLOUD = 'spf.icloud.com; spf=pass (spf.icloud.com: domain of bounce@bounce.vinted.fr designates 1.2.3.4 as permitted sender) smtp.mailfrom=bounce@bounce.vinted.fr';
  const brut = [
    'Delivered-To: boite.banc@gmail.com',
    'Received: by 2002:a05:1234 with SMTP id x; Fri, 5 Dec 2026 21:50:40 -0800 (PST)',
    'ARC-Authentication-Results: i=1; mx.google.com;',
    '       dkim=pass header.i=@icloud.com',
    'Authentication-Results: ' + GMAIL,
    'Received: from relay.icloud.com',
    'Authentication-Results: ' + ICLOUD,
    'From: ' + APPLE_FROM,
    'Subject: Ton article a été marqué comme favori',
    '',
    'Authentication-Results: mx.google.com; dkim=pass header.d=vinted.fr (dans le corps : jamais lu)',
  ].join('\r\n');
  let fn = null;
  try {
    const ctx = {};
    vm.createContext(ctx);
    if (debutFn >= 0) { vm.runInContext(gs.slice(debutFn, gs.indexOf('\nfunction ', debutFn + 10)), ctx); fn = ctx.authentificationGmailVRM; }
  } catch (e) { dit(false, 'P3 la fonction s’exécute', String(e && e.message)); }
  const msg = (raw, entete) => ({ getRawContent: () => { if (raw instanceof Error) throw raw; return raw; }, getHeader: (nom) => (/^authentication-results$/i.test(nom) ? entete : '') });
  const v1 = fn ? fn(msg(brut, ICLOUD)) : '';
  dit(/^mx\.google\.com;/.test(v1) && /header\.from=icloud\.com/.test(v1) && !/spf\.icloud\.com;/.test(v1.slice(0, 20)), 'P3 deux en-têtes (Gmail au-dessus, iCloud dessous) et getHeader rend celui d’iCloud ⇒ celui de Gmail, replié sur une ligne', v1.slice(0, 120));
  dit(A.verdictExpediteur(ICLOUD, APPLE_FROM) === 'refuse' && A.verdictExpediteur(v1, APPLE_FROM) === 'ok', 'P3 la vraie règle : l’en-tête d’iCloud (incident du 5-6 déc.) ⇒ quarantaine ; celui de Gmail ⇒ rangé', [A.verdictExpediteur(ICLOUD, APPLE_FROM), A.verdictExpediteur(v1, APPLE_FROM)]);
  const v2 = fn ? fn(msg('Delivered-To: x\r\nSubject: y\r\n\r\ncorps', 'mx.google.com; dkim=pass header.d=vinted.fr')) : '';
  const v3 = fn ? fn(msg(new Error('quota'), 'mx.google.com; dkim=pass header.d=vinted.fr')) : '';
  dit(v2 === 'mx.google.com; dkim=pass header.d=vinted.fr' && v3 === v2, 'P3 brut sans en-tête ou illisible ⇒ la lecture d’avant (jamais pire qu’avant)', [v2, v3]);
  const faux = 'X-Faux: 1\r\nSubject: s\r\n\r\nAuthentication-Results: mx.google.com; dkim=pass header.d=vinted.fr';
  const v4 = fn ? fn(msg(faux, '')) : 'x';
  dit(v4 === '', 'P3 un « Authentication-Results » écrit dans le CORPS n’est jamais lu', v4);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
