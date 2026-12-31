// ── src/numeros/propositionsPub.js — LES N° QUE VRM PROPOSE, publiés par la numérotation (30 déc. 2026) ─────────────────────
// Un seul propriétaire (§11) : le passage <numerotation-passage> (src/ecrans/Comptabilite.jsx) calcule les N° NEUFS qu'il PROPOSE
// (src/numerosAccord.js : il n'a pas choisi « Toujours accepter » et n'a pas encore accepté CE N°) et les publie ici ; la carte
// « VRM propose un N° » (src/numeros/PropositionsNumeros.jsx) les lit. Rien n'est écrit en base ici, aucun N° n'est donné.
// Trois états (§5) : `undefined` le passage n'a pas tourné · [] rien à proposer · [{ id, numero, titre, photo, uid }].
import React from 'react';

let liste;
let version = 0;
const abonnes = new Set();
const meme = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x.id === b[i].id && x.numero === b[i].numero);

export function publierPropositionsNum(l) {
  const neuve = Array.isArray(l) ? l.map((x) => ({ id: String(x.id), numero: String(x.numero), titre: String(x.titre || ''), photo: x.photo || null, uid: String(x.uid || '') })) : undefined;
  if (meme(neuve, liste) || (neuve === undefined && liste === undefined)) return;
  liste = neuve; version++;
  abonnes.forEach((f) => { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } });
}
export const propositionsNum = () => liste;
const abonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };
const lire = () => version;
export function usePropositionsNum() { React.useSyncExternalStore(abonner, lire, lire); return liste; }
