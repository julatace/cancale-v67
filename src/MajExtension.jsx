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
import { cibleExtension, lienVersion, versionOk } from './extension/pilotageRegle.js';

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
// (23 déc., pilotage de l'extension, idées 3 et 4) LA VERSION PROPOSÉE : la porte publique du serveur dit la version
// proposée à TOUS (une nouvelle va d'abord au seul propriétaire) et un éventuel RETOUR à la version d'avant ; la règle
// (`cibleExtension`, src/extension/pilotageRegle.js) décide quoi proposer ici. Lue ICI seulement (ce morceau est chargé à la
// demande, après l'app), gardée 30 min dans l'onglet ; pas lue ⇒ comme avant (la version de l'app). Jamais de boucle : la
// version cible installée ⇒ plus rien n'est proposé. Une installation par la boutique se met à jour seule : rien ici.
export const CLE_DEP = 'vrm_dep_ext';
const DEP_MS = 30 * 60 * 1000;
const DELAI_DEP_MS = 4000;
export async function lireDeploiement(fetcher = (typeof fetch === 'function' ? fetch : null), stockage = (typeof sessionStorage !== 'undefined' ? sessionStorage : null), maintenant = Date.now()) {
  try { const g = JSON.parse((stockage && stockage.getItem(CLE_DEP)) || 'null'); if (g && maintenant - g.at < DEP_MS && maintenant >= g.at) return g.v; } catch (_) {}
  let v = null;
  try {
    const [r, ri] = await Promise.all([fetcher('/api/compte?mode=config-extension&quoi=pilotage', { cache: 'no-store' }), fetcher('/versions/index.json', { cache: 'no-store' })]);
    const j = r && r.ok ? await r.json().catch(() => null) : null;
    const ch = j && typeof j.charge === 'string' ? JSON.parse(j.charge) : null;
    const ji = ri && ri.ok ? await ri.json().catch(() => null) : null;
    if (ch && ch.format === 1 && ch.deploiement) v = { dep: ch.deploiement, archivees: ji && Array.isArray(ji.versions) ? ji.versions.map((x) => String(x && x.version || '')) : null };
  } catch (_) { v = null; }
  try { if (stockage) stockage.setItem(CLE_DEP, JSON.stringify({ at: maintenant, v })); } catch (_) {}
  return v;
}
const autreFeuille = () => { try { return !!document.querySelector('.n-feuille-couche[data-n-etat="ouverte"], .n-feuille-couche[data-n-etat="entree"], [data-conseil-bulle], .vrm-fs[open], [role="alertdialog"]'); } catch (_) { return false; } };

function IconeMaj() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>
    </svg>
  );
}

export default function MajExtension({ enRetard = false, version = '', attendue = '', pret = true, proprio = false }) {
  const [vue, setVue] = React.useState(null);   // null · 'proposer' · 'etapes'
  const ici = installerExtensionIci();
  // `lu` : undefined en cours · null pas lu · { dep, archivees }. Boutique ⇒ jamais lu (elle se met à jour seule).
  // Une extension muette (version illisible) : comme avant, rien n'est lu.
  const [lu, setLu] = React.useState(ici.boutique || !versionOk(version) ? null : undefined);
  React.useEffect(() => {
    if (lu !== undefined) return undefined;
    let vivant = true;
    const t = setTimeout(() => { lireDeploiement().then((v) => { if (vivant) setLu(v || null); }); }, enRetard ? 0 : DELAI_DEP_MS);
    return () => { vivant = false; clearTimeout(t); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const cible = lu === undefined ? null
    : lu ? cibleExtension({ installee: version, build: attendue, dep: lu.dep, proprio, archivees: lu.archivees })
    : { action: enRetard ? 'maj' : 'aucune', version: attendue, raison: 'pas-lu' };
  const aProposer = !!(cible && cible.action !== 'aucune');
  // La proposition du jour : une fois, l'app posée, rien d'ouvert par-dessus.
  React.useEffect(() => {
    if (!aProposer || !pret || vue || dejaProposeAujourdhui()) return undefined;
    const t = setTimeout(() => { if (autreFeuille() || dejaProposeAujourdhui()) return; noterPropose(); setVue('proposer'); }, DELAI_MS);
    return () => clearTimeout(t);
  }, [aProposer, pret, vue]);
  // Sur demande (« Mettre à jour » d'ailleurs) : directement les étapes, sans compter dans « une fois par jour ».
  React.useEffect(() => {
    const f = () => setVue('etapes');
    window.addEventListener('vrm:maj-extension', f); return () => window.removeEventListener('vrm:maj-extension', f);
  }, []);
  const fermer = () => setVue(null);
  const revenir = !!(cible && cible.action === 'revenir');
  const vise = cible && cible.action !== 'aucune' ? cible.version : attendue;
  const lien = ici.boutique ? ici.lien : lienVersion(vise, attendue);
  const de = versionCourte(version), a = versionCourte(vise);
  const telecharger = () => {
    try { const l = document.createElement('a'); l.href = lien; if (!ici.boutique) l.download = lien.split('/').pop(); else { l.target = '_blank'; l.rel = 'noopener'; } document.body.appendChild(l); l.click(); l.remove(); } catch (_) { /* rien */ }
  };
  if (!vue) return null;
  if (vue === 'proposer') {
    return (
      <V4Dialogue ouverte onFermer={fermer} icone={<IconeMaj/>} titre={tr(revenir ? 'majext.revTitre' : 'majext.titre', { a })}
        texte={revenir ? tr('majext.revTexte', { de, a }) : de && a ? tr('majext.texte', { de, a }) : tr('majext.texteSans', { a: a || '—' })}
        principal={{ libelle: revenir ? tr('majext.revBouton', { a }) : tr('majext.maj'), onClick: () => setVue('etapes'), attrs: { 'data-majext-maj': '' } }}
        secondaire={{ libelle: tr('majext.plusTard'), onClick: fermer }}
        attrs={{ 'data-majext': revenir ? 'revenir' : 'proposer', 'data-majext-de': de, 'data-majext-a': a }}/>
    );
  }
  return (
    <V4Dialogue ouverte onFermer={fermer} icone={<IconeMaj/>} titre={tr(revenir ? 'majext.revTitre' : 'majext.etapesTitre', { a: a || '' })}
      texte={tr('majext.etapesTexte')}
      principal={{ libelle: ici.boutique ? tr('majext.boutique', { nom: ici.nomBoutique }) : tr('majext.telecharger'), onClick: telecharger, attrs: { 'data-majext-telecharger': lien } }}
      secondaire={{ libelle: tr('majext.fini'), onClick: fermer }}
      attrs={{ 'data-majext': revenir ? 'etapes-revenir' : 'etapes', 'data-majext-de': de, 'data-majext-a': a }}>
      <ol className="n-v4d-etapes">
        <li className="n-v4d-etape"><div><b>{ici.boutique ? tr('majext.e1b') : revenir ? tr('majext.revE1', { a }) : tr('majext.e1')}</b><span>{ici.boutique ? tr('majext.e1bSous') : (revenir || vise !== attendue) ? tr('majext.revE1Sous', { fichier: lien.split('/').pop() }) : tr('majext.e1Sous')}</span></div></li>
        {ici.boutique ? null : <li className="n-v4d-etape"><div><b>{tr('majext.e2')}</b><span>{tr('majext.e2Sous', { page: pageExtensionsIci() })}</span></div></li>}
        <li className="n-v4d-etape"><div><b>{tr('majext.e3')}</b><span>{tr('majext.e3Sous')}</span></div></li>
      </ol>
    </V4Dialogue>
  );
}
