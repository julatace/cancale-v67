#!/usr/bin/env node
// AUDIT — L'arrivée en mouvement des lignes « Nouveau » (22 déc. 2026, src/vu/arrivee.js), refaite SUR src/vu/.
// Les PR #2342/#2384 ajoutaient un SECOND registre (`src/arrivees/`, `vrm_nonvus`) et une seconde étiquette par rangée :
// écartées. Cet audit tient :
//   A. le mouvement (la VRAIE règle exécutée) : translate et opacité seulement (aucun décalage de mise en page) ; mouvement
//      réduit ⇒ la rangée ne bouge pas, la marque en fondu seul ; décalage ≤ 15 ms par rangée et ≤ 120 ms en tout ; au-delà
//      de 12 rangées d'un rendu, rien ; une ligne déjà arrivée ou hors de l'écran, rien ; courbe sans rebond, ≤ 400 ms ;
//   B. un seul système : ni `src/arrivees/`, ni `vrm_nonvus`, ni les mémoires `vrm_arrivees_vu|onglets|kops|listes` ; l'arrivée est posée par
//      `MarqueNouveau` (src/vu/Nouveaute.jsx) et nulle part ailleurs ; aucune animation CSS d'arrivée à part sur une rangée
//      « Nouveau » (`[data-vrm-nouveau]`, `[data-av-nouveau]`) ; le registre reste la seule clé `CLE_CAPTES_VUS` de SYNC_KEYS ;
//   C. une seule marque par ligne : Achats, Annonces et Ventes n'affichent « Nouveau » que par `MarqueNouveau`.
// `--mutation` : réaffaiblit chaque règle (copie du module, ou fichier source modifié en mémoire) et exige le ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.resolve(__dirname, '..');
const SRC = path.join(RACINE, 'src/vu/arrivee.js');

