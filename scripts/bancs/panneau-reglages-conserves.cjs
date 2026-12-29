// ════════════════════════════════════════════════════════════════════════════
//  BANC — les réglages des automatisations survivent au panneau simple (12 déc.)
//
//  Julien (12 déc.) : les ~15 automatisations sont rangées en 4 groupes dans Paramètres, UN interrupteur par rangée,
//  enregistré tout de suite, plus de « Enregistrer » ; « chaque réglage existant est repris, sa valeur gardée ;
//  défauts éteints ; la confirmation d'avant reste ».
//  Ce banc sert au VRAI panneau et au VRAI fond (scripts/bancs/_pont-panneau.cjs) des réglages POSÉS (inventés) dans
//  la ligne `main` de la base, puis vérifie :
//    R1. chaque automatisation d'avant a SA rangée dans un des 4 groupes de Paramètres ;
//    R2. l'interrupteur de chaque rangée dit l'état ENREGISTRÉ (allumé / éteint), sans exception ;
//    R3. un texte changé s'enregistre seul (sans « Enregistrer ») — et RIEN d'autre ne bouge : l'état allumé/éteint de
//        la section reste le sien, chaque autre section garde chacune de ses valeurs ;
//    R4. allumer une section éteinte demande « Oui, allumer » comme avant ; rien n'est écrit avant ce toucher ;
//    R5. un onglet rangé qui nommait une page retirée (« file », « sante ») est réécrit vers l'Accueil (jamais une page vide).
//  Tout est inventé (dépôt public). `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const P = require(path.join(__dirname, '_pont-panneau.cjs'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// Les réglages posés (inventés), sous la forme que le fond lit (`vinted_bleam.comptes[uid][section]`, etc.).
const BLEAM = {
  agent: { actif: true }, relanceOffres: { actif: false }, lotFavoris: { actif: true }, brouillonsAuto: { actif: false },
  bordereau: { actif: true, colissimo: 'boite' }, msgVente: { actif: false, textes: ['Merci {pseudo}, je prépare le colis.'] },
  msgFinalise: { actif: true, textes: ['Bonne journée !'] }, msgRelais: { actif: false, textes: ['Ton colis est au relais.'], heures: 12 },
  msgEvaluation: { actif: true, textes: ['Un petit mot ?'], heures: 48 }, eval5: { actif: false, textes: ['Merci !'] },
  stockAuto: { actif: true, stock: { 120: 3 } }, cycle: { actif: false, strategie: 'anti' }, favoris: { actif: true, noteMin: 3 },
  sauvegarde: { actif: false }, dressing: { actif: true },
};
const MAIN = { vinted_bleam: { comptes: { [P.UID]: BLEAM } }, vinted_offres_auto: true, vinted_offres_paliers: { actif: false, remiseMax: 30 },
  vinted_baisse_regle: { comptes: { [P.UID]: { actif: true, pct: 10, jours: 14 } } } };
// Ce que chaque rangée doit dire (id de la rangée → allumée ?).
const ATTENDU = { agent: true, relance: false, lot: true, brouillons: false, offres: true, paliers: false, baisse: true,
  'av-bordereau': true, 'av-msgVente': false, 'av-msgFinalise': true, 'av-msgRelais': false, 'av-msgEvaluation': true, 'av-eval5': false,
  stockauto: true, cycle: false, favfiltres: true, sauvegarde: false, dressing: true };
