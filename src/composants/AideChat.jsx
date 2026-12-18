// ═══════════════════════════════════════════════════════════════════════════
// LE CHAT D'AIDE — LES ÉCRANS (18 déc. 2026, lot chat-aide)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « avec 1000 utilisateurs qui se plaignent sans cesse, ce n'est pas gérable. Fais un chat dans lequel je pourrai
// répondre » ; « pas d'IA, je réponds moi-même » ; « empêche les personnes de s'insulter ».
//   · `AideChatFeuille` (le vendeur) : SON fil, comme une messagerie ; avant d'écrire, les 3 réponses de l'aide qui
//     correspondent aux mots tapés (src/uneQuestion.js, aucune IA) ; une capture facultative (réduite ici, bornée) ; le
//     contexte joint VISIBLE sous le champ ; « Réponse en général sous X h » seulement s'il est mesuré ; un refus de
//     politesse dit calmement, le texte gardé pour reformuler.
//   · `AideBoite` (le propriétaire, Paramètres → Aide) : toutes les conversations (non lues d'abord), recherche, statut
//     ouvert / résolu, compteur de messages bloqués ; `AideFilProprio` répond, avec ses réponses rapides enregistrées.
// Le serveur décide de tout (api/_lib/aide-chat.js) : qui lit quoi, les 20 par heure, le filtre, la pause.
// Aucun HTML interprété : chaque texte est rendu en texte (React).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille, Bouton, Segmente } from '../natif/index.js';
import { fichesPour, emmener, pourVendeur } from '../aideFiches.js';
import { AIDE_ECRANS } from '../aideEcrans.js';
import { phraseVendeur } from '../profilVendeur.js';
import { reponsesQuestion } from '../uneQuestion.js';
import {
  lireFilChat, lireImageChat, lireBoiteChat, posterChat, cleRefusChat, lignesContexte, contexteNormalise, normaliserMessage,
  IMAGE_MAX, IMAGE_COTE_MAX, TEXTE_CHAT_MAX,
} from '../aideChat.js';
import './aide-chat.css';

