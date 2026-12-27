#!/usr/bin/env node
// ══ « RENONCER AU CONTRAT ICI » — LA RÉTRACTATION EN LIGNE (26 déc. 2026, art. L221-18 à L221-25, D221-5) ══
//  La VRAIE route (api/_lib/retractation.js), horloge, base et Stripe simulés. La règle de Julien tient : aucun remboursement
//  automatique ; résilier = fin de la période payée. Seule exception : 14 jours, un consommateur, les jours restants, sur SON toucher.
//    node scripts/audit-retractation-en-ligne.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const J = 86400e3, A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', P = '11111111-1111-4111-8111-111111111111';
const S0 = Date.parse('2027-03-01T09:30:00Z');   // un lundi
const facture = (id, paye, de, a, o = {}) => ({ id, customer: 'cus_a', status: 'paid', currency: 'eur', amount_paid: paye, lines: { data: [{ amount: paye, period: { start: de / 1000, end: a / 1000 } }] }, ...o });
function monde(o = {}) {
  const m = { t: S0 + 3 * J + 3600e3, lignes: new Map(), stripe: [], mails: [], alertes: [], mailKO: false, stripeMuet: false, arretKO: false, rembKO: false, baseKO: false,
    sub: { id: 'sub_a', customer: 'cus_a', status: 'active', start_date: S0 / 1000, trial_end: null, cancel_at_period_end: false, livemode: false, ...(o.sub || {}) },
    factures: o.factures || [facture('in_1', 1999, S0, S0 + 30 * J)] };
  global.fetch = async (url, opt = {}) => {
    const u = decodeURIComponent(String(url)), meth = (opt.method || 'GET').toUpperCase(), rep = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
    if (m.baseKO) return rep({}, 500);
    const id = (/id=eq\.(retractation_\w+)/.exec(u) || [])[1];
    if (/id=like\.retractation_/.test(u)) return rep([...m.lignes.values()].map((data) => ({ data })));
    if (meth === 'GET') return rep(m.lignes.has(id) ? [{ data: JSON.parse(JSON.stringify(m.lignes.get(id))) }] : []);
    if (meth === 'POST') { const [r] = JSON.parse(opt.body); if (!/^0{8}-/.test(r.owner)) throw new Error('ligne pas neutre'); m.lignes.set(r.id, r.data); return rep(null, 201); }
    if (meth === 'PATCH') { m.lignes.set(id, JSON.parse(opt.body).data); return rep([{ id }]); }
    return rep({}, 404);
  };
  m.deps = { maintenant: () => m.t, utilisateurDe: async (r) => (r.qui ? { id: r.qui, email: 'client@exemple.test' } : null), accesDe: async (r) => ({ proprietaire: r.qui === P, obligatoire: true }),
    ligneDe: async () => ({ plan: 'pro', abonnement_stripe: 'sub_a', client_stripe: 'cus_a' }), ecrireStatut: async (ow, l) => { m.statut = l; }, ligneDeLAbonnement: (s) => ({ statut: s.status }),
    envoyerAccuse: async (ow, d) => { if (m.mailKO) return 'refuse'; m.mails.push(d); return 'envoye'; }, prevenir: async (d) => { m.alertes.push(d); },
    stripeApi: async (meth, c, p, cle) => { m.stripe.push({ meth, c, p, cle }); if (m.stripeMuet) return { ok: false, data: {} };
      if (meth === 'GET' && c === 'subscriptions/sub_a') return { ok: true, data: m.sub };
      if (meth === 'DELETE') { if (m.arretKO) return { ok: false, data: {} }; m.sub = { ...m.sub, status: 'canceled' }; return { ok: true, data: m.sub }; }
      if (c === 'invoices') return { ok: true, data: { data: m.factures } };
      if (c === 'invoice_payments') return { ok: true, data: { data: [{ status: 'paid', payment: { payment_intent: 'pi_' + p.invoice } }] } };
      if (c === 'refunds') return m.rembKO ? { ok: false, data: {} } : { ok: true, data: { id: 're_' + p.payment_intent } };
      return { ok: true, data: {} }; } };
  return m;
}
async function jouer(racine) {
  process.env.SUPABASE_SERVICE_KEY = 'cle';
  const R = await import('file://' + path.join(racine, 'api/_lib/retractation.js') + '?' + Math.random());
  const D = await import('file://' + path.join(racine, 'api/_lib/retractation-deps.js')), CY = await import('file://' + path.join(racine, 'api/_lib/cycle-mails.js'));
  const V = await import('file://' + path.join(racine, 'src/abonnement/retractationVue.js'));
  const L = [], dit = (ok, nom, d) => L.push({ ok: !!ok, nom, d });
  const aller = async (m, corps, qui = A, query = {}) => { const r = {}; await R.routeRetractation({ method: corps ? 'POST' : 'GET', qui, query }, { setHeader() {}, status(c) { r.code = c; return this; }, json(o) { r.corps = o; } }, corps, m.deps); return r; };
  const oui = { action: 'confirmer', nom: 'Camille Exemple', consommateur: true };
  const rembs = (m) => m.stripe.filter((x) => x.c === 'refunds');

  // ── LE DÉLAI
  const dj = (s) => R.dernierJour(Date.parse(s));
  dit(dj('2027-03-01T09:30:00Z') === '2027-03-15' && dj('2027-02-28T23:30:00Z') === '2027-03-15', 'D1 14 jours pleins : le jour de la souscription ne compte pas (jours de Paris)', [dj('2027-03-01T09:30:00Z'), dj('2027-02-28T23:30:00Z')]);
  dit(dj('2027-03-06T10:00:00Z') === '2027-03-22' && dj('2027-04-30T10:00:00Z') === '2027-05-14' && dj('2027-03-15T10:00:00Z') === '2027-03-30' && dj('2026-12-11T10:00:00Z') === '2026-12-28', 'D2 samedi, dimanche, jour férié (lundi de Pâques, 25 décembre) ⇒ premier jour ouvrable suivant', ['2027-03-06T10:00:00Z', '2027-04-30T10:00:00Z', '2027-03-15T10:00:00Z', '2026-12-11T10:00:00Z'].map(dj));
  { const m = monde(); m.t = Date.parse('2027-03-15T22:55:00Z'); const a = await aller(m); m.t = Date.parse('2027-03-15T23:05:00Z'); const b = await aller(m), c = await aller(m, oui);
    dit(a.corps.possible === true && a.corps.limite === '2027-03-15' && b.corps.possible === false && b.corps.raison === 'fini' && c.code === 409 && !m.lignes.size, 'D3 ouverte jusqu’à minuit (Paris) le dernier jour, fermée après', { a: a.corps, b: b.corps, c }); }
  dit(V.lignePermise({ retractation: { limite: '2027-03-15' } }) && !V.lignePermise({ retractation: null }) && !V.lignePermise({}) && !V.lignePermise({ proprietaire: true, retractation: { limite: '2027-03-15' } }), 'D4 la ligne des Paramètres n’existe que pendant le délai');
  { const m = monde({ sub: { status: 'trialing', trial_end: (S0 + 3 * J) / 1000 } }); const a = await aller(m); const k = monde({ sub: { trial_end: (S0 + 7 * J) / 1000 } }); k.t = S0 + 18 * J; const b = await aller(k); dit(a.corps.raison === 'essai' && b.corps.possible === true, 'D5 un essai : rien de payé, rien à rétracter ; le délai court de l’abonnement payant'); }

  // ── LE MONTANT
  { const m = monde(); const c = (await aller(m)).corps.calcul; dit(c && c.jours === 30 && c.utilises === 4 && c.restants === 26 && c.rendre === Math.round(1999 * 26 / 30) && c.paye === 1999 && !JSON.stringify(c).includes('in_1'), 'M1 jours utilisés gardés, jours restants à rendre (4 sur 30), aucun identifiant Stripe rendu', c); }
  { const c = R.calculRestant([facture('in_1', 999, S0, S0 + 30 * J), facture('in_2', 900, S0 + 3 * J, S0 + 30 * J)], S0 + 9 * J + 1); dit(c && c.rendre === Math.round(999 * 20 / 30) + Math.round(900 * 20 / 27), 'M2 une montée d’offre : chaque facture sur SA période', c); }
  dit(R.calculRestant([facture('in_1', 1999, S0, S0 + 30 * J, { currency: 'usd' })], S0 + J) === null && R.calculRestant([{ ...facture('in_1', 1999, S0, S0 + 30 * J), lines: null }], S0 + J) === null && R.calculRestant([], S0) === null && R.calculRestant([facture('in_1', 1999, S0, S0 + 30 * J), facture('in_2', 9999, S0 + J, S0 + 366 * J)], S0 + 2 * J) === null, 'M3 autre monnaie, période illisible, passage à l’année ⇒ aucun montant deviné');

  // ── LES DEUX ÉTAPES ET L'ACCUSÉ
  dit(V.etapeRetractation({ ok: true, possible: true }, false) === 'demande' && V.etapeRetractation({ ok: true, possible: true }, true) === 'confirmation' && !V.peutContinuer('Camille', false) && !V.peutContinuer(' ', true) && V.peutContinuer('Camille', true), 'E1 deux étapes ; rien de coché d’avance');
  { const m = monde(); const a = await aller(m, { ...oui, consommateur: false }), b = await aller(m, { ...oui, nom: ' ' }), s = await aller(m, oui, null); dit(a.code === 409 && a.corps.raison === 'professionnel' && b.code === 400 && s.code === 401 && !m.lignes.size && !m.stripe.some((x) => x.meth !== 'GET'), 'E2 professionnel, sans nom, sans session ⇒ rien', { a, b, s }); }
  { const m = monde(); const r = await aller(m, oui); const d = [...m.lignes.values()][0]; const del = m.stripe.find((x) => x.meth === 'DELETE');
    dit(r.code === 200 && d.demandes[0].at === new Date(m.t).toISOString() && d.demandes[0].nom === 'Camille Exemple' && r.corps.demande.at === d.demandes[0].at, 'E3 rangée au serveur, à l’heure du serveur', r.corps);
    dit(del && del.p.prorate === 'false' && del.p.invoice_now === 'false' && m.statut.statut === 'canceled' && !rembs(m).length, 'E4 l’abonnement est arrêté chez Stripe SANS prorata ni remboursement automatique', m.stripe);
    dit(m.mails.length === 1 && r.corps.demande.accuse === true && m.alertes.length === 1, 'E5 un accusé au client, une alerte à Julien');
    const r2 = await aller(m, oui); const g = await aller(m); dit(m.mails.length === 1 && m.stripe.filter((x) => x.meth === 'DELETE').length === 1 && r2.corps.demande.at === d.demandes[0].at && g.corps.raison === 'deja', 'E6 deux touchers ⇒ une seule demande');
    const mail = CY.mailCycle('retractation', { recap: D.recapDemande(d.demandes[0], 'fr'), lien: 'https://vrm.center/', langue: 'fr' }); const t = mail ? mail.texte : '';
    dit(/Camille Exemple/.test(t) && /4 mars 2027/.test(t) && /11:30/.test(t) && /17,32/.test(t) && /accusé de réception/.test(t), 'E7 l’accusé porte le contenu, la date ET l’heure (Paris), le montant', t.slice(0, 600));
    dit(['en', 'es', 'it', 'de'].every((l) => { const x = CY.mailCycle('retractation', { recap: D.recapDemande(d.demandes[0], l), lien: 'https://vrm.center/', langue: l }); return x && !/\{\w+\}|rétractation/.test(x.texte) && /L221-25/.test(x.texte); }), 'E8 l’accusé dans les 5 langues'); }
  { const m = monde(); m.arretKO = true; m.mailKO = true; const r = await aller(m, oui); m.arretKO = false; m.mailKO = false; const avant = r.corps.demande; m.t += J; const c = await R.reprendreRetractations(m.deps); const d = [...m.lignes.values()][0].demandes[0];
    dit(r.code === 200 && avant.accuse === false && c.repris === 1 && d.arret && d.accuse.issue === 'envoye' && d.at === avant.at && (await R.reprendreRetractations(m.deps)).repris === 0 && !rembs(m).length, 'E9 Stripe ou la boîte en panne : la demande tient, le matin suivant reprend, une fois, sans rien rembourser', { avant, d }); }
  { const m = monde(); m.stripeMuet = true; const r = await aller(m, oui); dit(r.code === 200 && r.corps.demande.calcul === null && m.lignes.size === 1, 'E10 Stripe muet ⇒ le droit n’est pas perdu : demande rangée, montant à calculer', r); }
  { const m = monde(); m.baseKO = true; const r = await aller(m, oui); dit(r.code === 503 && !m.stripe.some((x) => x.meth !== 'GET'), 'E11 base muette ⇒ 503, rien d’arrêté'); }

  // ── LE REMBOURSEMENT : JULIEN SEUL
  { const m = monde(); await aller(m, oui); const id = [...m.lignes.values()][0].demandes[0].id; const c = { action: 'rembourser', client: A, id, montant: 1732 };
    const pasLui = await aller(m, c), liste0 = await aller(m, null, A, { vue: 'toutes' }), faux = await aller(m, { ...c, montant: 1999 }, P); const n0 = rembs(m).length;
    const liste = await aller(m, null, P, { vue: 'toutes' }); const ok = await aller(m, c, P), bis = await aller(m, c, P);
    dit(pasLui.code === 403 && liste0.code === 403 && faux.code === 409 && n0 === 0, 'R1 un autre compte, ou un autre montant que celui vu ⇒ refusé, rien rendu', { pasLui, faux });
    dit(ok.code === 200 && rembs(m).length === 1 && rembs(m)[0].p.amount === 1732 && rembs(m)[0].p.payment_intent === 'pi_in_1' && bis.corps.deja === true && liste.corps.demandes[0].avant === '2027-03-18', 'R2 son toucher ⇒ UN remboursement, des jours restants seulement ; deux touchers n’en font pas deux', { r: rembs(m), liste: liste.corps }); }
  { const m = monde(); await aller(m, oui); const id = [...m.lignes.values()][0].demandes[0].id; m.rembKO = true; const r = await aller(m, { action: 'rembourser', client: A, id, montant: 1732 }, P); dit(r.code === 502 && [...m.lignes.values()][0].demandes[0].rendu === null, 'R3 Stripe refuse ⇒ jamais « rendu »'); }

  // ── LA RÈGLE DE JULIEN RESTE ENTIÈRE
  const lire = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
  const compte = lire('api/compte.js'), portail = lire('api/_lib/changement-offre.js'), res = compte.slice(compte.indexOf('async function resilier('), compte.indexOf('async function resilier(') + 3500);
  dit(/cancel_at_period_end: reprendre \? 'false' : 'true'/.test(res) && !/refund|DELETE|prorat/i.test(res) && /subscription_cancel: \{ enabled: true, mode: 'at_period_end', proration_behavior: 'none' \}/.test(portail), 'J1 résilier (VRM et portail Stripe) : fin de la période payée, aucun remboursement');
  { const src = ['api/compte.js', ...fs.readdirSync(path.join(racine, 'api/_lib')).filter((f) => f.endsWith('.js')).map((f) => 'api/_lib/' + f)].filter((f) => /'POST', 'refunds'/.test(lire(f))); dit(JSON.stringify(src) === JSON.stringify(['api/compte.js', 'api/_lib/retractation.js']) && (compte.match(/'POST', 'refunds'/g) || []).length === 1, 'J2 deux endroits seulement rendent de l’argent : le refus de pays, et le toucher de Julien', src); }
  dit(['', 'en/', 'es/', 'it/', 'de/'].every((l) => { const h = lire(`public/legal/${l}cgv.html`); const p = (/<p id="retractation-14-jours">[\s\S]*?<\/p>/.exec(h) || [''])[0]; return /L221-21/.test(p) && /D221-5/.test(p) && /L221-25/.test(p) && /id="sans-remboursement"/.test(h); }) && /Renoncer au contrat ici/.test(lire('public/legal/retractation.html')), 'J3 CGV (5 langues) et formulaire disent où renoncer, et gardent « ensuite : sans remboursement »');
  { const fr = lire('src/i18n/langues/fr/retractation.js'); dit(/"retr\.ligne": "Renoncer au contrat ici"/.test(fr) && /"retr\.confirmer": "Confirmer la rétractation"/.test(fr) && !/rembours/i.test(fr.replace(/^\/\/.*$/gm, '')), 'J4 les mots de la loi sur les deux boutons ; jamais présenté comme un remboursement'); }
  return L;
}
const MUT = {
  'délai sans fin': ["return limite && jourParis(maintenant) <= limite ?", 'return limite ?'],
  'week-end oublié': ["if (s !== 0 && s !== 6 && !estFerie(j)) break;", 'break;'],
  'remboursement automatique': ["invoice_now: 'false', prorate: 'false'", "invoice_now: 'true', prorate: 'true'"],
  'tout rendu': ['rendre: Math.round(f.amount_paid * restants / total)', 'rendre: f.amount_paid'],
  'un professionnel aussi': ['if (!corps || corps.consommateur !== true)', 'if (false)'],
  'n’importe qui rembourse': ["if (!acc.proprietaire) return rep(403", 'if (false) return rep(403'],
  'rendu deux fois': ['if (d.rendu) return rep(200', 'if (false) return rep(200'],
  'montant pas revérifié': ['if (corps.montant !== d.calcul.rendre)', 'if (false)'],
  'dit rendu quand Stripe refuse': ['if (!r || !r.ok || !r.data || !r.data.id)', 'if (false)'],
};
(async () => {
  let L; try { L = await jouer(RACINE); } catch (e) { L = [{ ok: false, nom: 'le banc a cassé', d: String(e && e.stack || e) }]; }
  for (const x of L) console.log((x.ok ? '✓ ' : '✗ ') + x.nom + (x.ok ? '' : '  ' + JSON.stringify(x.d === undefined ? '' : x.d).slice(0, 900)));
  let ko = L.filter((x) => !x.ok).length;
  if (process.argv.includes('--mutation')) {
    const src = fs.readFileSync(path.join(RACINE, 'api/_lib/retractation.js'), 'utf8');
    for (const [n, [a, b]] of Object.entries(MUT)) {
      if (src.split(a).length !== 2) { console.log('✗ mutation introuvable : ' + n); ko++; continue; }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rt-')); fs.mkdirSync(path.join(dir, 'api')); fs.cpSync(path.join(RACINE, 'api/_lib'), path.join(dir, 'api/_lib'), { recursive: true });
      for (const f of ['src', 'node_modules', 'public', 'package.json', 'api/compte.js']) fs.symlinkSync(path.join(RACINE, f), path.join(dir, f));
      fs.writeFileSync(path.join(dir, 'api/_lib/retractation.js'), src.replace(a, () => b));
      let R; try { R = await jouer(dir); } catch (_) { R = [{ ok: false }]; } fs.rmSync(dir, { recursive: true, force: true });
      const rouge = R.some((x) => !x.ok); console.log((rouge ? '✓ rouge : ' : '✗ RESTE VERT : ') + n); if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-retractation-en-ligne : ${ko} rouge(s)` : `✅ audit-retractation-en-ligne : ${L.length} contrôles`); process.exit(ko ? 1 : 0);
})();
