#!/usr/bin/env node
// (29 déc., interrupteur d'urgence) Une fonction coupée par VRM (liste signée, déjà vérifiée et rangée) RESTE coupée quand la
// liste passe ses 72 h faute de réponse de VRM : « pas su » ne vaut jamais « permis ». Et la liste se relit toutes les 5 min au plus.
// Exécute le VRAI background.js (_fond-vm). Rouge sur le code d'avant (périmée ⇒ null ⇒ permis ; COUPEES_MS = 2 h).
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const src = fs.readFileSync(BG, 'utf8');
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'KO  ') + m); if (!c) ko++; };
(async () => {
  const H = 3600000, now = Date.now();
  const liste = (emise, f) => ({ format: 1, nom: 'vrm-ext-coupees', emise, jusqua: emise + 72 * H, f });
  const essai = async (store) => { const fd = faireFond({ src: BG, store }); return fd.ctx.coupeesEnVigueur(); };
  const frais = await essai({ vrmCoupees: { at: now, essai: now, o: liste(now - H, ['favoris']) } });
  ok(frais && frais.f.includes('favoris'), 'liste fraîche : favoris coupé');
  const vieille = await essai({ vrmCoupees: { at: now - 80 * H, essai: now, o: liste(now - 80 * H, ['favoris', 'republier']) } });
  ok(!!(vieille && vieille.f.includes('favoris') && vieille.f.includes('republier')), 'liste périmée (VRM muet) : ce qui était coupé RESTE coupé');
  const rouverte = await essai({ vrmCoupees: { at: now, essai: now, o: null } });
  ok(rouverte === null, 'lecture neuve sans liste : rien de coupé');
  const fausse = await essai({ vrmCoupees: { at: now, essai: now, o: { format: 2, f: ['tout'] } } });
  ok(fausse === null, 'forme inconnue : ignorée');
  const m = src.match(/const COUPEES_MS = ([^;]+);/);
  let ms = NaN; try { ms = Function('return ' + (m && m[1]))(); } catch (_) {}
  ok(ms > 0 && ms <= 5 * 60000, 'cache de la liste ≤ 5 min (' + ms + ' ms)');
  if (ko) { console.log(ko + ' contrôle(s) rouge(s)'); process.exit(1); }
  console.log('audit-interrupteur-perime : vert');
})().catch((e) => { console.log('KO  ' + (e && e.stack || e)); process.exit(1); });
