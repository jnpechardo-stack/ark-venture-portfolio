'use strict';
const E=Engine,KEY='ark-portfolio-v1';
const STAGES=['Idea / being set up','First harvest or first sales','Selling regularly','Growing (more buyers, more volume)','Running well without ARK help'];
const TYPES=['Vegetable production','Livestock or poultry','Food processing','Trading or market link','Water or irrigation','Other'];
const Q={ // plain question, and what a 6 ("strong, real-world evidence") looks like
SF1:['Does this venture fit what ARK stands for: food security for families and communities?','The ARK team can name how it supports Feed Back graduates and has confirmed the fit.'],
SF2:['Does it follow ARK\'s approach and guidance for ventures (how graduates are selected, coached, co-invest)?','The venture follows ARK\'s process and a coach has signed off the plan.'],
SF3:['Is there a person in ARK, the barangay or the LGU who backs it and can open doors?','A named sponsor has agreed to help with introductions, time or a small budget.'],
OV:['How big is the prize: income for graduate families, families reached, and benefit to the community, and how well do we understand it?','An estimate of households and income, checked with a few members and buyers.'],
D1:['Do we know exactly who the buyers or users are, and what they need and will pay for?','At least 10 real buyers or users interviewed or served, and their needs written down.'],
D2:['When buyers see or taste what the venture sells, do they say yes and buy it?','Buyers bought a first batch, or signed up for a regular order.'],
D3:['Do we know how the product reaches buyers (market stall, trader, school, Grab, direct), and have we tried that route?','At least one route has been used for real sales, with the cost known.'],
D4:['Do buyers come back and refer others, and do we keep in touch with them?','Several buyers have re-ordered and the team knows who they are.'],
V1:['Do we know what buyers pay, who pays, and when the money comes in?','A stated price and real receipts from more than one buyer.'],
V2:['Do we know what it costs to produce and deliver, and is there profit left for the families?','Written cost records for a full cycle, showing margin per unit.'],
F1:['Does the group have the land, water, seed, equipment, inputs and money needed to produce at the planned size?','Everything needed for the next cycle is secured and in hand.'],
F2:['Can the group do the critical tasks: planting or raising, harvest, quality, record-keeping, selling?','The group completed a full cycle with its own people and records.'],
F3:['Do the partners it needs (suppliers, buyers, LGU, schools, Grab, ARK coaches) work with it, and want to?','A partner has agreed in writing, or has already bought, supplied or helped.'],
A1:['Compared with other sellers of the same thing, why would buyers choose this one?','Buyers confirmed the difference (price, freshness, reliability) in real choices.'],
A2:['Have we accounted for market changes: prices, new sellers, buyer habits, rules?','Changes were discussed with buyers or traders and the plan was adjusted.'],
A3:['Do trends (weather, food demand, policy, technology) help or hurt it?','A trend was checked with an expert, and the plan adapts to it.'],
A4:['Does it still work given roads, power, water, transport, typhoons and price swings where it operates?','Tested through at least one bad season or disruption, with the result recorded.']};
const ACT={ // what to do about a weak statement
SF1:'Sit down with ARK and write one line on how this venture supports the mission; drop or reshape it if it cannot.',SF2:'Check the venture against ARK\'s approach and have a coach confirm the plan.',SF3:'Ask one senior person (ARK, barangay, LGU) to back it by name.',
OV:'Estimate households, income per household and community benefit, and check with members.',
D1:'Talk to 5 to 10 actual buyers and write down what they need.',D2:'Offer a first batch to buyers and record who buys.',D3:'Try one route to market for real and record the cost per sale.',D4:'Keep a list of buyers and record who re-orders.',
V1:'Record the price and each payment received. Ask buyers what they would pay.',V2:'Keep a cost sheet for one full cycle and work out the margin.',
F1:'List what the group still lacks (water, inputs, equipment, cash) and the cheapest way to close each gap.',F2:'Name the critical tasks and who does each; train for the weakest.',F3:'Meet one buyer, supplier or LGU office that could help and get a written commitment.',
A1:'Compare with 3 other sellers on price and quality; write why buyers pick this one.',A2:'List market shifts and talk to a trader about them.',A3:'List the trends that help or hurt, with sources.',A4:'Plan for a bad season: roads, water, typhoon, price drop.'};
const QSTANCE={rising_star:['Accelerate','Strong evidence and a big prize. Fund growth: more volume, more buyers, more communities.'],promising_concept:['Test, then fund','Big prize but thin evidence. Give a small tranche tied to the weakest statements; release more when they improve.'],safe_play:['Maintain','Works, but the prize is modest. Light support, avoid over-investing, learn from how it runs.'],niche:['Review','Small prize and thin evidence. Check the fit with the group, try one fix, or wind down with care.']};
const QCOL={rising_star:'#3f7d4e',promising_concept:'#d98a1f',safe_play:'#4f7a9a',niche:'#a35a63'};
let D=load(),tab='portfolio',cur=null;
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.ventures))return d}catch(e){}return{ventures:[],weights:{rising_star:35,promising_concept:40,safe_play:20,niche:5},budget:''}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s);const uid=()=>'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const R=v=>E.readiness(v.scores||{});
function nav(){const t=[['portfolio','Portfolio map'],['venture','Score a venture'],['allocate','Resource allocation'],['data','Data and backup']];
  $('#nav').innerHTML=t.map(([k,l])=>`<button data-t="${k}" class="${tab===k?'on':''}">${l}</button>`).join('');
  $('#nav').onclick=e=>{if(e.target.dataset.t){tab=e.target.dataset.t;render()}}}
