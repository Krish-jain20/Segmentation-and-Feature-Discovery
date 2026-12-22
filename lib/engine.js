// Segment discovery pipeline, browser port. No dependencies. Tested: see engine.test.mjs.
// Run it in a Web Worker: a full run takes roughly 0.3 to 1 second of solid CPU.
const N=60000,CODES=[997,998,999],WAVES=['January','February','March'];
const FE=[['score','Credit score'],['income','Income ($k)'],['balance','Total balance ($k)'],['cards','Card balance ($k)'],['open','Open accounts'],['age','Oldest account (months)'],['inq','Recent enquiries',1],['late','Late payments',1],['util','Card use (%)'],['newacc','New accounts',1]];
const VALID={score:850,util:100,age:600,open:60,inq:2,late:2,newacc:2};
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function makeData(seed,fault){
  const r=rng(seed),g=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.283185*r()),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
  const X={},y=new Uint8Array(N),w=new Uint8Array(N);for(const f of FE)X[f[0]]=new Float64Array(N);
  for(let i=0;i<N;i++){
    const z=g(),v={score:Math.round(cl(680+58*z,450,850)),income:Math.round(cl(Math.exp(4.35+.6*g()+.12*z),15,800)),balance:Math.round(cl(Math.exp(3.8+.9*g()),1,2000)),cards:Math.round(cl(Math.exp(1.9+.9*g()),0,400)),open:Math.round(cl(17+8*g(),1,60)),age:Math.round(cl(175+75*g(),6,520)),inq:r()<.68?0:r()<.7?1:2,late:r()<.78+.07*cl(z,-2,2)?0:r()<.7?1:2,util:Math.round(cl(42+25*g()-4*z,0,100)),newacc:r()<.6?0:r()<.7?1:2};
    w[i]=i%3;
    let p=.034;
    if(fault==='noise')p=.03;
    else{
      if(v.util>=20&&v.util<48&&v.late===0)p=.02;
      if(v.score>=662&&v.score<698&&v.inq===0)p=fault==='unstable'?(w[i]===2?.045:.001):.009;
    }
    y[i]=r()<p?1:0;
    for(const f of FE){const k=f[0];X[k][i]=r()<.06?(fault==='codes'&&(k==='util'||k==='age')?CODES[r()*3|0]:NaN):v[k]}
  }
  const feats=FE.map(f=>({k:f[0],n:f[1],d:f[2]}));
  if(fault==='leak'){X.status=Float64Array.from(y);feats.push({k:'status',n:'Application status',d:1})}
  if(fault==='copies')for(const c of['b','c']){const k='score_'+c;X[k]=X.score.map(v=>v+Math.round(3*g()));feats.push({k,n:'Credit score, bureau '+c.toUpperCase(),d:1&&0})}
  return{X,y,w,feats}
}
// bin each column: five equal-sized bands, or one band per value
function encode(D){
  D.B=D.feats.map(f=>{const x=D.X[f.k];
    if(f.d){const m=new Uint8Array(N);for(let i=0;i<N;i++)m[i]=x[i]===x[i]?x[i]+1:0;return{m,L:[0,1,2].map(v=>v===0&&f.k!=='status'?'No '+f.n.toLowerCase():f.n+(v===2?' 2+':' '+v))}}
    const s=x.filter(v=>v===v).sort(),q=[.2,.4,.6,.8].map(p=>s[p*s.length|0]),m=new Uint8Array(N);
    for(let i=0;i<N;i++){const v=x[i];m[i]=v===v?1+(v>=q[0])+(v>=q[1])+(v>=q[2])+(v>=q[3]):0}
    const hi=s[s.length-1];
    return{m,L:[`${f.n} under ${q[0]}`,...[0,1,2].map(j=>`${f.n} ${q[j]} to ${q[j+1]}`),`${f.n} ${q[3]} to ${hi}`]}});
  const F=D.B.length,C=[];
  for(let a=0;a<F;a++){C.push([a]);for(let b=a+1;b<F;b++){C.push([a,b]);for(let c=b+1;c<F;c++)C.push([a,b,c])}}
  D.C=C;D.size=count(D,null)
}
// 6x6x6 cube per combination; code 0 means missing and never forms a rule
function count(D,rows){const{B,C}=D,T=new Int32Array(C.length*216),n=rows?rows.length:N;
  C.forEach((c,j)=>{const o=j*216,a=B[c[0]].m,b=c[1]===undefined?null:B[c[1]].m,d=c[2]===undefined?null:B[c[2]].m;
    for(let t=0;t<n;t++){const i=rows?rows[t]:t;T[o+a[i]*36+(b?b[i]*6:0)+(d?d[i]:0)]++}});return T}
