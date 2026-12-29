// ═══════════════════════════════════════════════════════════════════════════
// « MAINTENANT » DANS L'APP (16 déc., ext. 5.670 `robotjournal`) — ce que fait l'extension, dit par elle
// ═══════════════════════════════════════════════════════════════════════════
// Julien (16 déc.) : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
// Sous « Ton ordinateur · allumé » : UNE phrase (« En pause jusqu'à 14:32 · trop de requêtes », « Republier en cours ·
// N° B12 », « Rien en cours · tout va bien »), et sous « Pourquoi ? » les chiffres (actions de l'heure, pause, dressing lu,
// file, dernier envoi, version) et les 20 derniers faits avec leur heure. La SOURCE est ce que l'extension a posé dans SA
// présence (`data.robot`, `robotPourPresence`), relu par la règle partagée (src/robotJournal.js `rjPresenceLue`) : des
// CODES traduits ici par tr(), jamais une phrase inventée. Lecture projetée (`data->robot` des présences ALLUMÉES, rien
// d'autre), toutes les 60 s onglet visible. Aucune présence ne porte de robot (extension < 5.670) ⇒ rien n'est montré ;
// une phrase que la règle ne sait pas dire ⇒ « Ce que je fais : pas su », jamais « tout va bien ».
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Rangee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { relireSiVisible } from '../rythmeLectures.js';
import { signalFrais } from '../aDistance.js';
import { rjPresenceLue, rjTexte, rjPhrase, rjHeure } from '../robotJournal.js';
import { crListe, crPhrases } from '../extSolide.js';
import { heureLue, phraseHeure, copieLue } from './resteHeure.js';
// (29 déc., robot-anim — Julien : « on est un peu dans le vide ») un travail EN COURS se voit avancer (le fil), ce qui vient de
//   changer se pose à sa place (src/natif/mouvement.css) ; mouvement réduit : la même phrase, immobile.
import { FilTravail } from '../natif/Mouvement.jsx';   // (23 déc., ext. 5.775) ce qu'il reste pour l'heure, deux copies

// Le plus urgent d'abord : un geste à faire, puis une attente, puis un travail, puis « pas su », puis le repos.
const RANG = { geste: 0, attente: 1, travail: 2, passu: 3, repos: 4 };
const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };

export function robotAMontrer(lus, maintenant = Date.now()) {
  const l = (Array.isArray(lus) ? lus : []).filter(Boolean).sort((a, b) => b.at - a.at);
  if (!l.length) return null;
  const r = l[0];
  const lignes = [];
  // `id` : l'identité de la ligne (le général, puis site + compte) — la clé de rendu, jamais sa place dans la liste.
  if (r.g) lignes.push({ id: 'g', m: r.g.m, d: r.g.d, nom: '' });
  for (const c of r.comptes) lignes.push({ id: `${c.p || ''}:${c.c || c.nom || ''}`, m: c.m, d: c.d, nom: c.nom || SITES[c.p] || '' });
  const choix = lignes.slice().sort((a, b) => (RANG[a.m.ton] ?? 3) - (RANG[b.m.ton] ?? 3))[0] || null;
  return { at: r.at, choix, lignes, j: r.j, maintenant, heure: r.heure || null, copie: r.copie || null };
}

