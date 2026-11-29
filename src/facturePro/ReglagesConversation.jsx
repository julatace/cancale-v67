// ── src/facturePro/ReglagesConversation.jsx — « Ma facture » : le message dans la conversation (29 nov., lot factures-acheteur-2) ──
// Julien (29 nov., « Fait tout ») :
//   · le TEXTE du message est réglable (le texte proposé dans 5 langues, variables connues seulement, aperçu sur un exemple
//     inventé). Une variable inconnue n'est JAMAIS enregistrée : le champ dit pourquoi et la fiche garde l'ancien texte.
//     Le même texte sert à l'app, au panneau de l'extension, à l'envoi automatique et au message eBay
//     (src/facturePro/messageConversation.js) ;
//   · « Poster aussi le lien dans la conversation » quand une facture part seule : ÉTEINT par défaut (§2.10) ; tant que
//     l'extension ne le sait pas (la capacité `factureconv` n'est pas dans EXT_CAPACITES), la case est éteinte et dit
//     « Ton extension ne sait pas encore le faire » — rien n'est promis ;
//   · « En attente : tes ventes Vinted ne sont plus relues depuis le … » quand des factures attendent leur preuve.
import React from 'react';
import { tr } from '../i18n/index.js';
import { LANGUES_CONV, MESSAGES_CONV_DEFAUT, validerModeleConv, messagePiece, EXEMPLE_CONV, etatCapaciteConv, VARIABLES_CONV } from './messageConversation.js';
import { jourParis } from './regle.js';

const NOMS_LANGUES = { fr: 'Français', en: 'English', es: 'Español', it: 'Italiano', de: 'Deutsch' };

function raisonRefus(v) {
  if (!v || v.ok) return '';
  if (v.code === 'inconnue') return tr('fa.msg.inconnue', { variables: v.inconnues.map((x) => `{${x}}`).join(', ') });
  if (v.code === 'lien') return tr('fa.msg.sansLien');
  if (v.code === 'long') return tr('fa.msg.long');
  if (v.code === 'accolade') return tr('fa.msg.accolade');
  return '';
}

export function MessageConvReglage({ deps, cfg, upd, updPlusieurs }) {
  const [brouillon, setBrouillon] = React.useState(String((cfg && cfg.messageConv) || ''));
  const langue = cfg && LANGUES_CONV.includes(cfg.messageConvLangue) ? cfg.messageConvLangue : 'fr';
  const v = brouillon.trim() ? validerModeleConv(brouillon) : { ok: true };
  const changer = (t) => {
    setBrouillon(t);
    // Seul un texte VALIDE (ou vide = le texte proposé) est enregistré ; un texte refusé ne remplace jamais l'ancien.
    if (!t.trim() || validerModeleConv(t).ok) upd('messageConv', t.trim() ? t : '');
  };
  const apercu = messagePiece({ ...(cfg || {}), messageConv: v.ok ? brouillon : '', messageConvLangue: langue }, EXEMPLE_CONV);
  return (
    <section className="vrm-fp-section" data-fp-champ="messageConv" data-fp-conv-valide={v.ok ? '1' : '0'}>
      <h3>{tr('fa.msg.titre')}</h3>
      <div className="vrm-fp-champ is-large" data-fp-conv-langue={langue}>
        <span>{tr('fa.msg.langue')}</span>
        <div className="vrm-fp-langues" role="radiogroup" aria-label={tr('fa.msg.langue')}>
          {LANGUES_CONV.map((l) => <button key={l} type="button" role="radio" aria-checked={l === langue} data-fp-langue={l} onClick={() => upd('messageConvLangue', l)}>{NOMS_LANGUES[l]}</button>)}
        </div>
      </div>
      <label className="vrm-fp-champ is-large"><span>{tr('fa.msg.champ')}</span>
        <textarea rows={4} value={brouillon} placeholder={MESSAGES_CONV_DEFAUT[langue]} onChange={(e) => changer(e.target.value)} aria-invalid={v.ok ? undefined : 'true'} data-fp-conv-texte=""/>
        <small>{tr('fa.msg.variables', { variables: VARIABLES_CONV.map((x) => `{${x}}`).join(' ') })}</small></label>
      {!v.ok ? <p className="vrm-fp-muet is-ambre" role="alert" data-fp-conv-refus={v.code}>{raisonRefus(v)}</p> : null}
      {apercu.texte ? <div className="vrm-fp-mail" data-fp-conv-apercu=""><small>{tr('fa.msg.apercu')}</small><pre>{apercu.texte}</pre></div> : null}
      {updPlusieurs ? <ConvAuto deps={deps} cfg={cfg} updPlusieurs={updPlusieurs}/> : null}
    </section>
  );
}

