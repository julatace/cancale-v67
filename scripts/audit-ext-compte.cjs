#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-ext-compte — SON ABONNEMENT ET SES COMPTES DANS LE PANNEAU (5.800.0, `abonnementpanneau`, `comptespanneau`)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien (24 déc.) : « est-ce qu'on peut tout faire depuis l'extension : payer, résilier, changer son abonnement ? » ;
//  « on doit vraiment pouvoir tout faire depuis l'extension : gérer ses comptes, voir les comptes Vinted ».
//  Exécute le VRAI background.js (scripts/_fond-vm.cjs) et lit le vrai panneau :
//   A. résilier : sans SA confirmation rien ne part ; avec elle, POST mode=resilier au nom de SA session ; la date est
//      celle du serveur ; refus du serveur ⇒ son message, rien dit fait ; l'offre est relue après ;
//   B. reprendre : POST mode=reprendre ;
//   C. factures : GET mode=factures ; un lien hors Stripe n'est jamais rendu ; une lecture ratée ⇒ `null` (pas su), jamais
//      une liste vide ; la carte lue ;
//   D. le panneau : la confirmation dit « aucun remboursement » et la fin de période ; l'offre du dessous et le mode vacances
//      y sont ; les comptes : la place lue du serveur, aucun compte d'un site où l'extension ne va pas ; textes en 5 langues.
//  --prouve : chaque garde affaiblie dans une copie de l'extension ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const EXT0 = path.join(R, 'vinted-sync-extension');
const EXT = (() => { const i = process.argv.indexOf('--ext'); return i > 0 ? path.resolve(process.argv[i + 1]) : EXT0; })();
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');

