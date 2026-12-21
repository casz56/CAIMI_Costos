// Vista comercial independiente. Solo usa recuentos de la propuesta G14.
(()=>{
'use strict';
const base=window.CoberturaG14;
const initial=()=>({site:'',svc:'',mode:'',scope:'',by:'site'});
let f=initial(), el, ui, current=[];
const scope=[['','Portafolio completo'],['pending','Sin costo positivo'],['pilot','Preselección CAIMI']];
const sum=(a,k)=>a.reduce((tot,r)=>tot+r[k],0);
const values=(a,k)=>[...new Set(a.map(r=>r[k]))].sort((a,b)=>a.localeCompare(b,'es'));
const options=(a,k,first)=>[['',first],...values(a,k).map(x=>[x,x])];
function filtered(){
 const rows=base.filter(r=>(!f.site||r.site===f.site)&&(!f.svc||r.svc===f.svc)&&(!f.mode||r.mode===f.mode));
 if(f.scope==='pilot')return rows.filter(r=>r.sel).map(r=>({...r,n:r.sel,ok:r.sel,missing:0,cls:0}));
 if(f.scope==='pending')return rows.filter(r=>r.n>r.ok).map(r=>({...r,n:r.n-r.ok,ok:0,sel:0,missing:r.nullMissing,cls:r.nullCls}));
 return rows
}
function rollup(rows){
 const n=sum(rows,'n'),ok=sum(rows,'ok');
 return {n,ok,gap:n-ok,sel:sum(rows,'sel'),missing:sum(rows,'missing'),cls:sum(rows,'cls')};
}
function grouped(rows,key){
 return values(rows,key).map(name=>({name,...rollup(rows.filter(r=>r[key]===name))})).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name,'es'))
}
const method=[
 ['Fuente','Frente G14 · Proyección comercial 2027, hoja Portafolio por sedes, filas 2 a 2.167. La propuesta no modifica los costos mensuales ni las cargas guardadas.'],
 ['Unidad','Cada combinación de sede y código CUPS se cuenta una vez. Las 2.166 filas se reducen a 2.154 pares tras agrupar 12 repeticiones de transporte. Un código ofrecido en dos sedes cuenta dos veces en la red.'],
 ['Sedes y servicios','Se usó el nombre de sede porque el código de Las Granjas cambia en la fuente. Las variantes de atención del parto se agrupan bajo una misma etiqueta.'],
 ['Cobertura','Porcentaje de pares con costo de referencia mayor que cero en la selección. Un cero o un dato vacío requiere validación de Costos. La existencia de una referencia no acredita su vigencia.'],
 ['Modalidad','La modalidad corresponde a la oferta institucional de la propuesta. Una prestación mixta puede estar incluida en cápita. Verificar el acuerdo antes de proyectar actividad adicional.'],
 ['Preselección','Solo para CAIMI. El análisis interno seleccionó 48 CUPS por evento con costo positivo, revisión económica preliminar y correspondencia con un servicio de mediana complejidad. Incluye 47 de imágenes no ionizantes y una interconsulta pediátrica. Se deben confirmar demanda, costos completos y disponibilidad.'],
 ['Cruce de servicios','Registro Especial de Prestadores de Servicios de Salud (REPS), sede 34, al 17 de diciembre de 2026. Se comparan códigos de servicio. Comprobar individualmente alcance, capacidad y condiciones antes de ofertar cada procedimiento.']
];
const label=()=>[f.site||'14 sedes',f.svc||'Todos los servicios',f.mode||'Ambas modalidades',scope.find(x=>x[0]===f.scope)[1]].join(' · ');
function dataTable(){
 return [['Propuesta','Selección','Sede','Servicio','Modalidad','Pares sede y CUPS','Costo positivo','Pendientes','Preselección CAIMI','Sin cruce REPS CAIMI','Revisar clase CAIMI'],...current.map(r=>[2027,scope.find(x=>x[0]===f.scope)[1],r.site,r.svc,r.mode,r.n,r.ok,r.n-r.ok,...(r.site==='CAIMI'?[r.sel,r.missing,r.cls]:['ND','ND','ND'])])];
}
function download(fmt){
 if(!current.length)return ui.toast('No hay datos en esta selección.');
 const file='ESE-CEO-cobertura-2027';
 try{
  if(fmt==='csv')return ui.csv(file,dataTable());
  const book=XLSX.utils.book_new();
  const add=(title,arr,widths)=>{const sh=XLSX.utils.aoa_to_sheet(arr);sh['!cols']=widths.map(wch=>({wch}));if(title==='Cobertura')sh['!autofilter']={ref:sh['!ref']};XLSX.utils.book_append_sheet(book,sh,title)};
  add('Cobertura',dataTable(),[13,26,24,38,21,22,19,18,24,25,25]);
  const notes=[['Entidad','E.S.E. Carmen Emilia Ospina'],['Selección',label()],['ND','Los indicadores de preselección y cruce REPS se calcularon solo en CAIMI.'],...method];
  const lines=notes.flatMap(([k,v])=>(v.match(/.{1,89}(?:\s|$)/g)||[v]).map((s,j)=>[j?'':k,s.trim()]));
  add('Método',lines,[26,102]);
  XLSX.writeFile(book,file+'.xlsx',{compression:true});
 }catch{ui.toast('No se pudo generar la descarga. Intenta con CSV.')}
}
function exportMenu(){
 const {openDialog,dlg,icon,esc}=ui;
 openDialog('Exportar cobertura 2027',`<p>${esc(label())}</p><p class="meta" style="margin:8px 0 18px">Conteos por sede, servicio y modalidad. La descarga excluye el histórico mensual.</p><div class="fit"><button type="button" id="gExcel" class="btn primary">${icon('file-spreadsheet')}Excel y método</button><button type="button" id="gCsv" class="btn">${icon('download')}CSV</button></div>`);
 for(const [id,fmt] of [['gExcel','xlsx'],['gCsv','csv']])dlg.querySelector('#'+id).onclick=()=>{dlg.close();download(fmt)}
}
function draw(){
 const {esc,icon,num,percent}=ui;
 current=filtered();
 const a=rollup(current), items=grouped(current,f.by), max=items[0]?.n||1;
 const showSite=f.site==='CAIMI',pilot=f.scope==='pilot';
 const field=(key,name,opts,disable=false)=>`<label>${name}<select id="g-${key}" class="field5" ${disable?'disabled':''}>${opts.map(([v,txt])=>`<option value="${esc(v)}" ${v===f[key]?'selected':''}>${esc(txt)}</option>`).join('')}</select></label>`;
 const card=(title,val,desc,ic,tone='')=>`<div class="k-box ${tone}"><div class="k-label"><i>${icon(ic)}</i>${title}</div><div class="k-val">${num(val)}</div><p class="k-foot">${desc}</p></div>`;
 const tab=(key,text)=>`<button data-by="${key}" class="${f.by===key?'on':''}" aria-pressed="${f.by===key}">${text}</button>`;
 const bySite=f.by==='site';
 const activeSvc=base.filter(r=>(!f.site||r.site===f.site)&&(!pilot||r.sel));
 const hasCaimi=current.some(r=>r.site==='CAIMI');
 const stats=`<div class="k-strip">${card(f.site?'Códigos CUPS':'Pares sede y CUPS',a.n,showSite?'Sede CAIMI':f.site?esc(f.site):num(values(current,'site').length)+' sedes en la selección','layers-3','accent')}${card('Con costo positivo',a.ok,percent(a.ok,a.n)+' de cobertura','shield-check')}${card('Por costear',a.gap,'Referencia vacía o en cero','triangle-alert','g-warn')}${card('Preselección',hasCaimi?a.sel:null,hasCaimi?'Para estudio en CAIMI':'Solo se evalúa CAIMI','hospital')}</div>`;
 const bars=items.map(r=>`<button type="button" class="g-bar" data-filter="${esc(r.name)}" aria-describedby="g-desc-${items.indexOf(r)}"><span>${esc(r.name)}</span><span class="g-track"><span style="width:${r.ok/max*100}%"></span><i style="width:${r.gap/max*100}%"></i></span><b>${num(r.n)}</b><span hidden id="g-desc-${items.indexOf(r)}">Filtrar. ${num(r.ok)} con costo positivo y ${num(r.gap)} pendientes</span></button>`).join('');
 const modeList=grouped(current,'mode').map(r=>`<div class="g-mode"><b>${esc(r.name)}</b><strong>${num(r.n)}</strong><span>${num(r.ok)} con costo positivo · ${num(r.gap)} pendientes</span></div>`).join('');
 const action=hasCaimi?`<h3>Cruce de servicios del CAIMI</h3><p>${num(sum(current.filter(r=>r.site==='CAIMI'),'n')-a.missing-a.cls)} con código coincidente y sin alerta de clasificación, ${num(a.missing)} sin coincidencia y ${num(a.cls)} con clasificación por revisar.</p><p>Este control es independiente de la cobertura de costos.</p>`:`<h3>Revisión por sede</h3><p>Confirma las referencias con Costos y valida la disponibilidad con el área asistencial. La preselección de mediana complejidad se realizó solo para el CAIMI.</p>`;
 const methodOpen=el.querySelector('details')?.open;
 el.innerHTML=`<div class="g-filters">${field('site','Sede',options(base,'site','Toda la red'),pilot)}${field('svc','Servicio',options(activeSvc,'svc','Todos los servicios'))}${field('mode','Modalidad',options(base,'mode','Ambas modalidades'),pilot)}${field('scope','Selección',scope)}<button class="btn" id="g-clear">Restablecer</button></div>
 <div class="fit"><p class="g-selection" role="status">${esc(label())} · ${num(a.n)} pares</p><button id="g-costear" class="btn">${icon("calculator")} Costear un servicio</button></div>
 ${a.n?stats+`<div class="grid5 g-grid"><section class="panel"><div class="c-header"><h2>${bySite?'Cobertura por sede':'Cobertura por servicio'}</h2><div class="toggle">${tab('svc','Servicio')}${tab('site','Sede')}</div></div><div class="legend5"><span><i style="--k:var(--teal)"></i>Con costo positivo</span><span><i style="--k:#c7750b"></i>Por costear</span></div><div class="g-bars">${bars}</div><p class="g-caption">Selecciona una barra para filtrar. La cifra de la derecha es el total de la fila.</p></section>
 <section class="panel g-side"><h2>Modalidad de la oferta</h2>${modeList}<div class="g-check">${action}</div><button class="btn" id="g-pilot">${pilot?'Volver al portafolio':'Ver preselección del CAIMI'} ${icon('arrow-right')}</button></section></div>
 <section class="panel g-table"><div class="c-header"><div><h2>Detalle de cobertura</h2><p>Conteos por ${bySite?'sede':'servicio'} en la selección actual.</p></div><button class="btn" id="g-export">${icon('download')}Exportar selección</button></div><div class="tbl5" tabindex="0" role="region" aria-label="Detalle de cobertura"><table><thead><tr><th>${bySite?'Sede':'Servicio'}</th><th>Total</th><th>Con costo positivo</th><th>Por costear</th><th>Cobertura</th><th>Preselección CAIMI</th></tr></thead><tbody>${items.map(r=>`<tr><th scope="row">${esc(r.name)}</th><td>${num(r.n)}</td><td>${num(r.ok)}</td><td>${num(r.gap)}</td><td>${percent(r.ok,r.n)}</td><td>${(bySite?r.name==='CAIMI':current.some(x=>x.svc===r.name&&x.site==='CAIMI'))?num(r.sel):'—'}</td></tr>`).join('')}</tbody></table></div><p class="g-caption">El guion indica que el alcance de la fila no incluye al CAIMI.</p></section>`:`<section class="panel empty"><h2>Sin registros en esta combinación</h2><p>Selecciona otra modalidad o restablece la vista.</p><button class="btn" id="g-all">Ver toda la red</button></section>`}
 <details class="panel g-method" ${methodOpen?'open':''}><summary>Ficha metodológica y fuentes</summary>${method.map(([t,desc])=>`<h3>${esc(t)}</h3><p>${esc(desc)}</p>`).join('')}</details>`;
 document.querySelector('#export').disabled=!a.n;
}
function mount(target,ctx){
 el=target;ui=ctx;el.className='g14';draw();
 el.onchange=e=>{
  const k=e.target.id.slice(2);
  if(!['site','svc','mode','scope'].includes(k))return;
  const wasPilot=f.scope==='pilot';f[k]=e.target.value;
  if(k==='site'){f.svc='';f.by=f.site?'svc':'site'}
  if(k==='scope'){
   if(f.scope==='pilot')f={...initial(),site:'CAIMI',mode:'Solo evento',scope:'pilot',by:'svc'};
   else if(wasPilot)f={...initial(),scope:f.scope};
  }
  draw();document.getElementById('g-'+k)?.focus({preventScroll:true});
 };
 el.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='g-export')return exportMenu();
  if(b.id==='g-costear'){window.CosteoRapido.abrir(f.site,f.svc);location.hash='costeo';return}
  if(b.id==='g-clear')f=initial();
  else if(b.id==='g-all')f={...initial(),site:'',by:'site'};
  else if(b.id==='g-pilot')f=f.scope==='pilot'?initial():{...initial(),site:'CAIMI',mode:'Solo evento',scope:'pilot',by:'svc'};
  else if(b.dataset.by)f.by=b.dataset.by;
  else if(b.dataset.filter)f[f.by]=b.dataset.filter;
  else return;
  draw();
  if(b.dataset.by){el.querySelector('[data-by="'+f.by+'"]').focus({preventScroll:true});return}
  document.getElementById(f.scope==='pilot'?'g-svc':'g-site').focus({preventScroll:true});
  window.scrollTo(0,0)
 };
}
window.Cobertura={mount,exportMenu};
})();
