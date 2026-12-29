(function app(){
'use strict';
const host=document.getElementById('app');
const ico={
  shield:'M12 3 4 6v6c0 4.2 3.6 7.4 8 9 4.4-1.6 8-4.8 8-9V6L12 3Zm-3.5 9 2.5 2.5 5-5.5',
  warn:'M12 3.5 2.5 20.5h19L12 3.5Zm0 5.5v5m0 3v.1',
  sliders:'M4 7h4m4 0h8M4 17h10m4 0h2M8 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  chev:'M6.5 9.5 12 15l5.5-5.5',
  print:'M6 9V3.5h12V9m0 8.5h2.5v-8h-17v8H6m0-3.5h12v6.5H6z',
  copy:'M9 9h10v11H9zM5 15H4V4h10v1',
  check:'M5 12.5 9.8 17 19 7.5',
  book:'M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v17H7a2.5 2.5 0 0 0-2.5 2.5zm0 0V21m4-13h7m-7 4h5',
  cross:'M5.5 5.5l13 13m-13 0 13-13'
};
const icon=(name,size=14)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ico[name]}"/></svg>`;

const coreKeys='t0_age t0_female t0_edu3 t0_partner t0_alone t0_hhsize dx_htn dx_diab dx_cancr dx_lung dx_heart dx_stroke dx_arthr t0_dx7_count t0_sys5_count rx_htn rx_dm rx_lung t0_rx3_count planned_interval_yr'.split(' ');
const items='q_walk q_dress q_bath q_bed q_eat q_toilet q_pain q_fall q_sleep q_effort_fatigue q_depressed q_lonely q_sight q_hearing q_health'.split(' ');
const examples=[
  [72,1,1,0,1,1,1,1,0,0,0,0,1,3,3,1,1,0,2,2],
  [53,1,3,1,0,2,1,0,0,0,0,0,1,2,2,1,0,0,1,2],
  [75,0,1,0,1,1,1,0,1,1,0,0,0,3,3,1,0,1,2,2]
];
const regions='GLOBAL CHINA_CHARLS USA_HRS UK_ELSA EUROPE_SHARE KOREA_KLOSA LATAM_MHAS'.split(' ');
const engine=window.TriageEngine;
const anonymous=new URLSearchParams(location.search).get('anon')==='1';
const shiftedScope='pooled_intercept_shifted_reference_no_local_coverage_guarantee';
const cl=['I','B','D'];

let bundle,example=1,core,options={engine:'ft',region:'GLOBAL',alpha:'0.10',cost:0,quota:20};
let draftOpts=null,openMenu=null,canvasTab='visual';
let selfRespondent=true,independent=true,active=false,attempted=false,copiedFlag=false;
let history=[],answers=[],extended=[],comparison=[],force=false,fault=null,testing=null,demo=false;

const t=(key,values={})=>window.I18N.en[key].replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(values,k)?values[k]:m);
const pct=n=>(100*n).toFixed(1)+'%';
const curr=()=>history[history.length-1];
const tone=r=>r.zone.startsWith('Red')?'Red':r.zone==='Green'?'Green':'Amber';
const setText=r=>r.set.length?'{'+r.set.join(', ')+'}':'∅';
const label=r=>r.zone==='Terminal-Amber'?t('terminal'):t(tone(r));
const stratumCode=r=>r.zone==='Terminal-Amber'?t('codeTerminal'):r.zone.startsWith('Red')?t('codeRed',{z:r.zone.toUpperCase()}):r.zone==='Green'?t('codeGreen'):t('codeAmber');
const qname=n=>t('shortQ').split(',')[n];
const questionAt=i=>bundle.universal_nested_prefix_3[i];
const scaled=id=>id>=12;
const word=(id,val)=>val===null?t('declined'):scaled(id)?t('scale').split(',')[Math.round(4*val)]:t(val===0?'optNo':'optYes');
const btn=(action,text,cls='',args='')=>`<button type="button" class="${cls}" data-action="${action}" ${args}>${text}</button>`;

function customSelect(menuId,entries,currentVal,extraCls=''){
  const found=entries.find(([v])=>v===currentVal)||entries[0];
  const isOpen=openMenu===menuId;
  return `<div class="cSelect ${extraCls} ${isOpen?'open':''}" data-menu-wrap="${menuId}">
    <button type="button" class="cSelectTrigger" data-action="toggleMenu" data-menu="${menuId}" aria-haspopup="listbox" aria-expanded="${isOpen}">
      <span class="cSelectText">${found[1]}</span>
      <span class="cSelectChev">${icon('chev',12)}</span>
    </button>
    <div class="cSelectMenu" role="listbox">
      ${entries.map(([v,txt])=>{
        const sel=v===currentVal;
        const enc=v===null?'null':String(v);
        return `<button type="button" role="option" aria-selected="${sel}" class="cSelectOpt ${sel?'selected':''}" data-action="pickMenu" data-menu="${menuId}" data-opt="${enc}">
          <span>${txt}</span>${sel?icon('check',12):''}
        </button>`;
      }).join('')}
    </div>
  </div>`;
}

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

function showOutOfScope(){
  if(!selfRespondent||!independent)return true;
  if(core[0]!==null&&core[0]<45)return true;
  if(attempted&&core[13]<2)return true;
  return false;
}

