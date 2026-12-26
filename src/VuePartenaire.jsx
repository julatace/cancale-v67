// ════════════════════════════════════════════════════════════════════════════
//  LA PAGE D'UN PARTENAIRE (15 nov. ; 22 déc. : le suivi détaillé, l'accès offert, le versement)
//  `https://vrm.center/pa/<jeton>` → `/?espace-partenaire=<jeton>` : cette page, SANS l'app. Elle lit
//  `/api/compte?mode=partenaire&j=` (api/_lib/partenaires.js `vuePartenaire`) : son code, son lien et des NOMBRES —
//  un abonné par ligne (« Abonné n° 7 », jamais un nom, un e-mail, un pseudo), ses commissions une par une.
//  Deux gestes : « Ouvrir mon accès VRM » (sur SA session VRM de ce navigateur, conditions acceptées, version rangée)
//  et « Ouvrir mon compte de versement » (Stripe vérifie son identité ; le jeton reste dans ce navigateur).
//  Lien inconnu ou remplacé ⇒ « Ce lien n'est plus valable » (404) ; base injoignable ⇒ « Réessaie » (jamais des zéros).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, ajouterSourceApp, date as dateLoc } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import frPartenaires from './i18n/langues/fr/partenaires.js';
import frAffiliation from './i18n/langues/fr/affiliation.js';
import { jetonSession } from './aideInstallation.js';
import Suivi from './partenaires/Suivi.jsx';
import { ChoisirCode, MonIban } from './affiliation/OutilsLien.jsx';   // (23 déc.) son code, ses liens par canal, son IBAN chiffré
import { KitCreateur, VisiteCreateur } from './affiliation/KitCreateur.jsx';   // (24 déc.) son kit (QR, textes) et la visite de sa page
import frAccueilReste from './i18n/langues/fr/accueilReste.js';   // (24 déc.) les boutons de la bulle de visite (Suivant, Passer…)
import CodesCampagne from './affiliation/CodesCampagne.jsx';   // (24 déc., prop. 96) une vidéo = un code, chacun ses chiffres
import './design/studio-polices.css';
import './design/studio.css';
import './partenaires/partenaires.css';

ajouterSourceApp(frPartenaires);
ajouterSourceApp(frAffiliation);
ajouterSourceApp(frAccueilReste);
const CLE_JETON = 'vrm_pp_jeton';
const valide = (j) => /^[A-Za-z0-9_-]{43}$/.test(String(j || ''));
// Le jeton : dans l'adresse ; au retour de Stripe (`?espace-partenaire=retour`), celui gardé dans CE navigateur.
export const jetonDeLAdresse = () => {
  try {
    const j = new URLSearchParams(window.location.search).get('espace-partenaire') || '';
    if (valide(j)) { try { sessionStorage.setItem(CLE_JETON, j); } catch (_) {} return j; }
    if (j === 'retour') { const g = sessionStorage.getItem(CLE_JETON) || ''; return valide(g) ? g : ''; }
    return '';
  } catch (_) { return ''; }
};

async function poster(corps, avecSession) {
  const h = { 'Content-Type': 'application/json' };
  if (avecSession) { const t = jetonSession(); if (!t) return { http: 401, j: { ok: false, raison: 'session' } }; h.Authorization = 'Bearer ' + t; }
  try {
    const r = await fetch('/api/compte?mode=partenaire', { method: 'POST', headers: h, body: JSON.stringify(corps), credentials: 'omit' });
    return { http: r.status, j: await r.json().catch(() => ({ ok: false })) };
  } catch (_) { return { http: 0, j: { ok: false } }; }
}
const REFUS_ACCES = { session: 'partenaires.page.acces.session', conditions: 'partenaires.page.acces.conditions', 'autre-compte': 'partenaires.page.acces.autreCompte', 'compte-deja-createur': 'partenaires.page.acces.autreCompte', 'soi-meme': 'partenaires.page.acces.soiMeme', 'sans-069': 'partenaires.page.acces.pasPret', 'sans-acces': 'partenaires.page.acces.pasPret' };