export default function RobotMaintenant({ presences, base, entetes, Icon = null, onTon = null }) {
  const ids = (Array.isArray(presences) ? presences : []).filter((p) => p && p.allume && /^[A-Za-z0-9_-]{1,80}$/.test(String(p.id || ''))).slice(0, 3).map((p) => 'presence_' + p.id);
  const cle = ids.join(',');
  const [lus, setLus] = React.useState(undefined);
  const [crOuvert, setCrOuvert] = React.useState(false);
  const lire = React.useCallback(() => {
    if (!cle) { setLus([]); return; }
    fetch(`${base}/app_data?id=in.(${cle.split(',').map(encodeURIComponent).join(',')})&select=id,robot:data->robot,heure:data->heure,copie:data->copie`, { headers: entetes(), cache: 'no-store', signal: signalFrais() })
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => setLus(Array.isArray(x) ? x.map((l) => { const r = rjPresenceLue(l && l.robot, Date.now()); return r ? Object.assign({}, r, { heure: heureLue(l && l.heure, Date.now()), copie: copieLue(l && l.copie) }) : null; }).filter(Boolean) : null))
      .catch(() => setLus(null));
  }, [cle, base, entetes]);
  React.useEffect(() => { lire(); return relireSiVisible(lire, 60000, { signal: 'presence' }); }, [lire]);
  React.useEffect(() => {
    let t = null;
    const f = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (id.startsWith('presence_') && !t) t = setTimeout(() => { t = null; lire(); }, 300); };
    window.addEventListener('vrm:ligne', f);
    return () => { window.removeEventListener('vrm:ligne', f); if (t) clearTimeout(t); };
  }, [lire]);
  const tonLu = lus === undefined || !cle ? '' : lus === null ? 'passu' : (() => { const x = robotAMontrer(lus); return x && x.choix ? x.choix.m.ton : ''; })();
  React.useEffect(() => { if (onTon) onTon(tonLu); }, [onTon, tonLu]);
  if (lus === undefined || !cle) return null;
  const loc = localeCourante(), now = Date.now();
  const a = lus === null ? null : robotAMontrer(lus, now);
  if (lus !== null && !a) return null;   // aucune extension 5.670 : rien à dire (jamais une carte de reproche)
  const phrase = a && a.choix ? rjTexte(a.choix.m, tr, loc, now) : '';
  const texte = phrase || tr('rj.m_passu');
  const ton = phrase && a.choix ? a.choix.m.ton : 'passu';
  const nom = a && a.choix && a.choix.nom && phrase ? a.choix.nom : '';
  const titre = texte;
  // 20 déc. (`robotdiff`) : CE QUI VIENT DE CHANGER, nommé (« 1 nouvelle vente : Nike Air Max 90, 45 € ») — les faits `change`
  //   du journal de moins de 30 min, les 3 plus récents, la MÊME phrase que le robot de la page (règle src/robotChangements.js).
  const changes = a ? a.j.filter((e) => e.k === 'change' && now - e.at < 30 * 60000).slice(0, 3).map((e) => ({ id: e.id, heure: rjHeure(e.at, loc, now), site: SITES[e.p] || '', texte: rjTexte(rjPhrase(e), tr, loc, now) })).filter((e) => e.texte) : [];
  // 23 déc. (ext. 5.774, « Que s'est-il passé ? ») : chaque action ratée — quoi, parti ou non (prouvé, sinon « pas su »), le geste ;
  //   la MÊME règle que le panneau de l'extension (src/extSolide.js `crListe`), sur le journal de SA présence. Aucune ⇒ rien.
  const crs = a ? crListe(a.j, '', '').map((c) => { const ph = crPhrases(c); return { id: c.id, parti: c.parti, geste: c.geste, heure: rjHeure(c.at, loc, now), site: SITES[c.p] || '', quoi: rjTexte(ph.quoi, tr, loc, now), partiT: rjTexte(ph.parti, tr, loc, now), gesteT: rjTexte(ph.geste, tr, loc, now) }; }).filter((c) => c.quoi && c.partiT && c.gesteT) : [];
  // Le bilan de santé du jour, tant qu'il tient (le dernier fait `sante`, sans `sante_ok` plus récent) ; tout va bien ⇒ rien.
  const sante = a ? (() => { for (const e of a.j) { if (e.k === 'sante_ok') return null; if (e.k === 'sante') return { id: e.id, k: e.v.g, texte: rjTexte(rjPhrase(e), tr, loc, now) }; } return null; })() : null;
  const faits = a ? a.j.map((e) => ({ id: e.id, heure: rjHeure(e.at, loc, now), x: e.x || 1, texte: rjTexte(rjPhrase(e), tr, loc, now) })).filter((e) => e.texte) : [];
  return (
    <>
      <Rangee icone={Icon ? <Icon name="pulse" size={22}/> : null} titre={titre} lignes={2} sousTitre={nom ? `${tr('rj.ui.maintenant')} · ${nom}` : tr('rj.ui.maintenant')} sousLignes={1} ton={ton === 'geste' ? 'ambre' : 'neutre'}
        attrs={{ 'data-rj-app': '', 'data-rj-app-ton': ton, 'data-rj-app-cle': a && a.choix ? a.choix.m.cle : 'm_passu', 'data-rj-app-compte': nom, 'aria-label': [tr('rj.ui.maintenant'), nom, titre].filter(Boolean).join(' · ') }}/>
      {ton === 'travail' ? <FilTravail attrs={{ 'data-rj-app-fil': '' }}/> : null}
      {/* (23 déc., ext. 5.775) Ce qu'il reste pour l'heure — les chiffres du compteur de l'extension, « — » quand ils manquent. */}
      {a && a.heure ? a.heure.map((h) => {
        const nomH = (a.lignes.find((l) => l.id.endsWith(':' + h.compte)) || {}).nom || '';
        const ph = phraseHeure(h, tr, (ms) => rjHeure(ms, loc, now));
        return ph ? <Rangee key={'h' + h.compte} icone={Icon ? <Icon name="clock" size={22}/> : null} titre={ph} lignes={2} sousTitre={h.max != null && !h.jour ? tr('extp.heure.reserve', { z: h.reserve == null ? '—' : h.reserve, m: h.max }) : tr('extp.heure.sous', { nom: nomH || '—' })} sousLignes={2}
          attrs={{ 'data-extp-heure': h.compte, 'data-extp-reste': h.reste == null ? '' : String(h.reste), 'data-extp-file': h.file == null ? '' : String(h.file), 'aria-label': ph }}/> : null;
      }) : null}
      {a && a.copie ? <Rangee icone={Icon ? <Icon name="alert" size={22}/> : null} titre={tr('extp.copie.retrait')} lignes={2} sousTitre={tr('extp.copie.geste')} sousLignes={2} ton="ambre" attrs={{ 'data-extp-copie': 'retrait' }}/> : null}
      {changes.map((c) => <Rangee key={c.id} className="mv-arrive" icone={Icon ? <Icon name="bell2" size={22}/> : null} titre={c.texte} lignes={2} sousTitre={[tr('rj.ui.change', { h: c.heure }), c.site].filter(Boolean).join(' · ')} sousLignes={1}
        attrs={{ 'data-rj-app-change': '', 'aria-label': [c.texte, c.site].filter(Boolean).join(' · ') }}/>)}
      {sante && sante.texte ? <Rangee icone={Icon ? <Icon name="pulse" size={22}/> : null} titre={sante.texte} lignes={3} ton="ambre"
        attrs={{ 'data-rj-app-sante': sante.k, 'aria-label': sante.texte }}/> : null}
      {crs.length ? <Rangee icone={Icon ? <Icon name="info" size={22}/> : null} titre={tr('rj.ui.cr')} valeur={String(crs.length)} fin="chevron" onClick={() => setCrOuvert((x) => !x)}
        attrs={{ 'data-rj-app-cr': String(crs.length), 'aria-expanded': crOuvert ? 'true' : 'false' }}/> : null}
      {crs.length && crOuvert ? <ol data-rj-app-cr-liste={String(crs.length)} style={{ listStyle: 'none', margin: 0, padding: '4px 16px 8px' }}>
        {crs.map((c) => <li key={c.id} data-rj-app-cr-parti={c.parti} data-rj-app-cr-geste={c.geste} style={{ display: 'flex', gap: 10, padding: '6px 0' }}>
          <span style={{ minWidth: 44, fontVariantNumeric: 'tabular-nums', color: 'var(--n-t-second)' }}>{c.heure}</span>
          <span><strong>{c.quoi}</strong>{c.site ? ' · ' + c.site : ''}<br/>{c.partiT} · {c.gesteT}</span>
        </li>)}
      </ol> : null}
      {a ? <Pourquoi attrs={{ 'data-rj-app-pourquoi': '' }}>
        <p data-rj-app-vu="">{tr('rj.ui.vu', { h: rjHeure(a.at, loc, now) })}</p>
        {a.lignes.map((l) => {
          const d = l.d.map((x) => ({ k: x.cle, t: rjTexte(x, tr, loc, now) })).filter((y) => y.t);
          if (!d.length) return null;
          return <div key={l.id} data-rj-app-bloc={l.nom || ''}>
            {l.nom ? <p data-rj-app-nom=""><strong>{l.nom}</strong></p> : null}
            {d.map((y) => <p key={y.k} data-rj-app-detail="">{y.t}</p>)}
          </div>;
        })}
        <p data-rj-app-journal-titre=""><strong>{tr('rj.ui.journal')}</strong></p>
        {faits.length ? <ol data-rj-app-journal={String(faits.length)} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {faits.map((e) => <li key={e.id} data-rj-app-fait="" style={{ display: 'flex', gap: 10 }}>
            <span style={{ minWidth: 44, fontVariantNumeric: 'tabular-nums', color: 'var(--n-t-second)' }}>{e.heure}</span>
            {' '}
            <span>{e.texte}{e.x > 1 ? ' ' + tr('rj.ui.fois', { x: e.x }) : ''}</span>
          </li>)}
        </ol> : <p data-rj-app-journal="vide">{tr('rj.ui.vide')}</p>}
      </Pourquoi> : null}
    </>
  );
}
