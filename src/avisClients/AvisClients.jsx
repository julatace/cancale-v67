// ════════════════════════════════════════════════════════════════════════════
//  LES AVIS DE VRAIS CLIENTS — ce qui se dessine (1er déc. 2026, lot avis-clients)
//  La règle (quand demander, une seule fois, l'accord, le choix de Julien, l'isolement) : api/_lib/avis-clients.js.
//    · QuestionAvis    la carte d'Aujourd'hui : « Tu recommanderais VRM ? » 0–10, un champ facultatif, la case de l'accord
//                      (et le prénom), « Envoyer » ; « Plus tard » une fois, sinon « Non merci ». Rien ne s'affiche tant
//                      que le serveur n'a pas dit « demander » (pas su ⇒ rien).
//    · MonAvis         Paramètres → Aide : son avis, « Ne plus afficher mon prénom », « Supprimer mon avis ».
//    · AvisProprio     Paramètres → Aide (propriétaire seul) : tous les avis, « Afficher sur l'accueil » (seulement avec
//                      l'accord du client) — le serveur refuse tout autre compte.
//  Aucune écriture ici hors de SES gestes ; jamais l'identifiant d'un client à l'écran.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton, BoutonIcone, Glyphe, Interrupteur } from '../natif/index.js';
import './avis-clients.css';
import { liensAvisPublics, proposerAvisPublic } from './avisPublics.js';   // (24 déc., prop. 92) l’avis public après la réponse, quelle que soit la note (Julien : « Tous les clients »)

const NOTES = Array.from({ length: 11 }, (_, i) => i);
async function appel(enTete, methode, corps, query = '') {
  try {
    const r = await fetch('/api/compte?mode=avis' + query, { method: methode, cache: 'no-store', headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(enTete ? enTete() : {}) }, body: corps ? JSON.stringify(corps) : undefined });
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? { http: r.status, ...j } : { http: r.status, ok: false };
  } catch (_) { return { http: 0, ok: false }; }
}
// Une lecture par ouverture de l'app (la question et « Mon avis » la partagent).
let memo = null;
export function lireAvis(enTete) { if (!memo) memo = appel(enTete, 'GET').then((j) => { if (!j || !j.ok) memo = null; return j && j.ok ? j : null; }); return memo; }
export const oublierAvis = () => { memo = null; };

