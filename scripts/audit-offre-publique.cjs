#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « L'OFFRE DITE AUX INCONNUS : UNE SEULE SOURCE » (18 déc., revue des experts, B4)
//  La page d'accueil se contredisait : « 3 jours gratuits » en haut, « Gratuit pour l'instant ·
//  Ensuite, 3 jours d'essai » plus bas, Solo « +3 €/compte · bientôt » (alors que Solo = un compte
//  vendeur par plateforme), Pro « bientôt ». Les offres sont fixées par Julien (CLAUDE.md §3 « Offres »).
//    O1 src/offrePublique.js lit ses valeurs dans src/accueil-reglages.js (aucun montant, aucune durée en dur) ;
//    O2 l'accueil, /tarifs et /declarer disent l'essai et le prix par `phraseEssaiPrix` (la même phrase) ;
//    O3 aucune de ces pages ne dit « Gratuit pour l'instant », « bientôt » ni le supplément par compte ;
//    O4 la phrase française rendue : « 3 jours gratuits sur Tout VRM, sans carte, puis 20,00 €/mois (21 déc. : Tout VRM) » (sans carte ⇔ SANS_CARTE_BANCAIRE) ;
//    O5 chaque langue a les deux phrases, avec {n} et {prix}.
//  `--prouve` : chaque mutation (l'ancien code) DOIT rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.OP_RACINE || path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

if (process.argv.includes('--prouve')) {
  const MUTATIONS = [
    ['« Gratuit pour l’instant » revient sur l’accueil', 'src/Accueil.jsx', "<p><span data-essai={ESSAI_JOURS} data-offre-essai=\"\">", "<p className=\"av-offert\" data-acces-offert=\"\">{tr('accueil.gratuit')}</p><p><span data-essai={ESSAI_JOURS} data-offre-essai=\"\">"],
    ['Pro « bientôt » sur l’accueil', 'src/Accueil.jsx', "{tr('accueil.prix.proLigne')}", "{tr('accueil.prix.proLigne')}{PRO_OUVERT ? '' : tr('accueil.offres.bientot')}"],
    ['le supplément par compte sur l’accueil', 'src/Accueil.jsx', "{tr('accueil.offre.achatsIllimites')}", "{OFFRES.solo.supplement}"],
    ['/declarer écrit sa propre phrase', 'src/declare/CombienDeclare.jsx', "{phraseEssaiPrix(tr, (p) => monnaie(Number(String(p).replace(',', '.'))))}", "{tr('cd.cta.sousOffert')}"],
    ['un prix en dur dans la phrase', 'src/offrePublique.js', 'prix: prixTexte(PRIX_MOIS)', "prix: prixTexte('16,99')"],
    ['« sans carte » toujours dit', 'src/offrePublique.js', "SANS_CARTE_BANCAIRE ? 'accueil.offre.essaiPrixSansCarte' : 'accueil.offre.essaiPrix'", "'accueil.offre.essaiPrixSansCarte'"],
    ['la phrase française dit 7 jours', 'src/i18n/langues/fr-accueil.js', 'other: "{n} jours gratuits, sans carte. Puis Pro à {prix}/mois, si tu veux."', 'other: "7 jours gratuits, sans carte. Puis Pro à {prix}/mois, si tu veux."'],
  ];
  let rate = 0;
  for (const [nom, f, de, vers] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'op-'));
    try {
      fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
      const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(de)) { console.log(`KO  mutation « ${nom} » : le texte à muter n'existe plus`); rate++; continue; }
      fs.writeFileSync(p, s.replace(de, vers));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, OP_RACINE: tmp }, encoding: 'utf8' });
      if (r.status === 0) { console.log(`KO  mutation « ${nom} » : l'audit reste VERT`); rate++; } else console.log(`OK  mutation « ${nom} » ⇒ rouge`);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rate ? `\n❌ ${rate} mutation(s) ne font pas échouer l'audit` : `\n✅ les ${MUTATIONS.length} mutations font échouer l'audit`);
  process.exit(rate ? 1 : 0);
}

