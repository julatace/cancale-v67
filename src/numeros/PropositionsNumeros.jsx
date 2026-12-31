// ── src/numeros/PropositionsNumeros.jsx — « VRM PROPOSE UN N° » (30 déc. 2026, décision de Julien) ─────────────────────────────
// « L'extension doit proposer le numéro. Et après, on choisit si on accepte tout le temps que VRM a attribué un numéro ou pas. »
// La feuille ouverte par Ma journée : chaque article en ligne sans N° et le N° que VRM lui propose (le prochain libre, calculé par
// la numérotation — src/numeros/propositionsPub.js), « Accepter » (cet article), « Tout accepter », et l'interrupteur « Toujours
// accepter les numéros de VRM ». SON geste range seulement SON accord (`vrm_numeros_accord`, src/numerosAccord.js) : le N° est
// donné par la numérotation qui repasse aussitôt — et seulement s'il est ENCORE le prochain libre (sinon une nouvelle proposition).
// Rien n'invite à écrire un N° sur un carton (décision du 11 déc.) : VRM attribue, c'est tout.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Plaque, Actions, Bouton } from '../natif/index.js';
import { accordAvec, lireAccordNum, CLE_ACCORD_NUM } from '../numerosAccord.js';
import { usePropositionsNum } from './propositionsPub.js';

let _ouvrir = null;
export const ouvrirPropositionsNum = () => { if (_ouvrir) _ouvrir(); };

// `load(cle, defaut)` et `save(cle, valeur)` : ceux de l'app (la clé est synchronisée et recopiée dans la ligne de l'extension).
export function PropositionsNumerosHost({ load, save }) {
  const [ouverte, setOuverte] = React.useState(false);
  const [, setTic] = React.useState(0);
  const l = usePropositionsNum();
  React.useEffect(() => { _ouvrir = () => setOuverte(true); return () => { _ouvrir = null; }; }, []);
  React.useEffect(() => { if (ouverte && Array.isArray(l) && !l.length) setOuverte(false); }, [ouverte, l]);
  if (!ouverte || !Array.isArray(l) || !l.length) return null;
  const accord = lireAccordNum(load(CLE_ACCORD_NUM, null));
  const poser = (demande) => {
    const r = accordAvec(load(CLE_ACCORD_NUM, null), demande, Date.now());
    if (!r.ok) return;
    save(CLE_ACCORD_NUM, r.valeur);
    setTic((t) => t + 1);
  };
  const accepter = (liste) => poser({ accepter: Object.fromEntries(liste.map((x) => [x.id, x.numero])) });
  return (
    <Feuille ouverte onFermer={() => setOuverte(false)} titre={tr('na.feuille.titre')} attrs={{ 'data-numeros-proposes': String(l.length) }}>
      <Groupe titre={tr('na.feuille.groupe', { n: l.length })}>
        {l.slice(0, 50).map((x) => (
          <Rangee key={x.id} titre={x.titre || tr('na.sansTitre')} plaque={<Plaque numero={x.numero}/>}
            fin={<Bouton ajuste onClick={() => accepter([x])} attrs={{ 'data-num-accepter': x.id }}>{tr('na.accepter')}</Bouton>}
            attrs={{ 'data-num-propose': x.id, 'data-num-valeur': x.numero }}/>
        ))}
      </Groupe>
      <Groupe nu>
        <Rangee titre={tr('na.toujours')} sousTitre={tr('na.toujours.detail')}
          interrupteur={{ actif: accord.toujours, onChange: (v) => poser({ toujours: !!v }), libelle: tr('na.toujours'), attrs: { 'data-num-toujours': accord.toujours ? 'on' : 'off' } }}/>
      </Groupe>
      <Actions elements={[{ cle: 'tout', libelle: tr('na.toutAccepter'), plein: true, onClick: () => accepter(l) }]} attrs={{ 'data-num-tout-accepter': '' }}/>
    </Feuille>
  );
}

// Le réglage seul (Réglages → Stock et rangement) : « Toujours accepter les numéros de VRM ».
export function ReglageAccordNumeros({ load, save }) {
  const [, setTic] = React.useState(0);
  const accord = lireAccordNum(load(CLE_ACCORD_NUM, null));
  return (
    <Rangee titre={tr('na.toujours')} sousTitre={tr('na.toujours.detail')}
      interrupteur={{ actif: accord.toujours, onChange: (v) => { const r = accordAvec(load(CLE_ACCORD_NUM, null), { toujours: !!v }, Date.now()); if (r.ok) { save(CLE_ACCORD_NUM, r.valeur); setTic((t) => t + 1); } }, libelle: tr('na.toujours'), attrs: { 'data-num-toujours': accord.toujours ? 'on' : 'off' } }}/>
  );
}
