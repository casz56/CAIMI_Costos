(()=>{
'use strict';
let allocation, sim, saved, cacheKey;
function reset(){allocation=null; sim=null; saved=[]; cacheKey=''}
reset();
const e=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const nf=[0,1,2,3].map(d=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:d}));
const n=(v,d=2)=>Number.isFinite(v)?nf[d].format(v):'—';
const fractions=new Intl.NumberFormat('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2});
const cop=v=>Number.isFinite(v)?(cent(v)<0?'−$':'$')+(cent(v)%100?fractions.format(Math.abs(v)):n(Math.abs(v),0)):'—';
const cent=v=>Math.round((v+Math.sign(v)*Number.EPSILON)*100);
const pct=v=>Number.isFinite(v)?n(v*100)+' %':'—';
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);
const field=(name,label,val,max=1e11,step=.01,min=0)=>`<label>${label}<input data-cs="${name}" inputmode="${step===1?'numeric':'decimal'}" type="number" min="${min}" max="${max}" step="${step}" value="${e(val)}" required></label>`;
const opt=(i,s,current,disabled=false)=>`<option value="${e(i)}" ${String(current)===String(i)?'selected':''} ${disabled?'disabled':''}>${e(s)}</option>`;
const select=(id,label,html)=>`<label>${label}<select data-cc="${id}">${html}</select></label>`;
const button=(action,label,main=false)=>`<button type="button" class="btn${main?' primary':''}" data-ca="${action}">${label}</button>`;
const tip=(text,warn=false)=>`<p class="cs-hint${warn?' cs-warn':''}">${text}</p>`;
const metric=(title,v,lead='',style='')=>`<div class="cs-metric ${style}"><span>${title}</span><b>${v}</b><small>${lead}</small></div>`;
const tbl=(labels,rows,title)=>`<div class="cs-scroll" tabindex="0" role="region" aria-label="${title}"><table><thead><tr>${labels.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map((t,k)=>k?`<td>${t}</td>`:`<th scope="row">${t}</th>`).join('')+'</tr>').join('')}</tbody></table></div>`;
function groups(rows){
 const m=new Map();
 for(const r of rows){
  const key=JSON.stringify([r.site,r.code||r.name]);
  if(!m.has(key))m.set(key,{name:r.name||r.code,code:r.code,site:r.site,type:r.type,months:new Map(),amount:0});
  const z=m.get(key),c=cent(r.amount);z.amount+=c;
  z.months.set(r.month,(z.months.get(r.month)||0)+c)
 }
 return Array.from(m.values()).sort((a,b)=>b.amount-a.amount);
}
const cname=c=>[c.code,c.name!==c.code?c.name:'',c.site].filter(Boolean).join(' · ');
const basis=['Unidades de actividad','Horas de apoyo','Minutos de sala','Metros cuadrados','Ciclos de esterilización','Muestras procesadas','Puntos ponderados'];
function startDist(g,k){
 let from=k??g.findIndex(c=>c.amount>0&&/esterilizaci/i.test(c.name));
 if(from<0)from=0;
 const dest=g.flatMap((a,i)=>i!==from?[{i,w:'1'}]:[]).slice(0,2);
 return {from,dest,basis:0,part:'100'};
}
// The largest-remainder method closes every allocation to the cent, including corrections.
function distribute(cents,part,drivers){
 const total=BigInt(Math.abs(cents));
 const transfer=(total*BigInt(cent(part))+5000n)/10000n;
 const weights=drivers.map(d=>BigInt(Math.round(Number(d)*1000)));
 const den=weights.reduce((a,b)=>a+b,0n);
 if(!den)return null;
 const pieces=weights.map((w,i)=>({i,v:transfer*w/den,left:transfer*w%den}));
 let extra=transfer-pieces.reduce((s,p)=>s+p.v,0n);
 for(const p of [...pieces].sort((a,b)=>a.left>b.left?-1:a.left<b.left?1:0)){
  if(extra<=0n)break;p.v++;extra--
 }
 return {transferred:Math.sign(cents)*Number(transfer),shares:pieces.map(p=>Math.sign(cents)*Number(p.v)),weight:Number(den)/1000}
}
function dist(root,ctx,g){
 if(g.length<2){
  root.innerHTML=`<section class="panel"><h2>Se necesitan al menos dos centros</h2>${tip('Amplía los filtros para incluir un centro de apoyo y al menos un destino. Para calcular una prestación individual puedes usar <a href="#costeo">Costeo de servicios</a>.')}</section>`;
  return
 }
 if(!allocation)allocation=startDist(g);
 const a=allocation, origin=g[a.from],total=sum(g,z=>z.amount);
 const chosen=a.dest.map(d=>d.i);
 const lab=`<span class="cs-pill">Escenario de reparto</span>`;
 const opts=(cur,allow)=>g.map((z,i)=>opt(i,cname(z),cur,!allow&&i!==cur&&(i===a.from||chosen.includes(i)))).join('');
 const options=`<div class="cs-disttop">${select('from','Centro de origen',opts(a.from,true))}${select('basis','Base de reparto',basis.map((s,i)=>opt(i,s,a.basis)).join(''))}${field('part','Porción a distribuir (%)',a.part,100,.01,.01)}</div>`;
 const destinations=a.dest.map(({i,w},k)=>`<div class="cs-dest">
 ${select('dest'+k,'Destino '+(k+1),opts(i,false))}
 ${field('w'+k,'Inductor '+(k+1),w,1e9,.001)}
 <div class="cs-meter"><div id="cs-part${k}"></div><div class="cs-track"><i id="cs-fill${k}"></i></div></div>
 <div class="cs-share" id="cs-pay${k}"></div>
 <button type="button" class="btn cs-minus" data-ca="rm${k}" title="Quitar destino ${k+1}" aria-label="Quitar destino ${k+1}" ${chosen.length===1?'disabled':''}>×</button></div>`).join('');
 root.innerHTML=`<div class="cs-stack"><section class="panel">
 <div class="cs-head"><h2>Origen del costo</h2>${lab}</div>
 <p class="cs-copy">Se usa el importe filtrado del período. Confirma que representa un apoyo pendiente de repartir. La simulación conserva intactos los registros originales.</p>${options}
 <div id="cs-summary" class="cs-kpis" aria-live="polite"></div>
 </section><section class="panel">
 <div class="cs-head"><h2>Centros que reciben el apoyo</h2>${chosen.length<g.length-1?button('add','+ Añadir destino'):''}</div>
 <p class="cs-copy">Ingresa la misma unidad de actividad en cada destino. Las ponderaciones iniciales iguales son ilustrativas. Una cantidad cero excluye ese destino del reparto.</p>
 ${destinations}<div class="cs-commands">${button('reset','Restablecer reparto')}${button('download',ctx.icon('download')+' Exportar reparto',true)}</div>
 </section><section class="panel"><h2>Conciliación del período</h2><div id="cs-dist"></div></section></div>`;
 const q=s=>root.querySelector(s),exp=q('[data-ca="download"]');
 let file=null;
 function update(){
  const weights=a.dest.map(d=>+d.w);
  const invalid=!!q('input:invalid')||!weights.some(w=>w>0)||!Number.isSafeInteger(total)||g.some(c=>!Number.isSafeInteger(c.amount));
  const result=invalid?null:distribute(origin.amount,+a.part,weights);
  file=null;exp.disabled=!result;
  a.dest.forEach((d,k)=>{
   const rate=result?weights[k]/result.weight:0;
   q('#cs-fill'+k).style.width=rate*100+'%';
   q('#cs-part'+k).textContent=result?pct(rate):'—';
   q('#cs-pay'+k).textContent=result?cop(result.shares[k]/100):'—'
  });
  const summary=q('#cs-summary'),target=q('#cs-dist');
  if(!result){
   summary.innerHTML='';target.innerHTML=tip('Revisa la porción (0,01 a 100 %), los importes y los inductores. Al menos un destino necesita un inductor positivo. Se admiten hasta tres decimales por inductor.',true);
   q('#cs-pay0').textContent='Revisa los datos';return
  }
  const {transferred:t,shares,weight}=result;
  const moves=[-t,...shares],diff=sum(moves,v=>v);
  const entries=[a.from,...chosen].map((k,j)=>{
   const z=g[k];return [cname(z),j?weights[j-1]:'',j?weights[j-1]*100/weight:'',z.amount/100,moves[j]/100,(z.amount+moves[j])/100]
  });
  const rest=total-origin.amount-sum(chosen,j=>g[j].amount);
  if(g.length>entries.length)entries.push(['Demás centros del filtro','','',rest/100,0,rest/100]);
  entries.push(['Total filtrado',weight,100,total/100,diff/100,(total+diff)/100]);
  summary.innerHTML=metric('Costo de origen',cop(origin.amount/100),n(origin.months.size)+' meses con registros')+
   metric('Transferencia',cop(t/100),n(+a.part)+' % del origen','cs-accent')+
   metric('Saldo en origen',cop((origin.amount-t)/100),'Después del traslado')+
   metric('Diferencia total',cop(diff/100),diff?'Revisar traslado':'Reparto conciliado',diff?'cs-neg':'cs-ok');
  const cols=['Centro','Inductor','Peso','Antes','Traslado','Después'];
  target.innerHTML=`<p class="cs-copy">${basis[a.basis]} · ${n(weight,3)} en total. El movimiento se descuenta del origen y se distribuye según el peso de cada destino.</p>`+
   tbl(cols,entries.map(([name,w,p,...v])=>[e(name),w===''?'—':n(w,3),p===''?'—':n(p)+' %',...v.map(cop)]),'Conciliación del reparto')+
   tip((origin.amount<0?'El centro de origen tiene un ajuste neto negativo. Los destinos reciben una disminución. ':origin.amount===0?'El origen tiene saldo neto cero. ':'')+'Se distribuye un único apoyo entre los destinos seleccionados. Los centavos residuales se asignan a los mayores restos. Los totales incluyen solo los centros y conceptos del filtro.',origin.amount<=0);
  file=[['Simulación de reparto en COP',ctx.source],['Meses',Array.from(new Set(ctx.rows.map(r=>r.month))).sort().join(', ')],['Componentes filtrados',Array.from(new Set(ctx.rows.map(r=>r.category))).join(', ')],['Base de reparto',basis[a.basis]],['Porción (%)',+a.part],['Origen',cname(origin)],['Centavos de diferencia',diff],['Centro','Inductor','Peso (%)','Antes (COP)','Traslado (COP)','Después (COP)'],...entries]
 }
 root.onchange=ev=>{
  const {cc}=ev.target.dataset;if(!cc)return;
  const v=+ev.target.value;
  if(cc==='from')allocation=startDist(g,v);
  else if(cc==='basis'){a.basis=v;a.dest.forEach(d=>d.w='1');ctx.toast('Base cambiada. Revisa los inductores reiniciados en 1.')}
  else a.dest[+cc.slice(4)].i=v;
  dist(root,ctx,g);q('[data-cc="'+cc+'"]')?.focus({preventScroll:true});
 };
 root.oninput=ev=>{
  const {cs}=ev.target.dataset;if(!cs)return;
  if(cs==='part')a.part=ev.target.value;
  else a.dest[+cs.slice(1)].w=ev.target.value;
  update()
 };
 root.onclick=ev=>{
  const k=ev.target.closest('[data-ca]')?.dataset.ca;if(!k)return;
  if(k==='download'){if(file)ctx.csv('ESE-CEO-distribucion',file);return}
  if(k==='add'){
   const i=g.findIndex((z,j)=>j!==a.from&&!chosen.includes(j));if(i<0)return;
   a.dest.push({i,w:'1'})
  } else if(k==='reset')allocation=startDist(g);
  else if(k.startsWith('rm'))a.dest.splice(+k.slice(2),1);
  dist(root,ctx,g);
  q(k==='add'?'[data-cc="dest'+(a.dest.length-1)+'"]':k==='reset'?'[data-cc="from"]':'[data-ca="add"]')?.focus()
 };
 update()
}