let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 300) : ''}`); };
const constante = (src, nom) => { const m = new RegExp(`export const ${nom} = ([^;]+);`).exec(src); return m ? m[1].trim().replace(/^'|'$/g, '') : null; };

const reg = lire('src/accueil-reglages.js');
const op = sansCommentaires(lire('src/offrePublique.js'));
dit(/from '\.\/accueil-reglages\.js'/.test(op) && /prixTexte\(PRIX_MOIS\)/.test(op) && /n: Number\(ESSAI_JOURS\)/.test(op) && !/\d+[,.]\d\d/.test(op)
  && /SANS_CARTE_BANCAIRE \? 'accueil\.offre\.essaiPrixSansCarte' : 'accueil\.offre\.essaiPrix'/.test(op), 'O1 la phrase lit PRIX_MOIS, ESSAI_JOURS, SANS_CARTE_BANCAIRE (aucune valeur en dur)');

const PAGES = { accueil: 'src/Accueil.jsx', tarifs: 'src/tarifs/Tarifs.jsx', declarer: 'src/declare/CombienDeclare.jsx' };
for (const [nom, f] of Object.entries(PAGES)) {
  const s = sansCommentaires(lire(f));
  dit(/import \{ phraseEssaiPrix \} from '\.\.?\/(?:\.\.\/)?offrePublique\.js(?:\?copie-page)?'/.test(s) && /data-offre-essai=[^>]*>\{phraseEssaiPrix\(tr, /.test(s), `O2 ${nom} : l’essai et le prix par phraseEssaiPrix`);
  const interdit = s.match(/accueil\.gratuit|offres\.bientot|tarifs\.bientot|essaiEnsuite|sousOffert|PRO_OUVERT|COMPTE_SUP_OUVERT|prixCompteSupTexte|solo\.supplement|data-offre-bientot|data-acces-offert/g);
  dit(!interdit, `O3 ${nom} : ni « Gratuit pour l’instant », ni « bientôt », ni supplément par compte`, interdit && interdit.join(', '));
}

const fr = lire('src/i18n/langues/fr-accueil.js');
const cle = (src, k) => { const m = new RegExp(`"${k.replace(/\./g, '\\.')}": \\{ one: "([^"]*)", other: "([^"]*)" \\}`).exec(src); return m ? { one: m[1], other: m[2] } : null; };
// (21 déc.) PRIX_MOIS = PRIX_PRO_MOIS, DÉRIVÉ de la source (api/_lib/plan-offres.js `PRIX_PRO_CENTIMES`) : on suit le fil, jamais deviné.
const PX = require('./bancs/_prix-offres.cjs');
const resoudre = (v) => (v === 'PRIX_PRO_MOIS' ? (constante(reg, 'PRIX_PRO_MOIS') === 'enVirgule(PRIX_PRO_CENTIMES)' ? PX.PRO.virgule : null) : v);
const essai = Number(constante(reg, 'ESSAI_JOURS')), prix = resoudre(constante(reg, 'PRIX_MOIS'));
const sansCarte = constante(reg, 'SANS_CARTE_BANCAIRE') === 'ACCES_OFFERT || ESSAI_SANS_CARTE' ? constante(reg, 'ACCES_OFFERT') === 'true' || constante(reg, 'ESSAI_SANS_CARTE') === 'true' : constante(reg, 'SANS_CARTE_BANCAIRE') === 'true';
const k = cle(fr, sansCarte ? 'accueil.offre.essaiPrixSansCarte' : 'accueil.offre.essaiPrix');
const rendu = k ? (essai > 1 ? k.other : k.one).replace('{n}', essai).replace('{prix}', `${prix} €`) : '';
// (22 déc., 17 h 53) l'essai couvre TOUTES les offres payantes : la phrase ne nomme plus une offre.
dit(rendu === (sansCarte ? `${essai} jours gratuits, sans carte. Puis Pro à ${prix} €/mois, si tu veux.` : `${essai} jours gratuits, puis ${prix} €/mois`) && essai === 3 && prix === PX.PRO.virgule && prix === '19,99', `O4 la phrase française : « ${rendu} »`, rendu);

for (const l of ['fr', 'en', 'es', 'it', 'de']) {
  const s = lire(`src/i18n/langues/${l}-accueil.js`);
  const a = cle(s, 'accueil.offre.essaiPrix'), b = cle(s, 'accueil.offre.essaiPrixSansCarte');
  dit(!!a && !!b && [a.one, a.other, b.one, b.other].every((x) => x.includes('{n}') && x.includes('{prix}')) && !/\{bientot\}/.test(s), `O5 ${l} : les deux phrases, avec {n} et {prix} ; plus de {bientot}`);
}
console.log(ko ? `\n❌ audit-offre-publique : ${ko} rouge(s)` : '\n✅ audit-offre-publique : tout est vert');
process.exit(ko ? 1 : 0);
