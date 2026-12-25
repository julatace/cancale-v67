// (22 déc., robot-ia) Le banc scripts/bancs/robot-ia.cjs ne charge pas l'app : ces exports la remplacent (données INVENTÉES).
import React from 'react';
export const LiveStatsCarte = React.createContext(null);
export const REGLES_CARTE = {};
export const useSourcesCarte = () => ({});
export const load = (k, d) => (k in (window.__local || {}) ? window.__local[k] : d);
export const save = (k, v) => { (window.__local = window.__local || {})[k] = v; (window.__ecrits = window.__ecrits || []).push(k); };
export const isCloudReady = () => true;
export const onCloudReady = (f) => { try { f(); } catch (_) {} };
export const lireExtrasRepartition = async () => null;
export const dateMiseEnLigneMs = () => null;
export const useLigneSynchro = (k, f) => [f(), true];
// (23 déc., intégration IA) ZoneRobot lit categoriesLecture.js, qui importe ces deux noms de l'app : le banc n'appelle aucune base.
export const SUPABASE_URL = '';
export const sbAuth = async () => { throw new Error('banc : aucune base'); };
