require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ARGENT SIMPLE (1er déc., lot argent-simple) — docs/passation/2026-12-01-argent-simple.md
//      npm run build && BANC_PORT=4797 node scripts/bancs/argent-simple.cjs
//  Julien : « simple mais beau », compréhensible par un débutant en 3 secondes. La MÊME forme que « Clôturer l'année »
//  pour le reste d'Argent, sans changer une règle ni un chiffre. Base INVENTÉE (`volume` d'aujourdhui-propre : 3 comptes,
//  150 ventes, des modèles et tailles revendus), 390 tactile et 1512, clair et sombre. On juge la RÈGLE (data-*, boîtes
//  rendues, couleurs calculées), jamais un libellé seul :
//    R  Mois (Résumé) : le chiffre du mois (`[data-v2-argent-recu]`) passe AVANT la carte des seuils (DAC7) ; les rapports
//       du bas tiennent en 3 rangées au plus (`#compta-detail` : replis de premier niveau visibles) ;
//    S  Statistiques : « Vendu en … » (`[data-ps-mois]`) est en tête, au-dessus des choix ; UN seul rang de sélecteurs
//       (segments, menus) dans la tête de Pilotage — sur l'ancien écran, deux rangées empilées au téléphone ;
//    F  Factures, sans aucune vente Pro : aucun bouton plein « Nouvelle facture » visible ; l'état vide beau
//       (`[data-fac-vide-beau]`) porte son geste ; aucun « (0) » ni bouton « Chercher » ; AVEC une vente Pro inventée
//       (`email_sale_*`, `pro: true`) : le plein revient (UN seul) ;
//    P  Prix qui marche : aucun « médian » visible ; le chiffre a UNE ligne de couverture (`[data-pm-couverture]`, « sur N »)
//       et rien d'autre de visible sous lui hors « Pourquoi ? » ; aucune taille ni texte en vert ;
//    J  (2 déc., lot argent-v2 — « je ne veux plus de texte ») Factures : aucun jargon visible au premier niveau (PDP, CAMT,
//       Factur-X, e-reporting, EN 16931, CII, UBL) ; « Facturation électronique » est UNE rangée qui ouvre sa feuille pas à pas
//       (la carte d'avant dedans, la réforme sous « En savoir plus », replié) ; le seuil de TVA est un anneau (role=meter) ;
//    T  Prix : le TOP 3 est rendu en cartes (`[data-pm-top-carte]`, min(3, références)) ; aucune fourchette « de X à X »
//       visible (ni texte « de 102 à 102 € », ni `[data-pm-plage]` à bornes égales) ; un graphique (`[data-pm-graphe]`) ;
//    C  partout : ni orange, ni ambre, ni bleu vif, ni violet dans les textes et fonds visibles ; la page ne déborde pas ;
//       aucune erreur JS.
//  `SHOTS=dossier` garde les captures (regarde-les) ; `BANC_DIST=…` juge un autre build (le code d'avant doit rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { baseVolume } = require('./aujourdhui-propre.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-argent-simple');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TAILLES = liste('TAILLES', '390,1512'), THEMES = liste('THEMES', 'clair,sombre'), ECRANS = liste('ECRANS', 'resume,stats,factures,prix');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };

// Une vente Pro INVENTÉE (la forme lue par src/FacturePro.jsx `relireFactures` : `email_sale_*`, `data.pro = true`).
const avecVentePro = (b) => { b.rows.push({ id: 'email_sale_banc_pro_1', data: { pro: true, transaction: '990001', nomComplet: 'Atelier inventé SARL', adresse: '1 rue Inventée 75000 Paris', email: 'pro@exemple.invalid',
  account: 'vendeur_1', designation: 'Paire inventée 42', prix: '120.00', receivedAt: new Date(Date.now() - 2 * 86400000).toISOString(), uid: '1', pseudo: 'atelier_invente' } }); return b; };

