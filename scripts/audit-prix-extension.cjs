// ════════════════════════════════════════════════════════════════════════════
//  AUCUN PRIX D'OFFRE ÉCRIT EN DUR DANS L'EXTENSION (23 déc., nouvelle grille 9,99 € / 19,99 € / 24,99 €)
//  Une phrase de refus de l'extension disait « L'offre Extension (10 €) » quand la grille avait changé : un prix codé ici
//  finit faux. Règle : le TEXTE du serveur (`message` de /api/compte?mode=permis) est dit tel quel ; le repli de l'extension
//  ne porte aucun prix (« Pas compris dans ton offre »).
//   A  aucun « 10 € », « 20 € », « 25 € » (ni « €10 », « 10 euros », « 10,00 € ») dans le CODE de vinted-sync-extension/
//      (commentaires retirés avant de chercher ; pdf-lib exclu) ;
//   B  le VRAI background.js (scripts/_fond-vm.cjs) : un refus du serveur AVEC son texte ⇒ ce texte, mot pour mot (prix
//      compris) ; un refus SANS texte ⇒ la phrase de repli, sans aucun prix (aucun « € ») ;
//  --mutation : un « 10 € » remis dans une phrase, un « €20 » anglais, le texte du serveur ignoré ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
const PRIX_INTERDIT = /(?<![\d.,])(?:10|20|25)(?:[.,]00)?\s?€|€\s?(?:10|20|25)(?![\d.,])|(?<![\d.,])(?:10|20|25)\s?euros?\b/i;

// Les commentaires retirés par un petit lecteur qui suit les chaînes ('…', "…", `…`) et les regex littérales : un `//` ou
// un `/*` DANS une chaîne (une adresse `https://*.vinted.fr/*`) n'est jamais pris pour un commentaire.
function sansCommentaires(t) {
  let o = '', i = 0, prev = '';
  const n = t.length;
  while (i < n) {
    const c = t[i], d = t[i + 1];
    if (c === '/' && d === '/') { while (i < n && t[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const f = t.indexOf('*/', i + 2), fin = f < 0 ? n : f + 2; o += ' ' + t.slice(i, fin).replace(/[^\n]/g, ''); i = fin; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let k = i + 1; while (k < n && t[k] !== c) { if (t[k] === '\\') k++; k++; }
      o += t.slice(i, k + 1); i = k + 1; prev = c; continue;
    }
    if (c === '/' && (/[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || prev === '' || /\b(return|typeof|case)$/.test(o.slice(-8)))) {
      let k = i + 1, classe = false; while (k < n && t[k] !== '\n') { if (t[k] === '\\') { k += 2; continue; } if (t[k] === '[') classe = true; else if (t[k] === ']') classe = false; else if (t[k] === '/' && !classe) break; k++; }
      o += t.slice(i, k + 1); i = k + 1; prev = '/'; continue;
    }
    o += c; if (!/\s/.test(c)) prev = c; i++;
  }
  return o;
}
function chercher(fichiers) {
  const pb = [];
  for (const [f, t] of Object.entries(fichiers)) {
    sansCommentaires(t).split('\n').forEach((l, i) => { const m = PRIX_INTERDIT.exec(l); if (m) pb.push(`A ${f}:${i + 1} prix d'offre écrit en dur « ${m[0]} »`); });
  }
  return pb;
}
function lireFichiers() {
  const out = {};
  for (const f of fs.readdirSync(EXT)) if (/\.(js|html)$/.test(f) && !/^pdf-lib/.test(f)) out[f] = fs.readFileSync(path.join(EXT, f), 'utf8');
  return out;
}
async function serveur(src) {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const essai = async (corps) => {
    const f = faireFond({ src });
    f.ctx.fetch = async (u) => {
      if (/vrm\.center\/api\/compte\?mode=permis/.test(String(u))) { const t = JSON.stringify(corps); return { ok: false, status: 403, headers: { get: () => 'application/json' }, json: async () => JSON.parse(t), text: async () => t }; }
      return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}), text: async () => '' };
    };
    return f.ctx.permisGeste('clic', 'vinted', { compte: '111' });
  };
  try {
    const TEXTE = 'Pas dans ton offre Essentiel (9,99 €) : Tout VRM (19,99 €) l’ouvre. Rien n’est parti.';
    const a = await essai({ ok: false, plan: 'gratuit', raison: 'plan', message: TEXTE });
    ok(a && a.ok === false && a.error === TEXTE, `B le texte du serveur n'est pas dit tel quel (${JSON.stringify(a && a.error)})`);
    for (const raison of ['plan', 'quota', 'comptes', 'kops', 'plateforme']) {
      const b = await essai({ ok: false, plan: 'gratuit', raison });
      ok(b && b.ok === false && typeof b.error === 'string' && b.error.length > 10 && !/€|euro/i.test(b.error), `B repli « ${raison} » sans texte du serveur : un prix dit (${JSON.stringify(b && b.error)})`);
    }
  } catch (e) { pb.push('B : ' + String(e && e.stack || e)); }
  return pb;
}

(async () => {
  const fichiers = lireFichiers();
  const bgSrc = path.join(EXT, 'background.js');
  let pb = [...chercher(fichiers), ...await serveur(bgSrc)];
  if (process.argv.includes('--mutation')) {
    const bg = fichiers['background.js'];
    // Le contrôle ignore bien un commentaire (un faux rouge ne prouve rien) :
    if (chercher({ 'x.js': '// offre à 20 €\nconst a = 1; /* 10 € */' }).length) pb.push('mutation : un commentaire compte comme un prix');
    const M = [
      ['« 10 € » remis dans un repli', 'A', () => ({ ...fichiers, 'background.js': bg.replace("plan: 'Pas compris dans ton offre : rien n’est parti.", "plan: 'Pas compris dans ton offre : rien n’est parti. L’offre Extension (10 €) l’ouvre.") })],
      ['« €20 » anglais dans le panneau', 'A', () => ({ ...fichiers, 'vrm-ui.js': fichiers['vrm-ui.js'].replace('Included in the Tout VRM plan.', 'Included in the Tout VRM plan (€20).') })],
      ['« 25 euros » dans la fenêtre', 'A', () => ({ ...fichiers, 'popup.js': fichiers['popup.js'].replace("rien n’est lu ici.'", "rien n’est lu ici. Illimité : 25 euros.'") })],
      ['texte du serveur ignoré', 'B', () => bg.replace('error: r.message || PHRASES_PERMIS[r.raison] || PHRASES_PERMIS.plan', 'error: PHRASES_PERMIS[r.raison] || PHRASES_PERMIS.plan')],
      ['repli avec prix', 'B', () => bg.replace("kops: 'Kops n’est pas compris dans ton offre :", "kops: 'Kops est dans Tout VRM (19,99 €) :")],
    ];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prix-ext-'));
    for (const [nom, sorte, f] of M) {
      const v = f();
      let r;
      if (sorte === 'A') { if (JSON.stringify(v) === JSON.stringify(fichiers)) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; } r = chercher(v); }
      else { if (v === bg) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; } const p = path.join(dir, 'background.js'); fs.writeFileSync(p, v); r = await serveur(p); }
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (pb.length) { console.error('✗ audit-prix-extension\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-prix-extension : aucun prix d’offre en dur dans l’extension ; le texte du serveur est dit, le repli sans prix');
})();