function each(D,fn){D.C.forEach((c,j)=>{for(let a=1;a<6;a++)for(let b=c.length>1?1:0;b<(c.length>1?6:1);b++)for(let d=c.length>2?1:0;d<(c.length>2?6:1);d++)fn(j*216+a*36+b*6+d,c,[a,b,d])})}
function posRows(y){const p=[];for(let i=0;i<N;i++)if(y[i])p.push(i);return p}
function search(D,rows,k){const T=count(D,rows),b=rows.length/N,out=[];let best=0;
  each(D,(t,c,v)=>{const s=D.size[t];if(s<N*.01)return;const q=(s*b-T[t])/N;if(q>best)best=q;if(k)out.push({q,s,r:T[t],c,v})});
  if(!k)return best;
  out.sort((a,b)=>b.q-a.q);return{tested:out.length,best,top:out.slice(0,k)}}
function member(D,g){const M=g.c.map(f=>D.B[f].m);return i=>{for(let j=0;j<M.length;j++)if(M[j][i]!==g.v[j])return false;return true}}
function corr(a,b){let n=0,x=0,y=0,xx=0,yy=0,xy=0;for(let i=0;i<N;i+=5){const p=a[i],q=b[i];if(p===p&&q===q){n++;x+=p;y+=q;xx+=p*p;yy+=q*q;xy+=p*q}}return(n*xy-x*y)/Math.sqrt((n*xx-x*x)*(n*yy-y*y))}
const S={
 spec(R){R.D=makeData(R.seed,R.fault);encode(R.D);R.pos=posRows(R.D.y);R.bau=R.pos.length/N;return`${R.D.feats.length} traits, ${N.toLocaleString('en')} people`},
 cuts(R){let m=null;const T=count(R.D,R.pos);each(R.D,(t,c,v)=>{if(c.length>1||R.D.size[t]<N*.01)return;const l=T[t]/R.D.size[t]/R.bau;if(!m||l<m.l)m={l,c,v}});R.v0=m;return`best alone: ${m.l.toFixed(2)}× base rate`},
 combos(R){const o=search(R.D,R.pos,25);R.tested=o.tested;R.best=o.best;R.all=o.top.map(g=>({...g,rate:g.r/g.s,lift:g.r/g.s/R.bau,name:g.c.map((f,j)=>R.D.B[f].L[g.v[j]-1]).join(', ')})).sort((a,b)=>a.lift-b.lift);return`${o.tested.toLocaleString('en')} rules tested`},
 waves(R){const{w,y}=R.D;for(const g of R.all){const is=member(R.D,g),n=[0,0,0],p=[0,0,0];for(let i=0;i<N;i++)if(is(i)){n[w[i]]++;p[w[i]]+=y[i]}g.w=n.map((x,j)=>p[j]/x);g.ok=g.w.every(x=>x<R.bau)}
   R.dropped=R.drop?R.all.filter(g=>!g.ok).length:0;R.segs=(R.drop?R.all.filter(g=>g.ok):R.all).slice(0,6);return`${R.segs.filter(g=>g.ok).length} of ${R.segs.length} hold`},
 drivers(R){const T=count(R.D,R.pos),P=R.pos.length;R.drv=R.D.feats.map((f,a)=>{const j=R.D.C.findIndex(c=>c.length===1&&c[0]===a);let m=0,n=0,L=[];for(let v=1;v<6;v++){const s=R.D.size[j*216+v*36];if(s){const l=Math.log(((T[j*216+v*36]+.5)/P)/((s-T[j*216+v*36]+.5)/(N-P)));L.push([s,l]);m+=s*l;n+=s}}m/=n;return{a,n:f.n,s:L.reduce((t,[s,l])=>t+s*Math.abs(l-m),0)/n}}).sort((a,b)=>b.s-a.s);return`top: ${R.drv[0].n.toLowerCase()}`},
 review(R){
  const D=R.D,g=R.segs,pc=x=>(100*x).toFixed(2)+'%',top=g[0];
  // the written report is a separate artifact, so it can disagree with the tables
  R.rep=top&&{rate:top.rate,lift:R.fault==='typo'?top.lift/2:top.lift};
  const c=[],add=(id,ok,sev,ev)=>c.push({id,ok,sev,ev});
  let sum=0;for(let i=0;i<N;i++)sum+=D.y[i];
  add('base',sum/N===R.bau,'b',`${sum.toLocaleString('en')} replies from ${N.toLocaleString('en')} people is ${pc(R.bau)} in every table.`);
  const T=count(D,R.pos),leak=D.feats.filter((f,a)=>{const j=D.C.findIndex(c=>c.length===1&&c[0]===a);for(let v=1;v<6;v++){const s=D.size[j*216+v*36];if(s>100&&T[j*216+v*36]/s>.9)return true}});
  add('leak',!leak.length,'b',leak.length?`"${leak[0].n}" predicts the reply almost perfectly. It is only known afterwards.`:'No trait predicts the reply suspiciously well.');
  const bad=D.feats.filter(f=>VALID[f.k]&&D.X[f.k].some(v=>v>VALID[f.k]));
  add('codes',!bad.length,'b',bad.length?`${bad.map(f=>f.n).join(' and ')} contain 997 to 999. Those codes mean "missing".`:'Every value is inside its allowed range.');
  const dup=[];for(let a=0;a<D.feats.length;a++)for(let b=a+1;b<D.feats.length;b++)if(!D.feats[a].d&&!D.feats[b].d){const r=corr(D.X[D.feats[a].k],D.X[D.feats[b].k]);if(r>.95)dup.push([D.feats[a].n,D.feats[b].n,r])}
  add('copies',!dup.length,'m',dup.length?`${dup.length} pairs of traits are near copies (correlation ${dup[0][2].toFixed(3)}).`:'No two traits say the same thing.');
  const small=g.filter(x=>x.s*R.bau<30);
  add('size',g.length>0&&!small.length,'b',g.length?`Smallest segment has ${Math.min(...g.map(x=>x.s)).toLocaleString('en')} people.`:'No segment survived.');
  const un=g.filter(x=>!x.ok);
  add('waves',g.length>0&&!un.length,'b',un.length?`${un.length} of ${g.length} rules rise above the base rate in at least one mailing.`:`All ${g.length} rules stay below ${pc(R.bau)} in all three mailings.`+(R.dropped?` ${R.dropped} unstable rules were dropped.`:''));
  const five=R.drv.slice(0,5).map(d=>d.a),hit=top&&top.c.some(a=>five.includes(a));
  add('drv',!!hit,'m',hit?`The top rule uses ${R.D.feats[top.c.find(a=>five.includes(a))].n.toLowerCase()}, one of the five strongest drivers.`:'The top rule uses none of the five strongest drivers.');
  const real=top?top.rate/R.bau:0;
  add('report',top&&Math.abs(R.rep.lift-real)<.005,'m',top?`Report says ${R.rep.lift.toFixed(2)}×. Table says ${pc(top.rate)} ÷ ${pc(R.bau)} = ${real.toFixed(2)}×.`:'Nothing to compare.');
  if(g.length>1){const a=member(D,g[0]),b=member(D,g[1]);let u=0;for(let i=0;i<N;i++)if(a(i)||b(i))u++;R.union=u;add('overlap',true,'m',`The top two hold ${u.toLocaleString('en')} different people, not ${(g[0].s+g[1].s).toLocaleString('en')}.`)}else add('overlap',true,'m','Only one segment, so nothing overlaps.');
  if(top){let lost=R.segs.length>1?0:top.r;if(R.segs.length>1){const a=member(D,g[0]),b=member(D,g[1]);for(const i of R.pos)if(a(i)||b(i))lost++}add('cost',true,'m',`Skipping the top two would also lose about ${lost} replies.`)}else add('cost',true,'m','Nothing to skip.');
  const r=rng(R.seed+99),K=100;let beat=0;const s=new Uint32Array(R.pos.length);
  for(let k=0;k<K;k++){const seen=new Set();while(seen.size<s.length)seen.add(r()*N|0);let i=0;for(const v of seen)s[i++]=v;if(search(D,s,0)>=R.best)beat++}
  R.beat=beat;add('luck',beat<5,'b',`Replies were shuffled ${K} times. Random data matched the best rule ${beat} ${beat===1?'time':'times'}.`);
  R.checks=c;return`${c.filter(x=>x.ok).length} of 11 passed`}
};

