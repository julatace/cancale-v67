// ════════════════════════════════════════════════════════════════════════════
//  eBAY APRÈS LA VENTE — LES DEUX FEUILLES DE « CE MATIN » (11 déc. 2026, lot ebay-apres-vente)
//  Règles : src/ebay/apresVente.js (pures, exécutées par scripts/audit-ebay-apres-vente-11dec.cjs).
//  Récit : docs/passation/2026-12-11-ebay-apres-vente.md.
//
//  · « À répondre sur eBay » : chaque retour / litige où eBay attend le vendeur, avec la date LUE chez eBay (« Délai non lu »
//    sinon). (24 déc., ebay-litiges) Le toucher ouvre l'écran de VRM pour CE retour / CE litige quand VRM sait y répondre
//    (src/ebay/litigeCible.js) ; un « cas » eBay garde LA page d'eBay. VRM ne répond à rien à sa place : SON geste, confirmé.
//  · « Vendues ailleurs, encore sur eBay » : une annonce de la liste prouvée (`vrm_retirer_partout`, identité seulement)
//    encore achetable dans la DERNIÈRE lecture d'eBay. SON toucher ⇒ confirmation ⇒ la route `retirer` (`pause: true` :
//    quantité 0 si « en rupture » est lue activée chez eBay, sinon fin — la règle du 9 déc.). « Pas sûr » : un lien, jamais
//    un geste. « À vérifier » : ce qui n'est pas su, avec sa raison.
//  Aucune carte qui revient gronder (§2.10) : ces feuilles s'ouvrent depuis une ligne de « Ce matin » qui n'existe que s'il y
//  a quelque chose.
// ════════════════════════════════════════════════════════════════════════════
import React, { useState } from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Feuille, Vignette, Plaque } from '../natif/index.js';
import { lienRepondre } from './apresVente.js';
import { vrmSaitRepondre, ouvrirLitigeEbay } from './litigeCible.js';   // (24 déc., ebay-litiges) ce que VRM sait traiter s'ouvre DANS VRM

const dateLue = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const ouvrir = (url) => (url ? () => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} } : null);
const lienItem = (id, domaine = 'www.ebay.fr') => (/^\d{9,19}$/.test(String(id || '')) ? `https://${domaine}/itm/${id}` : '');

export function FeuilleARepondreEbay({ donnees, onFermer, domaine = 'www.ebay.fr' }) {
  const d = donnees;
  const ko = d && Array.isArray(d.ko) ? d.ko : [];
  const pied = ko.length ? tr('eav.rep.passu', { quoi: [...new Set(ko.map((k) => tr(k.startsWith('retours') ? 'eav.rep.ko.retours' : 'eav.rep.ko.litiges')))].join(', ') }) : '';
  return (
    <Feuille onFermer={onFermer} titre={tr('eav.rep.titre')} attrs={{ 'data-eav-feuille': 'repondre', 'data-eav-n': d ? String(d.n) : '' }}>
      <Groupe pied={pied} attrs={{ 'data-eav-ko': ko.join(',') }}>
        {!d || !d.lignes.length ? <Rangee titre={tr('eav.rep.rien')} attrs={{ 'data-eav-vide': '' }}/> : d.lignes.map((l) => (
          <Rangee key={l.sorte + ':' + l.id} titre={tr('eav.rep.sorte.' + l.sorte) + (l.titre ? ' · ' + l.titre : '')}
            plaque={l.num ? <Plaque numero={l.num}/> : null}
            sousTitre={l.limite ? tr('eav.rep.avant', { date: dateLue(l.limite) }) : tr('eav.rep.delaiNonLu')}
            onClick={vrmSaitRepondre(l) ? () => { if (ouvrirLitigeEbay(l) && onFermer) onFermer(); } : ouvrir(lienRepondre(l, domaine))} fin="chevron"
            valeur={vrmSaitRepondre(l) ? tr('elit.repondre') : tr('elit.surEbay')}
            attrs={{ 'data-eav-ligne': l.sorte, 'data-eav-id': l.id, 'data-eav-ou': vrmSaitRepondre(l) ? 'vrm' : 'ebay', 'data-eav-limite': l.limite ? l.limite.slice(0, 10) : '', 'data-eav-num': l.num || '', 'aria-label': (vrmSaitRepondre(l) ? tr('elit.repondreVrm') : tr('eav.rep.ouvrir')) + ' · ' + tr('eav.rep.sorte.' + l.sorte) }}/>
        ))}
      </Groupe>
    </Feuille>
  );
}

