// ══════════════════════════════════════════════════════════════════════════════
// VRM INSTALLÉE : « Mettre à jour » et l'aide d'installation (11 nov.)
// ══════════════════════════════════════════════════════════════════════════════
// Rendus par src/main.jsx, hors de l'app (ils ne dépendent d'aucune donnée).
// Les règles : src/miseAJour.js et src/aideInstallation.js.
import React from 'react';
import { ouvrirChoixNotifs } from './notifications/ouvrir.js';   // (20 déc.) « Tes notifications »
import './design/app-installable.css';
import { CLE_MAJ_REFUSEE } from './miseAJour.js';
import { rechargerVersNouvelle } from './chargementSur.js';
import { aideInstallationVisible, noterAideVue, dejaVueIci, plateformeIci, guideDejaFerme, DELAI_APRES_GESTE_MS, sessionIci, lireCompteInstaller, ecrireCompteInstaller, pushInstalleeVisible, etatPushIci, noterPushVue, jetonSession, DELAI_PUSH_MS, etapesInstallation } from './aideInstallation.js';
import { BASE_URL, BASE_CLE } from './baseSupabase.js';
import { cleVapid } from './vapid.js';
import { poserPushCoupe } from './pushAppareil.js';
import { tr, ajouterTextes } from './i18n/index.js';
import installerFr from './i18n/langues/fr/installer.js';
import installerEn from './i18n/langues/en/installer.js';
import installerEs from './i18n/langues/es/installer.js';
import installerIt from './i18n/langues/it/installer.js';
import installerDe from './i18n/langues/de/installer.js';
// Ces cartes vivent HORS de l'app (src/main.jsx) : elles peuvent s'afficher avant que le français de
// l'app ne soit arrivé, et `useLangue` ne redessine qu'au changement de LANGUE. Leurs textes arrivent
// donc avec elles (≈ 2 Ko les cinq langues), posés avant tout rendu.
ajouterTextes({ fr: installerFr, en: installerEn, es: installerEs, it: installerIt, de: installerDe });
import { useLangue } from './i18n/react.js';
import { BoutonBase } from './composants/Bouton.jsx';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais

