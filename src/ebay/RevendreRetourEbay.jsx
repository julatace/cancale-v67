// ── src/ebay/RevendreRetourEbay.jsx — L'ARTICLE REVENU, REMIS EN VENTE SUR eBAY (23 déc., lot ebay-parite, chantier 13) ──
// Monté dans la feuille de contrôle d'un retour (src/ebay/ControleRetourEbay.jsx) APRÈS « Remettre en stock » : l'article
// est en main, vérifié par lui. Un groupe : le N° d'origine, le prix et les frais LUS chez eBay (à blanc, rien de créé),
// SA case « Reçu et vérifié », puis UN toucher confirmé. Route : `retourrevendreverif` / `retourrevendre`
// (api/_lib/ebay-retour-revente.js — toutes les gardes sont au serveur). Textes : tr() `ebp23.rev.*`.
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Pourquoi } from '../natif/Actions.jsx';

const eur = (c, d = 'EUR') => (Number.isInteger(c) ? monnaie(c / 100, d || 'EUR') : '—');

export default function RevendreRetourEbay({ returnId, numero, appel, confirm }) {
  const [v, setV] = React.useState(undefined);      // undefined en cours · { ko, texte } · la vérification
  const [vu, setVu] = React.useState(false);        // SA case « Reçu et vérifié »
  const [fait, setFait] = React.useState(null);     // null · { ok, texte, url }
  React.useEffect(() => {
    let vivant = true;
    appel('retourrevendreverif', { returnId, numero }).then((j) => { if (vivant) setV(j && j.ok ? j : { ko: true, texte: '' }); },
      (e) => { if (vivant) setV({ ko: true, texte: (e && e.message) || '', raison: (e && e.reason) || '' }); });
    return () => { vivant = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnId, numero]);

  // Frais pas dits par eBay ⇒ pas de remise en vente d'ici (sans frais par défaut, règle du 15 déc.) : la ligne le dit.
  const pret = v && !v.ko && !(v.deja && v.deja.etat === 'fait') && Number.isInteger(v.fraisC);
  const revendre = async () => {
    if (!pret || !vu) return;
    const frais = eur(v.fraisC, v.devise);
    const ok = confirm ? await confirm({ title: tr('ebp23.rev.conf.titre', { n: v.num }), desc: tr('ebp23.rev.conf.desc', { prix: monnaie(v.prix, 'EUR'), frais }), ok: tr('ebp23.rev.conf.ok') }) : false;
    if (!ok) return;
    try {
      const j = await appel('retourrevendre', { returnId, numero: v.num, prixVu: Number(v.prix).toFixed(2), recuVerifie: true, confirme: true,
        fraisMaxC: Number.isInteger(v.fraisC) ? v.fraisC : 0 }, { write: true });
      setFait({ ok: true, texte: tr(j && j.verifie === false ? 'ebp23.rev.faitARelire' : 'ebp23.rev.fait', { n: v.num }), url: (j && j.url) || '' });
    } catch (e) { setFait({ ok: false, texte: (e && e.message) || tr('ebp23.rev.echec') }); }
  };

  const sous = v === undefined ? tr('ebp23.rev.lecture')
    : v.ko ? (v.texte || tr('ebp23.rev.pasSu'))
    : v.deja && v.deja.etat === 'fait' ? tr('ebp23.rev.deja')
    : [monnaie(v.prix, 'EUR'), Number.isInteger(v.fraisC) ? tr('ebp23.rev.frais', { frais: eur(v.fraisC, v.devise) }) : tr('ebp23.rev.fraisPasDits')].join(' · ');
  return (
    <Groupe titre={tr('ebp23.rev.titre')} attrs={{ 'data-ebp-revendre': v === undefined ? 'lecture' : v.ko ? 'refus' : fait ? (fait.ok ? 'fait' : 'echec') : pret ? 'pret' : (v.deja && v.deja.etat === 'fait') ? 'deja' : 'frais-pas-dits', 'data-ebp-revendre-frais': v && Number.isInteger(v.fraisC) ? String(v.fraisC) : '' }}
      pied={<Pourquoi attrs={{ 'data-ebp-revendre-pourquoi': '' }}><p>{tr('ebp23.rev.pourquoi')}</p></Pourquoi>}>
      <Rangee titre={tr('ebp23.rev.geste', { n: (v && v.num) || numero })} sousTitre={sous} sousLignes={2} attrs={{ 'data-ebp-revendre-ligne': '' }}/>
      {pret && !fait ? (<>
        <Rangee titre={tr('ebp23.rev.verifie')} interrupteur={{ actif: vu, onChange: setVu, libelle: tr('ebp23.rev.verifie'), attrs: { 'data-ebp-revendre-verifie': '' } }}/>
        <Rangee titre={tr('ebp23.rev.lancer')} fin="chevron" indisponible={!vu} raison={tr('ebp23.rev.verifieAvant')} onClick={vu ? revendre : null} attrs={{ 'data-ebp-revendre-lancer': '' }}/>
      </>) : null}
      {fait ? <Rangee titre={fait.texte} href={fait.url || undefined} fin={fait.url ? 'chevron' : undefined} attrs={{ role: 'status', 'data-ebp-revendre-msg': fait.ok ? 'ok' : 'ko' }}/> : null}
    </Groupe>
  );
}
