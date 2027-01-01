#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
// AUDIT : L'ABONNÉ EXTENSION (9,99) QUI ESSAIE TOUT VRM (19,99) 3 JOURS (23 déc. 2026, lot accueil-parcours)
//   node scripts/audit-essai-abonne.cjs            (les contrôles)
//   node scripts/audit-essai-abonne.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
//   AUDIT_RACINE=<arbre> node scripts/audit-essai-abonne.cjs   (juger un autre arbre, p. ex. origin/main)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « une personne qui a l'abonnement à 9,99 qui veut passer les 3 jours d'essai gratuit sur l'abonnement
// à 20 €, comment ça se passe s'il veut revenir après ? » Exécute le VRAI serveur (plan-regle.js `planEffectif`,
// offres-serveur.js `routeEssaiSansCarte`) sur une fausse base (aucune donnée réelle, dépôt PUBLIC) :
//   E1 l'abonné Extension en règle a droit à l'essai de Tout VRM (route 200, une ligne `essais_sans_carte` écrite) ;
//      déjà eu un essai (ce compte VRM, cette adresse ou ce compte Vinted) ⇒ refusé ; abonné Tout VRM, en essai Stripe ou
//      impayé ⇒ « déjà abonné » ;
//   E2 pendant l'essai : plan effectif = Tout VRM ; aucun appel à Stripe (rien n'est prélevé, son abonnement ne bouge pas) ;
//   E3 l'essai fini : retour SEUL à l'Extension (le plan de son abonnement), jamais au Gratuit ;
//   E4 l'essai ne monte JAMAIS un autre abonnement (Tout VRM payé reste Tout VRM ; impayé reste son plan) ;
//   E5 « Illimité » (24,99 / 25 €) : aucun essai (route 400).
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const MUTATIONS = [
  ['api/_lib/plan-regle.js', 'essai ignoré pour l’abonné Extension', "    if (String(statut) === 'active' && pa === PLAN_EXTENSION && essaiEnCours(essai, maintenant)) return essai.plan;", ''],
  ['api/_lib/plan-regle.js', 'essai qui monte n’importe quel abonnement', "    if (String(statut) === 'active' && pa === PLAN_EXTENSION && essaiEnCours(essai, maintenant)) return essai.plan;", '    if (essaiEnCours(essai, maintenant)) return essai.plan;'],
  ['api/_lib/offres-serveur.js', 'abonné Extension refusé', "  const abonneExtension = !!ligne && String(ligne.statut || '') === 'active' && ligne.plan === PLAN_EXTENSION;", '  const abonneExtension = false;'],
  ['api/_lib/offres-serveur.js', 'tout abonné accepté', "  const abonneExtension = !!ligne && String(ligne.statut || '') === 'active' && ligne.plan === PLAN_EXTENSION;", '  const abonneExtension = !!ligne;'],
];
if (process.argv.includes('--prouve')) {
  const copier = (dest) => { fs.cpSync(path.join(RACINE_DEPOT, 'api'), path.join(dest, 'api'), { recursive: true }); fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json')); };
  const lancer = (dest) => { try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: dest }, stdio: 'pipe', timeout: 60000 }); return 0; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.startsWith('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'eab-')); copier(temoin);
  const t = lancer(temoin); console.log((t === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte'); fs.rmSync(temoin, { recursive: true, force: true });
  let n = 0;
  for (const [F, nom, avant, apres] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'eab-mut-')); copier(dest);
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

process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc_eab';
process.env.SUPABASE_URL = 'https://banc.supabase.test';
const U = '00000021-0000-4000-8000-000000000000';
const JOUR = 86400000;
let essais = [], appelsStripe = 0, ecrits = 0;
global.fetch = async (url, o = {}) => {
  const u = String(url);
  const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps, text: async () => JSON.stringify(corps) });
  if (/stripe\.com/.test(u)) { appelsStripe++; return rep(500, {}); }
  if (u.includes('/rest/v1/essais_sans_carte')) {
    if ((o.method || 'GET') === 'POST') { ecrits++; const b = JSON.parse(o.body)[0]; essais.push(b); return rep(201, null); }
    return rep(200, essais.slice(0, 1));
  }
  return rep(404, null);
};