async function ouvrir(nav, { taille, sombre, b }) {
  const W = Number(taille);
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: W < 600 ? 390 : 1512, sombre, b, url: '/?tab=ventes' });
  if (W < 600) { try { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } }); } catch (_) {} }
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  return { ctx, pg, erreurs };
}
async function calme(pg) {
  let avant = '', egaux = 0;
  for (let k = 0; k < 18 && egaux < 2; k++) { await pg.waitForTimeout(1200); const s = await pg.evaluate(() => { const e = document.querySelector('.vrm-main'); return e ? e.innerText : ''; }); if (s && s === avant) egaux++; else egaux = 0; avant = s; }
  await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
  await pg.waitForTimeout(400);
}
async function aller(pg, ecran) {
  const url = { resume: '/?tab=argent', stats: '/?tab=stats', factures: '/?tab=invoices', prix: '/?tab=stats' }[ecran];
  await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' });
  await calme(pg);
  if (ecran === 'prix') {
    await pg.evaluate(() => { const b = document.querySelector('[data-v2-stats-prix]') || [...document.querySelectorAll('button,a')].find((x) => /Prix qui marche/.test(x.innerText)); if (b) b.click(); });
    await pg.waitForSelector('[data-prix-marche]', { timeout: 20000 }).catch(() => {});
    await calme(pg);
  }
}
async function capture(pg, nom, taille) {
  const W = Number(taille) < 600 ? 390 : 1512;
  const h = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return Math.max(m ? m.scrollHeight : 0, document.documentElement.scrollHeight); });
  await pg.setViewportSize({ width: W, height: Math.min(h + 120, 6000) }); await pg.waitForTimeout(700);
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
  await pg.setViewportSize({ width: W, height: W < 600 ? 844 : 950 }); await pg.waitForTimeout(300);
}