function eligibility(){
  return showOutOfScope()?`<div class="outOfScope" role="alert"><strong>${icon('warn',14)}${t('outside')}</strong><p>${t('eligibility')}</p></div>`:'';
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
  history=[];comparison=[];fault=null;
  if(!active)return;
  if(!valid()){
    active=false;
    if(!outside())fault='required';
    return;
  }
  try{
    for(let i=0;i<=answers.length;i++){
      history.push(calc(answers.slice(0,i)));
      if(curr().stop){answers=answers.slice(0,i);break;}
    }
    if(force&&curr().stop&&answers.length<3){
      comparison=history.slice();
      for(let i=1;i<=extended.length;i++)comparison.push(calc(answers.concat(extended.slice(0,i))));
    }
  }catch(e){
    history=[];comparison=[];fault='error';
  }
}

function restart(){
  answers=[];force=false;extended=[];copiedFlag=false;derive();recalc();
}

function load(i){
  example=i;
  openMenu=null;
  selfRespondent=true;
  independent=true;
  if(i>0){
    core=examples[i-1].slice();
    attempted=true;
    active=true;
  }else{
    core=[null,null,null,null,null,null,0,0,0,0,0,0,0,0,0,null,null,null,null,2];
    attempted=false;
    active=false;
  }
  restart();
}

function tenthSplit(probs){
  const tenth=probs.map(x=>Math.floor(1000*x));
  const order=[0,1,2].sort((i,j)=>(1000*probs[j]-tenth[j])-(1000*probs[i]-tenth[i]));
  for(let i=0,rem=1000-tenth.reduce((a,b)=>a+b,0);i<rem;i++)tenth[order[i]]++;
  return tenth.map(v=>(v/10).toFixed(1)+'%');
}

function hundredSplit(probs){
  const hun=probs.map(x=>Math.floor(100*x));
  const order=[0,1,2].sort((i,j)=>(100*probs[j]-hun[j])-(100*probs[i]-hun[i]));
  for(let i=0,rem=100-hun.reduce((a,b)=>a+b,0);i<rem;i++)hun[order[i]]++;
  return hun;
}

function verdict(r){
  return t(tone(r)==='Green'?'greenText':tone(r)==='Red'?'redText':r.stop?'uncertain':'more');
}

function editorialHeader(){
  const shifted=bundle.regional_profiles[options.region][options.engine].q_scope===shiftedScope;
  const status=testing?`<div id="selftest" data-status="pass" role="status">${t('test')} · PASS ${testing.passed}/${testing.total} · ${t('maxError')} ${testing.maxError.toExponential(2)}</div>`:'';
  const engineTag=options.engine==='ft'?t('ftShort'):t('catShort');
  const alphaTag=options.alpha==='0.10'?'α = 0.10':'α = 0.05';
  const costTag=options.cost===0?'λ = 0':'λ = 0.0025';
  const r=curr();
  const savedInfo=r&&r.stop?` · ${t('asked',{x:answers.length})} (${t('saved',{x:3-r.k})})`:'';

  return `${demo?`<div class="sysBanner" role="alert">${icon('warn',14)}<strong>${t('demo')}:</strong><span>${t('demoText')}</span></div>`:''}${status}
  ${anonymous?'<div class="blindBar" role="status">Anonymous Peer-Review Demonstration Copy</div>':''}
  <div class="edWrap">
    <div class="utilityBar">
      <span class="rubricTag">${t('rubric')}</span>
      <div class="utilityLinks">
        ${btn('settings',icon('sliders',13)+`${t('settings')} (${engineTag} · ${alphaTag})`,'utilBtn')}
        <span class="utilSep">·</span>
        ${btn('spec',icon('book',13)+t('specBtn'),'utilBtn')}
        <span class="utilSep">·</span>
        ${btn('copy',icon('copy',13)+(copiedFlag?t('copied'):t('copy')),'utilBtn',r?'':'disabled')}
        <span class="utilSep">·</span>
        ${btn('print',icon('print',13)+t('print'),'utilBtn',r?'':'disabled')}
      </div>
    </div>

    <header class="journalMast">
      <div class="mastTitles">
        <h1>${t('title')}</h1>
        <p>${t('subtitle')}</p>
      </div>
      <div class="mastRight">
        <span class="mastFieldLabel">${t('region')}</span>
        ${customSelect('region',regions.map(x=>[x,t(x)]),options.region,'regionSelect')}
      </div>
    </header>

    <div class="vignetteBar">
      <div class="vignetteGroup">
        <span class="vignetteLabel">${t('synthetic')}</span>
        ${[1,2,3].map(i=>btn('example',`<b>0${i}</b>${t('v'+i)}`,'vigBtn',`title="${t('v'+i+'tip')}" data-val="${i}" aria-pressed="${example===i}"`)).join('')}
        ${btn('reset',t('blank'),'resetLink')}
      </div>
      <div class="metaReadout">
        ${shifted?`<span class="shiftNoteTag" title="${t('shiftedDetail')}">${t('shifted')}</span>`:''}
        <span>${engineTag} · ${alphaTag} · ${costTag} · ${t('top',{x:options.quota})}${savedInfo}</span>
      </div>
    </div>
  </div>`;
}

