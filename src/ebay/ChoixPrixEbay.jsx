// ── src/ebay/ChoixPrixEbay.jsx — « PRIX SUR eBAY » : SON CHOIX, ET LA LIGNE SOUS LE CHAMP PRIX (22 déc., ebay-plus-22dec) ──
// Julien : « ce n'est pas un calcul imposé, c'est UN CHOIX DU VENDEUR ». Demandé UNE fois (première publication eBay),
// puis réglable par compte dans eBay › Automatismes. Quatre choix : même prix que Vinted (défaut) · même net que Vinted
// (frais eBay compris, calcul sous « Pourquoi ? ») · prix Vinted + X % · je choisis à chaque fois. Tous respectent le
// plancher. La règle (pure) : src/ebay/prixMemeNet.js ; le réglage : `vrm_ebay_majoration` (UN réglage, pas deux).
// Rien ne part chez eBay d'ici : le prix proposé va dans le champ, c'est SON « Publier » qui l'envoie.
import React from 'react';
import { tr, monnaie, localeCourante } from '../i18n/index.js';
import { Groupe, Rangee, Segmente, Pourquoi } from '../natif/index.js';
import { CHOIX_PRIX, PCT_CHOIX, choixPrixEbay, avecChoixPrix } from './prixMemeNet.js';
import { MAJORATION_CLE } from './automatismes.js';

const eurC = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR') : '—');
const pctTexte = (taux) => (Number.isInteger(taux) ? (taux / 100).toLocaleString(localeCourante(), { maximumFractionDigits: 2 }) + ' %' : '—');

// LE CHOIX. `premiere` : la question de la première publication (titre « Quel prix sur eBay ? »).
export function ChoixPrixEbay({ compte = 'principal', load, save, premiere = false, onChoisi = null }) {
  const [ch, setCh] = React.useState(() => choixPrixEbay(load ? load(MAJORATION_CLE, null) : null, compte));
  React.useEffect(() => { setCh(choixPrixEbay(load ? load(MAJORATION_CLE, null) : null, compte)); }, [compte]);   // eslint-disable-line react-hooks/exhaustive-deps
  const poser = (mode, pct = null) => {
    if (!save || !load) return;
    const v = avecChoixPrix(load(MAJORATION_CLE, null), compte, mode, pct);
    save(MAJORATION_CLE, v);
    const n = choixPrixEbay(v, compte);
    setCh(n);
    if (onChoisi) onChoisi(n);
  };
  return (
    <Groupe titre={tr(premiere ? 'epn.choix.question' : 'epn.choix.titre')} pied={tr('epn.choix.pied')} attrs={{ 'data-epn-choix': ch.mode, 'data-epn-pose': ch.pose ? '1' : '0', 'data-epn-premiere': premiere ? '1' : '0' }}>
      {CHOIX_PRIX.map((m) => (
        <Rangee key={m} titre={tr('epn.mode.' + m)} sousTitre={tr('epn.mode.' + m + '.detail')} sousLignes={2}
          selectionnee={ch.pose && ch.mode === m} onClick={() => poser(m)}
          attrs={{ 'data-epn-mode': m, 'aria-pressed': ch.pose && ch.mode === m ? 'true' : 'false' }}/>
      ))}
      {ch.mode === 'pct' && ch.pose ? (
        <div className="eauto-choix" data-epn-pct={String(ch.pct)} style={{ padding: '8px 16px 12px' }}>
          <Segmente libelle={tr('epn.mode.pct')} valeur={String(ch.pct)} onChange={(v) => poser('pct', Number(v))}
            options={PCT_CHOIX.map((k) => ({ cle: String(k), libelle: '+' + k + '\u00a0%' }))}/>
        </div>
      ) : null}
    </Groupe>
  );
}

