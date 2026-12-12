// « Protège ton compte VRM » — UNE carte discrète dans Paramètres (12 nov., sécurité des comptes).
// (14 nov., passe design) Une carte du système : rayon 20, l'ombre posée (aucune la nuit), AUCUN cadre — le
// cadre 1 px écrit ici ne tenait que par la règle du système (styles-systeme.css §2.2).
// Montrée seulement quand la double vérification est LUE inactive (la session porte
// `totp: []`) ; « pas su » (pas de liste) ⇒ rien. Jamais au démarrage, jamais forcée
// (décision du 21 oct.) : « Plus tard » la range pour de bon — (16 nov., lot ecrans-restes) SUR TOUS SES APPAREILS :
// la clé est synchronisée (`SYNC_KEYS`, ligne `main` du vendeur), il ne la revoit pas sur l'iPhone après l'ordinateur.
// L'ancienne valeur de l'appareil (« 1 » posé par `localStorage`) se lit pareil et part au nuage au prochain envoi.
// « Activer » ouvre le panneau existant (Paramètres → Compte → Double vérification).
import React from 'react';
import { AUTH, Bouton, C, DEMANDE_REGLAGE_SOUS, Icon, load, save, useStateCle } from './App.jsx';
import { tr } from './i18n/index.js';

export const CLE_CARTE_MFA = 'vrm_carte_mfa_rangee';
// 'inactive' · 'active' · null (pas su) — lu sur la session, jamais deviné.
export const etatDoubleVerif = (session) => {
  const t = session && session.totp;
  if (!Array.isArray(t)) return null;
  return t.length ? 'active' : 'inactive';
};
// Rangée = une valeur vraie (1 ou true) dans la clé synchronisée ; « pas su » (rien lu) = montrée, jamais cachée par défaut.
const lireRangee = () => { const v = load(CLE_CARTE_MFA, null); return v === 1 || v === true || v === '1'; };

export default function CarteDoubleVerif() {
  // `useStateCle` : relue quand le nuage rapporte la clé (rangée sur un autre appareil ⇒ elle disparaît ici aussi).
  const [rangee, setRangee] = useStateCle(CLE_CARTE_MFA, lireRangee);
  if (rangee || etatDoubleVerif(AUTH.session) !== 'inactive') return null;
  const ranger = () => { save(CLE_CARTE_MFA, 1); setRangee(true); };
  const activer = () => { DEMANDE_REGLAGE_SOUS.id = 'double'; try { window.dispatchEvent(new Event('vrm:reglage-sous')); } catch (_) {} };
  const etape = { display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 13, lineHeight: 1.45, color: C.text };
  const n = { flex: '0 0 auto', width: 20, height: 20, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, background: C.card2 || C.border, color: C.text };
  // (14 nov., refonte visible) UNE rangée de Réglages (pastille, titre, une ligne, deux gestes en mots) : les
  // trois étapes se lisent au toucher de « Comment ? » (plus 250 px de carte avant la liste des réglages).
  return (
    <section className="vrm-carte-mfa vrm-pf-mfa" data-carte-mfa="" aria-label={tr('td.protegeCompteVrm')}>
      <span className="vrm-at-pastille is-ambre" aria-hidden="true"><Icon name="lock" size={17}/></span>
      <div className="vrm-pf-mfa-corps">
        <strong>Protège ton compte VRM</strong>
        <span className="vrm-pf-mfa-ligne">Active la double vérification : 2 minutes.</span>
        <div className="vrm-pf-mfa-gestes">
          <Bouton variante="secondaire" data-carte-mfa-activer="" onClick={activer}>Activer</Bouton>
          <Bouton variante="discret" data-carte-mfa-plus-tard="" onClick={ranger}>Plus tard</Bouton>
          <details className="vrm-pf-mfa-etapes">
            <summary>{tr('plateformes.mfa.comment')}</summary>
            <ol style={{ listStyle: 'none', margin: '6px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li style={etape}><span style={n}>1</span><span>Installe une app de codes (Google Authenticator, Mots de passe d’Apple…).</span></li>
              <li style={etape}><span style={n}>2</span><span>Touche « Activer », puis scanne le code avec l’app.</span></li>
              <li style={etape}><span style={n}>3</span><span>Tape le code à 6 chiffres affiché.</span></li>
            </ol>
          </details>
        </div>
      </div>
    </section>
  );
}