// Les automatisations d'avant (la liste de gauche de la page « Automatisations » de la 5.620).
const AVANT = ['agent', 'favoris', 'reponses', 'relance', 'lot', 'brouillons', 'offres', 'paliers', 'baisse', 'apresvente', 'stockauto', 'cycle', 'favfiltres', 'sauvegarde', 'dressing', 'retirer'];
const GROUPES = ['favoris', 'offres', 'baisse', 'ailleurs', 'apresvente'];   // (23 déc., train ext 18, ext-design) « Vendu ailleurs » (retirer) a SON groupe, comme l'app

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const store = { vrmApparence: 'sombre', vrmCarteOnglet: 'file', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } };
  const m = await P.monde({ store, lignes: { main: Object.assign({}, P.baseInventee().lignes.main, JSON.parse(JSON.stringify(MAIN))) } });
  const t = await P.ouvrir(nav, m, { scheme: 'dark' });
  const R = (fn, a) => t.pg.evaluate(fn, a);
  try {
    await t.montrer(); await t.pg.waitForTimeout(1200);

    console.log('R5. Un onglet rangé sur une page retirée');
    { const g = m.f.store.vrmCarteOnglet; const page = await R(() => { const v = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx]'); return v ? v.getAttribute('data-page') : null; });
      dit(g === 'accueil' && page === 'accueil', 'R5 · « file » rangé ⇒ réécrit « accueil », la page montrée est l’Accueil', { rangé: g, page }); }

    const allerGroupe = async (g) => {
      await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('[data-onglet-b="parametres"]')).find((x) => x.getClientRects().length); if (b) b.click(); });
      await t.pg.waitForTimeout(900);
      const vu = await R((g) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-auto-groupe="${g}"]`); if (!b) return false; b.click(); return true; }, g);
      await t.pg.waitForTimeout(1300);
      return vu;
    };
    const lireRangees = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return Array.from(r.querySelectorAll('[data-auto-choix]')).filter((x) => x.getClientRects().length).map((b) => { const li = b.closest('[data-auto-rangee]') || b.parentElement; const sw = li && li.querySelector('[data-auto-sw]'); return { id: b.getAttribute('data-auto-choix'), sw: sw ? sw.getAttribute('aria-checked') : null, role: sw ? sw.getAttribute('role') : null }; }); });

    console.log('R1/R2. Les quatre groupes de Paramètres');
    const vues = {};
    for (const g of GROUPES) {
      const vu = await allerGroupe(g);
      dit(vu, `groupe « ${g} » joignable depuis Paramètres`);
      for (const x of vu ? await lireRangees() : []) vues[x.id] = x;
    }
    const ids = Object.keys(vues);
    for (const a of AVANT) { const ici = a === 'apresvente' ? ids.filter((i) => i.startsWith('av-')) : ids.filter((i) => i === a);
      dit(ici.length > 0, `R1 · « ${a} » a sa rangée dans un groupe`, ids); }
    for (const [id, on] of Object.entries(ATTENDU)) { const v = vues[id];
      dit(!!v && v.role === 'switch' && v.sw === String(on), `R2 · « ${id} » : interrupteur ${on ? 'allumé' : 'éteint'}, comme enregistré`, v || 'rangée absente'); }

    console.log('R3. Un texte changé s’enregistre seul, rien d’autre ne bouge');
    await allerGroupe('apresvente');
    await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-auto-choix="av-msgVente"]'); if (b) b.click(); });
    await t.pg.waitForTimeout(900);
    const NEUF = 'Merci {pseudo}, colis parti demain (banc).';
    const pose = await R((txt) => { const r = document.getElementById('vrm-badge').shadowRoot; const ta = Array.from(r.querySelectorAll('.au6-d textarea, [data-automatisations] textarea')).find((x) => x.getClientRects().length); if (!ta) return false; ta.value = txt; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true })); return true; }, NEUF);
    dit(pose, 'R3 · un champ de texte du message après vente est là');
    const enreg = await R(() => Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('button')).filter((b) => b.getClientRects().length && /^(Enregistrer|Réinitialiser|Démarrer)$/.test((b.innerText || '').trim())).map((b) => b.innerText.trim()));
    dit(enreg.length === 0, 'R3 · aucun « Enregistrer / Réinitialiser / Démarrer » sur la page du groupe', enreg);
    // Le fond écrit dans SA ligne de réglages (`vrm_reglages_auto.cles`, superposée à `main` à la lecture), jamais dans `main`.
    const compte = () => { const r = m.f.lignes.vrm_reglages_auto; const b = (r && r.cles && r.cles.vinted_bleam) || (m.f.lignes.main || {}).vinted_bleam || {}; return (b.comptes && b.comptes[P.UID]) || {}; };
    let apres = null;
    for (let i = 0; i < 40; i++) { const c = compte(); if (c.msgVente && Array.isArray(c.msgVente.textes) && c.msgVente.textes.includes(NEUF)) { apres = JSON.parse(JSON.stringify(c)); break; } await attendre(150); }
    if (process.env.BANC_DEBUG) console.log(JSON.stringify(t.messages.slice(-6)).slice(0, 3000), await R(() => { const ta = Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('textarea')).filter((x) => x.getClientRects().length); return ta.map((x) => x.outerHTML.slice(0, 200)); }));
    dit(!!apres, 'R3 · le texte est écrit dans la base, sans aucun toucher de plus', compte().msgVente);
    if (apres) {
      dit(apres.msgVente.actif === false, 'R3 · la section reste éteinte (l’état n’est changé que par SON interrupteur)', apres.msgVente);
      for (const [s, v] of Object.entries(BLEAM)) { if (s === 'msgVente') continue;
        for (const [k, x] of Object.entries(v)) dit(JSON.stringify(apres[s] && apres[s][k]) === JSON.stringify(k === 'stock' ? { 120: 3 } : x), `R3 · ${s}.${k} gardé`, apres[s] && apres[s][k]); }
    }

    console.log('R4. Allumer demande « Oui, allumer », comme avant');
    const avantR4 = JSON.stringify(compte().msgRelais);
    await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-auto-sw="av-msgRelais"]'); if (s) s.click(); });
    await t.pg.waitForTimeout(1500);
    const conf = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[role="alertdialog"][data-bm-confirme], [role="alertdialog"][data-ra-confirme]'); return c && c.getClientRects().length ? c.getAttribute('data-bm-confirme') || c.getAttribute('data-ra-confirme') : null; });
    dit(conf === 'msgRelais', 'R4 · la confirmation « Oui, allumer » est montrée pour CETTE section', conf);
    dit(JSON.stringify(compte().msgRelais) === avantR4 && compte().msgRelais.actif === false, 'R4 · rien n’est écrit avant « Oui »', compte().msgRelais);
    await R(() => { const o = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-bm-oui]'); if (o) o.click(); });
    // (27 déc., Julien : « elle accepte bien de prendre les risques ») <risques-panneau> : le premier « Oui, allumer » montre
    //    d'abord la feuille du risque ; rien n'est allumé avant SA case et SON « J'accepte », puis SON second « Oui, allumer »
    //    (la confirmation est restée dessous ; jamais un clic rejoué par le code).
    await t.pg.waitForTimeout(700);
    const feuille = await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-risques-feuille]'));
    dit(feuille, 'R4 · le premier « Oui » montre d’abord la feuille du risque');
    dit(compte().msgRelais.actif === false, 'R4 · rien n’est allumé avant que le risque soit accepté', compte().msgRelais);
    await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-risques-feuille] [data-ri-case]'); if (c && !c.checked) c.click(); });
    await t.pg.waitForTimeout(300);
    await R(() => { const o = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-risques-feuille] [data-ri-oui]'); if (o) o.click(); });
    await t.pg.waitForTimeout(1200);
    dit(await R(() => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-risques-feuille]')), 'R4 · accepté : la feuille du risque se ferme');
    dit(compte().msgRelais.actif === false, 'R4 · accepter le risque n’allume rien tout seul', compte().msgRelais);
    await R(() => { const o = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-bm-oui]'); if (o) o.click(); });
    let allume = false; for (let i = 0; i < 30 && !allume; i++) { allume = compte().msgRelais && compte().msgRelais.actif === true; if (!allume) await attendre(150); }
    dit(allume, 'R4 · après « Oui », la section est allumée');
    dit(compte().msgRelais && compte().msgRelais.heures === 12 && JSON.stringify(compte().msgRelais.textes) === JSON.stringify(BLEAM.msgRelais.textes), 'R4 · ses textes et son délai sont gardés', compte().msgRelais);
    await t.pg.waitForTimeout(900);
    const sw = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-auto-sw="av-msgRelais"]'); return s ? s.getAttribute('aria-checked') : null; });
    dit(sw === 'true', 'R4 · l’interrupteur dit « allumé » une fois relu', sw);
    dit(t.erreurs.length === 0, 'aucune erreur de page', t.erreurs);
  } finally { await t.fermer(); await nav.close(); }
  console.log(ko ? `\n❌ panneau-reglages-conserves : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ panneau-reglages-conserves : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