// LA LIGNE SOUS LE CHAMP PRIX. `r` : `prixSelonChoix` (null = rien à dire) ; `prix` : le texte du champ (la ligne se tait
// quand il a changé le prix lui-même) ; `onUtiliser(prixC)` : remet la proposition dans le champ.
export function LignePrixChoix({ r, prix = '', onUtiliser = null, C = null }) {
  if (!r) return null;
  const couleur = C ? C.muted : 'var(--n-texte-2, inherit)';
  const style = { fontSize: 12, color: couleur, marginTop: 4, lineHeight: 1.45 };
  const tape = Number(String(prix || '').replace(',', '.'));
  const memeQueChamp = r.etat === 'ok' && Number.isFinite(tape) && Math.round(tape * 100) === r.prixC;
  const attrs = { 'data-epn-ligne': r.mode, 'data-epn-etat': r.etat, ...(r.etat === 'ok' ? { 'data-epn-prix': String(r.prixC), 'data-epn-sous-plancher': r.sousPlancher ? '1' : '0' } : {}) };
  if (r.etat === 'choisir') return <div {...attrs} style={style}>{r.plancherC != null ? tr('epn.ligne.choisir', { plancher: eurC(r.plancherC) }) : tr('epn.ligne.choisirSans')}</div>;
  if (r.etat === 'sansPrix') return <div {...attrs} style={style}>{tr('epn.ligne.sansPrix')}</div>;
  if (r.etat === 'pasLu') return (
    <div {...attrs} data-epn-raison={r.raison || ''} style={style}>
      {tr('epn.ligne.pasLu')} <Pourquoi>{tr('epn.raison.' + (['commandesPasLues', 'aucuneVenteLue', 'fraisPasPublies', 'fraisPerimes'].includes(r.raison) ? r.raison : 'autre'))} {tr('epn.pourquoi.table')}</Pourquoi>
    </div>
  );
  const n = r.net;
  const base = r.mode === 'net' ? tr('epn.ligne.net', { prix: eurC(r.prixC), net: eurC(n.netProposeC), vinted: eurC(r.vintedC) })
    : r.mode === 'pct' ? tr('epn.ligne.pct', { prix: eurC(r.prixC), vinted: eurC(r.vintedC), pct: String(r.pct) })
      : tr('epn.ligne.meme', { prix: eurC(r.prixC) });
  return (
    <div {...attrs} style={style}>
      {base}
      {r.releve ? <> · <strong data-epn-releve="">{tr('epn.ligne.releve', { plancher: eurC(r.plancherC) })}</strong></> : null}
      {r.mode === 'net' ? <> <Pourquoi>{[
        tr('epn.pq.vinted', { vinted: eurC(r.vintedC) }),
        n.source === 'lu' ? tr('epn.pq.lu', { pct: pctTexte(n.taux), n: String(n.n) }) : [tr('epn.pq.estime', { pct: pctTexte(n.taux), fixe: eurC(n.fixeC), depuis: n.depuis || '—', lien: n.lien || '—' }), n.statut === 'pro' || n.statut === 'particulier' ? tr('efi.frais.statut.' + n.statut) : '', n.ht ? tr('efi.frais.ht') : ''].filter(Boolean).join(' '),
        tr('epn.pq.exact', { exact: eurC(n.exactC), arrondi: eurC(n.arrondiC) }),
        r.plancherC != null ? tr('epn.pq.plancher', { plancher: eurC(r.plancherC) }) : tr('epn.pq.sansPlancher'),
        tr('epn.pq.resultat', { prix: eurC(r.prixC), frais: eurC(n.fraisC), net: eurC(n.netProposeC) }),
        tr('epn.pq.port'),
      ].join(' ')}</Pourquoi></> : null}
      {!memeQueChamp && onUtiliser ? <> · <button type="button" className="sb-lien" data-epn-utiliser="" onClick={() => onUtiliser(r.prixC)} style={{ minHeight: 44 }}>{tr('epn.utiliser', { prix: eurC(r.prixC) })}</button></> : null}
    </div>
  );
}
