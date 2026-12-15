// ═══════════════════════════════════════════════════════════════════════════
// « ORDINATEUR SERVEUR » — LA PAGE D'ÉTAT ET L'INSTALLATION GUIDÉE (28 nov., ext. 5.469.0, capacité `serveur`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « je laisse un ordinateur allumé toute la journée, comme un serveur ». Un compte Vinted = un profil Chrome
// sur cet ordinateur (son cookie, SA copie de l'extension, connectée au même compte VRM, « Mode ordinateur allumé »
// allumé dans les Paramètres du panneau). Ici, une rangée par compte, lue dans SES lignes `presence_*` (projection,
// jamais `select=data`) : connecté ou non, dernière lecture, prochaine lecture dans N s (à la seconde), actions de
// l'heure / plafond, pause ou vérification — et le geste. La règle : src/ordinateurServeur.js (`srvLigne`, pure).
// Aucune écriture, aucune requête vers une plateforme. Un toucher sur un compte ⇒ « Mes comptes » (agir dessus).
// Textes : tr() (src/i18n/langues/*/serveur.js).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, heure as heureLoc } from '../i18n/index.js';
import { Page, Groupe, Rangee, Attente, Bouton, Feuille, poserIcone, iconePosee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { Icon, SUPABASE_URL, sbAuth } from '../App.jsx';
import { usePresencesServeur, SELECT_SERVEUR as SELECT_PRESENCES } from '../brancher/useBrancher.js';   // (1er déc.) la lecture, partagée avec « Brancher VRM »
import { lienAjouterExtension, ajoutParBoutique } from '../extensionLien.js';   // (12 déc.) un seul lien « Ajouter l'extension », jamais un tuto
import '../extension/extension.css';
import { demanderCompte } from '../aDistance/demandeCompte.js';   // (13 déc., constat 35)
import { lignesServeur, SRV_LATENCE, SRV_LATENCE_RAPIDE, SRV_PLAFOND_LECTURES, SRV_RAPIDE_PLAFOND } from '../ordinateurServeur.js';

export const SELECT_SERVEUR = SELECT_PRESENCES;
const NOMS_NAV = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave' };
const NOMS_SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux' };

// « 3 min 12 s », « 45 s », « — » (pas su).
export function duree(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n)) return '—';
  const s = Math.max(0, Math.round(n / 1000));
  if (s < 60) return tr('srv.d.s', { s });
  const m = Math.floor(s / 60), r = s % 60;
  return r ? tr('srv.d.ms', { m, s: r }) : tr('srv.d.m', { m });
}

function useSeconde() {
  const [t, setT] = React.useState(() => Date.now());
  React.useEffect(() => { const m = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(m); }, []);
  return t;
}

// La phrase d'une ligne (≤ 8 mots visibles) et son geste (sous « Pourquoi ? »).
export function phraseLigne(l, maintenant) {
  const nom = l.nom || l.compte || tr('srv.compteInconnu');
  if (l.code === 'pret') {
    const prochain = l.prochain ? l.prochain - maintenant : null;
    return { titre: tr('srv.l.pret', { nom }), sous: [l.lu ? tr('srv.l.lu', { age: duree(maintenant - l.lu) }) : tr('srv.l.luPasEncore'), prochain == null ? '' : prochain > 0 ? tr('srv.l.prochain', { dans: duree(prochain) }) : tr('srv.l.maintenant')].filter(Boolean).join(' · '), geste: '' };
  }
  if (l.code === 'deconnecte') return { titre: tr('srv.l.deconnecte', { nom }), sous: tr('srv.l.deconnecteSous'), geste: tr('srv.g.deconnecte') };
  if (l.code === 'captcha') return { titre: tr('srv.l.captcha', { nom }), sous: tr('srv.l.captchaSous'), geste: tr('srv.g.captcha') };
  if (l.code === 'pause') return { titre: tr('srv.l.pause', { nom }), sous: l.jusqua ? tr('srv.l.pauseJusqua', { heure: heureLoc(l.jusqua) }) : tr('srv.l.pauseSous'), geste: tr('srv.g.pause') };
  if (l.code === 'prudence') return { titre: tr('srv.l.prudence', { nom }), sous: tr('srv.l.prudenceSous'), geste: tr('srv.g.prudence') };
  if (l.code === 'budget') return { titre: tr('srv.l.budget', { nom }), sous: tr('srv.l.budgetSous'), geste: tr('srv.g.budget', { n: SRV_PLAFOND_LECTURES }) };
  if (l.code === 'off') return { titre: tr('srv.l.off', { nom }), sous: tr('srv.l.offSous'), geste: tr('srv.g.off') };
  return { titre: tr('srv.l.eteint', { nom }), sous: l.atMs ? tr('srv.l.eteintDepuis', { heure: heureLoc(l.atMs) }) : '—', geste: tr('srv.g.eteint') };
}