const FA=[['none','Nothing','A clean run. The two planted groups should be found, and only the human sign-off should be left.'],
['leak','A leaked column','"Application status" is left in the data. It is only filled in after someone replies, so using it is cheating.'],
['codes','Missing codes left in','The data uses 997, 998 and 999 for "unknown". Here they are treated as real numbers.'],
['copies','Duplicate traits','Credit scores from three bureaus are all included, so one signal counts three times.'],
['unstable','A pattern that flips','One group stays quiet for two mailings, then replies more than average in the third.'],
['typo','A wrong number in the report','The tables are right, but the written report halves the lift.'],
['noise','No real pattern','Replies are pure chance. The search will still return its best rules, because it always does.']];
const FIX={leak:'Ban the column and run again',codes:'Mark the codes as missing and run again',copies:'Keep one bureau and run again',unstable:'Drop unstable rules and run again',typo:'Correct the report and run again'};
const TT=[['base','Base rate','A wrong or shifting definition of "replied"','Recounts replies and compares'],['leak','Leakage','Traits only known after the outcome','Any value where over 90% replied'],['codes','Missing codes','"Unknown" treated as a real number','Values above the allowed maximum'],['copies','Duplicate traits','One signal counted several times','Correlation above 0.95'],['size','Segment size','Rules resting on a handful of people','At least 1% of people and 30 expected replies'],['waves','Stability','A pattern from one lucky mailing','Below the base rate in all three'],['drv','Driver agreement','Rules the wider model does not support','Top rule uses a top-five driver'],['report','Report matches tables','Numbers changed on the way to the slides','Recalculates the lift'],['overlap','Overlap','Counting the same people twice','Counts unique people in the top two'],['cost','Replies lost','Reporting savings and hiding the cost','States the replies given up'],['luck','Better than chance','A search that always finds something','Beats at least 95 of 100 shuffles'],['fair','Fair lending','Rules that stand in for age, race or place','Always needs a person']];