(async () => {
  const pr = await import(path.join(RACINE, 'api/_lib/plan-regle.js'));
  const os_ = await import(path.join(RACINE, 'api/_lib/offres-serveur.js'));
  const { planEffectif } = pr;
  const route = async ({ ligne, plan = 'pro', utilise = false }) => {
    let code = 0, corps = null;
    const res = { status(c) { code = c; return this; }, json(j) { corps = j; return this; }, setHeader() {}, end() {} };
    await os_.routeEssaiSansCarte({ method: 'POST', headers: {} }, res, { plan, ...(plan === 'pro' || plan === 'extension' ? { plateforme: 'vinted' } : {}) }, {   // (24 déc.) eBay ouvert : le site choisi part avec l'essai
      utilisateurDe: async () => ({ id: U, email: 'banc@exemple.test', emailConfirme: true }),
      accesDe: async () => ({ proprietaire: false, obligatoire: true }), ligneDe: async () => ligne,
      lireVintedIds: async () => ['7001'], essaiDejaUtilise: async () => utilise, enregistrerEssai: async () => true,
    });
    return { code, corps };
  };
  const ext = { statut: 'active', plan: 'extension' };

  await essaie('E1', async () => {
    essais = []; ecrits = 0; appelsStripe = 0;
    const r = await route({ ligne: ext });
    dit(r.code === 200 && r.corps && r.corps.ok === true, 'E1 abonné Extension en règle : l’essai de Tout VRM commence', r);
    dit(ecrits === 1 && essais[0] && essais[0].plan === 'pro', 'E1 une ligne d’essai rangée (plan Tout VRM)', essais);
    const r2 = await route({ ligne: ext });
    dit(r2.code === 409 && r2.corps.raison === 'essai-utilise', 'E1 un 2e essai sur ce compte VRM : refusé', r2);
    essais = [];
    const r3 = await route({ ligne: ext, utilise: true });
    dit(r3.code === 409 && r3.corps.raison === 'essai-utilise', 'E1 essai déjà pris par cette adresse ou ce compte Vinted : refusé', r3);
    for (const l of [{ statut: 'active', plan: 'pro' }, { statut: 'trialing', plan: 'extension' }, { statut: 'past_due', plan: 'extension' }]) {
      essais = [];
      const r4 = await route({ ligne: l });
      dit(r4.code === 409 && r4.corps.raison === 'deja', `E1 abonnement ${l.statut}/${l.plan} : « déjà abonné »`, r4);
    }
  });

  const t0 = Date.parse('2026-12-23T10:00:00Z');
  const essai = { plan: 'pro', debut: new Date(t0).toISOString(), fin: new Date(t0 + 3 * JOUR).toISOString() };
  await essaie('E2-E4', async () => {
    const pendant = planEffectif({ obligatoire: true, statut: 'active', planAbonnement: 'extension', essai, maintenant: t0 + JOUR });
    dit(pendant === 'pro', 'E2 pendant l’essai : droits Tout VRM', pendant);
    dit(appelsStripe === 0, 'E2 aucun appel à Stripe pour commencer l’essai (rien prélevé, abonnement inchangé)', appelsStripe);
    const apres = planEffectif({ obligatoire: true, statut: 'active', planAbonnement: 'extension', essai, maintenant: t0 + 3 * JOUR + 1 });
    dit(apres === 'extension', 'E3 essai fini : retour seul à l’Extension (jamais au Gratuit)', apres);
    const pro = planEffectif({ obligatoire: true, statut: 'active', planAbonnement: 'pro', essai, maintenant: t0 + JOUR });
    dit(pro === 'pro', 'E4 abonné Tout VRM : reste Tout VRM', pro);
    const imp = planEffectif({ obligatoire: true, statut: 'past_due', planAbonnement: 'extension', essai, maintenant: t0 + JOUR });
    dit(imp === 'extension', 'E4 impayé : l’essai ne monte pas l’abonnement', imp);
    const ill = planEffectif({ obligatoire: true, statut: 'active', planAbonnement: 'illimite', essai, maintenant: t0 + JOUR });
    dit(ill === 'illimite', 'E4 abonné Illimité : jamais descendu par un essai', ill);
  });

  await essaie('E5', async () => {
    essais = [];
    const r = await route({ ligne: null, plan: 'illimite' });
    // (23 déc., train 7) Tant que 24,99 € n'est pas ouvert aux clients, la route le refuse d'abord « bientot » (409) : aucun essai non plus.
    // (24 déc., Julien : « Toutes les offres ») 24,99 € a SON essai dès qu'eBay est ouvert (essai-toutes-offres + ebay-ouvert) ; fermé, aucun.
    const PO = await import('file://' + path.join(RACINE, 'api', '_lib', 'plateformes-ouvertes.js'));
    const ouvert = (PO.PLATEFORMES_POUR_TOUS || []).includes('ebay');
    if (ouvert) dit(r.code === 200 && r.corps && r.corps.ok === true && r.corps.essaiServeur && r.corps.essaiServeur.plan === 'illimite', 'E5 24,99 € (eBay ouvert) : son essai de 3 jours commence', r);
    else dit(((r.code === 400 && r.corps.raison === 'plan') || (r.code === 409 && r.corps.raison === 'bientot')) && essais.length === 0, 'E5 « Illimité » (eBay fermé) : aucun essai', r);
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
