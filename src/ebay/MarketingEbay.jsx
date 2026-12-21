// ════════════════════════════════════════════════════════════════════════════
//  eBAY → PROMOTION : « Promotion eBay rentable ? » (9 déc. 2026, lot ebay-marketing)
// ════════════════════════════════════════════════════════════════════════════
// Au-dessus de la liste des annonces promues (src/ebayGestion.jsx `EbayPromotion`) et des soldes / remises
// (src/ecrans/Ebay.jsx `EbayRemises`), par compte eBay :
//   · SON réglage : la promotion (Promoted Listings Standard, payée seulement à la vente) ÉTEINTE par défaut ;
//     l'allumer exige SON plafond de taux et SA confirmation (vérifiés aussi par la route) ;
//   · le tableau « coût · ventes promues · bénéfice après frais », lu chez eBay (frais AD_FEE réels, 90 jours) :
//     « au moins » si la lecture n'est pas complète, « sur k/N » pour le bénéfice (prix d'achat connu), « — » si pas su ;
//     un droit eBay manquant ⇒ « Reconnecter eBay ».
// Ouvrir cet écran pose `vrm_ebay_marketing_actif` : l'app publie le plancher par N° (src/ebay/publierPlanchers.js),
// que le serveur tient pour chaque remise. Règles : src/ebay/marketing.js. Tout texte par tr() (emk.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useState } from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Pourquoi } from '../natif/index.js';
import { tauxLu } from './marketing.js';
import { usePasLu } from './PasLuUneFois.jsx';

const euros = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR') : '—');
const pctTexte = (n) => String(n).replace('.', ',') + ' %';
const RECONNECTER = new Set(['scope', 'reconnecter', 'not-connected']);

