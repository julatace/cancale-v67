// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « ebay-telephone » (27 déc. 2026) — LES CINQ ONGLETS EBAY AU TÉLÉPHONE (390 px).
//  Julien, capture de « Retours et litiges » : « Et regarde pour eBay comment c'est moche ? » — marges différentes, grands vides,
//  « Aucune demande de retour ni d'annulati… », « Tâches à traiter » vide ; puis l'onglet Annonces : quatre blocs avant la 1re annonce.
//  Pour chaque onglet (Annonces, Commandes, Messages, Offres, Retours) et chaque état (chargé, vide, lecture en cours, refus) :
//   E1 MARGE : chaque carte, case, champ et titre de l'écran commence à 16 px (les cartes finissent à 374) ;
//   E2 TEXTE COUPÉ : aucun titre, état, bouton ni phrase n'est coupé (l'extrait d'un message et le nom d'un article exceptés) ;
//   E3 CARTE VIDE : aucune carte sans mot, ni « — » seul, ni titre de section sans rien dessous ;
//   E4 aucun bouton rond ou en pilule : rayon ≤ 12 ; 44 px au doigt ;
//   E5 Annonces : la 1re annonce est dans la première moitié de l'écran (≤ 422 px sur 844), « À faire » garde ses blocs ;
//   E6 LECTURE : tant qu'eBay ne répond pas, des rangées tiennent la place et rien ne dit « aucun » ; quand il répond, la 1re rangée
//      arrive à la place de la première tenue (≤ 2 px) ;
//   E7 les gestes d'avant sont tous là (repères `data-*`) ; Z aucune erreur de page, aucun débordement.
//  Données INVENTÉES (_ebay-telephone-base.cjs). BANC_PORT=6841 node scripts/bancs/ebay-telephone.cjs ; SHOTS=dossier.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_ebay-telephone-base.cjs');
const path = require('path'), fs = require('fs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-ebay-telephone'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 700) : '')); } };
const PRET = { annonces: '[data-ebay-annonce]', ventes: '[data-vn-v4-section="envoyer"]', messages: '[data-ebay-questions] .vrm-inbox-row', offres: '.vrm-ebay-offer-card', agent: '[data-ebay-evaluation]' };
const NOM = { annonces: 'Annonces', ventes: 'Commandes', messages: 'Messages', offres: 'Offres', agent: 'Retours' };
const GESTES = {
  annonces: ['[data-v2-principal="publier"]', '[data-ebay-recherche]', '[data-ebay-reglages-ouvrir]', '[data-ebft-ouvrir]', '[data-poster="ebay"]', '[data-pf-afaire="ebay"]', '[data-ebay-filtre="toutes"]', '[data-ebay-carte-plus]', '[data-ebay-brouillons-importer]', '[data-prog-relire]', '[data-ebay-retrait-auto-bouton]'],
  ventes: ['[data-vn-ebay-etiquettes]'],
  messages: ['[data-ebay-messages-relire]', '[data-ebay-vue="questions"]', '[data-ebay-vue="tout"]', '.vrm-inbox-column input[type="search"]'],
  offres: ['[data-ebay-guide-bouton="offre"]', '[data-ebay-offres-relire]', '.vrm-ebay-offer-toolbar input', '.vrm-ebay-offer-toolbar select', '.vrm-ebay-offer-actions button', '.vrm-ebay-counteroffer summary', '.vrm-ebay-offers > button.sb-touche'],
  agent: ['[data-ebay-actualiser-tout]', '[data-geste="annulation-accepter"]', '[data-geste="annulation-refuser"]', '[data-geste="retour-accepter"]', '[data-geste="retour-refuser"]', '.ss-ret-motif input', '[data-geste="retour-rembourser"]', '[data-etv-geste="recu"]', '[data-erv-ouvrir]', '[data-etv-geste="suivi"]', '[data-etv-geste="rembourser"]', '.vrm-ebay-task-filters button', '.vrm-ebay-task-row', '[data-ebay-evaluation] button', '.ebt-historique button, .vrm-ebay-tasks > div button'],
};
const mesurer = (pg) => pg.evaluate(() => {
  const R = document.querySelector('.vrm-tache[data-tache-site="ebay"]'); if (!R) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.getClientRects().length && r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && !e.closest('.vrm-sr, .vrm-sr-seul, [aria-hidden="true"], .ebt-obs-mots'); };
  const mot = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim(); const nom = (e) => (String(e.className && e.className.baseVal === undefined ? e.className : '').slice(0, 40) || e.tagName) + ' « ' + mot(e).slice(0, 40) + ' »';
  const tous = [...R.querySelectorAll('*')].filter(vis);
  const defile = (e) => { for (let p = e.parentElement; p && p !== R; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return true; return false; };
  // Un bloc : un fond ou un filet, et aucun ancêtre (dans l'écran) qui en porte un.
  const pose = (e) => { const s = getComputedStyle(e); return (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && parseFloat(s.borderLeftWidth) > 0) || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor); };
  const page = getComputedStyle(document.body).backgroundColor;
  const cadre = (e) => pose(e) && getComputedStyle(e).backgroundColor !== page && e.getBoundingClientRect().width < 380;
  const blocs = tous.filter((e) => cadre(e) && !defile(e) && (() => { for (let p = e.parentElement; p && p !== R; p = p.parentElement) if (cadre(p)) return false; return true; })());
  const larges = blocs.filter((e) => e.getBoundingClientRect().width > 250);
  const marge = larges.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), nom(e)]; }).filter(([g, d]) => g !== 16 || d !== 374);
  const titres = tous.filter((e) => /^H[2-4]$/.test(e.tagName) && !blocs.some((b) => b.contains(e)) && mot(e)).map((e) => { const x = document.createRange(); x.selectNodeContents(e); return [Math.round(x.getBoundingClientRect().left), nom(e)]; }).filter(([g]) => g !== 16);
  const feuille = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const TOLERE = '.vrm-msg-extrait, .vrm-msg-paire-t, .vrm-msg-name, .vrm-msg-name *, [data-vn-v4-section] ~ *, .n-v4-rangee *, select, option';
  const coupes = tous.filter((e) => feuille(e) && !e.matches(TOLERE) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && getComputedStyle(e).display !== 'inline').map(nom);
  const champs = tous.filter((e) => e.tagName === 'INPUT' && e.placeholder && !e.value).filter((e) => { const c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(e); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; return c.measureText(e.placeholder).width * .97 > e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 1; }).map((e) => e.placeholder);
  const vides = larges.filter((e) => !e.closest('.ebt-sq, .n-attente') && !e.querySelector('input, select, textarea, img, .n-os') && !e.matches('input, select, textarea') && (!mot(e) || /^[—–-]$/.test(mot(e)))).map(nom)
    .concat(tous.filter((e) => /^H[2-4]$/.test(e.tagName) && mot(e)).filter((e) => { const y = e.getBoundingClientRect().bottom; const suivants = tous.filter((x) => !e.contains(x) && !x.contains(e) && mot(x) && x.getBoundingClientRect().top >= y - 4).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top); return suivants[0] && /^H[2-4]$/.test(suivants[0].tagName); }).map((e) => 'titre seul : ' + mot(e)))
    .concat(tous.filter((e) => feuille(e) && /· —$|^—$/.test(mot(e))).map((e) => 'tiret : ' + mot(e)));
  const boutons = tous.filter((e) => /^(BUTTON|SUMMARY)$/.test(e.tagName) && !e.disabled && !e.matches('.n-switch, .vrm-pourquoi > summary'));
  const ronds = boutons.filter((e) => cadre(e) && Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius), e.getBoundingClientRect().height / 2) > 12.5).map(nom);
  const petits = boutons.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((e) => nom(e) + ' ' + Math.round(e.getBoundingClientRect().height));
  return { marge, titres, coupes, champs, vides, ronds, petits, deborde: document.documentElement.scrollWidth - innerWidth, texte: mot(R).slice(0, 1500), cartes: [...R.querySelectorAll('[data-attente-suite] [data-sq-repere="rangee"], [data-attente-rang]')].filter((e) => e.getClientRects().length).length, attente: [...R.querySelectorAll('.ebt-sq-ligne, .n-attente .n-rangee')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().top)) };
});
const juger = (t, m, er) => {
  dit(m && !m.marge.length && !m.titres.length, `E1 ${t} tout est à 16 px des deux bords`, m && { cartes: m.marge.slice(0, 5), titres: m.titres.slice(0, 5) });
  dit(m && !m.coupes.length && !m.champs.length, `E2 ${t} aucun texte coupé`, m && [m.coupes.slice(0, 5), m.champs]);
  dit(m && !m.vides.length, `E3 ${t} aucune carte vide, aucun titre seul, aucun « — »`, m && m.vides.slice(0, 5));
  dit(m && !m.ronds.length && !m.petits.length, `E4 ${t} boutons carrés, 44 px au doigt`, m && [m.ronds.slice(0, 5), m.petits.slice(0, 5)]);
  dit(m && m.deborde <= 0 && !er.length, `Z ${t} aucun débordement, aucune erreur de page`, [m && m.deborde, er.slice(0, 2)]);
};
const caseRetours = (pg) => pg.evaluate(() => { const vu = (e) => e.getClientRects().length > 0, q = (s) => [...document.querySelectorAll(s)].filter(vu), b = q('[data-vq-case="retours"]')[0];
  const nb = (e) => Number(e.getAttribute('data-colis-onglet-n') || 0), cs = ['envoyer', 'route', 'terminees', 'retours', 'annulees'].map((c) => q(`[data-vq-case="${c}"]`)[0]).filter(Boolean);
  return { n: b ? b.getAttribute('data-colis-onglet-n') : null, texte: b ? b.textContent.trim() : '', cartes: q('[data-vr-rang]').length, liste: q('[data-toutes-vente]').length, somme: cs.reduce((a, e) => a + nb(e), 0), toutes: ((window.__vrmVq || {}).toutes) }; });