const POLL_MS = 25000;
const heure = (iso) => { try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
const jour = (iso) => { try { return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
const quand = (iso) => { if (!iso) return ''; const d = new Date(iso); const auj = new Date(); return d.toDateString() === auj.toDateString() ? heure(iso) : jour(iso); };
const phraseRefus = (r) => {
  const m = r && r.reessayerDans;
  return tr(cleRefusChat(r), { h: r && r.jusqua ? heure(r.jusqua) : '', m: m || '' });
};

// La capture : réduite ICI (côté le plus long ≤ 1280, JPEG) jusqu'à passer sous la borne du serveur.
export async function reduireCapture(fichier) {
  if (!fichier || !/^image\//.test(fichier.type || '')) return null;
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    let cote = IMAGE_COTE_MAX;
    for (let essai = 0; essai < 6; essai++) {
      const k = Math.min(1, cote / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round((img.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || 1) * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.8, 0.65, 0.5]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= IMAGE_MAX) return d; }
      cote = Math.round(cote * 0.72);
    }
    return null;
  } catch (_) { return null; } finally { URL.revokeObjectURL(url); }
}

// Une capture d'un message : chargée à la demande (une à la fois), jamais avec le fil.
function Capture({ m, de, entetes, locales }) {
  const [src, setSrc] = React.useState(locales && locales.get(m.id) || null);
  const [etat, setEtat] = React.useState(src ? 'ok' : 'repos');
  const charger = async () => {
    setEtat('lecture');
    const r = await lireImageChat({ entetes: entetes ? entetes() : {}, id: m.id, de });
    if (r.ok && typeof r.image === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(r.image)) { setSrc(r.image); setEtat('ok'); } else setEtat('ko');
  };
  if (src) return <img className="vrm-ac-capture" src={src} alt={tr('aidechat.capture')} loading="lazy" decoding="async" data-aidechat-capture-vue=""/>;
  return (
    <button type="button" className="vrm-ac-capture-btn" onClick={charger} disabled={etat === 'lecture'} data-aidechat-capture-voir={m.id}>
      {etat === 'lecture' ? tr('aidechat.lecture') : etat === 'ko' ? tr('aidechat.reessayer') : tr('aidechat.captureVoir')}
    </button>
  );
}

// Le fil : bulles, l'heure, un jour par séparateur. `moi` = qui est « à droite » ('vendeur' chez lui, 'vrm' chez le propriétaire).
function Fil({ messages, moi, de = '', entetes, locales }) {
  const bas = React.useRef(null);
  React.useEffect(() => { try { bas.current && bas.current.scrollIntoView({ block: 'end' }); } catch (_) {} }, [messages.length]);
  let jourAvant = '';
  return (
    <ol className="vrm-ac-fil" data-aidechat-fil={messages.length} aria-live="polite">
      {messages.map((m) => {
        const j = jour(m.at);
        const sep = j !== jourAvant ? (jourAvant = j, <li key={'j' + m.id} className="vrm-ac-jour" aria-hidden="true">{j}</li>) : null;
        const droite = m.de === moi;
        return (
          <React.Fragment key={m.id}>
            {sep}
            <li className={'vrm-ac-l' + (droite ? ' is-moi' : '')} data-aidechat-message={m.de}>
              <div className="vrm-ac-bulle">
                {!droite ? <span className="vrm-ac-qui">{m.de === 'vrm' ? tr('aidechat.vrm') : tr('aidechat.vendeur')}</span> : null}
                {m.texte ? <p className="vrm-ac-texte">{m.texte}</p> : null}
                {m.image ? <Capture m={m} de={de} entetes={entetes} locales={locales}/> : null}
                <span className="vrm-ac-heure">{heure(m.at)}</span>
              </div>
            </li>
          </React.Fragment>
        );
      })}
      <li ref={bas} aria-hidden="true" className="vrm-ac-bas"/>
    </ol>
  );
}

// Le champ : texte, capture, envoyer. `avant` : ce qui se pose au-dessus (contexte, réponses rapides).
function Composeur({ texte, setTexte, image, setImage, onEnvoyer, envoi, bloque, avecCapture = true, placeholder, attrs = {} }) {
  const fichier = React.useRef(null);
  const [lecture, setLecture] = React.useState(false);
  const [refusImage, setRefusImage] = React.useState(false);
  const choisir = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    setLecture(true); setRefusImage(false);
    const d = await reduireCapture(f);
    setLecture(false);
    if (d) setImage(d); else setRefusImage(true);
  };
  const peut = !bloque && !envoi && (texte.trim().length > 0 || !!image);
  return (
    <div className="vrm-ac-composeur" {...attrs}>
      {image ? (
        <div className="vrm-ac-apercu" data-aidechat-apercu="">
          <img src={image} alt={tr('aidechat.capture')}/>
          <button type="button" className="vrm-ac-rond" onClick={() => setImage(null)} aria-label={tr('aidechat.captureRetirer')} data-aidechat-capture-retirer="">✕</button>
        </div>
      ) : null}
      {refusImage ? <p className="vrm-ac-refus" role="alert">{tr('aidechat.refus.image')}</p> : null}
      <div className="vrm-ac-ligne">
        {avecCapture ? (
          <>
            <input ref={fichier} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={choisir} data-aidechat-fichier=""/>
            <button type="button" className="vrm-ac-rond" onClick={() => fichier.current && fichier.current.click()} disabled={bloque || lecture} aria-label={tr('aidechat.captureJoindre')} data-aidechat-joindre="">
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="7.3" cy="8.6" r="1.5" fill="currentColor"/><path d="M3.5 14l4.2-3.6 3 2.4 2.4-2 3.4 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>
            </button>
          </>
        ) : null}
        <textarea className="vrm-ac-champ" value={texte} rows={1} maxLength={TEXTE_CHAT_MAX} placeholder={placeholder} aria-label={placeholder}
          onChange={(e) => setTexte(e.target.value)} disabled={bloque}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); if (peut) onEnvoyer(); } }}
          data-aidechat-champ=""/>
        <button type="button" className="vrm-ac-envoyer" onClick={onEnvoyer} disabled={!peut} aria-label={tr('aidechat.envoyer')} data-aidechat-envoyer="">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 16V4M5 9l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </div>
    </div>
  );
}

