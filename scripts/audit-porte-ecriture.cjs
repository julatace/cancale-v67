#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  AUDIT « PORTE : UNE ÉCRITURE, PAS UNE PAR TOUCHER » (21 déc., train 4) — src/porteHorsLigne.js EXÉCUTÉ (pas lu).
//  La porte (src/PorteConfidentialite.jsx) revérifie la session chaque minute d'usage et au geste qui revient. Le drapeau
//  `vrm_porte_ok_{uid}` ne se réécrit que s'il CHANGE (autre compte, autre session) ou s'il a plus d'une heure : 10 touchers
//  en une heure ⇒ au plus UNE écriture. Avant : une écriture à chaque vérification (vue par le banc espace-demo en CI).
//  `node scripts/audit-porte-ecriture.cjs` · `--prouve` : la règle d'avant (toujours écrire) doit repasser au rouge.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (c || d == null ? '' : ' — ' + d)); };
const PROUVE = process.argv.includes('--prouve');

const compteur = () => { const m = new Map(); let n = 0; return { get n() { return n; }, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { n++; m.set(k, String(v)); }, removeItem: (k) => m.delete(k), get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null }; };
const session = (uid, rt) => ({ refresh_token: rt, user: { id: uid } });
const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000002';
const T0 = 1_000_000_000_000;

async function juger(src) {
  const P = await import(pathToFileURL(src).href);
  ok = 0; ko = 0;
  const s = compteur();
  for (let i = 0; i < 10; i++) P.noterVerification(s, session(A, 'jeton-1'), T0 + i * 60000);
  dit(s.n === 1, 'P1 10 vérifications en 10 min (10 touchers) : UNE écriture du drapeau', s.n);
  const lu = JSON.parse(s.getItem(P.cleLaissezPasser(A)));
  dit(lu.at === T0 && lu.uid === A, 'P2 le drapeau garde la date de la vérification qui l\u2019a écrit');
  const n0 = s.n; P.noterVerification(s, session(A, 'jeton-1'), T0 + 3600000);
  dit(s.n === n0 + 1, 'P3 plus d\u2019une heure : réécrit (la validité de 7 jours repart)');
  const n1 = s.n; P.noterVerification(s, session(A, 'jeton-2'), T0 + 3600000 + 1000);
  dit(s.n === n1 + 1, 'P4 autre session (jeton de renouvellement changé) : réécrit tout de suite');
  const n2 = s.n; P.noterVerification(s, session(B, 'jeton-1'), T0 + 3600000 + 2000);
  dit(s.n === n2 + 1 && !!s.getItem(P.cleLaissezPasser(B)), 'P5 autre compte : son drapeau est écrit');
  const n3 = s.n; P.noterVerification(s, session(A, 'jeton-2'), T0);
  dit(s.n === n3 + 1, 'P6 horloge reculée (drapeau daté dans le futur) : réécrit');
  dit(P.noterVerification(compteur(), session('', 'x'), T0) === false, 'P7 sans compte : rien');
  return ko;
}

(async () => {
  const src = path.join(__dirname, '..', 'src', 'porteHorsLigne.js');
  const rouges = await juger(src);
  if (PROUVE) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'porte-'));
    const mut = fs.readFileSync(src, 'utf8').replace(/&& maintenant - avant\.at < REECRITURE_LAISSEZ_PASSER_MS\) return true;/, '&& false) return true;');
    fs.writeFileSync(path.join(dir, 'porteHorsLigne.js'), mut);
    console.log('\n── --prouve : la règle d\u2019avant (une écriture par vérification)');
    const r = await juger(path.join(dir, 'porteHorsLigne.js'));
    console.log(r ? `✅ mutation ⇒ ${r} rouge(s)` : '❌ la mutation passe : le contrôle ne prouve rien');
    process.exit(r && !rouges ? 0 : 1);
  }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('KO  l\u2019audit a pu s\u2019exécuter — ' + (e && e.stack || e)); process.exit(1); });