function chart(list){const W=640,H=400,L=46,B=38,T=12,Rr=12,pw=W-L-Rr,ph=H-T-B,x=v=>L+v/130*pw,y=v=>T+ph-v/10*ph;
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Portfolio map"><rect x="${x(85)}" y="${T}" width="${x(130)-x(85)}" height="${y(7)-T}" fill="#e4f1e6"/><line x1="${x(85)}" x2="${x(85)}" y1="${T}" y2="${T+ph}" stroke="#d98a1f" stroke-dasharray="4"/><line x1="${L}" x2="${L+pw}" y1="${y(7)}" y2="${y(7)}" stroke="#d98a1f" stroke-dasharray="4"/><rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="none" stroke="#e3dde0"/>`;
  const q=(t,xx,yy,a)=>`<text x="${xx}" y="${yy}" font-size="12" fill="#5d5558" text-anchor="${a}">${t}</text>`;
  s+=q('Promising Concept',L+6,T+16,'start')+q('Rising Star',L+pw-6,T+16,'end')+q('Niche',L+6,T+ph-8,'start')+q('Safe Play',L+pw-6,T+ph-8,'end');
  s+=`<text x="${L+pw/2}" y="${H-8}" font-size="13" text-anchor="middle">Evidence (0 to 130)</text><text transform="translate(13 ${T+ph/2}) rotate(-90)" font-size="13" text-anchor="middle">Size of the prize (0 to 10)</text>`;
  const used=[];list.forEach(({v,r},i)=>{let cx=x(r.rr),cy=y(r.ov);while(used.some(u=>Math.hypot(u[0]-cx,u[1]-cy)<20)){cx+=12;cy-=8}used.push([cx,cy]);
    s+=`<g data-open="${esc(v.id)}" class="pt"><circle cx="${cx}" cy="${cy}" r="10" fill="${QCOL[r.quadrant]}" stroke="#fff"/><text x="${cx}" y="${cy+4}" font-size="11" fill="#fff" text-anchor="middle">${i+1}</text></g>`});
  return s+'</svg>'}