// ═══ LE VENDEUR ═══════════════════════════════════════════════════════════════
export function AideChatFeuille({ ouverte = true, onFermer, entetes, contexte, vend = 'sneakers', mode = 'complet', texteInitial = '' }) {
  useLangue();
  const [fil, setFil] = React.useState(undefined);         // undefined lecture · null pas su · { messages, delaiHeures, pause }
  const [texte, setTexte] = React.useState(texteInitial || '');
  const [image, setImage] = React.useState(null);
  const [envoi, setEnvoi] = React.useState(false);
  const [refus, setRefus] = React.useState(null);
  const [choisie, setChoisie] = React.useState(null);
  const [voirJoint, setVoirJoint] = React.useState(false);
  const locales = React.useRef(new Map());
  const ctx = React.useMemo(() => contexteNormalise(typeof contexte === 'function' ? contexte() : contexte), [ouverte]);   // eslint-disable-line react-hooks/exhaustive-deps
  const h = () => (entetes ? entetes() : {});
  const lire = React.useCallback(async (silencieux) => {
    const r = await lireFilChat({ entetes: h() });
    if (r.ok && Array.isArray(r.messages)) { setFil({ messages: r.messages, delaiHeures: r.delaiHeures || null, pause: r.pause || null }); posterChat({ action: 'vu' }, { entetes: h() }); }
    else if (!silencieux) setFil(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!ouverte) return undefined;
    lire(false);
    const t = setInterval(() => { if (document.visibilityState === 'visible') lire(true); }, POLL_MS);
    return () => clearInterval(t);
  }, [ouverte, lire]);
  // Avant d'écrire : les 3 réponses de l'aide qui correspondent aux mots tapés (désengorger, sans IA).
  const fiches = React.useMemo(() => fichesPour({ vend, mode }), [vend, mode]);
  const R = React.useMemo(() => (texte.trim().length >= 4 ? reponsesQuestion({ fiches, AIDE_ECRANS, q: texte.slice(0, 120), max: 3 }) : null), [fiches, texte]);
  const proposees = R && !R.vide ? [R.meilleure, ...R.autres].filter(Boolean).slice(0, 3) : [];
  const mot = (t) => pourVendeur(phraseVendeur(t, vend), vend);
  const cleDe = (e) => (e.sorte === 'fiche' ? e.f.id : e.x.id);
  const titreDe = (e) => mot(e.sorte === 'fiche' ? e.f.q : e.x.q);
  const pause = (refus && refus.raison === 'pause' && refus.jusqua) || (fil && fil.pause) || null;
  const enPause = !!pause && Date.parse(pause) > Date.now();
  const envoyer = async () => {
    if (envoi) return;
    const apercu = normaliserMessage({ texte, ...ctx }, { image: !!image });
    if (!apercu) { setRefus({ raison: 'texte' }); return; }
    setEnvoi(true); setRefus(null);
    const r = await posterChat({ texte, ...(image ? { image } : {}), ...ctx }, { entetes: h() });
    setEnvoi(false);
    if (r.ok && r.message) {
      if (image) locales.current.set(r.message.id, image);
      setFil((f) => ({ ...(f || { delaiHeures: null }), pause: null, messages: [...((f && f.messages) || []), r.message] }));
      setTexte(''); setImage(null); setChoisie(null);
      return;
    }
    setRefus(r);   // le texte reste dans le champ : il reformule
  };
  const delai = fil && fil.delaiHeures ? tr('aidechat.delai', { n: fil.delaiHeures }) : tr('aidechat.delaiInconnu');
  const lignes = lignesContexte(ctx);
  const pied = (
    <div className="vrm-ac vrm-ac-pied">
      {refus && refus.raison !== 'pause' ? <p className="vrm-ac-refus" role="alert" data-aidechat-refus={refus.raison}>{phraseRefus(refus)}</p> : null}
      {enPause ? <p className="vrm-ac-refus" role="alert" data-aidechat-refus="pause">{tr('aidechat.refus.pause', { h: heure(pause) })}</p> : null}
      <Composeur texte={texte} setTexte={(v) => { setTexte(v); if (refus && refus.raison !== 'pause') setRefus(null); }} image={image} setImage={setImage} onEnvoyer={envoyer} envoi={envoi} bloque={enPause}
        placeholder={tr('aidechat.placeholder')}/>
      <button type="button" className="vrm-ac-joint" onClick={() => setVoirJoint((v) => !v)} aria-expanded={voirJoint} data-aidechat-contexte="">
        {tr('aidechat.joint')} · {lignes.map(([, v]) => v).filter((v) => v !== '—').join(' · ') || '—'}
      </button>
      {voirJoint ? (
        <dl className="vrm-ac-joint-detail" data-aidechat-contexte-detail="">
          {lignes.map(([k, v]) => <React.Fragment key={k}><dt>{tr('aidechat.contexte.' + k)}</dt><dd>{v}</dd></React.Fragment>)}
          <dd className="vrm-ac-joint-pourquoi">{tr('aidechat.pourquoiJoint')}</dd>
        </dl>
      ) : null}
    </div>
  );
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('aidechat.titre')} detente="pleine" pied={pied} className="vrm-ac-feuille"
      attrs={{ 'data-aidechat': fil === undefined ? 'lecture' : fil === null ? 'pas-su' : String(fil.messages.length) }}>
      <div className="vrm-ac">
        <p className="vrm-ac-delai" data-aidechat-delai={fil && fil.delaiHeures ? fil.delaiHeures : ''}>{delai}</p>
        {fil === undefined ? <p className="vrm-ac-muet">{tr('aidechat.lecture')}</p> : null}
        {fil === null ? <p className="vrm-ac-muet" data-aidechat-pas-su="">{tr('aidechat.pasSu')} <button type="button" className="vrm-ac-lien" onClick={() => { setFil(undefined); lire(false); }}>{tr('aidechat.reessayer')}</button></p> : null}
        {fil && !fil.messages.length ? <p className="vrm-ac-vide" data-aidechat-vide="">{tr('aidechat.vide')}</p> : null}
        {fil && fil.messages.length ? <Fil messages={fil.messages} moi="vendeur" entetes={entetes} locales={locales.current}/> : null}
        {proposees.length ? (
          <section className="vrm-ac-suggestions" data-aidechat-suggestions={proposees.length} aria-label={tr('aidechat.suggestions')}>
            <h3>{tr('aidechat.suggestions')}</h3>
            <ul>
              {proposees.map((e) => {
                const ouvert = choisie && cleDe(choisie) === cleDe(e);
                return (
                  <li key={cleDe(e)}>
                    <button type="button" className="vrm-ac-sugg" aria-expanded={ouvert} onClick={() => setChoisie(ouvert ? null : e)} data-aidechat-suggestion={cleDe(e)}>{titreDe(e)}</button>
                    {ouvert ? (
                      <div className="vrm-ac-sugg-r">
                        {e.sorte === 'fiche' ? <ol>{e.f.etapes.map((x) => <li key={x}>{mot(x)}</li>)}</ol> : <p>{mot(e.x.r)}</p>}
                        {e.sorte === 'fiche' && e.f.aller ? <Bouton variante="teinte" taille="petit" onClick={() => { if (onFermer) onFermer(); emmener(e.f); }} attrs={{ 'data-aidechat-emmener': e.f.id }}>{tr('question.emmener')}</Bouton> : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </Feuille>
  );
}

// ═══ LE PROPRIÉTAIRE ══════════════════════════════════════════════════════════
const nomFil = (f) => f.email || tr('aidechat.boite.compte', { id: String(f.de || '').slice(0, 8) });

export function AideFilProprio({ de, nom, onFermer, entetes, onChange }) {
  useLangue();
  const [fil, setFil] = React.useState(undefined);
  const [texte, setTexte] = React.useState('');
  const [envoi, setEnvoi] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [rapides, setRapides] = React.useState([]);
  const h = () => (entetes ? entetes() : {});
  const lire = React.useCallback(async () => {
    const r = await lireFilChat({ entetes: h(), de });
    if (r.ok && Array.isArray(r.messages)) { setFil(r); setRapides(Array.isArray(r.rapides) ? r.rapides : []); posterChat({ action: 'lu', de }, { entetes: h() }).then(() => onChange && onChange()); }
    else setFil(null);
  }, [de]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); const t = setInterval(() => { if (document.visibilityState === 'visible') lire(); }, POLL_MS); return () => clearInterval(t); }, [lire]);
  const envoyer = async () => {
    if (envoi || !texte.trim()) return;
    setEnvoi(true); setMsg('');
    const r = await posterChat({ action: 'repondre', de, texte }, { entetes: h() });
    setEnvoi(false);
    if (r.ok && r.message) { setFil((f) => ({ ...(f || {}), statut: 'ouvert', messages: [...((f && f.messages) || []), r.message] })); setTexte(''); if (onChange) onChange(); }
    else setMsg(phraseRefus(r));
  };
  const statut = async (s) => {
    const r = await posterChat({ action: 'statut', de, statut: s }, { entetes: h() });
    if (r.ok) { setFil((f) => ({ ...(f || {}), statut: s })); if (onChange) onChange(); } else setMsg(phraseRefus(r));
  };
  const garderRapides = async (liste) => {
    const r = await posterChat({ action: 'rapides', rapides: liste }, { entetes: h() });
    if (r.ok && Array.isArray(r.rapides)) setRapides(r.rapides); else setMsg(phraseRefus(r));
  };
  const dernierCtx = fil && fil.messages ? [...fil.messages].reverse().find((m) => m.de === 'vendeur' && m.contexte) : null;
  const resolu = fil && fil.statut === 'resolu';
  const pied = (
    <div className="vrm-ac vrm-ac-pied">
      {msg ? <p className="vrm-ac-refus" role="alert">{msg}</p> : null}
      {rapides.length ? (
        <div className="vrm-ac-rapides" role="list" aria-label={tr('aidechat.rapides')} data-aidechat-rapides={rapides.length}>
          {rapides.map((r) => (
            <span key={r} role="listitem" className="vrm-ac-rapide">
              <button type="button" onClick={() => setTexte((t) => (t.trim() ? t.replace(/\s*$/, '\n') + r : r))} data-aidechat-rapide="">{r.length > 42 ? r.slice(0, 41) + '…' : r}</button>
              <button type="button" className="vrm-ac-rapide-x" onClick={() => garderRapides(rapides.filter((x) => x !== r))} aria-label={tr('aidechat.rapideRetirer')}>✕</button>
            </span>
          ))}
        </div>
      ) : null}
      <Composeur texte={texte} setTexte={setTexte} image={null} setImage={() => {}} onEnvoyer={envoyer} envoi={envoi} bloque={false} avecCapture={false} placeholder={tr('aidechat.repondre')}/>
      {texte.trim().length >= 2 && !rapides.includes(texte.trim()) ? <button type="button" className="vrm-ac-joint" onClick={() => garderRapides([...rapides, texte.trim()])} data-aidechat-rapide-garder="">{tr('aidechat.rapideAjouter')}</button> : null}
    </div>
  );
  return (
    <Feuille ouverte onFermer={onFermer} titre={nom} detente="pleine" pied={pied} className="vrm-ac-feuille"
      droite={fil ? <button type="button" className="vrm-ac-statut" aria-pressed={resolu} onClick={() => statut(resolu ? 'ouvert' : 'resolu')} data-aidechat-statut={resolu ? 'resolu' : 'ouvert'}>{resolu ? tr('aidechat.rouvrir') : tr('aidechat.marquerResolu')}</button> : null}
      attrs={{ 'data-aidechat-proprio-fil': fil === undefined ? 'lecture' : fil === null ? 'pas-su' : String(fil.messages.length) }}>
      <div className="vrm-ac">
        {fil && fil.bloques ? <p className="vrm-ac-muet" data-aidechat-bloques-fil={fil.bloques}>{tr('aidechat.boite.bloques', { n: fil.bloques })}</p> : null}
        {dernierCtx ? <p className="vrm-ac-ctx" data-aidechat-ctx-proprio="">{lignesContexte(dernierCtx.contexte).map(([k, v]) => `${tr('aidechat.contexte.' + k)} ${v}`).join(' · ')}</p> : null}
        {fil === undefined ? <p className="vrm-ac-muet">{tr('aidechat.lecture')}</p> : null}
        {fil === null ? <p className="vrm-ac-muet">{tr('aidechat.pasSu')} <button type="button" className="vrm-ac-lien" onClick={() => { setFil(undefined); lire(); }}>{tr('aidechat.reessayer')}</button></p> : null}
        {fil && fil.messages ? <Fil messages={fil.messages} moi="vrm" de={de} entetes={entetes}/> : null}
      </div>
    </Feuille>
  );
}

export function AideBoite({ entetes }) {
  useLangue();
  const [boite, setBoite] = React.useState(undefined);
  const [q, setQ] = React.useState('');
  const [vue, setVue] = React.useState('ouverts');
  const [ouvert, setOuvert] = React.useState(null);
  const lire = React.useCallback(async (recherche) => {
    const r = await lireBoiteChat({ entetes: entetes ? entetes() : {}, q: recherche || '' });
    setBoite(r.ok && Array.isArray(r.fils) ? r : { ok: false, raison: r.raison });
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { const t = setTimeout(() => lire(q.trim()), q ? 400 : 0); return () => clearTimeout(t); }, [q, lire]);
  if (boite === undefined) return <p className="vrm-ac-muet" data-aidechat-boite="lecture">{tr('aidechat.lecture')}</p>;
  if (!boite.ok) return <p className="vrm-ac-muet" data-aidechat-boite="pas-su">{boite.raison === 'proprietaire' ? tr('aidechat.refus.proprietaire') : tr('aidechat.pasSu')} <button type="button" className="vrm-ac-lien" onClick={() => lire(q)}>{tr('aidechat.reessayer')}</button></p>;
  const filtre = (f) => (vue === 'nonlus' ? f.nonLu : vue === 'ouverts' ? f.statut === 'ouvert' : vue === 'resolus' ? f.statut === 'resolu' : true);
  const montres = boite.fils.filter(filtre);
  const options = [
    { cle: 'nonlus', libelle: tr('aidechat.filtre.nonlus') + (boite.nonLus ? ` · ${boite.nonLus}` : '') },
    { cle: 'ouverts', libelle: tr('aidechat.filtre.ouverts') },
    { cle: 'resolus', libelle: tr('aidechat.filtre.resolus') },
    { cle: 'tous', libelle: tr('aidechat.filtre.tous') },
  ];
  return (
    <div className="vrm-ac vrm-ac-boite" data-aidechat-boite={boite.fils.length} data-aidechat-boite-nonlus={boite.nonLus}>
      <label className="vrm-ac-cherche">
        <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true" focusable="false"><circle cx="7.3" cy="7.3" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="M11.6 11.6l3.8 3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('aidechat.boite.chercher')} aria-label={tr('aidechat.boite.chercher')} data-aidechat-boite-chercher=""/>
      </label>
      <Segmente options={options} valeur={vue} onChange={setVue} libelle={tr('aidechat.boite.lib')}/>
      {boite.delaiHeures ? <p className="vrm-ac-muet">{tr('aidechat.delai', { n: boite.delaiHeures })}</p> : null}
      {boite.ecartes ? <p className="vrm-ac-muet" data-aidechat-ecartes={boite.ecartes}>{tr('aidechat.boite.ecartes', { n: boite.ecartes })}</p> : null}
      {!montres.length ? <p className="vrm-ac-vide" data-aidechat-boite-vide="">{tr('aidechat.boite.vide')}</p> : (
        <ul className="vrm-ac-liste">
          {montres.map((f) => (
            <li key={f.de}>
              <button type="button" className={'vrm-ac-conv' + (f.nonLu ? ' is-nonlu' : '')} onClick={() => setOuvert(f)} data-aidechat-conv={f.de} data-aidechat-conv-nonlu={f.nonLu ? '1' : '0'} data-aidechat-conv-statut={f.statut}>
                <span className="vrm-ac-conv-tete">
                  {f.nonLu ? <span className="vrm-ac-point" aria-label={tr('aidechat.filtre.nonlus')}/> : null}
                  <b>{nomFil(f)}</b>
                  <span className="vrm-ac-conv-quand">{f.dernier ? quand(f.dernier.at) : ''}</span>
                </span>
                <span className="vrm-ac-conv-extrait">{f.dernier ? (f.dernier.de === 'vrm' ? tr('aidechat.toi') + ' : ' : '') + f.dernier.extrait : '—'}</span>
                <span className="vrm-ac-conv-pied">
                  {f.statut === 'resolu' ? <span className="vrm-ac-etiquette">{tr('aidechat.statut.resolu')}</span> : null}
                  {f.bloques ? <span className="vrm-ac-etiquette is-bloque" data-aidechat-bloques={f.bloques}>{tr('aidechat.boite.bloques', { n: f.bloques })}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {ouvert ? <AideFilProprio de={ouvert.de} nom={nomFil(ouvert)} entetes={entetes} onFermer={() => { setOuvert(null); lire(q); }} onChange={() => {}}/> : null}
    </div>
  );
}

export default AideChatFeuille;