// ── LA QUESTION (Aujourd'hui) ───────────────────────────────────────────────
export function QuestionAvis({ enTete, prenomConnu = '', toast = null }) {
  useLangue();
  const [etat, setEtat] = React.useState(undefined);
  const [note, setNote] = React.useState(null);
  const [texte, setTexte] = React.useState('');
  const [accord, setAccord] = React.useState(false);
  const [prenom, setPrenom] = React.useState(String(prenomConnu || '').trim().slice(0, 24));
  const [envoi, setEnvoi] = React.useState(false);
  const [merci, setMerci] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { let vivant = true; lireAvis(enTete).then((j) => { if (vivant) setEtat(j); }); return () => { vivant = false; }; }, [enTete]);
  // (24 déc., prop. 92) Après une bonne note, et seulement si Julien a posé ses liens : proposer l'avis public (Google,
  // Trustpilot). Le merci reste alors affiché jusqu'au toucher « Plus tard » ou à un lien (pas de fermeture à 3,5 s).
  const liensPublics = React.useMemo(() => liensAvisPublics(), []);
  const avecPublic = merci && proposerAvisPublic(note, liensPublics);
  React.useEffect(() => { if (!merci || avecPublic) return undefined; const t = setTimeout(() => setEtat(null), 3500); return () => clearTimeout(t); }, [merci, avecPublic]);
  if (avecPublic) return (
    <Groupe titre={tr('avis.public.titre')} attrs={{ 'data-avis-question': 'public' }}
      action={<BoutonIcone libelle={tr('avis.public.fermer')} icone={<Glyphe nom="close" taille={16}/>} onClick={() => { setMerci(false); setEtat(null); }} attrs={{ 'data-avis-public-fermer': '' }}/>}>
      {liensPublics.map((l) => (
        <Rangee key={l.id} titre={tr('avis.public.' + l.id)} fin="chevron"
          onClick={() => { try { window.open(l.url, '_blank', 'noopener,noreferrer'); } catch (_) {} setMerci(false); setEtat(null); }}
          attrs={{ 'data-avis-public': l.id }}/>
      ))}
    </Groupe>
  );
  if (merci) return <Groupe attrs={{ 'data-avis-question': 'merci' }}><Rangee icone={<span className="vrm-avis-merci" aria-hidden="true"><Glyphe nom="check" taille={20}/></span>} titre={tr('avis.merci')} attrs={{ role: 'status' }}/></Groupe>;
  if (!etat || etat.demander !== true) return null;
  const poster = async (corps) => {
    setEnvoi(true); setMsg('');
    const j = await appel(enTete, 'POST', corps);
    setEnvoi(false);
    if (j && j.ok) { oublierAvis(); return true; }
    setMsg(tr(j && j.raison === 'note' ? 'avis.erreur.note' : 'avis.erreur.envoi'));
    return false;
  };
  const envoyer = async () => { if (note == null) return; if (await poster({ action: 'repondre', note, texte, accordPrenom: accord, prenom: accord ? prenom : '' })) setMerci(true); };
  const plusTard = async () => { if (await poster({ action: etat.plusTardPossible ? 'plus-tard' : 'non-merci' })) { setEtat(null); if (toast) toast(tr(etat.plusTardPossible ? 'avis.plusTard.fait' : 'avis.nonMerci.fait')); } };
  const prenomOk = !accord || /^[\p{L}\p{M}][\p{L}\p{M} '’-]{1,23}$/u.test(prenom.trim());
  return (
    <Groupe titre={tr('avis.titre')} attrs={{ 'data-avis-question': note == null ? 'note' : 'details', 'data-avis-plus-tard': etat.plusTardPossible ? '1' : '0' }}
      action={<BoutonIcone libelle={tr(etat.plusTardPossible ? 'avis.plusTard' : 'avis.nonMerci')} icone={<Glyphe nom="close" taille={16}/>} onClick={plusTard} attrs={{ 'data-avis-fermer': '' }}/>}>
      <div className="vrm-avis">
        <p className="vrm-avis-question" id="vrm-avis-q">{tr('avis.question')}</p>
        <div className="vrm-avis-notes" role="radiogroup" aria-labelledby="vrm-avis-q" data-avis-notes="">
          {NOTES.map((n) => (
            <button key={n} type="button" role="radio" aria-checked={note === n ? 'true' : 'false'} className="vrm-avis-note" data-avis-note={n} data-choisie={note === n ? '1' : undefined} onClick={() => setNote(n)}>{n}</button>
          ))}
        </div>
        <div className="vrm-avis-bornes" aria-hidden="true"><span>{tr('avis.borne.0')}</span><span>{tr('avis.borne.10')}</span></div>
        {note != null ? (
          <div className="vrm-avis-details">
            <label className="vrm-avis-champ"><span className="vrm-avis-lib">{tr('avis.texte.lib')}</span>
              <textarea value={texte} maxLength={600} rows={3} placeholder={tr('avis.texte.placeholder')} onChange={(e) => setTexte(e.target.value)} data-avis-texte=""/></label>
            <Rangee titre={tr('avis.accord')} fin={<Interrupteur actif={accord} onChange={setAccord} libelle={tr('avis.accord')} attrs={{ 'data-avis-accord': accord ? '1' : '0' }}/>}/>
            {accord ? <label className="vrm-avis-champ"><span className="vrm-avis-lib">{tr('avis.prenom.lib')}</span>
              <input type="text" value={prenom} maxLength={24} autoComplete="given-name" onChange={(e) => setPrenom(e.target.value)} data-avis-prenom="" aria-invalid={prenomOk ? undefined : 'true'}/></label> : null}
            {msg ? <p className="vrm-avis-msg" role="alert">{msg}</p> : null}
            <Bouton variante="teinte" large chargement={envoi} indisponible={!prenomOk} raison={prenomOk ? '' : tr('avis.prenom.invalide')} icone={<Glyphe nom="check" taille={16}/>} onClick={envoyer} attrs={{ 'data-avis-envoyer': '' }}>{tr('avis.envoyer')}</Bouton>
          </div>
        ) : null}
      </div>
    </Groupe>
  );
}

