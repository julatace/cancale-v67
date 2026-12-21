// ═══════════════════════════════════════════════════════════════════════════
// « SIGNALER UN PROBLÈME » — le bouton, la feuille, et la liste du propriétaire
// (6 nov., décision de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Un bouton, une feuille : il écrit ce qui ne va pas, il VOIT exactement ce qui
// part (l'aperçu est l'objet envoyé, calculé par la MÊME règle que le serveur :
// `normaliserSignalement`, api/_lib/signalement.js), il envoie. « Envoyé » ne
// se dit que sur la confirmation du serveur (l'id rangé) ; tout le reste dit
// « Pas envoyé » avec la raison, et le texte reste dans le champ.
//
// RÉUTILISABLE (les garde-fous par écran de la branche v36-filets) :
//   <SignalerProbleme ecran="annonces" contexte={() => ({…})} entetes={…} Feuille={SheetShell}/>
// App.jsx en pose un relais (`SignalerProbleme`) qui fournit le contexte réel :
// écran ouvert, version de l'app, version de l'extension, navigateur, taille
// d'écran, 5 derniers plantages de cet appareil (src/plantages.js).
//
// `SignalementsRecus` : la liste, pour le PROPRIÉTAIRE de l'installation seul
// (le serveur refuse tout autre compte : 403), avec « Traité ».
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { SheetShell as SheetShellBase } from './SheetShell.jsx';
import { BoutonBase, SegmenteBase } from './Bouton.jsx';
import { normaliserSignalement, lignesApercu, posterSignalement, phraseRefus, TEXTE_MAX, etatDe } from '../../api/_lib/signalement.js';
import { contactEmail } from '../contact.js';
import { nomEcranLisible } from '../App.jsx';
import { tr, date as dateI18n, localeCourante } from '../i18n/index.js';   // (15 nov.) « Reçu · on te répond ici », la réponse
import { captureEcran } from '../signalementCapture.js';   // (21 déc., emails-signaler) la vraie capture, prise dans SON navigateur   // (15 nov.) « Reçu · on te répond ici », la réponse

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45 },
  carte: { background: 'var(--vrm-surface)', border: '1px solid var(--vrm-line)', borderRadius: 12 },
};

// Le contexte de l'appareil, lu À L'OUVERTURE (jamais une donnée de vendeur).
const contexteVide = () => ({ ecran: '', ecranAvant: '', version: '', extension: null, navigateur: 'inconnu', ecranTaille: null, plantages: [], lectures: [], plan: null, offre: null, extEtat: null });
// (21 déc.) L'aperçu JSON ne recopie pas l'image (400 Ko de base64 illisibles) : il dit sa taille.
const sansImage = (a) => (a && a.capture ? { ...a, capture: tr('sgc.imageJointe', { ko: Math.round(a.capture.length * 0.75 / 1024) }) } : a);
// (21 déc.) Les nouvelles lignes de l'aperçu, en mots de SA langue (les valeurs restent des mots fermés).
const LIGNES_TR = { 'Offre': ['sgc.offre', 'sgc.o.'], 'État de l’extension': ['sgc.extEtat', 'sgc.e.'] };

