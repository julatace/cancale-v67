#!/usr/bin/env node
// ══ L'AVIS ÉCRIT AVANT LE RENOUVELLEMENT ANNUEL (26 déc., promesses n° 20 — CGV art. 4, art. L215-1 C. conso.) ══
//  Le VRAI passage du matin (api/_lib/cycle-mails.js `passageCycle`) joué chaque jour d'une année entière, horloge simulée, Stripe et
//  boîte d'envoi simulés : un avis par échéance, entre trois mois et un mois avant, avec la date limite et le chemin pour résilier.
//    node scripts/audit-avis-annuel.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const J = 86400e3, A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', P = '11111111-1111-4111-8111-111111111111';
const FIN = Date.parse('2028-01-31T10:00:00Z');
const sub = (id, o = {}) => ({ id, customer: 'cus_' + id, status: 'active', cancel_at_period_end: false, cancel_at: null, current_period_end: FIN / 1000, items: { data: [{ price: { recurring: { interval: 'year' } } }] }, ...o });
const ligne = (owner, id, o = {}) => ({ owner, statut: 'active', plan: 'pro', annule_fin_periode: false, mode_test: false, abonnement_stripe: id, client_stripe: 'cus_' + id, fin_periode: new Date(FIN).toISOString(), ...o });
function deps(langue = 'fr') {
  const reg = new Map(), envoyes = [];
  return { cfg: { pret: true, modeTest: false, manque: [] }, service: 'cle', envoyes, reg, refus: false,
    adresse: async () => ({ etat: 'ok', email: 'client@exemple.test', langue }), lireChoix: async () => ({ desinscrit: true }),
    lireEnvois: async (o) => Object.fromEntries([...reg].filter(([k]) => k.startsWith(o + '|')).map(([k, v]) => [k.slice(o.length + 1), v])),
    reserver: async (o, c) => { const k = o + '|' + c; if (reg.has(k)) return { reserve: false, raison: 'deja' }; reg.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, c, issue) => { const k = o + '|' + c; if (issue === 'refuse') reg.delete(k); else reg.set(k, { issue }); },
    envoyer: async function (m) { if (this.refus) return { issue: 'refuse' }; envoyes.push({ ...m, t: this.t }); return { issue: 'envoye' }; } };
}
const jour = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
async function jouer(racine) {
  process.env.SUPABASE_SERVICE_KEY = 'cle';
  const CY = await import('file://' + path.join(racine, 'api/_lib/cycle-mails.js') + '?' + Math.random());
  const L = [], dit = (ok, nom, d) => L.push({ ok: !!ok, nom, d });
  const annee = async ({ subs, lignes, de = FIN - 365 * J + 5 * 3600e3, a = FIN, pas = J, d = deps(), apercu = 19999, entre = null }) => {
    const stripe = async (m, c) => { const x = /^subscriptions\/(.+)$/.exec(c); if (x) return subs[x[1]] ? { ok: true, data: subs[x[1]] } : { ok: false }; if (c === 'invoices/create_preview') return apercu ? { ok: true, data: { amount_due: apercu, currency: 'eur' } } : { ok: false }; return { ok: false, data: {} }; };
    const ign = {};
    for (let t = de; t < a; t += pas) { d.t = t; if (entre) entre(t, d); const r = await CY.passageCycle({ maintenant: t, deps: d, stripe, pret: true, proprio: new Set([P]), lister: async () => lignes, horloge: () => 0 }); for (const [k, v] of Object.entries(r.ignores || {})) ign[k] = (ign[k] || 0) + v; }
    return { d, ign };
  };
  const seuls = (d) => d.envoyes.filter((m) => /renouvelle|renews|renueva|rinnova|verlängert/.test(m.sujet));
  { const { d } = await annee({ subs: { an: sub('an') }, lignes: [ligne(A, 'an')] }); const e = seuls(d);
    dit(e.length === 1, 'V1 un an de passages chaque matin ⇒ UN avis, une seule fois par échéance', e.length);
    const t = e[0] && jour(e[0].t); dit(t > '2027-10-31' && t < '2027-12-31', 'V2 … entre trois mois et un mois avant la fin (fin le 31 janvier, mois civils)', t);
    const x = e[0] ? e[0].texte + ' ' + e[0].html : '';
    dit(/30 janvier 2028/.test(x) && /31.janvier/.test(x), 'V3 la date limite (la veille) et la date du renouvellement sont écrites', x.slice(0, 200));
    dit(/199,99/.test(x), 'V4 le montant lu chez Stripe');
    dit(/https:\/\/vrm\.center\/\?tab=settings&(amp;)?reglage=abonnement&(amp;)?resilier=1/.test(x) && !/stripe-lien/.test(x), 'V5 le bouton mène à « Résilier » dans VRM (jamais un lien qui périme en 72 h)'); }
  { const { d } = await annee({ subs: { an: sub('an') }, lignes: [ligne(A, 'an')], entre: (t, dd) => { dd.refus = jour(t) < '2027-11-05'; } }); const e = seuls(d);
    dit(e.length === 1 && jour(e[0].t) === '2027-11-05', 'V6 la boîte d’envoi refuse ⇒ réessayé chaque matin, puis une fois', e.map((q) => jour(q.t))); }
  { const cas = [['mensuel', sub('x', { items: { data: [{ price: { recurring: { interval: 'month' } } }] } }), {}], ['résilié', sub('x', { cancel_at_period_end: true }), {}], ['date de fin posée', sub('x', { cancel_at: FIN / 1000 }), {}], ['propriétaire', sub('x'), { owner: P }], ['mode test', sub('x'), { mode_test: true }], ['client d’un autre', sub('x', { customer: 'cus_autre' }), {}]];
    const rates = []; for (const [n, s, o] of cas) { const { d } = await annee({ subs: { x: s }, lignes: [ligne(B, 'x', o)], de: FIN - 100 * J, pas: 5 * J }); if (seuls(d).length) rates.push(n); }
    dit(!rates.length, `V7 jamais à qui n’est pas concerné (${cas.length} cas)`, rates); }
  { const { d, ign } = await annee({ subs: { an: sub('an') }, lignes: [ligne(A, 'an')], de: Date.parse('2028-01-05T05:00:00Z') }); dit(!seuls(d).length && ign['avis annuel hors délai'] > 0, 'V8 moins d’un mois avant ⇒ rien ne part, et le passage le DIT', ign); }
  { const s = sub('an'); const { d } = await annee({ subs: { an: s }, lignes: [ligne(A, 'an')], a: FIN + 300 * J, pas: 2 * J, entre: (t) => { if (t >= FIN) s.current_period_end = Date.parse('2029-01-31T10:00:00Z') / 1000; } });
    dit(seuls(d).length === 2, 'V9 l’année suivante a le sien', seuls(d).map((q) => jour(q.t))); }
  { const { d } = await annee({ subs: { an: sub('an') }, lignes: [ligne(A, 'an')], de: FIN - 80 * J, a: FIN - 79 * J, apercu: 0 }); dit(seuls(d).length === 1 && /au même prix/.test(seuls(d)[0].texte), 'V10 montant pas lu ⇒ l’avis part quand même, sans chiffre inventé'); }
  { const vus = []; for (const l of ['en', 'es', 'it', 'de']) { const { d } = await annee({ subs: { an: sub('an') }, lignes: [ligne(A, 'an')], de: FIN - 80 * J, a: FIN - 79 * J, d: deps(l) }); const e = seuls(d)[0]; if (!e || /Le \d|renouvelle/.test(e.texte) || /\{\w+\}/.test(e.texte) || !/L215-1/.test(e.texte)) vus.push(l); } dit(!vus.length, 'V11 dans les 5 langues', vus); }
  return L;
}
const MUT = {
  'trop tôt': ["if (auj <= moisAvant(fin, 3)) return { etat: 'tot' };", "if (auj <= moisAvant(fin, 4)) return { etat: 'tot' };"],
  'trop tard permis': ["{ etat: auj < moisAvant(fin, 1) ? 'du' : 'tard' }", "{ etat: 'du' }"],
  'mensuel prévenu': ["|| intervallePrix(sub) !== 'year'", ''],
  'résilié prévenu': ["sub.status !== 'active' || sub.cancel_at_period_end || sub.cancel_at", "sub.status !== 'active'"],
  'date limite = jour du renouvellement': ['dateMail(date - JOUR,', 'dateMail(date,'],
};
(async () => {
  let L; try { L = await jouer(RACINE); } catch (e) { L = [{ ok: false, nom: 'le banc a cassé', d: String(e && e.stack || e) }]; }
  for (const x of L) console.log((x.ok ? '✓ ' : '✗ ') + x.nom + (x.ok ? '' : '  ' + JSON.stringify(x.d === undefined ? '' : x.d).slice(0, 400)));
  let ko = L.filter((x) => !x.ok).length;
  if (process.argv.includes('--mutation')) {
    const f = path.join(RACINE, 'api/_lib/cycle-mails.js'), src = fs.readFileSync(f, 'utf8');
    for (const [n, [a, b]] of Object.entries(MUT)) {
      if (src.split(a).length !== 2) { console.log('✗ mutation introuvable : ' + n); ko++; continue; }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'an-'));
      fs.mkdirSync(path.join(dir, 'api')); fs.cpSync(path.join(RACINE, 'api/_lib'), path.join(dir, 'api/_lib'), { recursive: true }); fs.symlinkSync(path.join(RACINE, 'src'), path.join(dir, 'src')); fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dir, 'node_modules')); fs.symlinkSync(path.join(RACINE, 'public'), path.join(dir, 'public')); fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dir, 'package.json'));
      fs.writeFileSync(path.join(dir, 'api/_lib/cycle-mails.js'), src.replace(a, () => b));
      let R; try { R = await jouer(dir); } catch (_) { R = [{ ok: false }]; } fs.rmSync(dir, { recursive: true, force: true });
      const rouge = R.some((x) => !x.ok); console.log((rouge ? '✓ rouge : ' : '✗ RESTE VERT : ') + n); if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-avis-annuel : ${ko} rouge(s)` : `✅ audit-avis-annuel : ${L.length} contrôles`); process.exit(ko ? 1 : 0);
})();