const offerings=[
 ['881302','Ecografía de abdomen total',354956],['881332','Ecografía de vías urinarias',214902],
 ['881432','Ecografía obstétrica transvaginal',187332],['881401','Ecografía pélvica ginecológica transvaginal',124958],
 ['881431','Ecografía obstétrica transabdominal',120240],['890250','Ginecobstetricia, primera vez',79042],
 ['890283','Pediatría, primera vez',79000],['890383','Pediatría, control',87400],
 ['890350','Ginecobstetricia, control'],['','Medicina Familiar'],['','Medicina Interna'],['','Psicología'],
 ['','Medicina general'],['','Urgencias'],['','Hospitalización · día cama'],['','Laboratorio · prueba'],
 ['','Imágenes · estudio'],['','Otra prestación']
];
const modes=['Por evento','Capitación','Solo costos'];
const fields=[
 ['q','Demanda elegible',1e6,1],['avail','Cupos físicos',1e6,1],['h','Horas disponibles',1e5],
 ['min','Minutos por atención',1e4,.01,.01],['use','Asistencia (%)',100],['rate','Hora profesional (COP)',1e8],
 ['addh','Horas de pago adicional',1e5],['mat','Insumos por unidad',1e8],['variable','Otros variables por unidad',1e8],
 ['direct','Otros fijos directos'],['fix','De esos fijos, parte adicional'],
 ['pool','Apoyo por distribuir'],['own','Inductor del servicio',1e9,.001],['den','Inductor total',1e9,.001,.001],['ind','Indirectos adicionales'],
 ['loss','Contribución cedida en otra sede'],['inv','Inversión inicial',1e13],
 ['price','Precio por evento',1e8],['net','Reconocimiento (%)',100],['people','Afiliados adicionales',1e7,1],
 ['fee','Cápita neta mensual por afiliado',1e7],['shock','Variación para sensibilidad (%)',100]
];
const include=(k,mode)=>mode===0?!['people','fee'].includes(k):mode===1?!['price','net'].includes(k):!['price','net','people','fee','loss','inv'].includes(k);
const serviceName=j=>offerings[j].slice(0,2).filter(Boolean).join(' · ');
function preset(j=0,mode=0,blank=false){
 const sample={q:8,avail:10,h:4,min:24,use:100,rate:120000,addh:4,mat:j<5?15000:5000,variable:0,direct:60000,fix:60000,pool:0,own:1,den:1,ind:0,loss:0,inv:0,price:offerings[j][2]??'',net:90,people:0,fee:0,shock:10};
 const vals=Object.fromEntries(fields.map(([k])=>[k,blank?'':String(sample[k])]));
 return {j,mode,vals,blank,modified:false,ref:null,title:'',unit:0};
}
function calc(x,mode,vq=1,vp=1,vc=1){
 const events=mode===0,cap=mode===1;
 const hours=Math.floor(60*x.h/x.min+1e-8),physical=Math.min(x.avail,hours);
 const demand=Math.round(x.q*vq),slots=Math.min(physical,demand),q=Math.floor(slots*x.use/100+1e-8);
 const labor=x.h*x.rate,perUnit=(x.mat+x.variable)*vc,variable=q*perUnit;
 const direct=labor+x.direct+variable,indirect=x.pool*(x.own/x.den),absorbed=direct+indirect;
 const fixed=x.addh*x.rate+x.fix+x.ind,incremental=variable+fixed;
 const price=events?x.price*x.net/100*vp:cap?x.fee*vp:0;
 const income=events?q*price:cap?x.people*price:null;
 const margin=events?price-perUnit:cap?price:null;
 const network=income===null?null:income-incremental-x.loss;
 const minPrice=events&&q&&x.net>0?Math.ceil((incremental+x.loss)*10000/(q*x.net)-1e-7)/100:cap&&x.people?Math.ceil((incremental+x.loss)*100/x.people-1e-7)/100:null;
 const threshold=margin>0?Math.ceil((events?fixed+x.loss:incremental+x.loss)/margin-1e-9):null;
 const unit=q?absorbed/q:null;
 return {q,physical,demand,slots,labor,perUnit,variable,direct,indirect,absorbed,incremental,fixed,unit,price,income,margin,network,threshold,minPrice}
}
function result(s){
 const x=Object.fromEntries(Object.entries(s.vals).map(([k,v])=>[k,Number(v)]));
 const mode=s.mode,ev=mode===0,cap=mode===1,fiscal=ev||cap;
 const r=calc(x,mode);
 const d=x.shock/100;
 const cases=[
  ['Base',r],['Demanda −'+n(x.shock)+' %',calc(x,mode,1-d)],['Demanda +'+n(x.shock)+' %',calc(x,mode,1+d)],
  ['Variables +'+n(x.shock)+' %',calc(x,mode,1,1,1+d)]
 ];
 if(fiscal)cases.push([(ev?'Precio':'Cápita')+' −'+n(x.shock)+' %',calc(x,mode,1,1-d)],['Menor ingreso y mayor costo variable',calc(x,mode,1,1-d,1+d)]);
 const label=ev?'Atenciones al equilibrio':'Afiliados al equilibrio';
 const stats=[
  ['Cupos limitados por tiempo y espacio',r.physical,'unidades'],['Atenciones posibles',r.q,'unidades'],
  ['Horas utilizadas',r.q*x.min/60,'h'],['Uso del espacio',x.avail?r.q/x.avail*100:null,'%'],['Uso de horas',x.h?r.q*x.min/(60*x.h)*100:null,'%'],
  ['Honorarios asignados',r.labor],['Otros directos fijos',x.direct],['Variables',r.variable],['Total directo',r.direct],['Apoyos absorbidos',r.indirect],
  ['Costo absorbido',r.absorbed],['Costo absorbido unitario',r.unit],['Fijos adicionales',r.fixed],['Costo incremental',r.incremental],
  ['Costo incremental por unidad',r.q?r.incremental/r.q:null]
 ];
 if(fiscal)stats.push([ev?'Ingreso reconocido por evento':'Cápita por afiliado',r.price],['Ingreso adicional',r.income],
  ['Margen de contribución',r.income-r.variable],['Resultado incremental local',r.income-r.incremental],['Efecto en la red',r.network],
  [label,r.threshold,ev?'atenciones':'afiliados'],[ev?'Precio mínimo por evento':'Cápita mínima por afiliado',r.minPrice],
  ['Inversión inicial',x.inv],['Recuperación simple',x.inv>0&&r.network>0?x.inv/r.network:null,'meses']);
 const headers=['Escenario','Atenciones','Costo unitario','Costo incremental',...(fiscal?['Ingreso adicional','Efecto en red','Equilibrio ('+(ev?'un.':'afil.')+')']:[])];
 const table=cases.map(([t,v])=>[t,v.q,v.unit,v.incremental,...(fiscal?[v.income,v.network,v.threshold]:[])]);
 return {r,cases,stats,headers,table,label,x,ev,cap,fiscal}
}
function resultsHTML(s,output){
 const {r,stats,headers,table,label,x,ev,cap,fiscal}=output;
 const status=r.threshold===null?'Sin aporte positivo':r.threshold<=(ev?r.q:x.people)?'Se alcanza el equilibrio':ev&&r.threshold>r.physical?'Supera la capacidad':'Por debajo del umbral';
 const parts=[['Honorarios',r.labor,'#2457d6'],['Insumos y otros variables',r.variable,'#008578'],['Otros fijos directos',x.direct,'#965ac5'],['Apoyos asignados',r.indirect,'#c87912']];
 const headline=`<div class="cs-hero"><span>Costo absorbido por unidad</span><strong>${cop(r.unit)}</strong><small>${r.q?n(r.q)+' atenciones · '+pct(r.q/r.physical)+' de capacidad':'Sin unidades atendidas para dividir el costo'}</small></div>
 <div class="cs-facts"><div><span>Costo absorbido</span><b>${cop(r.absorbed)}</b></div><div><span>Costo incremental</span><b>${cop(r.incremental)}</b></div>${fiscal?`<div><span>Ingreso adicional</span><b>${cop(r.income)}</b></div>
 <div><span>Efecto en la red</span><b class="${r.network<0?'cs-neg':'cs-ok'}">${cop(r.network)}</b></div>
 <div><span>${label}</span><b>${n(r.threshold)}</b></div>`:''}</div>`;
 const share=`<div class="cs-blend" aria-hidden="true">${parts.map(([t,a,col])=>`<i style="background:${col};width:${r.absorbed?100*a/r.absorbed:0}%"></i>`).join('')}</div>
 <div class="cs-facts">${parts.map(([t,a,col])=>`<div><span><i class="cs-dot" style="background:${col}"></i>${t}</span><b>${cop(a)}</b></div>`).join('')}</div>`;
 const detail=`<section class="panel"><div class="cs-head"><h2>Sensibilidad del escenario</h2><span class="cs-pill">Variación de ${n(x.shock)} %</span></div>
 <p class="cs-copy">La demanda se redondea a la unidad más cercana. Se respetan los cupos y las horas disponibles. ${cap?'La población cubierta permanece fija al variar la demanda.':''}</p>
 ${tbl(headers,table.map(row=>row.map((v,i)=>i===0?v:i===1||i===6?n(v):`<span class="${v<0?'cs-neg':''}">${cop(v)}</span>`)),'Sensibilidad mensual')}</section>
 <section class="panel"><details><summary>Detalle de cálculo mensual</summary>${tbl(['Concepto','Resultado','Unidad'],stats.map(([t,v,u])=>[t,u?n(v):cop(v),u||'COP']),'Cálculos de la simulación')}</details></section>`;
 const coverage=`<p class="cs-copy">${n(r.physical)} cupos efectivos · ${n(r.demand-r.slots)} sin cupo · ${n(r.slots-r.q)} inasistencias estimadas</p>`;
 const summary=headline+coverage+(fiscal?tip('<b>'+status+'.</b> '+(ev?'Cada atención aporta '+cop(r.margin)+' antes de los fijos adicionales y el margen cedido.':'Se usa el valor por afiliado adicional con actividad constante. Una consulta extra por sí sola no incrementa la cápita.'),r.network<0):'')+`<h3>Composición del costo absorbido</h3>`+share;
 return {summary,detail}
}
function scenarioFile(s){
 const output=result(s),reference=s.ref;
 return [
  ['Simulación mensual en COP',s.title||serviceName(s.j)],['Servicio',serviceName(s.j)],['Modalidad',modes[s.mode]],['Datos',s.modified?'Supuestos del usuario para validar':'Ejemplo ilustrativo V4'],
  ...(reference?[['Apoyo tomado como referencia',reference.name],['Mes del apoyo',reference.month],['Fuente',reference.source],['Componentes',reference.categories]]:[]),
  ['Unidad del inductor',basis[s.unit]],...fields.filter(([k])=>include(k,s.mode)).map(([k,t])=>[t,output.x[k]]),
  ...(s.items?[['Desglose por atención','Cantidad','Precio (COP)','Costo (COP)'],...s.items.map(row=>[row.name,+row.qty,+row.price,itemCost(row)])]:[]),
  ['Indicador','Valor','Unidad'],...output.stats.map(([t,v,u])=>[t,v??'ND',u||'COP']),output.headers,
  ...output.table.map(row=>row.map(v=>v??'ND'))
 ]
}
function comparison(){
 if(!saved.length)return '';
 const columns=['Escenario','Pago','Atenciones','Costo por unidad','Incremental','Efecto en red','Acciones'];
 const lines=saved.map((item,i)=>{
  const {r}=result(item);
  return [e(item.title||serviceName(item.j)),modes[item.mode],n(r.q),cop(r.unit),cop(r.incremental),cop(r.network),button('load'+i,'Abrir')+button('drop'+i,'Quitar')]
 });
 return `<section class="panel"><div class="cs-head"><h2>Escenarios guardados (${saved.length})</h2>${button('all','Exportar comparación')}</div>
 <p class="cs-copy">Solo en esta pestaña. Se borran al recargar o cambiar la base. Compara escenarios con alcances y períodos equivalentes. Abrir uno reemplaza el ejercicio activo.</p>
 ${tbl(columns,lines,'Comparar escenarios guardados')}</section>`
}