export const STAGES = ['spec', 'cuts', 'combos', 'waves', 'drivers', 'review'];
export const FAULTS = FA.map(([id, label, explain]) => ({ id, label, explain, fix: FIX[id] ?? null }));
export const TESTS = TT.map(([id, name, catches, decides]) => ({ id, name, catches, decides }));

/** Runs every stage in order. onStage(stageId, summary) fires as each one finishes. */
export function runPipeline({ seed = 21, fault = 'none', dropUnstable = false } = {}, onStage) {
  const R = { seed, fault, drop: dropUnstable };
  for (const id of STAGES) { const summary = S[id](R); onStage?.(id, summary); }
  return {
    seed, fault, people: N, waves: WAVES, baseRate: R.bau, rulesTested: R.tested, shufflesThatMatched: R.beat,
    segments: R.segs.map(g => ({ name: g.name, size: g.s, replies: g.r, rate: g.rate, lift: g.lift, waveRates: g.w, stable: g.ok })),
    drivers: R.drv.map(d => ({ name: d.n, strength: d.s })),
    checks: R.checks.map(c => ({ id: c.id, passed: c.ok, severity: c.sev === 'b' ? 'blocker' : 'major', evidence: c.ev })),
  };
}

/** The fair-lending check is always a person's decision, so it is an input here, never computed. */
export function verdict(result, signedOff) {
  const failed = result.checks.filter(c => !c.passed);
  if (failed.some(c => c.severity === 'blocker')) return 'Reject';
  return failed.length || !signedOff ? 'Approve with changes' : 'Approve';
}

/** What the fix button should run next. Returns null when there is nothing to fix. */
export function nextRun(result) {
  if (!FIX[result.fault]) return null;
  return result.fault === 'unstable'
    ? { seed: result.seed, fault: 'unstable', dropUnstable: true }
    : { seed: result.seed, fault: 'none' };
}
