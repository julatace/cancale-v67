// ════════════════════════════════════════════════════════════════════════════
//  « ENVOYER LES FACTURES AUX ACHETEURS », COMPTE PAR COMPTE (11 déc., lot factures-pro-11dec)
// ════════════════════════════════════════════════════════════════════════════
// Dans « Ma facture » → Envoi et en tête d'Argent → Factures : chaque compte Vinted Pro (lu, jamais deviné : un e-mail
// « Vinted Pro » ou le profil `business`), à côté de son nom : Automatique · Me demander (src/facturePro/modeEnvoi.js). Sans
// choix, le défaut est dit (« par défaut » = automatique, décision de Julien du 11 déc. ; « réglage général » = la case d'avant).
// Dessous : « E-mail de ce compte pro » — l'adresse de réception où ses ventes arrivent, remplie SEULE par les e-mails
// authentiques (`vrm_facture_adresses`, écrit par api/email-inbound.js) ; une adresse vue pour deux comptes est dite, jamais
// tranchée. Mentions de « Ma facture » incomplètes ⇒ dit : VRM demande avant d'envoyer (le repli).
// Props : cfg (fiche), d (useFactures), adresses (la ligne lue, null = pas su), manque ([champs]), ecrire(uid, mode) → Promise.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { modeEnvoiCompte } from './modeEnvoi.js';

export function comptesProDe(d) {
  if (!d) return null;
  const m = new Map();
  for (const ms of d.ventesPro ? d.ventesPro.values() : []) for (const x of ms) { const u = String((x && x.uid) || ''); if (u && !m.has(u)) m.set(u, String((x && x.account) || '')); else if (u && !m.get(u) && x.account) m.set(u, String(x.account)); }
  for (const [u, pro] of d.comptesPro ? d.comptesPro : []) if (pro === true && !m.has(String(u))) m.set(String(u), '');
  return [...m].map(([uid, login]) => ({ uid, login }));
}
export function adresseDuCompte(adresses, uid) {
  const a = adresses && adresses.adresses && typeof adresses.adresses === 'object' ? adresses.adresses : {};
  const siennes = Object.entries(a).filter(([, e]) => e && e.uids && e.uids[uid]);
  if (!siennes.length) return { etat: 'pas-vu' };
  const [adr, e] = siennes.sort((x, y) => String((y[1].uids[uid] || {}).at).localeCompare(String((x[1].uids[uid] || {}).at)))[0];
  const autres = Object.entries(e.uids).filter(([u]) => u !== uid).map(([u, v]) => (v && v.login) || u);
  return autres.length ? { etat: 'partagee', a: adr, autres } : { etat: 'prouvee', a: adr };
}

export default function ReglageEnvoiComptes({ cfg, d, adresses = null, manque = [], ecrire }) {
  const [occupe, setOccupe] = React.useState('');
  const comptes = comptesProDe(d);
  if (!cfg || comptes === null) return null;
  return (
    <div className="n-fd-reglage" data-fd-reglage={comptes.length}>
      <h4 className="n-fd-reglage-titre">{tr('fd.reglage.titre')}</h4>
      {/* (12 déc., argent-ecrans) Une ligne courte (§7, ≤ 8 mots) ; la liste des mentions qui manquent sous « Pourquoi ? ». */}
      {manque.length ? <div className="vrm-fp-muet" data-fd-reglage-repli={manque.length}><span data-fd-reglage-repli-court="">{tr('fd.reglage.repliCourt')}</span>
        <Pourquoi>{tr('fd.reglage.repli', { quoi: manque.map((c) => tr('fa.champ.' + c)).join(', ') })}</Pourquoi></div> : null}
      {!comptes.length ? <p className="vrm-fp-muet">{tr('fd.reglage.aucun')}</p> : null}
      <ul className="n-fd-comptes">
        {comptes.map(({ uid, login }) => {
          const m = modeEnvoiCompte(cfg, 'vinted', uid);
          const adr = adresses === null ? null : adresseDuCompte(adresses, uid);
          const choisir = async (mode) => { if (occupe || mode === m.mode && m.source === 'compte') return; setOccupe(uid); try { await ecrire(uid, mode); } finally { setOccupe(''); } };
          return (
            <li key={uid} className="n-fd-compte" data-fd-compte={uid} data-fd-mode={m.mode} data-fd-source={m.source}>
              <div className="n-fd-compte-tete">
                <span className="n-fd-compte-nom">{login || tr('fd.reglage.compteInconnu', { uid })}</span>
                <div className="n-fd-choix" role="radiogroup" aria-label={tr('fd.reglage.titre') + ' · ' + (login || uid)}>
                  {['auto', 'demander'].map((x) => (
                    <button key={x} type="button" role="radio" aria-checked={m.mode === x} className="n-fd-choix-bouton" data-fd-choix={x} disabled={!!occupe} onClick={() => choisir(x)}>{tr('fd.reglage.' + x)}</button>
                  ))}
                </div>
              </div>
              {m.source !== 'compte' ? <span className="n-fd-ligne-sous" data-fd-defaut={m.source}>{tr(m.source === 'general' ? 'fd.reglage.general' : 'fd.reglage.defaut')}</span> : null}
              <span className="n-fd-ligne-sous" data-fd-adresse={adr ? adr.etat : 'pas-su'}>
                {adr === null ? tr('fd.reglage.emailPasSu') : adr.etat === 'prouvee' ? tr('fd.reglage.email', { a: adr.a }) : adr.etat === 'partagee' ? tr('fd.reglage.emailPartage', { a: adr.a, autre: adr.autres.join(', ') }) : tr('fd.reglage.emailPasVu')}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
