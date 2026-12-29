// ════════════════════════════════════════════════════════════════════════════
//  Réglages › Ventes et colis › « Offres acceptées seules » (4 déc. 2026, chantier F1)
// ════════════════════════════════════════════════════════════════════════════
// UN écran, un interrupteur par site et par compte, tous éteints par défaut. La règle : src/offres/offresUnEcran.js.
// Allumer ⇒ SA confirmation « une offre acceptée vend la paire » ; éteindre ⇒ rien à confirmer. Un état pas lu ne se
// bascule jamais (l'interrupteur est éteint, la raison dite). Tout texte par tr() (oas.*).
// ════════════════════════════════════════════════════════════════════════════
import { avecRisques } from '../abonnement/risques.jsx';
import React, { useCallback, useEffect, useState } from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Pourquoi } from '../natif/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { lignesOffresAuto, gesteOffresAuto, CLE_VINTED, OAS_CLE } from './offresUnEcran.js';

const NOM_SITE = { vinted: 'oas.site.vinted', leboncoin: 'oas.site.leboncoin', vestiaire: 'oas.site.vestiaire', ebay: 'oas.site.ebay' };

// `useComptes` : le crochet des comptes des autres sites (`useComptesAutresSites` d'App.jsx : { leboncoin, vestiaire, ebay },
// chacun undefined en cours · null pas lu · la liste).
export default function OffresAutoUnEcran({ load, save, confirm, headers, useComptes, extOk = null, toast = null }) {
  const [autres] = useComptes();
  const comptesLbc = autres.leboncoin, comptesVc = autres.vestiaire, comptesEbay = autres.ebay;
  const lireVinted = () => load(CLE_VINTED, false) === true;
  const lireOas = () => { const v = load(OAS_CLE, null); return v && typeof v === 'object' ? v : {}; };
  const [vinted, setVinted] = useState(lireVinted);
  const [oas, setOas] = useState(lireOas);
  const [ebay, setEbay] = useState({});              // ref → reglages | null (pas su) ; absent = en cours
  const [occupe, setOccupe] = useState('');

  // Une clé relue ailleurs (le nuage, la ligne des automatisations) : l'écran la suit.
  useEffect(() => {
    const f = () => { setVinted(lireVinted()); setOas(lireOas()); };
    window.addEventListener('vrm:nuage-relu', f); window.addEventListener('focus', f);
    return () => { window.removeEventListener('vrm:nuage-relu', f); window.removeEventListener('focus', f); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const refsEbay = Array.isArray(comptesEbay) ? comptesEbay.map((c) => String(c.ref || c.id || 'principal')) : [];
  const cleRefs = refsEbay.join(',');
  const lireEbay = useCallback(async (ref) => {
    try {
      const r = await appelerEbay('autolire', ref && ref !== 'principal' ? { compte: ref } : {}, headers);
      setEbay((m) => ({ ...m, [ref]: r && r.ok && r.reglages ? r.reglages : null }));
    } catch (_) { setEbay((m) => ({ ...m, [ref]: null })); }
  }, [headers]);
  useEffect(() => { for (const ref of refsEbay) lireEbay(ref); }, [cleRefs, lireEbay]);   // eslint-disable-line react-hooks/exhaustive-deps

  const lignes = lignesOffresAuto({ vinted, oas, comptesLbc, comptesVc, comptesEbay, ebay });

  const basculer = async (l, allumer) => {
    if (occupe) return;
    let confirme = false;
    if (allumer) {
      confirme = await confirm({ title: tr('oas.confirm.titre', { site: tr(NOM_SITE[l.site]) }), desc: tr('oas.confirm.desc'), ok: tr('oas.confirm.ok'), cancel: tr('oas.confirm.non') });
      if (!confirme) return;
      if (!await avecRisques(headers)) return;   // (27 déc.) le risque lié aux plateformes, accepté une fois
    }
    const g = gesteOffresAuto(l, allumer, { oas: lireOas(), confirme });
    if (g.refus) return;
    if (g.cle) {
      save(g.cle, g.valeur);
      if (g.cle === CLE_VINTED) setVinted(g.valeur === true); else setOas(g.valeur);
      return;
    }
    if (g.ebay) {
      setOccupe(l.cle);
      try {
        const r = await appelerEbay('autoregler', { reglages: g.ebay.reglages, confirme: g.ebay.confirme, ...(g.ebay.compte && g.ebay.compte !== 'principal' ? { compte: g.ebay.compte } : {}) }, headers, { write: true });
        setEbay((m) => ({ ...m, [g.ebay.compte]: r.reglages }));
        // Le plancher (et le prix mini) n'est publié pour le serveur que si un automatisme eBay est allumé (src/App.jsx).
        if (allumer && load('vrm_ebay_auto_actif', false) !== true) save('vrm_ebay_auto_actif', true);
      } catch (_) {
        if (toast) toast(tr('oas.erreur'));
        lireEbay(g.ebay.compte);
      } finally { setOccupe(''); }
    }
  };

  const sousTitre = (l) => {
    if (l.attente || l.actif === undefined) return tr('oas.lecture');
    if (l.pasLu || l.actif === null) return tr('oas.pasLu');
    if (l.aucun) return tr('oas.aucunCompte');
    if (l.nonIdentifie) return tr('oas.nonIdentifie');
    if ((l.site === 'leboncoin' || l.site === 'vestiaire') && extOk === false) return tr('oas.ext.retard');
    if (l.site === 'ebay' && l.actif) return tr('oas.ebay.on');
    return l.actif ? tr('oas.on') : tr('oas.off');
  };
  const titre = (l) => {
    if (l.site === 'vinted') return tr('oas.vinted.tous');
    if (l.attente || l.pasLu || l.aucun) return tr(NOM_SITE[l.site]);
    if (l.nom) return l.nom;
    if (l.site === 'ebay' && l.principal) return tr('oas.compte.principal');
    return tr('oas.compte.n', { id: String(l.compte).replace(/^lbc-account:/, '').slice(0, 8) });
  };

  return (
    <div className="vrm-oas" data-offres-auto-un-ecran="">
      <p className="vrm-oas-phrase" style={{ margin: '0 0 8px', fontSize: 15, lineHeight: 1.45 }}>{tr('oas.phrase')}</p>
      <Pourquoi attrs={{ 'data-oas-pourquoi': '' }}>{tr('oas.pourquoi')}</Pourquoi>
      {/* (12 déc., parametres-propres) Un site sans AUCUN compte relié ne montre plus d'interrupteur (il ne faisait rien) : son
          groupe se tait. Pas su / en lecture : le groupe reste (la raison est dite sur sa ligne). */}
      {['vinted', 'leboncoin', 'vestiaire', 'ebay'].filter((site) => { const ls = lignes.filter((l) => l.site === site); return !(ls.length && ls.every((l) => l.aucun)); }).map((site) => (
        <Groupe key={site} titre={tr(NOM_SITE[site])} attrs={{ 'data-oas-site': site }}>
          {lignes.filter((l) => l.site === site).map((l, i) => {
            const pret = typeof l.actif === 'boolean' && !l.aucun && !l.nonIdentifie && occupe !== l.cle;
            return (
              // (15 déc., zéro défaut) Sans compte (ou pas encore lu), le titre de la rangée redisait celui du groupe
              // (« Leboncoin » sous « Leboncoin ») : l'ÉTAT devient le titre, une seule ligne.
              <Rangee key={l.cle || site + i} titre={l.site !== 'vinted' && (l.attente || l.pasLu || l.aucun) ? sousTitre(l) : titre(l)} sousTitre={l.site !== 'vinted' && (l.attente || l.pasLu || l.aucun) ? null : sousTitre(l)} indisponible={!pret}
                interrupteur={{ actif: l.actif === true, onChange: (v) => basculer(l, v), attrs: { 'data-oas-interrupteur': l.cle || site, 'aria-label': tr('oas.interrupteur', { site: tr(NOM_SITE[site]), compte: titre(l) }) } }}
                attrs={{ 'data-oas-ligne': l.cle || site, 'data-oas-etat': l.actif === true ? 'on' : l.actif === false ? 'off' : l.actif === null ? 'pas-su' : 'attente' }}/>
            );
          })}
        </Groupe>
      ))}
    </div>
  );
}
