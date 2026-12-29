(()=>{
'use strict';
const $=sel=>document.querySelector(sel), $$=sel=>[...document.querySelectorAll(sel)];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">'+(k==='upload'?'<path d="M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>':ICONS[k]||ICONS.info)+'</svg>';
const nums=[0,1,2,3,4].map(d=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:d,minimumFractionDigits:d}));
const num=(v,d=0)=>v==null||!Number.isFinite(+v)?'ND':nums[Math.min(d,4)].format(+v);
const money=v=>v==null?'ND':'$'+num(v,2);
const compact=v=>v==null?'ND':Math.abs(v)>=1e6?'$'+num(v/1e6,Math.abs(v)<1e8?2:1)+' M':Math.abs(v)>=1e4?'$'+num(v/1e3,1)+' mil':'$'+num(v,2);
const percent=(v,t)=>t>0?num(100*v/t,1)+' %':'ND';
const delta=(a,b)=>b>0?(a>b?'+':'')+num(100*(a-b)/b,1)+' %':'ND';
const unique=(arr,key)=>Array.from(new Set(arr.map(x=>key==="code"?centerKey(x):x[key]))).sort((a,b)=>String(a).localeCompare(b,'es',{numeric:true}));
const cents=v=>Math.round(Number(v)*100);
const total=rs=>rs.reduce((a,r)=>a+cents(r.amount),0)/100;
const group=(rs,key)=>{let map=new Map();for(const r of rs){const k=typeof key==='function'?key(r):r[key];if(!map.has(k))map.set(k,[]);map.get(k).push(r)}return [...map].map(([key,rows])=>({key,rows,value:total(rows)})).sort((a,b)=>b.value-a.value)};
const LABEL=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const date=m=>m?LABEL[+m.slice(5,7)-1]+' '+m.slice(0,4):'ND';
const range=ms=>ms.length===0?'Sin período':ms.length===1?date(ms[0]):(ms[0].slice(0,4)===ms.at(-1).slice(0,4)?date(ms[0]).slice(0,3):date(ms[0]))+' – '+date(ms.at(-1));
const prev=m=>String(+m.slice(0,4)-1)+m.slice(4);
const sorted=rs=>unique(rs,'month');
const colors=['#2158dc','#008b80','#8354d8','#e69c27','#da5b79','#3e93c0','#254272','#5c858a'];
const catnames=['Mano de Obra','Gastos Generales','Consumo','Activos Fijos','Dispensación'];
const colorFor=(k,i=0)=>colors[(catnames.includes(k)?catnames.indexOf(k):i+5)%colors.length];
const bases=new Map(BASE.data.map(r=>[r[1],r[0]]));
const siteFor=(code,name)=>bases.get(String(code).toUpperCase().trim())||'Sin sede';
// Conserva el ámbito en la identidad del centro si una carga reutiliza un código entre sedes.
const centerKey=r=>JSON.stringify([r.site,r.code]);
const original=[];
for(const [site,code,name,type,category,account,detail,...vals] of BASE.data)
 vals.forEach((a,i)=>{if(a)original.push({site,code,name,type,category,account,detail,month:BASE.months[i],amount:a/100})});