// « Nouvelle version · Mettre à jour » : en haut, petit, une fois par version.
export function PiluleMiseAJour() {
  useLangue();
  const [version, setVersion] = React.useState(() => (typeof window !== 'undefined' && window.__vrmMajDispo) || null);
  React.useEffect(() => {
    const f = () => setVersion(window.__vrmMajDispo || null);
    window.addEventListener('vrm:maj-dispo', f);
    return () => window.removeEventListener('vrm:maj-dispo', f);
  }, []);
  if (!version) return null;
  const plusTard = () => { try { localStorage.setItem(CLE_MAJ_REFUSEE, version); } catch (_) {} window.__vrmMajDispo = null; setVersion(null); };
  // (15 nov., chantier « ouverture ») La coquille gardée par le service worker est oubliée d'abord : « Mettre à
  // jour » arrive sur la nouvelle version au premier toucher (src/chargementSur.js).
  const maintenant = () => { rechargerVersNouvelle({ cible: version, raison: 'pilule', force: true }); };
  return (
    <div className="vrm-maj" role="status" data-maj-dispo={version}>
      <span className="vrm-maj-texte">{tr('installer.maj.texte')}</span>
      <button type="button" className="vrm-maj-oui" onClick={maintenant} data-maj-geste="maintenant">{tr('installer.maj.oui')}</button>
      <button type="button" className="vrm-maj-non" onClick={plusTard} aria-label={tr('installer.plusTard')} data-maj-geste="plus-tard">
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}

const Partager = () => (
  <svg className="vrm-inst-glyphe" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M8 9H6.5A1.5 1.5 0 0 0 5 10.5v9A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 17.5 9H16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M12 14V3M8.5 6.5 12 3l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Ajouter = () => (
  <svg className="vrm-inst-glyphe" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 8.5v7M8.5 12h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

// (1er déc., lot installer-iphone) LE GESTE, EN DESSIN QUI BOUGE : la barre de Safari, le
// bouton Partager qui s'allume, la feuille qui monte, « Sur l'écran d'accueil » choisi, puis
// l'icône VRM posée sur l'écran d'accueil. Une boucle de 6 s, en CSS seul (aucune vidéo) ;
// `prefers-reduced-motion` ⇒ la dernière image, immobile. Neutre ; l'encre sur LE geste.
const IllustrationIphone = () => (
  <svg className="vrm-inst-anim" viewBox="0 0 220 132" role="img" aria-label={tr('installer.anim')} data-inst-anim="">
    <rect className="ia-ecran" x="40" y="2" width="140" height="128" rx="18" />
    <g className="ia-page">
      <rect className="ia-ligne" x="54" y="16" width="112" height="8" rx="4" />
      <rect className="ia-ligne ia-pale" x="54" y="30" width="82" height="8" rx="4" />
      <rect className="ia-ligne ia-pale" x="54" y="44" width="96" height="8" rx="4" />
    </g>
    <path className="ia-barre" d="M40 98h140v14a18 18 0 0 1-18 18H58a18 18 0 0 1-18-18z" />
    <g className="ia-partager">
      <circle className="ia-halo" cx="110" cy="113" r="12" />
      <path className="ia-encre" d="M104 111v8h12v-8M110 104v10M106.5 107.5 110 104l3.5 3.5" />
    </g>
    <g className="ia-feuille">
      <rect className="ia-feuille-fond" x="44" y="40" width="132" height="88" rx="14" />
      <rect className="ia-ligne ia-pale" x="56" y="52" width="108" height="10" rx="5" />
      <rect className="ia-choix" x="50" y="70" width="120" height="22" rx="8" />
      <rect className="ia-encre-plein" x="58" y="75" width="12" height="12" rx="3" />
      <path className="ia-blanc" d="M64 78v6M61 81h6" />
      <rect className="ia-ligne" x="76" y="78" width="70" height="6" rx="3" />
      <rect className="ia-ligne ia-pale" x="56" y="100" width="108" height="10" rx="5" />
    </g>
    <g className="ia-accueil">
      <rect className="ia-ecran-accueil" x="40" y="2" width="140" height="128" rx="18" />
      {[0, 1, 2, 3].map((c) => [0, 1].map((l) => (c === 2 && l === 1 ? null
        : <rect key={c + '-' + l} className="ia-app" x={56 + c * 30} y={22 + l * 32} width="20" height="20" rx="6" />)))}
      <g className="ia-vrm"><rect className="ia-encre-plein" x="116" y="54" width="20" height="20" rx="6" /><path className="ia-blanc" d="M121 60l5 8 5-8" /></g>
    </g>
    <rect className="ia-contour" x="40" y="2" width="140" height="128" rx="18" />
  </svg>
);

const Coche = () => <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// (22 déc.) Le texte de chaque étape (Safari : « Tu es dans Safari » quand c'est fait, « Ouvre VRM dans Safari » sinon).
const TEXTE_ETAPE = {
  safari: (fait) => [<span key="f">{tr('installer.iphone.safariFait')}</span>, <span key="a">{tr('installer.iphone.ouvre')} <b>{tr('installer.iphone.safari')}</b></span>][fait ? 0 : 1],
  partager: () => <span>{tr('installer.iphone.touche')} <Partager /> <b>{tr('installer.iphone.partager')}</b></span>,
  ecranAccueil: () => <span>{tr('installer.iphone.puis')} <Ajouter /> <b>{tr('installer.iphone.ecranAccueil')}</b></span>,
};

// L'aide d'installation : iPhone (trois étapes, et le geste dessiné ; hors de Safari : « Copier le lien »), Android ou ordinateur (le bouton du navigateur).
// (23 déc., lancement) Après SON premier geste réussi (`vrm:geste-reussi`), une fois par COMPTE : la ligne de son compte est
// lue, puis écrite (« montrée ») AVANT d'être montrée ; pas su ou écriture non confirmée ⇒ rien (src/aideInstallation.js).
export function AideInstallation({ actif = true }) {
  useLangue();
  const [plateforme, setPlateforme] = React.useState(null);
  const sessionRef = React.useRef(null);
  const [copie, setCopie] = React.useState(false);
  React.useEffect(() => {
    if (!actif) return undefined;
    let fini = false, t = null, toucher = 0;
    // Un geste = SON toucher (ou sa touche) juste avant le « ✓ » : un succès automatique au chargement ne compte pas.
    const touche = () => { toucher = Date.now(); };
    window.addEventListener('pointerdown', touche, true); window.addEventListener('keydown', touche, true);
    const surGeste = () => {
      if (fini || !toucher || Date.now() - toucher > 15000) return;
      const session = sessionIci();
      const p = plateformeIci(!!window.__vrmInviteInstallation);
      if (!session || !p || dejaVueIci(session.uid)) return;
      fini = true;
      clearTimeout(t);
      t = setTimeout(async () => {
        const compte = await lireCompteInstaller({ base: BASE_URL, cle: BASE_CLE, session });
        if (compte && compte.vue) { noterAideVue(undefined, Date.now(), session.uid); return; }
        // Relue au moment de montrer : installée entre-temps, ou plus d'invite ⇒ rien.
        const p2 = plateformeIci(!!window.__vrmInviteInstallation);
        if (!aideInstallationVisible({ plateforme: p2, compte, geste: true, guideFerme: guideDejaFerme() })) return;
        if (!(await ecrireCompteInstaller({ base: BASE_URL, cle: BASE_CLE, session, reponse: 'montree' }))) return;
        noterAideVue(undefined, Date.now(), session.uid);
        sessionRef.current = session;
        setPlateforme(p2);
      }, DELAI_APRES_GESTE_MS);
    };
    window.addEventListener('vrm:geste-reussi', surGeste);
    return () => { clearTimeout(t); window.removeEventListener('vrm:geste-reussi', surGeste); window.removeEventListener('pointerdown', touche, true); window.removeEventListener('keydown', touche, true); };
  }, [actif]);
  if (!plateforme) return null;
  // Sa réponse, rangée sur SON compte (tentée ; « montrée » est déjà écrit : elle ne reviendra pas de toute façon).
  const repondre = (reponse) => { ecrireCompteInstaller({ base: BASE_URL, cle: BASE_CLE, session: sessionRef.current, reponse }).catch(() => {}); };
  const fermer = (reponse = 'fermer') => { repondre(reponse); setPlateforme(null); };
  // (22 déc.) Hors de Safari : le lien de VRM copié, à coller dans Safari (l'adresse seule, sans la suite de la page).
  const copierLien = async () => {
    const lien = (typeof location !== 'undefined' ? location.origin : 'https://vrm.center') + '/';
    try { await navigator.clipboard.writeText(lien); setCopie(true); } catch (_) { setCopie(false); }
  };
  const installer = async () => {
    const inv = window.__vrmInviteInstallation;
    window.__vrmInviteInstallation = null;
    fermer('installer');
    try { if (inv) { await inv.prompt(); } } catch (_) {}
  };
  return (
    <div className="vrm-inst" role="dialog" aria-label={tr('installer.titre')} data-aide-installation={plateforme}>
      <button type="button" className="vrm-inst-fermer" onClick={() => fermer('fermer')} aria-label={tr('installer.fermer')} data-inst-geste="fermer">
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
      {plateforme === 'iphone' || plateforme === 'iphone-autre' ? (
        // (22 déc., lot accueil-iphone) TROIS étapes numérotées : Safari → Partager → « Sur l'écran d'accueil ». Dans Safari, la 1re
        // est cochée (on y est) ; ailleurs, elle est LE geste, avec « Copier le lien » (Safari seul sait poser VRM sur l'écran d'accueil).
        <div className="vrm-inst-corps vrm-inst-corps-large">
          <strong className="vrm-inst-titre">{tr('installer.iphone.titre')}</strong>
          <IllustrationIphone />
          <ol className="vrm-inst-gestes" data-inst-etapes={plateforme}>
            {etapesInstallation(plateforme).map((e) => (
              <li key={e.cle} data-inst-etape={e.cle} data-inst-fait={e.fait ? '' : undefined}>
                <span className="vrm-inst-n" aria-hidden={e.fait ? 'true' : undefined}>{e.fait ? <Coche /> : e.n}</span>
                {(TEXTE_ETAPE[e.cle] || TEXTE_ETAPE.ecranAccueil)(e.fait)}
              </li>
            ))}
          </ol>
          {plateforme === 'iphone-autre'
            ? <BoutonBase variante="primaire" className="vrm-inst-ok" onClick={copierLien} data-inst-geste="copier">{copie ? tr('installer.iphone.copie') : tr('installer.iphone.copier')}</BoutonBase>
            : <BoutonBase variante="secondaire" className="vrm-inst-ok" onClick={() => fermer('compris')} data-inst-geste="compris">{tr('installer.compris')}</BoutonBase>}
        </div>
      ) : (
        <>
          <img className="vrm-inst-icone" src="/vrm-icon-v6-192.png" alt="" width="44" height="44" />
          <div className="vrm-inst-corps">
            <strong className="vrm-inst-titre">{tr('installer.titre')}</strong>
            <p className="vrm-inst-texte">{tr(plateforme === 'ordinateur' ? 'installer.ordinateur.texte' : 'installer.android.texte')}</p>
            <div className="vrm-inst-boutons">
              <BoutonBase variante="primaire" className="vrm-inst-ok" onClick={installer} data-inst-geste="installer">{tr('installer.installer')}</BoutonBase>
              <BoutonBase variante="secondaire" className="vrm-inst-ok" onClick={() => fermer('plus-tard')} data-inst-geste="plus-tard">{tr('installer.plusTard')}</BoutonBase>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// (1er déc., lot installer-iphone) VRM OUVERTE DEPUIS L'ÉCRAN D'ACCUEIL : les notifications en
// UN toucher. La permission est demandée DANS le toucher (jamais au montage, §3) ; l'appareil
// est abonné au nom de la SESSION (le jeton que l'app range) ; une fois par appareil, au bout
// de quelques secondes, jamais si le navigateur a déjà répondu ou s'il a dit non dans VRM.
async function abonnerIci() {
  let p;
  try { p = await Notification.requestPermission(); } catch (_) { p = 'denied'; }
  if (p !== 'granted') return p === 'denied' ? 'refuse' : 'plusTard';
  try {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 6000))]);
    if (!reg || !reg.pushManager) return 'panne';
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleVapid() });
    const jeton = jetonSession();
    if (!jeton) return 'panne';
    const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jeton}` }, body: JSON.stringify({ action: 'subscribe', sub: sub.toJSON() }) });
    if (r.ok) poserPushCoupe(false);
    return r.ok ? 'ok' : 'panne';
  } catch (_) { return 'panne'; }
}
export function PushInstallee({ actif = true }) {
  useLangue();
  const [etat, setEtat] = React.useState(null);   // null · 'question' · 'attente' · résultat
  React.useEffect(() => {
    if (!actif) return undefined;
    let e; try { e = etatPushIci(); } catch (_) { return undefined; }
    if (!pushInstalleeVisible(e)) return undefined;
    const t = setTimeout(() => {
      let e2; try { e2 = etatPushIci(); } catch (_) { return; }
      if (!pushInstalleeVisible(e2)) return;
      noterPushVue();
      setEtat('question');
    }, DELAI_PUSH_MS);
    return () => clearTimeout(t);
  }, [actif]);
  React.useEffect(() => {
    if (etat !== 'ok') return undefined;
    const t = setTimeout(() => setEtat(null), 4000);
    return () => clearTimeout(t);
  }, [etat]);
  if (!etat) return null;
  const fermer = () => setEtat(null);
  // (20 déc., Julien) Acceptées ⇒ l'écran « Tes notifications » (chacune, son aperçu, son interrupteur) prend la suite.
  const activer = async () => { setEtat('attente'); const r = await abonnerIci(); if (r === 'ok') { setEtat(null); ouvrirChoixNotifs('accueil'); return; } setEtat(r); };
  const fini = etat === 'ok' || etat === 'refuse' || etat === 'panne' || etat === 'plusTard';
  return (
    <div className="vrm-inst vrm-push-inst" role="dialog" aria-label={tr('installer.push.titre')} data-push-installee={etat}>
      <button type="button" className="vrm-inst-fermer" onClick={fermer} aria-label={tr('installer.fermer')} data-inst-geste="fermer">
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
      <span className="vrm-push-cloche" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <div className="vrm-inst-corps">
        <strong className="vrm-inst-titre">{tr('installer.push.titre')}</strong>
        {fini
          ? <p className="vrm-inst-texte" role="status" data-push-resultat={etat}>{tr('installer.push.' + etat)}</p>
          : <p className="vrm-inst-texte">{tr('installer.push.texte')}</p>}
        {!fini && (
          <div className="vrm-inst-boutons">
            <BoutonBase variante="primaire" className="vrm-inst-ok" onClick={activer} disabled={etat === 'attente'} data-inst-geste="activer-push">{tr(etat === 'attente' ? 'installer.push.attente' : 'installer.push.activer')}</BoutonBase>
            <BoutonBase variante="secondaire" className="vrm-inst-ok" onClick={fermer} data-inst-geste="plus-tard">{tr('installer.plusTard')}</BoutonBase>
          </div>
        )}
      </div>
    </div>
  );
}
