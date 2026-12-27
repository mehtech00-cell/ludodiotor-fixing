// Gladiamench league & trophy logic (pure, no DOM). Loaded by game.js later; tested with node league_test.js
(function(root){
'use strict';
// 7 leagues x 3 divisions (3 -> 2 -> 1) + Myth. Each tier = +300 cups.
// Tiers 0-17 (6 leagues x 3 divs), Tier 18 (Myth, unlimited)
const LEAGUES=[
  {id:'bronze',  name:'برنز',    name_en:'Bronze'},
  {id:'silver',  name:'نقره',    name_en:'Silver'},
  {id:'gold',    name:'طلا',     name_en:'Gold'},
  {id:'diamond', name:'الماس',   name_en:'Diamond'},
  {id:'platinum',name:'پلاتین',  name_en:'Platinum'},
  {id:'legend',  name:'افسانه‌ای', name_en:'Legendary'},
  {id:'myth',    name:'اسطوره',  name_en:'Myth'}
];
const TIER_SIZE=300; // cups per tier
const TOP=18*TIER_SIZE; // 5400; tier 18 (Myth) starts here and has no upper limit
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let LANGUAGE='fa'; // 'fa' (فارسی) or 'en' (English)

// cups -> tier 0..18 (0 = Bronze III, 17 = Legendary I, 18 = Myth)
function tierOf(cups){
  const c=Math.max(0,cups||0);
  if(c>=TOP) return 18; // Myth
  return Math.floor(c/TIER_SIZE);
}
function rankInfo(cups){
  const t=tierOf(cups);
  if(t===18) { // Myth tier
    const name_fa='اسطوره', name_en='Myth';
    return {tier:18, league:'myth', leagueName:LANGUAGE==='fa'?name_fa:name_en, division:0,
            label:LANGUAGE==='fa'?name_fa:name_en, cupsInTier:Math.max(0,cups-TOP), leagueIndex:6};
  }
  const li=Math.floor(t/3), dv=3-(t%3); // league index 0-5; division shown as 3,2,1
  const lg=LEAGUES[li];
  const name_fa=lg.name, name_en=lg.name_en;
  return {tier:t, league:lg.id, leagueName:LANGUAGE==='fa'?name_fa:name_en, division:dv,
          label:(LANGUAGE==='fa'?name_fa:name_en)+' '+dv, cupsInTier:(cups||0)%TIER_SIZE, leagueIndex:li};
}

// Points for one finished match.
// result: {players:2|3|4, rank:1..players, turns:int, oppLeague:0..5 (average opponent league index)}
// Returns signed integer cups delta.
function matchDelta(r){
  const opp=clamp(Math.round(r.oppLeague||0),0,5);
  const turns=Math.max(0,r.turns||0);
  const winBase=20+Math.round(opp*3)+Math.min(5,Math.floor(turns/20)); // 20..40
  const lossBase=-(12+Math.round(opp*0.8));                              // -12..-16
  if(r.players===2) return r.rank===1?winBase:lossBase;
  if(r.players===3) return r.rank===1?winBase:(r.rank===2?0:lossBase);   // PROPOSAL: 2nd place 0
  // 4 players
  if(r.rank===1) return winBase;
  if(r.rank===2) return 5+Math.round(opp);                               // 5..10
  if(r.rank===3) return -4;                                              // PROPOSAL
  return lossBase;                                                       // last place
}

// Set UI language: 'fa' or 'en'
function setLanguage(lang){
  LANGUAGE=lang==='en'?'en':'fa';
}

// Coins: only for a win (rank 1), 6..9 by opponent league. Never subtracted.
function coinDelta(r){
  if(r.rank!==1) return 0;
  const opp=clamp(Math.round(r.oppLeague||0),0,5);
  return Math.round(6+opp*0.6);                                          // 6..9
}

// Apply a result to a profile; never goes below 0; returns {profile, delta, before, after, promoted}
function applyResult(profile,r){
  const before=rankInfo(profile.cups).tier;
  const delta=matchDelta(r);
  const cups=clamp((profile.cups||0)+delta,0,TOP);
  const after=rankInfo(cups).tier;
  const coins=Math.max(0,(profile.coins||0)+coinDelta(r));
  const p=Object.assign({},profile,{cups, coins, played:(profile.played||0)+1,
    wins:(profile.wins||0)+(r.rank===1?1:0), best:Math.max(profile.best||0,cups)});
  return {profile:p, delta, before, after, promoted:after>before, demoted:after<before};
}

const KEY='gm_profile';
const DEFAULT_PROFILE={name:'',avatar:0,cups:0,coins:0,played:0,wins:0,best:0,language:'fa'};
function loadProfile(store){
  store=store||(typeof localStorage!=='undefined'?localStorage:null);
  try{ const raw=store&&store.getItem(KEY); return Object.assign({},DEFAULT_PROFILE,raw?JSON.parse(raw):{}); }
  catch(e){ return Object.assign({},DEFAULT_PROFILE); }
}
function saveProfile(p,store){
  store=store||(typeof localStorage!=='undefined'?localStorage:null);
  try{ store&&store.setItem(KEY,JSON.stringify(p)); return true; }catch(e){ return false; }
}

const api={coinDelta,LEAGUES,TOP,TIER_SIZE,tierOf,rankInfo,matchDelta,applyResult,loadProfile,saveProfile,DEFAULT_PROFILE,setLanguage,LANGUAGE};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
else root.GMLeague=api;
})(typeof window!=='undefined'?window:globalThis);
