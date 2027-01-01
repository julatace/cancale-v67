// src/notifications/ChoixNotifs.jsx
// ────────────────────────────────────────────────────────────────────────────
// (20 déc., Julien : « bien paramétré, bien visuel, qu'on voit les messages qu'on va recevoir » ; « au début, quand tu
// acceptes les notifications, tu es redirigé sur un onglet qui te montre les notifications que tu vas recevoir et après
// tu acceptes celles que tu voudras ») L'ÉCRAN « TES NOTIFICATIONS ».
//   · Une rangée par type que VRM envoie VRAIMENT (api/_lib/notif-choix.js : les familles que le serveur lit avant
//     d'envoyer ; la modération, retirée le 17 déc., n'y est pas), rangées par groupe.
//   · Chaque rangée montre la notification telle qu'elle arrive sur l'écran verrouillé de l'iPhone (icône VRM, « VRM ·
//     maintenant », titre, corps) — par tr() (`notifChoix.ex.<id>.t/.c`, 5 langues ; le français = le texte exact de la
//     VRAIE fabrique, sur des données d'exemple inventées : scripts/audit-notif-choix.cjs le compare).
//   · Son interrupteur écrit `push_prefs.familles[id]` (`poserFamille`), relu par le serveur (`decisionNotif`) : un type
//     éteint n'est pas envoyé (scripts/audit-notif-choix.cjs l'exécute). L'état par défaut est celui du serveur.
//   · « Tester » : le serveur envoie l'aperçu de CE type à ses appareils (« Exemple : … »), jamais un texte d'ici.
// Ouvert : juste après qu'il a accepté les notifications (`ouvrirChoixNotifs('accueil')` : « Terminé » en bas), et depuis
// Réglages → Notifications (« Choisir mes notifications »). Aucune question récurrente : il s'ouvre sur SON geste.
// ────────────────────────────────────────────────────────────────────────────
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Interrupteur } from '../natif/Interrupteur.jsx';
import { ecrireDifference } from '../ligneCas.js';
import { groupesChoix, clesApercu, apercuChoix, familleChoixActive, poserFamille, nombreActives, famillesChoix } from '../../api/_lib/notif-choix.js';
import { EVT_CHOIX_NOTIFS, direPrefsNotifsEcrites } from './ouvrir.js';
import { usePushIci, recoitRien, pushIci, lirePushIci } from './iciEtat.js';
import './choix-notifs.css';

const trOu = (cle, defaut) => { const v = tr(cle); return v && v !== cle ? v : defaut; };

// L'aperçu d'écran verrouillé : rien d'interactif, lu comme une image (`aria-hidden` sur le décor, le texte reste lisible).
export function ApercuEcranVerrouille({ titre, corps, eteint = false, attrs = null }) {
  return (
    <div className="vrm-nc-ecran" data-nc-eteint={eteint ? '1' : undefined} {...(attrs || {})}>
      <div className="vrm-nc-bulle">
        <img className="vrm-nc-icone" src="/vrm-icon-v7-192.png" alt="" width="38" height="38" decoding="async"/>
        <div className="vrm-nc-txt">
          <div className="vrm-nc-tete"><b className="vrm-nc-titre">{titre}</b><span className="vrm-nc-quand">{tr('notifChoix.maintenant')}</span></div>
          <span className="vrm-nc-corps">{corps}</span>
        </div>
      </div>
    </div>
  );
}

function RangeeType({ f, on, indisponible, onBascule, onTester }) {
  // L'aperçu par tr() ; une clé absente (type ajouté plus tard) garde le texte de la fabrique, jamais une clé à l'écran.
  const k = clesApercu(f.id), repli = apercuChoix(f.id);
  const titre = repli ? trOu(k.t, repli.title) : null, corps = repli ? trOu(k.c, repli.body) : null;
  const nom = trOu('notifFam.titre.' + f.id, f.titre);
  const court = trOu('notifFam.court.' + f.id, '');
  // (21 déc.) Sous l'aperçu, UN état seulement : le résultat du DERNIER essai, et seulement après un essai (le Bouton le
  // montre, `data-n-resultat`). Éteint, l'aperçu grisé suffit ; un essai sur un type éteint part (son toucher) et le dit.
  return (
    <div className="vrm-nc-rangee" data-nc-type={f.id} data-nc-etat={on === null ? 'pas-su' : on ? 'on' : 'off'}>
      <div className="vrm-nc-ligne">
        <span className="vrm-nc-nom"><b>{nom}</b>{court ? <small>{court}</small> : null}</span>
        <Interrupteur actif={on === null ? undefined : on} element="bouton" indisponible={indisponible} onChange={onBascule}
          libelle={tr('notifChoix.etat', { nom, etat: tr(on ? 'notifChoix.recue' : 'notifChoix.coupee') })} attrs={{ 'data-nc-switch': f.id }}/>
      </div>
      {titre ? <ApercuEcranVerrouille titre={titre} corps={corps} eteint={on === false} attrs={{ 'data-nc-apercu': f.id }}/> : null}
      <div className="vrm-nc-pied">
        <Bouton variante="texte" taille="compact" onClick={() => onTester(f, on)} attrs={{ 'data-nc-tester': f.id }}>{tr('notifChoix.tester')}</Bouton>
      </div>
    </div>
  );
}

