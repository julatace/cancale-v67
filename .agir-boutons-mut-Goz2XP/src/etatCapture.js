// ═══════════════════════════════════════════════════════════════════════════
// L'ÉTAT DE LA CAPTURE (11 déc., budget-stable) — sorti TEL QUEL de src/ToutVaBien.jsx
// ═══════════════════════════════════════════════════════════════════════════
// La ligne de fraîcheur de Ma journée (src/LigneFraicheur.jsx) n'a besoin que de ce crochet ; l'importer depuis
// ToutVaBien.jsx tirait tout l'écran « Tout va bien ? » et ses dépendances (Stock, FacturePro, le reste du français…)
// dans l'ouverture de Ma journée. Même code, même ordre : rien ne change à l'écran.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { lignesFraicheur } from './fraicheurComptes.js';
import { tf } from './fraicheurTextes.js';   // (15 déc.) « dans le navigateur où est l’extension VRM », traduit
import { nomPlateforme } from './plateformes.js';
import { SELECT_APPAREILS, PREFIXE_APPAREIL, ACTIF_MS, lireAppareils, pannesCapture, pannesLectureDe } from '../api/_lib/garde-capture.js';
import { SUPABASE_URL, sbAuth, lireTout, lireCapturesDetail, fetchVintedAccounts, useComptesAutresSites, EXT_ATTENDUE, load } from './App.jsx';
import { lireEtatsComptes } from './etatsComptesLecture.js';

// La dernière version qui a écrit, n'importe où (les extensions d'avant la 5.327
// ne publient pas leur appareil) : `panel_diag_capture`. Trois états.
async function lireDerniereVersion() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_diag_capture&select=ver:data->>ver,code:data->>verCode,at:data->>majAt`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    const d = rows[0] || {};
    return { ver: d.ver ? String(d.ver) : '', code: d.code ? String(d.code) : '', at: Date.parse(d.at || '') || 0 };
  } catch (_) { return null; }
}
// (11 nov., intégration) La lecture partagée avec « Santé des comptes » (une seule requête en vol).
const lireEtatsVinted = () => lireEtatsComptes();
// Un appareil actif qui porte une preuve (un refus courant, un compte vu) : seul
// cas où la ligne ambre a besoin de lire les comptes.
const aUnePreuve = (apps, maintenant) => (apps || []).some((a) => maintenant - a.at <= ACTIF_MS && Object.values(a.flux).some((f) => f && f.koAt && !(f.okAt > f.koAt))
  || Object.values(a.vus).some((m) => Object.keys(m || {}).length));

// L'état : undefined (on lit) · objet { appareils, comptes, lignes, pannes, ancien, passu[] }.
export function useEtatCapture({ complet = false, actif = true } = {}) {
  const [tour, setTour] = React.useState(0);
  const [base, setBase] = React.useState(undefined);
  const [lireComptes, setLireComptes] = React.useState(complet);
  const [autres] = useComptesAutresSites(actif && lireComptes);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    setBase(undefined);
    (async () => {
      const maintenant = Date.now();
      const [rows, ancien] = await Promise.all([lireTout(`id=like.${PREFIXE_APPAREIL}*&select=${SELECT_APPAREILS}`), complet ? lireDerniereVersion() : Promise.resolve(undefined)]);
      const appareils = lireAppareils(rows, maintenant);
      const besoin = complet || aUnePreuve(appareils, maintenant);
      if (mort) return;
      if (!besoin) { setBase({ appareils, ancien, vinted: [], lu: true, at: Date.now() }); return; }
      setLireComptes(true);
      const [comptes, caps, etats] = await Promise.all([fetchVintedAccounts(), lireCapturesDetail(), lireEtatsVinted()]);
      if (mort) return;
      const masques = new Set((load('vinted_accounts_hidden', []) || []).map(String));
      const vinted = Array.isArray(comptes) && caps && etats ? comptes.map((a) => {
        const uid = String((a && a.vinted_user_id) || '');
        return uid ? { plateforme: 'vinted', id: uid, nom: a.login || '', lu: caps.by[uid] || null, banni: !!(etats[uid] && etats[uid].etat === 'banni'), masque: masques.has(uid),
          ventesLu: caps.ventes[uid] || null, annoncesLu: caps.annonces[uid] || null } : null;
      }).filter(Boolean) : null;
      // (9 nov.) La date des ACHATS de chaque compte, pour la ligne de fraîcheur (src/fraicheur.js) ; null = pas su.
      setBase({ appareils, ancien, vinted, achats: caps ? (caps.achats || {}) : null, lu: true, at: Date.now() });
    })();
    return () => { mort = true; };
  }, [tour, actif, complet]);
  const relire = React.useCallback(() => setTour((t) => t + 1), []);
  return React.useMemo(() => {
    if (base === undefined) return { etat: undefined, relire };
    const maintenant = Date.now();
    const autresPrets = lireComptes && autres && ['leboncoin', 'vestiaire', 'ebay'].every((p) => autres[p] !== undefined);
    const passu = [];
    if (base.appareils === null) passu.push('tes appareils');
    if (base.vinted === null) passu.push('Vinted');
    const tous = [...(base.vinted || [])];
    if (autresPrets) for (const p of ['leboncoin', 'vestiaire', 'ebay']) { if (autres[p] === null) passu.push(nomPlateforme(p)); else tous.push(...autres[p]); }
    const pannes = base.appareils ? (pannesCapture({ comptes: tous.map((c) => ({ ...c, ecarte: !!(c.masque || c.banni || c.delie || c.nonIdentifie) })), appareils: base.appareils, attendue: EXT_ATTENDUE, maintenant }) || []) : [];
    const lignes = lignesFraicheur(tous, { maintenant, dans: tf('fraiche.l.navExt') });
    // (11 déc., ext. 5.613 `autodiag`) Les lectures essentielles qu'une extension signale en panne répétée (code, chemin).
    const pannesLecture = pannesLectureDe(base.appareils || [], maintenant);
    return { etat: { ...base, pannes, pannesLecture, lignes, passu, comptesPrets: !lireComptes || (base.vinted !== undefined && (!complet || autresPrets)), maintenant }, relire };
  }, [base, autres, lireComptes, complet, relire]);
}