// `donnees` : la sortie d'`encoreSurEbay` ; `confirmer({ titre, desc, ok })` ⇒ Promise<bool> ; `entetes` : les en-têtes de session ;
// `corpsCompte(ref)` : le corps qui désigne le compte eBay (`corpsCompteEbay`) ; `onFait` : relire après un retrait.
export function FeuilleEncoreSurEbay({ donnees, onFermer, confirmer, entetes, corpsCompte = () => ({}), onFait = null, domaine = 'www.ebay.fr' }) {
  const d = donnees;
  const [res, setRes] = useState({});   // itemId → { etat: 'envoi'|'pause'|'fin'|'incertain'|'refus', texte }
  const retirer = async (e) => {
    if (res[e.itemId] && res[e.itemId].etat !== 'refus') return;
    const ok = await confirmer({ titre: tr('eav.enc.conf.titre', { n: e.num || '' }), desc: tr('eav.enc.conf.desc', { site: e.venduSur || '—' }), ok: tr('eav.enc.conf.ok') });
    if (!ok) return;
    setRes((r) => ({ ...r, [e.itemId]: { etat: 'envoi', texte: '' } }));
    try {
      const j = await appelerEbay('retirer', { itemId: e.itemId, confirme: true, pause: true, sku: e.sku || '', titre: e.titre || '', ou: e.venduSur || '', ...corpsCompte(e.compte) }, entetes, { write: true });
      const etat = j.mode === 'pause' ? 'pause' : 'fin';
      setRes((r) => ({ ...r, [e.itemId]: { etat, texte: tr('eav.enc.fait.' + etat) } }));
      if (onFait) onFait();
    } catch (err) {
      const inc = err && err.reason === 'incertain';
      setRes((r) => ({ ...r, [e.itemId]: { etat: inc ? 'incertain' : 'refus', texte: inc ? tr('eav.enc.incertain') : tr('eav.enc.refus', { raison: String((err && err.message) || '—') }) } }));
    }
  };
  const vignette = (e) => <Vignette src={e.photo || ''} alt="" taille={44}/>;
  if (!d) return (
    <Feuille onFermer={onFermer} titre={tr('eav.enc.titre')} attrs={{ 'data-eav-feuille': 'encore', 'data-eav-etat': 'passu' }}>
      <Groupe><Rangee titre={tr('eav.enc.passu')} valeur="—"/></Groupe>
    </Feuille>
  );
  return (
    <Feuille onFermer={onFermer} titre={tr('eav.enc.titre')} attrs={{ 'data-eav-feuille': 'encore', 'data-eav-etat': 'lu', 'data-eav-ecarts': String(d.ecarts.length), 'data-eav-pas-surs': String(d.pasSurs.length), 'data-eav-a-verifier': String(d.aVerifier.length) }}>
      <Groupe>
        {!d.ecarts.length ? <Rangee titre={tr('eav.enc.rien')} attrs={{ 'data-eav-vide': '' }}/> : d.ecarts.map((e) => {
          const r = res[e.itemId];
          const fait = r && (r.etat === 'pause' || r.etat === 'fin');
          return (
            <Rangee key={e.itemId} titre={e.titre || e.itemId} lignes={2} vignette={vignette(e)} plaque={e.num ? <Plaque numero={e.num}/> : null}
              sousTitre={tr('eav.enc.vendue', { site: e.venduSur || '—', q: nombre(e.qty) }) + (e.journal ? ' · ' + tr('eav.enc.journal.' + e.journal) : '')} sousLignes={2}
              valeur={fait ? null : tr('eav.enc.retirer')} note={r ? r.texte : ''} indisponible={!!r && r.etat === 'envoi'}
              onClick={fait || (r && r.etat === 'incertain') ? null : () => retirer(e)} fin={fait ? null : 'chevron'}
              attrs={{ 'data-eav-ecart': e.itemId, 'data-eav-num': e.num || '', 'data-eav-journal': e.journal || '', 'data-eav-resultat': r ? r.etat : '' }}/>
          );
        })}
      </Groupe>
      {d.pasSurs.length ? (
        <Groupe titre={tr('eav.enc.pasSur.titre')}>
          {d.pasSurs.map((e) => (
            <Rangee key={e.itemId} titre={e.titre || e.itemId} vignette={vignette(e)} plaque={e.num ? <Plaque numero={e.num}/> : null}
              sousTitre={tr('eav.enc.pasSur.sous')} onClick={ouvrir(lienItem(e.itemId, domaine))} fin="chevron"
              attrs={{ 'data-eav-pas-sur': e.itemId, 'aria-label': tr('eav.enc.voir') + ' · ' + (e.titre || e.itemId) }}/>
          ))}
        </Groupe>
      ) : null}
      {d.aVerifier.length ? (
        <Groupe titre={tr('eav.enc.verifier.titre')}>
          {d.aVerifier.map((e) => (
            <Rangee key={e.itemId} titre={e.titre || e.itemId} vignette={vignette(e)} plaque={e.num ? <Plaque numero={e.num}/> : null}
              sousTitre={tr('eav.enc.raison.' + e.raison)} onClick={ouvrir(lienItem(e.itemId, domaine))} fin="chevron"
              attrs={{ 'data-eav-a-verifier': e.itemId, 'data-eav-raison': e.raison, 'aria-label': tr('eav.enc.voir') + ' · ' + (e.titre || e.itemId) }}/>
          ))}
        </Groupe>
      ) : null}
    </Feuille>
  );
}
