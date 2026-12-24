#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
// AUDIT : UN COMPTE VINTED = UN COMPTE VRM, À LA PORTE DES GESTES (23 déc. 2026, lot accueil-parcours)
//   node scripts/audit-compte-vinted-unique.cjs            (les contrôles)
//   node scripts/audit-compte-vinted-unique.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
//   AUDIT_RACINE=<arbre> node scripts/audit-compte-vinted-unique.cjs   (juger un autre arbre, p. ex. origin/main)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « si ce compte Vinted est connecté sur VRM, il ne peut pas être utilisé par un autre compte VRM. En gros,
// quelqu'un ne peut pas créer plein de comptes à la suite pour utiliser tous les abonnements gratuits. »
// Exécute le VRAI api/_lib/offres-serveur.js (`decisionServeur`, la porte `mode=permis`) sur une fausse base à la forme
// PostgREST (aucune donnée réelle, dépôt PUBLIC) :
//   U1 un geste pour le compte Vinted d'un AUTRE compte VRM est refusé (`compte-autre`), Gratuit ou Tout VRM, Kops compris ;
//      le vrai propriétaire passe ;
//   U2 les quotas du Gratuit suivent le compte Vinted : 5 republications chez A, puis le compte délié et relié chez B ⇒ la
//      6e est refusée chez B ; le refus ne coûte rien à B ; une vérification voit le plus haut compteur ;
//   U3 un essai sans carte commencé par B ne vaut pas pour un compte Vinted dont l'essai a déjà été pris par A : Kops
//      refusé, la republication décomptée (Gratuit) ; pour un compte Vinted neuf, l'essai vaut ;
//   U4 « pas su » (registre des comptes muet) : refusé quand l'abonnement est obligatoire ; avant, rien ne change.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const MUTATIONS = [
  ['compte d’un autre accepté', "    if (verdictCompteVinted(owner, chez) === 'autre') return { ok: false, status: 403, plan: p.plan, raison: 'compte-autre', message: PHRASES.compteAutre };", ''],
  // (24 déc.) La règle elle-même (partagée avec les captures de Kops, api/_lib/tiers-comptes.js) réaffaiblie.
  ['la règle dit toujours « libre »', "export const verdictCompteVinted = (owner, chez) => (chez === undefined ? undefined : (chez && chez !== String(owner) ? 'autre' : 'libre'));", "export const verdictCompteVinted = (owner, chez) => (chez === undefined ? undefined : 'libre');"],
  ['quota du compte Vinted jamais pris', '  const nV = ownerV ? await prendreQuota(ownerV, d.quota, maintenant, cleOk) : 0;', '  const nV = 0;'],
  ['vérification sans le compteur Vinted', '    const lu = luO === null || luV === null ? null : Math.max(luO, luV);', '    const lu = luO;'],
  ['essai déjà pris ailleurs ignoré', '        if (ailleurs === true) { planGeste = horsEssai; regle = regleVentes({ plan: horsEssai }); }', ''],
  ['registre muet ⇒ permis', "    if (chez === undefined && acc.obligatoire === true && sorte !== 'bordereau') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };", ''],
];
if (process.argv.includes('--prouve')) {
  const F = 'api/_lib/offres-serveur.js';
  const copier = (dest) => { fs.cpSync(path.join(RACINE_DEPOT, 'api'), path.join(dest, 'api'), { recursive: true }); fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json')); };
  const lancer = (dest) => { try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: dest }, stdio: 'pipe', timeout: 60000 }); return 0; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.startsWith('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'cvu-')); copier(temoin);
  const t = lancer(temoin); console.log((t === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte'); fs.rmSync(temoin, { recursive: true, force: true });
  let n = 0;
  for (const [nom, avant, apres] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'cvu-mut-')); copier(dest);
    const f = path.join(dest, F), src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    const r = lancer(dest);
    if (r !== 0) { n++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)\n      ${r[0] || ''}`); } else console.log(`❌ mutation « ${nom} » : l'audit reste VERT`);
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`\n${n}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t === 0 && n === MUTATIONS.length ? 0 : 1);
}

// ── Le monde INVENTÉ ─────────────────────────────────────────────────────────
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc_cvu';
process.env.SUPABASE_URL = 'https://banc.supabase.test';
const id = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
const A = id(11), B = id(12);
const V = '7001', W = '7002';
let base;
const remise = () => { base = { vinted: { [V]: A }, abonnements: {}, essais: {}, quotas: {}, cles: new Set(), places: {}, essaisGratuits: {}, pannes: {} }; };
const rep = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
const corps = (o) => { try { return JSON.parse(String(o.body || '')); } catch (_) { return {}; } };
global.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url));
  const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
  if (u.includes('/rest/v1/abonnements')) return rep(owner && base.abonnements[owner] ? [base.abonnements[owner]] : []);
  if (u.includes('/rest/v1/essais_sans_carte')) return rep(owner && base.essais[owner] ? [base.essais[owner]] : []);
  if (u.includes('/rest/v1/vinted_accounts')) {
    if (base.pannes.vinted) return rep('<html>522</html>', 522);
    const v = (/vinted_user_id=eq\.(\d+)/.exec(u) || [])[1];
    if (v) return rep(base.vinted[v] ? [{ owner: base.vinted[v] }] : []);
    return rep(Object.entries(base.vinted).filter(([, ow]) => ow === owner).map(([k]) => ({ vinted_user_id: k })));
  }
  if (u.includes('/rest/v1/essais_gratuits')) {
    const c = (/cle=eq\.([^&]+)/.exec(u) || [])[1];
    return rep(c && base.essaisGratuits[c] ? [{ owner: base.essaisGratuits[c] }] : []);
  }
  if (u.includes('/rest/v1/rpc/vrm_quota_prendre')) {
    const c = corps(o); const k = `${c.p_owner}|${c.p_action}|${c.p_periode}`; const n = base.quotas[k] || 0;
    if (c.p_cle && base.cles.has(`${k}|${c.p_cle}`)) return rep(n);
    if (n >= c.p_plafond) return rep(-1);
    base.quotas[k] = n + 1; if (c.p_cle) base.cles.add(`${k}|${c.p_cle}`);
    return rep(n + 1);
  }
  if (u.includes('/rest/v1/quotas_gratuits')) return rep(Object.entries(base.quotas).filter(([k]) => k.startsWith(owner + '|')).map(([k, n]) => { const [, action, periode] = k.split('|'); return { action, periode, n }; }));
  if (u.includes('/rest/v1/rpc/vrm_compte_offre_prendre')) {
    const c = corps(o); const l = (base.places[`${c.p_owner}|${c.p_plateforme}`] = base.places[`${c.p_owner}|${c.p_plateforme}`] || []);
    const i = l.indexOf(String(c.p_compte)); if (i >= 0) return rep(i + 1 <= c.p_plafond ? i + 1 : -1);
    if (l.length >= c.p_plafond) return rep(-1); l.push(String(c.p_compte)); return rep(l.length);
  }
  if (u.includes('/rest/v1/comptes_offre')) return rep([]);
  return rep([], 404);
};

(async () => {
  const m = await import(path.join(RACINE, 'api', '_lib', 'offres-serveur.js'));
  const OBL = { obligatoire: true, proprietaire: false }, LIBRE = { obligatoire: false, proprietaire: false };
  const geste = (owner, sorte, compte, x = {}) => m.decisionServeur(owner, x.acc || OBL, sorte, 'vinted', { cle: x.cle || null, compte, verifier: !!x.verifier });
  const actif = () => ({ statut: 'active', fin_periode: new Date(Date.now() + 20 * 86400e3).toISOString(), plan: 'pro' });

  await essaie('U1', async () => {
    remise();
    const b = await geste(B, 'republier', V, { cle: 'r1' });
    dit(b.ok === false && b.raison === 'compte-autre', 'U1 Gratuit : republier le compte Vinted d’un autre compte VRM ⇒ refusé', b);
    base.abonnements[B] = actif();
    const k = await geste(B, 'kops', V);
    dit(k.ok === false && k.raison === 'compte-autre', 'U1 Tout VRM : Kops branché au compte Vinted d’un autre ⇒ refusé', k);
    const f = await geste(B, 'favori', V, { cle: 'f1' });
    dit(f.ok === false && f.raison === 'compte-autre', 'U1 Tout VRM : message aux favoris pour le compte d’un autre ⇒ refusé', f);
    const a = await geste(A, 'republier', V, { cle: 'r1' });
    dit(a.ok === true, 'U1 le vrai propriétaire passe', a);
  });

  await essaie('U2', async () => {
    remise();
    for (let i = 1; i <= 5; i++) await geste(A, 'republier', V, { cle: 'a' + i });
    const sixA = await geste(A, 'republier', V, { cle: 'a6' });
    dit(sixA.ok === false && sixA.raison === 'quota', 'U2 la 6e republication du mois chez A est refusée', sixA);
    base.vinted[V] = B;   // délié chez A, relié chez B
    const chezB = await geste(B, 'republier', V, { cle: 'b1' });
    dit(chezB.ok === false && chezB.raison === 'quota', 'U2 relié chez un nouveau compte VRM : le mois NE repart PAS à zéro', chezB);
    const ver = await geste(B, 'republier', V, { verifier: true });
    dit(ver.ok === false && ver.raison === 'quota', 'U2 une vérification voit le compteur du compte Vinted', ver);
    const qB = await m.quotasDe(B, 'gratuit');
    dit(qB && qB.republication && qB.republication.utilise === 0, 'U2 le refus ne coûte rien au compteur du compte VRM de B', qB && qB.republication);
  });

  await essaie('U3', async () => {
    remise();
    base.essaisGratuits['vinted:' + V] = A;                       // l'essai de V a été pris chez A
    base.vinted[V] = B; base.vinted[W] = B;                       // V délié de A, relié chez B (nouvelle adresse)
    const d = new Date();
    base.essais[B] = { plan: 'pro', plateforme: null, debut: new Date(d - 3600e3).toISOString(), fin: new Date(+d + 2 * 86400e3).toISOString() };
    const k = await geste(B, 'kops', V);
    dit(k.ok === false && k.raison !== 'compte-autre', 'U3 essai de B, compte Vinted déjà essayé chez A : Kops refusé (hors essai)', k);
    const r = await geste(B, 'republier', V, { cle: 'x1' });
    dit(r.ok === true && r.action === 'republication', 'U3 … et la republication est décomptée comme au Gratuit', r);
    const kw = await geste(B, 'kops', W);
    dit(kw.ok === true, 'U3 pour un compte Vinted neuf, l’essai de B vaut (Kops passe)', kw);
  });

  await essaie('U4', async () => {
    remise(); base.pannes.vinted = true;
    const o = await geste(A, 'republier', V, { cle: 'p1' });
    dit(o.ok === false && o.raison === 'pas-su', 'U4 registre muet, abonnement obligatoire ⇒ refusé (pas su)', o);
    const l = await geste(A, 'republier', V, { cle: 'p1', acc: LIBRE });
    dit(l.ok === true, 'U4 registre muet, paiements pas ouverts ⇒ rien ne change', l);
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