const nav=[
 ['Análisis','bi','layout-dashboard','BI de costos','Red de 14 sedes y demás ámbitos de la E.S.E. · Costos antes de la distribución secundaria.'],
 ['','resultados','wallet','Ventas y resultados','Ventas reconocidas y resultados de la E.S.E. según las fuentes y períodos disponibles.'],
 ['','sedes','hospital','Sedes y ámbitos','Compara sedes operativas, áreas administrativas y otros ámbitos de la red.'],
 ['','centros','layers-3','Centros de costo','Consulta el aporte de cada centro y abre su detalle mensual.'],
 ['','cuentas','book-open','Cuentas y conceptos','Explora los componentes por cuenta, centro y mes.'],
 ['','series','chart-line','Evolución mensual','Compara períodos equivalentes y revisa las variaciones por componente.'],
 ['','unitarios','scale','Costos unitarios','Valores registrados por centro y servicio con producción identificada.'],
 ['','cobertura','table-2','Cobertura 2027','Calidad del costeo en la propuesta comercial de las 14 sedes. Los conteos se mantienen separados de la ejecución mensual.'],
 ['Simuladores','protocolos','calculator','Costeo por protocolo','Calcula el costo de un acto a partir de sus recursos, tiempos y costos compartidos.'],
 ['','inductores','network','Facturas e inductores','Asigna por centro los costos y gastos medidos. Distribuye el saldo común y comprueba la diferencia.'],
 ['','historial','clock-3','Historial de escenarios','Versiones locales de protocolos y asignaciones · Independientes de la base contable.'],
 ['Análisis de servicios','distribucion','network','Reparto de apoyo','Distribuye un costo de apoyo por inductores y verifica el total transferido.'],
 ['','institucional','layers','Portafolio 2026','Sedes, catálogo de apoyo diagnóstico y condiciones para costear la oferta'],
 ['','paquetes','layers','Paquetes y precios','Comparación de costos, precios y sensibilidad · CAIMI y red'],
 ['','referencia','network','Remisiones y talento','Demanda de urgencias y asignaciones para estimar la agenda del CAIMI.'],
 ['','red2027','calendar-days','Rutas 2027','Escenarios por cohorte · Consultas especializadas en el CAIMI y decisión para la red'],
 ['','evento','wallet','Venta por evento','CAIMI · Propuesta comercial para 2027. Costos, precios, descuentos y condiciones de reconocimiento.'],
 ['','costeo','calculator','Costeo de servicios','Consulta el costo mensual, calcula el valor por unidad o proyecta un servicio.'],
 ['Datos','cargar','upload','Cargar archivos','Incorpora los costos de toda la E.S.E. desde Excel o archivos planos. Los filtros del BI no limitan la carga.'],
 ['','control','shield-check','Control de datos','Verifica períodos, clasificaciones y conciliaciones de la base activa.'],
 ['','ayuda','circle-help','Guía y método','Alcance de la información, flujo de carga y criterios de cálculo.']
];
const srcLabel='Serie ESE · Fase II';
let data=original,source=srcLabel,page,months,years,state,focusRows=[],refRows=[],windowMs=[],chartKind='line',search='',listPage=0,sortMode='desc',resizeTimer,toastTimer;
const navEl=$('#nav'),holder=$('#content'),dlg=$('#dialog');
const toast=m=>{let t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4300)};
function resetFilters(all=false){
 months=sorted(data);years=Array.from(new Set(months.map(m=>m.slice(0,4)))).reverse();
 state={year:all?'all':years[0],site:'',type:'',cat:'',start:months[0],end:months.at(-1)};
 search='';listPage=0;sortMode='desc';
}
let snapshot=null,saveBusy=false,stale=false,storageIssue='',started=false;
const storedAt=n=>new Date(n).toLocaleString('es-CO',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const actionLabels={append:'Meses agregados',update:'Corrección mensual',replace:'Reemplazo completo',undo:'Cambio deshecho'};
function markStorage(){
 const status=$('#storageStatus'),src=$('#src');
 const problem=storageIssue||stale;
 const badge=saveBusy?'Guardando…':stale?'Hay cambios en otra pestaña':storageIssue?'Guardado no disponible':data===original?'Serie ESE':'Guardado local';
 src.innerHTML=icon(problem?'triangle-alert':saveBusy?'clock-3':'shield-check')+esc(badge);
 src.title='Control de datos · '+badge;
 const details=stale?'La base cambió en otra pestaña. Vuelve a abrir la versión guardada antes de importar para evitar sobrescribir cambios.':storageIssue;
 if(details){
  status.hidden=false;
  status.innerHTML=`<div class="tip warn"><div>${esc(details)}</div><button class="btn" id="reloadDB">Volver a abrir</button></div>`;
  $('#reloadDB').onclick=()=>location.reload()
 }else if(page==='cargar'){
  status.hidden=false;
  status.innerHTML=`<div class="db-info">${icon('shield-check')}<div><b>${saveBusy?'Guardando los períodos…':'Guardado automático al confirmar'}</b><p>${data===original?'La serie ESE llega a '+date(months.at(-1))+'.':'Último guardado · '+storedAt(snapshot.meta.log[0].stamp)+'.'} La base queda en este perfil del navegador. Usa un equipo de confianza.</p></div><a class="jump" href="#control">Ver historial ${icon('arrow-right')}</a></div><p class="ese-sales-tip">Para importar ventas reconocidas, abre <a href="#resultados">Ventas y resultados</a>.</p>`
 }else{status.hidden=true;status.replaceChildren()}
}
function showError(message){
 if(dlg.open)dlg.close();
 openDialog('La base no cambió',`<p>${esc(message)}</p><div class="actions"><button class="btn primary" id="keep">Entendido</button></div>`);
 $('#keep').onclick=()=>dlg.close()
}
async function syncCheck(){
 if(!snapshot||saveBusy||stale||storageIssue)return;
 try{
  const current=snapshot,rev=await CaimiStore.version();
  if(!saveBusy&&current===snapshot&&rev!==snapshot.meta.rev){stale=true;markStorage()}
 }catch{}
}
function adopt(s){
 snapshot=s;data=s.rows;source=data===original?srcLabel:s.meta.seed.length?'Serie ESE con cambios locales':'Base importada';
 window.Costeo?.reset();window.CosteoRapido?.reset();resetFilters(data!==original);
}
async function commit(rows,label,info){
 if(saveBusy)return false;
 if(!snapshot||storageIssue||stale){showError(stale?'Otra pestaña guardó cambios. Vuelve a abrir la base antes de continuar.':'Este navegador no permite guardar la base. Habilita el almacenamiento del sitio y vuelve a abrirlo.');return false}
 saveBusy=true;markStorage();
 let result;
 try{
  result=await CaimiStore.save(snapshot,original,rows,info)
 }catch(e){
  if(e.codeName==='conflict')stale=true;
  const message=stale?'Otra pestaña guardó una versión más reciente. Vuelve a abrir la base antes de confirmar.':
    e.name==='QuotaExceededError'?'No hay espacio suficiente en este dispositivo. Libera espacio sin borrar los datos del sitio y vuelve a intentarlo.':
    e.codeName==='collision'?'Hay un conflicto entre los períodos de la base y la operación elegida. Revisa la selección.':
    e.codeName==='overflow'?'El importe acumulado supera la precisión admitida. Revisa el archivo.':
    'No se pudo guardar el cambio completo. Revisa los períodos, los importes y el espacio disponible. La versión anterior se conserva.';
  showError(message);return false
 }finally{saveBusy=false;markStorage()}
 adopt(result);dlg.close();
 if(location.hash==='#bi')navigate();else location.hash='bi';
 toast(info.operation==='reset'?'Se borraron las cargas locales y se restauró la serie ESE.':info.operation==='undo'?'Se recuperó la base anterior.':'Base guardada en este navegador. '+months.length+' meses disponibles.');
 return true
}
function confirmAction(undo){
 const last=snapshot.meta.log[0];
 openDialog(undo?'Deshacer el último cambio':'Restaurar serie institucional',
  (undo?`<p>Se revertirá «${esc(actionLabels[last.op])}» del ${esc(storedAt(last.stamp))}. El total anterior de la base era <b>${money(last.before/100)}</b>. Se mantienen los demás períodos. Este paso no admite rehacer.</p>`:'<p>Esta acción borrará de este navegador las cargas locales, el historial y la recuperación del último cambio. Volverás a los 33 meses de la serie ESE original. Descarga una copia completa antes de continuar si quieres conservar los cambios.</p>')+
  '<p class="meta" style="margin-top:12px">Se reiniciarán los escenarios abiertos. Tus archivos de origen no se modifican.</p><div class="actions"><button id="cancel" class="btn">Cancelar</button><button id="confirm" class="btn primary">'+(undo?'Deshacer cambio':'Borrar cargas y restaurar')+'</button></div>');
 $('#cancel').onclick=()=>dlg.close();$('#cancel').focus();
 $('#confirm').onclick=()=>{if(saveBusy)return;$('#confirm').disabled=true;commit([],null,{operation:undo?'undo':'reset'})}
}
async function init(){
 $('#export').disabled=true;
 holder.innerHTML='<div class="panel" role="status">Abriendo la base de costos…</div>';
 try{
  if(!window.CaimiStore)throw Error();
  adopt(await CaimiStore.read(original));
  CaimiStore.watch(syncCheck);
 }catch{
  storageIssue='No fue posible abrir el almacenamiento local. Solo se muestra la serie ESE de referencia. Las cargas quedan bloqueadas para proteger cualquier base guardada. Verifica los permisos de este sitio.';
  resetFilters()
 }
 started=true;navigate();
 window.addEventListener('focus',syncCheck);
 window.addEventListener('pageshow',syncCheck);
 window.addEventListener('beforeunload',e=>{if(saveBusy){e.preventDefault();e.returnValue=''}})
}

function csv(name,table){
 const cell=v=>{if(typeof v==='number')return String(v).replace('.',',');let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff',table.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));a.href=url;a.download=name.replace(/\.csv$/i,'')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function select(id,label,options,value,ic='layers',cl='r'){
 return `<label class="select5 ${cl}">${ic?icon(ic):''}<select aria-label="${label}" id="${id}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')}</select>${icon('chevron-down')}</label>`
}
function options(prop,initial){return [['',initial],...unique(data,prop).map(t=>[t,t])]}

// Se calcula desde la única base activa, sin aplicar filtros de pantalla ni sumar escenarios.
// Los datos importados se devuelven como agregados nuevos. Un mes local sustituye al original.
const network14=new Set(window.CoberturaG14.map(r=>r.site));
function summarizeCosts(bySite){
 const local=new Set(snapshot?.meta.local||[]),blocks=new Map();
 for(const r of data){
  const month=r.month,area=bySite?r.site:'';
  if(!blocks.has(month))blocks.set(month,new Map());
  const entries=blocks.get(month);
  entries.set(area,(entries.get(area)||0)+cents(r.amount))
 }
 return [...blocks.keys()].sort().flatMap(mes=>[...blocks.get(mes)].map(([sede,value])=>({
  ...(bySite?{sede}:{}),mes,costo:value/100,origen:local.has(mes)?'local':'ESE'
 })))
}
window.CostosESE=Object.freeze({
 resumenMensual:()=>summarizeCosts(false),
 costosPorSede:()=>summarizeCosts(true)
});
function match(r){return (!state.site||(state.site==='__red14'?network14.has(r.site)&&r.type==='Operativo':state.site==='__seven'?BASE.primary.includes(r.site)&&r.type==='Operativo':state.site===r.site))&&(!state.type||state.type===r.type)&&(!state.cat||state.cat===r.category)}
function filter(){
 const m=months.filter(m=>state.year==='all'||(state.year==='custom'?m>=state.start&&m<=state.end:m.slice(0,4)===state.year));
 const a=new Set(m),b=new Set(m.map(prev));windowMs=m;focusRows=[];refRows=[];
 for(const r of data)if(match(r)){if(a.has(r.month))focusRows.push(r);if(b.has(r.month))refRows.push(r)}
 if(page==='control'||page==='cargar'||page==='ayuda'||page==='cobertura'||page==='resultados'||page==='costeo'||['protocolos','inductores','historial'].includes(page)||page==='paquetes'||page==='referencia'||page==='institucional'||page==='red2027'||page==='evento'){focusRows=data;windowMs=months;$('#filters').innerHTML='';return}
 const sites=options('site','Toda la E.S.E.');if(BASE.primary.every(s=>sites.some(a=>a[0]===s)))sites.splice(1,0,['__seven','Siete sedes principales']);
 if(network14.size===14&&[...network14].every(s=>sites.some(a=>a[0]===s)))sites.splice(1,0,['__red14','Red de 14 sedes']);
 const ys=[...years.map(y=>[y,range(months.filter(m=>m.startsWith(y)))]),['all','Consolidado '+years.at(-1)+'–'+years[0]],['custom','Personalizado']];
 const dates=months.map(m=>[m,date(m)]);
 $('#filters').innerHTML=select('year','Período',ys,state.year,'calendar-days',state.year==='all'?'wide r':'r')+select('site','Sede o ámbito',sites,state.site,'map-pin')+select('type','Clase de centro',options('type','Todos los grupos'),state.type,'building-2')+select('cat','Componente',options('category','Componentes'),state.cat,'layers')+`<button class="btn" id="clear" title="Restablecer filtros" aria-label="Limpiar filtros">${icon('rotate-ccw')}<span>Limpiar</span></button>`+(state.year==='custom'?`<div class="fit" style="width:100%">Desde ${select('start','Mes inicial',dates,state.start,'','sml')} Hasta ${select('end','Mes final',dates,state.end,'','sml')}</div>`:'')
}
const tip=(s,warn=false)=>`<div class="tip ${warn?'warn':''}">${icon(warn?'circle-alert':'info')}<div>${s}</div></div>`;
const head=(t,s='',actions='')=>`<div class="c-header"><div><h2>${t}</h2>${s?'<p>'+s+'</p>':''}</div>${actions}</div>`;
const panel=(title,sub,body,actions='')=>`<section class="panel">${head(title,sub,actions)}${body}</section>`;
const jump=(dest,label='Ver detalle')=>`<a class="jump" href="#${dest}">${label}${icon('arrow-right')}</a>`;
const table=(cols,rows,foot)=>`<div class="tbl5" tabindex="0" role="region" aria-label="Tabla de ${esc(cols[0])}"><table><thead><tr>${cols.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map((t,i)=>'<td'+(i===0?' class="cellname"':'')+'>'+t+'</td>').join('')+'</tr>').join('')}</tbody>${foot?'<tfoot><tr>'+foot.map(x=>'<td>'+x+'</td>').join('')+'</tr></tfoot>':''}</table></div>`;
const kv=(label,value,caption,ico,i,points=[],title='')=>`<section class="k-box ${i===0?'accent':''}" style="--kc:${['white','var(--teal)','#7845c7','#a05a13'][i]};--bgk:${['#fff2','#def6f0','#f1eafe','#fff1dd'][i]}"><div class="k-label"><i>${icon(ico)}</i>${label}</div>${spark(points,i)}<div class="k-val" title="${esc(title)}">${value}</div><div class="k-foot">${caption}</div></section>`;
function spark(v,i){if(v.length<2||v.some(a=>a==null))return '';const lo=Math.min(...v),den=Math.max(...v)-lo||1,pts=v.map((x,j)=>[j*84/(v.length-1)+2,26-23*(x-lo)/den]);return `<svg class="spark" viewBox="0 0 88 30" aria-hidden="true"><path d="M${pts.join(' L')}" fill="none" stroke="${i===0?'#a7d8ff':'var(--kc)'}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`}
function series(rows,ms=windowMs){
 const by=new Map(group(rows,'month').map(x=>[x.key,x.value]));
 return ms.map(m=>by.get(m)??null)
}
function refOK(rs=focusRows,prior=refRows){return new Set(windowMs.map(m=>m.slice(0,4))).size===1&&sorted(rs).length===windowMs.length&&sorted(prior).length===windowMs.length}
function cards(rs,prior){
 const t=total(rs),ms=sorted(rs),op=rs.filter(r=>r.type==='Operativo'),ad=rs.filter(r=>r.type==='Administrativo'),om=total(op),am=total(ad),n=unique(rs,'code').length;
 const y=+windowMs[0]?.slice(0,4)-1,ok=refOK(rs,prior)&&total(prior)>0,values=series(rs,ms);
 return '<div class="k-strip">'+kv('Costo total',compact(t),ok?delta(t,total(prior))+' vs. '+y+' · mismos meses':ms.length+' de '+windowMs.length+' meses con datos','coins',0,values,money(t))+kv('Operativos',op.length?compact(om):'ND',op.length&&t>0?percent(om,t)+' del costo': 'Sin proporción disponible','hospital',1,series(op,ms),op.length?money(om):'Sin registros')+kv('Administrativos',ad.length?compact(am):'ND',ad.length&&t>0?percent(am,t)+' del costo':'Sin proporción disponible','building-2',2,series(ad,ms),ad.length?money(am):'Sin registros')+kv('Centros de costo',num(n),ms.length+' '+(ms.length===1?'mes con registro':'meses con registro'),'layers',3,group(rs,'month').sort((a,b)=>a.key.localeCompare(b.key)).map(x=>unique(x.rows,'code').length))+'</div>'
}


function graphPanel(dedicated=false){
 return panel('Evolución mensual','Costo registrado en millones de COP','<div id="chart"></div>','<div class="toggle"><button data-graph="line">Líneas</button><button data-graph="bar">Barras</button></div>')
}
function graph(){
 const el=$('#chart');if(!el)return;
 $$('[data-graph]').forEach(b=>{const on=b.dataset.graph===chartKind;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 const ms=windowMs,annual=new Set(ms.map(m=>m.slice(0,4))).size===1;
 const now=series(focusRows),old=series(refRows,ms.map(prev)),has=annual&&old.some(x=>x!=null);
 const max=Math.max(0,...now,...(has?old:[])),min=Math.min(0,...now,...(has?old:[]));
 const unit=Math.max(Math.abs(max),Math.abs(min))>=1e6?1e6:Math.max(Math.abs(max),Math.abs(min))>=1e3?1e3:1;
 el.closest('section').querySelector('.c-header p').textContent='Costo registrado en '+(unit===1e6?'millones de ':unit===1000?'miles de ':'')+'COP';
 const ticks=4,raw=(max-min)/ticks||1,pow=10**Math.floor(Math.log10(raw)),step=[1,1.25,1.5,2,2.5,3,4,5,6,7,8,9,10].find(n=>n*pow>=raw)*pow;
 const lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step||step;
 const W=Math.max(236,Math.round(el.clientWidth)),H=page==='series'?280:W<430?213:225,X=W<400?45:55,Y=13,b=H-29,wide=W-X-10,n=ms.length,dx=wide/n;
 const x=i=>X+dx*(i+.5),y=v=>b-(b-Y)*(v-lo)/(hi-lo),lineKind=chartKind==='line';
 const parts=[`<defs><linearGradient id="fill5" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#245eee" stop-opacity=".18"/><stop offset="1" stop-color="#245eee" stop-opacity=".01"/></linearGradient></defs>`];
 for(let i=0;i<=Math.round((hi-lo)/step);i++){
  const v=lo+i*step,ty=y(v),val=v/unit;
  parts.push(`<line x1="${X}" x2="${W-4}" y1="${ty}" y2="${ty}" stroke="#d9e3f0" stroke-dasharray="${Math.abs(v)<.01?'0':'4 4'}"/><text text-anchor="end" x="${X-8}" y="${ty+4}">${num(val,Number.isInteger(val)?0:Math.abs(val)<10?2:1)}</text>`)
 }
 const add=(arr,color,prior)=>{
  const path=pts=>{if(!pts.length)return;const v=pts.join(' L');
   if(!prior&&pts.length>1)parts.push(`<path d="M${v} L${pts.at(-1)[0]},${y(0)} L${pts[0][0]},${y(0)} Z" fill="url(#fill5)"/>`);
   parts.push(`<path d="M${v}" fill="none" stroke="${color}" stroke-width="${prior?2.3:2.8}" stroke-dasharray="${prior?'5 4':'0'}" stroke-linecap="round" stroke-linejoin="round"/>`);
   for(const p of pts)parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${n>18?2.2:3.8}" fill="${color}" stroke="white" stroke-width="1.6"/>`)
  };
  let pts=[],bw=Math.min(dx*(has?.34:.56),has?24:50);
  arr.forEach((v,i)=>{if(v==null){path(pts);pts=[];return}
   if(!lineKind)parts.push(`<rect x="${x(i)-(has?prior?bw+1:-1:bw/2)}" y="${Math.min(y(v),y(0))}" width="${bw}" height="${Math.abs(y(0)-y(v))}" fill="${color}" rx="2"/>`);
   else pts.push([x(i),y(v)])
  });path(pts)
 };
 if(has)add(old,colors[1],true);add(now,colors[0],false);
 let lastX=-100;
 ms.forEach((m,i)=>{
  let label=annual?date(m).slice(0,3):date(m).replace(' 20',' '),lw=annual?33:53;
  if((x(i)-lastX>=lw&&(x(n-1)-x(i)>=lw-1||i===n-1))||i===n-1){lastX=x(i);parts.push(`<text text-anchor="middle" x="${Math.min(W-lw/2,x(i))}" y="${H-5}">${label}</text>`)}
  parts.push(`<rect tabindex="0" role="img" aria-label="${date(m)} · ${money(now[i])}${has?' / '+date(prev(m))+' · '+money(old[i]):''}" data-i="${i}" x="${X+dx*i}" y="0" width="${dx}" height="${b+2}" fill="transparent"/>`)
 });
 el.innerHTML=`<div class="legend5"><span><i style="--k:${colors[0]}"></i>${annual?ms[0].slice(0,4):range(ms)}</span>${has?'<span><i class="'+(lineKind?'dash':'')+'" style="--k:'+colors[1]+'"></i>'+prev(ms[0]).slice(0,4)+'</span>':''}</div><div class="plot"><svg role="group" aria-label="Serie de costos" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg><div class="tooltip5" hidden></div></div>`;
 const tooltip=el.querySelector('.tooltip5');
 el.querySelectorAll('[data-i]').forEach(r=>{const i=+r.dataset.i;
  const show=()=>{tooltip.innerHTML=`<b>${date(ms[i])}</b><br>${money(now[i])}${has?'<br>'+date(prev(ms[i]))+' · '+money(old[i]):''}`;tooltip.hidden=false;tooltip.style.left=Math.max(0,Math.min(W-tooltip.offsetWidth,x(i)+10))+'px'};
  r.onfocus=r.onpointerenter=r.onclick=show;r.onblur=r.onpointerleave=()=>tooltip.hidden=true;
 })
}
function mix(){
 const items=group(focusRows,'category'),t=total(focusRows),valid=t>0&&items.every(i=>i.value>=0);let pos=0;
 let circle=items.map(({key,value},i)=>{const val=valid?value/t*100:0,offset=pos;pos+=val;return `<circle cx="50" cy="50" r="40" fill="none" pathLength="100" stroke="${colorFor(key,i)}" stroke-width="14" stroke-dasharray="${Math.max(0,val-Math.min(.55,val/3))} 100" stroke-dashoffset="${-offset}" transform="rotate(-90 50 50)"><title>${esc(key)} · ${money(value)}</title></circle>`}).join('');
 let ring=valid&&items.length<12?`<div class="ring"><svg viewBox="0 0 100 100" role="img" aria-label="Proporción por componente">${circle}</svg><div><span>Componentes</span><b>${items.length}</b></div></div>`:'';
 const legend=items.map(({key,value},i)=>`<button data-cat="${esc(key)}" title="${esc(key)} · ${money(value)}"><i class="dot5" style="--k:${colorFor(key,i)}"></i><span>${esc(key)}</span><b>${valid?percent(value,t):compact(value)}</b></button>`).join('');
 return panel('Composición del costo','Selecciona un componente para filtrarlo',`<div class="mix">${ring}<div class="mix-list">${legend}</div></div>`+(valid?'':'<p class="meta">Hay ajustes netos o un total sin base porcentual. Se muestran importes.</p>'))
}
function rank(key){
 const items=group(focusRows,key==='code'?centerKey:key),max=Math.max(...items.map(x=>Math.abs(x.value)),1),site=key==='site';
 return panel(site?'Costos por ámbito':'Centros de mayor costo',`Primeros ${Math.min(6,items.length)} de ${num(items.length)} · COP`,items.slice(0,6).map(({key:k,rows,value},i)=>`<button class="rank-row" data-${site?'site':'code'}="${esc(k)}" title="${esc(site?k:rows[0].name)} · ${money(value)}"><span class="title">${esc(site?k:rows[0].name)}</span><span class="rail"><i style="width:${Math.abs(value)/max*100}%;background:${value<0?'#be5536':site?'#2255d8':'#00887f'}"></i></span><strong>${compact(value)}</strong></button>`).join(''),jump(site?'sedes':'centros','Ver todos'))
}
const missingNote=()=>{const dates=sorted(focusRows),n=windowMs.length-dates.length;
 const unknown=focusRows.filter(r=>!['Administrativo','Operativo'].includes(r.type));
 return (n?tip(`Faltan registros en ${n} meses de la selección. Los vacíos se mantienen como ND.${n<=6?' '+windowMs.filter(m=>!dates.includes(m)).map(date).join(', ')+'.':''}`,true):'')+(unknown.length?tip(`${money(total(unknown))} en centros sin grupo operativo o administrativo. Se incluyen en el total. Verifica la clasificación.`,true):'')
};
function overview(){
 return cards(focusRows,refRows)+missingNote()+(window.ResultadosESE?.resumen?.()||'<a class="g14-link ese-result-link" href="#resultados">'+icon('wallet')+'<span><b>Ventas y resultados</b><small>Consulta las ventas reconocidas y revisa los resultados por período.</small></span>'+icon('arrow-right')+'</a>')+'<div class="grid5">'+graphPanel()+mix()+'</div><div class="grid5 even">'+rank('site')+rank('code')+'</div><a class="g14-link" href="#costeo">'+icon('calculator')+'<span><b>Costeo de servicios</b><small>Consulta el costo mensual y calcula el costo por unidad.</small></span>'+icon('arrow-right')+'</a><a class="g14-link" href="#cobertura">'+icon('table-2')+'<span><b>Cobertura de costos 2027</b><small>Revisa las referencias pendientes del portafolio comercial por sede y servicio.</small></span>'+icon('arrow-right')+'</a>'+tip('<b>Alcance.</b> M indica millones de pesos colombianos. «Toda la E.S.E.» incluye también los centros administrativos, extramurales y demás ámbitos operativos. «Red de 14 sedes» y «Siete sedes principales» solo reúnen centros operativos de esas sedes. Los costos de apoyo aún no se han redistribuido.')
}
function areaPage(){
 const items=group(focusRows,'site'),t=total(focusRows),cats=unique(focusRows,'category');
 return '<div class="mainstack">'+panel('Comparativo por ámbito','Valores en COP · Selecciona una fila para explorar sus centros.',table(['Sede o ámbito','Centros',...cats.map(esc),'Total','Peso'],items.map(({key,rows,value})=>[`<button class="dataLink" data-site="${esc(key)}">${esc(key)}</button>`,unique(rows,'code').length,...cats.map(k=>{let a=rows.filter(r=>r.category===k);return a.length?money(total(a)):'—'}),'<b>'+money(value)+'</b>',percent(value,t)]),['Total',unique(focusRows,'code').length,...cats.map(k=>money(total(focusRows.filter(r=>r.category===k)))),money(t),percent(t,t)]))+tip('Un ámbito puede corresponder a una sede, una unidad administrativa o un grupo sin sede específica. Cada registro se cuenta una sola vez. El guion indica que no se registraron valores en el cruce.')+'</div>'
}
function trend(){
 const ms=windowMs,now=series(focusRows),prior=series(refRows,ms.map(prev)),ops=series(focusRows.filter(r=>r.type==='Operativo')),adm=series(focusRows.filter(r=>r.type==='Administrativo'));
 const rows=ms.map((m,i)=>[date(m),money(ops[i]),money(adm[i]),'<b>'+money(now[i])+'</b>',money(prior[i]),now[i]==null?'ND':delta(now[i],prior[i])]);
 return '<div class="mainstack">'+graphPanel(true)+panel('Mes a mes','Comparación con el mismo mes del año anterior en COP. Las variaciones no califican el desempeño.',table(['Mes','Operativo','Administrativo','Costo total','Año anterior','Variación'],rows))+missingNote()+'</div>'
}
function ledger(center=true){
 return panel(center?'Directorio de centros':'Detalle por cuenta y concepto',center?'Selecciona un centro para ver el desglose.':'Importes netos del período seleccionado. Las filas con el mismo código y concepto se agrupan.',`<div class="fit"><input type="search" class="field5" id="find" placeholder="Buscar nombre o código" aria-label="Buscar nombre o código" value="${esc(search)}"><select class="field5" id="sort" aria-label="Ordenar"><option value="desc">Mayor costo</option><option value="asc">Menor costo</option><option value="name">Nombre A–Z</option></select></div><div id="ledger" style="margin-top:16px"></div>`)
}
function showLedger(){
 const center=page==='centros',t=total(focusRows),norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=norm(search);
 const rs=group(focusRows,center?centerKey:r=>JSON.stringify([r.account||'',r.detail||'',r.category])).filter(item=>{
 const r=item.rows[0];return norm(center?[r.code,r.name,r.site]:[r.category,r.detail,r.account]).includes(q)});
 const name=r=>center?r.name:r.detail||r.category;
 if(sortMode==='asc')rs.reverse();if(sortMode==='name')rs.sort((a,b)=>name(a.rows[0]).localeCompare(name(b.rows[0]),'es'));
 const count=12,pages=Math.max(1,Math.ceil(rs.length/count));listPage=Math.min(listPage,pages-1);
 const keys=center?['Centro y código','Ámbito','Grupo','Meses','Costo neto','Peso']:['Concepto y cuenta','Componente','Centros','Meses','Costo neto','Peso'];
 const rows=rs.slice(listPage*count,(listPage+1)*count).map(({key,value,rows})=>{
 const r=rows[0];return [`<button class="dataLink" data-${center?'code':'account'}="${esc(key)}">${esc(name(r))}</button><small>${esc(center?r.code:r.account||'Cuenta no desagregada')}</small>`,...(center?[esc(r.site),esc(r.type)]:[esc(r.category),unique(rows,'code').length]),sorted(rows).length,'<b>'+money(value)+'</b>',percent(value,t)]});
 $('#sort').value=sortMode;
 $('#ledger').innerHTML=rs.length?table(keys,rows)+`<div class="pager"><span>${num(rs.length)} resultados · Página ${listPage+1} de ${pages}</span><div class="fit"><button class="btn" data-step="-1" ${!listPage?'disabled':''}>Anterior</button><button class="btn" data-step="1" ${listPage+1>=pages?'disabled':''}>Siguiente</button></div></div>`:'<p class="empty">Sin coincidencias. Prueba con otro nombre o código.</p>'
}
function openDialog(title,html){$('#dialogTitle').textContent=title;$('#dialogContent').innerHTML=html;dlg.showModal();dlg.scrollTop=0}
function drill(key,isCode){
 const rs=focusRows.filter(r=>isCode?centerKey(r)===key:JSON.stringify([r.account||'',r.detail||'',r.category])===key),r=rs[0];if(!r)return;
 const t=total(rs),g=group(rs,isCode?'category':centerKey);
 const amounts=series(rs);
 openDialog(isCode?r.name:(r.detail||r.category),`<div class="mainstack"><p>${esc(isCode?r.site+' · '+r.code:r.account||'Sin cuenta')} · ${range(windowMs)}</p><h2>${money(t)} COP</h2>${table([isCode?'Componente':'Centro','Costo','Participación'],g.map(x=>[esc(isCode?x.key:x.rows[0].name),money(x.value),percent(x.value,t)]))}${table(['Mes','Costo neto'],windowMs.map((m,i)=>[date(m),money(amounts[i])]))}<button class="btn" id="raw">${icon('download')} Descargar detalle CSV</button></div>`);
 $('#raw').onclick=()=>csv('ESE-CEO-detalle-costos',rawTable(rs))
}



function unitsTable(){
 const key=r=>JSON.stringify([r.month,r.site,r.code,r.service||'']);
 const sourceUnits=new Map();
 for(const r of data)if(r.units>0)sourceUnits.set(key(r),r.units);
 const available=focusRows.filter(r=>sourceUnits.has(key(r))),omitted=focusRows.length-available.length;
 if(!available.length)return '<div class="mainstack docs5">'+panel('Falta el volumen de producción','Para calcular el costo registrado por unidad se necesita una cantidad del mismo período, centro y servicio.',`<ol><li>Descarga la plantilla de <a href="#cargar">Cargar archivos</a>.</li><li>Informa el servicio y las unidades producidas una sola vez por mes, sede, centro y servicio. Registra los costos en las filas del mismo grupo.</li><li>Confirma la carga. Aquí verás el importe por unidad y el soporte por mes.</li></ol><div class="fit" style="margin-top:20px"><a class="btn primary" href="#cargar">${icon('upload')} Cargar datos</a><a class="btn" href="#costeo">Costear un servicio</a></div>`)+tip('La serie de costos de la ESE no incluye producción homogénea atribuida a cada centro. Las consultas por sede no se usan como denominador.')+'</div>';
 const summary=group(available,r=>JSON.stringify([r.site,r.code,r.service||''])).map(({rows,value})=>{
  const vol=[...new Set(rows.map(key))].reduce((acc,k)=>acc+sourceUnits.get(k),0),r=rows[0];
  return [r.service||'Sin servicio especificado',r.code,r.site,sorted(rows).length,vol,value,value>0&&Number.isSafeInteger(vol)&&cents(value)/vol>=0.5?Math.round(cents(value)/vol)/100:null]
 });
 const headings=['Servicio','Centro','Ámbito','Meses','Unidades','Costo COP','COP por unidad'];
 const view=r=>[esc(r[0]),esc(r[1]),esc(r[2]),r[3],num(r[4],Number.isInteger(r[4])?0:2),money(r[5]),'<b>'+money(r[6])+'</b>'];
 const result='<div class="mainstack">'+tip('El importe se divide entre la producción informada del mismo servicio, ámbito, centro y mes. Los períodos se consolidan ponderando por unidades. Verifica que las prestaciones sean homogéneas. ND indica que el costo no es positivo o que el cálculo excede la precisión admitida.'+(state.cat?' Filtro activo de componente. Se presenta únicamente el costo parcial seleccionado.':''),!!state.cat)+(omitted?tip(num(omitted)+' filas sin producción coincidente por '+money(total(focusRows)-total(available))+' quedan fuera del cálculo.',true):'')+panel('Importes por unidad registrada','Antes de la distribución secundaria · '+num(summary.length)+' grupos',table(headings,summary.map(view)),'<button class="btn" id="downloadUnits">Descargar CSV</button>')+'</div>';
 queueMicrotask(()=>{if($('#downloadUnits'))$('#downloadUnits').onclick=()=>csv('ESE-CEO-costos-unitarios',[headings,...summary.map(r=>r.map(v=>v??"ND"))])});
 return result
}

function quality(){
 const active=data===original,logs=snapshot?.meta.log||[],pack=snapshot?.pack||new Map(),last=logs[0];
 const neg=data.filter(r=>r.amount<0),unsited=data.filter(r=>r.site==='Sin sede'),g=group(data,'month').sort((a,b)=>b.key.localeCompare(a.key));
 const monthly=g.map(({key,rows,value})=>{
  const record=pack.get(key),a=BASE.control.find(r=>r[0]===key);
  const verified=record?record.cents===cents(value):a&&a[2]===cents(value);
  return [date(key),record?'<span class="pill saved">Local</span>':'Serie ESE',num(unique(rows,'code').length),num(rows.length),money(value),record?esc(storedAt(record.stamp)):'—',verified?(record?'Guardado':'Conciliado'):'Revisar']
 });
 const gaps=[];
 if(months.length)for(let y=+months[0].slice(0,4);y<=+months.at(-1).slice(0,4);y++)for(let m=1;m<=12;m++){const key=y+'-'+String(m).padStart(2,'0');if(key>months[0]&&key<months.at(-1)&&!months.includes(key))gaps.push(date(key))}
 const calendar=years.map(y=>`<div class="db-year"><b>${esc(y)}</b><div>${LABEL.map((l,i)=>{
  const month=y+'-'+String(i+1).padStart(2,'0'),ok=months.includes(month),local=pack.has(month);
  return ok?`<button data-period="${month}" class="db-month ${local?'custom':''}" aria-label="${l} ${y}, ${local?'carga local':'serie ESE'}. Abrir en el BI">${l}</button>`:`<span class="db-month none" title="Sin registro">${l}</span>`
 }).join('')}</div></div>`).join('');
 const changed=logs.map(item=>[esc(storedAt(item.stamp)),esc(actionLabels[item.op]),'<details><summary>'+item.months.length+' '+(item.months.length===1?'mes':'meses')+'</summary><div class="db-details">'+item.months.map(date).join(' · ')+'</div></details>',money(item.before/100),money(item.after/100)]);
 const dbhead=panel(esc(source),range(months)+' · Base completa, independiente de los filtros',`<div class="db-summary"><div><span>Períodos</span><b>${months.length} meses</b></div><div><span>Centros</span><b>${num(unique(data,'code').length)}</b></div><div><span>Registros agrupados</span><b>${num(data.length)}</b></div><div><span>Costo registrado</span><b>${money(total(data))}</b></div></div><div class="fit db-actions"><a href="#cargar" class="btn primary">${icon('upload')} Actualizar meses</a><button class="btn" id="saveAll">${icon('download')} Copia completa CSV</button>${snapshot?.meta.undo?'<button class="btn" id="undo">'+icon('history')+' Deshacer último cambio</button>':''}</div><p class="meta">${active?'La serie publicada excluye los tres libros acumulados. Los ceros de la matriz original no generan una fila adicional.':'Al volver a abrir este sitio, se recupera tu base de este navegador. La copia completa permite trasladar los datos a otro perfil o equipo.'}</p>`,
  !storageIssue?`<span class="pill">${icon('shield-check')} ${stale?'Actualización pendiente':last?'Último guardado · '+esc(storedAt(last.stamp)):'Serie original'}</span>`:'');
 return `<div class="mainstack">${dbhead}
 ${window.Importar?.traza?.(snapshot)||''}
 ${panel('Calendario de costos','Elige un mes para consultarlo en el BI.',calendar,'<div class="db-legend"><span>Serie ESE</span><span>Local</span><span>Sin datos</span></div>')}
 ${gaps.length?tip('Meses intermedios sin registro · '+gaps.slice(0,26).join(', ')+(gaps.length>26?'…':''),true):''}
 ${unsited.length?tip(num(unsited.length)+' registros sin sede con un total de '+money(total(unsited))+'. Revisa la equivalencia del centro antes de asignarlo.',true):''}
 ${last?panel('Historial de cargas','Últimos 12 cambios confirmados en este navegador · Importes de la base completa en COP.',table(['Fecha','Operación','Períodos','Total anterior','Total guardado'],changed)):''}
 ${active?tip('Los 33 libros mensuales contienen 242 ajustes negativos en origen. En la conciliación se detectaron 102 pares de Consumo y Dispensación con importes coincidentes. Se mantienen en el total hasta que Costos confirme su tratamiento.',true):tip('Se conservan '+num(neg.length)+' registros agrupados con saldo negativo por '+money(total(neg))+'. La verificación del archivo no acredita la asignación institucional de cada centro.')}
 ${panel('Cobertura mensual','Un registro activo por período. Cada mes puede contener movimientos de muchos centros y cuentas.',table(['Mes','Origen','Centros','Filas agrupadas','Total COP','Actualización local','Estado'],monthly))}
 ${panel('Almacenamiento en este equipo','',`<p>Los datos confirmados se guardan en este perfil del navegador. No se sincronizan entre equipos. Si borras los datos del sitio, cambias de perfil o cierras una sesión privada, podrías perder las cargas locales.</p><p class="meta" style="margin-top:12px">Guarda una copia completa después de cada cierre. Para recuperarla en otro equipo, impórtala desde Cargar archivos y selecciona el reemplazo de base. La copia CSV guarda los movimientos, sin historial ni simulaciones.</p>${active&&!last?'':'<div class="fit db-actions"><button class="btn" id="restore">Restaurar serie ESE</button></div>'}`)}
 </div>`
}

function help(){
 return `<div class="mainstack docs5">
 ${panel('De la carga al análisis','',`<ol><li>En <a href="#cargar">Cargar archivos</a> descarga la plantilla o usa un archivo mensual de costos de Índigo. Descomprime los archivos RAR antes de seleccionarlos.</li><li>Verifica período, hoja, columnas, separadores, importes y filas rechazadas. Por defecto solo se agregan meses nuevos. Si necesitas corregir uno, selecciona el mes explícitamente y usa su archivo completo. El reemplazo de la base completa requiere confirmación adicional.</li><li>En <a href="#control">Control de datos</a> revisa la cobertura mensual y los centros sin sede. Puedes deshacer la última carga o corrección desde el historial de tu equipo. Conserva una copia completa en CSV antes de borrar los datos del navegador, cambiar de equipo o utilizar otro perfil. Para recuperar esa copia, selecciona solo ese CSV y confirma el reemplazo completo.</li><li>Filtra por período, sede, grupo y componente. Abre un centro o una cuenta para examinar su detalle y descargarlo.</li><li>Usa <a href="#distribucion">Distribución</a> para ensayar inductores de reparto y <a href="#costeo">Costeo de servicios</a> para obtener el costo del mes. Si existe producción, el importe unitario se calcula directamente. Para evaluar recursos, capacidad y pago, usa el simulador avanzado. Estos cálculos se conservan aparte del registro histórico.</li></ol>`)}
 ${panel('Costeo de servicios','',`<p>En <a href="#red2027">Rutas 2027</a> modela primeras consultas y controles según la asistencia. En <a href="#evento">Venta por evento</a> compara el costo de Comercial con el precio sugerido de 2027. Una modalidad mixta exige validar la cobertura con la EPS. Estas simulaciones no cambian el P&amp;G.</p><p>En <a href="#costeo">Costo del mes</a>, selecciona sede, centro y período. Se suman todos los componentes de la base activa, sin filtros del tablero. Si el archivo incluye servicio y producción, se obtiene el costo por unidad del grupo exacto. En su ausencia, completa el volumen homogéneo del período. Las ediciones de esta vista son temporales.</p><p>Para un CUPS específico sin costeo propio, informa la participación documentada en el centro y sus unidades. Algunas ecografías y consultas del CAIMI permiten consultar los registros RIPS como referencia de actividad. Valida su correspondencia y la base de reparto. La modalidad Referencia 2027 permite consultar la hoja PORTAFOLIO POR SEDES localmente durante esta sesión. El simulador avanzado conserva escenarios de planeación y sensibilidad.</p>`)}
 ${panel('Ventas y resultados','',`<p>En <a href="#resultados">Ventas y resultados</a> revisa la información institucional y sus cortes. La serie mensual de costos se calcula con todos los registros de la base activa. Cambiar los filtros del BI no modifica ese cálculo. Las cargas locales sustituyen o agregan los meses que confirmes.</p>`)}
 ${panel('Cobertura del portafolio 2027','',`<p>Abre <a href="#cobertura">Cobertura 2027</a> para revisar cuántos procedimientos tienen costo positivo por sede, servicio y modalidad. La referencia comercial es independiente de los registros mensuales y no se modifica al cargar archivos. Los filtros y las descargas de esta vista operan únicamente sobre conteos.</p>`)}
 ${panel('Lectura de las cifras','',`<p>La serie de referencia se deriva de los archivos costos.csv y control_costos.csv del anexo de series de la Fase II. Cubre enero de 2024 a septiembre de 2026. Cada mes se utiliza una vez. Los importes se suman por centavos y se redondean solo al mostrarlos.</p><p>El grupo identifica centros operativos o administrativos. El ámbito corresponde a la clasificación del centro en la fuente y puede incluir agrupaciones administrativas o extramurales. La selección inicial abarca toda la E.S.E., incluidos los centros administrativos y demás ámbitos de la serie. CAIMI identifica una sede. La red de 14 sedes agrupa los centros operativos de ${[...network14].sort((a,b)=>a.localeCompare(b,'es')).join(', ')}. Las siete sedes principales son ${BASE.primary.join(', ')}.</p><p>Los componentes son mano de obra, gastos generales, consumo, activos fijos y dispensación. Se presentan saldos antes del reparto secundario. No se calcula un resultado neto a partir de las facturas de cápita.</p><p>ND indica que falta un registro o una base de comparación válida. Una variación porcentual requiere un valor anterior positivo y el mismo alcance. Los cambios de codificación o del número de centros también afectan la evolución.</p>`)}
 ${panel('Uso local y protección de la información','',`<p>Al confirmar se guardan los campos de análisis en el perfil del navegador, sin subirlos a GitHub ni al tablero gerencial. El archivo original no se archiva. Los escenarios de simulación siguen siendo temporales. Usa únicamente datos agregados, sin información personal, clínica ni reservada. El almacenamiento no está cifrado por el aplicativo y puede ser accesible desde otras páginas del mismo dominio o por personas que usen tu perfil.</p><p>Usa el mismo enlace y perfil del navegador para recuperar la base al volver. En modo privado, la información puede perderse al cerrar. Para trabajar sin conexión, abre index.html desde una copia extraída del paquete completo. El almacenamiento sin conexión depende del navegador y no se comparte con la web. El enlace al tablero gerencial requiere conexión.</p><div class="fit" style="margin-top:16px"><a href="LICENSE-SHEETJS.txt">SheetJS CE</a><a href="LICENCIA-ICONOS.txt">Iconos Lucide</a></div>`)}
 </div>`
}
function rawTable(rs){return [['Mes','Código centro','Centro','Sede','Grupo','Tipo de costo','Valor','Cuenta','Detalle cuenta','Servicio','Unidades'],...rs.map(r=>[r.month,r.code,r.name,r.site,r.type,r.category,r.amount,r.account||'',r.detail||'',r.service||'',r.units??''])]}
function excel(){
 const wb=XLSX.utils.book_new();
 const add=(name,arr,widths)=>{const sheet=XLSX.utils.aoa_to_sheet(arr);sheet['!cols']=widths.map(wch=>({wch}));if(arr.length>1)sheet['!autofilter']={ref:sheet['!ref']};XLSX.utils.book_append_sheet(wb,sheet,name)};
 add('Registro',rawTable(focusRows),[13,18,42,26,19,27,21,17,47,30,15]);
 const codeTable=group(focusRows,centerKey).map(({rows,value})=>[rows[0].code,rows[0].name,rows[0].site,rows[0].type,sorted(rows).length,value]);
 add('Centros',[['Código','Centro','Ámbito','Grupo','Meses','Costo en COP'],...codeTable],[17,48,28,21,12,25]);
 add('Serie mensual',[['Mes','Costo en COP','Centros'],...group(focusRows,'month').sort((a,b)=>a.key.localeCompare(b.key)).map(v=>[v.key,v.value,unique(v.rows,'code').length])],[16,23,15]);
 const whole=['control','ayuda','cargar'].includes(page);add('Alcance',[['Filtro','Valor'],['Entidad','E.S.E. Carmen Emilia Ospina'],['Base',source],['Período',range(windowMs)],['Ámbito',whole?'Toda la E.S.E.':state.site==='__red14'?'Red de 14 sedes':state.site==='__seven'?'Siete sedes principales':state.site||'Toda la E.S.E.'],['Grupo',whole?'Todos':state.type||'Todos'],['Componente',whole?'Todos':state.cat||'Todos'],['Costo registrado COP',total(focusRows)],['Método','Registro antes de distribución secundaria. Sin escenarios.']],[22,70]);
 XLSX.writeFile(wb,'ESE-CEO-costos.xlsx',{compression:true})
}
function exportMenu(){
 if(page==='paquetes'){const a=document.createElement('a');a.href='paquetes.xlsx'+(location.protocol==='file:'?'':'?v=2.3');a.download='paquetes.xlsx';a.click();return}
 if(page==='referencia'){const a=document.createElement('a');a.href='referencia.xlsx'+(location.protocol==='file:'?'':'?v=2.3');a.download='referencia.xlsx';a.click();return}
 if(['protocolos','inductores','historial'].includes(page))return window.TallerCEO.export('xlsx');
 if(page==='institucional'){const a=document.createElement('a');a.href='oferta-2026.xlsx';a.download='oferta-2026.xlsx';a.click();return}if(page==='red2027'){const a=document.createElement('a');a.href='ficha-actuarial.xlsx';a.download='ficha-actuarial.xlsx';a.click();return}if(page==='evento')return window.EventoESE.download();if(page==='costeo')return window.CosteoRapido.exportar();
 if(page==='resultados'){
  if(typeof window.ResultadosESE?.exportar==='function')return window.ResultadosESE.exportar();
  return window.print()
 }
 if(page==='cobertura')return window.Cobertura.exportMenu();
 if(!focusRows.length)return toast('No hay registros en la selección.');
 const action=(id,ic,a,b)=>`<button class="export-opt" id="${id}">${icon(ic)}<span><b>${a}</b><small>${b}</small></span></button>`;
 openDialog('Exportar datos de costos',`<p style="margin:0 0 20px">${num(focusRows.length)} filas · ${range(windowMs)} · ${money(total(focusRows))} COP</p>`+action('xls','file-spreadsheet','Libro de Excel','Registro, centros, serie mensual y alcance de los filtros.')+action('txt','table-2','Registro en CSV','Solo filas filtradas. Para respaldar todos los meses, usa la copia completa.')+action('allcsv','database-zap','Copia de toda la base en CSV','Incluye todos los meses y centros, sin aplicar filtros.')+action('pdf','printer','Imprimir o guardar PDF','Vista actual con los filtros seleccionados.')+'<p class="meta">Para exportar un escenario, usa el botón del simulador correspondiente. Los archivos de datos incluyen la selección completa, sin limitarse a la página de la tabla.</p>');
 $('#xls').onclick=()=>{dlg.close();try{excel()}catch(e){toast('No se completó el libro. Exporta el registro en CSV.')}};
 $('#allcsv').onclick=()=>{csv('ESE-CEO-base-completa-'+months.at(-1),rawTable(data));dlg.close()};
 $('#txt').onclick=()=>{csv('ESE-CEO-costos',rawTable(focusRows));dlg.close()};
 $('#pdf').onclick=()=>{dlg.close();window.print()}
}
function render(){
 const choice=nav.find(n=>n[1]===page)||nav[0],global=['control','ayuda','cargar','cobertura','resultados','costeo','evento','red2027','institucional','referencia','paquetes','protocolos','inductores','historial'].includes(page);
 document.title=page==='bi'?'BI de costos de la E.S.E. Carmen Emilia Ospina':choice[3]+' | BI de costos · E.S.E. Carmen Emilia Ospina';
 $('#heading').innerHTML=`<div class="row5"><div><h1>${page==='bi'?'BI de costos de la E.S.E. Carmen Emilia Ospina':choice[3]}</h1><p>${choice[4]}</p></div>${global?'':`<span class="pill">${icon(data===original?'calendar-days':'shield-check')} ${data===original?'Corte · '+date(months.at(-1)):'Base local · '+num(months.length)+' meses'}</span>`}</div>`;
 markStorage();
 $$('#nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 filter();
 $('#export').disabled=!focusRows.length;$('#load').setAttribute('aria-current',page==='cargar'?'page':'false');
 $('#dialogContent').replaceChildren();holder.replaceChildren();
 if(['protocolos','institucional','red2027','referencia'].includes(page))holder.insertAdjacentHTML('afterbegin','<a class="pk-link" href="#paquetes"><b>Paquetes 2027 · Costos y precios</b><span>Qué incluye cada precio y cómo se compara en Neiva y Huila</span><b>Comparar 5 opciones →</b></a>');
 const ctx={page,rows:focusRows,source,commit,siteFor,toast,icon,esc,money,num,csv};
 if(page==='resultados'){
  if(typeof window.ResultadosESE?.render!=='function'){
   holder.innerHTML=tip('No se pudo abrir el módulo de resultados. Vuelve a cargar la página.',true);$('#export').disabled=true;return
  }
  holder.innerHTML=window.ResultadosESE.render();
  window.ResultadosESE.bind?.(holder);
  return
 }
 if(['protocolos','inductores','historial'].includes(page)){
 const node=document.createElement('div');holder.append(node);
 window.TallerCEO.mount(node,page,data,months,source+(snapshot?.meta?.rev&&data!==original?' · Revisión '+String(snapshot.meta.rev).slice(0,10):''),toast,icon);
 $('#export').disabled=false;return}
 if(page==='paquetes'){const node=document.createElement('div');holder.append(node);window.PaquetesCEO.mount(node,true);$('#export').disabled=false;return}
 if(page==='referencia'){const node=document.createElement('div');holder.append(node);window.ReferenciaCEO.mount(node,true);$('#export').disabled=false;return}
 if(page==='institucional'){const node=document.createElement('div');holder.append(node);window.OfertaESE.mount(node,true);$('#export').disabled=false;return}
 if(page==='red2027'){holder.insertAdjacentHTML('beforeend','<a class="rf-banner" href="#referencia"><div><strong>Remisiones y talento humano</strong><span>CAIMI · 1.553 ubicaciones efectivas en 2.076 trámites (jun 2025–nov 2026). Matriz 2026 con 47 asignaciones.</span></div><b>Ver evidencia →</b></a>');const node=document.createElement('div');holder.append(node);window.RedESE.mount(node,true);$('#export').disabled=false;return}
 if(page==='evento'){window.EventoESE.mount(holder,true);$('#export').disabled=false;return}
 if(page==='costeo'){
  window.CosteoRapido.mount(holder,{...ctx,local:new Set(snapshot?.meta.local||[]),initialSite:state.site});return
 }
 if(page==='cobertura'){
  const mount=document.createElement('div');holder.append(mount);
  window.Cobertura.mount(mount,{icon,esc,num,percent,csv,toast,openDialog,dlg});
  return
 }
 if(!focusRows.length){holder.innerHTML='<div class="panel empty"><h2>Sin registros para estos filtros</h2>Prueba con otro grupo o amplía el período.<br><button class="btn" id="resetEmpty">Restablecer filtros</button></div>';return}
 if(page==='cargar'||page==='distribucion'){
  const mount=document.createElement('div');holder.append(mount);
  if(page==='cargar'){if(!storageIssue)Importar.render(mount,ctx);else mount.innerHTML=tip('Usa la sección Control de datos para consultar la serie ESE.')}else Costeo.render(mount,ctx);
  return
 }
 holder.innerHTML=({bi:overview,sedes:areaPage,centros:()=>ledger(true),cuentas:()=>ledger(false),series:trend,unitarios:unitsTable,control:quality,ayuda:help})[page]();
 if(page==='bi'||page==='ayuda')holder.insertAdjacentHTML('afterbegin','<div class="tl-links"><a href="#protocolos">Costear por protocolo →<span>Recursos, tiempos, capacidad y margen por servicio.</span></a><a href="#inductores">Distribuir una factura →<span>Directos y prorrateo de costos o gastos por centro.</span></a><a href="#historial">Historial y respaldo →<span>Abrir versiones y conservar las simulaciones.</span></a></div>');
 if(page==='bi')holder.insertAdjacentHTML('afterbegin','<a class="pk-link" href="#paquetes"><b>Paquetes 2027 · Costos y precios</b><span>Qué incluye cada precio y cómo se compara en Neiva y Huila</span><b>Comparar 5 opciones →</b></a>');
 if(page==='ayuda'||page==='control')holder.insertAdjacentHTML('afterbegin','<div class="tl-method"><a href="guia-costos.pdf?v=2.3" target="_blank" rel="noopener">Manual de la Oficina de Costos ↗</a><a href="#cargar">Cargar y validar Índigo</a><a href="#historial">Respaldar escenarios</a></div>');
 if($('#chart'))graph();
 if($('#ledger'))showLedger()
}
function closeNav(){document.body.classList.remove('open');$('#veil').hidden=true;$('#toggle').setAttribute('aria-expanded','false')}
function navigate(){
 if(!started)return;
 if(location.hash==='#main'&&page){$('#main').focus();return}
 page=nav.find(n=>n[1]===location.hash.slice(1))?.[1]||'bi';search='';listPage=0;closeNav();dlg.close();render();window.scrollTo(0,0);$('#main').focus({preventScroll:true})
}
navEl.innerHTML=nav.map(([section,key,ic,name])=>(section?'<div class="groupHead">'+section+'</div>':'')+`<a href="#${key}">${icon(ic)}${name}</a>`).join('');
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
$('#toggle').onclick=()=>{if(document.body.classList.contains('open'))closeNav();else{document.body.classList.add('open');$('#veil').hidden=false;$('#toggle').setAttribute('aria-expanded','true');$('#nav a').focus()}};
$('#veil').onclick=closeNav;navEl.onclick=closeNav;
$('#print').onclick=()=>['protocolos','inductores','historial'].includes(page)?window.TallerCEO.export('pdf'):window.print();$('#export').onclick=exportMenu;
$('#close').onclick=()=>dlg.close();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('open')){closeNav();$('#toggle').focus()}});
$('#filters').onchange=e=>{
 const {id,value}=e.target;state[id]=value;
 if(state.start>state.end){if(id==='start')state.end=state.start;else state.start=state.end}
 listPage=0;search='';render();$('#'+id)?.focus({preventScroll:true})
};
$('#filters').onclick=e=>{if(e.target.closest('#clear')){resetFilters();render();$('#year').focus()}};
holder.addEventListener('click',e=>{
 if(['costeo','distribucion','cargar','cobertura','resultados','evento','red2027','institucional','referencia','paquetes','protocolos','inductores','historial'].includes(page))return;
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('graph' in d){chartKind=d.graph;graph()}
 if('cat' in d){state.cat=state.cat===d.cat?'':d.cat;render();window.scrollTo(0,0)}
 if('site' in d){state.site=d.site;location.hash='centros'}
 if('code' in d)drill(d.code,true);
 if('account' in d)drill(d.account,false);
 if('step' in d){listPage+=Number(d.step);showLedger();$('#ledger').scrollIntoView({block:'nearest'})}
 if(b.id==='resetEmpty'){resetFilters();render()}
 if(b.id==='saveAll')csv('ESE-CEO-base-completa-'+months.at(-1),rawTable(data));
 if(b.id==='restore'||b.id==='undo')confirmAction(b.id==='undo');
 if(d.period){resetFilters();state.year='custom';state.start=state.end=d.period;location.hash='bi'}
});
holder.addEventListener('input',e=>{if(e.target.id==='find'){search=e.target.value;listPage=0;showLedger()}});
holder.addEventListener('change',e=>{if(e.target.id==='sort'){sortMode=e.target.value;listPage=0;showLedger()}});
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if($('#chart'))graph();if(innerWidth>1100)closeNav()},120)});
window.addEventListener('hashchange',navigate);
init();
})();
