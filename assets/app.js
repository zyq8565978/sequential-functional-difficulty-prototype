(function app(){
'use strict';
const host=document.getElementById('app');
const ico={
  shield:'M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6L12 3Zm-4 9 3 3 5-6',
  warn:'M12 3 2 21h20L12 3Zm0 6v5m0 3v.1',
  geo:'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12Zm0-9a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  sliders:'M3 7h4m4 0h10M3 17h11m4 0h3M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  globe:'M3 12h18M12 3c6 5 6 13 0 18-6-5-6-13 0-18Zm0 18a9 9 0 1 1 0-18 9 9 0 1 1 0 18',
  next:'M5 12h14m-6-6 6 6-6 6',chev:'M6 9l6 6 6-6',
  print:'M6 9V3h12v6m0 9h3V9H3v9h3m0-4h12v7H6zM17 11.5h1',
  reset:'M4 4v6h6m-6 0a8 8 0 1 1 1 7',check:'M5 12.5 10 17l9-10',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  chart:'M8 5H5v16h14V5h-3M8 3h8v4H8zm0 9h8m-8 4h5',
  ask:'M21 11a9 8 0 0 1-9 8 9 8 0 0 1-4-1l-5 3 1-6a9 8 0 1 1 17-4zm-13 0h.1m3.9 0h.1m3.9 0h.1',
  pulse:'M2 12h5l3-8 4 16 3-8h5',
  care:'M12 21 4 13C-3 6 7-1 12 6c5-7 15 0 8 7l-8 8ZM5 12h4l2-4 2 8 2-4h4',
  cross:'M5 5l14 14M5 19 19 5',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  unknown:'M8 8a4 4 0 1 1 7 3c-1 1-3 2-3 4m0 3v.2',
  person:'M12 12a4.5 4.5 0 1 1 0-9 4.5 4.5 0 1 1 0 9ZM4 21a8 7 0 0 1 16 0',
  clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7v5l4 2',
  edit:'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4',
  school:'M3 10l9-5 9 5-9 5-9-5zm4 3v4l5 2 5-2v-4m4-2v6',
  bars:'M3 5h14M3 12h10M3 19h7'
};
const icon=(name,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ico[name]}"/></svg>`;
const logo=`<svg class="logo" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
<rect width="46" height="46" rx="13" fill="#08645f"/><path d="M9 24h8l5-12 6 22 4-10h5" fill="none" stroke="#f4fffa" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="35" cy="12" r="3" fill="#85dfc0"/></svg>`;
const coreKeys='t0_age t0_female t0_edu3 t0_partner t0_alone t0_hhsize dx_htn dx_diab dx_cancr dx_lung dx_heart dx_stroke dx_arthr t0_dx7_count t0_sys5_count rx_htn rx_dm rx_lung t0_rx3_count planned_interval_yr'.split(' ');
const items='q_walk q_dress q_bath q_bed q_eat q_toilet q_pain q_fall q_sleep q_effort_fatigue q_depressed q_lonely q_sight q_hearing q_health'.split(' ');
const examples=[
 [75,0,1,0,1,1,1,0,1,1,0,0,0,3,3,1,0,1,2,2],
 [53,1,3,1,0,2,1,0,0,0,0,0,1,2,2,1,0,0,1,2],
 [68,1,2,1,0,2,1,1,0,0,0,0,0,2,2,1,1,0,2,2]
];
const regions='GLOBAL CHINA_CHARLS USA_HRS UK_ELSA EUROPE_SHARE KOREA_KLOSA LATAM_MHAS'.split(' ');
const engine=window.TriageEngine;
let lang='zh', bundle, example, core, options={engine:'ft',region:'GLOBAL',alpha:'0.10',cost:0,quota:20};
const anonymous=new URLSearchParams(location.search).get('anon')==='1';
const shiftedScope='pooled_intercept_shifted_reference_no_local_coverage_guarantee';
let selfRespondent,independent,active,history=[],answers=[],extended=[],comparison=[],force=false,fault=null,testing=null,demo=false;
const t=(key,values={})=>window.I18N[lang][key].replace(/\{(\w+)\}/g,(_,k)=>values[k]);
const cl=['I','B','D'];
const pct=n=>(100*n).toFixed(1)+'%';
const curr=()=>history[history.length-1];
const tone=r=>r.zone.startsWith('Red')?'Red':r.zone==='Green'?'Green':'Amber';
const setText=r=>r.set.length?'{'+r.set.join(', ')+'}':'∅';
const label=r=>r.zone==='Terminal-Amber'?t('terminal'):t(tone(r));
const qname=n=>t('shortQ').split(',')[n];
const questionAt=i=>bundle.universal_nested_prefix_3[i];
const scaled=id=>id>=12;
const word=(id,val)=>val===null?t('declined'):scaled(id)?t('scale').split(',')[Math.round(4*val)]:t(val===0?'optNo':'optYes');
const btn=(action,text,cls='',args='')=>`<button type="button" class="${cls}" data-action="${action}" ${args}>${text}</button>`;
const box=(name,arr,val)=>`<select id="${name}">${arr.map(([v,text])=>`<option value="${v===null?'':v}"${val===v?' selected':''}>${text}</option>`).join('')}</select>`;
function derive(){
 core[4]=core[5]===null?null:Number(core[5]===1);
 core[13]=core.slice(6,13).reduce((a,b)=>a+b,0);
 core[14]=Number(Boolean(core[6]||core[10]||core[11]))+core[7]+core[8]+core[9]+core[12];
 const meds=core.slice(15,18);
 core[18]=meds.includes(null)?null:meds.reduce((a,b)=>a+b,0);
}
function outside(){
 return (core[0]!==null&&core[0]<45)||core[13]<2||!selfRespondent||!independent;
}
function eligibility(){
 return outside()?`<div class="outOfScope" role="alert"><strong>${icon('warn',19)}${t('outside')}</strong><p>${t('eligibility')}</p></div>`:'';
}
function valid(){
 return !outside()&&Number.isInteger(core[0])&&core[0]>=45&&core[0]<=100&&Number.isInteger(core[5])&&core[5]>=1&&core[5]<=15;
}
function calc(arr){
 if(!active||!valid()||arr.length>3)throw Error('Assessment blocked');
 const r=engine.evaluate(core.slice(),arr.slice(),Object.assign({},options));
 if(!r||r.k!==arr.length||r.p.length!==3||!r.p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||
    Math.abs(r.p.reduce((a,b)=>a+b,0)-1)>1e-6||!Number.isFinite(r.cutoff)||
    !['Green','Amber','Terminal-Amber','Red-B','Red-D','Red-BD'].includes(r.zone)||
    (r.p[2]>=.85&&r.zone==='Green')||r.set.some(c=>!cl.includes(c)))throw Error('Invalid inference');
 return r;
}
function recalc(){
 history=[]; comparison=[]; fault=null;
 if(!active)return;
 if(!valid()){active=false;if(!outside())fault='required';return;}
 try{
   for(let i=0;i<=answers.length;i++){
     history.push(calc(answers.slice(0,i)));
     if(curr().stop){answers=answers.slice(0,i);break;}
   }
   if(force&&curr().stop&&answers.length<3){
     // Only explicit answer2 clicks can append to extended. No imputation or vignette defaults.
     comparison=history.slice();
     for(let i=1;i<=extended.length;i++)comparison.push(calc(answers.concat(extended.slice(0,i))));
   }
 }catch(e){history=[];comparison=[];fault='error';}
}
function restart(){
 answers=[];force=false;extended=[];derive();recalc();
}
function load(i){
 example=i;selfRespondent=independent=i>0;active=false;
 core=i?examples[i-1].slice():[null,null,null,null,null,null,0,0,0,0,0,0,0,0,0,null,null,null,null,2];
 restart();
}
function mast(){
 const shifted=bundle.regional_profiles[options.region][options.engine].q_scope===shiftedScope;
 const status=testing?`<div id="selftest" data-status="pass" role="status">${t('test')} · PASS ${testing.passed}/${testing.total} · ${t('maxError')} ${testing.maxError.toExponential(2)}</div>`:'';
 return `${demo?`<div class="notice" role="alert">${icon('warn',17)}<strong>${t('demo')}</strong><span>${t('demoText')}</span></div>`:''}${status}
 <header>${anonymous?'<div class="blind" role="status">Anonymous Peer-Review Demonstration Copy</div>':''}
 <div class="wrap head">
   <div class="brand">${logo}<div><h1>${t('title')}</h1><p>${t('subtitle')}</p></div></div>
   <nav aria-label="${t('settings')}">
     <label class="region" title="${t(options.region)}">${icon('geo',17)}<span class="sr">${t('region')}</span>${box('region',regions.map(x=>[x,t(x)]),options.region)}${icon('chev',15)}</label>
     ${btn('settings',icon('sliders',17)+t('settings'),'control')}
     ${btn('lang',icon('globe',17)+t('lang'),'control',`aria-label="${t('language')}"`)}
   </nav>
 </div></header>
 <aside class="wrap research" aria-label="${t('artifact')}">
   <p><strong>${t('artifact')}</strong> ${t('refit')} ${t('referenceNote')}</p>
   ${shifted?`<p id="shiftWarning" role="alert">${icon('warn',18)}<span>${t('shifted')} ${demo?t('simulated'):''}</span></p>`:''}
 </aside>
 <div class="wrap examples">
   <h2>${icon('person',17)}${t('synthetic')}</h2>
   <div class="caseRow">${[1,2,3].map(i=>btn('example',`<b>${i}</b>${t('v'+i)}`,'case',`title="${t('v'+i+'tip')}" data-val="${i}" aria-pressed="${example===i}"`)).join('')}</div>
   ${btn('reset',icon('reset',16)+t('blank'),'subtle')}
   ${btn('print',icon('print',17)+t('print'),'control print',curr()?'':'disabled')}
 </div>`;
}
function dialog(){
 const field=(key,entries)=>`<label><span>${t(key==='alpha'?'coverage':key)}</span>${box(key,entries,options[key])}</label>`;
 return `<dialog id="preferences" aria-labelledby="prefs-title">
 <div class="prefsHead"><h2 id="prefs-title">${t('settingTitle')}</h2>${btn('cancel',icon('cross'),'iconBtn',`aria-label="${t('close')}"`)}</div>
 <div class="prefsBody">
 ${field('engine',[['ft',t('ft')],['cat',t('cat')]])}
 ${field('alpha',[['0.10',t('cov90')],['0.05',t('cov95')]])}
 ${field('cost',[[0,t('zero')],[.0025,t('save')]])}
 <label><span>${t('quota')} <output for="quota">${t('top',{x:options.quota})}</output></span><input id="quota" type="range" min="10" max="30" step="5" value="${options.quota}"></label>
 <div class="marks">${[10,15,20,25,30].map(n=>`<span>${n}%</span>`).join('')}</div>
 <p>${t('settingNote')}</p></div>
 <div class="prefsFoot">${btn('cancel',t('cancel'),'control')}${btn('apply',t('apply'),'primary')}</div></dialog>`;
}
const title=(ic,name,meta='')=>`<div class="cardHead"><h2>${icon(ic,21)}${t(name)}</h2>${meta?`<span class="meta">${meta}</span>`:''}</div>`;
function chart(){
 const number=(i,min,max)=>`<label>${t(coreKeys[i])}<input id="f${i}" type="number" autocomplete="off" inputmode="numeric" min="${min}" max="${max}" step="1" required value="${core[i]===null?'':core[i]}" placeholder="${min}–${max}"></label>`;
 const select=(i,opts)=>`<label>${t(coreKeys[i])}${box('f'+i,opts.map(([v,txt])=>[v,t(txt)]),core[i])}</label>`;
 const segment=(i,opts)=>`<div class="segment" role="group" aria-label="${t(coreKeys[i])}">${opts.map(([v,txt])=>btn('field',t(txt),'',`data-key="${i}" data-val="${v}" aria-pressed="${core[i]===v}"`)).join('')}</div>`;
 const dxList=coreKeys.slice(6,13).map((key,j)=>`<label class="dx"><input type="checkbox" id="dx${j+6}"${core[j+6]?' checked':''}><span>${icon('check',14)}</span>${t(key)}</label>`).join('');
 return `<section class="card chart" id="chart">${title('chart','chart','STEP 0')}
 <div class="body">
   <div class="demog">
     ${number(0,45,100)}
     <div class="field">${t('t0_female')}${segment(1,[[1,'female'],[0,'male']])}</div>
     ${select(2,[[null,'na'],[1,'low'],[2,'middle'],[3,'high']])}
     ${select(3,[[null,'na'],[1,'partner'],[0,'single']])}
   </div>
   <div class="people">${number(5,1,15)}<span>${t('t0_alone')}<b>${t(core[4]===null?'na':core[4]?'yes':'no')}</b></span></div>
   <div class="sub"><h3>${t('dx')}</h3><span>${t('dxCaption',{a:core[13],b:core[14]})}</span></div>
   <div class="diseases">${dxList}</div>
   <div class="sub"><h3>${t('rx')}</h3><span>${t('t0_rx3_count')} ${core[18]===null?'—':core[18]}</span></div>
   <div class="meds">${[15,16,17].map(i=>`<div class="med"><span>${t(coreKeys[i])}</span>${segment(i,[[1,'yes'],[0,'no'],[null,'na']])}</div>`).join('')}</div>
   <label class="baseline"><input type="checkbox" id="selfRespondent"${selfRespondent?' checked':''}>${t('selfRespondent')}</label>
   <label class="baseline"><input type="checkbox" id="independent"${independent?' checked':''}>${t('independent')}</label>
   <div id="eligibility">${eligibility()}</div>
   ${fault?`<p class="hint chartFault" role="alert">${t(fault)}</p>`:''}
   ${btn('screen',t('screen')+icon('next'),'primary all',outside()?'disabled':'')}
 </div></section>`;
}
function progress(){
 const r=curr();
 return `<div class="progress">${[0,1,2,3].map(i=>{
  const complete=r&&i<=answers.length;
  const current=(!r&&i===0)||(r&&!r.stop&&i===answers.length+1);
  return `<div class="${complete?'done':current?'current':''}"><b>${complete?icon('check',16):i}</b><small>${i===0?t('chartShort'):t('step',{x:i})}</small></div>`;
 }).join('')}</div>`;
}
function answerCard(i,isCompare=false){
 const id=questionAt(i), options=scaled(id)?t('scale').split(',').map((s,i)=>[i/4,s]):[[0,t('optNo')],[1,t('optYes')]];
 return `<div class="prompt"><div class="eyebrow"><span>${t('step',{x:i+1})} · ${qname(id)}</span>${t('ask')}</div>
   <h3>${t(items[id])}</h3>
   <div class="choices ${scaled(id)?'scale':''}">
     ${options.concat([[null,t('declined')]]).map(([v,txt])=>btn(isCompare?'answer2':'answer',
      `<b>${v===null?icon('unknown',16):scaled(id)?v*4+1:icon(v===0?'minus':'plus',17)}</b>${txt}`,v===null?'unknown':'',`data-val="${v}"`)).join('')}
   </div><small>${t('declineNote')}</small></div>`;
}
function previous(arr,secondary=false){
 return arr.map((v,j)=>{
  const i=j+(secondary?answers.length:0),id=questionAt(i);
  return `<div class="answered">${icon('check',16)}<span>${i+1} · ${qname(id)}</span><strong>${word(id,v)}</strong>
   ${btn(secondary?'edit2':'edit',icon('edit',15),'iconBtn',`data-val="${j}" aria-label="${t('clear')} ${qname(id)}" title="${t('clear')}"`)}</div>`;
 }).join('');
}
function gains(r){
 if(!r.gains||options.engine!=='ft')return '';
 const values=Array.from(r.gains,(x,i)=>({x,i})).filter(o=>Number.isFinite(o.x)&&!bundle.universal_nested_prefix_3.slice(0,r.k).includes(o.i)).sort((a,b)=>b.x-a.x).slice(0,3);
 if(!values.length)return '';
 const high=Math.max(...values.map(o=>Math.abs(o.x)),1e-12);
 return `<div class="ranking"><h3>${icon('bars',16)}${t('gain')}</h3>${values.map(o=>`<div class="gain"><span>${qname(o.i)}</span><i><b style="width:${100*Math.abs(o.x)/high}%" class="${o.x<0?'negative':''}"></b></i><span>${o.x.toFixed(4)}</span></div>`).join('')}<small>${t('gainNote')}</small></div>`;
}
function interview(){
 const r=curr(),lock=r&&r.stop;
 let body='';
 if(!r)body=`<div class="empty">${icon('chart',36)}<h3>${t('wait')}</h3><p>${t('first')}</p></div>`;
 else if(lock){
  body=`<div class="finish ${tone(r)}">${icon(tone(r)==='Amber'?'clock':'shield',40)}
  <h3>${t(r.k===3?'complete':tone(r)==='Amber'?'capped':'stopped')}</h3>
  <p>${r.k===3?verdict(r):t('saving',{x:3-r.k})}</p></div>`;
 }else body=answerCard(r.k);
 const after=r?r.k+(lock?0:1):0;
 for(let i=after;i<3;i++)body+=`<div class="locked">${icon('lock',15)} ${t('step',{x:i+1})}<small>${t(lock?tone(r)==='Amber'?'costBypass':'bypass':'notYet')}</small></div>`;
 if(r&&!lock)body+=gains(r);
 if(lock&&r.k<3){
   body+=`<label class="compare"><input id="force" type="checkbox"${force?' checked':''}>${t('force')}</label>`;
   if(force)body+=`<div class="comparison"><small>${t('compareHint')}</small>${previous(extended,true)}
   ${answers.length+extended.length===3?`<h3>${t('forceFinish')}</h3>`:answerCard(answers.length+extended.length,true)}
   ${plot(comparison,t('compare'))}</div>`;
 }
 return `<section class="card interview" id="interview">${title('ask','oral',t('asked',{x:answers.length}))}<div class="body">${progress()}${previous(answers)}${body}</div></section>`;
}
function plot(path,heading){
 const pts=path.map((r,i)=>[30+i*86,67-48*r.p[1]]);
 return `<div class="trend"><h3>${heading}</h3>
 <svg viewBox="0 0 318 103" role="img" aria-label="${heading} ${path.map(r=>pct(r.p[1])).join(' ')}">
 <path d="M30 19H288M30 43H288M30 67H288" stroke="#dfe7e8" stroke-dasharray="3 3"/>
 ${pts.length>1?`<polyline points="${pts.map(x=>x.join(',')).join(' ')}" fill="none" stroke="#087d76" stroke-width="2.3" stroke-linejoin="round"/>`:''}
 ${[0,1,2,3].map(i=>{
   const x=30+i*86;
   return `<text x="${x}" y="84" class="${i<path.length?'':'muted'}">Step ${i}</text>`+
    (i<path.length?`<circle cx="${x}" cy="${pts[i][1]}" r="4.3" fill="#087d76" stroke="white" stroke-width="1.5"/>
     <text x="${x}" y="${pts[i][1]-9}" class="value">${pct(path[i].p[1])}</text><text x="${x}" y="100" class="set">${setText(path[i])}</text>`:'');
 }).join('')}</svg></div>`;
}
function verdict(r){
 return t(tone(r)==='Green'?'greenText':tone(r)==='Red'?'redText':r.stop?'uncertain':'more');
}
function distribution(r){
 const tenth=r.p.map(x=>Math.floor(1000*x));
 const order=[0,1,2].sort((i,j)=>(1000*r.p[j]-tenth[j])-(1000*r.p[i]-tenth[i]));
 for(let i=0,missing=1000-tenth.reduce((a,b)=>a+b,0);i<missing;i++)tenth[order[i]]++;
 return `<div class="distribution"><h3>${t('distribution')}</h3>
 <div class="bar">${r.p.map((v,i)=>`<i class="${cl[i]}" style="width:${v*100}%"></i>`).join('')}</div>
 ${cl.map((key,i)=>`<div class="prob"><b class="${key}"></b>${t(key)} <span>${key}</span><strong>${(tenth[i]/10).toFixed(1)}%</strong></div>`).join('')}</div>`;
}
function care(){
 const tips=['functionCheck','supportCheck','followCheck'];
 return `<div class="care"><h3>${icon('care',17)}${t('review')}</h3><ul>${tips.map(key=>`<li>${t(key)}</li>`).join('')}</ul></div>`;
}
function results(){
 const r=curr();
 return `<section class="card results" id="results">${title('pulse','result',options.engine==='ft'?'FT-PrivAFA':'CatBoost')}
 <div class="body">${r?`
 <div class="verdict ${tone(r)}" role="status">
 <div class="lights">${['Red','Amber','Green'].map(c=>`<i class="${tone(r)===c?'on':''}"></i>`).join('')}</div>
 <div><h3>${label(r)} ${tone(r)==='Red'?`<small>${r.zone}</small>`:''}</h3><strong>${verdict(r)}</strong><small>${t('classes')} ${setText(r)} · Step ${r.k}</small></div>
 </div>
 ${distribution(r)}${plot(history,t('trend'))}
 <div class="capacity ${r.priority?'priority':''}"><div><h3>${t('capacity')} · ${t('top',{x:options.quota})}</h3><small>${t('threshold',{x:pct(r.cutoff)})}</small></div>
 <strong>${r.priority?t('priority',{x:options.quota}):t('routine')}</strong>
 <small>${t('separate')}</small></div>${care()}`:`<div class="empty">${icon('pulse',36)}<h3>${t('wait')}</h3><p>${t('waitResult')}</p></div>`}</div></section>`;
}
function printSummary(){
 const r=curr();
 const line=(key,value)=>`<div><b>${key}</b> ${value}</div>`;
 if(!r)return '';
 return `<div class="printOnly"><h2>${t('printTitle')}${example?' · '+t('synthetic'):''}</h2>
 ${line(t('region'),t(options.region))}${line(t('model'),t(options.engine)+' · α '+options.alpha+' · λ '+options.cost)}
 ${line(t('t0_age'),core[0])}${line(t('t0_female'),t(core[1]===null?'na':core[1]?'female':'male'))}
 ${line(t('t0_edu3'),t(['na','low','middle','high'][core[2]||0]))}
 ${line(t('t0_partner'),t(core[3]===null?'na':core[3]?'partner':'single'))}
 ${line(t('t0_hhsize'),core[5])}${line(t('selfRespondent'),t(selfRespondent?'yes':'no'))}${line(t('independent'),t(independent?'yes':'no'))}
 ${line(t('dx'),coreKeys.slice(6,13).filter((k,i)=>core[i+6]).map(k=>t(k)).join(' · ')||'—')}
 ${[15,16,17].map(i=>line(t(coreKeys[i]),t(core[i]===null?'na':core[i]?'yes':'no'))).join('')}
 <h3>${t('oral')} · ${t('asked',{x:answers.length})}</h3>
 ${answers.map((v,i)=>line(t(items[questionAt(i)]),word(questionAt(i),v))).join('')}
 <p>${t('printWarning')}</p></div>`;
}
function render(){
 const focused=document.activeElement;
 const key=focused&&focused.id;
 document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
 document.title=t('title');
 host.innerHTML=`${mast()}<main class="wrap workspace">${chart()}${interview()}${printSummary()}${results()}</main>
 <footer class="wrap"><strong>${icon('shield',17)}${t('local')}</strong><div><p>${t('privacy')}</p><p>${t('disclaimer')}</p></div></footer>${dialog()}`;
 if(anonymous)host.querySelectorAll('a[href]').forEach(link=>{
   const url=new URL(link.href,location.href);
   if(url.origin!==location.origin||link.hasAttribute('data-repository'))link.remove();
 });
 if(key&&document.getElementById(key))document.getElementById(key).focus({preventScroll:true});
}
function go(id){
 const el=document.getElementById(id);
 if(el&&window.innerWidth<1000)el.scrollIntoView({block:'start'});
}
function wire(){
 host.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]');
  if(!b||b.disabled)return;
  const cmd=b.dataset.action,v=b.dataset.val==='null'?null:Number(b.dataset.val);
  const dlg=document.getElementById('preferences');
  let target='';
  switch(cmd){
   case 'settings': dlg.showModal();return;
   case 'cancel': dlg.close();return;
   case 'apply': {
     const read=id=>document.getElementById(id).value;
     const reset=options.engine!==read('engine')||options.alpha!==read('alpha')||options.cost!==Number(read('cost'));
     options=Object.assign({},options,{engine:read('engine'),alpha:read('alpha'),cost:Number(read('cost')),quota:Number(read('quota'))});
     dlg.close();
     if(reset)restart();else recalc();
     break;
   }
   case 'lang': lang=lang==='zh'?'en':'zh';break;
   case 'example': load(v);target='chart';break;
   case 'reset': load(0);target='chart';break;
   case 'field': core[Number(b.dataset.key)]=v;example=0;restart();break;
   case 'screen':active=!outside();restart();target=fault?'chart':'interview';break;
   case 'answer': if(curr()&&!curr().stop&&answers.length<3){answers.push(v);recalc();target=curr()&&curr().stop?'results':'interview';}break;
   case 'answer2': if(force&&curr()&&curr().stop&&answers.length+extended.length<3){extended.push(v);recalc();}break;
   case 'edit':answers=answers.slice(0,v);force=false;extended=[];recalc();break;
   case 'edit2':extended=extended.slice(0,v);recalc();break;
   case 'print': if(curr())window.print();return;
   default:return;
  }
  render();
  if(target)go(target);
  const equivalent=Array.from(host.querySelectorAll('button[data-action]')).find(x=>x.dataset.action===cmd&&x.dataset.val===b.dataset.val&&x.dataset.key===b.dataset.key);
  if(equivalent&&e.detail===0)equivalent.focus({preventScroll:true});
 });
 host.addEventListener('input',e=>{
   const el=e.target;
   if(el.id==='quota')host.querySelector('output').textContent=t('top',{x:el.value});
   if(el.type!=='number')return;
   core[Number(el.id.slice(1))]=el.value===''?null:Number(el.value);
   example=0;restart();
   // Retain the live number inputs and caret, and never show stale downstream results.
   host.querySelectorAll('.case').forEach(b=>b.setAttribute('aria-pressed','false'));
   host.querySelector('.people b').textContent=t(core[4]===null?'na':core[4]?'yes':'no');
   host.querySelector('.print').disabled=!curr();
   const card=host.querySelector('#interview'),old=host.querySelector('.printOnly');
   if(old)old.remove();
   host.querySelector('#results').remove();
   card.outerHTML=interview()+printSummary()+results();
   host.querySelector('#eligibility').innerHTML=eligibility();
   host.querySelector('[data-action=screen]').disabled=outside();
   const msg=host.querySelector('.chartFault');
   if(msg)msg.remove();
   if(fault)host.querySelector('[data-action=screen]').insertAdjacentHTML('beforebegin','<p class="hint chartFault" role="alert">'+t(fault)+'</p>');
 });
 host.addEventListener('keydown',e=>{
   if(e.key==='Enter'&&e.target.type==='number'){
     e.preventDefault();
     host.querySelector('[data-action=screen]').click();
   }
 });
 host.addEventListener('change',e=>{
  const el=e.target,id=el.id;
  if(el.type==='number')return;
  if(id==='region'){options.region=el.value;restart();}
  else if(id==='force'){force=el.checked&&Boolean(curr()&&curr().stop&&curr().k<3);extended=[];recalc();}
  else if(id==='selfRespondent'){selfRespondent=el.checked;example=0;restart();}
  else if(id==='independent'){independent=el.checked;example=0;restart();}
  else if(/^dx\d+$/.test(id)){core[Number(id.slice(2))]=Number(el.checked);example=0;restart();}
  else if(/^f\d+$/.test(id)){core[Number(id.slice(1))]=el.value===''?null:Number(el.value);example=0;restart();}
  else return;
  render();
 });
}
async function start(){
 const check=new URLSearchParams(location.search).get('selftest')==='1';
 try{
   bundle=await engine.ready();
   demo=bundle.bundle_mode==='SYNTHETIC_DEMO_PRE_RELEASE';
   if(!demo&&bundle.bundle_mode!=='VERIFIED_6COHORT_PARAMETER_RELEASE')throw Error('Unknown mode');
   if(check){
     host.innerHTML=`<div id="selftest" class="startup" data-status="pending">${t('testRun')}</div>`;
     testing=await engine.selftest();
     if(testing.passed!==32||testing.total!==32||!Number.isFinite(testing.maxError))throw Error('Self-test incomplete');
   }
   load(demo?3:0);render();wire();
 }catch(e){
   host.innerHTML=`<div class="startup" role="alert" id="selftest" data-status="fail">${t(check?'testError':'loadError')}<br>${window.I18N.en[check?'testError':'loadError']}</div>`;
 }
}
start();
})();