function lireSrc() {
  const out = {};
  const marcher = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') marcher(p); }
      else if (/\.(jsx?|mjs|css)$/.test(e.name)) out[path.relative(RACINE, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8');
    }
  };
  marcher(path.join(RACINE, 'src'));
  return out;
}
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function verifier(cheminModule, fichiers, { silencieux = false } = {}) {
  const M = await import(pathToFileURL(cheminModule).href + '?v=' + Math.random());
  const echecs = [];
  const ok = (cond, msg) => { if (!cond) echecs.push(msg); };

  // ── A. le mouvement ────────────────────────────────────────────────────────
  const permis = new Set(M.PROPRIETES_PERMISES);
  ok(['translate', 'opacity', 'offset'].every((p) => permis.has(p)) && permis.size === 3, 'A0 propriétés permises = translate, opacité (offset)');
  const plans = [];
  for (const reduit of [false, true]) for (let rang = 0; rang < 20; rang++) plans.push({ reduit, rang, plan: M.planArrivee({ rang, reduit, visible: true, deja: false }) });
  for (const { reduit, rang, plan } of plans) {
    for (const p of plan) {
      for (const img of p.images) for (const k of Object.keys(img)) ok(['translate', 'opacity', 'offset'].includes(k), `A1 rang ${rang}${reduit ? ' (réduit)' : ''} : propriété « ${k} » interdite (seulement translate / opacité)`);
      ok(p.options && p.options.id === M.ARRIVEE_ID, `A1b l'animation porte l'id ${M.ARRIVEE_ID} (lisible par le banc)`);
      ok(Number(p.options.duration) > 0 && Number(p.options.duration) <= 400, `A2 durée ${p.options.duration} ms ≤ 400`);
      ok(!/linear|steps/.test(String(p.options.easing)), `A3 courbe « ${p.options.easing} » (jamais linéaire)`);
      const cb = /cubic-bezier\(([^)]+)\)/.exec(String(p.options.easing));
      if (cb) { const v = cb[1].split(',').map(Number); ok(v[1] >= 0 && v[1] <= 1 && v[3] >= 0 && v[3] <= 1, `A3b courbe sans rebond (${cb[1]})`); }
      ok(p.options.fill === 'backwards' || p.options.fill === 'none' || p.options.fill == null, 'A4 aucun état gelé après l’arrivée (fill ≠ forwards)');
    }
    if (reduit) {
      ok(!plan.some((p) => p.cible === 'hote'), `A5 mouvement réduit, rang ${rang} : la rangée ne bouge pas`);
      ok(plan.every((p) => p.images.every((i) => !('translate' in i))), `A5b mouvement réduit, rang ${rang} : aucun déplacement`);
      ok(rang >= M.ARRIVEE_MAX_ANIMEES || plan.length > 0, `A5c mouvement réduit, rang ${rang} : la marque apparaît en fondu`);
    } else if (rang < M.ARRIVEE_MAX_ANIMEES) {
      const h = plan.find((p) => p.cible === 'hote');
      ok(!!h, `A6 rang ${rang} : la rangée arrive en mouvement`);
      if (h) {
        ok(h.options.delay <= 120, `A7 rang ${rang} : décalage ${h.options.delay} ms ≤ 120 ms en tout`);
        ok(h.options.delay <= rang * 15, `A7b rang ${rang} : décalage ${h.options.delay} ms ≤ 15 ms par rangée`);
        const t = h.images.map((i) => i.translate).filter(Boolean);
        ok(t.length && t.every((x) => x.split(/\s+/).every((n) => Math.abs(parseFloat(n)) <= 8)), `A8 rang ${rang} : déplacement sobre (≤ 8 px) ${JSON.stringify(t)}`);
      }
    }
    if (rang >= M.ARRIVEE_MAX_ANIMEES) ok(plan.length === 0, `A9 rang ${rang} : au-delà de ${M.ARRIVEE_MAX_ANIMEES} rangées d'un rendu, aucun mouvement`);
  }
  ok(M.planArrivee({ rang: 0, deja: true }).length === 0, 'A10 une ligne déjà arrivée ne rejoue pas son arrivée');
  ok(M.planArrivee({ rang: 0, visible: false }).length === 0, 'A11 une rangée hors de l’écran n’est pas animée');
  ok(M.cleArrivee('ventes', '') === null && M.cleArrivee('ventes', null) === null && M.cleArrivee('ventes', 12) === 'ventes:12', 'A12 la clé d’arrivée = genre + identité (sans identité, rien)');

  // ── B. un seul système ─────────────────────────────────────────────────────
  const noms = Object.keys(fichiers);
  ok(!noms.some((f) => f.startsWith('src/arrivees/')), 'B1 aucun dossier src/arrivees/ (second système écarté)');
  for (const [f, t] of Object.entries(fichiers)) {
    const c = sansCommentaires(t);
    ok(!/vrm_nonvus|vrm_arrivees_(?:vu|onglets|kops|listes)\b/.test(c), `B2 ${f} : aucune seconde mémoire « vu » (vrm_nonvus, vrm_arrivees_vu/onglets/kops/listes de #2342/#2384)`);
    if (f !== 'src/vu/Nouveaute.jsx' && f !== 'src/vu/arrivee.js') ok(!/\bplanArrivee\b|from\s+['"][./]*vu\/arrivee/.test(c), `B3 ${f} : l’arrivée n’est posée que par MarqueNouveau`);
    if (f.endsWith('.css')) {
      // une règle sur une rangée « Nouveau » qui porte une animation = un second mouvement d'arrivée
      for (const m of c.matchAll(/([^{}]*\[data-(?:vrm|av)-nouveau[^{}]*)\{([^{}]*)\}/g)) ok(!/(^|[;\s])animation(-name)?\s*:/.test(m[2]), `B4 ${f} : animation d'arrivée à part sur « ${m[1].trim().slice(0, 60)} »`);
    }
  }
  const nv = sansCommentaires(fichiers['src/vu/Nouveaute.jsx'] || '');
  ok(/import\s*\{[^}]*\bplanArrivee\b[^}]*\}\s*from\s*['"]\.\/arrivee\.js['"]/.test(nv), 'B5 MarqueNouveau importe la règle d’arrivée');
  ok(/if\s*\(phase === 'oui'\)\s*arriver\(h, el, genre, sid\)/.test(nv), 'B6 l’arrivée part de la rangée hôte de la marque, seulement tant qu’elle est « Nouveau »');
  ok(/const deja = arrivees\.has\(cle\);/.test(nv) && /arrivees\.add\(cle\)/.test(nv), 'B7 une ligne n’arrive qu’une fois par ouverture');
  ok(/if \(retenus\.has\(cle\)\) return;/.test(nv), 'B7b une ligne portée par une scène d’arrivée (bordereau) ne bouge pas deux fois');
  ok(/reduit:\s*SANS_MOUVEMENT\(\)/.test(nv), 'B8 le mouvement réduit est lu à chaque arrivée');
  ok(!/localStorage|outils\.save\([^)]*arriv/.test((nv.match(/function arriver[\s\S]*?\n\}/) || [''])[0]), 'B9 l’arrivée n’écrit rien (aucune mémoire)');
  const app = fichiers['src/App.jsx'] || '';
  const sync = app.slice(app.indexOf('const SYNC_KEYS = ['), app.indexOf('];', app.indexOf('const SYNC_KEYS = [')));
  ok(/\bCLE_CAPTES_VUS\b/.test(sync) && !/nonvus|arrivees/i.test(sansCommentaires(sync)), 'B10 SYNC_KEYS : le registre « vu » est le seul (CLE_CAPTES_VUS)');

  // ── C. une seule marque par ligne (Achats, Annonces, Ventes) ────────────────
  ok(/avantTitre:\s*<MarqueNouveau genre="annonces" id=\{a\.cle\} t=\{a\.depuis\}\/>/.test(sansCommentaires(fichiers['src/natif/ecrans/AnnoncesTableau.jsx'] || '')), 'C4 Annonces à l’ordinateur (le tableau) porte la marque partagée, donc l’arrivée');
  for (const f of ['src/natif/ecrans/AnnoncesTableau.jsx', 'src/natif/ecrans/AchatsV3.jsx', 'src/natif/ecrans/AnnoncesCartes.jsx', 'src/natif/ecrans/Ventes.jsx', 'src/natif/ecrans/AchatsVitrine.jsx', 'src/natif/ecrans/Annonces.jsx']) {
    const c = sansCommentaires(fichiers[f] || '');
    ok(c.length > 0, `C0 ${f} lu`);
    ok(!/tr\(\s*['"]vu\.nouveau['"]\s*\)/.test(c), `C1 ${f} : « Nouveau » n’est écrit que par MarqueNouveau`);
    ok(!/className=["'][^"']*\b(?:vrm-nouveau-diode|av3-nouveau-diode|vrm-nouveau-tag)\b/.test(c.replace(/av3-nouveaux-n[\s\S]{0,200}?av3-nouveau-diode/, '')), `C2 ${f} : aucune seconde diode posée sur une rangée`);
    ok(!/data-vrm-nouveau=|setAttribute\(\s*['"]data-vrm-nouveau/.test(c), `C3 ${f} : la teinte de rangée n'est posée que par MarqueNouveau`);
  }

  if (!silencieux) {
    if (echecs.length) { console.log('✗ audit-arrivees-vu : ' + echecs.length + ' échec(s)'); for (const e of echecs.slice(0, 40)) console.log('  · ' + e); }
    else console.log('✓ audit-arrivees-vu : mouvement (translate/opacité, réduit, décalage, plafond, une fois), un seul système, une marque par ligne');
  }
  return echecs;
}

// [nom, 'module' | fichier source, de, vers]
const MUTATIONS = [
  ['mouvement réduit ignoré', 'module', '  if (reduit) {', '  if (false) {'],
  ['une propriété de mise en page (hauteur)', 'module', "images: [{ translate: '0 6px', opacity: 0.55 }, { translate: '0 0', opacity: 1 }]", "images: [{ translate: '0 6px', opacity: 0.55, height: '0px' }, { translate: '0 0', opacity: 1, height: 'auto' }]"],
  ['décalage de 40 ms (trop lent)', 'module', 'export const ARRIVEE_PAS_MS = 15;', 'export const ARRIVEE_PAS_MS = 40;'],
  ['toute la liste animée', 'module', '  if (r >= ARRIVEE_MAX_ANIMEES) return [];', ''],
  ['rejouée à chaque montage', 'module', '  if (deja || !visible) return [];', '  if (!visible) return [];'],
  ['courbe à rebond', 'module', "export const ARRIVEE_COURBE = 'cubic-bezier(.2, .8, .2, 1)';", "export const ARRIVEE_COURBE = 'cubic-bezier(.3, 1.6, .5, 1)';"],
  ['second registre (vrm_nonvus)', 'src/natif/ecrans/Annonces.jsx', "import { useNouveautes }", "const CLE_NV = 'vrm_nonvus';\nimport { useNouveautes }"],
  ['dossier src/arrivees/ remis', 'ajout', 'src/arrivees/arrivees.js', 'export const x = 1;'],
  ['seconde animation CSS d’arrivée (Achats)', 'src/natif/ecrans/achats-v3.css', '/* (22 déc.) L\'arrivée d\'un achat nouveau', '[data-av-nouveau="1"] { animation: av3-arrive 220ms ease both; }\n/* (22 déc.) L\'arrivée d\'un achat nouveau'],
  ['seconde marque écrite à la main (Ventes)', 'src/natif/ecrans/Ventes.jsx', 'export const attrsArrivee', "const marque2 = () => <span>{tr('vu.nouveau')}</span>;\nexport const attrsArrivee"],
  ['arrivée hors de MarqueNouveau', 'src/natif/ecrans/AchatsV3.jsx', "import { MarqueNouveau, useNouveautes }", "import { planArrivee } from '../../vu/arrivee.js';\nimport { MarqueNouveau, useNouveautes }"],
  ['arrivée rejouée (garde retirée)', 'src/vu/Nouveaute.jsx', '  const deja = arrivees.has(cle);', '  const deja = false;'],
  ['deux mouvements sous la scène du bordereau', 'src/vu/Nouveaute.jsx', '  if (retenus.has(cle)) return;', ''],
  ['tableau des annonces sans marque (ordinateur)', 'src/natif/ecrans/AnnoncesTableau.jsx', '    avantTitre: <MarqueNouveau genre="annonces" id={a.cle} t={a.depuis}/>,', ''],
  ['arrivée débranchée', 'src/vu/Nouveaute.jsx', "    if (phase === 'oui') arriver(h, el, genre, sid);", ''],
];

(async () => {
  const fichiers = lireSrc();
  const echecs = await verifier(SRC, fichiers);
  let rouge = echecs.length > 0;
  if (process.argv.includes('--mutation')) {
    const texte = fs.readFileSync(SRC, 'utf8');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arr-mut-'));
    for (const [nom, ou, de, vers] of MUTATIONS) {
      let mod = SRC, fx = fichiers;
      if (ou === 'module') {
        if (!texte.includes(de)) { console.log('✗ mutation introuvable : ' + nom); rouge = true; continue; }
        mod = path.join(dir, 'arrivee-' + Math.random().toString(36).slice(2) + '.mjs');
        fs.writeFileSync(mod, texte.replace(de, vers));
      } else if (ou === 'ajout') {
        fx = { ...fichiers, [de]: vers };
      } else {
        if (!(fichiers[ou] || '').includes(de)) { console.log('✗ mutation introuvable : ' + nom); rouge = true; continue; }
        fx = { ...fichiers, [ou]: fichiers[ou].replace(de, vers) };
      }
      const e = await verifier(mod, fx, { silencieux: true });
      if (e.length) console.log(`✓ mutation « ${nom} » ⇒ rouge (${e.length} échec(s), ex. ${e[0]})`);
      else { console.log(`✗ mutation « ${nom} » n’a rien fait rougir`); rouge = true; }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(rouge ? 1 : 0);
})();