function renderInquirySection(){
  const r=curr(),locked=r&&r.stop;
  if(!r)return '<div id="interviewSlot"></div>';
  const stepNodes=[0,1,2,3].map(i=>{
    const done=i<=answers.length;
    const isAct=!locked&&i===answers.length+1;
    const cls=done?'done':isAct?'active':'';
    const txt=i===0?'S0 Chart':`Q${i} ${qname(questionAt(i-1)).split(' ')[0]}`;
    return `<span class="stepPill ${cls}">${txt}${done?' ✓':''}</span>`;
  }).join('');

  const prevRows=answers.map((v,j)=>{
    const id=questionAt(j);
    return `<div class="answeredItem">
      <span>Q${j+1} · ${qname(id)}</span>
      <strong>${word(id,v)}</strong>
      ${btn('edit',t('clear'),'reviseBtn',`data-val="${j}"`)}
    </div>`;
  }).join('');

  let activeBlock='';
  if(locked){
    const stTitle=r.k===3?t('complete'):tone(r)==='Amber'?t('capped'):t('stopped');
    const stDesc=r.k===3?verdict(r):t('saving',{k:r.k,x:3-r.k});
    activeBlock=`<div class="stoppedCallout ${tone(r)}"><strong>${stTitle}</strong><p>${stDesc}</p></div>`;
  }else{
    activeBlock=promptBlock(r.k,false);
  }

  const after=r.k+(locked?0:1);
  let omitted='';
  for(let i=after;i<3;i++){
    omitted+=`<div class="omittedLine"><span>Q${i+1} · ${qname(questionAt(i))}</span><span>${t(locked?tone(r)==='Amber'?'costBypass':'bypass':'notYet')}</span></div>`;
  }

  let gainHtml='';
  if(!locked&&r.gains&&options.engine==='ft'){
    const vals=Array.from(r.gains,(x,i)=>({x,i})).filter(o=>Number.isFinite(o.x)&&!bundle.universal_nested_prefix_3.slice(0,r.k).includes(o.i)).sort((a,b)=>b.x-a.x).slice(0,3);
    if(vals.length){
      const hi=Math.max(...vals.map(o=>Math.abs(o.x)),1e-12);
      gainHtml=`<div class="gainMini">
        <div class="gainMiniTitle">${t('gain')}</div>
        ${vals.map(o=>`<div class="gainLine">
          <span>${qname(o.i)}</span>
          <span class="gainBarBg"><b class="gainBarFg ${o.x<0?'neg':''}" style="width:${(100*Math.abs(o.x)/hi).toFixed(1)}%"></b></span>
          <span class="gainNum">${o.x>=0?'+':''}${o.x.toFixed(4)}</span>
        </div>`).join('')}
      </div>`;
    }
  }

  let counterHtml='';
  if(locked&&r.k<3){
    counterHtml=`<label class="counterCheck"><input type="checkbox" id="force"${force?' checked':''}><span>${t('force')}</span></label>`;
    if(force){
      const extRows=extended.map((v,j)=>{
        const idx=answers.length+j,id=questionAt(idx);
        return `<div class="answeredItem">
          <span>Q${idx+1} · ${qname(id)}</span>
          <strong>${word(id,v)}</strong>
          ${btn('edit2',t('clear'),'reviseBtn',`data-val="${j}"`)}
        </div>`;
      }).join('');
      counterHtml+=`<div class="counterPanel">
        <small>${t('compareHint')}</small>
        ${extRows}
        ${answers.length+extended.length===3?`<div style="font-size:12px;font-weight:600;padding-top:4px">${t('forceFinish')}</div>`:promptBlock(answers.length+extended.length,true)}
      </div>`;
    }
  }

  return `<div class="inquiryBlock" id="interviewSlot">
    <div class="edSecHead">
      <h2>${t('sec3')}</h2>
      <span class="edSecMeta">${t('asked',{x:answers.length})}</span>
    </div>
    <div class="stepStrip">${stepNodes}</div>
    ${prevRows}
    ${activeBlock}
    ${omitted}
    ${gainHtml}
    ${counterHtml}
  </div>`;
}

function leftRail(){
  const toggle=(i,opts)=>`<div class="inlineToggle" role="group" aria-label="${t(coreKeys[i])}">${opts.map(([v,txt])=>btn('field',t(txt),'',`data-key="${i}" data-val="${v}" aria-pressed="${core[i]===v}"`)).join('')}</div>`;
  const dxTags=coreKeys.slice(6,13).map((key,j)=>{
    const on=Boolean(core[j+6]);
    return `<label class="dxTag"><input type="checkbox" id="dx${j+6}"${on?' checked':''}><span class="dxMark">${on?'✓':'+'}</span><span>${t(key)}</span></label>`;
  }).join('');
  const aloneText=core[4]===null?t('na'):core[4]?t('aloneYes'):t('aloneNo');
  const r=curr();

  return `<aside class="leftRail" id="chart">
    <div class="edSecHead">
      <h2>${t('sec1')}</h2>
      <span class="edSecMeta">20 VARS</span>
    </div>
    <div class="paramRow">
      <label class="paramLabel" for="f0">${t('t0_age')}</label>
      <span class="numWrap"><input id="f0" type="number" autocomplete="off" inputmode="numeric" min="45" max="100" step="1" value="${core[0]===null?'':core[0]}" placeholder="45–100"><span class="unitText">${t('ageUnit')}</span></span>
    </div>
    <div class="paramRow">
      <span class="paramLabel">${t('t0_female')}</span>
      ${toggle(1,[[1,'female'],[0,'male']])}
    </div>
    <div class="paramRow">
      <span class="paramLabel">${t('t0_edu3')}</span>
      ${customSelect('f2',[[null,t('na')],[1,t('low')],[2,t('middle')],[3,t('high')]],core[2],'inlineSelect')}
    </div>
    <div class="paramRow">
      <span class="paramLabel">${t('t0_partner')}</span>
      ${toggle(3,[[1,'partner'],[0,'single'],[null,'na']])}
    </div>
    <div class="paramRow">
      <label class="paramLabel" for="f5">${t('t0_hhsize')}</label>
      <span class="numWrap"><input id="f5" type="number" autocomplete="off" inputmode="numeric" min="1" max="15" step="1" value="${core[5]===null?'':core[5]}" placeholder="1–15"><span class="unitText">${t('hhUnit')}</span></span>
    </div>
    <div class="paramRow">
      <span class="paramLabel">${t('t0_alone')}</span>
      <span class="autoValue" id="aloneReadout">${aloneText}</span>
    </div>

    <div class="edSecHead spaced">
      <h2>${t('sec2')}</h2>
      <span class="edSecMeta">${t('dxCaption',{a:core[13],b:core[14]})}</span>
    </div>
    <div class="dxCloud">${dxTags}</div>
    ${[15,16,17].map(i=>`<div class="paramRow"><span class="paramLabel">${t(coreKeys[i])}</span>${toggle(i,[[1,'yes'],[0,'no'],[null,'na']])}</div>`).join('')}

    <div class="edSecHead spaced">
      <h2>${t('secCriteria')}</h2>
    </div>
    <div class="scopeList">
      <label class="scopeCheck"><input type="checkbox" id="selfRespondent"${selfRespondent?' checked':''}><span>${t('selfRespondent')}</span></label>
      <label class="scopeCheck"><input type="checkbox" id="independent"${independent?' checked':''}><span>${t('independent')}</span></label>
    </div>

    <div id="eligibility">${eligibility()}</div>
    <div id="faultSlot">${fault?`<p class="faultNote" role="alert">${t(fault)}</p>`:''}</div>
    <div id="evalBtnSlot">${!r?btn('screen',t('screen'),'evalBtn',showOutOfScope()?'disabled':''):''}</div>

    ${renderInquirySection()}
  </aside>`;
}

