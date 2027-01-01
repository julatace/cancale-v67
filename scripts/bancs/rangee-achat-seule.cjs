// BANC — LA RANGÉE D'ACHAT SEULE (30 déc. 2026) : le VRAI composant `RangeeAchat` + `ListeRangees`, les vrais jetons (src/natif/jetons.css),
// emballés par esbuild dans une page minuscule (aucun build de l'app : assez léger pour une machine chargée). Données INVENTÉES.
//   R0 la nuit, la liste est NOIRE (#0B0B0D, « en noir et pas en gris ») et aucune ardoise interdite (#2E3339, #22262B, #383E45)
//   (31 déc., v19-relier) trois lignes espacées d'au moins 4 px, ~86 px par rangée.
//   R1 chaque rangée ~86 px (une rangée à geste : deux lignes au téléphone, le titre jamais écrasé) · R2 photo 48 px en PLEINE couleur
//   (filtre calculé « none », opacité 1, elle et ses parents) · R3 rien ne déborde, geste ≥ 44 px. 390 tactile et 1512, clair et sombre.
//   SORTIE=<dossier> : achatsui-rangee-<liste>-<largeur>-<thème>.png. Le banc de l'écran entier : achats-une-rangee.cjs.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { basketSvg } = require('./_basket-svg.cjs'), RACINE = path.join(__dirname, '..', '..'), { chromium } = require('playwright');
const ENTREE = `import React from 'react';
import { createRoot } from 'react-dom/client';
import RangeeAchat, { ListeRangees } from 'DEPOT/src/natif/ecrans/RangeeAchat.jsx';
import 'DEPOT/src/natif/jetons.css';
const PH = window.__PH, Photo = (src) => <img src={src} alt=""/>;
const T = [['mondialrelay', 'Mondial Relay', 'Maison de la presse · Cancale'], ['chronopost', 'Chronopost', 'Tabac du Port · Saint-Malo'], ['vinted', 'Vinted Go', 'Casier Vinted Go · Rennes'], ['colissimo', 'Colissimo', 'À domicile'], ['relaiscolis', 'Relais Colis', 'Supérette du Centre · Dinan']];
const M = [['Nike Air Max 90', '42'], ['Adidas Samba OG', '39'], ['New Balance 550', '40'], ['Asics Gel-Kayano 14', '44'], ['Puma Suede Classic', '41'], ['Nike Dunk Low', '43'], ['Salomon XT-6', '45'], ['Converse Chuck 70', '38']];
const ETATS = { route: [{ cle: 'eta1', texte: 'Arrive demain', ton: 'arrive' }, { cle: 'route', texte: 'En chemin', ton: 'teal' }, { cle: 'paye', texte: 'Payé', ton: 'gris' }],
  confirmer: [{ cle: 'valider', texte: 'À valider', ton: 'geste' }], termines: [{ cle: 'finalisee', texte: 'Finalisée', ton: 'vert' }, { cle: 'relire', texte: 'À relire', ton: 'gris' }],
  retours: [{ cle: 'a-deposer', texte: 'À déposer', ton: 'geste' }, { cle: 'suspendue', texte: 'Vendeur doit répondre', ton: 'teal' }], annules: [{ cle: 'annule', texte: 'Annulé', ton: 'gris' }, { cle: 'rembourse', texte: 'Remboursé', ton: 'gris' }] };
const LOTS = { 3: [{ titre: 'Nike Dunk Low', taille: '42' }, { titre: 'Nike Air Max 90', taille: '43' }], 7: [{ titre: 'Adidas Samba OG', taille: '40' }, { titre: '+ 1 à relier', taille: '', aRelier: true }] };
const mode = new URLSearchParams(location.search).get('m') || 'route';
const n = mode === 'route' ? 12 : 5;
const rows = Array.from({ length: n }, (_, i) => { const t = T[i % 5], e = ETATS[mode][i % ETATS[mode].length], lot = LOTS[i], m = M[i % 8];
  return <RangeeAchat key={i} photos={lot ? [PH[i], PH[i + 9]] : [PH[i]]} Photo={Photo} titre={m[0]} taille={m[1]} articles={lot || null}
    transp={mode !== 'route' && i === 4 ? null : { cle: t[0], nom: t[1] }} point={t[2]} num={i % 3 ? String(120 + i) : ''} etat={e} onToucher={() => {}}
    prix={i === 5 ? '' : (12 + i * 7) + ',50 €'} compte={['boutique_banc', 'shop_exemple', 'un_compte_au_nom_vraiment_tres_long'][i % 3]} outil={i % 4 === 1 ? 'kops' : ''} transpPasLu={mode === 'confirmer' && i === 4}
    dateDite={(mode === 'route' || mode === 'annules' ? 'acheté le ' : 'retiré le ') + ['31 déc.', '30 déc.', '28 déc.', '12 déc.'][i % 4]} recu={mode === 'annules' ? null : { lu: i % 3 === 0, libelle: 'Reçu d’achat', ouvrir: () => { window.__recu = i; } }}
    geste={mode === 'confirmer' && i === 0 ? <button type="button" className="ra-geste">Remettre à retirer</button> : null}/>; });
createRoot(document.getElementById('r')).render(<div style={{ maxWidth: 760, margin: '0 auto', padding: '16px 0' }}><ListeRangees attrs={{ 'data-av3-liste': mode }}>{rows}</ListeRangees></div>);
`;
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'rangee-achat-'));
fs.writeFileSync(path.join(tmp, 'entree.jsx'), ENTREE.split('DEPOT').join(RACINE.split(path.sep).join('/')));
fs.writeFileSync(path.join(tmp, 'page.html'), '<!DOCTYPE html><html lang="fr"><head><script>window.__PH=' + JSON.stringify(Array.from({ length: 24 }, (_, k) => 'data:image/svg+xml;utf8,' + encodeURIComponent(basketSvg('banc-photo-' + k)))) + '</script><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="out/entree.css"><style>body{margin:0;background:#F2F2F4}:root[data-theme=dark] body{background:#0B0B0D}</style></head><body><div id="r"></div><script src="out/entree.js"></script></body></html>');
execFileSync(path.join(RACINE, 'node_modules', '.bin', 'esbuild'), [path.join(tmp, 'entree.jsx'), '--bundle', '--jsx=automatic', '--loader:.js=jsx', '--loader:.svg=dataurl', '--loader:.png=dataurl', '--loader:.woff2=dataurl',
  '--outdir=' + path.join(tmp, 'out'), '--define:process.env.NODE_ENV="production"', '--log-level=error'], { env: { ...process.env, NODE_PATH: path.join(RACINE, 'node_modules') }, stdio: 'inherit' });