// ── MON AVIS (Paramètres → Aide) ────────────────────────────────────────────
export function MonAvis({ enTete, toast = null }) {
  useLangue();
  const [j, setJ] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; lireAvis(enTete).then((x) => { if (vivant) setJ(x); }); return () => { vivant = false; }; }, [enTete]);
  if (j === undefined) return <p className="vrm-avis-vide">{tr('avis.lecture')}</p>;
  if (j === null) return <p className="vrm-avis-vide">{tr('avis.pasSu')}</p>;
  const m = j.mien;
  if (!m) return <p className="vrm-avis-vide" data-mon-avis="aucun">{tr('avis.mien.aucun')}</p>;
  const agir = async (action) => {
    const r = await appel(enTete, 'POST', { action });
    if (r && r.ok) { oublierAvis(); const x = await lireAvis(enTete); setJ(x); if (toast) toast(tr(action === 'supprimer' ? 'avis.mien.supprime' : 'avis.mien.retire')); }
    else if (toast) toast(tr('avis.erreur.envoi'));
  };
  return (
    <Groupe attrs={{ 'data-mon-avis': String(m.note), 'data-mon-avis-accord': m.accordPrenom ? '1' : '0' }}>
      <Rangee titre={tr('avis.mien.note', { n: m.note })} sousTitre={m.texte || tr('avis.mien.sansTexte')}/>
      <Rangee titre={m.accordPrenom ? tr('avis.mien.accordOui', { prenom: m.prenom || '' }) : tr('avis.mien.accordNon')}/>
      {m.accordPrenom ? <Rangee titre={tr('avis.mien.retirer')} fin="chevron" onClick={() => agir('retirer-accord')} attrs={{ 'data-mon-avis-retirer': '' }}/> : null}
      <Rangee titre={tr('avis.mien.supprimer')} fin="chevron" onClick={() => agir('supprimer')} attrs={{ 'data-mon-avis-supprimer': '' }}/>
    </Groupe>
  );
}

// ── LES AVIS (propriétaire) ─────────────────────────────────────────────────
export function AvisProprio({ enTete, toast = null }) {
  useLangue();
  const [l, setL] = React.useState(undefined);
  const lire = React.useCallback(async () => { const j = await appel(enTete, 'GET', null, '&vue=tous'); setL(j && j.ok && Array.isArray(j.avis) ? j.avis : null); }, [enTete]);
  React.useEffect(() => { lire(); }, [lire]);
  if (l === undefined) return <p className="vrm-avis-vide">{tr('avis.lecture')}</p>;
  if (l === null) return <p className="vrm-avis-vide" data-avis-proprio="pas-su">{tr('avis.pasSu')}</p>;
  if (!l.length) return <p className="vrm-avis-vide" data-avis-proprio="0">{tr('avis.proprio.aucun')}</p>;
  const notes = l.map((a) => a.note);
  const promoteurs = notes.filter((n) => n >= 9).length, detracteurs = notes.filter((n) => n <= 6).length;
  const nps = Math.round(((promoteurs - detracteurs) / notes.length) * 100);
  const basculer = async (a) => {
    const r = await appel(enTete, 'POST', { action: 'publier', owner: a.id, publier: !a.choisi });
    if (r && r.ok) setL((x) => x.map((y) => (y.id === a.id ? { ...y, choisi: r.choisi } : y)));
    else if (toast) toast(tr(r && r.raison === 'sans-accord' ? 'avis.proprio.sansAccord' : 'avis.erreur.envoi'));
  };
  return (
    <div className="vrm-avis-proprio" data-avis-proprio={l.length} data-avis-nps={nps}>
      <Groupe titre={tr('avis.proprio.resume', { n: l.length, nps })}>
        {l.map((a, i) => (
          <Rangee key={a.id} icone={<span className="vrm-avis-pastille" aria-hidden="true">{a.note}</span>}
            titre={a.accord && a.prenom ? a.prenom : tr('avis.proprio.client', { n: i + 1 })}
            sousTitre={(a.texte || tr('avis.mien.sansTexte')) + (a.at ? ' · ' + dateLoc(a.at, { day: 'numeric', month: 'short' }) : '')}
            fin={a.accord ? <Interrupteur actif={!!a.choisi} onChange={() => basculer(a)} libelle={tr('avis.proprio.afficher')} attrs={{ 'data-avis-choisi': a.choisi ? '1' : '0' }}/> : <span className="vrm-avis-sans-accord">{tr('avis.proprio.sansAccordCourt')}</span>}
            attrs={{ 'data-avis-ligne': String(i + 1), 'data-avis-accord': a.accord ? '1' : '0' }}/>
        ))}
      </Groupe>
    </div>
  );
}
