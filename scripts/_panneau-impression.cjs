// Le panneau qui imprime, pour les audits : une page Chromium = le monde isolé de l'onglet vinted.fr. On y injecte les fichiers que
// CE background.js injecte (`FICHIERS_PDF`, dans son ordre) et on y joue la VRAIE fonction `unSeulPdf` de CE vrm-badge.js sur la
// réponse du fond. Rend { ok, code, nom, moteur, octets, textes (une chaîne par page), parTx (le texte des pages de chaque vente) }.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), NM = path.join(R, 'node_modules');
async function ouvrirPanneau(dossierExt) {
  const lire = (f) => { try { return fs.readFileSync(path.join(dossierExt, f), 'utf8'); } catch (_) { return null; } };
  const bg = lire('background.js') || '', mF = /const FICHIERS_PDF = (\[[^\]]*\]);/.exec(bg), fichiers = mF ? JSON.parse(mF[1].replace(/'/g, '"')) : [];
  const badge = lire('vrm-badge.js') || '', mU = /\n  async function unSeulPdf\(r\) \{[\s\S]*?\n  \}\n/.exec(badge);
  const unSeul = mU ? mU[0].trim().replace(/^async function unSeulPdf/, 'async function') : 'async function () { return null; }';
  const { chromium } = require(path.join(NM, 'playwright'));
  const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const lancer = () => chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let nav = await lancer();
  // pdf.js pour LIRE le résultat (jamais pour le fabriquer) : celui du dépôt.
  const lecteur = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'pdfjs-3.11.174.min.js'), 'utf8'), worker = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'pdfjs-3.11.174.worker.min.js'), 'utf8');
  // Une machine chargée peut perdre le navigateur entre deux cas : on en relance un (le cas, lui, se rejoue en entier).
  // Et un navigateur qui ne répond plus (machine surchargée) : coupé au bout de 3 min, relancé, le cas rejoué UNE fois.
  async function imprimer(r, encore = 2) {
    let t = null;
    const delai = new Promise((_, ko) => { t = setTimeout(() => ko(new Error('navigateur muet')), 180000); });
    try { return await Promise.race([imprimer1(r), delai]); }
    catch (e) { if (!encore || !/muet|closed|crash/i.test(String(e && e.message))) throw e; try { await nav.close(); } catch (_) {} nav = await lancer(); return imprimer(r, encore - 1); }
    finally { clearTimeout(t); }
  }
  async function imprimer1(r) {
    if (!nav.isConnected()) nav = await lancer();
    const p = await nav.newPage();
    try {
      await p.setContent('<!doctype html><html><body></body></html>');
      for (const f of fichiers) { const t = lire(f); if (t) await p.addScriptTag({ content: t }); }
      await p.addScriptTag({ content: `window.__unSeulPdf = ${unSeul};` });
      const x = await p.evaluate(async (r) => { const x = await window.__unSeulPdf(r); return x ? { ok: !!x.ok, code: x.code || '', octets: x.octets ? Array.from(x.octets) : null, nom: x.nom || '', moteur: !!x.moteur, inclus: (x.inclus || []).map((i) => ({ tx: String(i.tx), pages: Number(i.pages) || 0 })), offrePasLue: x.offrePasLue || 0 } : null; }, r);
      if (!x || !x.octets) return x || { ok: false, code: 'rien', textes: [], parTx: {} };
      const q = await nav.newPage();
      try {
        await q.setContent('<!doctype html><html><body></body></html>'); await q.addScriptTag({ content: worker }); await q.addScriptTag({ content: lecteur });
        x.textes = await q.evaluate(async (oct) => { const L = globalThis.pdfjsLib; const d = await L.getDocument({ data: new Uint8Array(oct), isEvalSupported: false }).promise; const out = []; for (let i = 1; i <= d.numPages; i++) { const t = await (await d.getPage(i)).getTextContent(); out.push(t.items.map((y) => y.str).join(' ').replace(/\s+/g, ' ').trim()); } return out; }, x.octets);
      } finally { await q.close(); }
      // Les pages de chaque vente, dans l'ordre (le moteur dit combien de pages chacune a pris).
      x.parTx = {}; let k = 0;
      for (const i of x.inclus) { const n = i.pages || 1; x.parTx[i.tx] = x.textes.slice(k, k + n).join(' | '); k += n; }
      if (!x.inclus.length && x.textes.length === 1 && r && r.pdfs && r.pdfs[0]) x.parTx[String(r.pdfs[0].tx)] = x.textes[0];
      return x;
    } finally { await p.close(); }
  }
  return { imprimer, fermer: () => nav.close().catch(() => {}) };
}
module.exports = { ouvrirPanneau };
