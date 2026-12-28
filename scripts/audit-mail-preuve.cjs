require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════
//  COLIS À RETIRER : L'E-MAIL DE CHAQUE PREUVE — la règle EXÉCUTÉE (28 déc., lot mailpreuve)
//
//  Julien : « je veux bien le lien à chaque fois du mail […] le lien du mail qui a permis de voir que c'était
//  bien ça. Comme ça, si on a un doute, on vérifie. »
//
//  1. La VRAIE route `api/email-inbound.js`, exécutée sur une base qui GARDE ce qu'elle reçoit (la ligne d'avant
//     est relue comme en production), sur la vie d'UN colis (données inventées) :
//       en route → disponible (code A) → rappel (même code) → nouveau code B → retiré.
//     Exige : `emailArrivee` = l'e-mail « disponible » (pas le rappel) ; `emailCode` = l'e-mail du code A, puis
//     celui du code B ; `emailFin` = l'e-mail « retiré » ; `emailRecu` reste le dernier. Un e-mail sans
//     Message-ID ne pose RIEN (jamais un e-mail deviné).
//  2. La conversation Vinted « ton achat t'attend » (api/_lib/achat-arrive-relais.js) garde SON e-mail.
//  3. L'app (src/preuvesEmailRetrait.js) : une preuve par e-mail, rôles réunis, « dernier e-mail » pour une
//     ligne d'avant, « lu sur Vinted » pour l'extension, jamais l'e-mail d'un autre code.
//  §4.10 : une fonction serverless n'est vérifiée que si on l'EXÉCUTE.
// ════════════════════════════════════════════════════════════════════════════
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const path = require('path');
const R = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };

const J = '11111111-1111-1111-1111-111111111111';
const LIGNE_J = { owner: J, data: { adresses: { 'recu@vrm.center': { owner: J } } } };

