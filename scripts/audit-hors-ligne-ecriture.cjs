#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  AUDIT « RÉSEAU COUPÉ : AUCUNE ÉCRITURE NE PART, MÊME AVANT LE MODE » (23 déc., hors-ligne-22dec) — src/porteHorsLigne.js
//  EXÉCUTÉ (pas lu). La garde de `fetch` refusait les écritures seulement quand la porte avait posé le mode hors ligne ; entre la
//  coupure et ce moment (ou pendant une revérification, ou sur l'écran « indisponible »), une écriture partait (banc
//  hors-ligne-ecrans à 1512 : un PATCH de `main` juste après « Retiré »). Ici : le navigateur dit « pas de réseau »
//  (`navigator.onLine === false`) ⇒ aucune écriture vers la base ni nos routes, refusée comme une coupure ; les lectures, le
//  renouvellement du jeton, la vérification de la porte et les autres sites ne changent pas ; en ligne, rien ne change.
//  `node scripts/audit-hors-ligne-ecriture.cjs` · `--prouve` : la garde d'avant (le mode seul) doit repasser au rouge.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (c || d == null ? '' : ' — ' + d)); };
const PROUVE = process.argv.includes('--prouve');

const BASE = 'https://exemple-banc.supabase.co';
const ORIGINE = 'https://vrm.exemple';

async function juger(src) {
  const P = await import(pathToFileURL(src).href + '?t=' + Date.now());
  ok = 0; ko = 0;
  let coupe = false, mode = false;
  // Le navigateur du banc : `navigator.onLine` suit `coupe` (la garde le lit par défaut).
  Object.defineProperty(globalThis, 'navigator', { configurable: true, get: () => ({ onLine: !coupe }) });
  const partis = [];
  const fetchOrig = (input, init) => { partis.push(((init && init.method) || 'GET') + ' ' + input); return Promise.resolve({ ok: true, status: 200, clone() { return this; } }); };
  const g = P.creerGardeHorsLigne(fetchOrig, BASE, () => mode, ORIGINE, null);
  const essai = async (url, init) => { const n = partis.length; let refus = null; try { await g(url, init); } catch (e) { refus = e && e.message; } return { parti: partis.length > n, refus }; };
  const PATCH = { method: 'PATCH', body: '{}' };

  // En ligne : rien ne change.
  let r = await essai(`${BASE}/rest/v1/app_data?id=eq.main&data->>rev=eq.3`, PATCH);
  dit(r.parti, 'E1 en ligne : une écriture de la base part', JSON.stringify(r));

  // Réseau coupé, porte PAS encore en mode hors ligne : la faille.
  coupe = true; mode = false;
  r = await essai(`${BASE}/rest/v1/app_data?id=eq.main&data->>rev=eq.3`, PATCH);
  dit(!r.parti && r.refus === P.CODE_HORS_LIGNE, 'E2 réseau coupé, mode pas posé : le PATCH de `main` ne part pas (refusé comme une coupure)', JSON.stringify(r));
  r = await essai(`${BASE}/rest/v1/app_data?on_conflict=id,owner`, { method: 'POST', body: '[]' });
  dit(!r.parti, 'E3 réseau coupé : un POST (upsert) de la base ne part pas', JSON.stringify(r));
  r = await essai(`${ORIGINE}/api/push`, { method: 'POST', body: '{}' });
  dit(!r.parti, 'E4 réseau coupé : une écriture vers nos routes (/api/) ne part pas', JSON.stringify(r));
  r = await essai(`${BASE}/rest/v1/app_data?id=eq.main&select=id`, { method: 'GET' });
  dit(r.parti, 'E5 réseau coupé : une LECTURE n\u2019est pas touchée (le navigateur répond lui-même)', JSON.stringify(r));
  r = await essai(`${BASE}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', body: '{}' });
  dit(r.parti, 'E6 réseau coupé : le renouvellement du jeton passe (comme en mode hors ligne)', JSON.stringify(r));
  r = await essai('https://images.autre-site.exemple/x', { method: 'POST' });
  dit(r.parti, 'E7 réseau coupé : une requête vers un autre site n\u2019est pas de la donnée du vendeur (inchangée)', JSON.stringify(r));

  // Mode posé : la garde d'avant, inchangée.
  mode = true;
  r = await essai(`${BASE}/rest/v1/app_data?id=eq.main`, PATCH);
  dit(!r.parti && r.refus === P.CODE_HORS_LIGNE, 'E8 mode hors ligne : l\u2019écriture reste refusée', JSON.stringify(r));

  // Le réseau revient (mode levé) : ça repart.
  coupe = false; mode = false;
  r = await essai(`${BASE}/rest/v1/app_data?id=eq.main`, PATCH);
  dit(r.parti, 'E9 le réseau revient : l\u2019écriture repart', JSON.stringify(r));
  return ko;
}

(async () => {
  const src = path.join(__dirname, '..', 'src', 'porteHorsLigne.js');
  const rouges = await juger(src);
  console.log(`\n${ok} OK · ${ko} KO`);
  if (PROUVE) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hl-ecriture-'));
    // La garde d'avant : seul le mode hors ligne refuse (le réseau coupé n'est plus lu).
    const mut = fs.readFileSync(src, 'utf8').replace(/typeof horsReseau === 'function' && horsReseau\(\)/, 'false');
    fs.writeFileSync(path.join(dir, 'porteHorsLigne.js'), mut);
    console.log('\n── --prouve : la garde d\u2019avant (le mode seul)');
    const r = await juger(path.join(dir, 'porteHorsLigne.js'));
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(r ? `✅ mutation ⇒ ${r} rouge(s)` : '❌ la mutation passe : le contrôle ne prouve rien');
    process.exit(r && !rouges ? 0 : 1);
  }
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
