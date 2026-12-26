#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'IA DE L'EXTENSION SUIT L'OFFRE (22 déc., décision de Julien : « l'offre Extension à 10 € n'a AUCUNE IA,
//  ni Chrome ni en ligne ; l'IA commence à Tout VRM »). Le VRAI background.js (scripts/_fond-vm.cjs), une fausse IA de
//  Chrome TOUJOURS disponible (`LanguageModel`), le serveur répond le plan :
//   O1 Gratuit, Extension, Solo ⇒ `raEtatIA` = « horsoffre » et `raDemanderIA` rend null (l'IA n'est JAMAIS appelée) ;
//   O2 Tout VRM (`pro`) et Illimité ⇒ « disponible », et la réponse de l'IA est lue ;
//   O3 abonnement pas encore exigé (ok sans plan) ⇒ comme avant, l'IA marche ;
//   O4 serveur muet et rien en mémoire ⇒ « offrepassu » (« pas su » ne vaut pas oui), l'IA n'est pas appelée ;
//   O5 le panneau a un texte pour chaque état (vrm-badge.js `RAC_IA`, clés de vrm-ui.js en 5 langues).
//  `--prouve` : chaque mutation (porte retirée, ou « pas su » pris pour oui) doit rendre l'audit ROUGE.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const R = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(R, 'vinted-sync-extension', 'background.js');
const BADGE = path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UI = path.join(R, 'vinted-sync-extension', 'vrm-ui.js');

const MUTATIONS = {
  'sans-porte': [BG, "  if (offre === 'non') return 'horsoffre';\n  if (offre !== 'oui') return 'offrepassu';\n", ''],
  'pas-su-vaut-oui': [BG, "  if (offre !== 'oui') return 'offrepassu';\n", ''],
  'extension-ouverte': [BG, "  if (plan === 'solo') return 'oui';\n  if (pm && pm.ok === true && plan === null) return 'oui';",
    "  if (plan === 'solo' || plan === 'extension') return 'oui';\n  if (pm && pm.ok === true && plan === null) return 'oui';"],
  'solo-bride': [BG, "  if (plan === 'solo') return 'oui';\n", ''],
  // (22 déc. soir) l'IA est comprise à 19,99 € (Tout VRM, `pro`) ET à 24,99 € (`illimite`) : une porte qui ne laisse passer que
  //    « pro » doit rougir (O2).
  // (23 déc., train ext 15) le tour de Chrome lui-même garde la porte : un appel direct hors offre ne parle pas (O6).
  'tour-sans-porte': [BG, "  if ((await iaDansOffre().catch(() => 'pas-su')) !== 'oui') return null;\n  const api = raApiIA();", '  const api = raApiIA();'],
  'illimite-refuse': [BG, "function planTout(plan) { return plan === 'pro' || plan === 'illimite'; }", "function planTout(plan) { return plan === 'pro'; }"],
};

