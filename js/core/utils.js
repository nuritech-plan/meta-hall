'use strict';
/* 공통 계산 함수와 전역 목록 */
const $ = s => document.querySelector(s);
const PI = Math.PI, TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v,a,b) => v < a ? a : v > b ? b : v;
const lerp = (a,b,t) => a + (b - a) * t;
const smooth = t => { t = clamp(t,0,1); return t*t*(3-2*t); };
const smoother = t => { t = clamp(t,0,1); return t*t*t*(t*(t*6-15)+10); };
let seed = 7;
const rnd = (a=1,b) => { seed = (seed * 16807) % 2147483647; const r = (seed - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const V3 = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);

let renderer, scene, camera, MAXANI = 8;
const zones = [], clickables = [], tickers = [], reflectHidden = [], preloadTextures = [];
let android, doors = [];
