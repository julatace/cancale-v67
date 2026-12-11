#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// PRÉPARER UN PROJET SUPABASE DE TEST pour scripts/charge/k6-montee.js — PRÊT, PAS LANCÉ (10 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// ⛔ JAMAIS LA PRODUCTION : refuse le projet lgonxzrzjcqthjtbdpzo et vrm.center. Données INVENTÉES seulement
//    (adresses `k6-<n>@exemple.test`, numéros d'annonce inventés), CLAUDE.md §2.3.
// Crée N vendeurs (API d'administration de l'Auth, clé de service DU PROJET DE TEST), leur sème une base à la forme
// de la production (une ligne `main` de ≈ 240 Ko, 300 lignes de ventes `harvest_<compte>_orders_sold_<n>`, des files
// `cmd_*` vides, les réglages de l'extension), ouvre une session pour chacun et écrit le fichier des jetons
// (`[{ owner, jeton }]`, à garder HORS du dépôt : ce sont des sessions, même de comptes inventés).
//   SUPABASE_URL=https://<test>.supabase.co SUPABASE_SERVICE_KEY=<clé de service du TEST> SUPABASE_ANON_KEY=<clé publique du TEST> \
//   N=200 SORTIE=/tmp/jetons-test.json node scripts/charge/k6-preparer.mjs
// Les jetons durent une heure (réglage par défaut de l'Auth) : préparer juste avant le palier, ou allonger la durée
// des jetons dans le projet de TEST. Relancé : les vendeurs déjà créés sont réutilisés (même adresse).
// ═══════════════════════════════════════════════════════════════════════════
import fs from 'node:fs';
import crypto from 'node:crypto';

const URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
const ANON = process.env.SUPABASE_ANON_KEY || '';
const N = Math.max(1, Math.min(20000, Number(process.env.N || 200)));
const SORTIE = process.env.SORTIE || '';
if (!URL || !SERVICE || !ANON || !SORTIE) { console.error('SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_ANON_KEY et SORTIE sont requis'); process.exit(2); }
if (['lgonxzrzjcqthjtbdpzo', 'vrm.center'].some((p) => URL.includes(p))) { console.error('⛔ projet de PRODUCTION refusé'); process.exit(2); }
if (SORTIE.startsWith(process.cwd()) && !SORTIE.startsWith('/tmp')) { console.error('⛔ SORTIE doit être hors du dépôt (ex. /tmp/jetons-test.json)'); process.exit(2); }

const adm = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' };
const mdp = (i) => crypto.createHash('sha256').update(`k6-${i}-${SERVICE.slice(-12)}`).digest('base64url').slice(0, 24);

async function vendeur(i) {
  const email = `k6-${i}@exemple.test`;
  let r = await fetch(`${URL}/auth/v1/admin/users`, { method: 'POST', headers: adm, body: JSON.stringify({ email, password: mdp(i), email_confirm: true }) });
  if (!r.ok && r.status !== 422) throw new Error(`création ${email} : HTTP ${r.status}`);
  r = await fetch(`${URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: mdp(i) }) });
  if (!r.ok) throw new Error(`session ${email} : HTTP ${r.status}`);
  const j = await r.json();
  return { owner: j.user.id, jeton: j.access_token };
}

function lignes(owner, i) {
  const numeros = {};
  for (let k = 0; k < 3000; k++) numeros[String(9000000000 + k)] = String(k + 1);
  const out = [{ owner, id: 'main', data: { rev: `k6-${i}`, vinted_annonce_numeros: numeros } }];
  for (let k = 0; k < 300; k++) out.push({ owner, id: `harvest_k6${i}_orders_sold_${k}`, data: { capturedAt: new Date().toISOString(), payload: { items: [{ title: `Paire inventée ${k}`, price: { amount: String(40 + (k % 60)) } }] } } });
  out.push({ owner, id: 'vrm_reglages_auto', data: { cles: {} } }, { owner, id: 'vrm_repub_programme', data: { attentes: [] } }, { owner, id: 'vrm_aussi_file', data: { jobs: [] } });
  return out;
}

const jetons = [];
for (let i = 1; i <= N; i++) {
  const v = await vendeur(i);
  const corps = lignes(v.owner, i);
  for (let a = 0; a < corps.length; a += 100) {
    const r = await fetch(`${URL}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...adm, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(corps.slice(a, a + 100)) });
    if (!r.ok) throw new Error(`semis du vendeur ${i} : HTTP ${r.status}`);
  }
  jetons.push(v);
  if (i % 50 === 0) console.log(`${i}/${N} vendeurs prêts`);
}
fs.writeFileSync(SORTIE, JSON.stringify(jetons));
console.log(`${jetons.length} vendeurs inventés prêts ; jetons écrits dans ${SORTIE} (hors du dépôt)`);