// (1er déc., brancher-vrm) « Brancher un compte » : les six étapes, une à la fois (le détail de chacune dessous).
const ETAPES = ['profil', 'extension', 'connecter', 'vinted', 'allumer', 'garder'];
function FeuilleBrancherCompte({ ouverte, onFermer }) {
  const [i, setI] = React.useState(0);
  React.useEffect(() => { if (ouverte) setI(0); }, [ouverte]);
  const k = ETAPES[i];
  const dernier = i === ETAPES.length - 1;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('srv.feuille.titre')} attrs={{ 'data-srv-feuille': k }}
      pied={<Bouton variante="plein" onClick={() => (dernier ? onFermer() : setI(i + 1))} attrs={{ 'data-srv-feuille-suivant': dernier ? 'fini' : String(i + 2) }}>{tr(dernier ? 'srv.feuille.fini' : 'srv.feuille.suivant')}</Bouton>}>
      <ol className="n-srv-points" aria-label={tr('srv.feuille.etape', { i: i + 1, n: ETAPES.length })}>
        {ETAPES.map((x, j) => <li key={x} data-srv-etape={x} data-srv-etape-fait={j < i ? '1' : j === i ? 'ici' : '0'} aria-current={j === i ? 'step' : undefined}/>)}
      </ol>
      <Groupe>
        <Rangee icone={<span className="n-br-num" aria-hidden="true">{i + 1}</span>} titre={tr('srv.e.' + k)} lignes={2} sousTitre={tr('srv.e.' + k + 'Sous')} sousLignes={2} href={k === 'extension' ? lienAjouterExtension() : ''} attrs={{ 'data-srv-detail': k, ...(k === 'extension' ? { 'data-ajouter-extension': ajoutParBoutique() ? 'boutique' : 'paquet' } : {}) }}/>
      </Groupe>
      {i > 0 ? <div className="n-br-gestes"><Bouton variante="texte" onClick={() => setI(i - 1)} attrs={{ 'data-srv-feuille-precedent': '' }}>{tr('srv.feuille.precedent')}</Bouton></div> : null}
      {dernier ? <Groupe><Rangee titre={tr('srv.e.regle1')} lignes={2}/><Rangee titre={tr('srv.e.regle2')} lignes={2}/></Groupe> : null}
    </Feuille>
  );
}

