// ═══════════════════════════════════════════════════════════════════════════
// « AJOUTER UN COMPTE » DANS « MES COMPTES » (2 déc., lot ajout-compte)
// ═══════════════════════════════════════════════════════════════════════════
// La forme seulement : la règle est src/comptesAjoutes.js (pure, exécutée par scripts/audit-ajout-compte.cjs).
//   · `useComptesAjoutes`  la ligne `vrm_comptes_ajoutes` (lireLigne/modifierLigne, src/ligneCas.js : à SON nom par
//                          withOwner, comparer-et-échanger, lecture ratée ⇒ rien écrit) ; montrée TOUT DE SUITE ;
//   · `FeuilleAjout`       plateforme (4 logos) puis le lien du profil ou le pseudo ; l'identifiant trouvé est montré
//                          avant d'ajouter ; aucun champ de mot de passe, jamais ;
//   · `FeuilleConnecter`   un compte « Pas encore connecté » : l'animation en 3 temps, « Ouvrir », « C'est lui » (SON
//                          toucher relie un pseudo à un compte vu), « Retirer de VRM » (rien n'est supprimé ailleurs) ;
//   · `Coche`, `useGlisse` la réussite : la coche se dessine, la rangée glisse vers « Connectés ».
// Le mouvement : transform et opacity seulement (aDistance.css, bloc « lot ajout-compte ») ; mouvement réduit ⇒ l'état
// final fixe et les trois étapes en images fixes (le même DOM, les animations coupées par la feuille de style).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import './ajout-connect.css';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille, LogoSite, Champ } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { lireLigne, modifierLigne } from '../ligneCas.js';
import { LIGNE_COMPTES_AJOUTES, SITES_AJOUT, lireSaisieCompte, comptesDeLigne, ajouterCompte, retirerCompte, confirmerCompte } from '../comptesAjoutes.js';

export const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
export const URLS = { vinted: 'https://www.vinted.fr', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://www.vestiairecollective.com/', ebay: 'https://www.ebay.fr/' };
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// ── LA LIGNE ────────────────────────────────────────────────────────────────
// `ctx()` : { url, entetes, avecOwner, owner, cloisonne } (la coque). Rend [ajoutes, actions] :
// ajoutes : `undefined` on lit · `null` pas su · [entrées] (les ajouts de cet écran montrés AVANT la réponse).
export function useComptesAjoutes(ctx) {
  const [v, setV] = React.useState(undefined);
  const ref = React.useRef(ctx); ref.current = ctx;
  const lire = React.useCallback(() => {
    const c = ref.current();
    if (!c || !c.owner) { setV(null); return Promise.resolve(null); }
    return lireLigne(LIGNE_COMPTES_AJOUTES, c).then((lu) => { setV((avant) => (lu ? comptesDeLigne(lu.data) : (Array.isArray(avant) ? avant : null))); return lu; }).catch(() => { setV((a) => (Array.isArray(a) ? a : null)); return null; });
  }, []);
  React.useEffect(() => { lire(); }, [lire]);
  React.useEffect(() => { if (v !== null) return undefined; const t = setTimeout(lire, 5000); return () => clearTimeout(t); }, [v, lire]);
  React.useEffect(() => {
    const f = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (id === LIGNE_COMPTES_AJOUTES) lire(); };
    window.addEventListener('vrm:ligne', f); return () => window.removeEventListener('vrm:ligne', f);
  }, [lire]);
  // Une modification : montrée tout de suite (`local`), écrite par comparer-et-échanger, puis la ligne relue fait foi.
  // Rend 'ok' · 'rien' (déjà là / rien à faire) · 'base' (pas écrit : la lecture ou l'écriture a raté — l'écran le dit).
  const modifier = React.useCallback(async (f) => {
    const avant = v;
    if (Array.isArray(avant)) { const local = f({ comptes: avant }); if (local) setV(comptesDeLigne(local)); }
    const r = await modifierLigne(LIGNE_COMPTES_AJOUTES, f, ref.current()).catch(() => null);
    if (!r) { setV(avant); return 'base'; }
    setV(comptesDeLigne(r.data));
    return r.ok ? 'ok' : 'rien';
  }, [v]);
  const ajouter = React.useCallback((saisie) => modifier((d) => ajouterCompte(d, saisie, Date.now())), [modifier]);
  const retirer = React.useCallback((cle) => modifier((d) => retirerCompte(d, cle)), [modifier]);
  const confirmer = React.useCallback((cle, site, id) => modifier((d) => confirmerCompte(d, cle, site, id)), [modifier]);
  return [v, { ajouter, retirer, confirmer, relire: lire }];
}

