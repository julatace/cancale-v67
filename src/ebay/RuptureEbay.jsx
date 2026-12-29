// ── src/ebay/RuptureEbay.jsx — « EN RUPTURE DE STOCK » ACTIVÉE EN UN TOUCHER (24 déc. 2026, lot ebay-p0-24dec, point 13) ──
// Sans l'option d'eBay, une vente ailleurs TERMINE l'annonce (observateurs et historique perdus) ; avec elle, VRM la met en
// pause (quantité 0, api/_lib/ebay-pause.js). L'option est LUE (`rupture`) pour chaque compte relié ; éteinte ⇒ « Activer »,
// confirmé (`askConfirm`), puis `ruptureactiver` avec `confirme: true` et relue. « Pas su » ne vaut ni « oui » ni « non ».
import React from 'react';
import { tr } from '../i18n/index.js';
import { RangeeIos } from '../composants/Ios.jsx';

// `comptes` : [{ ref, nom }] reliés ; `appel(action, corpsCompte)` ⇒ { code, j } ; `corpsCompte(ref)` ; `confirmer(o)` ⇒ Promise<bool>.
export default function RuptureEbay({ comptes = [], appel, corpsCompte = () => ({}), confirmer = null }) {
  const [etats, setEtats] = React.useState({});   // ref ⇒ undefined (lecture) · null (pas su) · true · false · 'envoi' · { erreur }
  const refs = comptes.map((c) => c.ref).join(',');
  const vivant = React.useRef(true);
  React.useEffect(() => { vivant.current = true; return () => { vivant.current = false; }; }, []);
  // (29 déc., revue eBay) UNE lecture par compte ; « pas lu » ou un échec d'activation ⇒ la rangée se touche pour relire.
  const relire = React.useCallback((c) => {
    setEtats((e) => ({ ...e, [c.ref]: undefined }));
    Promise.resolve(appel({ action: 'rupture', ...corpsCompte(c.ref) })).then(({ j } = {}) => {
      if (vivant.current) setEtats((e) => ({ ...e, [c.ref]: j && j.ok ? (j.rupture === true ? true : j.rupture === false ? false : null) : null }));
    }, () => { if (vivant.current) setEtats((e) => ({ ...e, [c.ref]: null })); });
  }, [appel, corpsCompte]);
  React.useEffect(() => { for (const c of comptes) relire(c); }, [refs]);   // eslint-disable-line react-hooks/exhaustive-deps
  const activer = async (c) => {
    if (confirmer && !(await confirmer({ title: tr('ebp0.rupture.conf.titre'), desc: tr('ebp0.rupture.conf'), ok: tr('ebp0.rupture.oui'), cancel: tr('ebp0.annuler') }))) return;
    setEtats((e) => ({ ...e, [c.ref]: 'envoi' }));
    let r = null; try { r = await appel({ action: 'ruptureactiver', confirme: true, ...corpsCompte(c.ref) }); } catch (_) { r = null; }
    const j = r && r.j;
    setEtats((e) => ({ ...e, [c.ref]: j && j.ok && j.rupture === true ? true : { erreur: (j && j.error) || tr('ebp0.rupture.pasLu') } }));
  };
  if (!comptes.length) return null;
  return comptes.map((c) => {
    const e = etats[c.ref];
    const lu = e === true ? 'oui' : e === false ? 'non' : e === null ? 'pas-su' : e === 'envoi' ? 'envoi' : e && e.erreur ? 'erreur' : 'lecture';
    return (
      <RangeeIos key={c.ref} data-ebay-rupture={lu} data-ebay-rupture-compte={c.ref} titre={tr('ebp0.rupture.titre') + (comptes.length > 1 ? ' · ' + (c.nom || c.ref) : '')}
        detail={e === true ? tr('ebp0.rupture.oui.d') : e === false ? tr('ebp0.rupture.non.d') : e === null ? tr('ebp0.rupture.pasLu') : e === 'envoi' ? tr('ebp0.rupture.envoi') : e && e.erreur ? e.erreur : '…'}
        valeur={e === false ? tr('ebp0.rupture.activer') : lu === 'pas-su' || lu === 'erreur' ? tr('ebp0.rupture.relire') : undefined} chevron={e === false || lu === 'pas-su' || lu === 'erreur'}
        onClick={e === false ? () => activer(c) : lu === 'pas-su' || lu === 'erreur' ? () => relire(c) : undefined}/>
    );
  });
}