const SC = process.env.SORTIE || '';
(async () => { const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] }); let ko = 0;
  for (const [w, th] of [[390, 'clair'], [390, 'sombre'], [1512, 'clair'], [1512, 'sombre']]) for (const m of (process.env.MODES || 'route,confirmer,termines,retours,annules').split(',')) {
    const ctx = await nav.newContext({ viewport: { width: w, height: 844 }, isMobile: w < 800, hasTouch: w < 800, deviceScaleFactor: 2 }); const pg = await ctx.newPage();
    await pg.goto('file://' + path.join(tmp, 'page.html') + '?m=' + m, { timeout: 120000 }); await pg.evaluate((th) => { if (th === 'sombre') document.documentElement.setAttribute('data-theme', 'dark'); }, th); await pg.waitForTimeout(300);
    const r = await pg.evaluate(() => { const ra = [...document.querySelectorAll('[data-ra]')]; const gris = [...document.querySelectorAll('[data-ra] img')].filter((im) => { for (let x = im; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.filter !== 'none' || Number(c.opacity) < 1) return true; } return false; }).length;
      const h = ra.filter((e) => !e.classList.contains('ra-avec-geste')).map((e) => Math.round(e.getBoundingClientRect().height)); const ph = [...document.querySelectorAll('[data-ra-photo]')].map((e) => Math.round(e.getBoundingClientRect().width));
      const petits = [...document.querySelectorAll('[data-ra] button.ra-geste')].map((e) => e.getBoundingClientRect().height).filter((x) => x < 44).length;
      const INTERDITS = ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'], L = document.querySelector('.ra-liste');
      const ardoise = [L, ...L.querySelectorAll('*')].map((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.borderTopColor, c.color].find((x) => INTERDITS.includes(x)); }).filter(Boolean).length;
      const fondListe = getComputedStyle(L).backgroundColor;
      return { n: ra.length, gris, ardoise, fondListe, hMin: Math.min(...h), hMax: Math.max(...h), ph: [...new Set(ph)], deborde: document.documentElement.scrollWidth > innerWidth + 1, petits,
        // (31 déc.) le prix et la date dite entiers, le transporteur TOUJOURS dit (puce ou « pas lu »), le reçu au doigt (44 px), rien ne se chevauche.
        coupes: [...document.querySelectorAll('.ra-prix, .ra-l3 > .ra-date, .ra-taille, .ra-etat')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length,
        sansTransp: ra.filter((e) => !e.querySelector('[data-ra-transport]')).length, sansPrix: ra.filter((e) => !e.querySelector('[data-ra-prix]')).length, sansCompte: ra.filter((e) => !e.querySelector('[data-ra-compte]')).length,
        recuBas: [...document.querySelectorAll('.ra-recu')].filter((b) => { const x = b.getBoundingClientRect(); if (x.bottom > innerHeight) return false; const e = document.elementFromPoint(x.left + 22, x.top + 6); return e !== b; }).length,
        serre: Math.min(...ra.map((e) => { const l = [...e.querySelectorAll('.ra-l1, .ra-l2, .ra-l3')].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()); return Math.min(...l.slice(1).map((x, k) => (l[k].height === 20 && x.height === 20 ? 9 : Math.round(x.top - l[k].bottom)))); })),
        chevauche: ra.filter((e) => { const b = e.querySelector('.ra-recu'), l = e.querySelector('.ra-prix'); if (!b || !l) return false; const B = b.querySelector('svg').getBoundingClientRect(), L = l.getBoundingClientRect(); return L.right > B.left && L.bottom > B.top && L.top < B.bottom; }).length,
        // le reçu n'est posé sur rien : ni la date, ni l'étiquette ; les titres courts se lisent en entier.
        recuSur: ra.filter((e) => { const b = e.querySelector('.ra-recu svg'), d = e.querySelector('.ra-date'), t = e.querySelector('.ra-etat'); if (!b) return false; const B = b.getBoundingClientRect(); return [d, t].some((x) => { if (!x) return false; const L = x.getBoundingClientRect(); return L.right > B.left && L.bottom > B.top + 1 && L.top < B.bottom - 1; }); }).length,
        titresCoupes: [...document.querySelectorAll('.ra-titre')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }; });
    const bon = r.ardoise === 0 && (th !== 'sombre' || r.fondListe === 'rgb(11, 11, 13)') && r.gris === 0 && r.hMin >= 84 && r.hMax <= 114 && !r.deborde && !r.petits && !r.coupes && r.sansTransp <= (m === 'route' || m === 'confirmer' ? 0 : 1) && r.serre >= 4 && !r.sansPrix && !r.sansCompte && !r.recuBas && !r.chevauche && !r.recuSur && r.titresCoupes.length <= 2; if (!bon) ko++;
    console.log((bon ? '✅ ' : '❌ ') + `${m} ${w} ${th}: ` + JSON.stringify(r));
    if (SC) await pg.screenshot({ path: path.join(SC, `achatsui-rangee-${m}-${w}-${th}.png`), fullPage: true }); await ctx.close(); }
  await nav.close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(ko ? `\nKO rangee-achat-seule : ${ko}` : '\nOK rangee-achat-seule'); process.exit(ko ? 1 : 0); })();