export default function MarketingEbay({ compte = 'principal', headers, confirm, load, save, onReconnecter }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [reg, setReg] = useState(undefined);          // undefined en cours · null pas su · { promo }
  const [plafond, setPlafond] = useState('');
  const [rent, setRent] = useState(undefined);        // undefined en cours · { err, reason } · résultat
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');

  // Il se sert des remises eBay : l'app publie le plancher (le serveur n'en invente jamais un).
  useEffect(() => {
    try { if (save && load && load('vrm_ebay_marketing_actif', false) !== true) save('vrm_ebay_marketing_actif', true); } catch (_) {}
    try { window.dispatchEvent(new Event('vrm:planchers-ebay')); } catch (_) {}
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const lireReglages = useCallback(async () => {
    try { const j = await appelerEbay('marketinglire', corpsCompte, headers); if (!j || !j.reglages || !j.reglages.promo) throw new Error('illisible'); setReg(j.reglages); setPlafond(j.reglages.promo.plafond != null ? String(j.reglages.promo.plafond).replace('.', ',') : ''); }
    catch (_) { setReg(null); }
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lireRentable = useCallback(async () => {
    setRent(undefined);
    try { const j = await appelerEbay('promorentable', corpsCompte, headers); setRent(Number.isInteger(j && j.n) ? j : { err: '', reason: 'illisible' }); }
    catch (e) { setRent({ err: e.message || '', reason: e.reason || 'pas-su' }); }
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { lireReglages(); lireRentable(); }, [lireReglages, lireRentable]);

  const regler = async (promo, { demander = false } = {}) => {
    if (envoi) return;
    if (demander && confirm && !await confirm({ title: tr('emk.allumer.titre', { taux: pctTexte(promo.plafond) }), desc: tr('emk.allumer.desc'), ok: tr('emk.allumer.ok'), cancel: tr('emk.annuler') })) return;
    setEnvoi(true); setMessage('');
    try { const j = await appelerEbay('marketingregler', { ...corpsCompte, reglages: { promo }, confirme: true }, headers, { write: true }); setReg(j.reglages); setMessage(tr('emk.fait')); }
    catch (e) { setMessage(e.message || tr('emk.erreur')); }
    setEnvoi(false);
  };
  const actif = !!(reg && reg.promo.actif);
  const plafondLu = tauxLu(plafond);
  const basculer = (v) => {
    if (!v) return regler({ actif: false });
    if (plafondLu == null) { setMessage(tr('emk.plafond.dabord')); return; }
    return regler({ actif: true, plafond: plafondLu }, { demander: true });
  };

  const r = rent && !rent.err ? rent : null;
  const etatRent = rent === undefined ? 'lecture' : rent.err !== undefined ? 'pas-su' : 'lu';
  // (19 déc., audit design §7) deux lectures ratées sur l'écran Promotion ⇒ « Pas lu » dit UNE fois en tête (PasLuUneFois).
  const regTete = usePasLu('reglage', reg === null, '');
  const rentTete = usePasLu('frais', etatRent === 'pas-su', rent && rent.err);
  const passuReg = regTete ? tr('plu.voir') : tr('emk.passu');
  const coutTexte = r && r.cout ? (r.cout.auMoins ? tr('emk.auMoins', { m: euros(r.cout.c) }) : euros(r.cout.c)) : r && r.n === 0 ? euros(0) : '—';
  return (
    <div className="emk" data-emk-compte={compte} data-emk-actif={reg === undefined ? 'lecture' : reg === null ? 'pas-su' : actif ? '1' : '0'}>
      <Groupe titre={tr('emk.titre')}>
        <Rangee titre={tr('emk.promo')} sousTitre={reg === null ? passuReg : actif ? tr('emk.promo.on', { taux: pctTexte(reg.promo.plafond) }) : tr('emk.promo.off')}
          indisponible={!reg || envoi} raison={!reg ? passuReg : envoi ? tr('emk.envoi') : ''}
          interrupteur={{ actif, onChange: (v) => basculer(!!v), attrs: { 'data-emk-interrupteur': actif ? '1' : '0' } }} attrs={{ 'data-emk-promo': '' }}/>
        <Rangee titre={tr('emk.plafond')} attrs={{ 'data-emk-plafond': reg && reg.promo.plafond != null ? String(reg.promo.plafond) : '' }}
          fin={<span className="emk-plafond">
            <input className="n-champ-saisie" inputMode="decimal" aria-label={tr('emk.plafond')} value={plafond} maxLength={5}
              onChange={(e) => setPlafond(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} style={{ width: 64, fontSize: 17, textAlign: 'right' }}/>
            <span aria-hidden="true"> %</span>
            {reg && plafondLu != null && plafondLu !== reg.promo.plafond
              ? <Bouton variante="texte" indisponible={envoi} onClick={() => regler({ plafond: plafondLu })} attrs={{ 'data-emk-plafond-poser': '' }}>{tr('emk.plafond.poser')}</Bouton> : null}
          </span>}/>
      </Groupe>
      {message ? <p className="vrm-aide" role="status" data-emk-message="" style={{ margin: '0 16px 8px', fontSize: 13 }}>{message}</p> : null}

      <Groupe titre={tr('emk.rent.titre')} attrs={{ 'data-emk-rentable': etatRent }}
        action={<Bouton variante="texte" chargement={rent === undefined} onClick={lireRentable} attrs={{ 'data-emk-relire': '' }}>{tr('emk.relire')}</Bouton>}>
        {etatRent === 'pas-su'
          ? <Rangee titre={rentTete ? tr('plu.voir') : tr('emk.rent.passu')} sousTitre={rentTete ? '' : rent.err} valeur={rentTete ? '—' : undefined} sousLignes={2} attrs={{ 'data-pas-su': rent.reason }}
              fin={RECONNECTER.has(rent.reason) && onReconnecter ? <Bouton variante="teinte" onClick={onReconnecter} attrs={{ 'data-emk-reconnecter': '' }}>{tr('emk.reconnecter')}</Bouton> : null}/>
          : <>
            <Rangee titre={tr('emk.rent.ventes')} valeur={r ? String(r.n) : '—'} attrs={{ 'data-emk-ventes': r ? String(r.n) : '' }}/>
            <Rangee titre={tr('emk.rent.cout')} valeur={coutTexte} attrs={{ 'data-emk-cout': r && r.cout ? String(r.cout.c) : r && r.n === 0 ? '0' : '' }}/>
            <Rangee titre={tr('emk.rent.benefice')} valeur={r && r.benefice ? euros(r.benefice.c) : '—'} valeurForte
              detailValeur={r && r.benefice ? tr('emk.sur', { k: String(r.benefice.sur), n: String(r.benefice.de) }) : r && r.n ? tr('emk.achats.manquent') : ''}
              attrs={{ 'data-emk-benefice': r && r.benefice ? String(r.benefice.c) : '', 'data-emk-sur': r && r.benefice ? `${r.benefice.sur}/${r.benefice.de}` : '' }}/>
            {r && r.ecartees ? <Rangee titre={tr('emk.ecartees', { n: String(r.ecartees) })} attrs={{ 'data-emk-ecartees': String(r.ecartees) }}/> : null}
          </>}
      </Groupe>
      <Pourquoi attrs={{ 'data-emk-pourquoi': '' }}>{tr('emk.pourquoi')}</Pourquoi>
    </div>
  );
}
