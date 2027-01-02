#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « LES MESSAGES FAVORIS SONT EN ANGLAIS » (Julien, 2 janv. 2027) — son compte est ouvert sur vinted.com ; « .com ⇒ anglais » écrivait en
//  anglais à des acheteurs français. « Ça doit s'adapter à la langue de l'utilisateur, mais là je suis pas anglais. »
//  On EXÉCUTE le vrai background.js : L1 la langue d'un site · L2 pays de l'acheteur pas lu · L3 pays lu · L4 le lot écrit par VRM ·
//  L5 un défaut anglais déjà enregistré · L6 un texte à lui n'est jamais traduit.
//  node scripts/audit-favoris-langue.cjs [--src background.js] [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const MUT = {
  com: ["/\\.com$/.test(d) ? langueVendeurSue() : 'en'", "'en'"],
  enregistre: ["if (!fnEstDefautVrm(o.version) && !(await fnDefautEnregistre(o.version, o.uid))) return null;", 'if (!fnEstDefautVrm(o.version)) return null;'],
  sien: ["if (!fnEstDefautVrm(o.version) && !(await fnDefautEnregistre(o.version, o.uid))) return null;", ''],
};
let src = cheminSource(); const A = process.argv.slice(2);
if (A.includes('--prouve')) { let ko = 0; for (const m of Object.keys(MUT)) { let r = false; try { execFileSync('node', [__filename, '--mutation', m], { stdio: 'pipe' }); } catch (_) { r = true; } if (!r) ko++; console.log(`${r ? '✅' : '❌'} mutation « ${m} » ${r ? 'rouge' : 'VERTE'}`); } process.exit(ko ? 1 : 0); }
if (A.includes('--mutation')) { const [a, b] = MUT[A[A.indexOf('--mutation') + 1]], s = fs.readFileSync(src, 'utf8'); if (s.split(a).length !== 2) { console.log('❌ ancre'); process.exit(1); } src = path.join(os.tmpdir(), `vrm-mut-fl-${process.pid}.js`); fs.writeFileSync(src, s.replace(a, () => b)); }
let ko = 0; const dit = (c, q, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${q}${c ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
const EN = /\b(?:the|you|your|thanks|thank|hello|hi|item|would|if)\b/i, FR = /\b(?:bonjour|salut|hello|coucou|votre|vous|ton|tu|te|merci|est|l’|je|en)\b/i;
(async () => {
  const fond = (langue) => { const f = faireFond({ src, connecte: '222', comptes: [{ vinted_user_id: '222', domain: 'www.vinted.com', access_token: 'j' }], lignes: { main: langue ? { vrm_langue: langue } : {} } }); return { f, ev: (c) => vm.runInContext(c, f.ctx) }; };
  const acc = { vinted_user_id: '222', domain: 'www.vinted.com' };
  const { f, ev } = fond('fr'); await ev('langueNotif()');
  dit(ev("LANGUE_DOMAINE('www.vinted.com')") === 'fr' && ev("LANGUE_DOMAINE('www.vinted.it')") === 'it' && ev("LANGUE_DOMAINE('www.vinted.ie')") === 'en', 'L1 vinted.com ⇒ SA langue (français) ; vinted.it ⇒ italien ; vinted.ie ⇒ anglais', ev("LANGUE_DOMAINE('www.vinted.com')"));
  f.ctx.__acc = acc; f.ctx.__v = { naturel: true, texte: 'x', modele: 'x' };
  const nat = async (x) => { f.ctx.__x = Object.assign({ uid: '222', acc, reglage: null, version: f.ctx.__v, article: 'Nike Air Max 90', prix: 50, offre: 47.5 }, x); return ev('fnVersionNaturelle(__x)'); };
  const l2 = await nat({ pays: '' }); dit(l2 && l2.langue === 'fr', 'L2 pays de l’acheteur pas lu, compte sur vinted.com ⇒ français', l2);
  const l3 = await nat({ pays: 'IT' }), l3b = await nat({ pays: 'FR' }); dit(l3 && l3.langue === 'it' && l3b && l3b.langue === 'fr', 'L3 acheteur italien (pays LU) ⇒ italien ; acheteur français ⇒ français', [l3 && l3.langue, l3b && l3b.langue]);
  const lot = await ev("lotFavoriServi('222', true)"); dit(lot && lot.textes.length > 5 && !lot.textes.some((t) => EN.test(typeof t === 'string' ? t : t.texte) && !FR.test(typeof t === 'string' ? t : t.texte)) && lot.langue !== 'en', 'L4 les messages écrits par VRM pour ce compte sont en français', lot && { l: lot.langue, t: lot.textes && lot.textes.slice(0, 2) });
  const enr = ev("GARDES_APP.defautsFavorisSansOffre('222', 'en', 3)")[0], l5 = await nat({ pays: '', version: { texte: enr, modele: enr } }); dit(EN.test(enr) && l5 && l5.langue === 'fr', 'L5 un défaut anglais déjà enregistré dans ses réglages ⇒ remplacé par du français à l’envoi', { enr, l5 });
  const l6 = await nat({ pays: '', version: { texte: 'Coucou, mon texte à moi !', modele: 'Coucou, mon texte à moi !' } }); dit(l6 === null, 'L6 SON texte n’est jamais remplacé', l6);
  const b = fond('es'); await b.ev('langueNotif()'); dit(b.ev("LANGUE_DOMAINE('www.vinted.com')") === 'es', 'L7 un vendeur espagnol sur vinted.com ⇒ espagnol');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ la langue des favoris : tout vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
