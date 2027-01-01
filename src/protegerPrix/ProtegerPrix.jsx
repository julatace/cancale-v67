// ── « COMMENT PROTÉGER TES PRIX ? » (23 déc. 2026, décision de Julien) ──────────────────────────────────────────────
// « je ne veux pas mettre de prix minimum, je veux faire une règle générale, ou alors je mets un prix minimum ».
// UN choix clair, posé une fois, changeable à tout moment : (a) une RÈGLE GÉNÉRALE (un % du prix affiché qu'IL choisit,
// 30 à 100, aucune valeur proposée ni inventée) ou (b) un PRIX MINIMUM par article. Les deux coexistent : le prix mini
// d'un article gagne toujours. La règle (src/plancherPrix.js) est du code déterministe ; ce composant ne fait qu'écrire
// `vrm_regle_prix` = { v: 1, choix: 'regle' | 'mini', pct: entier | null } (clé synchronisée de `main`).
// Props : `load(cle, defaut)`, `save(cle, valeur)` — celles de l'app ; `onPoserMini` (facultatif) ouvre la liste des
// articles sans prix minimum. Rangée Paramètres : data-reglage-id="proteger-prix", libellé tr('protp.titre').
import { Pourquoi } from '../natif/Actions.jsx';
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Segmente, Bouton } from '../natif/index.js';
import { REGLE_PRIX_CLE, REGLE_PRIX_BORNES, regleGeneralePct } from '../plancherPrix.js';
import { roNormalise } from '../regleOffresReglage.js';
import './protegerPrix.css';

// L'état lu : { choix: 'regle' | 'mini' | null, pct: entier | null }. `choix` null ⇒ jamais choisi (la question se pose).
export function protectionLue(v) {
  const o = v && typeof v === 'object' && v.v === 1 ? v : null;
  const pct = regleGeneralePct(o);
  const choix = o && (o.choix === 'regle' || o.choix === 'mini') ? o.choix : pct != null ? 'regle' : null;
  return { choix, pct };
}
// Le sous-titre de la rangée Paramètres (la même source que l'écran).
export function etatProtection(v) {
  const p = protectionLue(v);
  if (p.pct != null) return tr('protp.etat.regle', { pct: p.pct });
  if (p.choix === 'mini') return tr('protp.etat.mini');
  return tr('protp.etat.rien');
}
// Le pourcentage tapé : entier dans les bornes, sinon null.
export function pctTape(t) {
  const s = String(t == null ? '' : t).replace(/\s|%/g, '').replace(',', '.');
  if (!/^\d{1,3}$/.test(s)) return null;
  const n = Number(s);
  return n >= REGLE_PRIX_BORNES[0] && n <= REGLE_PRIX_BORNES[1] ? n : null;
}

// `sansTitre` : la page qui l'ouvre porte déjà ce titre (Paramètres → « Comment protéger tes prix ? ») — jamais écrit deux fois (§7).
export default function ProtegerPrix({ load, save, onPoserMini = null, sansTitre = false }) {
  const lire = React.useCallback(() => protectionLue(typeof load === 'function' ? load(REGLE_PRIX_CLE, null) : null), [load]);
  const [etat, setEtat] = React.useState(lire);
  const [saisie, setSaisie] = React.useState(() => (etat.pct != null ? String(etat.pct) : ''));
  React.useEffect(() => {
    const relire = () => setEtat(lire());
    window.addEventListener('vrm:nuage-relu', relire);
    return () => window.removeEventListener('vrm:nuage-relu', relire);
  }, [lire]);
  const ecrire = (choix, pct) => {
    // (26 déc.) la même règle que la page « Offres » de l'extension : ce qu'elle y a réglé (le bas, laisser ou refuser) reste, la date suit.
    const avant = typeof load === 'function' ? load(REGLE_PRIX_CLE, null) : null;
    const n = roNormalise({ choix, pct: choix === 'regle' && pct != null ? pct : null }, avant, Date.now(), 'app');
    const v = n.ok ? n.valeur : { v: 1, choix, pct: choix === 'regle' && pct != null ? pct : null };
    if (typeof save === 'function') save(REGLE_PRIX_CLE, v);
    setEtat(protectionLue(v));
  };
  const lu = pctTape(saisie);
  const choisir = (c) => { if (c === 'mini') ecrire('mini', null); else { setEtat({ choix: 'regle', pct: etat.pct }); } };
  const exemple = lu != null ? lu : null;   // sur 100 € affichés, le plancher est « lu » €
  return (
    <div className="vrm-protp" data-proteger-prix="" data-pp-choix={etat.choix || ''} data-pp-pct={etat.pct == null ? '' : etat.pct}>
      <Groupe titre={sansTitre ? undefined : tr('protp.titre')}>
        <div className="vrm-protp-corps">
          <Segmente libelle={tr('protp.titre')} valeur={etat.choix} onChange={choisir}
            options={[{ cle: 'regle', libelle: tr('protp.choix.regle') }, { cle: 'mini', libelle: tr('protp.choix.mini') }]}/>
          {etat.choix === 'regle' ? (
            <div className="vrm-protp-regle" data-pp-regle="">
              <label className="vrm-protp-champ">
                <span>{tr('protp.regle.champ')}</span>
                <input type="text" inputMode="numeric" value={saisie} placeholder="—" aria-invalid={saisie !== '' && lu == null}
                  onChange={(e) => setSaisie(e.target.value)} data-pp-saisie=""/>
                <span aria-hidden="true">%</span>
              </label>
              <p className="vrm-protp-note" data-pp-exemple={exemple == null ? '' : exemple}>
                {saisie !== '' && lu == null ? tr('protp.regle.bornes', { min: REGLE_PRIX_BORNES[0], max: REGLE_PRIX_BORNES[1] })
                  : exemple != null ? tr('protp.regle.exemple', { p: exemple }) : tr('protp.regle.vide')}
              </p>
              <div className="vrm-protp-gestes">
                <Bouton onClick={() => { if (lu != null) ecrire('regle', lu); }} indisponible={lu == null || lu === etat.pct} raison={tr('protp.regle.bornes', { min: REGLE_PRIX_BORNES[0], max: REGLE_PRIX_BORNES[1] })} attrs={{ 'data-pp-poser': '' }}>{tr('protp.regle.poser')}</Bouton>
                {etat.pct != null ? <Bouton variante="texte" onClick={() => { setSaisie(''); ecrire('mini', null); }} attrs={{ 'data-pp-eteindre': '' }}>{tr('protp.regle.eteindre')}</Bouton> : null}
              </div>
            </div>
          ) : etat.choix === 'mini' ? (
            <div className="vrm-protp-mini" data-pp-mini="">
              <p className="vrm-protp-note">{tr('protp.mini.note')}</p>
              {typeof onPoserMini === 'function' ? <Bouton onClick={onPoserMini} attrs={{ 'data-pp-poser-mini': '' }}>{tr('protp.mini.poser')}</Bouton> : null}
            </div>
          ) : <p className="vrm-protp-note" data-pp-question="">{tr('protp.question')}</p>}
        </div>
      <Pourquoi attrs={{ 'data-protp-pourquoi': '' }}>{tr('protp.pied')}</Pourquoi>
      </Groupe>
    </div>);
}