function Acces({ R, j, recharger }) {
  const [coche, setCoche] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  const a = R.acces;
  if (!a || a.etat === 'aucun' || a.etat === 'interne') return null;
  if (a.ouvertParLui) return <p className="vrm-pp-note" data-acces-pris="">{tr('partenaires.page.acces.pris')}</p>;
  if (a.etat !== 'ouvert' && a.etat !== 'confirme') return null;
  const ouvrir = async () => {
    if (!coche || occupe) return;
    setOccupe(true); setMsg('');
    const r = await poster({ action: 'acces', j, conditions: R.conditionsVersion }, true);
    setOccupe(false);
    if (r.j && r.j.ok) { recharger(); return; }
    setMsg(tr(REFUS_ACCES[r.j && r.j.raison] || (r.http === 401 ? 'partenaires.page.acces.session' : 'partenaires.page.acces.erreur')));
  };
  return (
    <section className="vrm-pp-carte vrm-pp-acces" data-acces-ouvrir="">
      <h2 className="vrm-pp-h2">{tr('partenaires.page.acces.titre')}</h2>
      <p className="vrm-pp-note">{tr('partenaires.page.acces.texte')}</p>
      <label className="vrm-pp-case"><input type="checkbox" checked={coche} onChange={(e) => setCoche(e.target.checked)} data-conditions=""/>
        <span>{tr('partenaires.page.acces.case')} <a href="/legal/partenaires.html" target="_blank" rel="noopener">{tr('partenaires.page.acces.lien')}</a></span></label>
      {msg ? <p className="vrm-pt-refus" role="alert" data-acces-refus="">{msg}</p> : null}
      <button type="button" className="sb-touche vrm-pp-acces-bouton" disabled={!coche || occupe} aria-busy={occupe || undefined} onClick={ouvrir} data-acces-bouton="">{tr('partenaires.page.acces.bouton')}</button>
    </section>
  );
}