async function juger(mutation) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!mutation) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d))); };
  let src = BG;
  if (mutation) {
    const [f, a, b] = MUTATIONS[mutation]; let s = fs.readFileSync(f, 'utf8');
    if (!s.includes(a)) throw new Error('mutation non applicable : ' + mutation);
    src = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ia-offre-')), 'background.js'); fs.writeFileSync(src, s.replace(a, b));
  }
  const fond = (reponse) => {
    const appels = { n: 0 };
    const LanguageModel = {
      availability: async () => 'available',
      create: async () => ({ prompt: async () => { appels.n++; return '{"texte":"Bonjour, oui il est toujours disponible."}'; }, destroy() {} }),
    };
    const f = faireFond({ src, globales: { LanguageModel }, vrm: async (e) => (e.mode !== 'permis' ? null : reponse) });
    return { f, appels };
  };
  const essai = async (reponse) => {
    const { f, appels } = fond(reponse);
    const etat = await f.ctx.raEtatIA().catch((e) => 'err:' + e);
    const lu = await f.ctx.raDemanderIA('system', 'texte', null).catch(() => 'err');
    return { etat, lu, appels: appels.n };
  };
  // (23 déc., inventaire final) l'ancien solo n'est jamais bridé : il passe en O2 (l'IA de Chrome ouverte, comme dans l'app).
  for (const plan of ['gratuit', 'extension']) {
    const r = await essai({ status: 200, body: { ok: true, plan, quota: null } });
    dit(r.etat === 'horsoffre' && r.lu === null && r.appels === 0, `O1 plan ${plan} ⇒ « horsoffre », l'IA jamais appelée`, r);
  }
  {
    const r = await essai({ status: 403, body: { ok: false, plan: 'extension', raison: 'plan' } });
    dit(r.etat === 'horsoffre' && r.lu === null && r.appels === 0, 'O1 plan extension refusé (403) ⇒ « horsoffre »', r);
  }
  for (const plan of ['pro', 'illimite', 'solo']) {
    const r = await essai({ status: 200, body: { ok: true, plan, quota: null } });
    dit(r.etat === 'disponible' && r.lu && typeof r.lu.texte === 'string' && r.appels === 1, `O2 plan ${plan} ⇒ « disponible », la réponse est lue`, r);
  }
  {
    const r = await essai({ status: 200, body: { ok: true, plan: null, quota: null } });
    dit(r.etat === 'disponible' && r.appels === 1, 'O3 abonnement pas encore exigé ⇒ l\'IA marche comme avant', r);
  }
  {
    const r = await essai({ reseau: true });
    dit(r.etat !== 'disponible' && r.lu === null && r.appels === 0, 'O4 serveur muet ⇒ pas « disponible », l\'IA pas appelée', r);
  }
  // O6 — le tour de Chrome appelé DIRECTEMENT : Gratuit, Extension (9,99 €), serveur muet ⇒ null, l'IA jamais appelée.
  for (const [nom, rep] of [['gratuit', { status: 200, body: { ok: true, plan: 'gratuit', quota: null } }], ['extension', { status: 200, body: { ok: true, plan: 'extension', quota: null } }], ['pas su', { reseau: true }]]) {
    const { f, appels } = fond(rep);
    const lu = await f.ctx.raTourChrome('system', 'texte', null, 'fr').catch(() => 'err');
    dit(lu === null && appels.n === 0, `O6 tour de Chrome direct, ${nom} ⇒ rien, l'IA jamais appelée`, { lu, appels: appels.n });
  }
  {
    const { f, appels } = fond({ status: 200, body: { ok: true, plan: 'pro', quota: null } });
    const lu = await f.ctx.raTourChrome('system', 'texte', null, 'fr').catch(() => 'err');
    dit(lu && typeof lu.texte === 'string' && appels.n === 1, 'O6 tour de Chrome direct, Tout VRM ⇒ la réponse est lue', { lu, appels: appels.n });
  }
  // O5 — le panneau.
  const badge = fs.readFileSync(BADGE, 'utf8'), ui = fs.readFileSync(UI, 'utf8');
  const m = badge.match(/const RAC_IA = \{([^}]*)\}/);
  const cles = {}; if (m) for (const x of m[1].matchAll(/(\w+):\s*'(\w+)'/g)) cles[x[1]] = x[2];
  for (const etat of ['horsoffre', 'offrepassu']) {
    const k = cles[etat];
    const ligne = k ? (ui.split('\n').find((l) => l.trim().startsWith(k + ':')) || '') : '';
    dit(k && ['fr', 'en', 'es', 'it', 'de'].every((lg) => new RegExp('\\b' + lg + ':\\s*"[^"]+"').test(ligne)), `O5 l'état « ${etat} » a son texte en 5 langues (${k || '—'})`);
  }
  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let ok = true;
    for (const mu of Object.keys(MUTATIONS)) { const k = await juger(mu); console.log((k > 0 ? '✅ mutation ' : '❌ mutation SANS effet ') + mu + ' ⇒ ' + k + ' rouge(s)'); if (!k) ok = false; }
    process.exit(ok ? 0 : 1);
  }
  const ko = await juger(null);
  console.log(ko ? `❌ audit-ia-offre-extension : ${ko} rouge(s)` : '✅ audit-ia-offre-extension : tout est vert');
  process.exit(ko ? 1 : 0);
})();