// L'envoi automatique AUSSI dans la conversation (éteint par défaut, SON geste, confirmé).
function ConvAuto({ deps, cfg, updPlusieurs }) {
  const cap = etatCapaciteConv(deps && deps.extCapacites, deps && deps.extSait);
  const on = !!(cfg && cfg.convAuto === true && cfg.convAutoDepuis);
  const autoFacture = !!(cfg && cfg.envoiAuto === true);
  const peut = cap === 'ok' && autoFacture;
  const basculer = async () => {
    if (on) { updPlusieurs({ convAuto: false }); return; }
    if (!peut) return;
    if (!(await deps.askConfirm({ title: tr('fa.convAuto.titre'), desc: tr('fa.convAuto.desc'), ok: tr('fa.convAuto.ok') }))) return;
    updPlusieurs({ convAuto: true, convAutoDepuis: new Date().toISOString() });
  };
  const raison = cap === 'pas-encore' ? tr('fa.convAuto.pasEncore') : cap === 'retard' ? tr('fa.convAuto.retard') : cap === 'absente' ? tr('fa.convAuto.absente') : !autoFacture ? tr('fa.convAuto.sansAuto') : '';
  return (
    <div className="vrm-fp-auto" data-fp-conv-auto={on ? 'on' : 'off'} data-fp-conv-cap={cap}>
      <label className="vrm-fp-case"><input type="checkbox" checked={on} disabled={!on && !peut} onChange={basculer} data-fp-conv-auto-case=""/> <span>{tr('fa.convAuto.case')}</span></label>
      {raison && !on ? <p className="vrm-fp-muet" data-fp-conv-auto-raison={cap}>{raison}</p> : null}
      {on ? <p className="vrm-fp-muet">{tr('fa.convAuto.depuis', { date: jourParis(cfg.convAutoDepuis) })}</p> : null}
    </div>
  );
}

// « En attente : tes ventes Vinted ne sont plus relues depuis le … » — seulement quand des factures ATTENDENT leur preuve
// (journal de l'envoi automatique) ET que la liste des ventes Vinted est ancienne (plus de 24 h). `etat` : la réponse
// de la route (`auto.essais`, `ventesVinted`). Rien de lu ⇒ rien dit (jamais « tout va bien »).
export const VENTES_ANCIENNES_MS = 24 * 3600 * 1000;
export function attenteVentesVinted(etat, maintenant = Date.now()) {
  if (!etat || !etat.auto || !Array.isArray(etat.auto.essais) || !etat.ventesVinted) return null;
  const n = etat.auto.essais.filter((e) => e && e.issue === 'pas-prouvee').length;
  const d = etat.ventesVinted.derniere;
  const t = Date.parse(d || '');
  if (!n) return null;
  if (Number.isFinite(t) && maintenant - t < VENTES_ANCIENNES_MS) return null;
  return { n, depuis: Number.isFinite(t) ? d : null };
}
export function AttenteVentesVinted({ etat }) {
  const a = attenteVentesVinted(etat);
  if (!a) return null;
  return (
    <div className="vrm-fp-etat is-manque" role="status" data-fp-attente-ventes={a.n} data-fp-attente-depuis={a.depuis || ''}>
      <b>{a.depuis ? tr('fa.attente.titre', { date: jourParis(a.depuis) }) : tr('fa.attente.titreJamais')}</b>
      <span>{tr('fa.attente.n', { n: a.n })} {tr('fa.attente.geste')}</span>
    </div>
  );
}