const MUTATIONS = {
  'resilier-sans-confirme': ['background.js', "  if (quoi === 'resilier' && msg.confirme !== true) return { ok: false, code: 'confirme' };\n", ''],
  'facture-lien-libre': ['background.js', "  const lien = (u) => (typeof u === 'string' && RE_LIEN_FACTURE.test(u) ? u : null);", "  const lien = (u) => (typeof u === 'string' ? u : null);"],
  'factures-pas-su-vide': ['background.js', "return { ok: true, factures: null, carte: null };   // pas su ≠ aucune", "return { ok: true, factures: [], carte: null };"],
  'resilier-dit-fait': ['background.js', "  if (!r.ok || !r.j || r.j.ok !== true) return { ok: false, code: (r.j && r.j.erreur) || r.code || 'serveur', message: message(r) };\n  await oublierOffrePanneau();", "  await oublierOffrePanneau();"],
  'pas-de-remboursement-tu': ['vrm-ui.js', "Aucun autre prélèvement, aucun remboursement. Tes données restent. Tu peux", "Aucun autre prélèvement. Tes données restent. Tu peux"],
  'place-devinee': ['vrm-badge.js', "    if (l === null) return { k: 'passu', t: '— ' + TU('cp8_passu') };\n", "    if (l === null) return { k: 'offre', t: TU('cp8_dans_offre') };\n"],
  'comptes-tous-sites': ['vrm-badge.js', "    const autres = of8Cpt.filter((c) => c && (c.site === 'vestiaire' || c.site === 'leboncoin'));", "    const autres = of8Cpt.filter((c) => c && c.site !== 'vinted');"],
};
if (process.argv.includes('--prouve')) {
  const dir0 = fs.mkdtempSync(path.join(os.tmpdir(), 'extcompte-'));
  let rouges = 0, n = 0;
  for (const [nom, [fichier, a, b]] of Object.entries(MUTATIONS)) {
    n++;
    const src = fs.readFileSync(path.join(EXT0, fichier), 'utf8');
    if (!src.includes(a)) { console.log(`❌ ${nom} : motif introuvable dans ${fichier}`); continue; }
    const dir = path.join(dir0, nom); fs.mkdirSync(dir);
    for (const f of fs.readdirSync(EXT0)) if (f !== fichier) fs.symlinkSync(path.join(EXT0, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, fichier), src.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--ext', dir], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}${rouge ? '  — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 140) : ''}`);
  }
  fs.rmSync(dir0, { recursive: true, force: true });
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const { faireFond } = require('./_fond-vm.cjs');
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
function abonnement(etat) {
  return { ok: true, plan: etat.plan, actif: true, statut: 'active', peutGerer: true, proprietaire: false, configure: true, mentionsCompletes: true, prixConforme: true,
    finPeriode: etat.finPeriode || null, annuleFinPeriode: !!etat.annule, droits: { plateformes: ['vinted'] }, limites: {},
    offres: { extension: { ouvert: true, texte: '9,99 € / mois', annuel: { ouvert: false } }, pro: { ouvert: true, texte: '19,99 € / mois', annuel: { ouvert: false } }, illimite: { ouvert: false } } };
}
function fauxVrm(etat) {
  return async (e) => {
    if (e.mode === 'abonnement') return { status: 200, body: abonnement(etat) };
    if (e.mode === 'resilier') { if (etat.refus) return { status: 502, body: { erreur: 'stripe', message: 'Stripe n’a pas pu enregistrer ton choix.' } }; etat.annule = true; return { status: 200, body: { ok: true, annuleFinPeriode: true, finPeriode: '2027-01-24T10:00:00.000Z' } }; }
    if (e.mode === 'reprendre') { etat.annule = false; return { status: 200, body: { ok: true, annuleFinPeriode: false, finPeriode: '2027-01-24T10:00:00.000Z' } }; }
    if (e.mode === 'factures') {
      if (etat.facturesKo) return { status: 502, body: { erreur: 'stripe' } };
      return { status: 200, body: { ok: true, carte: { marque: 'visa', fin: '4242', mois: 12, annee: 2027 }, factures: [
        { id: 'in_1', numero: 'VRM-0001', date: '2026-12-01T10:00:00.000Z', montant: 9.99, devise: 'eur', statut: 'paid', pdf: 'https://pay.stripe.com/invoice/acct_1/test_1/pdf', page: 'https://invoice.stripe.com/i/acct_1/test_1' },
        { id: 'in_2', numero: 'VRM-0002', date: '2026-11-01T10:00:00.000Z', montant: 9.99, devise: 'eur', statut: 'open', pdf: 'https://pirate.example/x.pdf', page: 'javascript:alert(1)' } ] } };
    }
    if (e.mode === 'permis') return { status: 200, body: { ok: true, plan: etat.plan } };
    return null;
  };
}

(async () => {
  const src = path.join(EXT, 'background.js');
  // ── A. RÉSILIER ──
  {
    const etat = { plan: 'pro', finPeriode: '2027-01-24T10:00:00.000Z' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) });
    let r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'resilier' }, ONGLET);
    dit(r && r.ok === false && r.code === 'confirme' && !f.j.vrmApi.some((x) => x.mode === 'resilier'), 'A1 sans SA confirmation : rien ne part', JSON.stringify(r));
    r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'resilier', confirme: true }, ONGLET);
    const appel = f.j.vrmApi.find((x) => x.mode === 'resilier');
    dit(r && r.ok === true && r.annuleFinPeriode === true && r.finPeriode === '2027-01-24T10:00:00.000Z' && appel && appel.methode === 'POST' && /^Bearer /.test(String(appel.headers.Authorization || '')),
      'A2 confirmé : POST mode=resilier au nom de SA session, la date de fin est celle du serveur', JSON.stringify({ r, appel: appel && appel.methode }));
    const apres = f.j.vrmApi.slice(f.j.vrmApi.indexOf(appel));
    dit(apres.some((x) => x.mode === 'abonnement' || x.mode === 'permis'), 'A3 après la résiliation, SON offre est relue (le panneau suit le serveur)');
    const etat2 = { plan: 'extension', refus: true };
    const f2 = faireFond({ src, connecte: '111', vrm: fauxVrm(etat2) });
    const r2 = await f2.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'resilier', confirme: true }, ONGLET);
    dit(r2 && r2.ok === false && /Stripe/.test(r2.message || ''), 'A4 refus du serveur : son message, rien n’est dit fait', JSON.stringify(r2));
    const f0 = faireFond({ src, connecte: '111', store: { __sansSession: true }, vrm: fauxVrm(etat) });
    const r0 = await f0.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'resilier', confirme: true }, ONGLET);
    dit(r0 && r0.ok === false && r0.code === 'pas-connecte' && !f0.j.vrmApi.some((x) => x.mode === 'resilier'), 'A5 pas connecté à VRM : aucune requête', JSON.stringify(r0));
  }
  // ── B. REPRENDRE ──
  {
    const etat = { plan: 'extension', annule: true };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'reprendre' }, ONGLET);
    dit(r && r.ok === true && r.annuleFinPeriode === false && f.j.vrmApi.some((x) => x.mode === 'reprendre' && x.methode === 'POST'), 'B1 « Reprendre mon abonnement » : POST mode=reprendre', JSON.stringify(r));
  }
  // ── C. FACTURES ──
  {
    const etat = { plan: 'extension' };
    const f = faireFond({ src, connecte: '111', vrm: fauxVrm(etat) });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'factures' }, ONGLET);
    const l = r && r.factures;
    dit(Array.isArray(l) && l.length === 2 && l[0].pdf && l[0].page && l[0].montant === 9.99 && l[0].statut === 'paid', 'C1 SES factures, lues (GET mode=factures) : montant, statut, liens Stripe', JSON.stringify(r).slice(0, 400));
    dit(Array.isArray(l) && l[1] && l[1].pdf === null && l[1].page === null, 'C2 un lien hors Stripe n’est jamais rendu', JSON.stringify(l && l[1]));
    dit(r && r.carte && r.carte.fin === '4242' && r.carte.mois === 12, 'C3 SA carte (4 derniers chiffres, expiration)', JSON.stringify(r && r.carte));
    const fk = faireFond({ src, connecte: '111', vrm: fauxVrm({ plan: 'extension', facturesKo: true }) });
    const rk = await fk.envoyer({ from: 'vrm-badge', action: 'offresCompte', quoi: 'factures' }, ONGLET);
    dit(rk && rk.ok === true && rk.factures === null, 'C4 lecture ratée ⇒ « pas su » (null), jamais « aucune facture »', JSON.stringify(rk));
  }
  // ── D. LE PANNEAU ──
  {
    const b = lire('vrm-badge.js'), u = lire('vrm-ui.js');
    const cle = (k) => { const m = new RegExp('\\n\\s*' + k + ': \\{ fr: "([^"]*)", en: "([^"]*)", es: "([^"]*)", it: "([^"]*)", de: "([^"]*)" \\}').exec(u); return m ? m.slice(1) : null; };
    const res = cle('ab8_res_desc');
    dit(!!res && /aucun remboursement/.test(res[0]) && /\{d\}/.test(res[0]) && /no refund/.test(res[1]), 'D1 la confirmation dit la date de fin et « aucun remboursement » (5 langues)', JSON.stringify(res));
    dit(/data-of8-res-oui/.test(b) && /data-of8-res-non/.test(b) && /quoi: 'resilier', confirme: true/.test(b), 'D2 « Résilier » ouvre SA confirmation avant tout envoi');
    dit(/data-of8-dessous/.test(b) && /PLANS_DESSOUS8\.includes\(o\.plan\) && ext && ext\.ouvert && ext\.texte/.test(b), 'D3 l’offre du dessous est proposée, seulement si elle est ouverte (prix lu)');
    dit(/data-of8-vacances/.test(b) && !!cle('ab8_pause_note') && /continue/.test(cle('ab8_pause_note')[0]), 'D4 « juste une pause ? » : le mode vacances, en disant que l’abonnement continue');
    dit(/function etatCompte8/.test(b) && /if \(l === null\) return \{ k: 'passu'/.test(b), 'D5 la place d’un compte est lue du serveur ; pas lue ⇒ « — »');
    dit(/c\.site === 'vestiaire' \|\| c\.site === 'leboncoin'/.test(b) && !/cp8_[a-z_]+: \{ fr: "[^"]*eBay/.test(u) && !/ab8_[a-z_]+: \{ fr: "[^"]*eBay/.test(u), 'D6 aucun compte ni texte d’un site où l’extension ne va pas');
    const cles = [...new Set((b.match(/TU\('(?:ab8|cp8)_[a-z_]+'/g) || []).map((x) => x.slice(4, -1)))];
    const manq = cles.filter((k) => !k.endsWith('_')).concat(['ab8_fx_paid', 'ab8_fx_open', 'ab8_fx_void', 'ab8_fx_uncollectible', 'ab8_fx_autre']).filter((k) => !cle(k));
    dit(cles.length > 20 && manq.length === 0, `D7 chaque texte des deux blocs existe en fr, en, es, it, de (${cles.length})`, manq.join(', '));
    dit(!/\bpaires?\b/i.test(cles.map((k) => (cle(k) || [''])[0]).join(' ')), 'D8 on dit « article », jamais « paire »');
  }
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ plantage', e && e.stack); process.exit(1); });