// ── LA COCHE : deux traits qui s'allongent (scaleX), dans un rond qui se pose — transform et opacity ────────────────
export function Coche({ joue = false, taille = 24, attrs = null }) {
  return (
    <span className="n-aj-coche" data-aj-joue={joue ? '1' : '0'} style={{ '--aj-t': taille + 'px' }} aria-hidden="true" {...(attrs || {})}>
      <span className="n-aj-coche-court"/><span className="n-aj-coche-long"/>
    </span>
  );
}

// ── LE GLISSEMENT : quand l'ordre change, chaque rangée part de sa place d'avant (FLIP, transform seulement) ─────────
export function useGlisse(selecteur, cles) {
  const avant = React.useRef(new Map());
  React.useLayoutEffect(() => {
    const racine = typeof document !== 'undefined' ? document.querySelector(selecteur) : null;
    if (!racine) return;
    const els = [...racine.querySelectorAll('[data-aj-cle]')];
    const pos = new Map(els.map((el) => [el.getAttribute('data-aj-cle'), el.getBoundingClientRect().top]));
    if (!reduit()) for (const el of els) {
      const k = el.getAttribute('data-aj-cle');
      const p = avant.current.get(k);
      const dy = p == null ? 0 : p - pos.get(k);
      if (Math.abs(dy) > 2 && el.animate) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' });
    }
    avant.current = pos;
  }, [cles]);   // eslint-disable-line react-hooks/exhaustive-deps
}

// ── L'ILLUSTRATION DE L'ÉTAT VIDE : deux cartes de profil et le « + » (trait fin, currentColor) ─────────────────────
export function IllustrationVide() {
  return (
    <svg className="n-aj-vide-dessin" viewBox="0 0 160 112" width="160" height="112" aria-hidden="true" focusable="false">
      <rect x="22" y="20" width="84" height="64" rx="12" className="n-aj-v-carte n-aj-v-carte-2"/>
      <rect x="40" y="30" width="84" height="64" rx="12" className="n-aj-v-carte"/>
      <circle cx="62" cy="54" r="10" className="n-aj-v-trait"/>
      <path d="M48 80c3-8 9-12 14-12s11 4 14 12" className="n-aj-v-trait"/>
      <rect x="84" y="48" width="28" height="5" rx="2.5" className="n-aj-v-barre"/>
      <rect x="84" y="60" width="18" height="5" rx="2.5" className="n-aj-v-barre"/>
      <circle cx="124" cy="86" r="16" className="n-aj-v-plus-fond"/>
      <path d="M124 78v16M116 86h16" className="n-aj-v-plus"/>
    </svg>
  );
}