// (8 nov.) LA CAPTURE SCHÉMATIQUE (src/signalementContexte.js) : des rectangles,
// à leur place, sans un mot ni une image. Ce que la personne voit ici est ce qui part.
const DESSIN = [
  { fill: 'var(--vrm-fill, rgba(118,118,128,.12))' },                                         // bloc
  { fill: 'var(--vrm-muted)', opacity: 0.38, barre: true },                                    // texte
  { fill: 'var(--vrm-accent-soft, rgba(22, 24, 29,.12))', stroke: 'var(--vrm-accent)', sw: 1 }, // bouton
  { fill: 'var(--vrm-surface)', stroke: 'var(--vrm-muted)', sw: 1 },                           // champ
  { fill: 'var(--vrm-muted)', opacity: 0.22 },                                                 // image
  { fill: 'var(--vrm-ink)', opacity: 0.82 },                                                   // masqué
];
export function PlanEcran({ plan, hauteurMax = 240 }) {
  if (!plan || !Array.isArray(plan.b) || !plan.b.length) return null;
  const ratio = plan.l / plan.h;
  return (
    <figure className="vrm-plan-ecran" data-plan-ecran={plan.b.length} style={{ margin: '12px 0 0' }}>
      <svg viewBox={`0 0 ${plan.l} ${plan.h}`} role="img" aria-label={`Schéma de ton écran : ${plan.b.length} blocs, sans texte ni image`}
        style={{ display: 'block', width: '100%', maxWidth: Math.round(hauteurMax * ratio), maxHeight: hauteurMax, margin: '0 auto', background: 'var(--vrm-bg, var(--vrm-surface))', border: '1px solid var(--vrm-line)', borderRadius: 12 }}
        preserveAspectRatio="xMidYMin meet">
        {plan.b.map(([x, y, w, h, k], i) => {
          const d = DESSIN[k] || DESSIN[0];
          if (d.barre) { const hh = Math.max(2, Math.min(h * 0.62, 14)); return <rect key={i} x={x} y={y + (h - hh) / 2} width={w} height={hh} rx={hh / 2} fill={d.fill} opacity={d.opacity}/>; }
          return <rect key={i} x={x} y={y} width={w} height={h} rx={Math.min(10, h / 4, w / 4)} fill={d.fill} opacity={d.opacity} stroke={d.stroke} strokeWidth={d.sw} vectorEffect="non-scaling-stroke"/>;
        })}
      </svg>
      <figcaption style={{ ...S.muet, fontSize: 12, textAlign: 'center', marginTop: 6 }}>Schéma de ton écran : ni texte, ni image. Foncé = masqué.</figcaption>
    </figure>
  );
}
const heureCourte = (iso) => { try { return new Date(iso).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (_) { return ''; } };
const echec = (x) => !(x.s >= 200 && x.s < 400);
// Les requêtes et les erreurs, dépliables (même forme dans l'aperçu et chez le propriétaire).
export function DetailsTechniques({ s }) {
  if (!s) return null;
  const sum = { fontSize: 15, color: 'var(--vrm-ink)', minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' };
  return (
    <>
      {s.lectures && s.lectures.length > 0 && (
        <details style={{ marginTop: 10 }} data-apercu-lectures={s.lectures.length}>
          <summary style={sum}>Voir les {s.lectures.length} dernières requêtes</summary>
          <ul style={{ margin: '4px 0 0', padding: '0 0 0 18px', ...S.muet, fontVariantNumeric: 'tabular-nums' }}>
            {s.lectures.map((x, i) => <li key={i} style={{ margin: '3px 0', overflowWrap: 'anywhere', color: echec(x) ? 'var(--vrm-warn)' : undefined }}>{x.m} {x.quoi} · {x.s ? x.s : 'pas de réponse'}{x.ms != null ? ` · ${x.ms}\u00a0ms` : ''}{x.at ? ` · ${heureCourte(x.at)}` : ''}</li>)}
          </ul>
        </details>
      )}
      {s.plantages && s.plantages.length > 0 && (
        <details style={{ marginTop: 4 }} data-apercu-plantages={s.plantages.length}>
          <summary style={sum}>Voir les {s.plantages.length} erreur{s.plantages.length > 1 ? 's' : ''}</summary>
          <ul style={{ margin: '4px 0 0', padding: '0 0 0 18px', ...S.muet }}>
            {s.plantages.map((p, i) => <li key={i} style={{ margin: '4px 0', overflowWrap: 'anywhere' }}>{p.message}{p.ecran ? ` · ${p.ecran}` : ''}{p.at ? ` · ${new Date(p.at).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</li>)}
          </ul>
        </details>
      )}
    </>
  );
}

export function SignalerProblemeFeuille({ onClose, contexte, entetes, masque, Feuille = SheetShellBase, Bouton = BoutonBase, envoyer = posterSignalement, z = 10500, capturer = captureEcran }) {
  const ctx = React.useMemo(() => { try { return { ...contexteVide(), ...(contexte ? contexte() : {}) }; } catch (_) { return contexteVide(); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const [texte, setTexte] = React.useState('');
  // (12 nov., « J'ai un problème ») Une réponse par e-mail : seulement s'il le coche.
  const [repondreA, setRepondreA] = React.useState(false);
  const contact = contactEmail();
  const [etat, setEtat] = React.useState({ phase: 'ecrire' });      // ecrire · envoi · envoye · refus
  // (21 déc., emails-signaler) LA CAPTURE RÉELLE, SEULEMENT SI ELLE LA DEMANDE. Règle du 8 nov. (« jamais de données
  // personnelles ») : par défaut la case est DÉCOCHÉE et c'est le plan schématique (des blocs, ni texte ni image) qui part,
  // comme avant. Cochée : la capture est prise À CE MOMENT (jamais avant), montrée, et ne part qu'ainsi, vue.
  // undefined = pas encore prise (ou en cours) · null = pas prise · image (data URL).
  const [capture, setCapture] = React.useState(undefined);
  const [joindre, setJoindre] = React.useState(false);
  const captureDemandee = React.useRef(false), feuilleOuverte = React.useRef(true);
  React.useEffect(() => () => { feuilleOuverte.current = false; }, []);
  React.useEffect(() => {
    if (!joindre || captureDemandee.current) return;
    captureDemandee.current = true;
    Promise.resolve().then(() => capturer()).then((u) => { if (feuilleOuverte.current) setCapture(u || null); }, () => { if (feuilleOuverte.current) setCapture(null); });
  }, [joindre]);   // eslint-disable-line react-hooks/exhaustive-deps
  const opts = masque ? { masque } : {};
  const ctxEnvoi = { ...ctx, capture: joindre && capture ? capture : null };
  const apercu = normaliserSignalement({ ...ctxEnvoi, texte }, opts);
  const pret = !!apercu;
  const vivant = React.useRef(true);
  React.useEffect(() => () => { vivant.current = false; }, []);
  const envoi = async () => {
    if (!apercu || etat.phase === 'envoi') return;
    setEtat({ phase: 'envoi' });
    let r;
    try { r = await envoyer(apercu, { entetes: entetes ? entetes() : {}, repondreA }); } catch (_) { r = { envoye: false, raison: 'reseau' }; }
    if (!vivant.current) return;
    if (r && r.envoye === true) setEtat({ phase: 'envoye', id: r.id, copie: r.copie === true });
    else setEtat({ phase: 'refus', phrase: phraseRefus(r) });
  };
  // Sans texte, l'aperçu montre déjà le reste (le message est dit « à écrire »).
  const montre = apercu || normaliserSignalement({ ...ctxEnvoi, texte: 'à écrire' }, opts);
  const lignes = lignesApercu(montre);
  return (
    <Feuille onClose={onClose} titre={tr('reglages.signaler.lib')} z={z} data-feuille-signaler="" maxWidth={560}>
      {etat.phase === 'envoye' ? (
        <div data-signalement-etat="envoye" role="status">
          <p style={{ fontSize: 17, fontWeight: 600, margin: '4px 0 6px', color: 'var(--vrm-ink)' }}>Envoyé. Merci.</p>
          <p style={{ ...S.muet, margin: '0 0 6px' }}>Signalement reçu, avec l’écran, la version et les plantages.{repondreA ? ' Réponse par e-mail.' : ''}</p>
          {etat.copie ? <p data-signalement-copie="" style={{ ...S.muet, margin: '0 0 6px' }}>{tr('sgc.copie')}</p> : null}
          <p data-signalement-recu="" style={{ fontSize: 15, fontWeight: 600, margin: '0 0 16px', color: 'var(--vrm-ink)' }}>{tr('sg.suivi.recu')} — {tr('sg.suivi.titre')}</p>
          <Bouton variante="primaire" plein onClick={onClose}>Fermer</Bouton>
        </div>
      ) : (
        <div data-signalement-etat={etat.phase}>
          <label htmlFor="vrm-signaler-texte" style={{ display: 'block', fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', margin: '0 0 8px' }}>Qu’est-ce qui ne va pas ?</label>
          <textarea id="vrm-signaler-texte" data-signaler-texte="" value={texte} maxLength={TEXTE_MAX} rows={4}
            placeholder={tr('td.exEcranColisReste')}
            onChange={(e) => { setTexte(e.target.value); if (etat.phase === 'refus') setEtat({ phase: 'ecrire' }); }}
            style={{ width: '100%', boxSizing: 'border-box', minHeight: 112, resize: 'vertical', fontSize: 17, lineHeight: 1.4, padding: '12px 14px', borderRadius: 12, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', fontFamily: 'inherit', outline: 'none' }}/>
          <p style={{ ...S.muet, margin: '6px 2px 12px' }}>Ni mot de passe ni code. Montants, e-mails, pseudos et longs numéros sont masqués.</p>
          <label data-signaler-repondre={repondreA ? 'oui' : 'non'} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, margin: '0 0 12px', fontSize: 15, color: 'var(--vrm-ink)', cursor: 'pointer' }}>
            <input type="checkbox" checked={repondreA} onChange={(e) => setRepondreA(e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--vrm-accent)', flex: '0 0 auto' }}/>
            <span>Réponds-moi par e-mail</span>
          </label>

          <section data-signaler-apercu="" aria-label={tr('td.quiPartAvecMessage')}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--vrm-muted)', margin: '0 0 8px' }}>Ce qui part, exactement</h3>
            <dl style={{ ...S.carte, margin: 0, padding: '4px 14px' }}>
              {lignes.map(([k, v], i) => (
                <div key={k} data-apercu-ligne={k} style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'baseline', padding: '9px 0', borderTop: i ? '1px solid var(--vrm-line)' : 0 }}>
                  <dt style={{ fontSize: 13, color: 'var(--vrm-muted)', flex: '0 0 auto' }}>{LIGNES_TR[k] ? tr(LIGNES_TR[k][0]) : k}</dt>
                  <dd style={{ margin: 0, fontSize: 15, color: 'var(--vrm-ink)', textAlign: 'right', minWidth: 0, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', fontVariantNumeric: 'tabular-nums' }}>{k === 'Ton message' && !apercu ? <span style={{ color: 'var(--vrm-muted)' }}>(à écrire)</span> : /^Écran/.test(k) ? <span data-apercu-ecran={v}>{nomEcranLisible(v)}</span> : LIGNES_TR[k] && v !== '—' ? <span data-apercu-mot={v}>{tr(LIGNES_TR[k][1] + v)}</span> : v}</dd>
                </div>
              ))}
            </dl>
            <div data-signaler-capture={!joindre ? 'non-jointe' : capture === undefined ? 'encours' : capture ? 'jointe' : 'pas-prise'} style={{ marginTop: 12 }}>
              <label data-signaler-joindre={joindre ? 'oui' : 'non'} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15, color: 'var(--vrm-ink)', cursor: 'pointer' }}>
                <input type="checkbox" checked={joindre} onChange={(e) => setJoindre(e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--vrm-accent)', flex: '0 0 auto' }}/>
                <span>{tr('sgc.capture')}</span>
              </label>
              {!joindre ? null
                : capture === undefined ? <p style={{ ...S.muet, margin: 0 }} aria-live="polite">{tr('sgc.captureEnCours')}</p>
                : capture === null ? <p style={{ ...S.muet, margin: 0 }}>{tr('sgc.capturePasPrise')}</p>
                : <figure style={{ margin: '4px 0 0' }}>
                    <img src={capture} alt={tr('sgc.captureAlt')} data-signaler-image="" style={{ display: 'block', maxWidth: '100%', maxHeight: 260, margin: '0 auto', borderRadius: 10, border: '1px solid var(--vrm-line)' }}/>
                    <figcaption style={{ ...S.muet, fontSize: 12, textAlign: 'center', marginTop: 6 }}>{tr('sgc.captureNote')}</figcaption>
                  </figure>}
            </div>
            {!(joindre && capture) ? <PlanEcran plan={montre && montre.plan}/> : null}
            <DetailsTechniques s={montre}/>
            {apercu && (
              <details style={{ marginTop: 4 }}>
                <summary style={{ fontSize: 15, color: 'var(--vrm-ink)', minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>Le texte exact envoyé</summary>
                <pre data-apercu-json="" style={{ ...S.carte, margin: '4px 0 0', padding: 12, fontSize: 12, lineHeight: 1.45, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: 'var(--vrm-ink)', fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace' }}>{JSON.stringify(sansImage(apercu), null, 2)}</pre>
              </details>
            )}
            {apercu && apercu.capture ? <p style={{ ...S.muet, margin: '10px 2px 0' }} data-signaler-ajouts-capture="">{tr('sgc.ajoutsCapture')}</p> : null}
            <p style={{ ...S.muet, margin: '10px 2px 0' }} data-signaler-ajouts={repondreA ? 'email' : 'id'}>{(repondreA
              ? 'S’y ajoutent l’identifiant de ton compte VRM, l’heure, et ton e-mail de connexion pour te répondre. Rien d’autre : ni ventes, ni pseudos, ni montant, ni le contenu de l’écran.'
              : 'S’y ajoutent l’identifiant de ton compte VRM (pour savoir à qui répondre) et l’heure. Rien d’autre : ni ventes, ni pseudos, ni adresse e-mail, ni montant, ni le contenu de l’écran.').replace(apercu && apercu.capture ? ', ni le contenu de l’écran' : '\u0000', '')}</p>
          </section>
          {contact ? <p style={{ ...S.muet, margin: '12px 2px 0' }} data-signaler-contact="">Ou écris à <a href={'mailto:' + contact} style={{ color: 'var(--d-accent-texte)' }}>{contact}</a>.</p> : null}

          {etat.phase === 'refus' && <p role="alert" data-signalement-refus="" style={{ margin: '14px 0 0', padding: '10px 12px', borderRadius: 12, background: 'var(--vrm-warn-soft)', color: 'var(--vrm-ink)', fontSize: 15, lineHeight: 1.4 }}><b style={{ color: 'var(--vrm-warn)' }}>Pas envoyé.</b> {(() => { const r = etat.phrase.replace(/^Pas envoyé : /, ''); return r.charAt(0).toUpperCase() + r.slice(1); })()}</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <Bouton variante="discret" onClick={onClose} style={{ flex: 1 }}>Annuler</Bouton>
            <Bouton variante="primaire" onClick={envoi} occupe={etat.phase === 'envoi'} disabled={!pret} data-signaler-envoyer="" style={{ flex: 2 }}
              title={pret ? undefined : 'Écris d’abord ce qui ne va pas'}>
              {etat.phase === 'envoi' ? 'Envoi…' : 'Envoyer'}
            </Bouton>
          </div>
        </div>
      )}
    </Feuille>
  );
}

// Le bouton qui ouvre la feuille.
export function SignalerProbleme({ libelle = 'Signaler un problème', variante = 'secondaire', taille, icone, Bouton = BoutonBase, className, ...feuille }) {
  const [ouvert, setOuvert] = React.useState(false);
  return (
    <>
      <Bouton variante={variante} taille={taille} icone={icone} className={className} onClick={() => setOuvert(true)} data-signaler-ouvrir="">{libelle}</Bouton>
      {ouvert && <SignalerProblemeFeuille {...feuille} Bouton={Bouton} onClose={() => setOuvert(false)}/>}
    </>
  );
}

// ── LA LISTE DU PROPRIÉTAIRE ────────────────────────────────────────────────
// Trois états (§5) : undefined en cours · null pas su (avec la raison) · liste.
const dateCourte = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
export function SignalementsRecus({ entetes, Bouton = BoutonBase, fetcher = (typeof fetch === 'function' ? fetch : null), PanneEl = null }) {
  const [liste, setListe] = React.useState(undefined);
  const [raison, setRaison] = React.useState('');
  const [vue, setVue] = React.useState('atraiter');
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const lireListe = React.useCallback(async () => {
    setListe(undefined);
    try {
      const r = await fetcher('/api/compte?mode=signalement', { headers: entetes ? entetes() : {} });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true && Array.isArray(j.signalements)) { setListe(j.signalements); return; }
      setRaison(r.status === 403 ? 'Réservé au propriétaire de l’installation.' : 'Le serveur n’a pas rendu la liste.');
    } catch (_) { setRaison('Pas de connexion.'); }
    setListe(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lireListe(); }, [lireListe]);
  // (16 nov., satisfaction-clients) Reçu · en cours · corrigé (+ un mot) : le serveur range l'état et, au passage à
  // « corrigé », prévient celui qui l'a envoyé (api/_lib/signalement.js, `changerEtatSignalement`).
  const changer = async (s, etat, mot = '') => {
    setOccupe(s.id); setMsg('');
    try {
      const r = await fetcher('/api/compte?mode=signalement', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entetes ? entetes() : {}) }, body: JSON.stringify({ action: 'etat', id: s.id, etat, mot }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setListe((l) => (Array.isArray(l) ? l.map((x) => (x.id === s.id ? { ...x, etat: j.etat, etatLe: j.etatLe, mot: j.mot, traite: j.etat === 'corrige' } : x)) : l)); setOccupe(''); return true; }
      setMsg(tr('sg.etat.pasEnregistre'));
    } catch (_) { setMsg(tr('sg.etat.pasEnregistre')); }
    setOccupe('');
    return false;
  };
  // (8 nov.) Le détail d'UN signalement (capture schématique, erreurs, requêtes) :
  // lu à la demande — la liste ne porte que ses nombres (§4.4).
  const [detail, setDetail] = React.useState({});
  const ouvrirDetail = async (s) => {
    setDetail((d) => ({ ...d, [s.id]: 'lecture' }));
    try {
      const r = await fetcher('/api/compte?mode=signalement&id=' + encodeURIComponent(s.id), { headers: entetes ? entetes() : {} });
      const j = await r.json().catch(() => null);
      setDetail((d) => ({ ...d, [s.id]: r.ok && j && j.ok === true && j.signalement ? j.signalement : 'ko' }));
    } catch (_) { setDetail((d) => ({ ...d, [s.id]: 'ko' })); }
  };
  if (liste === undefined) return <p style={S.muet} data-signalements="lecture">Lecture des signalements…</p>;
  if (liste === null) return PanneEl ? <PanneEl quoi="Les signalements" raison={raison} onReessayer={lireListe}/> : <p style={S.muet} data-signalements="pas-su">Les signalements : pas su pour l’instant. {raison} <button type="button" className="vrm-lien-action" onClick={lireListe}>Réessayer</button></p>;
  const aTraiter = liste.filter((s) => etatDe(s) !== 'corrige');
  const montres = vue === 'atraiter' ? aTraiter : liste;
  return (
    <div data-signalements={liste.length} data-signalements-a-traiter={aTraiter.length}>
      <SegmenteBase label={tr('adm3.commu.signalements')} value={vue} onChange={setVue} style={{ marginBottom: 12 }}
        options={[{ v: 'atraiter', l: 'À traiter', n: aTraiter.length || null }, { v: 'tous', l: 'Tous', n: liste.length || null }]}/>
      {msg && <p role="alert" style={{ ...S.muet, color: 'var(--vrm-warn)' }}>{msg}</p>}
      {montres.length === 0 ? <p style={S.muet}>{vue === 'atraiter' ? 'Rien à traiter.' : 'Aucun signalement reçu.'}</p> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
          {montres.map((s) => (
            <li key={s.id} data-signalement={s.id} data-signalement-traite={etatDe(s) === 'corrige' ? '1' : '0'} data-signalement-etat={etatDe(s)} style={{ ...S.carte, padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                <b style={{ fontSize: 15, color: 'var(--vrm-ink)' }}>{s.ecran || 'écran inconnu'}{s.ecranAvant ? <span style={{ fontWeight: 400, color: 'var(--vrm-muted)' }}> · avant : {s.ecranAvant}</span> : null}</b>
                <span style={{ ...S.muet, flex: '0 0 auto' }}>{dateCourte(s.at)}</span>
              </div>
              <p style={{ margin: '6px 0 8px', fontSize: 15, lineHeight: 1.45, color: 'var(--vrm-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{s.texte}</p>
              <p style={{ ...S.muet, margin: 0 }}>
                App {s.version || '—'} · extension {s.extension || 'pas connue'} · {s.navigateur} · {s.ecranTaille ? `${s.ecranTaille.largeur} × ${s.ecranTaille.hauteur}` : 'taille —'} · compte {s.de ? s.de.slice(0, 8) : '—'}
              </p>
              {s.resume ? <p style={{ ...S.muet, margin: '2px 0 0' }} data-signalement-resume="">{[s.resume.gardeFou ? 'écran tombé' : '', `${s.resume.plantages} erreur${s.resume.plantages > 1 ? 's' : ''}`, `${s.resume.lectures} requête${s.resume.lectures > 1 ? 's' : ''}${s.resume.echecs ? ` dont ${s.resume.echecs} en échec` : ''}`, s.resume.plan ? 'schéma de l’écran' : 'sans schéma'].filter(Boolean).join(' · ')}</p> : null}
              {detail[s.id] && typeof detail[s.id] === 'object' ? <div data-signalement-detail={s.id}>{detail[s.id].capture ? <img src={detail[s.id].capture} alt={tr('sgc.captureAlt')} data-signalement-image={s.id} style={{ display: 'block', maxWidth: '100%', maxHeight: 360, marginTop: 10, borderRadius: 10, border: '1px solid var(--vrm-line)' }}/> : <PlanEcran plan={detail[s.id].plan}/>}<DetailsTechniques s={detail[s.id]}/></div> : null}
              {detail[s.id] === 'ko' ? <p role="alert" style={{ ...S.muet, color: 'var(--vrm-warn)' }}>Le détail n’a pas pu être lu. Réessaie.</p> : null}
              <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {!detail[s.id] || detail[s.id] === 'ko' ? <Bouton variante="discret" taille="petit" onClick={() => ouvrirDetail(s)} data-signalement-ouvrir={s.id}>Voir le détail</Bouton> : null}
                <RepondreSignalement s={s} entetes={entetes} fetcher={fetcher} Bouton={Bouton} onRepondu={(rep, le) => setListe((l) => (Array.isArray(l) ? l.map((x) => (x.id === s.id ? { ...x, reponse: rep, reponduLe: le, etat: etatDe(x) === 'corrige' ? 'corrige' : 'en_cours' } : x)) : l))}/>
                {s.repondre ? <a className="vrm-lien-action" href={'mailto:' + s.repondre + '?subject=' + encodeURIComponent('Ton signalement VRM')} data-signalement-repondre={s.id} style={{ display: 'inline-block', padding: '12px 0' }}>Répondre par e-mail</a> : null}
                <EtatSignalement s={s} occupe={occupe === s.id} onChanger={changer} Bouton={Bouton}/>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── (16 nov., satisfaction-clients, point 3) L'ÉTAT D'UN SIGNALEMENT ────────────────────────
// Le propriétaire : « En cours », « Corrigé » (+ un mot, facultatif, que le vendeur lira), « Rouvrir ».
// Le vendeur : la même pastille, lue chez le serveur filtrée sur SA session.
export function PastilleEtat({ etat }) {
  const e = etat === 'en_cours' || etat === 'corrige' ? etat : 'recu';
  return <span data-signalement-statut={e} style={{ fontSize: 13, fontWeight: 600, color: e === 'recu' ? 'var(--vrm-muted)' : 'var(--vrm-ink)', whiteSpace: 'nowrap' }}>{e === 'corrige' ? tr('sg.etat.corrige') : e === 'en_cours' ? tr('sg.etat.enCours') : tr('sg.etat.recu')}</span>;
}
function EtatSignalement({ s, occupe, onChanger, Bouton = BoutonBase }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [mot, setMot] = React.useState('');
  const etat = etatDe(s);
  if (etat === 'corrige') return (
    <>
      <PastilleEtat etat="corrige"/>
      {s.mot ? <span style={{ ...S.muet, flexBasis: '100%' }} data-signalement-mot={s.id}>{s.mot}</span> : null}
      <Bouton variante="discret" taille="petit" occupe={occupe} onClick={() => onChanger(s, 'recu')} data-signalement-rouvrir={s.id}>{tr('sg.etat.rouvrir')}</Bouton>
    </>
  );
  if (ouvert) return (
    <div style={{ width: '100%', display: 'grid', gap: 8, marginTop: 4 }} data-signalement-mot-champ={s.id}>
      <input value={mot} onChange={(e) => setMot(e.target.value)} maxLength={280} aria-label={tr('sg.etat.motPlace')} placeholder={tr('sg.etat.motPlace')}
        style={{ width: '100%', boxSizing: 'border-box', fontSize: 16, minHeight: 44, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', fontFamily: 'inherit' }}/>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Bouton variante="primaire" taille="petit" occupe={occupe} onClick={async () => { if (await onChanger(s, 'corrige', mot)) setOuvert(false); }} data-signalement-corriger={s.id}>{tr('sg.etat.marquerCorrige')}</Bouton>
        <Bouton variante="discret" taille="petit" onClick={() => setOuvert(false)}>{tr('sg.etat.annuler')}</Bouton>
      </div>
    </div>
  );
  return (
    <>
      <PastilleEtat etat={etat}/>
      {etat !== 'en_cours' ? <Bouton variante="secondaire" taille="petit" occupe={occupe} onClick={() => onChanger(s, 'en_cours')} data-signalement-en-cours={s.id}>{tr('sg.etat.passerEnCours')}</Bouton> : null}
      <Bouton variante="secondaire" taille="petit" onClick={() => setOuvert(true)} data-signalement-traiter={s.id}>{tr('sg.etat.marquerCorrige')}</Bouton>
    </>
  );
}

// ── (15 nov.) RÉPONDRE DANS SON APP, ET CE QU'IL VOIT ────────────────────────────
// Le propriétaire écrit sa réponse sous le signalement : elle est rangée sur la ligne
// du signalement (le serveur), et UNE notification part vers les appareils de celui qui
// l'a envoyé. Lui voit, dans Paramètres → Aide → Mes signalements : « Reçu · on te
// répond ici », puis la réponse (lue par le serveur, filtrée sur SA session).
function RepondreSignalement({ s, entetes, fetcher, Bouton = BoutonBase, onRepondu }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [texte, setTexte] = React.useState('');
  const [etat, setEtat] = React.useState('');
  if (s.reponse) return <p data-signalement-reponse={s.id} style={{ ...S.muet, margin: '8px 0 0', color: 'var(--vrm-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}><b>{tr('sg.suivi.repondu')} · </b>{s.reponse}{s.reponduLe ? <span style={S.muet}> — {tr('sg.repondu.le', { date: dateI18n(s.reponduLe, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}</span> : null}</p>;
  if (!s.de) return null;
  const envoyer = async () => {
    setEtat('envoi');
    try {
      const r = await fetcher('/api/compte?mode=signalement', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entetes ? entetes() : {}) }, body: JSON.stringify({ action: 'repondre', id: s.id, texte }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setEtat('ok'); onRepondu && onRepondu(texte.trim(), j.reponduLe || new Date().toISOString()); return; }
    } catch (_) {}
    setEtat('ko');
  };
  if (!ouvert) return <Bouton variante="secondaire" taille="petit" onClick={() => setOuvert(true)} data-signalement-repondre-app={s.id}>{tr('sg.repondre')}</Bouton>;
  return (
    <div style={{ width: '100%', display: 'grid', gap: 8, marginTop: 4 }} data-signalement-reponse-champ={s.id}>
      <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={3} maxLength={2000} aria-label={tr('sg.repondre.place')} placeholder={tr('sg.repondre.place')}
        style={{ width: '100%', boxSizing: 'border-box', fontSize: 16, lineHeight: 1.4, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', fontFamily: 'inherit' }}/>
      {etat === 'ko' ? <p role="alert" style={{ ...S.muet, margin: 0, color: 'var(--vrm-warn)' }}>{tr('sg.repondre.pasEnvoye')}</p> : null}
      <Bouton variante="primaire" taille="petit" occupe={etat === 'envoi'} disabled={texte.trim().length < 2} onClick={envoyer} data-signalement-envoyer-reponse={s.id}>{tr('sg.repondre.envoyer')}</Bouton>
    </div>
  );
}

// Paramètres → Aide → « Mes signalements » (toute session) : ce qu'il a envoyé, la réponse.
export function MesSignalements({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  const [liste, setListe] = React.useState(undefined);
  const lire = React.useCallback(async () => {
    setListe(undefined);
    try {
      const r = await fetcher('/api/compte?mode=signalement&quoi=suivi', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true && Array.isArray(j.signalements)) { setListe(j.signalements); return; }
    } catch (_) {}
    setListe(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  if (liste === undefined) return <p style={S.muet} data-mes-signalements="lecture">…</p>;
  if (liste === null) return <p style={S.muet} data-mes-signalements="pas-su">{tr('sg.suivi.pasSu')} <button type="button" className="vrm-lien-action" onClick={lire} style={{ minHeight: 44 }} aria-label={tr('bd.reessayer')} title={tr('bd.reessayer')}>↻</button></p>;
  if (!liste.length) return <p style={S.muet} data-mes-signalements="0">{tr('sg.suivi.aucun')}</p>;
  const quand = (iso) => (iso ? dateI18n(iso, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  return (
    <ul data-mes-signalements={liste.length} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
      {liste.map((x) => (
        <li key={x.id} data-mon-signalement={x.id} data-repondu={x.reponse ? '1' : '0'} data-signalement-etat={etatDe(x)} style={{ ...S.carte, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
            <b style={{ fontSize: 13, color: 'var(--vrm-muted)', fontWeight: 600 }}>{quand(x.at)}</b>
            <PastilleEtat etat={etatDe(x)}/>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.45, color: 'var(--vrm-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{x.texte}</p>
          {etatDe(x) === 'corrige' ? <p data-signalement-corrige-lu="" style={{ ...S.muet, margin: '6px 0 0', color: 'var(--vrm-ink)' }}><b>{tr('sg.etat.corrigeLe', { date: quand(x.etatLe) || '—' })}</b>{x.mot ? ' · ' + x.mot : ''}</p> : null}
          {x.reponse ? <div data-signalement-reponse-lue="" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--vrm-fill, rgba(118,118,128,.12))' }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--vrm-muted)' }}>{tr('sg.suivi.repondu')} · {quand(x.reponduLe)}</p>
            <p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.45, color: 'var(--vrm-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{x.reponse}</p>
          </div> : null}
        </li>
      ))}
    </ul>
  );
}

export default SignalerProbleme;