// Le contenu (aussi rendu seul par les bancs).
export function ChoixNotifs({ prefs, busy, onBascule, onTester, onActiver = null }) {
  useLangue();
  const ici = usePushIci(), rien = recoitRien(ici);   // (31 déc., revue) « 20 sur 20 reçues » n'est vrai que si CET appareil est abonné
  React.useEffect(() => { if (pushIci() === 'checking') lirePushIci(); }, []);
  const lu = prefs && typeof prefs === 'object';
  const total = famillesChoix().length;
  return (
    <div className="vrm-nc" data-nc-actives={lu ? String(nombreActives(prefs)) : 'pas-su'} data-nc-total={total}>
      {rien ? <div className="vrm-nc-rien" role="status" data-nc-rien={ici}><b>{tr('notifIci.rien')}</b>{onActiver ? <button type="button" onClick={onActiver} data-nc-activer="">{tr('notifIci.activer')}</button> : null}</div> : null}
      <p className="vrm-nc-intro">{tr('notifChoix.intro')}</p>
      <p className="vrm-nc-compte" data-nc-compte="">{lu ? tr(rien ? 'notifIci.prets' : 'notifChoix.nSur', { n: nombreActives(prefs), total }) : prefs === undefined ? '…' : tr('notifChoix.pasLu')}</p>
      {groupesChoix().map((g) => (
        <section key={g.id} className="vrm-nc-groupe" data-nc-groupe={g.id}>
          <h3 className="vrm-nc-groupe-titre">{tr('notifChoix.g.' + g.id)}</h3>
          <div className="vrm-nc-carte">
            {g.familles.map((f) => (
              <RangeeType key={f.id} f={f} on={lu ? familleChoixActive(prefs, f.id) : null} indisponible={!lu || busy}
                onBascule={() => onBascule(f)} onTester={onTester}/>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// L'hôte. `deps` : { lireReglage, base, sbAuth, withOwner, enTeteSession, toast }. Chargé à la PREMIÈRE ouverture (App.jsx
// `ChoixNotifsHoteApp`, hors du démarrage) : `initial` = la demande qui l'a fait charger ({ mode, n }) ; les suivantes arrivent par
// l'événement (ou un `initial` neuf).
export function ChoixNotifsHote({ deps, initial = null }) {
  useLangue();
  const [mode, setMode] = React.useState(initial && initial.mode ? initial.mode : null);   // null · 'accueil' · 'reglages'
  React.useEffect(() => { if (initial && initial.mode) setMode(initial.mode); }, [initial]);
  const [prefs, setPrefs] = React.useState(undefined);   // undefined en cours · null pas su · objet lu
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    const f = (e) => { const m = e && e.detail && e.detail.mode === 'accueil' ? 'accueil' : 'reglages'; setMode(m); };
    window.addEventListener(EVT_CHOIX_NOTIFS, f);
    return () => window.removeEventListener(EVT_CHOIX_NOTIFS, f);
  }, []);
  React.useEffect(() => {
    if (!mode) return undefined;
    let mort = false;
    setPrefs(undefined);
    (async () => { try { const d = await deps.lireReglage('push_prefs'); if (!mort) setPrefs(d && typeof d === 'object' ? d : (d === null ? null : {})); } catch (_) { if (!mort) setPrefs(null); } })();
    return () => { mort = true; };
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const toast = (t) => { try { deps.toast(t); } catch (_) {} };
  // Une écriture refusée n'est jamais montrée comme faite : l'interrupteur revient (§5, la même règle que l'ancien panneau).
  const bascule = async (f) => {
    if (busy || !prefs || typeof prefs !== 'object') return;
    const avant = prefs, apres = poserFamille(prefs, f.id, !familleChoixActive(prefs, f.id));
    setBusy(true); setPrefs(apres);
    let ok = false, ecrite = null;
    try {
      const res = await ecrireDifference({ base: deps.base, id: 'push_prefs', entetes: (x) => ({ ...deps.sbAuth(), ...(x || {}) }), estampille: deps.withOwner, avant, apres });
      ok = !!(res && res.ok); if (ok && res.data && typeof res.data === 'object') ecrite = res.data;
    } catch (_) { ok = false; }
    if (ok && ecrite) setPrefs(ecrite);
    if (ok) direPrefsNotifsEcrites();
    if (!ok) { setPrefs(avant); toast(tr('notifChoix.pasEnregistre')); }
    setBusy(false);
  };
  const tester = async (f, on) => {
    try {
      const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', ...deps.enTeteSession() }, body: JSON.stringify({ action: 'test', famille: f.id, langue: langueCourante() }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) return tr('notifChoix.tropVite');
      if (j && j.sent > 0) return tr(on === false ? 'notifChoix.envoyeCoupee' : 'notifChoix.envoye');
      if (j && j.total === 0) return tr('notifChoix.aucunAppareil');
      return tr('notifChoix.pasEnvoye');
    } catch (_) { return tr('notifChoix.pasEnvoye'); }
  };
  const fermer = () => setMode(null);
  const accueil = mode === 'accueil';
  return (
    <Feuille ouverte={!!mode} onFermer={fermer} titre={tr('notifChoix.titre')} detente="pleine" className="vrm-nc-feuille"
      terminer={accueil ? '' : tr('notifChoix.ok')}
      pied={accueil ? <Bouton variante="plein" onClick={fermer} attrs={{ 'data-nc-termine': '' }}>{tr('notifChoix.termine')}</Bouton> : null}
      attrs={{ 'data-nc-feuille': mode || '' }}>
      {mode ? <ChoixNotifs prefs={prefs} busy={busy} onBascule={bascule} onTester={tester} onActiver={() => { fermer(); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&reglage=push' })); } catch (_) { /* hors navigateur */ } }}/> : null}
    </Feuille>
  );
}