(async () => {
  process.env.VRM_OWNER_UID = J;
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-preuve';
  const base = new Map();   // id → data : ce que la route a écrit, relu par elle au prochain e-mail
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': status >= 500 ? 'text/html' : 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url));
    if (!u.includes('/rest/v1/')) return rep({});
    if ((opts.method || 'GET') === 'POST') {
      try { JSON.parse(opts.body || '[]').forEach((x) => { if (x && x.id) base.set(x.id, x.data); }); } catch (_) {}
      return rep('', 201);
    }
    if (/select=owner&limit=1/.test(u)) return rep([{ owner: J }]);
    if (/id=eq\.vrm_email_owners/.test(u)) return rep([LIGNE_J]);
    if (/vrm_email_preuve_/.test(u)) { const { idPreuve } = await import(path.join(R, 'api/_lib/preuve-adresse.js')); return rep([{ id: idPreuve(J, 'recu@vrm.center'), owner: J, adresse: 'recu@vrm.center', etat: 'prouvee' }]); }
    const eq = /[?&]id=eq\.([^&]+)/.exec(u);
    if (eq && /select=data(&|$)/.test(u)) { const d = base.get(eq[1]); return rep(d ? [{ data: d }] : []); }
    return rep([]);
  };
  const faireRes = () => { const x = { code: null, corps: null }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
  const route = await import('file://' + path.join(R, 'api', 'email-inbound.js') + '?preuve');
  const { empreinteEmail } = await import(path.join(R, 'api/_lib/accuse-email.js'));
  const idDe = (mid) => `email_reception_${empreinteEmail(mid)}`;
  const envoyer = async (mid, mail, jour) => {
    const res = faireRes();
    await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-preuve' }, body: { ...(mid ? { messageId: mid } : {}), to: 'recu@vrm.center', html: '', attachments: [], from: 'Mondial Relay <noreply@mondialrelay.fr>', sourceDate: jour, ...mail } }, res);
    return res;
  };
  const N = '41230987';
  const ligne = () => base.get(`email_track_mondialrelay_${N}`) || null;
  const lieu = 'Point Relais\nRelais Tabac du Banc\n17 Rue du Banc\n56000 Vannes\nHoraires';

  await essaie('vie d’un colis', async () => {
    await envoyer('<route@banc>', { subject: `Votre colis ${N} est en route`, text: `Bonjour,\nVotre colis ${N} est en cours d'acheminement.` }, '2026-12-20T08:00:00.000Z');
    const t0 = ligne();
    dit(t0 && !t0.emailArrivee && !t0.emailCode, '« en route » : aucune preuve d’arrivée ni de code', JSON.stringify(t0 && { s: t0.status, a: t0.emailArrivee, c: t0.emailCode }));
    await envoyer('<dispo@banc>', { subject: `Votre colis ${N} est disponible 📦`, text: `Bonjour,\nVotre colis ${N} est disponible.\nVotre code de retrait est 418205\n${lieu}` }, '2026-12-21T09:00:00.000Z');
    const t1 = ligne();
    dit(t1 && t1.status === 'available' && t1.emailArrivee === idDe('<dispo@banc>') && t1.emailCode === idDe('<dispo@banc>'), '« disponible » : l’arrivée et le code = CET e-mail', JSON.stringify(t1 && { s: t1.status, a: t1.emailArrivee, c: t1.emailCode }));
    await envoyer('<rappel@banc>', { subject: `Rappel : votre colis ${N} vous attend`, text: `Bonjour,\nVotre colis ${N} est disponible.\nVotre code de retrait est 418205\n${lieu}` }, '2026-12-23T09:00:00.000Z');
    const t2 = ligne();
    dit(t2 && t2.emailArrivee === idDe('<dispo@banc>') && t2.emailCode === idDe('<dispo@banc>') && t2.emailRecu === idDe('<rappel@banc>'), 'un rappel (même code) ne remplace ni l’arrivée ni le code ; il est le dernier e-mail', JSON.stringify(t2 && { a: t2.emailArrivee, c: t2.emailCode, r: t2.emailRecu }));
    await envoyer('<neuf@banc>', { subject: `Votre colis ${N} est disponible 📦`, text: `Bonjour,\nVotre colis ${N} est disponible.\nVotre code de retrait est 663377\n${lieu}` }, '2026-12-24T09:00:00.000Z');
    const t3 = ligne();
    dit(t3 && String(t3.code).replace(/\D/g, '') === '663377' && t3.emailCode === idDe('<neuf@banc>') && t3.emailArrivee === idDe('<dispo@banc>'), 'un code PLUS RÉCENT : SON e-mail prouve le code, l’arrivée ne bouge pas', JSON.stringify(t3 && { code: t3.code, a: t3.emailArrivee, c: t3.emailCode }));
    await envoyer('<retire@banc>', { subject: `Votre colis ${N} a été retiré`, text: `Bonjour,\nVotre colis ${N} a été retiré au Point Relais.` }, '2026-12-25T09:00:00.000Z');
    const t4 = ligne();
    dit(t4 && t4.status === 'delivered' && t4.emailFin === idDe('<retire@banc>') && t4.emailArrivee === idDe('<dispo@banc>'), '« retiré » : SON e-mail prouve la fin, l’arrivée reste', JSON.stringify(t4 && { s: t4.status, f: t4.emailFin, a: t4.emailArrivee }));
  });
  await essaie('sans Message-ID', async () => {
    const M = '41239999';
    await envoyer('', { subject: `Votre colis ${M} est disponible`, text: `Votre colis ${M} est disponible.\nVotre code de retrait est 551234\n${lieu}` }, '2026-12-21T09:00:00.000Z');
    const t = base.get(`email_track_mondialrelay_${M}`);
    dit(t && t.status === 'available' && !t.emailArrivee && !t.emailCode && !t.emailRecu, 'sans Message-ID : aucune preuve posée (jamais un e-mail deviné)', JSON.stringify(t && { a: t.emailArrivee, c: t.emailCode, r: t.emailRecu }));
  });

  // ── 2. LA CONVERSATION VINTED « TON ACHAT T'ATTEND » ─────────────────────
  await essaie('ligneArrivee', async () => {
    const { ligneArrivee } = await import(path.join(R, 'api/_lib/achat-arrive-relais.js'));
    const A = 'email_reception_' + 'a'.repeat(64), B = 'email_reception_' + 'b'.repeat(64);
    const lu = { titre: 'Article du banc', lieu: 'Casier du Banc', code: 'B1234', conv: '01a2', forme: 'ici' };
    const l1 = ligneArrivee(lu, { cleLigne: 'k', subject: 's', emailAt: '2026-12-21T09:00:00.000Z', recuLe: '2026-12-21T09:00:00.000Z', emailId: A });
    dit(l1.emailArrivee === A && l1.emailCode === A && l1.emailRecu === A, 'Vinted : la ligne garde l’e-mail de l’arrivée et du code', JSON.stringify({ a: l1.emailArrivee, c: l1.emailCode }));
    const l2 = ligneArrivee(lu, { cleLigne: 'k', subject: 's', emailAt: '2026-12-22T09:00:00.000Z', recuLe: '2026-12-22T09:00:00.000Z', prev: l1, emailId: B });
    dit(l2.emailArrivee === A && l2.emailCode === A && l2.emailRecu === B, 'Vinted : un e-mail suivant (même code) ne remplace pas la preuve', JSON.stringify({ a: l2.emailArrivee, c: l2.emailCode, r: l2.emailRecu }));
    const l3 = ligneArrivee(lu, { cleLigne: 'k', subject: 's', emailAt: '2026-12-22T09:00:00.000Z', recuLe: '2026-12-22T09:00:00.000Z', prev: null, emailId: null });
    dit(!l3.emailArrivee && !l3.emailCode && !l3.emailRecu, 'Vinted : sans identité d’e-mail, rien de posé');
  });

  // ── 3. L'APP : LES PREUVES MONTRÉES ──────────────────────────────────────
  await essaie('preuvesDuRetrait', async () => {
    const { preuvesDuRetrait } = await import(path.join(R, 'src/preuvesEmailRetrait.js'));
    const A = 'email_reception_' + 'a'.repeat(64), C = 'email_reception_' + 'c'.repeat(64), D = 'email_reception_' + 'd'.repeat(64);
    const p1 = preuvesDuRetrait({ status: 'available', code: '418205', emailArrivee: A, emailCode: C, emailRecu: D });
    dit(p1.length === 2 && p1[0].id === A && p1[0].roles.join() === 'arrivee' && p1[1].id === C && p1[1].roles.join() === 'code' && !p1.some((p) => p.id === D), 'deux e-mails : l’arrivée et le code, chacun le sien (jamais le dernier à leur place)', JSON.stringify(p1));
    const p2 = preuvesDuRetrait({ status: 'available', code: '418205', emailArrivee: A, emailCode: A });
    dit(p2.length === 1 && p2[0].id === A && p2[0].roles.join() === 'arrivee,code', 'un e-mail qui prouve les deux : une seule ligne', JSON.stringify(p2));
    const p3 = preuvesDuRetrait({ status: 'available', code: '418205', emailRecu: D });
    dit(p3.length === 1 && p3[0].id === D && p3[0].roles.join() === 'dernier', 'ligne d’avant : « dernier e-mail de ce colis », dit tel quel', JSON.stringify(p3));
    const p4 = preuvesDuRetrait({ status: 'available', code: '418205' });
    dit(p4.length === 1 && p4[0].id === null && p4[0].source === 'email', 'aucun e-mail gardé : « e-mail pas gardé », aucun lien', JSON.stringify(p4));
    const p5 = preuvesDuRetrait({ carrier: 'vinted', code: 'B12', _o: { transaction_id: 1 } });
    dit(p5.length === 1 && p5[0].source === 'extension' && p5[0].id === null, 'lu sur Vinted par l’extension : dit, aucun e-mail', JSON.stringify(p5));
    const p6 = preuvesDuRetrait({ status: 'available', code: '999111', codeExtension: true, emailArrivee: A, emailCode: C });
    dit(p6.length === 2 && p6[0].id === A && p6[1].source === 'extension' && !p6.some((p) => p.id === C), 'code lu dans la conversation : l’e-mail d’un AUTRE code n’est pas montré', JSON.stringify(p6));
    const p7 = preuvesDuRetrait({ status: 'available', code: '418205', emailArrivee: 'email_reception_zz', emailCode: 'autre_ligne' });
    dit(p7.every((p) => p.id === null), 'une identité mal formée ne s’ouvre jamais', JSON.stringify(p7));
  });

  // ── 4. LA LIGNE RÉUNIE (deux e-mails du même n°) : l'e-mail du code suit le code ─────────────
  await essaie('fusion', async () => {
    const src = require('fs').readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');
    const i = src.indexOf('const fusionLignesMemeSuivi = (m, s');
    const ret = src.indexOf('  return { ...m, lieu: lieuF || null, codesLus,', i);
    const bout = src.slice(ret, src.indexOf('};', ret));
    dit(i > 0 && ret > i && /emailCode:\s*codeRetrait\(src\.code\)\s*\?\s*\(src\.emailCode \|\| null\)\s*:\s*null/.test(bout), 'la ligne réunie prend l’e-mail du code de la moitié qui donne le code');
  });

  console.log(ko ? `\n❌ audit-mail-preuve : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-mail-preuve : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