// ── « OÙ COPIER LE LIEN » : un téléphone stylisé — profil, partager, copier le lien (boucle douce de 6 s) ──────────
// `fixe` (1|2|3) : une image fixe de l'étape (mouvement réduit, ou les trois côte à côte).
function Telephone({ fixe = 0, site }) {
  return (
    <div className="n-aj-tel" data-aj-fixe={fixe || undefined} data-aj-anime={fixe ? undefined : '1'} aria-hidden="true">
      <div className="n-aj-tel-ecran">
        <div className="n-aj-tel-haut"><LogoSite site={site} taille={16}/><span className="n-aj-tel-partager"><span/><span/></span></div>
        <div className="n-aj-tel-avatar"/>
        <div className="n-aj-tel-barre n-aj-tel-barre-1"/>
        <div className="n-aj-tel-barre n-aj-tel-barre-2"/>
        <div className="n-aj-tel-grille"><span/><span/><span/><span/></div>
        <div className="n-aj-tel-feuille">
          <div className="n-aj-tel-ligne n-aj-tel-ligne-copier"><span className="n-aj-tel-icone"/>{tr('aj.anim.copier')}</div>
          <div className="n-aj-tel-ligne"><span className="n-aj-tel-icone"/><span className="n-aj-tel-ligne-vide"/></div>
        </div>
        <div className="n-aj-tel-toast"><Coche taille={12}/>{tr('aj.anim.copie')}</div>
      </div>
      <span className="n-aj-doigt"/>
    </div>
  );
}
export function AnimLienProfil({ site = 'vinted' }) {
  const etapes = ['profil', 'partager', 'copier'];
  return (
    <figure className="n-aj-anim" data-aj-anim="lien" role="img" aria-label={tr('aj.anim.lienNom')}>
      <div className="n-aj-anim-joue"><Telephone site={site}/></div>
      <div className="n-aj-anim-fixes">{[1, 2, 3].map((n) => <Telephone key={n} fixe={n} site={site}/>)}</div>
      <ol className="n-aj-etapes" aria-hidden="true">{etapes.map((k, i) => <li key={k} data-aj-etape={i + 1}><span className="n-aj-etape-n">{i + 1}</span>{tr('aj.anim.' + k)}</li>)}</ol>
    </figure>
  );
}

// ── « COMMENT LE CONNECTER » : vinted.fr ouvert sur ce compte, l'extension VRM, puis la coche dans VRM (boucle de 6 s) ─
function Scene({ fixe = 0, site, initiale }) {
  return (
    <div className="n-aj-nav" data-aj-fixe={fixe || undefined} data-aj-anime={fixe ? undefined : '1'} aria-hidden="true">
      <div className="n-aj-nav-barre">
        <span className="n-aj-nav-points"><span/><span/><span/></span>
        <span className="n-aj-nav-url"><LogoSite site={site} taille={12}/><span className="n-aj-nav-url-texte">{(URLS[site] || '').replace(/^https:\/\/(www\.)?/, '').split('/')[0]}</span></span>
        <span className="n-aj-nav-ext"><span className="n-aj-nav-ext-v">V</span><span className="n-aj-nav-ext-point"/></span>
      </div>
      <div className="n-aj-nav-page">
        <span className="n-aj-nav-avatar">{initiale}</span>
        <span className="n-aj-nav-lignes"><span/><span/></span>
      </div>
      <div className="n-aj-nav-vrm">
        <span className="n-aj-nav-vrm-logo"><LogoSite site={site} taille={12}/></span>
        <span className="n-aj-nav-vrm-nom"/>
        <Coche taille={18} joue/>
      </div>
    </div>
  );
}
export function AnimConnecter({ site = 'vinted', nom = '' }) {
  const initiale = (String(nom || '').trim()[0] || '·').toUpperCase();
  const etapes = ['ouvrir', 'extension', 'connecte'];
  return (
    <figure className="n-aj-anim" data-aj-anim="connecter" role="img" aria-label={tr('aj.anim.connecterNom', { site: NOMS[site] || site })}>
      <div className="n-aj-anim-joue"><Scene site={site} initiale={initiale}/></div>
      <div className="n-aj-anim-fixes">{[1, 2, 3].map((n) => <Scene key={n} fixe={n} site={site} initiale={initiale}/>)}</div>
      <ol className="n-aj-etapes" aria-hidden="true">{etapes.map((k, i) => <li key={k} data-aj-etape={i + 1}><span className="n-aj-etape-n">{i + 1}</span>{tr('aj.co.' + k)}</li>)}</ol>
    </figure>
  );
}

