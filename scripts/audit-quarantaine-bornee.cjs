// ═══════════════════════════════════════════════════════════════════════════
// (29 déc., revue sécurité — RGPD art. 5(1)(e), 17) LES E-MAILS SANS VENDEUR ONT UNE FIN
// ═══════════════════════════════════════════════════════════════════════════
// EXÉCUTE api/_lib/purge-quarantaine.js sur un faux PostgREST et prouve :
//   Q1 le cron efface les quarantaines (`email_quarantaine_*`) ET leurs pièces (`email_qpj_*`) de
//      plus de 90 jours, sous le propriétaire NEUTRE seulement, jamais une ligne récente ;
//   Q2 une suppression refusée ⇒ « pas fait », jamais « fait » ; les pièces écrites portent `at` ;
//   Q3 le cron du matin l'appelle ; la page de confidentialité dit la durée ;
//   Q4 « Supprimer mon compte » efface les quarantaines adressées à SES adresses (étape `quarantaines`,
//      AVANT le registre et les preuves) — scripts/audit-supprimer-compte.cjs l'exécute en entier.
// Aucune donnée réelle.
'use strict';
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const { likeRegex } = require('./_like.cjs');
let ko = 0, okn = 0;
const ok = (c, m) => { if (c) okn++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}`); };
const NEUTRE = '00000000-0000-0000-0000-000000000000';
(async () => {
  let P;
  try { P = await import('file://' + path.join(RACINE, 'api/_lib/purge-quarantaine.js')); } catch (e) { ok(false, 'api/_lib/purge-quarantaine.js se charge — ' + e.message); console.log(`\n❌ audit-quarantaine-bornee : ${ko} rouge(s)`); process.exit(1); }
  const maintenant = Date.parse('2026-12-29T05:00:00Z');
  const vieux = new Date(maintenant - 120 * 864e5).toISOString(), recent = new Date(maintenant - 10 * 864e5).toISOString();
  const base = () => [
    { owner: NEUTRE, id: 'email_quarantaine_mAAA', meta: { at: vieux } },
    { owner: NEUTRE, id: 'email_qpj_mAAA_0', meta: { at: vieux } },
    { owner: NEUTRE, id: 'email_qpj_mOLD_0', meta: {}, updated_at: vieux },
    { owner: NEUTRE, id: 'email_quarantaine_mBBB', meta: { at: recent } },
    { owner: NEUTRE, id: 'email_qpj_mBBB_0', meta: { at: recent } },
    { owner: 'aaaaaaaa-0000-0000-0000-000000000001', id: 'email_quarantaine_mCCC', meta: { at: vieux } },
    { owner: NEUTRE, id: 'email_html_x', meta: { at: vieux } },
  ];
  // Le juge du faux PostgREST : owner=eq, id=like, or=(meta->>at.lt.X,and(meta->>at.is.null,updated_at.lt.X)).
  const juge = (qs) => {
    const t = [];
    for (const f of qs.split('&')) {
      let k;
      if ((k = /^owner=eq\.(.+)$/.exec(f))) { const v = k[1]; t.push((l) => l.owner === v); continue; }
      if ((k = /^id=like\.(.+)$/.exec(f))) { const re = likeRegex(k[1]); t.push((l) => re.test(l.id)); continue; }
      if ((k = /^or=\(meta->>at\.lt\.([^,]+),and\(meta->>at\.is\.null,updated_at\.lt\.([^)]+)\)\)$/.exec(f))) { const a = k[1]; t.push((l) => (l.meta.at != null ? l.meta.at < a : (l.updated_at || '9') < a)); continue; }
      return null;
    }
    return (l) => t.every((x) => x(l));
  };
  const faux = (b, panne) => async (url, o = {}) => {
    const u = decodeURIComponent(String(url)); const qs = u.split('?')[1] || '';
    if (panne && panne.test(u)) return { ok: false, status: 522, headers: { get: () => '' } };
    const j = juge(qs); if (!j) return { ok: false, status: 400, headers: { get: () => '' } };
    if (o.method !== 'DELETE') return { ok: false, status: 405, headers: { get: () => '' } };
    const avant = b.length; for (let i = b.length - 1; i >= 0; i--) if (j(b[i])) b.splice(i, 1);
    return { ok: true, status: 204, headers: { get: (h) => (h === 'content-range' ? `*/${avant - b.length}` : '') } };
  };
  const b = base();
  const r = await P.purgerQuarantaine({ url: 'https://x.test', headers: {}, fetcher: faux(b), maintenant });
  const ids = b.map((l) => l.id).sort().join(',');
  ok(r.fait === true && r.lignes === 1 && r.pieces === 2, 'Q1 le passage efface la quarantaine de plus de 90 jours et ses pièces (même une pièce sans `at`)');
  ok(ids === ['email_html_x', 'email_qpj_mBBB_0', 'email_quarantaine_mBBB', 'email_quarantaine_mCCC'].sort().join(','), 'Q1 rien de récent, rien hors du neutre, rien d’une autre famille n’est touché');
  const b2 = base();
  const r2 = await P.purgerQuarantaine({ url: 'https://x.test', headers: {}, fetcher: faux(b2, /email\\_qpj/), maintenant });
  ok(r2.fait === false, 'Q2 une suppression refusée par la base ⇒ « pas fait », jamais « fait »');
  ok(P.QUARANTAINE_JOURS === 90, 'Q2 la durée est 90 jours');
  ok(/data: \{ quarantaine: id, i, at: new Date\(\)\.toISOString\(\)/.test(lire('api/email-inbound.js')), 'Q2 une pièce mise de côté porte sa date (`at`), sa purge ne dépend pas de `updated_at`');
  const cron = lire('api/ship-reminders.js');
  ok(/import \{ purgerQuarantaine \} from '\.\/_lib\/purge-quarantaine\.js'/.test(cron) && /purgeQuarantaine = await purgerQuarantaine\(\{ url: SUPABASE_URL/.test(cron), 'Q3 le cron du matin lance la purge');
  ok(/E-mails sans vendeur<\/b>[^<]{0,200}<b>90 jours<\/b>/.test(lire('public/legal/confidentialite.html')), 'Q3 la page de confidentialité dit la durée (90 jours)');
  const ef = lire('api/_lib/effacer-compte.js');
  const iq = ef.indexOf("['quarantaines'"), ip = ef.indexOf("['preuvesAdresse'"), id = ef.indexOf("['donnees'");
  ok(iq > 0 && iq < ip && iq < id, 'Q4 l’effacement d’un compte efface SES quarantaines, avant ses preuves et son registre');
  console.log(ko ? `\n❌ audit-quarantaine-bornee : ${ko} rouge(s), ${okn} vert(s)` : `\n✅ audit-quarantaine-bornee : ${okn} verts`);
  process.exit(ko ? 1 : 0);
})();