function mapped(){return D.ventures.map(v=>({v,r:R(v)})).filter(o=>o.r.quadrant).sort((a,b)=>b.r.ov-a.r.ov||b.r.rr-a.r.rr)}
function pPortfolio(){const m=mapped(),un=D.ventures.filter(v=>!R(v).quadrant);
  if(!D.ventures.length){$('#view').innerHTML=`<div class="card"><h3>No ventures yet</h3><p>Add the first venture on the "Score a venture" tab, or load three clearly marked example ventures to see how it works.</p><button class="btn" id="ex">Load examples (not real ARK data)</button></div>`;$('#ex').onclick=examples;return}
  let h=`<h2>Where the ventures sit</h2>`+(m.length?`<div id="ch">${chart(m)}</div>`:'<p class="muted">Score all of the evidence statements (Desirability, Viability, Feasibility, Adaptability) and the prize to place a venture.</p>');
  h+=`<div class="scroll"><table><tr><th>#</th><th>Venture</th><th>Place</th><th>Stage</th><th class="n">Evidence</th><th class="n">Prize</th><th>Stance</th></tr>`+m.map(({v,r},i)=>`<tr><td>${i+1}</td><td><a href="#" data-open="${esc(v.id)}">${esc(v.name)}</a></td><td>${esc(v.place)}</td><td>${esc(v.stage)}</td><td class="n">${r.rr}/130</td><td class="n">${r.ov}/10</td><td><span class="tag">${QSTANCE[r.quadrant][0]}</span></td></tr>`).join('')+un.map(v=>`<tr><td>–</td><td><a href="#" data-open="${esc(v.id)}">${esc(v.name)}</a></td><td>${esc(v.place)}</td><td>${esc(v.stage)}</td><td colspan="3" class="muted">${R(v).answered}/17 scored, not placed yet</td></tr>`).join('')+'</table></div>';
  if(m.length){const codes=E.READINESS_ITEMS.filter(i=>i.lens!=='OV'),n=m.length;
   h+=`<h2>What is working and what is not, across all ventures</h2><p class="muted">Average score per statement. Red means many ventures are weak on it (4 or less), which points to something ARK can fix for all of them, such as coaching, a buyer link or a cost-tracking habit.</p><div class="scroll"><table class="heat"><tr><th class="l">Statement</th><th>Average</th><th>Ventures weak</th><th>Ventures strong (6+)</th></tr>`+codes.map(c=>{const vals=m.map(o=>o.r.items[c.code]).filter(x=>x!==null),avg=vals.reduce((a,b)=>a+b,0)/(vals.length||1),weak=vals.filter(x=>x<=4).length,strong=vals.filter(x=>x>=6).length;return `<tr><td class="l">${c.code} ${esc(c.label)}</td><td class="${avg<=3.5?'h0':avg>=6?'h2':'h1'}">${avg.toFixed(1)}</td><td>${weak} of ${n}</td><td>${strong} of ${n}</td></tr>`}).join('')+'</table></div>'}
  $('#view').innerHTML=h;wireOpen()}
function wireOpen(){document.querySelectorAll('[data-open]').forEach(e=>e.onclick=ev=>{ev.preventDefault();cur=e.dataset.open;tab='venture';render()})}
function pVenture(){const v=D.ventures.find(x=>x.id===cur)||null;
  const opts=D.ventures.map(x=>`<option value="${esc(x.id)}"${v&&x.id===v.id?' selected':''}>${esc(x.name)}</option>`).join('');
  let h=`<div class="card"><div class="row"><label>Venture<select id="vs"><option value="">Choose…</option>${opts}</select></label><button class="btn alt" id="nw">Add a new venture</button></div></div>`;
  if(!v){$('#view').innerHTML=h;$('#vs').onchange=e=>{cur=e.target.value||null;render()};$('#nw').onclick=newV;return}
  h+=`<div class="card"><div class="row"><label>Name<input id="f_name" value="${esc(v.name)}" maxlength="120"></label><label>Place (barangay, municipality, province)<input id="f_place" value="${esc(v.place)}" maxlength="120"></label>
  <label>Type<input id="f_type" list="types" value="${esc(v.type)}" maxlength="80"><datalist id="types">${TYPES.map(t=>`<option>${esc(t)}`).join('')}</datalist></label>
  <label>Stage<select id="f_stage"><option value="">–</option>${STAGES.map(s=>`<option${s===v.stage?' selected':''}>${esc(s)}</option>`).join('')}</select></label>
  <label>Graduate households involved<input id="f_hh" type="number" min="0" value="${esc(v.households)}" class="w90"></label>
  <label>Scored by<input id="f_by" value="${esc(v.by)}" maxlength="80"></label></div>
  <label>Notes (what is working, what is stuck)<textarea id="f_notes" rows="2" class="full" maxlength="1000">${esc(v.notes)}</textarea></label></div>
  <div class="card" id="live"></div><p class="muted">Score what you can show, not what you hope. 0 none, 2 little (heard it, read it), 4 limited (several sources, no real transactions), 6 strong (real transactions or commitments), 8 very strong (repeated), 10 proven over time.</p><div id="items"></div>
  <button class="btn alt" id="del">Delete this venture</button>`;
  $('#view').innerHTML=h;let lens='',ih='';
  E.READINESS_ITEMS.forEach(it=>{if(it.lens!==lens){lens=it.lens;ih+=`<div class="lens">${esc(E.READINESS_LENSES[lens].name)}</div>`}
    const cur_=(v.scores||{})[it.code];ih+=`<div class="item"><b>${it.code} ${esc(it.label)}</b> <select data-s="${it.code}"><option value="">–</option>${[0,2,4,6,8,10].map(n=>`<option${cur_===n?' selected':''}>${n}</option>`).join('')}</select><div class="q">${esc(Q[it.code][0])}</div><div class="six">A 6 looks like: ${esc(Q[it.code][1])}</div></div>`});
  $('#items').innerHTML=ih;
  const live=()=>{const r=R(v);$('#live').innerHTML=`<b>${r.answered}/17 scored</b> · evidence ${r.rr??'–'}/130 · prize ${r.ov??'–'} · <b>${r.quadrant?QSTANCE[r.quadrant][0]+' ('+esc(r.quadrantName)+')':'not placed yet'}</b>${r.quadrant?`<br><span class="muted">${esc(QSTANCE[r.quadrant][1])}</span>`:''}${r.gaps.length?`<br><b>Push next:</b><ul>${r.gaps.slice(0,3).map(g=>`<li>${g.code} ${esc(g.label)} (${g.score}): ${esc(ACT[g.code])}</li>`).join('')}</ul>`:''}`};
  const fld={f_name:'name',f_place:'place',f_type:'type',f_stage:'stage',f_hh:'households',f_by:'by',f_notes:'notes'};
  for(const[id,k]of Object.entries(fld))$('#'+id).oninput=e=>{v[k]=e.target.value;v.date=new Date().toISOString().slice(0,10);save()};
  $('#items').querySelectorAll('select').forEach(s=>s.onchange=()=>{v.scores=v.scores||{};if(s.value==='')delete v.scores[s.dataset.s];else v.scores[s.dataset.s]=+s.value;v.date=new Date().toISOString().slice(0,10);save();live()});
  $('#vs').onchange=e=>{cur=e.target.value||null;render()};$('#nw').onclick=newV;
  $('#del').onclick=()=>{if(confirm('Delete '+v.name+'? This cannot be undone.')){D.ventures=D.ventures.filter(x=>x!==v);cur=null;save();render()}};live()}