function Versement({ R, j }) {
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  const v = R.versement;
  if (!v || R.type === 'interne') return null;
  const ouvrir = async () => {
    if (occupe) return;
    setOccupe(true); setMsg('');
    const r = await poster({ action: 'connect', j }, false);
    setOccupe(false);
    if (r.j && r.j.ok && /^https:\/\/connect\.stripe\.com\//.test(String(r.j.url || ''))) { window.location.assign(r.j.url); return; }
    setMsg(tr(r.j && r.j.raison === 'connect-inactif' ? 'partenaires.page.versement.pasOuvert' : 'partenaires.page.acces.erreur'));
  };
  const etat = v.compte === 'pret' ? tr('partenaires.page.versement.pret') : v.compte === 'a-finir' ? tr('partenaires.page.versement.aFinir') : tr('partenaires.page.versement.aucun');
  return (
    <section className="vrm-pp-carte" data-versement={v.compte} data-auto={v.auto ? '1' : '0'}>
      <h2 className="vrm-pp-h2">{tr('partenaires.page.versement.titre')}</h2>
      <p className="vrm-pp-note">{etat}</p>
      <p className="vrm-pp-note">{v.auto ? tr('partenaires.page.versement.auto') : tr('partenaires.page.versement.main')}</p>
      {msg ? <p className="vrm-pt-refus" role="alert" data-versement-refus="">{msg}</p> : null}
      {v.compte !== 'pret' ? <button type="button" className="sb-touche" disabled={occupe} aria-busy={occupe || undefined} onClick={ouvrir} data-versement-ouvrir="">{tr(v.compte === 'a-finir' ? 'partenaires.page.versement.reprendre' : 'partenaires.page.versement.ouvrir')}</button> : null}
    </section>
  );
}

export default function VuePartenaire() {
  useLangue();
  const [R, setR] = React.useState(undefined);
  const [n, setN] = React.useState(0);
  const j = React.useMemo(() => jetonDeLAdresse(), []);
  React.useEffect(() => {
    try {
      const m = document.createElement('meta'); m.name = 'referrer'; m.content = 'no-referrer'; document.head.appendChild(m);
      const r = document.createElement('meta'); r.name = 'robots'; r.content = 'noindex'; document.head.appendChild(r);
      document.title = tr('partenaires.page.titre');
      // Le partenaire n'a pas réglé VRM sur ce navigateur : la page suit le clair / sombre de SON téléphone.
      if (localStorage.getItem('vrm_apparence') == null && localStorage.getItem('vinted_dark') == null && window.matchMedia) {
        document.documentElement.setAttribute('data-theme', window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      }
    } catch (_) {}
  }, []);
  React.useEffect(() => {
    if (!j) { setR({ etat: 'lien' }); return; }
    let mort = false;
    fetch(`/api/compte?mode=partenaire&j=${encodeURIComponent(j)}`, { cache: 'no-store', credentials: 'omit' })
      .then(async (r) => { const b = await r.json().catch(() => null); if (mort) return; setR(r.status === 404 ? { etat: 'lien' } : r.ok && b && b.ok && b.chiffres ? { etat: 'lu', ...b } : { etat: 'panne' }); })
      .catch(() => { if (!mort) setR({ etat: 'panne' }); });
    return () => { mort = true; };
  }, [j, n]);
  const [copie, setCopie] = React.useState('');
  if (R === undefined) return <main className="vrm-pp" data-vue-partenaire="encours"><p className="vrm-pp-note">{tr('partenaires.page.lecture')}</p></main>;
  if (R.etat !== 'lu') return <main className="vrm-pp" data-vue-partenaire={R.etat}><p className="sb-surtitre">VRM</p><h1 className="sb-ecran-titre">{tr('partenaires.page.titre')}</h1><p className="vrm-pp-note">{R.etat === 'lien' ? tr('partenaires.page.lienMort') : tr('partenaires.page.panne')}</p></main>;
  const copier = async (quoi, texte) => { try { await navigator.clipboard.writeText(texte); setCopie(quoi); setTimeout(() => setCopie(''), 1800); } catch (_) {} };
  const csv = () => { window.location.assign(`/api/compte?mode=partenaire&csv=1&j=${encodeURIComponent(j)}`); };
  return (
    <main className="vrm-pp" data-vue-partenaire="lu" data-code={R.code} data-type={R.type || 'createur'}>
      <p className="sb-surtitre">{tr('partenaires.page.titre')}</p>
      <h1 className="sb-ecran-titre">{tr('partenaires.page.bonjour', { nom: R.nom })}</h1>
      <p className="vrm-pp-note">{tr('partenaires.page.sous', { date: dateLoc(R.au) })}</p>
      {R.ferme && !R.pause ? <p className="vrm-pp-pause" role="status" data-ferme="1"><span className="sb-point-ambre" aria-hidden="true"/>{tr('partenaires.page.ferme')}</p> : null}
      {R.pause ? <p className="vrm-pp-pause" role="status" data-pause="1"><span className="sb-point-ambre" aria-hidden="true"/>{tr('partenaires.page.pause')}</p> : null}

      <section className="vrm-pp-carte">
        <p className="vrm-pp-libelle">{tr('partenaires.page.tonLien')}</p>
        <div className="vrm-pt-lien" data-visite-createur="lien"><code data-lien-partenaire="">{R.lien}</code>
          <button type="button" className="sb-touche" onClick={() => copier('lien', R.lien)} aria-pressed={copie === 'lien'} data-copier="">{copie === 'lien' ? tr('partenaires.copie') : tr('partenaires.copier')}</button></div>
        <div className="vrm-pt-lien vrm-pp-code"><code data-code-partenaire="">{R.code}</code>
          <button type="button" className="sb-touche" onClick={() => copier('code', R.code)} aria-pressed={copie === 'code'} data-copier-code="">{copie === 'code' ? tr('partenaires.codeCopie') : tr('partenaires.copierCode')}</button></div>
        <p className="vrm-pp-note" data-mention-lien="">{tr('partenaires.page.mention')}</p>
      </section>

      {R.type !== 'interne' ? <KitCreateur lien={R.lien} code={R.code}/> : null}

      <Acces R={R} j={j} recharger={() => setN((x) => x + 1)}/>

      <section className="vrm-pp-carte" data-suivi-carte="">
        <Suivi suivi={R.suivi} tauxPourcent={R.tauxPourcent} onCsv={csv}/>
      </section>

      <Versement R={R} j={j}/>

      {R.type !== 'interne' ? <section className="vrm-pp-carte" data-outils-createur=""><ChoisirCode j={j} codeActuel={R.code} onFait={() => setN((x) => x + 1)}/></section> : null}
      {R.type !== 'interne' ? <section className="vrm-pp-carte" data-codes-carte=""><CodesCampagne codes={Array.isArray(R.codes) ? R.codes : null} codePrincipal={R.code}/></section> : null}
      {R.type !== 'interne' ? <section className="vrm-pp-carte"><MonIban j={j}/></section> : null}

      <p className="vrm-pp-note">{tr('partenaires.page.conditions')} <a href="/legal/partenaires.html" target="_blank" rel="noopener">{tr('partenaires.page.acces.lien')}</a></p>
      <p className="vrm-pp-note vrm-pp-loi" data-loi-influence="">{tr('partenaires.page.loi')}</p>
      {R.type !== 'interne' ? <VisiteCreateur pret/> : null}
    </main>
  );
}
