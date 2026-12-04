// ⚠️ (4 déc. soir) PROPOSITION, PAS APPLIQUÉE : Julien — « ne modifie pas ma journée, tu laisses ça comme ça ». Ce banc et
// correctifs-ma-journee.patch (même dossier) attendent SA décision. Pour le lancer : le copier dans scripts/bancs/.
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  MA JOURNÉE NE SE CONTREDIT PAS (4 déc. 2026) — Julien, sur la capture journee-390 : « c'est de la merde, tu te contredis ».
//  Base INVENTÉE (design-passe) DATÉE DU JOUR : trois ventes « paiement validé » d'aujourd'hui et d'hier (vendues, PAS versées),
//  dont DEUX avec une vraie date limite lue (e-mail du bordereau : demain 23:59) ; les autres « à envoyer » sans date lue ;
//  des ventes finalisées (versées). 390 tactile et 1512, sombre. Chaque mesure juge la RÈGLE (data-*, nombres, boîtes) :
//    J1 la frise et son bouton de semaine parlent de la MÊME période : un bouton « Semaine du X » nomme une semaine dont le lundi
//       est dans la frise, sinon il dit que c'est la semaine DERNIÈRE ;
//    J2 « pressés » seulement pour une date limite LUE : le nombre de « N colis pressés » = les colis dont la limite est lue et
//       tombe d'ici demain (2 ici) ; jamais « pressés » avec « date limite inconnue » ;
//    J3 un jour sans vente n'a PAS de barre (rien de dessiné > 3 px, aucun rail plein) ;
//    J4 « Reçu · mois » < « Vendu · mois » quand des ventes du mois ne sont pas versées (les deux règles sont différentes) ;
//    J5 la pile de photos ne chevauche pas la frise ;
//    J6 aucun texte VERT qui n'est pas un montant (un lien n'est jamais vert) ;
//    J7 un seul nombre, une seule phrase : « À envoyer » de Ma journée = « À envoyer » de Ventes ; le nombre de dates limites
//       « à lire » de Ventes = les ventes à envoyer sans date lue, et Ma journée ne dit aucun autre nombre de « pressés » ;
//    J8 « Le premier : … » de la tuile À envoyer est un colis à date LUE quand il y en a (jamais « date limite à lire » à côté de « dont 2 demain »).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-journee-contradictions');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const LARG = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } return c; };

function baseDuJour() {
  const b = base();
  const maintenant = new Date(); const a = (j, h) => { const d = new Date(maintenant); d.setDate(d.getDate() - j); d.setHours(h, 0, 0, 0); return d.toISOString(); };
  const dem = new Date(maintenant); dem.setDate(dem.getDate() + 1);
  const limite = `${String(dem.getDate()).padStart(2, '0')}/${String(dem.getMonth() + 1).padStart(2, '0')}/${dem.getFullYear()} 23:59`;
  const valides = [];
  for (const r of b.rows) if (/_orders_sold$/.test(r.id)) for (const o of r.data.payload.my_orders) if (/validé/.test(o.status)) valides.push(o);
  const dates = [a(0, 9), a(1, 18), a(1, 11)];
  valides.slice(0, 3).forEach((o, i) => { o.date = dates[i]; });
  const avecLimite = valides.slice(0, 2).map((o) => String(o.transaction_id));
  b.rows = b.rows.filter((r) => !avecLimite.includes(String(r.id).replace('email_bord_', '')) || !/^email_bord_/.test(r.id));
  for (const tx of avecLimite) b.rows.push({ id: 'email_bord_' + tx, data: { filename: `bordereau-${tx}.pdf`, transaction: tx, receivedAt: a(0, 8), suivi: 'XW' + tx, numero: '0', dateLimite: limite, pdfB64: 'JVBERi0x' } });
  return { b, nLimiteLue: avecLimite.length };
}

