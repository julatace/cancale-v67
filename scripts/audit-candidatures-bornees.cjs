// ═══════════════════════════════════════════════════════════════════════════
// (29 déc., revue sécurité v18 — RGPD) LES CANDIDATURES CRÉATEUR SONT BORNÉES ET ANNONCÉES — exécuté :
//   C1 la purge vise les candidatures REFUSÉES ou SANS SUITE de plus de 12 mois, jamais une acceptée (faux PostgREST) ;
//   C2 un refus de la base (la 089 pas appliquée) est dit `droit`, jamais « fait » ;
//   C3 le cron du matin l'appelle ; C4 la page des créateurs l'annonce dans ses 5 langues, avec le lien de confidentialité ;
//   C5 la page de confidentialité nomme les candidatures et leur durée.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ko = 0, okn = 0;
const ok = (c, m, d) => { if (c) okn++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || !d ? '' : ' — ' + d}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
(async () => {
  let M = null; try { M = await import('file://' + path.join(R, 'api', '_lib', 'purge-candidatures.js')); } catch (e) { ok(false, 'C1 api/_lib/purge-candidatures.js se charge', e.message); }
  if (M) {
    const maintenant = Date.parse('2026-12-29T06:00:00Z');
    const lignes = [
      { id: 'a', etat: 'refusee', cree: '2025-10-01T00:00:00Z' }, { id: 'b', etat: 'nouvelle', cree: '2025-11-01T00:00:00Z' },
      { id: 'c', etat: 'acceptee', cree: '2024-01-01T00:00:00Z' }, { id: 'd', etat: 'refusee', cree: '2026-06-01T00:00:00Z' },
    ];
    let base = lignes.slice(); let refus = false;
    const fetcher = async (u, o) => {
      const q = new URL(u).searchParams;
      if (refus) return new Response('{"message":"permission denied"}', { status: 403 });
      const etats = (/^in\.\((.*)\)$/.exec(q.get('etat') || '') || [, ''])[1].split(',');
      const lt = decodeURIComponent((/^lt\.(.*)$/.exec(q.get('cree') || '') || [, ''])[1]);
      const vise = base.filter((l) => etats.includes(l.etat) && lt && l.cree < lt);
      if (o.method === 'DELETE') base = base.filter((l) => !vise.includes(l));
      return new Response(null, { status: 204, headers: { 'content-range': `*/${vise.length}` } });
    };
    const r = await M.purgerCandidatures({ url: 'https://base.test', headers: { apikey: 'x' }, maintenant, fetcher });
    ok(r.fait === true && r.effacees === 2 && base.map((l) => l.id).sort().join() === 'c,d', 'C1 refusées et sans suite de plus de 12 mois effacées ; acceptée et récente gardées', JSON.stringify({ r, reste: base.map((l) => l.id) }));
    refus = true;
    const r2 = await M.purgerCandidatures({ url: 'https://base.test', headers: { apikey: 'x' }, maintenant, fetcher });
    ok(r2.fait === false && r2.raison === 'droit', 'C2 la base refuse (089 pas appliquée) ⇒ « droit », jamais « fait »', JSON.stringify(r2));
  }
  const cron = lire('api/ship-reminders.js');
  ok(/purgeCandidatures = await purgerCandidatures\(\{ url: SUPABASE_URL, headers: HEADERS/.test(cron) && /\.\.\.\(purgeCandidatures \? \{ purgeCandidatures \} : \{\}\)/.test(cron), 'C3 le cron du matin purge et le dit dans son rapport');
  const js = lire('public/createurs.js'), html = lire('public/createurs.html');
  ok((js.match(/fRgpd: '[^']*12[^']*'/g) || []).length === 5 && (js.match(/fRgpdLien: '/g) || []).length === 5 && /data-t="fRgpd"/.test(html) && /href="\/legal\/confidentialite\.html" data-t="fRgpdLien"/.test(html), 'C4 la page des créateurs annonce finalité, durée (12 mois) et le lien, en 5 langues');
  ok(/Candidatures au programme créateurs[\s\S]{0,300}12 mois/.test(lire('public/legal/confidentialite.html')), 'C5 la page de confidentialité nomme les candidatures et leur durée');
  console.log(ko ? `\n❌ audit-candidatures-bornees : ${ko} rouge(s), ${okn} vert(s)` : `\n✅ audit-candidatures-bornees : ${okn} verts`);
  process.exit(ko ? 1 : 0);
})();
