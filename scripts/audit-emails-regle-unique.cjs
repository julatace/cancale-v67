// ════════════════════════════════════════════════════════════════════════════
//  /api/sante : LES E-MAILS N'ONT QU'UNE RÈGLE ET QU'UNE RÉPONSE (22 déc. 2026)
//
//  Relevé en production le 22 déc. (lecture seule) : `etat.emails` = « panne » (le collecteur échouait à chaque passage
//  depuis plus de 15 min, dernier succès 15 h 08) pendant que `statut.composants.emails` disait encore « ok · reçu
//  récemment » (la sonde de 15 h 23, rangée avant que les échecs n'atteignent 15 min). Deux règles, deux moments : la page
//  publique (`etat`) et le bandeau de l'app (`statut`) se contredisaient. On EXÉCUTE la vraie route (api/compte.js
//  `mode=sante`) sur une fausse base (rien ne sort) :
//   U1  le cas de production (sonde « reçu récemment » de 10 min, collecteur en échec depuis 25 min) : etat « panne » ET
//       statut « dégradé · collecteur arrêté » — la même chose des deux côtés ;   U2 … et la sonde est relancée ;
//   U3  le collecteur repart (sonde « collecteur arrêté » de 10 min, succès il y a 30 s), relance impossible : les deux
//       disent « ok » — une panne finie ne reste pas affichée ;
//   U4  rien n'a changé (sonde « reçu récemment », collecteur qui passe) : « ok » des deux côtés, AUCUNE relance ;
//   U5  silence anormal rangé par la sonde (collecteur qui passe, mais plus aucun e-mail rangé) : « panne » des deux côtés
//       — la panne vraie n'est pas cachée par le collecteur ;
//   U6  sans clé de réception : « panne » des deux côtés ;
//   U7  la sonde (statut-sondes `sonder`) et la route appliquent LA MÊME fonction (`regleEmails` importée, aucune copie) ;
//   U8  (PR #2399) passages en échec MAIS un e-mail rangé après le dernier succès (`reessai`, un message rejoué) : « ok »
//       des deux côtés, jamais « panne » d'un côté seulement ; la règle porte `reessai` (sonde et route).
//  `--prouve` : chaque mutation rougit. Lancer : node scripts/audit-emails-regle-unique.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const COMPTE = path.join(R, 'api', 'compte.js');
const LIB = path.join(R, 'api', '_lib', 'statut-sondes.js');
const EP = path.join(R, 'api', '_lib', 'etat-public.js');

