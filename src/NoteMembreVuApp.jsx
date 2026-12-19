// La note d'un membre vu sur vinted.fr (règle : src/noteMembreVu.js) — une ligne, ou rien.
import React from 'react';
import { lireTout } from './App.jsx';
import { naNote } from './noteAcheteur.js';
import { NoteAcheteurApp } from './TraduireLocal.jsx';
import { REQUETE_NOTES, requeteMembreConv, membreDeLignes, indexNotesMembres, noteMembreVue } from './noteMembreVu.js';

const MEMO_MS = 5 * 60000;
let _notes = null, _notesAt = 0;
const _convs = new Map();
function lireNotes() {
  if (!_notes || Date.now() - _notesAt > MEMO_MS) {
    _notesAt = Date.now();
    _notes = lireTout(REQUETE_NOTES).then(indexNotesMembres, () => null).then((x) => { if (x === null) _notesAt = 0; return x; });
  }
  return _notes;
}
function lireMembreConv(uid, conv) {
  const q = requeteMembreConv(uid, conv);
  if (!q) return Promise.resolve(null);
  if (!_convs.has(q)) _convs.set(q, lireTout(q).then(membreDeLignes, () => null).then((x) => { if (x === null) _convs.delete(q); return x; }));
  return _convs.get(q);
}

// `membre` : l'identifiant du membre (opposite_user.id) ; sinon `uid` + `conv` : la conversation d'une vente.
export function NoteMembreVu({ membre = null, uid = null, conv = null, reglage = null, className = '' }) {
  const [note, setNote] = React.useState(null);
  React.useEffect(() => {
    let vivant = true;
    setNote(null);
    (async () => {
      const id = membre != null && membre !== '' ? String(membre) : await lireMembreConv(uid, conv);
      if (!id) return;
      const e = noteMembreVue(await lireNotes(), id);
      if (vivant && e) setNote(e);
    })().catch(() => {});
    return () => { vivant = false; };
  }, [membre, uid, conv]);
  if (!note) return null;
  return <span className={('vrm-note-membre ' + className).trim()} data-note-membre=""><NoteAcheteurApp u={{ rep: note.rep, n: note.n }} reglage={reglage}/></span>;
}

// En-tête d'une conversation : la note que la conversation porte déjà ; sinon celle du membre vu (le même chiffre
// ne s'écrit jamais deux fois).
export function NoteAcheteurOuVu({ u, reglage = null }) {
  if (naNote(u)) return <NoteAcheteurApp u={u} reglage={reglage}/>;
  return u && u.id != null ? <NoteMembreVu membre={u.id} reglage={reglage}/> : null;
}
