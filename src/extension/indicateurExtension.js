// ═══════════════════════════════════════════════════════════════════════════
// LE VOYANT DE L'EXTENSION, À CÔTÉ DU LOGO (20 déc., logo-extension-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, à l'ordinateur : il veut voir d'un coup d'œil si l'extension est allumée, et sur combien de ses navigateurs.
// Règle PURE (aucune lecture, aucun rendu, aucune langue). AUCUNE source neuve : elle lit les faits que la porte
// d'« agir » rassemble déjà (src/App.jsx `SourceAgir` → src/agir/porte.js `poserFaitsAgir`) :
//   · `presences` : les lignes `presence_{appareil}` (src/aDistance.js `lirePresences`, `allume` = vue il y a < 3 min,
//     les comptes ouverts dans SES onglets) — undefined (on lit) · null (pas su) · liste ;
//   · `appareils` : les lignes `ext_appareil_{id}` (src/connexions/connexions.js `requeteConnexions`, projection :
//     ver, atMs, nav, sys, vus, servie, depassee) — undefined · null · liste ;
//   · `ext` : le pont de CE navigateur (`etatNavigateur` : ok / maj = branché à CE compte VRM).
// Trois états, JAMAIS devinés (§5 « pas su ne vaut pas oui ») :
//   'on'     au moins un navigateur allumé (présence < 3 min, fiche publiée < 15 min, ou le pont d'ici branché) ;
//   'off'    les DEUX lectures ont répondu et aucun navigateur n'est allumé ;
//   'passu'  sinon (lecture en cours, ou une lecture ratée sans rien d'allumé ailleurs).
// La version : `etatVersion` de la vue Connexions (la version servie par vrm.center, EXT_ATTENDUE) — à jour · à mettre
// à jour · pas su. Scripts : scripts/bancs/logo-extension-sites.cjs (fixtures de présence servies).
// ═══════════════════════════════════════════════════════════════════════════
import { etatVersion, VU_DIRECT_MS, ANCIEN_MS, RELU_VIEUX_MS } from '../connexions/connexions.js';
import { etatNavigateur } from './peutFaire.js';

const str = (v) => String(v == null ? '' : v).trim();
const ms = (v) => { const t = Number(v); return Number.isFinite(t) && t > 0 ? t : null; };
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const ID = /^[0-9a-f]{6,32}$/;
const SITES = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];

function iciBranche(f) {
  try { const n = etatNavigateur({ ...f, telephone: false }); return n.code === 'ok' || n.code === 'maj'; } catch (_) { return false; }
}

// f : les faits de la porte (ou null tant que rien n'est posé). Rend
//   { etat: 'on'|'off'|'passu', raison: ''|'lecture'|'erreur', n, comptes, navigateurs: [...] }
export function indicateurExtension(f, maintenant = Date.now()) {
  if (!f || typeof f !== 'object') return { etat: 'passu', raison: 'lecture', n: null, comptes: null, navigateurs: [] };
  const presences = f.presences, appareils = f.appareils;
  const ext = obj(f.ext) || {};
  const iciId = str(obj(obj(ext.etat) && ext.etat.ici) && ext.etat.ici.appareil);
  const ici = iciBranche(f);
  const nomsV = obj(obj(f.noms) && f.noms.vinted) || {};
  const par = new Map();
  const prendre = (id) => { if (!par.has(id)) par.set(id, { id, nav: '', sys: '', ver: '', servie: '', depassee: null, atMs: null, allume: false, comptes: [] }); return par.get(id); };
  if (Array.isArray(appareils)) {
    for (const r of appareils) {
      const id = str(r && r.id).replace(/^ext_appareil_/, '');
      if (!ID.test(id)) continue;
      const n = prendre(id); const at = ms(r.atMs);
      n.nav = n.nav || str(r.nav).toLowerCase(); n.sys = n.sys || str(r.sys).toLowerCase();
      if (str(r.ver)) n.ver = str(r.ver);
      n.servie = str(r.servie); n.depassee = r.depassee == null ? null : r.depassee;
      if (at != null) { n.atMs = Math.max(n.atMs || 0, at); if (maintenant - at < VU_DIRECT_MS && at <= maintenant + 120000) n.allume = true; }
      const vus = obj(obj(r.vus) && r.vus.vinted) || {};
      for (const [u, t] of Object.entries(vus)) if (/^\d{1,20}$/.test(u) && ms(t) != null && maintenant - ms(t) < RELU_VIEUX_MS) n.comptes.push({ site: 'vinted', id: u, nom: str(nomsV[u]) });
    }
  }
  if (Array.isArray(presences)) {
    for (const p of presences) {
      const id = str(p && p.id);
      if (!ID.test(id)) continue;
      const n = prendre(id); const at = ms(p.atMs);
      n.nav = str(p.nav).toLowerCase() || n.nav; n.sys = str(p.sys).toLowerCase() || n.sys;
      if (at != null && at >= (n.atMs || 0) && str(p.ver)) n.ver = str(p.ver);
      if (at != null) n.atMs = Math.max(n.atMs || 0, at);
      if (p.allume) n.allume = true;
      for (const c of Array.isArray(p.comptes) ? p.comptes : []) if (c && SITES.includes(c.site) && str(c.id)) n.comptes.push({ site: c.site, id: str(c.id), nom: str(c.nom) });
    }
  }
  if (ici) {
    const n = iciId && ID.test(iciId) ? prendre(iciId) : prendre('ici');
    n.ici = true; n.allume = true; n.atMs = maintenant;
    if (str(ext.version)) n.ver = str(ext.version);
    if (!n.nav && f.navIci) n.nav = str(f.navIci).toLowerCase();
  } else if (iciId && par.has(iciId)) par.get(iciId).ici = true;
  const navigateurs = [];
  for (const n of par.values()) {
    if (!n.allume && !n.ici && (n.atMs == null || maintenant - n.atMs >= ANCIEN_MS)) continue;   // une vieille installation : pas ici (la page Connexions la garde)
    const vus = new Set();
    const comptes = n.comptes.filter((c) => { const k = c.site + ':' + c.id; if (vus.has(k)) return false; vus.add(k); return true; });
    const v = etatVersion({ ver: n.ver, servie: n.servie, depassee: n.depassee }, f.attendue || '');
    navigateurs.push({ id: n.id, ici: !!n.ici, nav: n.nav, sys: n.sys, atMs: n.atMs, allume: n.allume, ver: v.ver, version: v.etat, installer: v.installer, comptes });
  }
  navigateurs.sort((a, b) => (b.ici - a.ici) || (b.allume - a.allume) || ((b.atMs || 0) - (a.atMs || 0)) || a.id.localeCompare(b.id));
  const allumes = navigateurs.filter((n) => n.allume);
  const cles = new Set(); for (const n of allumes) for (const c of n.comptes) cles.add(c.site + ':' + c.id);
  if (allumes.length) return { etat: 'on', raison: '', n: allumes.length, comptes: cles.size, navigateurs };
  if (Array.isArray(presences) && Array.isArray(appareils)) return { etat: 'off', raison: '', n: 0, comptes: 0, navigateurs };
  return { etat: 'passu', raison: presences === undefined || appareils === undefined ? 'lecture' : 'erreur', n: null, comptes: null, navigateurs };
}