function newV(){const v={id:uid(),name:'New venture',place:'',type:'',stage:'',households:'',by:'',notes:'',date:new Date().toISOString().slice(0,10),scores:{}};D.ventures.push(v);cur=v.id;save();render()}
function pAllocate(){const m=mapped();
  if(!m.length){$('#view').innerHTML='<p>Score at least one venture first.</p>';return}
  const groups={};m.forEach(o=>(groups[o.r.quadrant]=groups[o.r.quadrant]||[]).push(o));
  const W=D.weights,tot=Object.keys(groups).reduce((a,k)=>a+(+W[k]||0),0)||1,B=+D.budget||0;
  let h=`<h2>Resource allocation</h2><p class="muted">A starting point for a conversation, not a rule. Each stance gets a share of the budget that you set; the share is split equally among ventures in that group. The percentages below are placeholders for ARK to change.</p>
  <div class="card row"><label>Budget available (PHP)<input id="bud" type="number" min="0" value="${esc(D.budget)}"></label>${Object.keys(QSTANCE).map(k=>`<label>${QSTANCE[k][0]} %<input type="number" min="0" max="100" data-w="${k}" value="${esc(W[k])}" class="w70"></label>`).join('')}</div>`;
  Object.keys(QSTANCE).filter(k=>groups[k]).forEach(k=>{const g=groups[k],share=(+W[k]||0)/tot,per=B&&g.length?B*share/g.length:0;
    h+=`<h2>${QSTANCE[k][0]} <span class="tag q-${k}">${g.length} venture${g.length>1?'s':''}</span></h2><p>${esc(QSTANCE[k][1])}${B?` Suggested: PHP ${Math.round(per).toLocaleString()} each.`:''}</p>`;
    g.forEach(({v,r})=>{const strong=E.READINESS_ITEMS.filter(i=>i.lens!=='OV'&&r.items[i.code]>=6).slice(0,3).map(i=>i.label).join(', ');
      h+=`<div class="card"><h3><a href="#" data-open="${esc(v.id)}">${esc(v.name)}</a> <span class="muted">${esc(v.place)}${v.households?', '+esc(v.households)+' households':''}</span></h3><p class="muted">Evidence ${r.rr}/130, prize ${r.ov}/10.${strong?' Working: '+esc(strong)+'.':''}</p>${r.gaps.length?`<b>Push next:</b><ul>${r.gaps.slice(0,3).map(g=>`<li>${g.code} ${esc(g.label)} (${g.score}): ${esc(ACT[g.code])}</li>`).join('')}</ul>`:'<p>No weak evidence flagged.</p>'}${v.notes?`<p class="muted">Notes: ${esc(v.notes)}</p>`:''}</div>`})});
  $('#view').innerHTML=h;wireOpen();
  $('#bud').onchange=e=>{D.budget=e.target.value;save();render()};document.querySelectorAll('[data-w]').forEach(i=>i.onchange=()=>{D.weights[i.dataset.w]=+i.value;save();render()})}
