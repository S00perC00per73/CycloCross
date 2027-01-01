// The championship: calendar, points and standings. Rules only, no graphics, so it carries over to Unity like sim.js.
// the rounds, in the order the races are ridden in the 2026-27 season
export const CALENDAR=['koppenberg','tabor','koksijde','loenhout','zolder','gavere','namur','diegem','baal','zonhoven','hoogerheide','hulst'];
const BEFORE=['koppenberg','tabor','koksijde','namur','zonhoven','diegem','baal','gavere']; // the order up to version 0.39
// a championship keeps its own order, so a new calendar never repeats or skips a course in one that has begun
export const rounds=S=>S?.order||CALENDAR;
// (one that has begun keeps the courses it started with). One saved before orders were kept: what has been raced stays, and the rest follows the calendar
export const adopt=S=>{if(S&&!S.res.length)S.order=[...CALENDAR];if(S&&!S.order){const d=BEFORE.slice(0,S.res.length);S.order=[...d,...CALENDAR.filter(c=>!d.includes(c))]}return S};
// rival k (1 to 19). Made-up names. Rider 0 is the player
export const NAMES=['You','Bartel Modderbeke','Fons Kasseyman','Gust Ploegmaere','Jelmer Slykhoven','Wannes Zandwever','Tijmen Klauterinckx','Lowie Spaeckers','Arne Bandenier','Sybren Pedaelsma','Casper Bochtstra','Florimond Vetlaers','Berend Tandwielens','Kobe Regenslager','Dries Mistgaerde','Hannes Koersmaet','Stijn Veldrydt','Jorrit Slipstra','Maarten Greppelmans','Sander Natteweyde'];
// 20 for a win, 15 for second, 14 for third, then one fewer for each place, down to 1 for 16th
export const points=p=>p===1?20:Math.max(0,17-p);
const rand=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
// res: for each round raced, the rider numbers in finishing order
export const season=(laps,n,seed)=>({v:1,laps,n,seed,order:[...CALENDAR],res:[]});
export const valid=S=>!!S&&S.v===1&&(S.laps===1||S.laps===3)&&S.n>=2&&S.n<=NAMES.length&&Array.isArray(S.res)&&S.res.length<=CALENDAR.length&&S.res.every(r=>Array.isArray(r)&&r.length===S.n&&new Set(r).size===S.n&&r.every(k=>Number.isInteger(k)&&k>=0&&k<S.n))&&(!S.order||Array.isArray(S.order)&&S.order.length>0&&S.res.length<=S.order.length&&new Set(S.order).size===S.order.length&&S.order.every(c=>CALENDAR.includes(c)));
export const finished=S=>S.res.length>=rounds(S).length;
// best first. A tie goes to the rider with more wins, then more second places and so on, then the better last race
export function standings(S){const T=Array.from({length:S.n},(_,k)=>({k,pts:0,at:[]}));for(const r of S.res)r.forEach((k,i)=>{T[k].pts+=points(i+1);T[k].at.push(i+1)});
 const c=(a,p)=>a.at.filter(x=>x===p).length;
 return T.sort((a,b)=>{if(b.pts!==a.pts)return b.pts-a.pts;for(let p=1;p<=S.n;p++){const d=c(b,p)-c(a,p);if(d)return d}return(a.at.at(-1)??a.k)-(b.at.at(-1)??b.k)})}
// how the field lines up and who is strong in the next round: some rivals are better all winter (a little different each championship), but everybody has good and bad days.
// slot[k] = place on the grid, leaders in front. q[k] = 0 for the strongest rival of the day, 1 for the weakest
export function lineup(S){const r=S.res.length,n=S.n,slot=Array(n).fill(0),q=Array(n).fill(0),f=k=>.5*(k-1)/(n-1)+.45*rand(k*3.7+S.seed,91)+.6*rand(k+S.seed,r+1);
 if(r)standings(S).forEach((t,i)=>slot[t.k]=i);else{const g=Math.min(n-1,5);for(let k=1;k<n;k++)slot[k]=k-1<g?k-1:k;slot[0]=g}
 Array.from({length:n-1},(_,i)=>i+1).sort((a,b)=>f(a)-f(b)).forEach((k,i)=>q[k]=i/Math.max(1,n-2));return{slot,q}}
