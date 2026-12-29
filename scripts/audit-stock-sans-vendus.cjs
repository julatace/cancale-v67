#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// AUDIT « LE STOCK SANS LES ARTICLES VENDUS » (19 déc. 2026, lot stock-sans-vendus) — EXÉCUTE la règle (src/stockVenteEtat.js)
// sur des données INVENTÉES (dépôt public). Rien de réel, aucun réseau.
// Julien : « Le stock me propose de ranger des articles qui sont vendus, c'est débile. »
//   S1  en ligne, pas vendue                      ⇒ ni vendue ni à vérifier (reste au Stock)
//   S2  masquée par Vinted, pas vendue            ⇒ reste (une absence ou un masquage ne prouve rien)
//   S3  en pause sur Leboncoin (aucune vente)     ⇒ reste
//   S4  préparée (Studio), pas postée             ⇒ reste
//   S5  vendue, colis à poster                    ⇒ 'aexpedier' (jamais à ranger, montrée avec SON N°)
//   S6  vendue et expédiée                        ⇒ 'expedie' (sort du Stock)
//   S7  vendue puis annulée                       ⇒ revient (`revenus`), pas vendue
//   S8  vendue puis retour                        ⇒ revient
//   S9  vente sous ce N° par une AUTRE annonce, l'annonce présente publiée APRÈS ⇒ « à vérifier », reste
//   S10 Vinted dit « vendue » sans transaction    ⇒ « à vérifier », jamais retirée
//   S11 preuve pas lue (null) et aucune publication ⇒ rien n'est vendu (pas su ≠ oui) ; la publication d'Annonces reste lue
//   S12 50 articles au MÊME titre : seule la paire dont l'ANNONCE est prouvée vendue sort ; aucune autre (identité seule)
//   S13 la publication fraîche de Ventes (à expédier) l'emporte sur « parti » (jamais retirée trop tôt)
//   S14 « Depuis ta dernière visite » : 1 retiré, 1 revenu ; première visite ⇒ rien ; pendant l'écran : sorti, revenu, vendu
//   S16 (27 déc.) Vinted a fermé l'ancienne annonce « vendue », une annonce PLUS RÉCENTE sous ce N° est présente ⇒ en vente, rien « à vérifier » ;
//       une annonce plus ANCIENNE ⇒ toujours « à vérifier »
//   S18 (29 déc.) vendue et PARTIE, mais une AUTRE annonce présente porte ce N°, sans date ou plus ancienne ⇒ « à vérifier », jamais retirée
//   S19 (29 déc.) vendu sur Vinted et parti, remis en vente sur Leboncoin/eBay APRÈS la vente (`depuisAutre`) ⇒ « à vérifier » ; avant ⇒ sorti
//   S17 (27 déc.) la liste des ventes pas lue mais SA transaction dit « livrée » ⇒ `partisDit` ; l'état reste 'vendue' (aucune case libérée)
// Preuve : `--mutation=X` réaffaiblit la règle ⇒ au moins un rouge (absence|titre|annulee|remise|autre|ailleurs|envoi|visite|defait).
// Lancer : node scripts/audit-stock-sans-vendus.cjs [--mutation=…]
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let fichier = path.join(RACINE, 'src', 'stockVenteEtat.js');
if (!fs.existsSync(fichier)) { console.log('KO  src/stockVenteEtat.js absent : le Stock ne lit aucune preuve de vente lui-même (il dépend de `vrm_stock_vendus`, clé de l’appareil)'); process.exit(1); }
if (MUT) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'ssv-')); const p = path.join(t, 'stockVenteEtat.js');
  let s = fs.readFileSync(fichier, 'utf8');
  const mod = (a, b) => { if (!s.includes(a)) throw new Error('mutation introuvable : ' + a); s = s.replace(a, b); };
  if (MUT === 'absence') mod("for (const id of aSet(fermeesVendues)) { const k = numDe(id); if (k && !etat.has(k) && !aVerifier.has(k) && !revenus.has(k)) aVerifier.set(k, 'vinted-sans-preuve'); }", "for (const id of aSet(fermeesVendues)) { const k = numDe(id); if (k) poser(k, 'expedie', '', NaN, id); }");
  if (MUT === 'titre') mod("const numDe = (id) => { const f = fiches[str(id)]; return f && f.numero != null ? cle(f.numero) : ''; };", "const numDe = (id) => { const f = fiches[str(id)]; const t = f && f.title; const g = t ? Object.values(fiches).find((x) => x.title === t) : f; return g && g.numero != null ? cle(g.numero) : ''; };");
  if (MUT === 'annulee') mod("if (o && typeof annulee === 'function' && annulee(o)) continue;", '');
  if (MUT === 'remise') mod("if (depuis != null && d.date != null && depuis > d.date && d.etat !== 'aexpedier') { etat.delete(k); aVerifier.set(k, 'remise-en-ligne'); continue; }", '');
  if (MUT === 'ailleurs') mod("const depuis = dv == null ? da : da == null ? dv : Math.max(dv, da);", 'const depuis = dv;');
  if (MUT === 'autre') mod("if (d.etat === 'expedie' && d.items.size && ids.size) { etat.delete(k); aVerifier.set(k, 'autre-annonce'); }", '');
  if (MUT === 'envoi') mod("for (const k of aexp) { if (!k) continue; if (etat.has(k)) { const d = etat.get(k); if (d.etat !== 'aexpedier') d.etat = 'aexpedier'; } else poser(k, 'aexpedier', '', NaN, null); }", '');
  if (MUT === 'defait') mod("...[...aSet(avant.vendus)].filter((k) => !aSet(apres.vendus).has(k) && !e1.has(k) && !p1.has(k))", '');
  if (MUT === 'remis-en-vente') mod("if ([...ids].some((x) => Number(x) > max)) aVerifier.delete(k);", '');
  if (MUT === 'livree') mod("parti({ status: str(p.etat), transaction_user_status: '' })) partisDit.add(k);", 'false) partisDit.add(k);');
  if (MUT === 'visite') mod("const retires = [...e1].filter((k) => !e0.has(k) && (p0.has(k) || v0.has(k))).sort();", 'const retires = [];');
  fs.writeFileSync(p, s); fichier = p;
}
const code = `
  const M = await import(${JSON.stringify(require('url').pathToFileURL(fichier).href)});
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\\s\\-_.]/g, ''); if (/^\\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  const J = 86400000, AUJ = Date.parse('2026-12-19T12:00:00Z');
  const numeros = {};
  for (let n = 1; n <= 12; n++) numeros[String(9000 + n)] = { numero: String(n), title: 'Article ' + n };
  // S12 : 50 articles au même titre, N° 101 à 150, annonces 9101…9150
  for (let n = 101; n <= 150; n++) numeros[String(9000 + n)] = { numero: String(n), title: 'Nike Dunk Low panda 42' };
  numeros['9099'] = { numero: '9', title: 'Article 9 (ancienne annonce)' };   // S9 : la vente sous le N°9 vient d'une AUTRE annonce
  const v = (tx, status, tus, jours) => ({ transaction_id: tx, status, transaction_user_status: tus, date: new Date(AUJ - jours * J).toISOString() });
  const ventes = [
    v(5, 'Bordereau envoyé au vendeur', 'needs_action', 1),
    v(6, "Colis en cours d'acheminement", 'waiting', 3),
    v(7, 'Commande annulée', 'failed', 2),
    v(8, 'Retour initié', 'waiting', 4),
    v(9, 'Commande finalisée', 'completed', 30),
    v(137, 'Bordereau envoyé au vendeur', 'needs_action', 1),
    v(13, "Colis en cours d'acheminement", 'waiting', 2),
  ];
  const paires = [[5, 9005], [6, 9006], [7, 9007], [8, 9008], [9, 9099], [137, 9137], [13, 9012]].map(([tx, item]) => ({ tx: String(tx), uid: '111', item: String(item) }));
  const preuves = { vendus: new Set(['9005', '9006', '9007', '9008', '9099', '9137', '9012']), paires, revenuesItems: new Set(['9007', '9008']) };
  const aExpedier = (o) => o.transaction_user_status === 'needs_action' && /bordereau/i.test(o.status);
  const parti = (o) => !aExpedier(o) && /achemin|finalis/i.test(o.status);
  const annulee = (o) => o.transaction_user_status === 'failed' || /annul|retour/i.test(o.status);
  // Présentes : 1 en ligne, 2 masquée, 9 remise en ligne il y a 5 jours (vendue il y a 30), les 50 identiques.
  const actuelles = new Map([['1', { ids: new Set(['9001']), depuis: AUJ - 20 * J }], ['2', { ids: new Set(['9002']), depuis: AUJ - 40 * J }], ['9', { ids: new Set(['9009']), depuis: AUJ - 5 * J }]]);
  for (let n = 101; n <= 150; n++) actuelles.set(String(n), { ids: new Set([String(9000 + n)]), depuis: AUJ - 10 * J });
  const base = { preuves, ventes, numeros, publies: new Set(), aExpPub: new Set(), actuelles, fermeesVendues: new Set(['9010']), aExpedier, parti, annulee, cle };
  const ev = M.etatsVenteStock(base);
  const e = (k) => (ev.etat.get(k) || {}).etat || null;
  const r = {};
  r.s1 = !ev.vendus.has('1') && !ev.aVerifier.has('1');
  r.s2 = !ev.vendus.has('2') && !ev.aVerifier.has('2');
  r.s3 = !ev.vendus.has('3');   // N°3 : en pause sur Leboncoin, aucune vente nulle part
  r.s4 = !ev.vendus.has('4');   // N°4 : préparé au Studio, pas posté
  r.s5 = e('5') === 'aexpedier' && ev.aExpedier.has('5') && !ev.expedies.has('5');
  r.s6 = e('6') === 'expedie' && ev.expedies.has('6') && !ev.aExpedier.has('6');
  r.s7 = !ev.vendus.has('7') && ev.revenus.has('7');
  r.s8 = !ev.vendus.has('8') && ev.revenus.has('8');
  r.s9 = !ev.vendus.has('9') && ev.aVerifier.get('9') === 'remise-en-ligne';
  r.s10 = !ev.vendus.has('10') && ev.aVerifier.get('10') === 'vinted-sans-preuve';
  const pasSu = M.etatsVenteStock({ ...base, preuves: null });
  r.s11a = pasSu.vendus.size === 0 && pasSu.su === false;
  const pub = M.etatsVenteStock({ ...base, preuves: null, publies: new Set(['11']) });
  r.s11b = pub.vendus.has('11') && (pub.etat.get('11') || {}).etat === 'vendue';
  const pub2 = M.etatsVenteStock({ ...base, publies: new Set(['7']) });
  r.s11c = !pub2.vendus.has('7');   // la publication vieille ne refait pas vendue une vente annulée relue
  const id50 = [...Array(50)].map((_, i) => String(101 + i)).filter((k) => ev.vendus.has(k));
  r.s12 = id50.length === 1 && id50[0] === '137';
  const pubExp = M.etatsVenteStock({ ...base, aExpPub: new Set(['12']) });
  r.s13 = (pubExp.etat.get('12') || {}).etat === 'aexpedier' && e('12') === 'expedie';
  // S15 (26 déc.) : vendue, mais l'état d'envoi pas lu (la vente n'est plus dans les ventes de la coque) ⇒ « à vérifier », jamais « à expédier ».
  const pasLu = M.etatsVenteStock({ ...base, ventes: ventes.filter((v) => String(v.transaction_id) !== '6') });
  r.s15 = (pasLu.etat.get('6') || {}).etat === 'vendue' && pasLu.vendus.has('6') && !pasLu.aExpedier.has('6') && !!pasLu.envoiPasLu && pasLu.envoiPasLu.has('6') && pasLu.restants.has('6') && [...pasLu.aExpedier].sort().join() === '137,5';
  // S16 : N°10, annonce 9010 fermée « vendue » ; une annonce 9910 (plus récente) puis 8010 (plus ancienne) présente sous ce N°.
  const avec = (id) => M.etatsVenteStock({ ...base, numeros: { ...numeros, [id]: { numero: '10' } }, actuelles: new Map([...actuelles, ['10', { ids: new Set([id]), depuis: null }]]) });
  r.s16 = !avec('9910').aVerifier.has('10') && !avec('9910').vendus.has('10') && avec('8010').aVerifier.get('10') === 'vinted-sans-preuve';
  // S18 : N°6 vendu (annonce 9006) et parti ; une AUTRE annonce 8006 présente sous le N°6, date inconnue puis plus ancienne.
  const autre = (depuis) => M.etatsVenteStock({ ...base, numeros: { ...numeros, '8006': { numero: '6' } }, actuelles: new Map([...actuelles, ['6', { ids: new Set(['8006']), depuis }]]) });
  r.s18 = [null, AUJ - 60 * J].every((dp) => { const x = autre(dp); return !x.expedies.has('6') && !x.vendus.has('6') && x.aVerifier.get('6') === 'autre-annonce'; })
    && e('6') === 'expedie';
  // S19 : N°6 vendu sur Vinted (il y a 3 j) et parti ; sur Leboncoin sous le N°6, mis en ligne il y a 1 j (après) puis il y a 30 j (avant).
  const ailleurs = (depuisAutre) => M.etatsVenteStock({ ...base, actuelles: new Map([...actuelles, ['6', { ids: new Set(), depuis: null, depuisAutre }]]) });
  r.s19 = ailleurs(AUJ - 1 * J).aVerifier.get('6') === 'remise-en-ligne' && !ailleurs(AUJ - 1 * J).expedies.has('6') && ailleurs(AUJ - 30 * J).expedies.has('6');
  // S17 : la vente 6 absente de la liste ; sa transaction dit « livrée », puis « bordereau envoyé ».
  const dit6 = (etat) => M.etatsVenteStock({ ...base, ventes: ventes.filter((v) => String(v.transaction_id) !== '6'), parti: (o) => /livr|achemin|finalis/i.test(o.status), preuves: { ...preuves, paires: paires.map((p) => (p.tx === '6' ? { ...p, etat } : p)) } });
  r.s17 = !!dit6('Commande livrée !').partisDit && dit6('Commande livrée !').partisDit.has('6') && dit6('Commande livrée !').etat.get('6').etat === 'vendue' && !dit6('Bordereau envoyé au vendeur').partisDit.has('6');
  // S14
  const img0 = M.imageStock({ presents: ['1', '2', '5', '6'], expedies: [], vendus: ['6'] });
  const d = M.depuisDerniereVisite(img0, { presents: ['1', '2', '5', '7'], expedies: ['6'] });
  r.s14a = !!d && d.retires.join() === '6' && d.revenus.join() === '';
  const d2 = M.depuisDerniereVisite(M.imageStock({ presents: ['1'], expedies: ['7'], vendus: [] }), { presents: ['1', '7'], expedies: [] });
  r.s14b = !!d2 && d2.revenus.join() === '7';
  r.s14c = M.depuisDerniereVisite(null, { presents: ['1'], expedies: ['6'] }) === null;
  const ch = M.changementsStock(M.imageStock({ presents: ['1', '5'], expedies: [], vendus: ['5'] }), M.imageStock({ presents: ['1', '7'], expedies: ['5'], vendus: ['1'] }));
  r.s14d = ch.sortis.join() === '5' && ch.aExpedier.join() === '1';
  // S14e : la vente du 6 (à expédier) est DÉFAITE (annulée) avant que son annonce soit relue : « revenu », jamais disparu sans un mot.
  const ch2 = M.changementsStock(M.imageStock({ presents: ['1'], expedies: [], vendus: ['6'] }), M.imageStock({ presents: ['1'], expedies: [], vendus: [] }));
  const d3 = M.depuisDerniereVisite(M.imageStock({ presents: ['1'], expedies: [], vendus: ['6'] }), { presents: ['1'], expedies: [], vendus: [] });
  const ch3 = M.changementsStock(M.imageStock({ presents: ['1'], expedies: [], vendus: ['6'] }), M.imageStock({ presents: ['1'], expedies: ['6'], vendus: [] }));
  r.s14e = ch2.revenus.join() === '6' && !!d3 && d3.revenus.join() === '6' && ch3.revenus.join() === '' && ch3.sortis.join() === '6';
  console.log(JSON.stringify(r));
`;
const out = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop());
let ko = 0;
const LIB = {
  s1: 'S1 en ligne, pas vendue : reste', s2: 'S2 masquée par Vinted : reste', s3: 'S3 en pause sur Leboncoin : reste', s4: 'S4 préparée au Studio : reste',
  s5: 'S5 vendue, à poster : « à expédier »', s6: 'S6 vendue et expédiée : sort du Stock', s7: 'S7 annulée : revient', s8: 'S8 retour : revient',
  s9: 'S9 remise en ligne après la vente : « à vérifier », reste', s10: 'S10 Vinted dit vendue sans preuve : « à vérifier »',
  s11a: 'S11 preuve pas lue, rien publié : rien de vendu', s11b: 'S11 la publication d’Annonces reste lue', s11c: 'S11 une vieille publication ne refait pas vendue une vente annulée',
  s15: 'S15 vendue, envoi pas lu : « à vérifier », jamais « à expédier » (le nombre de Colis)',
  s12: 'S12 50 articles au même titre : seul le N° dont l’ANNONCE est vendue', s13: 'S13 la publication de Ventes « à expédier » l’emporte sur « parti »',
  s16: 'S16 remis en vente sous une annonce plus récente : rien « à vérifier »', s17: 'S17 la transaction dit « livrée » : envoi su, aucune case libérée là-dessus',
  s19: 'S19 vendu sur Vinted, remis en vente sur Leboncoin/eBay après la vente : « à vérifier », jamais sorti en silence',
  s18: 'S18 vendu et parti, une AUTRE annonce présente sous ce N° (date inconnue ou plus ancienne) : « à vérifier », jamais retiré',
  s14a: 'S14 depuis la dernière visite : 1 retiré', s14b: 'S14 depuis la dernière visite : 1 revenu', s14c: 'S14 première visite : rien dit', s14d: 'S14 pendant l’écran : sorti, vendu', s14e: 'S14 vente défaite (annulée) avant la relecture : « revenu », jamais disparu en silence',
};
for (const [k, l] of Object.entries(LIB)) { const ok = out[k] === true; if (!ok) ko++; console.log((ok ? 'OK  ' : 'KO  ') + l); }
console.log(ko ? `\n${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\naudit-stock-sans-vendus : tout est vert');
process.exit(ko ? 1 : 0);
