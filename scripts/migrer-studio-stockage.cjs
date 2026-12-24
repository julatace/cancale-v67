#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  MIGRER LES ANCIENNES PHOTOS DU STUDIO VERS STORAGE (24 déc. 2026, prop. 45) — ÉCRIT, JAMAIS LANCÉ.
// ════════════════════════════════════════════════════════════════════════════
//  ⚠️ Geste de Julien, plus tard, et seulement s'il le décide. Prérequis :
//    1. migration 078 appliquée (seau privé `studio`) ;
//    2. extension qui lit `stockage:` installée (docs/passation/2026-12-24-studio-stockage-extension.patch) ;
//    3. une sauvegarde récente (Réglages → Sécurité des données).
//
//  node scripts/migrer-studio-stockage.cjs                 MESURE seulement (aucune écriture) : lignes, images, octets
//  node scripts/migrer-studio-stockage.cjs --ecrire        migre, une ligne à la fois
//  Variables : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (jamais dans le dépôt). Option : MIGRER_OWNER=<uuid> (un vendeur).
//
//  Pour CHAQUE image en data-URL d'une ligne `studio_photos_*` (champs img, detoure, ameliore) :
//    a. téléversée dans `studio/{owner}/{N°}/{photo}-{champ}-mig{empreinte}.{ext}` (nom déterministe : rejouable) ;
//    b. RELUE et comparée octet pour octet — différente ⇒ on s'arrête, rien n'est écrit pour cette ligne ;
//    c. la ligne est réécrite par comparer-et-échanger sur data.rev : la data-URL devient sa référence (+ `vignette` :
//       NON — un script Node n'a pas de canvas ; l'app affiche alors la 1re photo par la lecture centrale).
//  Une lecture ratée n'écrit RIEN ; une ligne modifiée entre-temps (rev changé) est sautée et DITE ; rien n'est effacé
//  (les fichiers téléversés d'une ligne sautée restent, inoffensifs, rejoués au passage suivant).
'use strict';
const crypto = require('crypto');
const URL_ = process.env.SUPABASE_URL, CLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ECRIRE = process.argv.includes('--ecrire');
const OWNER = process.env.MIGRER_OWNER || '';
if (!URL_ || !CLE) { console.log('SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis (jamais dans le dépôt).'); process.exit(1); }
const H = (x) => ({ apikey: CLE, Authorization: `Bearer ${CLE}`, ...(x || {}) });
const CHAMPS = ['img', 'detoure', 'ameliore'];
const RE = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i;

async function lireIds() {
  const ids = []; let de = 0;
  for (;;) {
    const r = await fetch(`${URL_}/rest/v1/app_data?id=like.studio\\_photos\\_*${OWNER ? `&owner=eq.${OWNER}` : ''}&select=id,owner&order=owner.asc,id.asc`, { headers: H({ Range: `${de}-${de + 999}` }) });
    if (!r.ok) throw new Error('lecture des lignes : ' + r.status);
    const j = await r.json(); ids.push(...j); if (j.length < 1000) return ids; de += 1000;
  }
}

async function migrerLigne({ id, owner }, bilan) {
  const r = await fetch(`${URL_}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&owner=eq.${owner}&select=data`, { headers: H() });
  if (!r.ok) { bilan.sautees.push(`${id} (lecture ${r.status})`); return; }
  const rows = await r.json(); if (!Array.isArray(rows) || rows.length !== 1) { bilan.sautees.push(`${id} (pas une ligne)`); return; }
  const data = rows[0].data || {}; const photos = Array.isArray(data.photos) ? data.photos : [];
  const cle = String(id).replace(/^studio_photos_/, '').replace(/_s\d+$/, '');
  if (!/^[A-Za-z0-9]{1,12}$/.test(cle)) { bilan.sautees.push(`${id} (N° illisible)`); return; }
  let n = 0; const neuves = [];
  for (const p of photos) {
    const q = { ...p };
    for (const c of CHAMPS) {
      const m = RE.exec(String((p && p[c]) || '')); if (!m) continue;
      const octets = Buffer.from(m[2].replace(/\s+/g, ''), 'base64'); bilan.images++; bilan.octets += octets.length; n++;
      if (!ECRIRE) continue;
      const type = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
      const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
      const emp = crypto.createHash('sha256').update(octets).digest('hex').slice(0, 12);
      const chemin = `${owner}/${cle}/${String(p.id || 'photo').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'photo'}-${c}-mig${emp}.${ext}`;
      const up = await fetch(`${URL_}/storage/v1/object/studio/${chemin}`, { method: 'POST', headers: H({ 'Content-Type': type, 'x-upsert': 'true' }), body: octets });
      if (!up.ok) { bilan.sautees.push(`${id} (téléversement ${up.status})`); return; }
      const dl = await fetch(`${URL_}/storage/v1/object/authenticated/studio/${chemin}`, { headers: H() });
      const relu = dl.ok ? Buffer.from(await dl.arrayBuffer()) : null;
      if (!relu || !relu.equals(octets)) { bilan.sautees.push(`${id} (relecture différente)`); return; }
      q[c] = `stockage:studio/${chemin}`;
    }
    neuves.push(q);
  }
  if (!n || !ECRIRE) { if (n) bilan.lignes++; return; }
  const rev = Number.isSafeInteger(data.rev) ? data.rev : null;
  const cond = rev == null ? 'is.null' : `eq.${rev}`;
  const w = await fetch(`${URL_}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&owner=eq.${owner}&data->>rev=${cond}`, { method: 'PATCH', headers: H({ 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify({ data: { ...data, photos: neuves, rev: (rev || 0) + 1 }, updated_at: new Date().toISOString() }) });
  const ecr = w.ok ? await w.json().catch(() => null) : null;
  if (!Array.isArray(ecr) || ecr.length !== 1) { bilan.sautees.push(`${id} (modifiée entre-temps : rejouer)`); return; }
  bilan.lignes++;
}

(async () => {
  const bilan = { lignes: 0, images: 0, octets: 0, sautees: [] };
  const ids = await lireIds();
  for (const x of ids) await migrerLigne(x, bilan);
  console.log(`${ECRIRE ? 'MIGRÉ' : 'MESURE (rien écrit)'} : ${ids.length} ligne(s) studio, ${bilan.lignes} avec des images en base, ${bilan.images} image(s), ${(bilan.octets / 1048576).toFixed(1)} Mo.`);
  if (bilan.sautees.length) console.log('Sautées (rien écrit pour elles) :\n  ' + bilan.sautees.join('\n  '));
  process.exit(bilan.sautees.length ? 1 : 0);
})().catch((e) => { console.log('Arrêt : ' + (e && e.message)); process.exit(1); });