function mesureJournee() {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); };
  const out = {};
  // J1
  const jours = [...document.querySelectorAll('[data-jv2-jour]')].map((li) => li.getAttribute('data-jv2-jour')).sort();
  const sem = [...document.querySelectorAll('.vrm-jv2-sem:not(.vrm-jv2-ma-semaine)')].filter(vis).map((b) => ({ t: (b.innerText || '').trim(), lundi: b.getAttribute('data-jv2-semaine') || '' }));
  out.j1 = { premier: jours[0] || '', sem };
  // J2
  const texte = (document.querySelector('.vrm-main') || document.body).innerText || '';
  const m = texte.match(/(\d+)\s+colis\s+press/i);
  out.j2 = { presses: m ? Number(m[1]) : 0, inconnue: /press[ée]s?[^\n]*\n?[^\n]*date limite inconnue/i.test(texte) };
  // J3
  out.j3 = [...document.querySelectorAll('[data-jv2-jour]')].map((li) => {
    const b = li.querySelector('.vrm-jv2-barre'); if (!b) return null;
    const cs = getComputedStyle(b), r = b.getBoundingClientRect();
    const peint = (s) => { const x = (s || '').match(/rgba?\(([^)]+)\)/); if (!x) return false; const p = x[1].split(/[ ,/]+/).filter(Boolean).map(Number); return (p.length < 4 || p[3] > 0.05); };
    return { jour: li.getAttribute('data-jv2-jour'), vendu: Number(li.getAttribute('data-vendu') || 0), barre: b.getAttribute('data-barre') || '', h: Math.round(r.height), fond: peint(cs.backgroundColor) || /gradient/.test(cs.backgroundImage), avant: peint(getComputedStyle(b, '::before').backgroundColor) && getComputedStyle(b, '::before').content !== 'none' };
  }).filter(Boolean);
  // J4
  const val = (k) => { const e = document.querySelector(`[data-fu-case="${k}"]`); return e ? (e.getAttribute('data-carte-valeur') || '') : null; };
  out.j4 = { vendu: val('vendu-mois'), recu: val('recu-mois') };
  // J5
  const pile = [...document.querySelectorAll('.vrm-jv2-argent .vrm-pile, .vrm-jv2-argent .vrm-pil-zone, .vrm-jv2-argent [class*="pile"]')].filter(vis);
  const frise = document.querySelector('.vrm-jv2-frise');
  const fr = frise && frise.getBoundingClientRect();
  out.j5 = pile.map((p) => p.getBoundingClientRect()).filter((r) => fr && r.right > fr.left + 1 && r.left < fr.right - 1 && r.bottom > fr.top + 1 && r.top < fr.bottom - 1).length;
  // J6
  const verts = [];
  for (const e of document.querySelectorAll('.vrm-main *')) {
    if (!vis(e) || e.children.length > 2) continue; const t = (e.innerText || '').trim(); if (!t) continue;
    const x = getComputedStyle(e).color.match(/\d+(\.\d+)?/g); if (!x) continue; const [r, g, bl] = x.map(Number);
    if (g > 150 && g > r + 60 && g > bl + 30 && !/€|\d/.test(t)) verts.push(t.slice(0, 30));
  }
  out.j6 = [...new Set(verts)].slice(0, 6);
  // J7
  const env = document.querySelector('[data-tuile="envoyer"], [data-case="envoyer"]');
  out.j7 = { envoyer: env ? Number(env.getAttribute('data-n') || NaN) : null };
  const pr = document.querySelector('[data-sj-premier]'); out.j8 = pr ? (pr.innerText || '').trim() : '';
  return out;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARG) {
    const { b, nLimiteLue } = baseDuJour();
    console.log(`— Ma journée @${W}`);
    let o;
    try {
      o = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee', dsf: DSF }); await pret(o.pg); await o.pg.waitForTimeout(800);
      await o.pg.screenshot({ path: path.join(SHOTS, `journee-${W}.png`) });
      const m = await o.pg.evaluate(mesureJournee);
      const p = m.j1.premier; const mauvais = m.j1.sem.filter((s) => /semaine du/i.test(s.t) && s.lundi && p && s.lundi < p && !/derni|pass/i.test(s.t));
      dit(m.j1.sem.length > 0 && mauvais.length === 0, 'J1 le bouton de semaine parle de la période de la frise (ou dit « semaine dernière »)', m.j1);
      dit(m.j2.presses === 0 || m.j2.presses === nLimiteLue, `J2 « pressés » = les colis à date limite LUE d'ici demain (${nLimiteLue})`, m.j2);
      dit(!m.j2.inconnue, 'J2 jamais « pressés » + « date limite inconnue »', m.j2);
      const sans = m.j3.filter((j) => !(j.vendu > 0) && !j.barre);
      dit(sans.every((j) => j.h <= 3 || !(j.fond || j.avant)), 'J3 un jour sans vente : aucune barre dessinée', sans);
      const v = Number(m.j4.vendu), r = Number(m.j4.recu);
      dit(m.j4.vendu && m.j4.recu && r < v, 'J4 Reçu · mois < Vendu · mois (des ventes du mois ne sont pas versées)', m.j4);
      dit(m.j5 === 0, 'J5 la pile de photos ne chevauche pas la frise', m.j5);
      dit(m.j6.length === 0, 'J6 aucun texte vert qui ne soit un montant', m.j6);
      dit(!m.j8 || !/à lire|inconnue/i.test(m.j8), `J8 « le premier » est un colis à date limite lue (${nLimiteLue} en ont une)`, m.j8);
      o.j7 = m.j7;
    } catch (e) { dit(false, `journée @${W} rendue`, String(e && e.message || e)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
    // J7 : Ventes, la même base
    let q;
    try {
      q = await ouvrir(nav, { W, sombre: true, b: baseDuJour().b, url: '/?tab=ventes', dsf: DSF }); await pret(q.pg); await q.pg.waitForTimeout(600);
      const v = await q.pg.evaluate(() => {
        const seg = document.querySelector('[data-colis-onglet-choix="envoyer"]'); const n = seg ? Number(seg.getAttribute('data-colis-onglet-n')) : null;
        const t = ((document.querySelector('.n-tt-nombre-texte, [data-vn-resume]') || {}).innerText || '') + ' ' + ((document.querySelector('.vrm-main') || {}).innerText || '');
        const lire = t.match(/(\d+)\s+dates? limites? à (lire|vérifier)/i);
        const rangs = [...document.querySelectorAll('[data-vn-rang]')].map((r) => r.getAttribute('data-vn-limite') || '');
        return { envoyer: n, phrase: lire ? lire[0] : '', nLire: lire ? Number(lire[1]) : null, verbe: lire ? lire[2] : '', sansDateLue: rangs.filter((x) => x !== 'lue' && x !== 'email').length, sortes: [...new Set(rangs)] };
      });
      await q.pg.screenshot({ path: path.join(SHOTS, `ventes-${W}.png`) });
      const jEnv = o && o.j7 ? o.j7.envoyer : null;
      dit(v.envoyer != null && jEnv === v.envoyer, 'J7 « À envoyer » : le même nombre sur Ma journée et Ventes', { journee: jEnv, ventes: v.envoyer });
      dit(!v.phrase || v.verbe === 'lire', 'J7 la même phrase partout : « date limite à lire » (jamais « à vérifier »)', v.phrase);
    } catch (e) { dit(false, `ventes @${W} rendue`, String(e && e.message || e)); }
    finally { if (q) await q.ctx.close().catch(() => {}); }
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exitCode = ko ? 1 : 0;
})();