const itemCost=row=>cent(+row.qty*+row.price)/100;
function materials(s){
 if(!s.items)return button('breakdown','Detallar insumos por atención');
 return `<h3>Insumos por atención</h3><p class="cs-copy">La suma de las líneas reemplaza el importe unitario. Ajusta la primera línea al añadir materiales para evitar duplicar costos.</p>`+
  s.items.map((row,i)=>`<div class="cs-material">
  <label>Insumo ${i+1}<input data-item="${i}" data-key="name" type="text" value="${e(row.name)}" maxlength="70" required></label>
  <label>Cantidad<input data-item="${i}" data-key="qty" type="number" inputmode="decimal" value="${e(row.qty)}" min="0.001" max="100000" step="0.001" required></label>
  <label>Precio (COP)<input data-item="${i}" data-key="price" type="number" inputmode="decimal" value="${e(row.price)}" min="0" max="100000000" step="0.01" required></label>
  <div class="cs-itemtotal">Subtotal <b id="cs-line${i}"></b></div>
  <button type="button" class="btn cs-minus" data-ca="delete${i}" aria-label="Quitar insumo ${i+1}" ${s.items.length===1?'disabled':''}>×</button>
  </div>`).join('')+`<b id="cs-mattotal"></b><div class="cs-commands">${button('newitem','+ Añadir insumo')}${button('single','Usar solo el total')}</div>`
}
function simulation(root,ctx,g){
 if(!sim)sim=preset();
 const s=sim,m=s.mode,canSample=!!offerings[s.j][2];
 const picker=select('service','Servicio o unidad',offerings.map((v,j)=>opt(j,serviceName(j),s.j)).join(''));
 const mode=select('mode','Modalidad del escenario',modes.map((v,i)=>opt(i,v,m)).join(''));
 const cells=(start,end)=>fields.slice(start,end).filter(([k])=>include(k,m)).map(([k,t,max,step,min])=>field(k,t,s.vals[k],max,step,min)).join('');
 const block=(index,title,tipText,html)=>`<section class="panel"><h2><i class="cs-index">${index}</i>${title}</h2>
 <p class="cs-copy">${tipText}</p><div class="cs-grid">${html}</div>${index==='2'?'<div id="cs-materials">'+materials(s)+'</div>':''}</section>`;
 const refBox=g.length?`<details class="cs-ref"><summary>Consultar un centro del filtro</summary>
 <p class="cs-copy">Puedes sustituir el apoyo por el valor filtrado de un centro en un mes. Verifica que el centro actúe como apoyo y que sus componentes no estén ya incluidos en los directos.</p>
 ${select('center','Centro de referencia',g.map((z,i)=>opt(i,cname(z),0)).join(''))}<div class="cs-refrow">${select('month','Mes de referencia','')}<div id="cs-amount"></div></div>
 ${button('copy','Usar como apoyo del mes')}</details>`:tip('El filtro no contiene centros para usar como referencia. El cálculo manual permanece disponible.');
 root.innerHTML=`<div class="cs-stack">
 <section class="panel"><div class="cs-chooser">${picker}${mode}${canSample?button('sample','Restablecer ejemplo'):''}${button('clear','Limpiar')}</div>
 <p class="cs-copy">Modelo mensual en pesos colombianos. Los ocho ejemplos del portafolio V4 suponen un bloque de cuatro horas en el mes. Cambiar de servicio inicia otro ejercicio. Guarda antes el que quieras comparar.</p></section>
 <div class="cs-two"><div class="cs-stack" id="cs-fields">
 <div class="cs-shortcut"><div><small>Costo unitario</small><b id="cs-now"></b></div>${button('results','Ver resultados ↓')}</div>${
  block('1','Demanda y productividad','Usa unidades homogéneas, por ejemplo consultas, pruebas o días cama. Las horas corresponden al profesional que limita la capacidad.',cells(0,5))}${
  block('2','Mano de obra e insumos','El costo absorbido incluye todas las horas asignadas. El incremental solo incluye las horas nuevas, los variables y la parte adicional de los fijos.',cells(5,11))}
 <section class="panel"><h2><i class="cs-index">3</i>Distribución e inversión</h2>
 <p class="cs-copy">Asigna un único apoyo según la fracción del inductor que corresponde al servicio. Registra los indirectos nuevos por separado.</p>
 ${refBox}<div id="cs-refused"></div>
 <div class="cs-grid">${select('unit','Unidad del inductor',basis.map((s0,i)=>opt(i,s0,s.unit)).join(''))}${cells(11,17)}</div></section>
 ${block('4',m===2?'Sensibilidad':'Ingreso y sensibilidad',m===0?'El precio se multiplica por el porcentaje que se espera reconocer después de los ajustes.':m===1?'Introduce el pago neto por afiliado al mes y solo la población adicional. Usa cero afiliados para explorar una cápita constante.':'Varía la demanda y los costos variables sin suponer ningún ingreso.',cells(17,22))}
 </div>
 <div class="cs-side" tabindex="-1"><section class="panel"><div class="cs-head"><h2>Resultado mensual</h2><span class="cs-pill" id="cs-status"></span></div>
 <div id="cs-live" role="status" aria-live="polite" aria-atomic="true"></div>
 <label class="cs-title">Nombre del escenario (opcional)<input type="text" maxlength="60" data-cc="title" placeholder="Ej. Agenda de la mañana" value="${e(s.title)}"></label>
 <div class="cs-commands">${button('save','Guardar y comparar',true)}${button('download',ctx.icon('download')+' Exportar CSV')}</div>
 <p class="cs-copy">Los supuestos se conservan en memoria durante esta sesión. Valida los costos y la capacidad antes de tomar decisiones.</p>
 </section></div>
 </div>
 <div class="cs-stack" id="cs-detail"></div><div id="cs-saved">${comparison()}</div>
 <section class="panel"><details><summary>Método de cálculo y límites</summary>
 <p class="cs-copy">La capacidad efectiva es el mínimo entre los cupos físicos y los que permiten las horas disponibles. Se limita la demanda a esa capacidad, se aplica la asistencia y se redondea hacia abajo. El costo absorbido se divide entre las atenciones realizadas. Si el volumen es cero, el costo unitario queda sin estimar.</p>
 <p class="cs-copy">La distribución usa el apoyo mensual multiplicado por el inductor del servicio y dividido por el total. Su importe ya forma parte del costo absorbido. El costo incremental suma las nuevas horas pagadas, los demás fijos adicionales, el costo variable realizado y los indirectos adicionales. Los dos enfoques se leen por separado.</p>
 <p class="cs-copy">El efecto en la red equivale al ingreso nuevo menos el costo incremental y la contribución que se dejaría de percibir en otra sede. El equilibrio por evento divide fijos adicionales y contribución cedida entre el aporte positivo de cada atención. En capitación divide el costo incremental y la contribución cedida entre el pago por afiliado, con volumen de atenciones fijo. Los umbrales se redondean hacia arriba.</p>
 <p class="cs-copy">La recuperación simple equivale a la inversión inicial dividida por el efecto mensual positivo en la red. No se aplican descuento, impuestos ni financiación. Estos escenarios no validan tarifas, convenios ni apertura de servicios.</p></details></section>
 </div>`;
 const q=sel=>root.querySelector(sel);
 const get=k=>q('[data-cs="'+k+'"]');
 const control=k=>q('[data-cc="'+k+'"]');
 const action=k=>q('[data-ca="'+k+'"]');
 const refView=(reload=false)=>{
  if(!g.length)return;
  const z=g[+control('center').value];
  if(reload)control('month').innerHTML=[...z.months.keys()].sort().reverse().map(t=>opt(t,t,'')).join('');
  const date=control('month').value,value=z.months.get(date)/100;
  q('#cs-amount').textContent=cop(value);
  action('copy').disabled=!(value>0&&value<=1e11);
  if(action('copy').disabled)q('#cs-amount').textContent+=' · Fuera del rango del apoyo';
  return {value,name:cname(z),month:date,source:ctx.source,categories:Array.from(new Set(ctx.rows.filter(r=>r.month===date&&r.site===z.site&&(r.code||r.name)===(z.code||z.name)).map(r=>r.category))).join(', ')}
 };
 let valid=false;
 function update(){
  const live=q('#cs-live'),detail=q('#cs-detail');
  q('#cs-status').textContent=s.modified?'Supuestos editados':s.blank?'Modelo manual':'Ejemplo ilustrativo';
  q('#cs-refused').innerHTML=s.ref?tip('Apoyo de referencia · '+e(s.ref.name)+' · '+e(s.ref.month)+' · '+cop(s.ref.value)+'. Se usó el filtro al momento de copiar. Si cambias la selección, revisa la referencia. ' +button('unlink','Quitar referencia')):'';
  let issues=[];
  get('mat').readOnly=!!s.items;
  if(s.items){
   let amount=0;
   s.items.forEach((row,i)=>{
    const name=q('[data-item="'+i+'"][data-key="name"]');
    name.setCustomValidity(row.name.trim()?'':'Escribe el nombre del insumo');
    const bad=q('[data-item="'+i+'"]:invalid');
    if(bad)issues.push('Insumo '+(i+1));
    q('#cs-line'+i).textContent=bad?'—':cop(itemCost(row));
    if(!bad)amount+=cent(itemCost(row))
   });
   if(amount>1e10)issues.push('Los insumos exceden $100.000.000 por atención');
   get('mat').value=s.vals.mat=issues.length?'':String(amount/100);
   q('#cs-mattotal').textContent='Total por atención · '+(issues.length?'Revisa las cantidades y los precios':cop(amount/100))
  }
  for(const [k,t] of fields){
   const inp=get(k);if(!inp)continue;
   inp.setCustomValidity('');
   if(!inp.validity.valid)issues.push(t);
  }
  const v=s.vals;
  function check(k,total,message){
   if(+v[k]>+v[total]){
    get(k).setCustomValidity(message);issues.push(message)
   }
  }
  check('addh','h','Las horas adicionales superan el total de horas');
  check('fix','direct','El fijo adicional supera los otros fijos directos');
  check('own','den','El inductor del servicio supera el total');
  valid=!issues.length;
  const output=valid?result(s):null;
  if(output&&output.table.some(row=>row.slice(1).some(v=>v!=null&&(!Number.isFinite(v)||Math.abs(v)>9e13)))){
   issues.push('El resultado supera el intervalo de cálculo en centavos');valid=false
  }
  action('save').disabled=!valid;action('download').disabled=!valid;
  q('#cs-now').textContent=valid?cop(output.r.unit):'Por completar';
  if(!valid){
   live.innerHTML=tip('<b>Revisa los datos para calcular</b><br>'+issues.slice(0,4).map(e).join(' · ')+(issues.length>4?' y '+(issues.length-4)+' campos más':'')+'. Usa valores no negativos y porcentajes de 0 a 100. Los cupos y atenciones son enteros, los minutos y el inductor total deben ser positivos.',true)+button('first','Ir al primer campo pendiente');
   detail.hidden=true;detail.innerHTML='';return
  }
  const html=resultsHTML(s,output);live.innerHTML=html.summary;detail.hidden=false;detail.innerHTML=html.detail
 }
 function rerender(focus){
  simulation(root,ctx,g);control(focus)?.focus({preventScroll:true})
 }
 root.oninput=ev=>{
  const {cs:k,item,key}=ev.target.dataset;
  if(item!==undefined){s.items[+item][key]=ev.target.value;s.modified=true;update();return}
  if(ev.target===control('title'))s.title=ev.target.value;
  if(!k)return;
  if(k==='pool')s.ref=null;
  s.vals[k]=ev.target.value;s.modified=true;update()
 };
 root.onchange=ev=>{
  const t=ev.target.dataset.cc,v=+ev.target.value;
  if(t==='service'){sim=preset(v,m,!offerings[v][2]);rerender(t)}
  if(t==='mode'){s.mode=v;rerender(t)}
  if(t==='unit'){s.unit=v;s.modified=true;update()}
  if(t==='center'||t==='month')refView(t==='center')
 };
 root.onclick=ev=>{
  const t=ev.target.closest('[data-ca]')?.dataset.ca;if(!t)return;
  if(t==='sample'||t==='clear'){sim=preset(s.j,m,t==='clear');rerender('service')}
  if(t==='first'){const el=q('input:invalid')||q('[data-key="price"]');el?.focus();el?.reportValidity()}
  if(t==='results'){q('.cs-side').focus();q('.cs-side').scrollIntoView({block:'start'})}
  if(['breakdown','newitem','single'].includes(t)||t.startsWith('delete')){
   if(t==='breakdown')s.items=[{name:'Insumos agrupados',qty:'1',price:s.vals.mat}];
   if(t==='single')s.items=null;
   if(t==='newitem')s.items.push({name:'',qty:'1',price:''});
   if(t.startsWith('delete'))s.items.splice(+t.slice(6),1);
   q('#cs-materials').innerHTML=materials(s);s.modified=true;update();
   const target=s.items?q('[data-item="'+(s.items.length-1)+'"]'):get('mat');
   target.focus();target.select()
  }
  if(t==='copy'||t==='unlink'){
   s.ref=t==='copy'?refView():null;s.vals.pool=s.ref?String(s.ref.value):'';
   get('pool').value=s.vals.pool;s.modified=true;update();get('pool').focus();
  }
  if(t==='download'&&valid)ctx.csv('ESE-CEO-costeo-servicio',scenarioFile(s));
  if(t==='save'&&valid){
   const copy=JSON.parse(JSON.stringify(s));
   copy.title=copy.title.trim()||serviceName(s.j);
   saved.push(copy);q('#cs-saved').innerHTML=comparison();ctx.toast('Escenario guardado en esta pestaña.');
   q('#cs-saved').scrollIntoView({block:'center'})
  }
  if(t==='all')ctx.csv('ESE-CEO-comparacion-costeo',[
   ['Comparación de supuestos mensuales en COP'],
   ['Escenario','Servicio','Pago','Atenciones','Costo unitario','Incremental','Efecto en red'],
   ...saved.map(item=>{const {r}=result(item);return [item.title,serviceName(item.j),modes[item.mode],r.q,r.unit??'ND',r.incremental,r.network??'ND']}),
   ...saved.flatMap(item=>[['Detalle de supuestos'],...scenarioFile(item)])
  ]);
  if(t.startsWith('load')){sim=JSON.parse(JSON.stringify(saved[+t.slice(4)]));rerender('service');root.scrollIntoView({block:'start'})}
  if(t.startsWith('drop')){saved.splice(+t.slice(4),1);q('#cs-saved').innerHTML=comparison();ctx.toast('Escenario quitado de la comparación.')}
 };
 refView(true);update()
}
function render(container,ctx){
 const root=document.createElement('div');root.className='cs-module';container.replaceChildren(root);
 const g=groups(ctx.rows);
 const key=JSON.stringify(g.map(z=>[cname(z),z.amount,[...z.months]]));
 if(cacheKey!==key){allocation=null;cacheKey=key}
 if(ctx.page==='distribucion')dist(root,ctx,g);
 else simulation(root,ctx,g)
}
window.Costeo={render,reset}
})();
