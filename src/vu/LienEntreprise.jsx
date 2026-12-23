// ── src/vu/LienEntreprise.jsx — RELIER UN COMPTE PRO À SON ENTREPRISE, À LA MAIN (23 déc. 2026) ─────────────────────────────
// Julien : « ça me demande encore » — la feuille « Compte pro détecté » (src/vu/MomentPro.jsx) ne revient plus d'elle-même une
// fois répondue ; le geste reste ICI, dans Paramètres du compte, pour un compte LU pro (src/natif/CompteV4.jsx `useComptePro`) :
// un interrupteur, SON toucher seul relie ou délie (src/comptesEntreprise.js `lierCompte` exige `parToucher`). « Pas su » ⇒ rien.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Rangee } from '../natif/index.js';
import { useComptePro } from '../natif/CompteV4.jsx';
import { CLE_COMPTES_PRO, cleCompte, lireRegistre, lierCompte, delierCompte, marquerVus } from '../comptesEntreprise.js';

export default function LienEntreprise({ site, refCompte, type = null, load, save }) {
  const pro = useComptePro({ site, ref: refCompte, type });
  const [, maj] = React.useReducer((n) => n + 1, 0);
  const cle = cleCompte(site, refCompte);
  if (!pro || !cle || typeof load !== 'function' || typeof save !== 'function') return null;
  const relie = !!lireRegistre(load(CLE_COMPTES_PRO, null)).liens[cle];
  const basculer = (v) => {
    const r = load(CLE_COMPTES_PRO, null);
    // Répondu ici = répondu : le moment « compte pro détecté » ne se montre plus pour ce compte.
    save(CLE_COMPTES_PRO, marquerVus(v ? lierCompte(r, cle, { parToucher: true }) : delierCompte(r, cle), [cle]));
    maj();
  };
  return (
    <Rangee titre={tr(relie ? 'cpro.param.relie' : 'cpro.param.relier')} sousTitre={tr('cpro.param.sous')}
      interrupteur={{ actif: relie, onChange: (v) => basculer(!!v), attrs: { 'data-cpro-param': cle, 'data-cpro-param-relie': relie ? '1' : '0' } }}/>
  );
}
