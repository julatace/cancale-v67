#!/usr/bin/env node
// ── audit-ext-etat-liste — une carte d'automatisation SANS interrupteur ne dit jamais « Éteint » (24 déc., train ext 18) ──
// Revue qualité du panneau (23 déc.) : la carte « Réponses rapides » (une LISTE de modèles, aucun interrupteur) affichait
// « ● Éteint ». Attendu : son état réel — « N réponses prêtes », « 1 réponse prête », « Aucune réponse » ; « — » si pas lu.
// Exécute la VRAIE fonction `autoEtat8` de vinted-sync-extension/vrm-badge.js (extraite telle quelle) sur des listes inventées.
//   node scripts/audit-ext-etat-liste.cjs [--prouve]   (--prouve : chaque mutation doit rougir)
const path = require('path'), fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const BADGE = 'vinted-sync-extension/vrm-badge.js', UI = 'vinted-sync-extension/vrm-ui.js';

function juger(badge, ui, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d != null ? ' — ' + d : '')); };
  const m = /\n  function autoEtat8\(x\) \{[\s\S]*?\n  \}\n/.exec(badge);
  dit(!!m, 'autoEtat8 existe dans vrm-badge.js');
  if (!m) return ko;
  // Les textes : ceux du panneau (vrm-ui.js), en français.
  const texte = (k) => { const r = new RegExp(`\\n\\s*${k}: \\{ fr: (['"])(.*?)\\1`).exec(ui); return r ? r[2] : null; };
  const TU = (k, v) => { const t = texte(k); if (t == null) return `[${k}]`; return t.replace(/\{(\w+)\}/g, (_, n) => (v && v[n] != null ? String(v[n]) : `{${n}}`)); };
  const etat = (reponsesRapides) => {
    const listes = { automatisations: { reponsesRapides } };
    // eslint-disable-next-line no-new-func
    const f = new Function('TU', 'listes', 'bmVal', 'pfBilan', 'bilanAutoFavHtml', m[0] + '\nreturn autoEtat8;')(TU, listes, () => ({}), null, () => '');
    const on = reponsesRapides ? Object.keys(reponsesRapides.modeles || {}).length > 0 : null;   // la règle de la rangée (vrm-badge.js)
    return f({ id: 'reponses', on });
  };
  const off = texte('acx_off');
  const trois = etat({ modeles: { dispo: ['Oui, toujours dispo !', 'Elle est encore là.'], envoi: ['Envoi sous 24 h.'] } });
  dit(trois && trois.t === '3 réponses prêtes' && trois.t !== off, '« Réponses rapides » avec 3 versions ⇒ « 3 réponses prêtes »', JSON.stringify(trois));
  const une = etat({ modeles: { dispo: ['Oui !', '  '] } });
  dit(une && une.t === '1 réponse prête', 'une version (une vide ne compte pas) ⇒ « 1 réponse prête »', JSON.stringify(une));
  const vide = etat({ modeles: { dispo: [] } });
  dit(vide && vide.t === 'Aucune réponse' && vide.t !== off, 'des catégories sans version ⇒ « Aucune réponse », jamais « Éteint »', JSON.stringify(vide));
  const rien = etat({ modeles: {} });
  dit(rien && rien.t === 'Aucune réponse' && rien.t !== off, 'aucun modèle ⇒ « Aucune réponse », jamais « Éteint »', JSON.stringify(rien));
  const passu = etat(null);
  dit(passu && passu.t === '—', 'pas lu ⇒ « — » (jamais un état deviné)', JSON.stringify(passu));
  for (const l of ['en', 'es', 'it', 'de']) {
    const ok = ['acx_rr_une', 'acx_rr_n', 'acx_rr_aucune'].every((k) => new RegExp(`\\n\\s*${k}: \\{[^\\n]*\\b${l}: '`).test(ui));
    dit(ok, `les trois textes existent en ${l}`);
  }
  return ko;
}

const MUTATIONS = {
  'branche-retiree': [BADGE, "    if (x.id === 'reponses') {\n", "    if (false) {\n"],
  'eteint-revient': [BADGE, "{ k: 'vide', t: TU('acx_rr_aucune') }", "{ k: 'off', t: TU('acx_off') }"],
  'vides-comptees': [BADGE, "l.filter((v) => String(v || '').trim()).length", 'l.length'],
};

const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const args = process.argv.slice(2);
const ko = juger(lire(BADGE), lire(UI), true);
let rouges = 0;
if (args.includes('--prouve')) {
  console.log('── mutations (chacune doit rougir) ──');
  for (const [nom, [f, avant, apres]] of Object.entries(MUTATIONS)) {
    const src = { [BADGE]: lire(BADGE), [UI]: lire(UI) };
    if (!src[f].includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable`); continue; }
    src[f] = src[f].replace(avant, apres);
    const r = juger(src[BADGE], src[UI], false) > 0;
    if (r) rouges++;
    console.log(`${r ? '✅' : '❌'} mutation ${nom} ⇒ ${r ? 'rouge' : 'encore vert'}`);
  }
  console.log(`${rouges === Object.keys(MUTATIONS).length ? '✅' : '❌'} ${rouges}/${Object.keys(MUTATIONS).length} mutations rougissent`);
}
console.log(ko ? `❌ audit-ext-etat-liste : ${ko} rouge(s)` : '✅ audit-ext-etat-liste : tout est vert');
process.exit(ko || (args.includes('--prouve') && rouges !== Object.keys(MUTATIONS).length) ? 1 : 0);