// Les mesures, dans la page.
const MESURE = (ecran) => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; if (x.tagName === 'DETAILS' && !x.open && x !== e && !e.closest('summary')) { const s = x.querySelector(':scope > summary'); if (!s || !s.contains(e)) return false; } } return true; };
  const main = document.querySelector('.vrm-main') || document.body;
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s || ''); return m && (m[4] == null || +m[4] > 0.15) ? [+m[1], +m[2], +m[3]] : null; };
  const teinte = (c) => { const [r, g, b] = c.map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; const l = (mx + mn) / 2; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0; if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); } if (h < 0) h += 360; return { h, s, l }; };
  const famille = (c) => { if (!c) return ''; const { h, s, l } = teinte(c); if (s < 0.35 || l < 0.12 || l > 0.94) return ''; if (h >= 18 && h < 50) return 'orange/ambre'; if (h >= 195 && h < 255) return 'bleu'; if (h >= 255 && h < 320) return 'violet'; if (h >= 90 && h < 170) return 'vert'; return ''; };
  const racine = ecran === 'prix' ? document.querySelector('[data-prix-marche]') : ecran === 'factures' ? document.querySelector('[data-argent-factures]') : main;
  const interdits = [], verts = [];
  if (racine) for (const e of racine.querySelectorAll('*')) {
    if (!vu(e) || e.closest('svg,img,picture,[data-logo-site],.n-logo-site,.vrm-logo-site')) continue;
    const aTexte = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const cs = getComputedStyle(e);
    const fc = aTexte ? famille(rgb(cs.color)) : ''; const fb = famille(rgb(cs.backgroundColor));
    for (const f of [fc, fb]) { if (!f) continue; const quoi = (e.innerText || e.className || e.tagName).toString().trim().slice(0, 40); if (f === 'vert') verts.push(quoi); else interdits.push(f + ' : ' + quoi); }
  }
  const W = document.documentElement.clientWidth;
  const r = { deborde: document.documentElement.scrollWidth > W + 1, interdits: [...new Set(interdits)].slice(0, 10), verts: [...new Set(verts)].slice(0, 10) };
  const top = (e) => (e ? Math.round(e.getBoundingClientRect().top + (window.scrollY || 0)) : null);
  if (ecran === 'resume') {
    // (4 déc., F9) Un onglet = une question : le chiffre du mois est le GRAND chiffre de l'onglet ouvert (`data-arg-grand`) ;
    // un build d'avant n'a que le reçu (`data-v2-argent-recu`).
    const recu = [...document.querySelectorAll('[data-v2-argent-mois] [data-arg-grand]')].find(vu) || document.querySelector('[data-v2-argent-recu]');
    const seuils = [...document.querySelectorAll('[data-argent-vue="resume"] [data-alerte-seuil], [data-argent-vue="resume"] [data-alertes-seuils]')].find(vu) || null;
    r.recu = top(recu); r.seuils = top(seuils);
    const det = document.querySelector('#compta-detail > .vrm-compta-replis');
    r.rapports = det ? [...det.children].filter((x) => x.tagName === 'DETAILS' && vu(x)).length : null;
    r.rapportsTitres = det ? [...det.children].filter((x) => x.tagName === 'DETAILS' && vu(x)).map((x) => (x.querySelector('summary') || x).innerText.split('\n')[0].trim()) : [];
  }
  if (ecran === 'stats') {
    const tete = document.querySelector('[data-stats-pilotage]');
    const mois = document.querySelector('[data-ps-mois]');
    const choix = tete ? [...tete.querySelectorAll('[role="radiogroup"], [role="tablist"], .n-segmente, select')].filter(vu) : [];
    const garder = choix.filter((e) => !choix.some((o) => o !== e && o.contains(e)));
    // la tête : jusqu'à la 1re carte de contenu
    const premiereCarte = tete ? [...tete.querySelectorAll('.n-carte, section.n-carte')].find(vu) : null;
    const limite = premiereCarte ? premiereCarte.getBoundingClientRect().top : Infinity;
    const rangs = [];
    for (const e of garder) { const b = e.getBoundingClientRect(); if (b.top >= limite) continue; const c = b.top + b.height / 2; if (!rangs.some((y) => Math.abs(y - c) < 16)) rangs.push(c); }
    r.rangs = rangs.length; r.mois = top(mois); r.moisVu = vu(mois); r.premierChoix = garder.length ? top(garder[0]) : null;
    r.moisValeur = mois ? mois.getAttribute('data-ps-mois') : null;
  }
  if (ecran === 'factures') {
    const part = document.querySelector('[data-argent-factures]') || main;
    r.pleins = [...part.querySelectorAll('[data-fac-principal], [data-v2-principal="facture"]')].filter(vu).length;
    const vide = part.querySelector('[data-fac-vide-beau]');
    r.videBeau = vu(vide); r.videGeste = !!(vide && [...vide.querySelectorAll('[data-fac-vide-geste]')].some(vu));
    r.ventesPro = (part.querySelector('[data-fac-ventes-pro]') || { getAttribute: () => null }).getAttribute('data-fac-ventes-pro');
    const textes = [...part.querySelectorAll('*')].filter((e) => vu(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    r.zero = textes.filter((e) => /\(\s*0\s*\)/.test(e.innerText)).map((e) => e.innerText.slice(0, 40)).slice(0, 4);
    r.chercher = [...part.querySelectorAll('button')].filter((b) => vu(b) && /^\s*chercher\s*$/i.test(b.innerText)).length;
    // J : le jargon, au premier niveau (hors feuille, hors repli fermé)
    const zone = [document.querySelector('[data-argent-factures]'), document.querySelector('[data-argent-vue="factures"]')].filter(Boolean);
    const JARGON = /\b(PDP|CAMT|Factur-?X|e-?reporting|EN\s?16931|CII|UBL)\b/i;
    r.jargon = [];
    for (const z of zone) for (const e of z.querySelectorAll('*')) { if (!vu(e) || e.closest('[role="dialog"]')) continue; const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '); if (JARGON.test(t)) r.jargon.push(t.trim().slice(0, 50)); }
    r.jargon = [...new Set(r.jargon)].slice(0, 6);
    r.feRangee = !!(vu(document.querySelector('[data-fe-ouvrir]')) && !vu(document.querySelector('[data-fe-carte]')));
    const st = document.querySelector('[data-seuil-tva]');
    r.tvaAnneau = st ? !!(vu(st.querySelector('[role="meter"] svg circle'))) : null;
  }
  if (ecran === 'prix') {
    const pm = document.querySelector('[data-prix-marche]');
    const textes = pm ? [...pm.querySelectorAll('*')].filter((e) => vu(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) : [];
    r.median = textes.filter((e) => /m[ée]dian/i.test([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(''))).map((e) => e.innerText.slice(0, 50)).slice(0, 4);
    const chiffre = pm && pm.querySelector('[data-pm-chiffre]');
    const carte = chiffre && (chiffre.closest('.n-carte') || chiffre.parentElement);
    r.couverture = !!(pm && vu(pm.querySelector('[data-pm-couverture]')));
    r.couvertureTexte = r.couverture ? pm.querySelector('[data-pm-couverture]').innerText : '';
    // sous le chiffre, hors « Pourquoi ? » : combien de lignes de texte visibles
    r.lignesSous = null;
    if (carte) { let n = 0; for (const e of carte.querySelectorAll('p, div, span')) { if (!vu(e) || e === chiffre || chiffre.contains(e) || e.closest('summary') || e.closest('details:not([open])') || e.closest('figure, .n-anneau')) continue;   // (2 déc.) le graphique et l'anneau ne sont pas des phrases if (![...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) continue;
      if (e.getBoundingClientRect().top <= chiffre.getBoundingClientRect().top) continue; const cs = getComputedStyle(e); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; n += Math.max(1, Math.round(e.getBoundingClientRect().height / lh)); } r.lignesSous = n; }
    r.lignes = pm ? pm.querySelectorAll('[data-pm-ligne]').length : 0;
    // T : le top 3, la fourchette « de X à X », le graphique
    r.top = pm ? [...pm.querySelectorAll('[data-pm-top-carte]')].filter(vu).length : 0;
    r.fourchetteEgale = textes.filter((e) => { const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(''); const m = /(\d[\d,.]*)\s*(?:€\s*)?(?:à|–|-)\s*(\d[\d,.]*)/.exec(t); return m && m[1] === m[2]; }).map((e) => e.innerText.slice(0, 40)).slice(0, 4);
    // …et dans les modèles repliés aussi (une fourchette cachée par un repli reste une fourchette écrite)
    if (pm) for (const e of pm.querySelectorAll('[data-pm-plage]')) { const m = /(\d[\d,.]*)\D+(\d[\d,.]*)/.exec(e.textContent); if (m && m[1] === m[2]) r.fourchetteEgale.push('replié : ' + e.textContent); }
    r.graphe = !!(pm && vu(pm.querySelector('[data-pm-graphe]')));
    r.tailleVerte = pm ? [...pm.querySelectorAll('[data-pm-taille], span')].filter((e) => vu(e) && /^T\d/.test(e.innerText.trim()) && famille(rgb(getComputedStyle(e).color)) === 'vert').length : 0;
  }
  return r;
};

async function unTour(nav, taille, sombre, ecran, b, suffixe = '') {
  const ou = `${ecran}${suffixe} ${taille} ${sombre ? 'sombre' : 'clair'}`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { taille, sombre, b });
  try {
    await calme(pg);
    await aller(pg, ecran);
    const m = await pg.evaluate(MESURE, ecran);
    await capture(pg, `argent-simple-${ecran}${suffixe}-${taille}-${sombre ? 'sombre' : 'clair'}`, taille);
    const tel = Number(taille) < 600;
    if (ecran === 'resume') {
      dit(m.recu != null, `R ${ou} : le chiffre du mois est rendu`);
      dit(m.recu != null && (m.seuils == null || m.recu < m.seuils), `R ${ou} : le chiffre du mois passe avant la carte des seuils (chiffre ${m.recu}, seuils ${m.seuils})`);
      dit(m.rapports != null && m.rapports >= 1 && m.rapports <= 3, `R ${ou} : les rapports du bas tiennent en 3 rangées au plus (${m.rapports})`, m.rapportsTitres);
      // Un groupe ouvert montre ses rapports (les mêmes cartes, rien de perdu), et `ouvrirRepliCompta` y mène.
      const ouvert = await pg.evaluate(() => { const g = document.querySelector('[data-compta-groupe="gains"]'); if (!g) return null; g.open = true;
        const vu = (e) => !!e && e.getClientRects().length > 0; return ['compta-benefice', 'compta-ca', 'compta-delai', 'compta-porte-monnaie'].filter((id) => vu(document.querySelector(`[data-compta-repli="${id}"] > summary`))).length; });
      if (m.rapports === 3) dit(ouvert === 4, `R ${ou} : « Gains et versements » ouvert montre ses 4 rapports (${ouvert})`);
      if (m.rapports === 3) await capture(pg, `argent-simple-resume-ouvert-${taille}-${sombre ? 'sombre' : 'clair'}`, taille);
    }
    if (ecran === 'stats') {
      dit(m.moisVu, `S ${ou} : « Vendu en … » est en tête (${m.moisValeur === '' ? 'pas su ⇒ —' : m.moisValeur})`);
      dit(m.moisVu && m.premierChoix != null && m.mois < m.premierChoix, `S ${ou} : le chiffre du mois passe au-dessus des choix`, { mois: m.mois, choix: m.premierChoix });
      dit(m.rangs === 1, `S ${ou} : UN seul rang de sélecteurs dans la tête (${m.rangs})`);
    }
    if (ecran === 'factures') {
      if (suffixe) {
        dit(m.ventesPro && Number(m.ventesPro) > 0, `F ${ou} : la vente Pro inventée est lue (${m.ventesPro})`);
        dit(m.pleins === 1, `F ${ou} : avec une vente Pro, UN bouton plein « Nouvelle facture » (${m.pleins})`);
        dit(!m.videBeau, `F ${ou} : avec une vente Pro, l'état vide ne dit pas « Aucune facture à faire »`);
      } else {
        dit(m.pleins === 0, `F ${ou} : sans vente Pro, aucun bouton plein « Nouvelle facture » (${m.pleins})`);
        dit(m.videBeau && m.videGeste, `F ${ou} : l'état vide « Aucune facture à faire » porte son geste`, { vide: m.videBeau, geste: m.videGeste });
      }
      dit(!m.zero.length, `F ${ou} : aucun « (0) »`, m.zero);
      dit(m.chercher === 0, `F ${ou} : la recherche est simple (aucun bouton « Chercher »)`);
      dit(!m.jargon.length, `J ${ou} : aucun jargon visible au premier niveau`, m.jargon);
      dit(m.feRangee, `J ${ou} : « Facturation électronique » est UNE rangée (la carte est dans sa feuille)`);
      dit(m.tvaAnneau !== false, `J ${ou} : le seuil de TVA est un anneau (${m.tvaAnneau == null ? 'pas su ⇒ tu' : 'rendu'})`);
      if (!suffixe && m.feRangee) {
        await pg.click('[data-fe-ouvrir]');
        await pg.waitForSelector('[data-fe-feuille] [data-fe-carte]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(700);
        const f = await pg.evaluate(() => { const d = document.querySelector('[data-fe-feuille]'); const s = d && d.querySelector('[data-fe-savoir]');
          return { carte: !!(d && d.querySelector('[data-fe-carte]')), savoirFerme: !!(s && !s.open), reforme: !!(s && s.querySelector('[data-reforme]')), etapes: d ? d.querySelectorAll('.ars-fe-etape').length : 0 }; });
        dit(f.carte && f.etapes === 3, `J ${ou} : la feuille montre la carte en 3 étapes`, f);
        dit(f.savoirFerme && f.reforme, `J ${ou} : la réforme est sous « En savoir plus », replié`, f);
        await pg.screenshot({ path: path.join(SHOTS, `argent-simple-factures-feuille-${taille}-${sombre ? 'sombre' : 'clair'}.png`) });
      }
    }
    if (ecran === 'prix') {
      dit(m.lignes > 0, `P ${ou} : la base d'exemple a des modèles et tailles (${m.lignes})`);
      dit(!m.median.length, `P ${ou} : aucun « médian » visible`, m.median);
      dit(m.couverture && /\d/.test(m.couvertureTexte), `P ${ou} : le chiffre a sa ligne de couverture (« ${m.couvertureTexte} »)`);
      dit(m.lignesSous != null && m.lignesSous <= 2, `P ${ou} : sous le chiffre, une ligne (et « Pourquoi ? ») — ${m.lignesSous} ligne(s) visibles`);
      dit(m.tailleVerte === 0, `P ${ou} : aucune taille en vert (${m.tailleVerte})`);
      dit(m.top === Math.min(3, m.lignes), `T ${ou} : le top 3 est rendu en cartes (${m.top})`);
      dit(!m.fourchetteEgale.length, `T ${ou} : aucune fourchette « de X à X »`, m.fourchetteEgale);
      dit(m.graphe, `T ${ou} : un graphique des ventes par modèle`);
      // un modèle déplié : ses tailles en rangées compactes (capture regardée)
      await pg.evaluate(() => { const d = document.querySelector('.n-pm-modele'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(SHOTS, `argent-simple-prix-ouvert-${taille}-${sombre ? 'sombre' : 'clair'}.png`) });
      dit(!m.verts.length, `P ${ou} : aucun texte vert (aucun écart positif ici)`, m.verts);
    }
    dit(!m.interdits.length, `C ${ou} : ni orange, ni ambre, ni bleu, ni violet`, m.interdits);
    dit(!m.deborde, `C ${ou} : la page ne déborde pas en largeur`);
    dit(!erreurs.length, `C ${ou} : aucune erreur JS`, erreurs);
    if (tel) void 0;
  } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const taille of TAILLES) for (const t of THEMES) for (const ecran of ECRANS) {
      await unTour(nav, taille, t === 'sombre', ecran, baseVolume());
      if (ecran === 'factures') await unTour(nav, taille, t === 'sombre', ecran, avecVentePro(baseVolume()), '-pro');
    }
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} argent-simple : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