// ── LA FEUILLE D'AJOUT ─────────────────────────────────────────────────────
export function FeuilleAjout({ ouverte, onFermer, onAjouter }) {
  const [site, setSite] = React.useState('');
  const [texte, setTexte] = React.useState('');
  React.useEffect(() => { if (!ouverte) { setSite(''); setTexte(''); } }, [ouverte]);
  const [pseudo, setPseudo] = React.useState(false);
  const [attente, setAttente] = React.useState(false);
  const verrou = React.useRef(false);
  const fr = site === 'vinted' && (typeof document === 'undefined' || /^fr/i.test(document.documentElement.lang || 'fr'));
  React.useEffect(() => { if (!ouverte || !site) setPseudo(false); }, [ouverte, site]);
  const s = site ? lireSaisieCompte(site, texte) : null;
  const modePseudo = fr && pseudo;
  const mauvaisMode = fr && s?.ok && Boolean(s.id) === modePseudo;
  async function valider() {
    if (verrou.current || mauvaisMode || !s?.ok) return;
    verrou.current = true;
    setAttente(true);
    try {
      const r = await onAjouter(s);
      if (r !== 'base') onFermer();
    } finally {
      verrou.current = false;
      setAttente(false);
    }
  }
  const montrer = s && (s.ok || (s.raison !== 'vide' && texte.trim().length > 2));
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={fr ? 'Ajouter un compte Vinted' : tr('aj.ajouter')} attrs={{ 'data-aj-feuille': site ? 'lien' : 'site' }}
      pied={site ? <Bouton variante="plein" indisponible={attente || mauvaisMode || !(s && s.ok)} raison={s && !s.ok && s.raison !== 'vide' ? tr('aj.err.' + s.raison) : ''} onClick={valider} attrs={{ 'data-aj-valider': '' }}>{fr ? (attente ? 'Ajout en cours…' : 'Ajouter à VRM') : tr('aj.ajouterBouton')}</Bouton> : null}>
      {!site ? (
        <div className="n-aj-sites" role="group" aria-label={tr('aj.site.titre')} data-aj-sites="">
          {SITES_AJOUT.map((k) => (
            <button key={k} type="button" className="n-aj-site" onClick={() => setSite(k)} data-aj-site={k}>
              <LogoSite site={k} taille={32}/><span className="n-aj-site-nom">{NOMS[k]}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
           {fr ? <div className="vrm-connect-add">
            <div role="group" aria-label="Méthode d’ajout">
              {[false, true].map(m => <button key={String(m)} type="button" disabled={attente} aria-pressed={modePseudo === m}
                onClick={() => { if (modePseudo !== m) { setPseudo(m); if (!mauvaisMode) setTexte(''); } }}>{m ? 'Pseudo' : 'Lien du profil'}</button>)}
            </div>
            <p>{modePseudo ? 'Saisis ton pseudo. Tu confirmeras le compte détecté par l’extension.' : 'Sur Vinted, ouvre ton profil, puis partage et copie son lien.'}</p>
          </div> : <AnimLienProfil site={site}/>}
          <Groupe attrs={{ 'data-aj-saisie': site }}>
            <Rangee icone={<LogoSite site={site} taille={22} nom={NOMS[site]}/>} titre={NOMS[site]} valeur={tr('aj.changer')} fin="chevron" onClick={() => { setSite(''); setTexte(''); }} attrs={{ 'data-aj-changer': '' }}/>
            <Champ libelle={fr ? (modePseudo ? 'Pseudo Vinted' : 'Lien du profil Vinted') : tr('aj.lien.libelle')} valeur={texte} onChange={setTexte} inputMode={modePseudo ? 'text' : 'url'} placeholder={modePseudo ? 'mon_pseudo' : site === 'vinted' ? 'vinted.fr/member/123456-pseudo' : tr('aj.lien.exemple')}
              attrs={{ 'data-aj-champ': '', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, enterKeyHint: 'done', name: 'vrm-profil' }}/>
            {mauvaisMode ? <Rangee titre={modePseudo ? "Choisis « Lien du profil » pour ajouter ce lien." : "Choisis « Pseudo » ou colle le lien complet."}/> : montrer ? (s.ok
              ? <Rangee icone={s.id ? <Coche taille={22} joue/> : null} titre={s.id ? `n° ${s.id}` : (s.pseudo || '')} sousTitre={s.id && s.pseudo ? s.pseudo : ''}
                  valeur={<span className="n-br-etiq" data-br-etiq={s.id ? 'fait' : 'neutre'} data-aj-lu={s.id ? 'id' : 'aconfirmer'}>{tr(s.id ? 'aj.trouve' : 'aj.e.aconfirmer')}</span>}/>
              : <Rangee titre={tr('aj.err.' + s.raison)} attrs={{ 'data-aj-erreur': s.raison }}/>) : null}
          </Groupe>
          {fr && <div className="vrm-connect-add"><p>La connexion se fait sur Vinted. Après l’ajout, ouvre le compte dans « Mes comptes » et suis les étapes avec l’extension VRM.</p>
            <a href="https://www.vinted.fr/" target="_blank" rel="noopener noreferrer">Ouvrir Vinted ↗</a></div>}
          <div className="n-aj-pourquoi"><Pourquoi attrs={{ 'data-aj-pourquoi': 'ajout' }}><p>{tr('aj.pourquoi.ajout')}</p></Pourquoi></div>
        </>
      )}
    </Feuille>
  );
}

// ── LA FEUILLE D'UN COMPTE PAS ENCORE CONNECTÉ ─────────────────────────────
export function FeuilleConnecter({ compte, propositions = [], onFermer, onRetirer, onConfirmer, horsOffre = false }) {
  const c = compte;
  const lien = c ? (c.site === 'vinted' && c.id ? `https://www.vinted.fr/member/${encodeURIComponent(c.id)}` : (c.lien || URLS[c.site])) : '';
  return (
    <Feuille ouverte={!!c} onFermer={onFermer} titre={c ? c.nom || NOMS[c.site] : ''} attrs={{ 'data-aj-feuille': 'connecter', 'data-aj-compte': c ? c.cle : '' }}
      pied={c && lien ? <Bouton variante="plein" onClick={() => { try { window.open(lien, '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-aj-ouvrir': c.site }}>{tr('aj.co.ouvrirSite', { site: NOMS[c.site] })}</Bouton> : null}>
      {c ? (
        <>
          <AnimConnecter site={c.site} nom={c.nom}/>
          {c.aConfirmer && propositions.length ? (
            <Groupe titre={tr('aj.co.lequel')} attrs={{ 'data-aj-propositions': String(propositions.length) }}>
              {propositions.map((p) => <Rangee key={p.cle} icone={<LogoSite site={p.site} taille={22} nom={NOMS[p.site]}/>} titre={p.nom || p.id} valeur={tr('aj.co.cestlui')} fin="chevron"
                onClick={() => onConfirmer(c, p)} attrs={{ 'data-aj-proposition': p.cle }}/>)}
            </Groupe>
          ) : null}
          <Groupe>
            <Rangee icone={<span className="n-aj-retirer-icone" aria-hidden="true">–</span>} titre={tr('aj.retirer')} onClick={() => onRetirer(c)} attrs={{ 'data-aj-retirer': c.cle }}/>
          </Groupe>
          <div className="n-aj-pourquoi">
            <Pourquoi attrs={{ 'data-aj-pourquoi': 'connecter' }}>
              <p>{tr('aj.pourquoi.connecter')}</p>
              {c.aConfirmer ? <p>{tr('aj.pourquoi.aconfirmer')}</p> : null}
              {horsOffre ? <p>{tr('aj.pourquoi.horsoffre')}</p> : null}
              <p>{tr('aj.pourquoi.retirer')}</p>
            </Pourquoi>
          </div>
        </>
      ) : null}
    </Feuille>
  );
}

// L'étiquette d'une rangée (un mot ; vert = connecté, le reste neutre ; « Hors offre » à côté, sans couleur).
export function EtiquetteAjout({ statut, aConfirmer = false }) {
  const k = statut === 'attente' && aConfirmer ? 'aconfirmer' : statut;
  return <span className="n-br-etiq" data-br-etiq={statut === 'connecte' ? 'fait' : 'neutre'} data-aj-etiq={k}>{tr('aj.e.' + k)}</span>;
}