export default function EcranServeur({ onNav = null, base = `${SUPABASE_URL}/rest/v1`, entetes = sbAuth }) {
  if (!iconePosee()) poserIcone(Icon);
  const pres = usePresencesServeur(base, entetes);
  const maintenant = useSeconde();
  const [feuille, setFeuille] = React.useState(false);
  const lignes = lignesServeur(pres, maintenant);
  const servis = Array.isArray(lignes) ? lignes.filter((l) => l.code !== 'off' || l.compte) : lignes;
  const prets = Array.isArray(servis) ? servis.filter((l) => l.code === 'pret').length : 0;
  const nav = (p) => { const x = (pres || []).find((y) => String(y.id) === p.appareil); const a = x && x.appareil && typeof x.appareil === 'object' ? x.appareil : {}; return [NOMS_NAV[a.nav] || 'Chrome', NOMS_SYS[a.systeme] || ''].filter(Boolean).join(' · '); };
  return (
    <Page titre={tr('srv.titre')} attrs={{ 'data-ecran-serveur': '', 'data-srv-lignes': Array.isArray(servis) ? String(servis.length) : servis === null ? 'passu' : 'lecture', 'data-srv-prets': String(prets) }}>
      {/* (1er déc., brancher-vrm) UN chiffre clé et UN bouton ; « pas su » reste « — » (jamais un 0 inventé). */}
      <div className="n-br-tete" data-srv-cle={Array.isArray(servis) ? String(prets) : servis === null ? 'passu' : 'lecture'}>
        <span className="n-br-tete-icone" data-br-ton={prets ? 'pret' : 'afaire'} aria-hidden="true"><Icon name="ordi" size={22}/></span>
        <div className="n-br-cle">
          <span className="n-br-cle-n" data-srv-cle-n="">{Array.isArray(servis) ? prets : '—'}</span>
          <span className="n-br-cle-sous">{tr('srv.cle.libelle', { n: Array.isArray(servis) ? prets : 0 })}</span>
        </div>
        <Bouton variante="plein" onClick={() => setFeuille(true)} attrs={{ 'data-srv-brancher': '' }}>{tr('srv.b.brancher')}</Bouton>
      </div>
      <FeuilleBrancherCompte ouverte={feuille} onFermer={() => setFeuille(false)}/>
      {servis === undefined ? <Groupe titre={tr('srv.g.comptes')}><Attente forme="rangees" n={2}/></Groupe> : null}
      {servis === null ? <Groupe titre={tr('srv.g.comptes')} attrs={{ 'data-srv-etat': 'passu' }}><Rangee titre="—" sousTitre={tr('srv.passu')} sousLignes={2}/></Groupe> : null}
      {Array.isArray(servis) && servis.length ? (
        <Groupe titre={tr('srv.g.comptes')} pied={tr('srv.pied', { n: prets, total: servis.length })} attrs={{ 'data-srv-comptes': String(servis.length) }}>
          {servis.map((l) => {
            const ph = phraseLigne(l, maintenant);
            const act = l.actions != null && l.cap ? tr('srv.l.actions', { n: l.actions, cap: l.cap }) : '';
            return (
              <React.Fragment key={l.appareil}>
                <Rangee icone={<Icon name={l.code === 'pret' ? 'check' : 'alert'} size={22}/>} titre={ph.titre} sousTitre={[ph.sous, act, nav(l)].filter(Boolean).join(' · ')} sousLignes={2}
                  fin={l.compte ? 'chevron' : null} onClick={l.compte && onNav ? () => { demanderCompte('vinted', l.compte); try { onNav('adistance'); } catch (_) {} } : null}
                  attrs={{ 'data-srv-ligne': l.appareil, 'data-srv-code': l.code, 'data-srv-compte': l.compte || '', 'data-srv-mode': l.rapide ? 'rapide' : 'normale', 'data-srv-prochain': l.prochain ? String(Math.max(0, Math.round((l.prochain - maintenant) / 1000))) : '', 'data-srv-actions': l.actions == null ? '' : String(l.actions), 'data-srv-cap': l.cap == null ? '' : String(l.cap) }}/>
                {ph.geste ? <Pourquoi libelle={tr('srv.quoiFaire')} attrs={{ 'data-srv-geste': l.code }}><p>{ph.geste}</p></Pourquoi> : null}
              </React.Fragment>
            );
          })}
        </Groupe>
      ) : null}
      {/* Aucun profil : le chiffre clé le dit déjà (« 0 compte branché ») — pas de rangée qui le répète. */}
      {/* Le reste (la vitesse mesurée sur la règle, par mode ; les règles de discrétion) : sous « Pourquoi ? ». */}
      <div className="n-br-libre" data-srv-latence-bloc="" {...{ 'data-srv-latence': String(Math.round(SRV_LATENCE_RAPIDE.moyenneMs / 1000)), 'data-srv-pire': String(Math.round(SRV_LATENCE_RAPIDE.pireMs / 1000)) }}>
        <Pourquoi attrs={{ 'data-srv-pourquoi': 'vitesse' }}>
          <p data-srv-vitesse="rapide">{tr('srv.v.rapide', { moy: duree(SRV_LATENCE_RAPIDE.moyenneMs) })} · {tr('srv.v.rapideSous', { pire: duree(SRV_LATENCE_RAPIDE.pireMs) })}</p>
          {Array.isArray(servis) && servis.some((l) => l.code !== 'eteint' && l.code !== 'off' && !l.rapide)
            ? <p data-srv-vitesse="normale">{tr('srv.v.normale', { moy: duree(SRV_LATENCE.moyenneMs) })} · {tr('srv.v.sous', { pire: duree(SRV_LATENCE.pireMs) })}</p> : null}
          <p>{tr('srv.v.p1', { n: SRV_RAPIDE_PLAFOND })}</p>
          <p>{tr('srv.v.p3', { n: SRV_PLAFOND_LECTURES })}</p>
          <p>{tr('srv.v.p2')}</p>
          <p>{tr('srv.e.regle1')}</p>
          <p>{tr('srv.e.regle2')}</p>
        </Pourquoi>
      </div>
    </Page>
  );
}
