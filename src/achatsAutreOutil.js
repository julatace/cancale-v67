// ═══════════════════════════════════════════════════════════════════════════
// LES ACHATS LUS SUR UN AUTRE OUTIL VINTED (extension 5.515.0, `achatsautreoutil`) — 3 déc. 2026
// ═══════════════════════════════════════════════════════════════════════════
// Ses COMPTES D'ACHAT ne sont connectés qu'à un outil multi-comptes tiers. Quand il ouvre
// les pages Achats de cet outil, l'extension (tiers-forme.js → tiers-relais.js →
// background.js `tiersRecevoirAchats`) range les achats SÛRS (n° de transaction Vinted
// sous un nom explicite + montant en EUR) dans `harvest_{compte VRM}_achats_tiers_{t1|t2}`
// = { type:'achats_tiers', outil, v:1, achats: { 'tx:N': rec } } — la MÊME forme
// d'enregistrement que l'import du fichier CSV (src/importAchatsCsv.js `lireLigneCsv`).
// Ce module les LIT et les réunit ; la fusion avec les achats Vinted captés est celle de
// l'import CSV (`fusionAchatsImportes` : par identité — n° de transaction, article —,
// jamais par titre ; un achat déjà capté garde tout).
//
// Trois états (racine §5) : `null` = pas su (lecture ratée : aucun achat de l'autre outil
// n'est montré, rien n'est inventé) · `{}` = aucun · la carte lue.
// Récit : docs/passation/2026-12-03-achats-autre-outil-capture.md.
// ═══════════════════════════════════════════════════════════════════════════
import { fusionnerRec, identitesRec, fusionAchatsImportes, ventilationImport } from './importAchatsCsv.js';

export const FAMILLE_AUTRE_OUTIL = 'harvest_*_achats_tiers_*';
const RE_LIGNE = /^harvest_[0-9a-f-]{20,40}_achats_tiers_t[12]$/i;
const RE_CLE = /^tx:\d{5,20}$/;

// Les lignes lues (`[{ id, achats }]`) ⇒ une carte { cle: rec } ; deux outils qui portent le même achat
// (même n° de transaction ou même article) ⇒ UN enregistrement, fusionné.
export function achatsDesLignes(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = {}; const parId = new Map();
  for (const l of lignes) {
    if (!l || !RE_LIGNE.test(String(l.id || '')) || !l.achats || typeof l.achats !== 'object' || Array.isArray(l.achats)) continue;
    for (const [cle, rec] of Object.entries(l.achats)) {
      if (!RE_CLE.test(cle) || !rec || typeof rec !== 'object' || rec.devise !== 'EUR' || rec.cle !== cle) continue;
      const r = { ...rec, autreOutil: true };
      const deja = identitesRec(r).map((k) => parId.get(k)).find(Boolean);
      const fus = deja ? fusionnerRec(out[deja], r) : r;
      if (deja && deja !== fus.cle) delete out[deja];
      out[fus.cle] = fus;
      for (const k of identitesRec(fus)) parId.set(k, fus.cle);
    }
  }
  return out;
}

// Les achats montrés : captés + ceux de l'autre outil, sans doublon. Ceux qui viennent de l'autre outil portent
// `_autreOutil` (la pastille discrète) ; `exclus` : transferts entre ses comptes, achats masqués.
export function avecAchatsAutreOutil(captes, importes, opts = {}) {
  if (!importes || typeof importes !== 'object' || !Object.keys(importes).length) return Array.isArray(captes) ? captes : [];
  const cles = new Set(Object.keys(importes));
  return fusionAchatsImportes(captes, importes, opts).map((o) => (o && o._importe && cles.has(o._cleImport) ? { ...o, _autreOutil: true } : o));
}

// Le reçu d'un achat de l'autre outil : son TOTAL payé seulement (le prix de l'article seul n'est pas le reçu,
// src/prixAchatRecu.js) ; un lot ⇒ la règle du prix le refuse d'elle-même (`lot`).
export function ventilationAutreOutil(o) {
  if (!o || !o._autreOutil) return null;
  if (!Number.isSafeInteger(o._totalImporteC)) return null;
  return ventilationImport(o);
}

// La lecture : la famille entière (RLS : seulement SES lignes), projetée (`data->achats`), gardée 60 s.
let _memo = null;
export function lireAchatsAutreOutil({ base, entetes, frais = false } = {}) {
  if (!frais && _memo && Date.now() - _memo.t < 60000) return _memo.p;
  const p = (async () => {
    try {
      const r = await fetch(`${base}/rest/v1/app_data?id=like.harvest_*_achats_tiers_*&select=id,achats:data->achats`, { headers: typeof entetes === 'function' ? entetes() : entetes, cache: 'no-store' });
      if (!r.ok) return null;
      return achatsDesLignes(await r.json());
    } catch (_) { return null; }
  })();
  const e = { t: Date.now(), p }; _memo = e;
  p.then((v) => { if (v === null && _memo === e) _memo = null; });
  return p;
}
export const oublierAchatsAutreOutil = () => { _memo = null; };