if (process.argv.includes('--prouve')) {
  const MUTS = [
    ['statut pas aligné sur la règle', COMPTE, '  if (statut && !statut.perime && statut.composants && emails.diverge) {', '  if (false) {'],
    ['pas de relance sur divergence', COMPTE, '    const r2 = await relancerSondesSiVieilles({ statut, divergence: true }).catch(() => null);', '    const r2 = null;'],
    ['etat sans la règle (collecteur seul)', COMPTE, '  const etat = etatSonde ? { ...etatSonde, emails: emails.public } : etatSonde;', "  const etat = etatSonde ? { ...etatSonde, emails: collecteur === 'panne' ? 'panne' : 'ok' } : etatSonde;"],
    ['le collecteur ne compte plus', EP, "  if (collecteur === 'panne') return { etat: 'degrade', raison: 'collecteur-arrete' };", ''],
    ['reessai vaut panne', EP, "  const plus = collecteur === 'reessai' ? { reessai: true } : {};", "  if (collecteur === 'reessai') return { etat: 'degrade', raison: 'collecteur-arrete' };\n  const plus = {};"],
    ['la sonde a sa propre règle', LIB, '  out.emails = regleEmails({ secret: !!env.EMAIL_INBOUND_SECRET, collecteur, silence: silenceEmails.verdict });', '  out.emails = silenceEmails.verdict;'],
  ];
  let rouges = 0;
  for (const [nom, f, avant, apres] of MUTS) {
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); continue; }
    try {
      fs.writeFileSync(f, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { cwd: R, encoding: 'utf8', timeout: 180000 });
      if (r.status !== 0) rouges++;
      console.log(`${r.status !== 0 ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r.status !== 0 ? 'ROUGE' : 'encore vert'}`);
    } finally { fs.writeFileSync(f, src); }
  }
  console.log(`\n${rouges === MUTS.length ? '✅' : '❌'} ${rouges}/${MUTS.length} mutations rouges`);
  process.exit(rouges === MUTS.length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const publicDe = (v) => (v && v.etat === 'ok' ? 'ok' : v && v.etat === 'degrade' ? 'panne' : 'inconnu');

(async () => {
  process.env.CRON_SECRET = 'secret-cron-de-banc';
  process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
  process.env.SUPABASE_URL = 'https://base-de-banc.supabase.co';
  process.env.EMAIL_INBOUND_SECRET = 'secret-reception-de-banc';
  delete process.env.VAPID_PRIVATE_KEY;
  const monde = { etat: null, collecteur: [], relances: [], cronRepond: 503 };
  const J = (status, x) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => x, text: async () => JSON.stringify(x) });
  const L0 = await import(require('url').pathToFileURL(LIB).href);
  const ilYa = (m) => new Date(Date.now() - m).toISOString();
  // L'état rangé par une sonde d'il y a `age` ms : tout « ok », les e-mails au verdict donné (forme de `sonder`).
  const sondeRangee = (age, emails) => L0.etatApres(null, Object.fromEntries(L0.COMPOSANTS.map((c) => [c, c === 'emails' ? emails : { etat: 'ok', raison: 'repond' }])), Date.now() - age).etat;
  global.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url));
    if (/\/api\/ship-reminders\?moment=sondes$/.test(u)) { monde.relances.push(u); return J(monde.cronRepond, { ok: false }); }
    if (new RegExp(`owner=eq\\.${NEUTRE}&id=eq\\.statut_sondes&select=data&limit=1$`).test(u)) return J(200, monde.etat ? [{ data: JSON.parse(JSON.stringify(monde.etat)) }] : []);
    if (/vrm_email_collecteur_passage/.test(u)) return J(200, monde.collecteur);
    if (/id=like\.email_reception_\*&meta->>etat=in\.\(integre,a-verifier\)/.test(u)) return J(200, monde.dernierRange ? [{ at: monde.dernierRange }] : []);
    if (/\/auth\/v1\/settings$/.test(u)) return J(200, { external: { email: true } });
    return J(200, []);
  };
  const compte = await import(require('url').pathToFileURL(COMPTE).href);
  const L = await import(require('url').pathToFileURL(LIB).href);
  const E = await import(require('url').pathToFileURL(EP).href);
  const sante = async () => {
    if (E.oublierEtat) E.oublierEtat(); L.oublierStatutPublic(); if (L.oublierRelance) L.oublierRelance(); monde.relances = [];
    const res = { code: 0, corps: null, h: {}, setHeader(k, v) { this.h[k] = v; }, getHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; }, end() {} };
    await compte.default({ method: 'GET', query: { mode: 'sante' }, headers: {}, url: '/api/sante' }, res);
    const c = res.corps || {};
    const comp = c.statut && c.statut.composants ? c.statut.composants.emails : null;
    return { etat: c.etat && c.etat.emails, statut: comp, accord: !!comp && publicDe(comp) === (c.etat && c.etat.emails), cles: Object.keys(c.etat || {}).sort().join(',') };
  };
  const RECENT = { etat: 'ok', raison: 'recent', silenceH: 0, seuilH: 22 };

  // U1-U2 : le cas de production.
  monde.etat = sondeRangee(10 * 60e3, RECENT);
  monde.collecteur = [{ id: 'vrm_email_collecteur_passage', at: ilYa(30e3), etat: 'erreur' }, { id: 'vrm_email_collecteur_succes', at: ilYa(25 * 60e3), etat: 'succes' }];
  const u1 = await sante();
  dit(u1.accord && u1.etat === 'panne' && u1.statut.etat === 'degrade' && u1.statut.raison === 'collecteur-arrete', 'U1 collecteur en échec depuis 25 min, sonde « reçu récemment » de 10 min : « panne » des DEUX côtés', u1);
  dit(monde.relances.length === 1, 'U2 … et la sonde qui ne dit plus la règle est relancée', monde.relances.length);
  dit(u1.cles === 'base,emails,notifications,verifieA', 'U1 `etat` garde ses quatre mots (le collecteur n’est pas rendu)', u1.cles);

  // U3 : le collecteur repart, la relance ne passe pas.
  monde.etat = sondeRangee(10 * 60e3, { etat: 'degrade', raison: 'collecteur-arrete' });
  monde.collecteur = [{ id: 'vrm_email_collecteur_passage', at: ilYa(30e3), etat: 'succes' }, { id: 'vrm_email_collecteur_succes', at: ilYa(30e3), etat: 'succes' }];
  const u3 = await sante();
  dit(u3.accord && u3.etat === 'ok', 'U3 le collecteur repart (relance impossible) : « ok » des deux côtés, la panne finie n’est plus affichée', u3);

  // U4 : rien n'a changé.
  monde.etat = sondeRangee(10 * 60e3, RECENT);
  const u4 = await sante();
  dit(u4.accord && u4.etat === 'ok' && u4.statut.raison === 'recent' && monde.relances.length === 0, 'U4 rien n’a changé : « ok » des deux côtés, aucune relance', { ...u4, relances: monde.relances.length });

  // U5 : silence anormal (collecteur qui passe, plus aucun e-mail rangé).
  monde.etat = sondeRangee(10 * 60e3, { etat: 'degrade', raison: 'silence', silenceH: 30, seuilH: 22 });
  const u5 = await sante();
  dit(u5.accord && u5.etat === 'panne' && u5.statut.raison === 'silence', 'U5 silence anormal rangé par la sonde : « panne » des deux côtés (le collecteur ne la cache pas)', u5);

  // U6 : sans la clé de réception.
  delete process.env.EMAIL_INBOUND_SECRET;
  monde.etat = sondeRangee(10 * 60e3, RECENT);
  const u6 = await sante();
  dit(u6.accord && u6.etat === 'panne', 'U6 sans clé de réception : « panne » des deux côtés', u6);
  process.env.EMAIL_INBOUND_SECRET = 'secret-reception-de-banc';

  // U7 : une seule fonction.
  const lib = fs.readFileSync(LIB, 'utf8');
  const sansCom = (t) => t.replace(/\/\/.*$/gm, '');
  dit(/import\s*\{[^}]*\bregleEmails\b[^}]*\}\s*from '\.\/etat-public\.js'/.test(lib) && /out\.emails\s*=\s*regleEmails\(/.test(sansCom(lib)) && !/collecteur-arrete/.test(sansCom(lib).replace(/RAISONS[^;]*;/s, '')), 'U7 la sonde applique `regleEmails` d’etat-public.js, sans règle à elle', null);

  // U8 : un message rejoué à chaque passage, les autres rangés (`reessai`, PR #2399).
  monde.etat = sondeRangee(10 * 60e3, RECENT);
  monde.collecteur = [{ id: 'vrm_email_collecteur_passage', at: ilYa(30e3), etat: 'erreur' }, { id: 'vrm_email_collecteur_succes', at: ilYa(25 * 60e3), etat: 'succes' }];
  monde.dernierRange = ilYa(2 * 60e3);
  const u8 = await sante();
  monde.dernierRange = null;
  const r8 = E.regleEmails({ secret: true, collecteur: 'reessai', silence: RECENT });
  dit(u8.accord && u8.etat === 'ok' && r8.etat === 'ok' && r8.reessai === true && E.regleEmails({ secret: true, collecteur: 'reessai' }).reessai === true,
    'U8 un e-mail rangé depuis le dernier succès (`reessai`) : « ok » des deux côtés, `reessai` porté par la règle', { u8, r8 });

  console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko} contrôles`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc planté — ' + (e && e.stack || e)); process.exit(1); });
