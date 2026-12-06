#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA SAUVEGARDE INCRÉMENTALE (5 déc. 2026, lot 2 du chantier « VRM prêt
//  pour des milliers de vendeurs »)
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE `passageSauvegarde` et `restaurerVendeur` (api/_lib/sauvegarde-quotidienne.js)
// sur une fausse base qui respecte `updated_at=gt.` (le déclencheur de R8) et un faux
// seau, 12 jours de suite, avec des écritures, suppressions et créations chaque jour :
//   I1  chaque jour, la restauration (photo complète + incréments) = l'état réel, exactement ;
//   I2  la photo complète d'un vendeur revient une fois par semaine, et les vendeurs sont
//       RÉPARTIS sur la semaine (jamais tous le même jour) ;
//   I3  un jour d'incrément lit beaucoup moins (lignes changées + ids seulement) ;
//   I4  sans le marqueur `app_data_maj_fiable` : photo complète chaque jour, comme avant ;
//   I5  un manifeste d'hier illisible ⇒ photos complètes (jamais un incrément sur une base incertaine) ;
//   I6  le chiffrement reste : un fichier modifié ⇒ la restauration refuse (null), jamais un état faux.
// Aucune donnée réelle : identifiants et contenus inventés.
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };

(async () => {
  const S = await import('file://' + path.join(R, 'api', '_lib', 'sauvegarde-quotidienne.js'));
  if (typeof S.restaurerVendeur !== 'function') { dit(false, 'I0 la restauration (photo complète + incréments) existe'); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const NEUTRE = S.NEUTRE;
  const OWNERS = Array.from({ length: 21 }, (_, i) => `${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`);
  // ── la fausse base ──
  let horloge = Date.parse('2026-12-01T01:00:00Z');
  const lignes = new Map();       // owner|id → { data, updated_at }
  let marqueur = true; let octetsLus = 0; let tardive = null;
  const ecrire = (o, id, data) => lignes.set(o + '|' + id, { data, updated_at: new Date(horloge).toISOString() });
  for (const o of OWNERS) for (let k = 0; k < 40; k++) ecrire(o, `ligne_${k}`, { v: 0, texte: 'x'.repeat(200) });
  for (const o of OWNERS) ecrire(o, 'harvest_1_listings', { lourd: 'y'.repeat(500) });   // famille écartée
  const lire = async (chemin) => {
    const u = new URL('https://base.test/rest/v1/' + chemin);
    if (u.pathname.endsWith('/vinted_accounts')) return [];
    const id = u.searchParams.get('id') || '';
    if (id === 'eq.' + S.ID_MAJ_FIABLE) return marqueur ? [{ depuis: '2026-11-30T00:00:00Z' }] : [];
    const owner = (u.searchParams.get('owner') || '').replace(/^eq\./, '');
    const depuis = (u.searchParams.get('updated_at') || '').replace(/^gt\./, '');
    const exclus = u.searchParams.getAll('id').filter((x) => x.startsWith('not.like.')).map((x) => x.slice(9, -1));
    const sel = u.searchParams.get('select');
    const out = [];
    for (const [k, v] of lignes) {
      const [o, i] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)];
      if (o !== owner || exclus.some((p) => i.startsWith(p))) continue;
      if (depuis && !(v.updated_at > depuis)) continue;
      out.push(sel === 'id' ? { id: i } : { id: i, data: v.data, updated_at: v.updated_at });
    }
    out.sort((a, b) => (a.id < b.id ? -1 : 1));
    octetsLus += JSON.stringify(out).length;
    // Une transaction ouverte AVANT la lecture et validée APRÈS : son `updated_at` est un peu
    // antérieur à l'heure de la copie (2 min) — la marge doit la rattraper le lendemain.
    if (tardive && owner === tardive.owner && sel !== 'id') { const t = tardive; tardive = null; lignes.set(t.owner + '|' + t.id, { data: t.data, updated_at: new Date(horloge - 120000).toISOString() }); }
    return out;
  };
  // ── le faux seau ──
  const seau = new Map(); let panneManifeste = null;
  const stockage = {
    assurerSeau: async () => true,
    deposer: async (c, b) => { seau.set(c, Buffer.from(b)); return true; },
    prendre: async (c) => (panneManifeste && c === panneManifeste ? undefined : seau.has(c) ? seau.get(c) : null),
    lister: async (p) => [...new Set([...seau.keys()].filter((k) => k.startsWith(p)).map((k) => (p ? k.slice(p.length + 1) : k.split('/')[0])))],
    retirer: async (cs) => { for (const c of cs) seau.delete(c); return true; },
  };
  const cle = { source: 'cle-service', secret: 'secret-de-banc-assez-long-pour-hkdf' };
  const etatReel = (o) => [...lignes].filter(([k]) => k.startsWith(o + '|') && !k.slice(k.indexOf('|') + 1).startsWith('harvest_')).map(([k, v]) => ({ id: k.slice(k.indexOf('|') + 1), data: v.data })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const meme = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // ── 12 jours ──
  let ecartsRestau = 0, exemple = '';
  const completesPar = new Map(); const octetsParJour = [];
  for (let d = 0; d < 12; d++) {
    // L'activité du jour : 3 lignes modifiées, 1 supprimée, 1 créée par vendeur (avant la copie de 02:23).
    horloge += 3600000;
    for (const [n, o] of OWNERS.entries()) {
      for (let k = 0; k < 3; k++) { const id = `ligne_${(d * 3 + k + n) % 40}`; if (lignes.has(o + '|' + id)) ecrire(o, id, { v: d + 1, k, texte: 'z'.repeat(200) }); }
      lignes.delete(o + '|' + `ligne_${(d * 7 + n) % 40}`);
      ecrire(o, `nouvelle_${d}`, { cree: d });
    }
    horloge += 3600000;
    octetsLus = 0;
    if (d >= 2 && d <= 9) tardive = { owner: OWNERS[d], id: 'tardive_' + d, data: { tardive: d } };
    const r = await S.passageSauvegarde({ owners: OWNERS, lire, stockage, cle, maintenant: horloge, budgetMs: 1e9, horloge: () => horloge });
    octetsParJour.push({ jour: r.jour, octets: octetsLus, increments: r.increments, copies: r.copies });
    const m = S.dechiffrer(seau.get(S.cheminManifeste(r.jour)), cle.secret);
    for (const o of OWNERS) {
      if ((m.vendeurs[o] || {}).type === 'complete') completesPar.set(o, [...(completesPar.get(o) || []), d]);
      const rest = await S.restaurerVendeur({ stockage, cle, owner: o, jour: r.jour });
      // Le jour même, l'écriture validée APRÈS la copie n'y est pas (normal) ; le lendemain, elle doit y être.
      const attendu = etatReel(o).filter((l) => l.id !== 'tardive_' + d);
      if (!rest || !meme(rest.lignes.map((l) => ({ id: l.id, data: l.data })), attendu)) { ecartsRestau++; if (!exemple) exemple = `${r.jour} ${o} ${rest ? rest.chaine.join('>') : 'null'} ${rest ? rest.lignes.length : 0} vs ${attendu.length}`; }
    }
    horloge += 22 * 3600000;
  }
  dit(ecartsRestau === 0, 'I1 12 jours × 21 vendeurs : la restauration (complète + incréments) = l’état réel, exactement (modifs, suppressions, créations)', exemple);
  const semaine = [...completesPar.values()].every((l) => l.length >= 2 && l.slice(1).every((x, i) => x - l[i] === 7 || (i === 0 && l[0] === 0)));
  const repartition = new Set(OWNERS.map((o) => S.jourDeComplete(o))).size;
  dit(semaine && repartition >= 5, 'I2 une photo complète par vendeur et par semaine, vendeurs répartis sur la semaine', `répartition ${repartition}/7 · ${JSON.stringify([...completesPar.values()].slice(0, 3))}`);
  const premier = octetsParJour[0].octets, suivants = octetsParJour.slice(8);
  const moyenne = suivants.reduce((s, x) => s + x.octets, 0) / suivants.length;
  dit(octetsParJour[0].increments === 0 && suivants.every((x) => x.increments > 0) && moyenne < premier / 2, 'I3 les jours d’incrément lisent beaucoup moins que la photo complète de tous', `1er jour ${premier} o · ensuite ${Math.round(moyenne)} o/jour`);

  // I4 : sans le marqueur, photo complète chaque jour (comme avant).
  marqueur = false; horloge += 3600000;
  const r4 = await S.passageSauvegarde({ owners: OWNERS, lire, stockage, cle, maintenant: horloge, budgetMs: 1e9, horloge: () => horloge });
  dit(r4.increments === 0 && r4.copies === OWNERS.length, 'I4 sans le marqueur de la base : photo complète pour tous, comme avant', JSON.stringify({ inc: r4.increments, copies: r4.copies }));
  marqueur = true; horloge += 24 * 3600000;
  // I5 : le manifeste d'hier illisible ⇒ photos complètes.
  panneManifeste = S.cheminManifeste(r4.jour);
  const r5 = await S.passageSauvegarde({ owners: OWNERS, lire, stockage, cle, maintenant: horloge, budgetMs: 1e9, horloge: () => horloge });
  panneManifeste = null;
  dit(r5.increments === 0 && r5.copies > 0, 'I5 un manifeste des jours d’avant illisible : photos complètes, jamais un incrément sur une base incertaine', JSON.stringify({ inc: r5.increments, copies: r5.copies }));
  // I6 : un maillon modifié ⇒ null.
  const o = OWNERS[3]; horloge += 24 * 3600000;
  const r6 = await S.passageSauvegarde({ owners: OWNERS, lire, stockage, cle, maintenant: horloge, budgetMs: 1e9, horloge: () => horloge });
  const chemin = S.cheminVendeur(r6.jour, o); const b = Buffer.from(seau.get(chemin)); b[b.length - 5] ^= 0xff; seau.set(chemin, b);
  dit((await S.restaurerVendeur({ stockage, cle, owner: o, jour: r6.jour })) === null, 'I6 un fichier modifié : la restauration refuse (rien de faux rendu)');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
