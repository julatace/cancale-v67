// ── src/MajExtension.jsx — « Mets ton extension à jour » (10 déc. 2026, lot « Pop-ups v4 ») ─────────────────────────────────
// Julien (photo de l'ordinateur) : la bulle « Ton extension est en retard · Elle lit moins que ce que VRM attend, sans rien
// dire » accrochée au bas de la barre latérale — phrase floue, bouton noir sur noir invisible, trois choix, posée PAR-DESSUS les
// entrées du menu. « Fais des vrais pop-up. […] fais un vrai pop-up beau. »
// À la place : LE dialogue v4 (src/natif/V4Dialogue.jsx) — les versions dites (« Tu as la 5.418, la 5.592 est prête »), UN
// bouton blanc « Mettre à jour » qui ouvre les trois étapes (télécharger, remplacer, recharger), « Plus tard » en texte.
// ⚠️ §2.10 « pas de carte de reproche récurrente » : proposé UNE fois par jour au plus sur cet appareil (`vrm_maj_ext_jour`, posé dès
// qu'il paraît, quelle que soit la réponse), jamais par-dessus une autre feuille, jamais avant que l'app soit posée.
// L'état (en retard ou pas) n'est PAS décidé ici : `enRetard` vient de la coque (`extEstEnRetard`, la règle de l'app, §11).
// `vrm:maj-extension` (événement) l'ouvre sur demande, directement aux étapes (n'importe quel bouton « Mettre à jour » de l'app).
import React from 'react';
import { tr } from './i18n/index.js';
import { V4Dialogue } from './natif/V4Dialogue.jsx';
import { installerExtensionIci, pageExtensionsIci } from './navigateurExtension.js';
import { jourParis } from './dateParis.js';

export const CLE_JOUR = 'vrm_maj_ext_jour';
const DELAI_MS = 2500;   // l'app d'abord : la proposition ne passe jamais devant le premier écran
// La version lisible : « 5.592.0 » ⇒ « 5.592 » (le dernier « .0 » ne dit rien).
export const versionCourte = (v) => String(v || '').trim().replace(/\.0$/, '');
// Aujourd'hui (heure de Paris), proposé ou pas ? Le stockage bloqué ⇒ « déjà proposé » (jamais une proposition à chaque ouverture).
// Les conseils coupés sur cet appareil (`vrm_conseils_appareil`, src/accompagnement.js — les bancs aussi) ⇒ rien n'est proposé.
export function dejaProposeAujourdhui(stockage = (typeof localStorage !== 'undefined' ? localStorage : null), maintenant = new Date()) {
  try { return !stockage || stockage.getItem('vrm_conseils_appareil') === 'coupes' || stockage.getItem(CLE_JOUR) === jourParis(maintenant); } catch (_) { return true; }
}
export function noterPropose(stockage = (typeof localStorage !== 'undefined' ? localStorage : null), maintenant = new Date()) {
  try { if (stockage) stockage.setItem(CLE_JOUR, jourParis(maintenant)); } catch (_) { /* rien : la proposition vaut pour cette visite */ }
}
const autreFeuille = () => { try { return !!document.querySelector('.n-feuille-couche[data-n-etat="ouverte"], .n-feuille-couche[data-n-etat="entree"], [data-conseil-bulle], .vrm-fs[open], [role="alertdialog"]'); } catch (_) { return false; } };

function IconeMaj() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>
    </svg>
  );
}

export default function MajExtension({ enRetard = false, version = '', attendue = '', pret = true }) {
  const [vue, setVue] = React.useState(null);   // null · 'proposer' · 'etapes'
  // La proposition du jour : une fois, l'app posée, rien d'ouvert par-dessus.
  React.useEffect(() => {
    if (!enRetard || !pret || vue || dejaProposeAujourdhui()) return undefined;
    const t = setTimeout(() => { if (autreFeuille() || dejaProposeAujourdhui()) return; noterPropose(); setVue('proposer'); }, DELAI_MS);
    return () => clearTimeout(t);
  }, [enRetard, pret, vue]);
  // Sur demande (« Mettre à jour » d'ailleurs) : directement les étapes, sans compter dans « une fois par jour ».
  React.useEffect(() => {
    const f = () => setVue('etapes');
    window.addEventListener('vrm:maj-extension', f); return () => window.removeEventListener('vrm:maj-extension', f);
  }, []);
  const fermer = () => setVue(null);
  const ici = installerExtensionIci();
  const de = versionCourte(version), a = versionCourte(attendue);
  const telecharger = () => {
    try { const l = document.createElement('a'); l.href = ici.lien; if (!ici.boutique) l.download = 'VRM-extension.zip'; else { l.target = '_blank'; l.rel = 'noopener'; } document.body.appendChild(l); l.click(); l.remove(); } catch (_) { /* rien */ }
  };
  if (!vue) return null;
  if (vue === 'proposer') {
    return (
      <V4Dialogue ouverte onFermer={fermer} icone={<IconeMaj/>} titre={tr('majext.titre')}
        texte={de && a ? tr('majext.texte', { de, a }) : tr('majext.texteSans', { a: a || '—' })}
        principal={{ libelle: tr('majext.maj'), onClick: () => setVue('etapes'), attrs: { 'data-majext-maj': '' } }}
        secondaire={{ libelle: tr('majext.plusTard'), onClick: fermer }}
        attrs={{ 'data-majext': 'proposer', 'data-majext-de': de, 'data-majext-a': a }}/>
    );
  }
  return (
    <V4Dialogue ouverte onFermer={fermer} icone={<IconeMaj/>} titre={tr('majext.etapesTitre', { a: a || '' })}
      texte={tr('majext.etapesTexte')}
      principal={{ libelle: ici.boutique ? tr('majext.boutique', { nom: ici.nomBoutique }) : tr('majext.telecharger'), onClick: telecharger, attrs: { 'data-majext-telecharger': ici.lien } }}
      secondaire={{ libelle: tr('majext.fini'), onClick: fermer }}
      attrs={{ 'data-majext': 'etapes', 'data-majext-de': de, 'data-majext-a': a }}>
      <ol className="n-v4d-etapes">
        <li className="n-v4d-etape"><div><b>{tr(ici.boutique ? 'majext.e1b' : 'majext.e1')}</b><span>{tr(ici.boutique ? 'majext.e1bSous' : 'majext.e1Sous')}</span></div></li>
        {ici.boutique ? null : <li className="n-v4d-etape"><div><b>{tr('majext.e2')}</b><span>{tr('majext.e2Sous', { page: pageExtensionsIci() })}</span></div></li>}
        <li className="n-v4d-etape"><div><b>{tr('majext.e3')}</b><span>{tr('majext.e3Sous')}</span></div></li>
      </ol>
    </V4Dialogue>
  );
}