function promptBlock(i,isCompare){
  const id=questionAt(i),isScale=scaled(id);
  const opts=isScale?t('scale').split(',').map((s,idx)=>[idx/4,`${idx+1} · ${s}`]):[[0,t('optNo')],[1,t('optYes')]];
  const act=isCompare?'answer2':'answer';
  return `<div class="editorialPrompt">
    <div class="promptEyebrow"><span>${t('stepTag',{x:i+1})} · ${qname(id).toUpperCase()}</span><em>${t('ask')}</em></div>
    <h3 class="editorialQuestion">“${t(items[id])}”</h3>
    <div class="edChoices">
      ${opts.map(([v,txt],idx)=>`<button type="button" class="edChoiceBtn ${isScale&&idx===4?'spanFull':''}" data-action="${act}" data-val="${v}">${txt}</button>`).join('')}
      <button type="button" class="edChoiceBtn mutedChoice spanFull" data-action="${act}" data-val="null">${t('declined')}</button>
    </div>
    <small class="promptFootnote">${t('declineNote')}</small>
  </div>`;
}

function trajectoryFigure(mainPath,compPath){
  const activeComp=compPath&&compPath.length>mainPath.length?compPath:null;
  const allVals=mainPath.concat(activeComp||[]).map(r=>r.p[1]).concat([mainPath[0].cutoff]);
  const ceil=Math.max(0.35,Math.min(1,Math.ceil(Math.max(...allVals)*1.26*20)/20));
  const xAt=i=>84+i*108;
  const yTop=36,yBot=136;
  const yAt=v=>yBot-(yBot-yTop)*(Math.min(ceil,Math.max(0,v))/ceil);
  const cutVal=mainPath[0].cutoff;
  const yCut=yAt(cutVal);
  const mainPts=mainPath.map((r,i)=>[xAt(i),yAt(r.p[1])]);
  const compPts=activeComp?activeComp.map((r,i)=>[xAt(i),yAt(r.p[1])]):[];
  const matrixPath=activeComp||mainPath;
  const rows=[['I','#0f766e'],['B','#c2410c'],['D','#57534e']];

  const labelY=(py)=>{
    const above=py-10;
    if(Math.abs(above-yCut)<10&&py>=yCut-2&&py<yBot-16)return py+17;
    return Math.max(27,above);
  };

  return `<div>
    <div class="figHeading">${t('figBTitle')}</div>
    <svg class="pubSvg" viewBox="0 0 448 228" role="img" aria-label="${t('figBTitle')}">
      <circle cx="48" cy="12" r="3.5" fill="#161614"/>
      <text x="57" y="15.5" font-size="10.5" font-weight="600" fill="#292524">${t('legMain')}</text>
      ${activeComp?`<line x1="168" y1="12" x2="186" y2="12" stroke="#78716c" stroke-width="1.8" stroke-dasharray="4 3"/>
      <text x="192" y="15.5" font-size="10.5" fill="#57534e">${t('legComp')}</text>`:''}
      <text x="412" y="15.5" text-anchor="end" font-size="10.5" font-weight="700" fill="#9a3412">${t('threshold',{x:options.quota,c:pct(cutVal)})}</text>
      <line x1="417" y1="12" x2="434" y2="12" stroke="#9a3412" stroke-width="1.4" stroke-dasharray="4 3"/>

      <line x1="44" y1="${yTop}" x2="434" y2="${yTop}" stroke="#e5e0d8" stroke-width="1"/>
      <line x1="44" y1="${((yTop+yBot)/2).toFixed(1)}" x2="434" y2="${((yTop+yBot)/2).toFixed(1)}" stroke="#e5e0d8" stroke-width="1"/>
      <line x1="44" y1="${yBot}" x2="434" y2="${yBot}" stroke="#161614" stroke-width="1.2"/>
      <text x="36" y="${yTop+3.5}" text-anchor="end" font-size="10.5" fill="#57534e">${Math.round(ceil*100)}%</text>
      <text x="36" y="${((yTop+yBot)/2+3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#57534e">${Math.round(ceil*50)}%</text>
      <text x="36" y="${yBot+3.5}" text-anchor="end" font-size="10.5" fill="#57534e">0%</text>

      <line x1="44" y1="${yCut.toFixed(1)}" x2="434" y2="${yCut.toFixed(1)}" stroke="#9a3412" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.78"/>

      ${compPts.length>1?`<polyline points="${compPts.map(p=>p[0]+','+p[1].toFixed(1)).join(' ')}" fill="none" stroke="#78716c" stroke-width="1.8" stroke-dasharray="4 4"/>`:''}
      ${mainPts.length>1?`<polyline points="${mainPts.map(p=>p[0]+','+p[1].toFixed(1)).join(' ')}" fill="none" stroke="#161614" stroke-width="2.5"/>`:''}

      ${[0,1,2,3].map(i=>{
        const x=xAt(i);
        const stepTitle=i===0?'Step 0':`Q${i} ${qname(questionAt(i-1)).split(' ')[0]}`;
        const inMain=i<mainPath.length;
        const isStopNode=inMain&&i===mainPath.length-1&&mainPath[i].stop;
        const inComp=activeComp&&i>=mainPath.length&&i<activeComp.length;
        let marker='';
        if(inMain){
          const [px,py]=mainPts[i];
          const ly=labelY(py);
          const col=isStopNode?'#9a3412':'#161614';
          marker=`<circle cx="${px}" cy="${py.toFixed(1)}" r="${isStopNode?'5.2':'4.3'}" fill="${col}" stroke="#faf8f4" stroke-width="1.8"/>
                  <text x="${px}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${col}" class="paperHalo">${pct(mainPath[i].p[1])}</text>`;
        }else if(inComp){
          const [px,py]=compPts[i];
          const ly=labelY(py);
          marker=`<circle cx="${px}" cy="${py.toFixed(1)}" r="4" fill="#faf8f4" stroke="#78716c" stroke-width="1.8"/>
                  <text x="${px}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#57534e" class="paperHalo">${pct(activeComp[i].p[1])}</text>`;
        }
        return `<text x="${x}" y="155" text-anchor="middle" font-size="10.5" font-weight="${inMain?'700':'500'}" fill="${inMain?'#161614':'#78716c'}">${stepTitle}</text>${marker}`;
      }).join('')}

      <line x1="44" y1="166" x2="434" y2="166" stroke="#e5e0d8" stroke-width="1"/>
      ${rows.map(([clsName,color],rIdx)=>{
        const ry=181+rIdx*17;
        return `<text x="36" y="${ry+3.5}" text-anchor="end" font-size="10" font-weight="700" fill="${color}">${clsName}</text>`+
          [0,1,2,3].map(i=>{
            const x=xAt(i);
            if(i>=matrixPath.length){
              return `<rect x="${x-18}" y="${ry-5.5}" width="36" height="11" rx="1.5" fill="transparent" stroke="#dcd7cd" stroke-width="1"/>`;
            }
            const on=matrixPath[i].set.includes(clsName);
            const isCompCell=i>=mainPath.length;
            return `<rect x="${x-18}" y="${ry-5.5}" width="36" height="11" rx="1.5" fill="${on?color:'transparent'}" opacity="${isCompCell?'0.48':'0.9'}" stroke="${on?color:'#c7c1b6'}" stroke-width="1"/>`;
          }).join('');
      }).join('')}
    </svg>
  </div>`;
}