(async () => {
  await new Promise((r) => B.srv.listen(B.PORT, r)); const nav = await B.naviguer();
  const secs = (process.env.SECTIONS || 'annonces,ventes,messages,offres,agent').split(',');
  try { for (const section of secs) {
    console.log('── ' + NOM[section]);
    { const o = await B.ouvrir(nav, { section }); await o.pg.waitForSelector(PRET[section], { timeout: 45000 }).catch(() => {}); await o.pg.waitForTimeout(2500);
      await o.pg.screenshot({ path: path.join(SHOTS, section + '-charge.png') }); const m = await mesurer(o.pg); juger(`[${NOM[section]}, chargé]`, m, o.erreurs);
      const absents = await o.pg.evaluate((l) => l.filter((s) => ![...document.querySelectorAll(s)].some((e) => e.getClientRects().length)), GESTES[section]);
      dit(!absents.length, `E7 [${NOM[section]}] les ${GESTES[section].length} gestes d’avant sont là`, absents);
      if (section === 'agent') { const c = await caseRetours(o.pg); dit(c.n === '3' && c.cartes === 2 && /3$/.test(c.texte), 'E8 [Retours] la case dit les deux retours et la réclamation ouverte dessous (3)', c); await o.ctx.close();
        // La même chose quand la commande d'un retour est dans ses ventes : une seule fois, sous Retours, pas aussi ailleurs.
        const p2 = await B.ouvrir(nav, { section, retourConnu: true }); await p2.pg.waitForSelector(PRET[section], { timeout: 45000 }).catch(() => {}); await p2.pg.waitForTimeout(2500); const d = await caseRetours(p2.pg);
        await p2.pg.screenshot({ path: path.join(SHOTS, 'agent-retour-connu.png') }); /* un retour et une réclamation sans vente lue : +2 */ dit(d.n === '3' && d.cartes === 2 && d.liste === 0 && d.somme === d.toutes + 2, 'E8 [Retours] une commande connue : comptée une fois, montrée par sa carte seule, la somme des cases tient', d); await p2.ctx.close(); }
      if (section === 'annonces') {
        const y = await o.pg.$eval('[data-ebay-annonce]', (e) => Math.round(e.getBoundingClientRect().top)).catch(() => 9999); dit(y <= 422, `E5 la 1re annonce est dans la première moitié de l’écran (${y} px)`, y);
        await o.pg.click('[data-pf-afaire="ebay"]', { timeout: 4000 }).catch(() => {}); await o.pg.waitForTimeout(900);
        dit(await o.pg.evaluate(() => { const f = document.querySelector('[data-pf-afaire-feuille="ebay"]'); return !!f && f.getClientRects().length > 0 && !!f.querySelector('[data-ebay-pas-su], [data-ebay-conseil], [data-liaison-ouvrir], [data-ebay-ventes-sans-preuve]'); }), 'E5 « À faire » s’ouvre et porte ses blocs');
      }
      if (section === 'messages') { const n = await o.pg.evaluate(() => [...document.querySelectorAll('[data-messagerie-site="ebay"] .vrm-msg-list')].filter((e) => e.getClientRects().length).length); dit(n === 1, 'E3 [Messages] une seule liste à la fois (Questions OU Tout)', n);
        await o.pg.click('[data-ebay-questions] .vrm-inbox-row', { timeout: 4000 }).catch(() => {}); await o.pg.waitForTimeout(1800);
        const c = await o.pg.evaluate(() => { const t = document.querySelector('.vrm-chat-foot textarea'); if (!t) return null; const s = getComputedStyle(t), l = (x) => { const [r, g, b] = x.match(/[\d.]+/g).map(Number).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }; const a = l(s.color), b = l(s.backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); });
        dit(c >= 4.5, `E2 [Messages] la réponse qu’on écrit se lit (contraste ${c && c.toFixed(1)})`, c); }
      await o.ctx.close(); }
    for (const etat of ['vide', ...(/annonces|ventes/.test(section) ? [] : ['panne'])]) { const o = await B.ouvrir(nav, { section, etat }); await o.pg.waitForFunction(() => { const r = document.querySelector('.vrm-tache[data-tache-site="ebay"]'); return r && ![...r.querySelectorAll('.ebt-sq, .n-os')].some((e) => e.getClientRects().length); }, { timeout: 30000 }).catch(() => {}); await o.pg.waitForTimeout(2500);
      await o.pg.screenshot({ path: path.join(SHOTS, `${section}-${etat}.png`) }); juger(`[${NOM[section]}, ${etat}]`, await mesurer(o.pg), o.erreurs);
      if (section === 'agent') { const c = await caseRetours(o.pg); dit(c.n === (etat === 'vide' ? '0' : ''), `E8 [Retours, ${etat}] ${etat === 'vide' ? 'lu et vide : 0' : 'refusé par eBay : pas su, jamais 0'}`, c); }
      await o.ctx.close(); }
    { const o = await B.ouvrir(nav, { section, etat: 'attente' }); await o.pg.waitForTimeout(5000); await o.pg.screenshot({ path: path.join(SHOTS, section + '-attente.png') });
      const m = await mesurer(o.pg); juger(`[${NOM[section]}, lecture]`, m, o.erreurs);
      // (1er janv. 2027) Commandes attend sous la forme du démarrage (`AttenteSuite`, 27 déc.) : SES cartes comptent comme des rangées tenues.
      dit(m && (section === 'ventes' || section === 'agent' ? m.cartes : m.attente.length) >= 3 && !/\b(aucune?|rien) /i.test(m.texte), `E6 [${NOM[section]}] pendant la lecture : des rangées tiennent la place, rien ne dit « aucun »`, m && [m.attente.length, m.cartes, m.texte.slice(0, 200)]);
      // (2 janv. 2027) Retours : la liste assemblée est au-dessus, « Répondre… » dessous. La 1re rangée tenue = le 1er retour ; et « Répondre… », une fois
      // montré, ne bouge plus (relevé à chaque image : il était posé pendant la lecture, puis remontait de 63 px).
      const tenu = section === 'agent' ? await o.pg.evaluate(() => { const vu = (s) => [...document.querySelectorAll(s)].find((e) => e.getClientRects().length), y = (e) => (e ? Math.round(e.getBoundingClientRect().top + scrollY) : null);
        window.__rep = []; const f = () => { const r = y(vu('[data-ebay-detail-ouvrir="apres-vente"]')); if (r != null && window.__rep[window.__rep.length - 1] !== r) window.__rep.push(r); requestAnimationFrame(f); }; f(); return y(vu('[data-attente-rang]')); }) : null;
      o.lacher(); await o.pg.waitForSelector(PRET[section], { timeout: 45000 }).catch(() => {}); await o.pg.waitForTimeout(1200);
      const y = await o.pg.evaluate((s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; }, { annonces: '[data-ebay-annonce]', ventes: '.x', messages: '[data-ebay-questions]', offres: '.vrm-ebay-offer-card', agent: '[data-vra-ligne]' }[section]);
      if (section === 'agent') { const rep = await o.pg.evaluate(() => window.__rep); dit(rep.length === 1, `E6 [Retours] « Répondre… » arrive une fois la liste lue et ne bouge plus (${rep.join(' → ')})`, rep); m.attente = [tenu]; }
      if (section !== 'ventes') dit(m && y != null && Math.abs(y - m.attente[0]) <= (section === 'offres' ? 28 : 2), `E6 [${NOM[section]}] la 1re rangée arrive à la place tenue (${m && m.attente[0]} → ${y})`, [m && m.attente[0], y]);
      await o.ctx.close(); }
  } } catch (e) { dit(false, 'le banc s’est déroulé', String((e && e.stack) || e)); }
  await nav.close(); B.srv.close(); console.log(`\nebay-telephone : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`); process.exit(ko ? 1 : 0);
})();
