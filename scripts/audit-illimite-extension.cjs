#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ILLIMITÉ » (plan `illimite`, 25 €) DANS L'EXTENSION (22 déc., train ext 12 — pack-ia, décision de Julien)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Illimité est Tout VRM et plus. Le VRAI background.js (scripts/_fond-vm.cjs), le serveur répond `plan: 'illimite'` :
//   I1 Kops est ouvert (`kopsDansOffre`, et la porte des outils `tiersDansOffre`) — jamais « non », jamais « pas su » ;
//   I2 le panneau lit l'offre (`offreDeReponse`) : état « lu », plan `illimite`, filigrane et N° de VRM ouverts, aucun quota ;
//   I3 le panneau a un NOM pour l'offre (vrm-badge.js `NOM_OFFRE.illimite`, clé traduite dans vrm-ui.js, 5 langues) et
//      traite Illimité comme Tout VRM (`toutPlan`) : aucune proposition d'offre au-dessus.
//   Témoins : `pro` reste ouvert, `extension` reste fermé (Kops) — la règle n'est pas « tout ouvert ».
//  `--prouve` : chaque mutation (Illimité retiré d'une des règles) doit rendre l'audit ROUGE.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const R = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(R, 'vinted-sync-extension', 'background.js');
const BADGE = path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UI = path.join(R, 'vinted-sync-extension', 'vrm-ui.js');

const MUTATIONS = {
  'plans-sans-illimite': [BG, "const OFFRE_PLANS = ['gratuit', 'extension', 'pro', 'solo', 'illimite'];", "const OFFRE_PLANS = ['gratuit', 'extension', 'pro', 'solo'];"],
  'tout-pro-seul': [BG, "function planTout(plan) { return plan === 'pro' || plan === 'illimite'; }", "function planTout(plan) { return plan === 'pro'; }"],
  'badge-sans-nom': [BADGE, "illimite: 'of_illimite' };", "};"],
  'badge-pro-seul': [BADGE, "const toutPlan = (p) => p === 'pro' || p === 'illimite';", "const toutPlan = (p) => p === 'pro';"],
};

async function juger(mutation) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!mutation) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d))); };
  const lire = (f) => { let s = fs.readFileSync(f, 'utf8'); const m = mutation && MUTATIONS[mutation]; if (m && m[0] === f) { if (!s.includes(m[1])) throw new Error('mutation non applicable : ' + mutation); s = s.replace(m[1], m[2]); } return s; };
  let src = BG;
  if (mutation && MUTATIONS[mutation][0] === BG) { src = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-illimite-')), 'background.js'); fs.writeFileSync(src, lire(BG)); }
  // Le serveur : la sorte `kops` suit `droitsDuPlan(plan).kops` (Tout VRM et Illimité seuls, api/_lib/plan-regle.js) ; tout le reste est permis.
  const kopsServeur = (plan) => plan === 'pro' || plan === 'illimite';
  const fond = (plan) => faireFond({ src, vrm: async (e) => (e.mode !== 'permis' ? null
    : e.corps && e.corps.sorte === 'kops' && !kopsServeur(plan) ? { status: 403, body: { ok: false, plan, raison: 'kops' } }
    : { status: 200, body: { ok: true, plan, quota: null } }) });

  // I1 — Kops ouvert pour Illimité (et Tout VRM), fermé pour Extension.
  for (const [plan, attendu] of [['illimite', 'oui'], ['pro', 'oui'], ['extension', 'non']]) {
    const f = fond(plan);
    const k = typeof f.ctx.kopsDansOffre === 'function' ? await f.ctx.kopsDansOffre().catch((e) => ({ err: String(e) })) : null;
    dit(k && k.etat === attendu, `I1 kopsDansOffre, plan ${plan} ⇒ « ${attendu} »`, k);
    if (typeof f.ctx.tiersDansOffre === 'function') {
      const t = await f.ctx.tiersDansOffre('kops').catch((e) => ({ err: String(e) }));
      dit(t && t.etat === attendu, `I1 tiersDansOffre (Kops), plan ${plan} ⇒ « ${attendu} »`, t);
    }
  }
  // I2 — l'offre lue par le panneau.
  {
    const f = fond('illimite');
    const o = f.ctx.offreDeReponse({ ok: true, obligatoire: true, plan: 'illimite', droits: { plateformes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], kops: true, filigrane: true, numerosVrm: true } }, 1);
    dit(o && o.etat === 'lu' && o.plan === 'illimite', 'I2 offreDeReponse : Illimité est une offre LUE (jamais « pas su »)', o);
    dit(o && o.droits && o.droits.filigrane === true && o.droits.numerosVrm === true && o.droits.kops === true, 'I2 filigrane, N° de VRM et Kops ouverts', o && o.droits);
    dit(o && o.quotas === null, 'I2 aucun quota (rien ne se décompte)', o && o.quotas);
    const sansDroit = f.ctx.offreDeReponse({ ok: true, obligatoire: true, plan: 'illimite', droits: { plateformes: null, kops: true } }, 1);
    dit(sansDroit && sansDroit.droits.filigrane === true && sansDroit.droits.numerosVrm === true, 'I2 comme Tout VRM : filigrane et N° ouverts sauf refus DIT par le serveur', sansDroit && sansDroit.droits);
  }
  // I3 — le panneau.
  {
    const b = lire(BADGE), u = lire(UI);
    dit(/const NOM_OFFRE = \{[^}]*illimite: 'of_illimite'/.test(b), 'I3 vrm-badge.js : Illimité a son nom (`NOM_OFFRE.illimite`)');
    const cle = /of_illimite: \{([^}]*)\}/.exec(u);
    dit(!!cle && ['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp(l + ': "[^"]+"').test(cle[1])), 'I3 vrm-ui.js : la clé `of_illimite` en 5 langues');
    const toutP = /const toutPlan = \(p\) => ([^;]+);/.exec(b);
    let okTout = false;
    try { const fn = new Function('p', 'return ' + toutP[1]); okTout = fn('illimite') === true && fn('pro') === true && fn('extension') === false && fn('gratuit') === false; } catch (_) {}
    dit(okTout, 'I3 `toutPlan` : Illimité et Tout VRM, rien d’autre');
    dit((b.match(/toutPlan\(o\.plan\)/g) || []).length >= 2 && !/o\.plan === 'pro'/.test(b), 'I3 aucune proposition d’offre au-dessus pour Illimité (plus de `o.plan === \'pro\'` seul)');
  }
  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let rate = 0;
    for (const m of Object.keys(MUTATIONS)) { const ko = await juger(m).catch(() => 1); console.log((ko ? '✅ ' : '❌ ') + `mutation « ${m} » ⇒ ${ko ? 'ROUGE (attrapée)' : 'VERT (pas attrapée)'}`); if (!ko) rate++; }
    console.log(rate ? `❌ audit-illimite-extension --prouve : ${rate} mutation(s) pas attrapée(s)` : '✅ audit-illimite-extension --prouve : toutes les mutations attrapées');
    process.exit(rate ? 1 : 0);
  }
  const ko = await juger(null);
  console.log(ko ? `❌ audit-illimite-extension : ${ko} rouge(s)` : '✅ audit-illimite-extension : tout est vert');
  process.exit(ko ? 1 : 0);
})();