function pictographFigure(r,parts,hun){
  const dots=[];
  for(let i=0;i<hun[1];i++)dots.push('B');
  for(let i=0;i<hun[0];i++)dots.push('I');
  for(let i=0;i<hun[2];i++)dots.push('D');
  return `<div>
    <div class="figHeading">${t('figATitle')}</div>
    <div class="pictographGrid" role="img" aria-label="${hun[1]} difficulty, ${hun[0]} intact, ${hun[2]} mortality per 100">
      ${dots.map(c=>`<span class="pDot ${c}"></span>`).join('')}
    </div>
    <ul class="pictoLegend">
      <li><span class="swatchLabel"><i class="swatchDot I"></i>${t('I')} (I)</span><strong>${parts[0]} (${hun[0]}/100)</strong></li>
      <li><span class="swatchLabel"><i class="swatchDot B"></i>${t('B')} (B)</span><strong>${parts[1]} (${hun[1]}/100)</strong></li>
      <li><span class="swatchLabel"><i class="swatchDot D"></i>${t('D')} (D)</span><strong>${parts[2]} (${hun[2]}/100)</strong></li>
    </ul>
  </div>`;
}

function ledgerView(){
  const activeComp=comparison&&comparison.length>history.length?comparison:history;
  const allAnswers=answers.concat(extended);
  return `<div>
    <div class="figHeading">${t('ledgerTitle')}</div>
    <table class="threeLineTable">
      <thead>
        <tr>
          <th>${t('colStep')}</th>
          <th>${t('colResp')}</th>
          <th>${t('colPI')}</th>
          <th>${t('colPB')}</th>
          <th>${t('colPD')}</th>
          <th>${t('colSet')}</th>
          <th>${t('colStatus')}</th>
        </tr>
      </thead>
      <tbody>
        ${activeComp.map((stepObj,idx)=>{
          const isMain=idx<history.length;
          const isStop=isMain&&idx===history.length-1&&stepObj.stop;
          const pts=tenthSplit(stepObj.p);
          const itemTitle=idx===0?'Step 0 · Baseline Profile':`Q${idx} · ${qname(questionAt(idx-1))}`;
          const respText=idx===0?'20 Tier-0 variables':word(questionAt(idx-1),allAnswers[idx-1]);
          const statusTxt=isStop?`${t('pathStopped')} (${stepObj.zone})`:isMain?t('pathPrimary'):t('pathCounter');
          return `<tr class="${isStop?'stoppedRow':!isMain?'counterRow':''}">
            <td>${itemTitle}</td>
            <td>${respText}</td>
            <td class="monoCell">${pts[0]}</td>
            <td class="monoCell">${pts[1]}</td>
            <td class="monoCell">${pts[2]}</td>
            <td class="monoCell">${setText(stepObj)}</td>
            <td>${statusTxt}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
    <p style="margin-top:12px;font-size:12px;color:var(--stone-600)">${t('separate')}</p>
  </div>`;
}

function protocolView(){
  const tips=['functionCheck','supportCheck','followCheck'];
  const romans=['i.','ii.','iii.'];
  return `<div class="protocolSpread">
    <div>
      <div class="figHeading">${t('review')}</div>
      <ul class="edProtocolList">
        ${tips.map((k,idx)=>`<li><span class="edRoman">${romans[idx]}</span><span>${t(k)}</span></li>`).join('')}
      </ul>
    </div>
    <div>
      <div class="figHeading">${t('notePreviewTitle')}</div>
      <pre class="notePre">${buildPlainTextSummary()}</pre>
      <div style="margin-top:10px;display:flex;gap:8px">
        ${btn('copy',icon('copy',13)+(copiedFlag?t('copied'):t('copy')),'inkBtn')}
        ${btn('print',icon('print',13)+t('print'))}
      </div>
    </div>
  </div>`;
}

function rightCanvas(){
  const r=curr();
  if(!r){
    return `<section class="pubCanvas" id="results">
      <div class="canvasWaiting">
        <h2>${t('waitTitle')}</h2>
        <p>${t('waitBody')}</p>
      </div>
    </section>`;
  }
  const parts=tenthSplit(r.p);
  const hun=hundredSplit(r.p);
  const tn=tone(r);
  const tagCls=tn==='Green'?'tagGreen':tn==='Red'?'tagRed':'tagAmber';
  const cutTxt=r.priority?t('priority',{x:options.quota,c:pct(r.cutoff)}):t('routine',{x:options.quota,c:pct(r.cutoff)});

  let tabBody='';
  if(canvasTab==='ledger')tabBody=ledgerView();
  else if(canvasTab==='protocol')tabBody=protocolView();
  else tabBody=`<p class="wintonNarrative">
      <strong>${t('wintonLead')}</strong>
      ${t('wintonBody',{b:`<span class="numB">${hun[1]}</span>`,i:`<span class="numI">${hun[0]}</span>`,d:`<span class="numD">${hun[2]}</span>`})}
    </p>
    <div class="figureSpread">
      ${pictographFigure(r,parts,hun)}
      ${trajectoryFigure(history,comparison)}
    </div>
    <div class="clinicalCalloutStrip">
      <span><strong>Clinical interpretation:</strong> ${verdict(r)}</span>
    </div>`;

  return `<section class="pubCanvas" id="results">
    <div class="heroHeader">
      <div class="heroPrimary">
        <span class="heroNumber ${tn}">${parts[1]}</span>
        <div class="heroSummary">
          <div class="stratumRubric">
            <span class="${tagCls}">${stratumCode(r)}</span>
            <span>·</span>
            <span>${t('classes')} C = ${setText(r)}</span>
          </div>
          <h2>${label(r)}</h2>
          <span>${t('heroCaption')}</span>
        </div>
      </div>
      <div class="secondaryProbs">
        <div class="secProbItem pine">
          <small>${t('I')} P(I)</small>
          <strong>${parts[0]}</strong>
        </div>
        <div class="secProbItem">
          <small>${t('D')} P(D)</small>
          <strong>${parts[2]}</strong>
        </div>
      </div>
    </div>

    <div class="canvasNav">
      <div class="tabStrip" role="tablist">
        ${[['visual','tabVisual'],['ledger','tabLedger'],['protocol','tabProtocol']].map(([id,k])=>
          `<button type="button" role="tab" class="edTab" data-action="tab" data-tab="${id}" aria-selected="${canvasTab===id}">${t(k)}</button>`
        ).join('')}
      </div>
      <span class="cutoffInlineNote ${r.priority?'isPriority':''}">${cutTxt}</span>
    </div>

    ${tabBody}
  </section>`;
}

function buildPlainTextSummary(){
  const r=curr();
  if(!r)return '';
  const parts=tenthSplit(r.p);
  const dxNames=coreKeys.slice(6,13).filter((_,i)=>core[i+6]).map(k=>t(k)).join(', ')||'None';
  const qLines=answers.map((v,i)=>`  Q${i+1} (${qname(questionAt(i))}): ${word(questionAt(i),v)}`).join('\n');
  return [
    `${t('printTitle')}`,
    `Reference Profile: ${t(options.region)}`,
    `Configuration: ${options.engine==='ft'?t('ftShort'):t('catShort')} | alpha=${options.alpha} | lambda=${options.cost}`,
    `Baseline: Age ${core[0]} yr | ${t(core[1]?'female':'male')} | Household ${core[5]} (${core[4]?t('aloneYes'):t('aloneNo')})`,
    `Comorbidities (${core[13]}/7): ${dxNames}`,
    `Sequential Inquiry (${t('asked',{x:answers.length})}):`,
    qLines||'  (Concluded at Step 0 baseline chart review)',
    `Stratification: ${label(r)} [${r.zone}] | Conformal Set C = ${setText(r)}`,
    `Probabilities: P(B)=${parts[1]}, P(I)=${parts[0]}, P(D)=${parts[2]} | Reference Cutoff (${options.quota}%): ${pct(r.cutoff)}`
  ].join('\n');
}

function printSummary(){
  const r=curr();
  if(!r)return '';
  return `<div class="printOnly"><pre style="font-family:inherit;white-space:pre-wrap">${buildPlainTextSummary()}\n\n${t('printWarning')}</pre></div>`;
}

function settingsDialog(){
  const d=draftOpts||options;
  const optGroup=(key,labelKey,entries)=>`<div class="dlgGroup"><span class="dlgLabel">${t(labelKey)}</span>
    <div class="dlgOptStack">${entries.map(([v,txt])=>{
      const sel=String(d[key])===String(v);
      return `<button type="button" class="dlgOpt" data-action="draftOpt" data-optkey="${key}" data-optval="${v}" aria-pressed="${sel}">
        <span>${txt}</span>${sel?icon('check',13):''}
      </button>`;
    }).join('')}</div></div>`;
  return `<dialog id="preferences" aria-labelledby="prefs-title">
    <div class="dlgHead">
      <h2 id="prefs-title">${t('settingTitle')}</h2>
      ${btn('cancel',icon('cross',15),'utilBtn',`aria-label="${t('close')}"`)}
    </div>
    <div class="dlgBody">
      ${optGroup('engine','engine',[['ft',t('ft')],['cat',t('cat')]])}
      ${optGroup('alpha','coverage',[['0.10',t('cov90')],['0.05',t('cov95')]])}
      ${optGroup('cost','cost',[[0,t('zero')],[0.0025,t('save')]])}
      <div class="dlgGroup">
        <label class="dlgLabel" for="quota">${t('quota')} <output for="quota">${t('top',{x:d.quota})}</output></label>
        <input id="quota" type="range" min="10" max="30" step="5" value="${d.quota}">
        <div class="tickRow">${[10,15,20,25,30].map(n=>`<span>${n}%</span>`).join('')}</div>
      </div>
      <p class="dlgHint">${t('settingNote')}</p>
    </div>
    <div class="dlgFoot">
      ${btn('cancel',t('cancel'))}
      ${btn('apply',t('apply'),'inkBtn')}
    </div>
  </dialog>`;
}

function specDialog(){
  const shifted=bundle.regional_profiles[options.region][options.engine].q_scope===shiftedScope;
  return `<dialog id="specModal" class="wideModal" aria-labelledby="spec-title">
    <div class="dlgHead">
      <h2 id="spec-title">${t('specTitle')}</h2>
      ${btn('closeSpec',icon('cross',15),'utilBtn',`aria-label="${t('close')}"`)}
    </div>
    <div class="dlgBody">
      <div class="specItem"><h3>${t('specSec1')}</h3><p>${t('specBody1')}</p></div>
      <div class="specItem"><h3>${t('specSec2')}</h3><p>${t('specBody2')}</p></div>
      <div class="specItem"><h3>${t('specSec3')}</h3><p>${t('specBody3')}</p></div>
      <div class="specCallout">
        <strong>${t('artifact')}</strong>
        <p>${t('refit')}</p>
        <p>${t('referenceNote')}</p>
        ${shifted?`<p>${t('shiftedDetail')} ${demo?t('simulated'):''}</p>`:''}
      </div>
    </div>
    <div class="dlgFoot">
      ${btn('closeSpec',t('close'),'inkBtn')}
    </div>
  </dialog>`;
}

function render(){
  const focused=document.activeElement;
  const key=focused&&focused.id;
  document.documentElement.lang='en';
  document.title=t('title');
  host.innerHTML=`${editorialHeader()}
    <main class="edWrap editorialSpread">${leftRail()}${printSummary()}${rightCanvas()}</main>
    <footer class="edWrap edFooter">
      <span class="edFooterLead">${icon('shield',14)}${t('local')}</span>
      <div class="edFooterBody">
        <p>${t('privacy')} ${t('refit')}</p>
        <p>${t('disclaimer')}</p>
      </div>
    </footer>
    ${settingsDialog()}${specDialog()}`;
  if(anonymous){
    host.querySelectorAll('a[href]').forEach(link=>{
      const url=new URL(link.href,location.href);
      if(url.origin!==location.origin||link.hasAttribute('data-repository'))link.remove();
    });
  }
  if(key&&document.getElementById(key))document.getElementById(key).focus({preventScroll:true});
}

function wire(){
  document.addEventListener('click',e=>{
    if(openMenu&&!e.target.closest('[data-menu-wrap]')){
      openMenu=null;
      render();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&openMenu){
      openMenu=null;
      render();
    }
  });

  host.addEventListener('click',e=>{
    const b=e.target.closest('button[data-action]');
    if(!b||b.disabled)return;
    const cmd=b.dataset.action,v=b.dataset.val==='null'?null:Number(b.dataset.val);
    switch(cmd){
      case 'toggleMenu': {
        const m=b.dataset.menu;
        openMenu=openMenu===m?null:m;
        render();
        return;
      }
      case 'pickMenu': {
        const m=b.dataset.menu,raw=b.dataset.opt;
        openMenu=null;
        if(m==='region'){
          options.region=raw;
          if(attempted&&valid())active=true;
          restart();
        }else if(/^f\d+$/.test(m)){
          core[Number(m.slice(1))]=raw==='null'?null:Number(raw);
          example=0;
          if(attempted)active=valid();
          restart();
        }
        render();
        return;
      }
      case 'tab':
        canvasTab=b.dataset.tab;
        render();
        return;
      case 'settings':
        openMenu=null;
        draftOpts=Object.assign({},options);
        render();
        document.getElementById('preferences').showModal();
        return;
      case 'draftOpt': {
        if(!draftOpts)draftOpts=Object.assign({},options);
        const k=b.dataset.optkey,val=b.dataset.optval;
        draftOpts[k]=k==='cost'?Number(val):val;
        const modal=document.getElementById('preferences');
        modal.querySelectorAll(`[data-optkey="${k}"]`).forEach(el=>{
          const on=el.dataset.optval===val;
          el.setAttribute('aria-pressed',String(on));
          const svg=el.querySelector('svg');
          if(on&&!svg)el.insertAdjacentHTML('beforeend',icon('check',13));
          if(!on&&svg)svg.remove();
        });
        return;
      }
      case 'cancel':
        draftOpts=null;
        document.getElementById('preferences').close();
        return;
      case 'spec':
        openMenu=null;
        document.getElementById('specModal').showModal();
        return;
      case 'closeSpec':
        document.getElementById('specModal').close();
        return;
      case 'apply': {
        const qVal=Number(document.getElementById('quota').value);
        const next=Object.assign({},options,draftOpts||options,{quota:qVal});
        const reset=options.engine!==next.engine||options.alpha!==next.alpha||options.cost!==next.cost;
        options=next;
        draftOpts=null;
        document.getElementById('preferences').close();
        if(reset)restart();else recalc();
        break;
      }
      case 'example': load(v);break;
      case 'reset': load(0);break;
      case 'field':
        openMenu=null;
        core[Number(b.dataset.key)]=v;
        example=0;
        if(attempted&&valid())active=true;
        restart();
        break;
      case 'screen':
        openMenu=null;
        attempted=true;
        active=!outside();
        restart();
        break;
      case 'answer':
        openMenu=null;
        if(curr()&&!curr().stop&&answers.length<3){
          answers.push(v);
          recalc();
        }
        break;
      case 'answer2':
        openMenu=null;
        if(force&&curr()&&curr().stop&&answers.length+extended.length<3){
          extended.push(v);
          recalc();
        }
        break;
      case 'edit':
        answers=answers.slice(0,v);
        force=false;
        extended=[];
        recalc();
        break;
      case 'edit2':
        extended=extended.slice(0,v);
        recalc();
        break;
      case 'copy': {
        const txt=buildPlainTextSummary();
        if(txt&&navigator.clipboard&&navigator.clipboard.writeText){
          navigator.clipboard.writeText(txt).then(()=>{copiedFlag=true;render();}).catch(()=>{});
        }
        return;
      }
      case 'print':
        if(curr())window.print();
        return;
      default:return;
    }
    render();
  });

  host.addEventListener('input',e=>{
    const el=e.target;
    if(el.id==='quota'){
      if(draftOpts)draftOpts.quota=Number(el.value);
      const out=host.querySelector('output');
      if(out)out.textContent=t('top',{x:el.value});
    }
    if(el.type!=='number')return;
    core[Number(el.id.slice(1))]=el.value===''?null:Number(el.value);
    example=0;
    if(attempted)active=valid();
    restart();
    host.querySelectorAll('.vigBtn').forEach(b=>b.setAttribute('aria-pressed','false'));
    const aloneNode=host.querySelector('#aloneReadout');
    if(aloneNode)aloneNode.textContent=core[4]===null?t('na'):core[4]?t('aloneYes'):t('aloneNo');
    host.querySelectorAll('[data-action="print"],[data-action="copy"]').forEach(btnEl=>{btnEl.disabled=!curr();});
    const slot=host.querySelector('#interviewSlot');
    if(slot)slot.outerHTML=renderInquirySection();
    const faultSlot=host.querySelector('#faultSlot');
    if(faultSlot)faultSlot.innerHTML=fault?`<p class="faultNote" role="alert">${t(fault)}</p>`:'';
    const evalSlot=host.querySelector('#evalBtnSlot');
    if(evalSlot)evalSlot.innerHTML=!curr()?btn('screen',t('screen'),'evalBtn',showOutOfScope()?'disabled':''):'';
    const oldPrint=host.querySelector('.printOnly');
    if(oldPrint)oldPrint.remove();
    host.querySelector('#results').outerHTML=printSummary()+rightCanvas();
    host.querySelector('#eligibility').innerHTML=eligibility();
  });

  host.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.type==='number'){
      e.preventDefault();
      attempted=true;
      active=!outside();
      restart();
      render();
    }
  });

  host.addEventListener('change',e=>{
    const el=e.target,id=el.id;
    if(el.type==='number')return;
    if(id==='force'){force=el.checked&&Boolean(curr()&&curr().stop&&curr().k<3);extended=[];recalc();}
    else if(id==='selfRespondent'){selfRespondent=el.checked;example=0;restart();}
    else if(id==='independent'){independent=el.checked;example=0;restart();}
    else if(/^dx\d+$/.test(id)){core[Number(id.slice(2))]=Number(el.checked);example=0;if(attempted)active=valid();restart();}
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
      host.innerHTML=`<div id="selftest" class="bootNotice" data-status="pending"><strong>${t('testRun')}</strong></div>`;
      testing=await engine.selftest();
      if(testing.passed!==32||testing.total!==32||!Number.isFinite(testing.maxError))throw Error('Self-test incomplete');
    }
    load(demo?3:1);
    render();
    wire();
  }catch(e){
    host.innerHTML=`<div class="bootNotice" role="alert" id="selftest" data-status="fail"><strong>${t(check?'testError':'loadError')}</strong></div>`;
  }
}
start();
})();
