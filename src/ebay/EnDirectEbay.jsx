// ════════════════════════════════════════════════════════════════════════════
//  RÉGLAGES → eBAY → « eBay en direct » (4 déc. 2026, lot ebay-temps-reel)
// ════════════════════════════════════════════════════════════════════════════
// Une vente, une offre ou une question eBay arrive TOUT DE SUITE quand eBay prévient VRM lui-même (Platform
// Notifications, signées : api/_lib/ebay-temps-reel.js). Ici, par compte eBay :
//   · l'état RELU chez eBay (`directlire`) — jamais « allumé » sur une simple supposition : eBay pas lu ⇒ « — » et
//     Réessayer (« pas su » ne vaut pas « oui ») ;
//   · SON toucher sur l'interrupteur (`directregler`, `confirme:true` : c'est son geste ; aucune feuille de
//     confirmation, rien ne se vend ni ne s'écrit chez un acheteur — CLAUDE.md §2.10) ; « fait » seulement relu ;
//   · à défaut (éteint, ou le serveur n'a pas la clé de signature) : relu toutes les 15 min — DIT, jamais caché ;
//   · les dernières nouvelles reçues en direct (vente, offre, question), sans pseudo d'acheteur.
// Tout texte par tr() (edirect.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useState } from 'react';
import { tr, monnaie, date as dateTr, heure as heureTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';

// (11 déc.) Aujourd'hui : l'heure seule ; un autre jour : la date et l'heure.
const memeJour = (t) => { const a = new Date(Number(t)), b = new Date(); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
const quand = (t) => (Number.isFinite(Number(t)) && Number(t) > 0 ? (memeJour(t) ? heureTr(Number(t)) : dateTr(Number(t), { day: 'numeric', month: 'short' }) + ' · ' + heureTr(Number(t))) : '—');

// (23 déc., lot idees-dix) Ce qui est arrivé, en un mot : la sorte (vente, offre, contre-offre, question, retour, litige, fin
// d'annonce, avis) et, pour un retour ou un avis, son étape ou sa note. PUR, exécuté par le banc.
export const SORTES_DIRECT = Object.freeze(['vente', 'offre', 'contreoffre', 'message', 'retour', 'litige', 'fin', 'avis', 'annulation']);
export function sorteTexte(e) {
  const s = e && SORTES_DIRECT.includes(e.sorte) ? e.sorte : 'message';
  if (s === 'avis' && e && ['positif', 'neutre', 'negatif'].includes(e.note)) return tr('edirect.avis.' + e.note);
  return tr('edirect.sorte.' + s);
}

// L'état à montrer, à partir de la lecture (PUR, exécuté par le banc) :
//   'lecture' · 'panne' · 'indispo' (clé de signature absente sur le serveur) · 'inconnu' (eBay pas lu) · 'actif' · 'eteint'
export function etatDirect(l) {
  if (l === undefined) return 'lecture';
  if (!l || l.ok !== true) return 'panne';
  if (l.pret !== true) return 'indispo';
  if (l.actif === true) return 'actif';
  if (l.actif === false) return 'eteint';
  return 'inconnu';
}

// Ce qu'une vente notifiée a fait partir des autres sites, relue chez eBay puis par IDENTITÉ (PUR, exécuté par le
// banc). Pas de `retrait` ⇒ rien dit (pas encore relue : « pas su » ≠ « rien ») ; `rien` ⇒ vente pas prouvée.
export function retraitTexte(r) {
  if (!r || typeof r !== 'object') return '';
  if (r.rien) return tr('edirect.retrait.pasprouvee');
  const m = Number(r.masquer) || 0, x = Number(r.retirer) || 0;
  if (!m && !x) return tr('edirect.retrait.aucun');
  const p = [];
  // (11 déc., ebay-incroyable) Plus de « (1) » : le nombre seulement quand il y en a plusieurs.
  if (m) p.push(m > 1 ? tr('edirect.retrait.vintedN', { n: m }) : tr('edirect.retrait.vinted'));
  if (x) p.push(x > 1 ? tr('edirect.retrait.lbcN', { n: x }) : tr('edirect.retrait.lbc'));
  return p.join(', ');
}

// (18 déc., lot ebay-direct-defaut) Allumé PAR DÉFAUT par le serveur tant que le vendeur n'a pas choisi : la ligne dit
// « VRM l'allume dans l'heure » (personne n'a choisi), « nouvel essai » (le dernier a raté), « Allumé par VRM » (PUR, banc).
export function sousDirect(etat, l) {
  const auto = l && l.choix !== 'vendeur';
  if (etat === 'actif') return l && l.choix === 'auto' ? tr('edirect.auto') : tr('edirect.actif');
  if (etat === 'eteint') {
    if (l && l.partiel) return tr('edirect.partiel');
    if (auto && l.pret === true) return l.essai ? tr('edirect.essai') : tr('edirect.bientot');
    return tr('edirect.eteint');
  }
  return '';
}

// (24 déc., ebay-litiges) `titre` : le titre posé par l'hôte (la feuille de connexion dit « Ventes eBay en direct ») ;
// `sansDerniers` : l'état et l'interrupteur seulement (la feuille de connexion n'a encore rien reçu).
export default function EnDirectEbay({ compte = 'principal', pseudo = '', plusieurs = false, headers, titre: titreHote = '', sansDerniers = false }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [lu, setLu] = useState(undefined);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');
  const lire = useCallback(async () => {
    let r;
    try { r = await appelerEbay('directlire', corpsCompte, headers); }
    catch (e) { r = { ok: false, error: e.message || '' }; }
    setLu(r);
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLu(undefined); lire(); }, [lire]);

  const regler = async (actif) => {
    if (envoi) return;
    setEnvoi(true); setMessage('');
    try {
      await appelerEbay('directregler', { ...corpsCompte, actif: !!actif, confirme: true }, headers, { write: true });
      setMessage(tr(actif ? 'edirect.fait.on' : 'edirect.fait.off'));
    } catch (e) { setMessage(e.message || tr('edirect.erreur')); }
    setEnvoi(false);
    await lire();
  };

  const etat = etatDirect(lu);
  const titre = titreHote || (plusieurs && pseudo ? tr('edirect.titre.compte', { compte: pseudo }) : tr('edirect.titre'));
  const derniers = lu && Array.isArray(lu.derniers) ? lu.derniers.slice(0, 5) : [];
  const sous = {
    lecture: tr('edirect.lecture'),
    panne: tr('edirect.panne'),
    indispo: tr('edirect.indispo'),
    inconnu: tr('edirect.inconnu'),
    actif: sousDirect('actif', lu),
    eteint: sousDirect('eteint', lu),
  }[etat];
  const reglable = etat === 'actif' || etat === 'eteint';
  // (11 déc., coordinateur — « absolument tout parfait ») pas servi par le serveur (clé de signature absente) : AUCUN groupe,
  // jamais un interrupteur qui ne fait rien. Une marque cachée reste pour les bancs.
  if (etat === 'indispo') return <span hidden data-edirect="indispo" data-edirect-compte={compte}/>;
  return (
    <div className="edirect" data-edirect={etat} data-edirect-compte={compte} data-edirect-choix={(lu && lu.choix) || ''}>
      <Groupe titre={titre}>
        <Rangee titre={tr('edirect.lib')} sousTitre={sous}
          indisponible={!reglable || envoi} raison={!reglable ? sous : envoi ? tr('edirect.envoi') : ''}
          interrupteur={{ actif: etat === 'actif', onChange: (v) => regler(!!v), attrs: { 'data-edirect-interrupteur': etat === 'actif' ? '1' : '0' } }}
          attrs={{ 'data-edirect-rangee': '' }}/>
        {etat === 'actif' && !sansDerniers
          ? <Rangee titre={tr('edirect.derniere')} valeur={lu.recuLe ? quand(lu.recuLe) : tr('edirect.aucune')} attrs={{ 'data-edirect-recu': lu.recuLe ? '1' : '0' }}/>
          : null}
        {etat === 'actif' && !sansDerniers && derniers.map((e) => (
          <Rangee key={(e.sorte || '') + ':' + (e.id || e.at)} titre={e.titre || tr('edirect.sans.titre')} sousTitre={sorteTexte(e) + ' · ' + quand(e.at) + (e.sorte === 'vente' && retraitTexte(e.retrait) ? ' · ' + retraitTexte(e.retrait) : '')}
            sousLignes={2}
            valeur={e.eur != null ? monnaie(e.eur, 'EUR') : null} attrs={{ 'data-edirect-evenement': e.sorte || '', 'data-edirect-retrait': e.retrait ? (e.retrait.rien ? 'rien' : String((Number(e.retrait.masquer) || 0) + (Number(e.retrait.retirer) || 0))) : '' }}/>
        ))}
      </Groupe>
      {message ? <p className="vrm-aide" role="status" data-edirect-message="" style={{ margin: '0 16px 8px', fontSize: 13 }}>{message}</p> : null}
      {etat === 'panne' || etat === 'inconnu'
        ? <Bouton variante="teinte" onClick={() => { setLu(undefined); return lire(); }} attrs={{ 'data-edirect-reessayer': '' }}>{tr('edirect.reessayer')}</Bouton>
        : null}
    </div>
  );
}
