// ═══════════════════════════════════════════════════════════════════════════
// LE PREMIER BRANCHEMENT EN TROIS IMAGES (31 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (31 déc.) : « Brancher VRM, enlève ça, c'est horrible… peut-être qu'il faudrait faire un tuto. Après, ce sera sur le Chrome Web
// Store, ce sera beaucoup plus simple. » Un nouveau client (aucun compte encore lu) voit trois images et UN bouton : celui de l'étape où
// il en est. Les étapes et leurs gestes sont ceux de src/brancher/etatBrancher.js (rien n'est décidé ici) ; « fait » = PROUVÉ là-bas.
// Le jour où la fiche de la boutique existe (`EXTENSION_STORE_URL`, src/extensionLien.js), le texte de l'étape 1 et son bouton changent
// seuls. Les images sont dessinées (SVG, aux couleurs du thème) : aucune capture, donc aucune donnée, et nettes partout.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton } from '../natif/index.js';
import { texteVerdict } from './etatBrancher.js';
import './tuto-brancher.css';

// Où en est-il ? 1 · 2 · 3 (pur). L'étape 1 = installer ET connecter (la connexion se fait seule en revenant sur VRM).
export function pasDuTuto(etat) {
  const de = (cle) => ((etat && etat.etapes) || []).find((e) => e.cle === cle) || {};
  if (de('installer').etat !== 'fait' || de('connecter').etat !== 'fait') return 1;
  return de('comptes').etat === 'fait' ? 3 : 2;
}
// Montré seulement avant le premier compte : ensuite, l'état des comptes dit mieux.
export const tutoMontre = (etat) => !!etat && Array.isArray(etat.comptes) && etat.comptes.length === 0 && !!etat.global && !['pret', 'lecture'].includes(etat.global.code);

const Fenetre = ({ children }) => <>
  <rect x="14" y="14" width="212" height="132" rx="12" className="tb-carte"/>
  <path d="M14 44h212" className="tb-trait"/>
  <circle cx="30" cy="29" r="3.5" className="tb-doux"/><circle cx="42" cy="29" r="3.5" className="tb-doux"/><circle cx="54" cy="29" r="3.5" className="tb-doux"/>
  {children}
</>;
const Coche = ({ x, y }) => <><circle cx={x} cy={y} r="13" className="tb-vif"/><path d={`M${x - 5.5} ${y + 0.5}l4 4 7.5-8.5`} className="tb-coche"/></>;
const TITRES = { 1: 'tb.t1', 2: 'tb.t2', 3: 'tb.t3' }, DETAILS = { 1: 'tb.d1', 2: 'tb.d2', 3: 'tb.d3' };
const MOT_VRM = 'VRM', ADRESSE = 'vinted.fr';   // deux noms propres dans les dessins
const IMAGES = {
  1: <Fenetre>
    <rect x="72" y="22" width="92" height="14" rx="7" className="tb-doux"/>
    <rect x="184" y="19" width="30" height="20" rx="6" className="tb-plein"/><text x="199" y="33" textAnchor="middle" className="tb-mot">{MOT_VRM}</text>
    <rect x="124" y="54" width="90" height="62" rx="10" className="tb-carte2"/><path d="M196 54l5-7 5 7" className="tb-carte2"/>
    <rect x="136" y="66" width="44" height="7" rx="3.5" className="tb-fort"/><rect x="136" y="79" width="62" height="5" rx="2.5" className="tb-doux"/>
    <rect x="136" y="92" width="66" height="16" rx="8" className="tb-vif"/><path d="M169 96v8M165 100h8" className="tb-coche"/>
    <rect x="30" y="60" width="74" height="9" rx="4.5" className="tb-doux"/><rect x="30" y="77" width="52" height="6" rx="3" className="tb-doux"/><rect x="30" y="91" width="62" height="6" rx="3" className="tb-doux"/>
  </Fenetre>,
  2: <Fenetre>
    <rect x="72" y="22" width="106" height="14" rx="7" className="tb-doux"/><text x="125" y="32.5" textAnchor="middle" className="tb-adresse">{ADRESSE}</text>
    {[30, 78, 126].map((x) => <g key={x}><rect x={x} y="56" width="40" height="50" rx="6" className="tb-doux"/><path d={`M${x + 12} 72l5-5h6l5 5-4 4v14h-8v-14z`} className="tb-dessin"/><rect x={x} y="113" width="30" height="5" rx="2.5" className="tb-doux"/><rect x={x} y="123" width="18" height="6" rx="3" className="tb-fort"/></g>)}
    <circle cx="198" cy="76" r="15" className="tb-doux"/><circle cx="198" cy="71" r="5" className="tb-dessin"/><path d="M188 84c2-6 18-6 20 0" className="tb-dessin"/>
    <Coche x={209} y={94}/>
  </Fenetre>,
  3: <>
    <rect x="14" y="26" width="138" height="108" rx="12" className="tb-carte"/>
    {[0, 1, 2].map((k) => <g key={k}><rect x="26" y={40 + k * 30} width="20" height="20" rx="5" className="tb-doux"/><rect x="54" y={43 + k * 30} width={54 - k * 8} height="6" rx="3" className="tb-fort"/><rect x="54" y={54 + k * 30} width="34" height="4" rx="2" className="tb-doux"/><rect x="122" y={46 + k * 30} width="18" height="7" rx="3.5" className="tb-doux"/></g>)}
    <rect x="164" y="10" width="62" height="140" rx="13" className="tb-carte"/><rect x="185" y="17" width="20" height="4" rx="2" className="tb-doux"/>
    {[0, 1, 2].map((k) => <g key={k}><rect x="173" y={34 + k * 28} width="16" height="16" rx="4" className="tb-doux"/><rect x="194" y={36 + k * 28} width={22 - k * 3} height="5" rx="2.5" className="tb-fort"/><rect x="194" y={45 + k * 28} width="14" height="4" rx="2" className="tb-doux"/></g>)}
    <Coche x={158} y={122}/>
  </>,
};

export default function TutoBrancher({ etat, onGeste, boutique = false, attrsBouton = null }) {
  const ici = pasDuTuto(etat);
  const g = etat.global || {};
  const t = texteVerdict(g);
  const bouton = t.bouton && g.geste !== 'extensions' ? t.bouton : null;
  return (
    <section className="tb" data-tuto-brancher={String(ici)} aria-label={tr('tb.titre')}>
      <p className="tb-intro">{tr('tb.titre')}</p>
      <ol className="tb-pas">
        {[1, 2, 3].map((n) => { const etatPas = n < ici ? 'fait' : n === ici ? 'ici' : 'suite'; return (
          <li key={n} className="tb-item" data-tuto-pas={n} data-tuto-etat={etatPas} aria-current={n === ici ? 'step' : undefined}>
            <svg className="tb-image" viewBox="0 0 240 160" aria-hidden="true" focusable="false">{IMAGES[n]}</svg>
            <div className="tb-texte">
              <h2>{n}. {tr(TITRES[n])}{etatPas === 'fait' ? <span className="tb-fait">{tr('br.e.fait')}</span> : null}</h2>
              <p>{tr(n === 1 && boutique ? 'tb.d1.boutique' : DETAILS[n])}</p>
              {n === ici && bouton ? <Bouton variante="plein" large onClick={() => onGeste && onGeste(g.geste, g)} attrs={{ 'data-br-bouton': g.geste || '', ...(attrsBouton || {}) }}>{tr(bouton)}</Bouton> : null}
            </div>
          </li>); })}
      </ol>
    </section>
  );
}
