import * as T from 'three';
import {surface,E,L,EL,loft,kit,terrain,eye,C,lerp,smooth,grain,H,TAU} from './sculpt.js';
export function createModel(){
 const root=new T.Group(),B=kit(root,{iris:[0x5c4b38,.26],pupil:[0x282523,.19],shine:[0xe1dccb,.32],nail:[0x777366,.77],ivory:[0xd4c7a2,.57],fold:[0x685f56,.91],dry:[0x85855e,.94,0,true],stone:[0x948976,.95]});
 terrain(root,B,1.87,1.04,(x,z)=>lerp(C(0x8f805f),C(0x737f53),.38+.15*Math.sin(x*13+z*15)),{height:.16});
 const S=[E([-.31,1.43,0],[.92,.77,.63],[0,0,.035]),E([.36,1.47,0],[.64,.72,.62]),E([.79,1.86,0],[.43,.51,.44]),E([.92,2.10,-.18],[.242,.30,.245]),E([.93,2.10,.18],[.242,.30,.245]),E([1.12,1.83,0],[.32,.40,.31]),E([1.10,1.54,0],[.26,.26,.24])];
 for(let s of [-1,1]){let z=s*.40,u=s*.11;S.push(EL([.49,1.44,z],[.61,.80,z],.263,.229,.17),EL([.61,.85,z],[.59+u,.36,z],.171,.16,.14),E([.61+u,.30,z],[.206,.17,.192]),EL([-.80,1.37,z],[-.87,.81,z],.30,.254,.17),EL([-.87,.85,z],[-.86-u,.34,z],.187,.17,.13),E([-.84-u,.30,z],[.20,.17,.188]));}
 function hide(x,y,z,t,a){let f=grain(x*1.16,y*.8,z*1.32),w=.5+.5*Math.sin(x*23+y*35+1.3*Math.sin(z*19+y*7));return lerp(C(0x615d57),C(0x8c8579),.40+.065*f+.06*w);}
 surface(root,'Asian elephant high-backed body and domed forehead',S,{step:.037,blend:.103,fur:.0013,roughness:.93,bounds:[[-1.46,.13,-.77],[1.46,2.47,.77]]},hide);
 loft(root,'Curving tapered elephant trunk',[[1.25,1.83,0,.227,.22],[1.48,1.52,.02,.178,.168],[1.55,1.17,.05,.133,.132],[1.53,.87,.10,.105,.11],[1.69,.71,.14,.084,.089],[1.93,.78,.17,.065,.066],[2.02,.97,.18,.05,.06]],[0,0,1],(x,y,z,t,a)=>hide(x,y,z).multiplyScalar(.88+.12*smooth(-1,.3,Math.sin(t*TAU*17+.45*Math.cos(a)))),{steps:90,sides:38,roughness:.92});
 // Thick rounded Asian ears, smaller than African elephant ears; pale natural flecks along edges.
 for(let s of [-1,1]){
 loft(root,'Layered rounded Asian elephant ear',[[.82,1.95,s*.29,.22,.16],[.70,1.86,s*.46,.31,.124],[.60,1.69,s*.63,.26,.093],[.65,1.48,s*.64,.141,.052],[.75,1.37,s*.52,.010,.012]],[0,1,0],(x,y,z,t)=>hide(x,y,z).lerp(C(0xa18b7b),smooth(.57,.75,t)*(.14+.22*(grain(x*3,y*3,z*3)>.38))),{steps:49,sides:32,roughness:.92});
 eye(B,[1.139,1.994,s*.294],[.23,.08,s],.033,'iris','pupil','shine',[1,.77,.56]);B.tube('fold',[[1.06,2.036,s*.321],[1.135,2.046,s*.315],[1.19,2.016,s*.28]],.009,20);
 loft(root,'Small gently bent tusk',[[1.18,1.55,s*.22,.067,.065],[1.38,1.43,s*.24,.050,.051],[1.59,1.40,s*.25,.027,.029],[1.70,1.46,s*.255,.006,.006]],[0,1,0],()=>C(0xd6c9a5),{steps:33,sides:24,roughness:.54});
 for(let x of [.61+s*.11,-.84-s*.11])for(let i=-1;i<=1;i++)B.sph('nail',[x+.171,.251,s*.4+i*.085],[.05,.068,.039],[],20);
 }
 loft(root,'Fine elephant tail',[[-1.11,1.51,0,.058,.064],[-1.31,1.22,.04,.045,.043],[-1.37,.78,.07,.027,.029],[-1.27,.60,.13,.020,.021]],[0,0,1],hide,{steps:37,sides:20});B.sph('fold',[-1.25,.55,.14],[.043,.116,.039],[0,0,-.18]);
 for(let i=0;i<15;i++){let x=(H(i,7)-.5)*3.2,z=(H(i,4)-.5)*1.8;if(Math.abs(z)<.58)continue;for(let j=0;j<4;j++)B.leaf('dry',[x,.17,z],[x+.1*Math.cos(j*1.8),.28+H(i,j)*.13,z+.1*Math.sin(j*1.8)],.013,.017);B.ball('stone',[x+.08,.166,z],[.07,.026,.06]);}B.finish();return root;
}