const csvc=s=>{s=String(s??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function pData(){$('#view').innerHTML=`<h2>Data and backup</h2><div class="card"><p>Everything is stored in this browser only. Export a backup after each scoring session, and keep it somewhere private. Do not put it in a public place.</p><button class="btn" id="exj">Download backup (JSON)</button> <button class="btn alt" id="exc">Download table (CSV)</button> <button class="btn alt" id="cp">Copy backup text</button><div id="cpm" class="muted"></div></div>
  <div class="card"><label>Restore from a backup file (replaces what is here)<input type="file" id="rs" accept=".json,application/json"></label><label>Or paste backup text<textarea id="pt" rows="3" class="full"></textarea></label><button class="btn alt" id="pr">Restore from pasted text</button><div id="msg" class="muted"></div></div>
  <div class="card"><button class="btn alt" id="ex">Load three example ventures (not real)</button></div>`;
  const dl=async(n,t,m)=>{try{const d=window.claude&&await window.claude.use('downloads');if(d){await d.save({filename:n,data:t});return}}catch(e){}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()};
  $('#exj').onclick=()=>dl('ark-portfolio-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(D,null,1),'application/json');
  $('#exc').onclick=()=>{const codes=E.READINESS_ITEMS.map(i=>i.code),L=[['venture','place','type','stage','households','scored_by','date',...codes,'evidence','prize','stance'].join(',')];
    D.ventures.forEach(v=>{const r=R(v);L.push([v.name,v.place,v.type,v.stage,v.households,v.by,v.date,...codes.map(c=>(v.scores||{})[c]??''),r.rr??'',r.ov??'',r.quadrant?QSTANCE[r.quadrant][0]:''].map(csvc).join(','))});dl('ark-portfolio.csv',L.join('\n'),'text/csv')};
  $('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(D));$('#cpm').textContent='Copied. Paste it into a private note or file.'}catch(x){$('#cpm').textContent='Copy was blocked here. Use the download button, or select the text in the box below.'}};
  const restore=async txt=>{try{const d=JSON.parse(txt);if(!d||!Array.isArray(d.ventures))throw 0;if(!confirm('Replace current data with this backup?'))return;
    d.ventures=d.ventures.map(v=>({id:String(v.id||uid()).slice(0,40),name:String(v.name||'').slice(0,120),place:String(v.place||'').slice(0,120),type:String(v.type||'').slice(0,80),stage:String(v.stage||''),households:v.households??'',by:String(v.by||'').slice(0,80),notes:String(v.notes||'').slice(0,1000),date:String(v.date||'').slice(0,10),scores:Object.fromEntries(E.READINESS_ITEMS.map(i=>[i.code,E.scoreOf((v.scores||{})[i.code])]).filter(p=>p[1]!==null))}));
    d.weights=d.weights||D.weights;D=d;save();$('#msg').textContent='Restored '+d.ventures.length+' ventures.'}catch(x){$('#msg').textContent='That is not a valid backup. Nothing was changed.'}};
  $('#rs').onchange=async e=>restore(await e.target.files[0].text());$('#pr').onclick=()=>restore($('#pt').value);
  $('#ex').onclick=examples}
function examples(){const mk=s=>Object.fromEntries(E.READINESS_ITEMS.map((c,i)=>[c.code,s[i]]));
  // SF1 SF2 SF3 OV D1 D2 D3 D4 V1 V2 F1 F2 F3 A1 A2 A3 A4
  [['EXAMPLE A (not real): vegetable group','Example barangay','Vegetable production',STAGES[3],mk([8,6,6,8,8,8,6,6,8,6,8,8,6,6,6,6,6])],
   ['EXAMPLE B (not real): processing group','Example barangay','Food processing',STAGES[1],mk([6,6,4,8,4,6,2,2,4,2,4,4,2,4,2,4,2])],
   ['EXAMPLE C (not real): poultry group','Example barangay','Livestock or poultry',STAGES[2],mk([6,4,4,4,6,6,6,6,6,6,6,6,6,6,4,4,6])]]
  .forEach(([name,place,type,stage,scores])=>D.ventures.push({id:uid(),name,place,type,stage,households:'',by:'example',notes:'',date:new Date().toISOString().slice(0,10),scores}));save();tab='portfolio';render()}
function render(){nav();({portfolio:pPortfolio,venture:pVenture,allocate:pAllocate,data:pData})[tab]()}
render();
