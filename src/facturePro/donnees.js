// ════════════════════════════════════════════════════════════════════════════
//  LES FACTURES PRO LUES — les données de src/FacturePro.jsx (24 déc., vitesse)
// ════════════════════════════════════════════════════════════════════════════
// Déplacé TEL QUEL de src/FacturePro.jsx (qui l'importe et le réexporte) : la liste de Ventes (src/ecrans/VentesToutes.jsx)
// n'a besoin que de `etatFacturePro` pour décider de la colonne « Facture » — elle téléchargeait tout FacturePro (≈ 43 Ko
// compressés) à chaque ouverture de Ventes. Un seul état partagé (ce module) : FacturePro et Ventes lisent les mêmes données.
import React from 'react';
import { SELECT_TXN_PREUVE, SELECT_CONV_PREUVE, transactionsLues } from './rattachement.js';
import { SELECT_FACTURES_PRO } from './registre.js';
import { comptesProFacture } from '../vintedPro.js';
import { lireCfgPartagee } from './fiche.js';
import { verifierSiret } from './regleFiche.js';

let _donnees; const _ecoutesDonnees = new Set(); let _enCours = null;
// (11 nov., lot DJ1 — « je viens de faire une vente sur mon compte Pro, et je n'ai pas le
// bouton ») Ces lectures étaient faites UNE fois par chargement : l'app restée ouverte
// (iPhone) ne voyait jamais l'e-mail de vente Pro arrivé ensuite ⇒ pas de bouton. Elles
// sont relues quand elles ont plus de `FACTURES_FRAICHES_MS` : au retour sur l'app, à
// l'ouverture d'une ligne, et quand une vente d'un compte Pro n'a pas encore son e-mail.
let _luA = 0;
export const FACTURES_FRAICHES_MS = 60 * 1000;
export const factures_perimees = () => _donnees === undefined || Date.now() - _luA > FACTURES_FRAICHES_MS;
if (typeof document !== 'undefined') {
  try { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && _ecoutesDonnees.size && factures_perimees() && _depsDonnees) relireFactures(_depsDonnees); }); } catch (_) {}
}
let _depsDonnees = null;
async function lireTransactionsPreuve(deps, txs) {
  const liste = [...new Set((txs || []).map(String).filter((t) => /^\d{4,20}$/.test(t)))];
  const lt = [], lc = [];
  for (let i = 0; i < liste.length; i += 40) {
    const part = liste.slice(i, i + 40).join(',');
    const [a, b] = await Promise.all([
      deps.lireTout(`id=like.harvest_%25_txn_%25&meta->>id=in.(${part})&${SELECT_TXN_PREUVE}`, { strict: true }),
      deps.lireTout(`id=like.harvest_%25_conv_%25&data->payload->conversation->transaction->>id=in.(${part})&${SELECT_CONV_PREUVE}`, { strict: true }),
    ]);
    if (!Array.isArray(a) || !Array.isArray(b)) return null;
    lt.push(...a); lc.push(...b);
  }
  return transactionsLues(lt, lc);
}
export function relireFactures(deps) {
  if (_enCours) return _enCours;
  _enCours = (async () => {
    const [ventes, profils, factures] = await Promise.all([
      deps.lireTout('id=like.email_sale_*&data->>pro=eq.true&select=transaction:data->>transaction,nom:data->>nomComplet,adresse:data->>adresse,email:data->>email,account:data->>account,designation:data->>designation,prix:data->>prix,receivedAt:data->>receivedAt,uid:data->>uid,pseudo:data->>pseudo,photo:data->>photo,expediteur:data->>expediteur', { strict: true }),
      deps.lireTout('id=like.harvest_*_profile&select=id,uid:data->>uid,business:data->payload->user->business,business_account_id:data->payload->user->business_account_id,business_account:data->payload->user->business_account'),
      deps.lireTout(`id=like.email_invoice_*&select=${SELECT_FACTURES_PRO}`, { strict: true }),
    ]);
    const v = Array.isArray(ventes) && Array.isArray(factures) ? (() => {
      // Les e-mails de vente Pro PAR n° de transaction (une LISTE : deux e-mails au
      // même n° sont deux candidats que la règle doit voir).
      const ventesPro = new Map();
      for (const x of ventes) { if (!x || !x.transaction) continue; const k = String(x.transaction); if (!ventesPro.has(k)) ventesPro.set(k, []); ventesPro.get(k).push(x); }
      return {
        ventesPro,
        factures: new Map(factures.filter((x) => x && x.transaction && /^email_invoice_tx/.test(x.id)).map((x) => [String(x.transaction), x])),
        // Le profil Vinted du compte : professionnel ? (la MÊME règle que l'app,
        // `typeCompteVinted`) — true · false · absent (pas su).
        // (11 nov., lot vinted-pro) + les comptes dont Vinted a écrit « membre Vinted Pro » dans
        // un e-mail de vente, là où le profil n'est pas lu (src/vintedPro.js). Jamais un « false » inventé.
        comptesPro: comptesProFacture(new Map((Array.isArray(profils) ? profils : []).map((r) => {
          const uid = String(r.uid || ((r.id || '').match(/^harvest_(\d+)_profile$/) || [])[1] || '');
          return [uid, deps.typeCompteVinted({ user: { business: r.business, business_account_id: r.business_account_id, business_account: r.business_account } })];
        }).filter(([u, t]) => u && typeof t === 'boolean')), ventes.map((x) => x && x.uid)),
        avoirs: new Map(factures.filter((x) => x && x.transaction && /^email_invoice_av/.test(x.id)).map((x) => [String(x.transaction), x])),
        // (10 nov., lot Q) Toutes les lignes (registre, trous de la numérotation).
        toutes: factures.filter(Boolean),
      };
    })() : null;
    // (30 nov., lot facture-acheteur-pro-bouton) La TRANSACTION et la CONVERSATION Vinted de chaque vente Pro (2e chemin
    // de la preuve, src/facturePro/rattachement.js) : projetées, par paquets de 40 n°. `null` = pas su (jamais [] : une
    // lecture ratée ne dit pas « Vinted n'a rien transmis »).
    if (v) v.transactions = await lireTransactionsPreuve(deps, [...v.ventesPro.keys()]);
    // Une relecture ratée ne remplace pas une lecture réussie (« rien lu » ne vaut pas « rien »).
    if (v || _donnees === undefined) _donnees = v;
    _enCours = null; _luA = Date.now();
    _ecoutesDonnees.forEach((f) => { try { f(_donnees); } catch (_) {} });
    return _donnees;
  })();
  return _enCours;
}
export function useFactures(deps) {
  const [d, setD] = React.useState(_donnees);
  React.useEffect(() => { _depsDonnees = deps; _ecoutesDonnees.add(setD); if (factures_perimees()) relireFactures(deps); else if (_donnees !== d) setD(_donnees); return () => { _ecoutesDonnees.delete(setD); }; }, [deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return d;
}
// (29 déc., revue « ventes ») la même règle que `useFactures` : des données encore FRAÎCHES (`factures_perimees`) ne se relisent pas —
// revenir sur Ventes ne relance plus les trois lectures paginées des factures Pro à chaque ouverture.
export async function etatFacturePro(deps) {
  const [d, cfg] = await Promise.all([factures_perimees() ? relireFactures(deps) : Promise.resolve(_donnees), lireCfgPartagee(deps).catch(() => null)]);
  if (!d) return null;
  const comptes = new Set([...d.comptesPro].filter(([, v]) => v === true).map(([u]) => String(u)));
  for (const [, ms] of d.ventesPro) for (const m of ms) if (m && m.uid) comptes.add(String(m.uid));
  return { siret: !!(cfg && verifierSiret(cfg.siret).etat === 'ok'), comptes, tx: new Set([...d.factures.keys()].map(String)) };
}
