(()=>{
'use strict';
const rips=window.ActividadCosteo;
const meses=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const fecha=m=>meses[+m.slice(5)-1]+' '+m.slice(0,4);
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
const uniq=arr=>Array.from(new Set(arr)).sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
const nf=new Intl.NumberFormat('es-CO',{maximumFractionDigits:2});
const cifra=v=>v==null?'ND':nf.format(v);
const initial=()=>({tab:'mes',site:'',month:'',code:'',service:'',cups:'',scope:'',units:'',share:'',name:'',via:'',catalogSite:'',catalogCode:'',q:'1',term:''});
let s=initial(),catalog=[],fromCover=false,pickSvc='',host,ctx,records,exportRows,exportName,entries=null;
const esc=x=>ctx.esc(x);
const money=x=>x==null?'Sin dato':ctx.money(x);
const cents=x=>Math.round(Number(x+'e2')||x*100);
const unitCost=(amount,units)=>Math.round(amount/units)/100;
const attr=(name)=>host.querySelector('[data-r="'+name+'"]');
const field=(key,title,items,val=s[key])=>`<label>${title}<select data-r="${key}">${items.map(([v,n])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
const inp=(key,title,ph,max,step='0.01',min=step,locked=false)=>`<label>${title}<input data-r="${key}" type="number" inputmode="${step==='1'?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${esc(s[key])}" placeholder="${esc(ph)}" required ${locked?'readonly':''}></label>`;
const btn=(key,text,primary=false)=>`<button type="button" class="btn${primary?' primary':''}" data-rc="${key}">${text}</button>`;
const step=(n,text)=>`<h2><span class="cs-index">${n}</span>${text}</h2>`;
const hint=(text,warn=false)=>`<div class="rq-hint${warn?' rq-warn':''}">${text}</div>`;
function group(rows){
 const map=new Map();
 for(const r of rows){
  const service=r.service||'',code=r.code||r.name||'Sin centro';
  const k=JSON.stringify([r.site,r.month,code,service]);
  if(!map.has(k))map.set(k,{site:r.site,month:r.month,code,service,name:r.name,amount:0,units:null,parts:new Map(),count:0});
  const g=map.get(k);
  if(Number(r.units)>0){g.units=Number(r.units);g.count++}
  g.amount+=cents(r.amount);g.parts.set(r.category,(g.parts.get(r.category)||0)+cents(r.amount))
 }
 return Array.from(map.values()).sort((a,b)=>b.month.localeCompare(a.month)||Number(!!b.units)-Number(!!a.units)||a.site.localeCompare(b.site,'es')||a.code.localeCompare(b.code,'es'));
}
const suggested=records=>records.find(x=>x.count===1)||records.find(x=>x.code==='MIADIM78'&&x.site==='CAIMI')||records[0];
function setEntry(r){
 s.site=r.site;s.month=r.month;s.code=r.code;s.service=r.service;
 s.units=r.units!=null?String(r.units):'';s.share='';s.cups='';s.name='';s.via='';
 s.scope=r.units?'Registrada':'Manual';
}
function initialEntry(){
 const options=records.filter(x=>x.site===s.site);
 if(!options.length)return suggested(records);
 if(fromCover){
  const pattern=norm(pickSvc);
  let code=pattern.includes('IMAGEN')?'MIADIM':pattern.includes('LABORATORIO')?'MIADLB':pattern.includes('URGENCIA')?'MISUAU':pattern.includes('HOSPITAL')?'MISHHB':pattern.includes('PARTO')?'MISHOB':pattern.includes('ORAL')?'MISASO':'';
  if(code&&options.find(x=>x.code.startsWith(code)))return options.find(x=>x.code.startsWith(code))
 }
 return suggested(options);
}
function quickPanel(){
 if(!s.month){
  const z=initialEntry();if(!z)return '<section class="panel">No hay registros de costos activos. <a href="#cargar">Cargar costos</a></section>';
  setEntry(z);fromCover=false;pickSvc='';
 }
 const sites=uniq(records.map(r=>r.site)),within=records.filter(r=>r.site===s.site),months=uniq(within.map(r=>r.month)).reverse(),period=within.filter(r=>r.month===s.month);
 const matching=period.filter(x=>x.code===s.code),r=matching.find(x=>x.service===s.service);
 const name=r.code+' · '+r.name;
 const source=ctx.local.has(s.month)?'Carga local':'Serie E.S.E.';
 const parts=[...r.parts].sort((a,b)=>b[1]-a[1]);
 const colors=['#2458d6','#008579','#7d50c5','#df8b1d','#ca4368'];
 const fields=field('site','Sede o ámbito',sites.map(a=>[a,a]))+field('month','Mes del costo',months.map(m=>[m,fecha(m)]))+
 field('code','Centro de costo',uniq(period.map(x=>x.code)).map(k=>[k,period.find(x=>x.code===k).name+' · '+k]))+
 ((matching.length>1||s.service)?field('service','Servicio en el archivo',matching.map(x=>[x.service,x.service||'Sin servicio específico'])):'');
 const useCups=!s.service&&!r.count&&matching.length===1;
 const candidates=s.site==='CAIMI'&&!ctx.local.has(s.month)&&useCups?Object.entries(rips).filter(([,x])=>x.centro===s.code):[];
 const choices=useCups?field('cups','¿Qué quieres costear?',[[ '', 'Promedio del centro' ],...candidates.map(([code,x])=>[code,code+' · '+x.nombre]),['otro','Una prestación específica']]):'';
 const per=!!s.cups,vol=per?'Unidades de esta prestación':'Unidades producidas en el mes';

 const own=per&&s.cups==='otro'?`<label>Código o nombre del servicio<input data-r="name" value="${esc(s.name)}" type="text" maxlength="90" placeholder="Escribe el CUPS o nombre" required></label>`:'';
 const activity=rips[s.cups],op=activity?.meses[s.month];
 const context=r.count?hint('Se encontró producción en el archivo. El costo por unidad se calcula al seleccionar el servicio.'):
 per?hint((op?`<b>${op} registros ${activity.serie}</b> en este mes y sede. El volumen es editable. Confirma que corresponda al centro. `:activity?'No hay volumen agregado utilizable para este corte. ':'')+'Indica la proporción sustentada del costo del centro, por ejemplo según el tiempo utilizado en el mes.'):
 hint('Usa el volumen total de unidades comparables de este grupo. '+(useCups?'Si el centro presta servicios distintos, elige una prestación específica.':'El cálculo corresponde solo al servicio seleccionado.'));
 const volField=inp('units',vol,'Cantidad validada',9e13,'1','1',r.count>0);
 const shareField=per?inp('share','Costo del centro asignado (%)','Mayor que 0, hasta 100',100,'0.0001'):'';
 const summary=`<div class="rq-basis"><div><span>${s.service?'Costo del servicio en el mes':matching.length>1?'Costo sin servicio identificado':'Costo del centro en el mes'}</span><strong>${money(r.amount/100)}</strong></div><span class="cs-pill">${source}</span></div>`;
 const breakdown=`<div class="rq-break">${parts.map(([k,v],i)=>`<div><span><i style="background:${colors[i%colors.length]}"></i>${esc(k)}</span><b>${money(v/100)}</b></div>`).join('')}</div>`;
 const examples=!per&&candidates.length?'<div class="rq-examples">'+candidates.filter(([,item])=>item.meses[s.month]).slice(0,2).map(([k,item])=>'<button type="button" title="'+esc(item.nombre)+'" data-example="'+k+'">'+k+' · '+item.nombre.replace('Ecografía de ','').replace('Ecografía ','')+' · '+cifra(item.meses[s.month])+' '+item.serie+'</button>').join('')+'</div>':'';
 const picked=`<div class="rq-fields rq-loc">${fields}</div>${summary}${choices?'<div class="rq-wide">'+choices+examples+'</div>':''}<div class="rq-fields rq-inputs">${own}${volField}${shareField}</div>${context}`;
 const series=within.filter(x=>x.code===s.code&&x.service===s.service&&x.month<=s.month).slice(0,6);
 const trend=series.length>1?`<details class="panel rq-history"><summary>Últimos ${series.length} meses con registro · ${esc(r.code)}</summary><p class="cs-copy">Solo se calculan costos unitarios de los meses con producción en la base. Los datos que escribas arriba corresponden únicamente al ejercicio actual.</p><div class="cs-scroll" tabindex="0" role="region" aria-label="Serie de costos"><table><thead><tr><th>Período</th><th>Costo registrado</th><th>Producción</th><th>Costo por unidad</th></tr></thead><tbody>${series.map(x=>`<tr><th scope="row">${fecha(x.month)}</th><td>${money(x.amount/100)}</td><td>${cifra(x.units)}</td><td>${x.count===1&&x.amount>0?money(unitCost(x.amount,x.units)):'ND'}</td></tr>`).join('')}</tbody></table></div></details>`:'';
 const method=`<details class="panel rq-history"><summary>Fuentes y método de cálculo</summary><p class="cs-copy">La base activa aporta todos los componentes del mismo mes, sede, centro y servicio. El cálculo se realiza antes de distribuir apoyos. Se conservan ajustes negativos. Si el total no es positivo, revisa el centro antes de obtener un costo por unidad. Los filtros de otras vistas no se aplican aquí.</p><p class="cs-copy">El costo medio mensual es el costo registrado dividido por las unidades homogéneas. Para una prestación específica, primero se multiplica el costo por el porcentaje asignado. El resultado se redondea a centavos y se divide por las unidades de esa prestación. Los importes son COP.</p><p class="cs-copy">En el CAIMI se ofrecen referencias de actividad por código para Imagenología y Consulta Externa. Se utilizan los RIPS AP y AC de la sede 34, con fecha observada desde enero de 2025 hasta septiembre de 2026. Solo se muestran grupos de al menos diez registros. Valida la relación entre el servicio y el centro. La cantidad de registros no equivale necesariamente a producción certificada.</p><p class="cs-copy">El cálculo excluye tarifas, recaudo y facturación. Las ediciones manuales permanecen en la vista actual. Para guardar el volumen en la base, incorpora la producción una sola vez por mes, centro, sede y servicio mediante <a href="#cargar">Cargar archivos</a>.</p></details>`;
 return `<div class="rq-layout"><section class="panel">${step('1','Selecciona el servicio')}${picked}</section><section class="panel rq-result">${step('2','Costo por unidad')}<div id="rq-live" role="status" aria-live="polite"></div><div class="rq-actions">${btn('export',ctx.icon('download')+' Descargar cálculo',true)}${btn('clear','Restablecer')}</div><h3>Composición del mes</h3>${breakdown}<p class="cs-copy">${esc(name)} · ${fecha(s.month)} · Antes del reparto secundario.</p></section></div>${trend}${method}`;
}
function compute(){
 const r=records.find(x=>x.site===s.site&&x.month===s.month&&x.code===s.code&&x.service===s.service);
 const a=attr('units'),p=attr('share'),id=attr('name');
 const label=r.service||(records.some(x=>x.site===s.site&&x.code===s.code&&x.month===s.month&&x.service)?'Grupo sin servicio identificado':'Promedio del centro');
 const title=p?(s.cups==='otro'?s.name:s.cups+' · '+rips[s.cups].nombre):label;
 let warning='';
 if(id&&!s.name.trim())warning='Identifica la prestación para separar su costo del promedio del centro.';
 else if(!a.validity.valid||!+s.units)warning='Indica cuántas unidades completas se produjeron en el mes para calcular el promedio.';
 else if(p&&(!p.validity.valid||!(+s.share>0)))warning='Indica el porcentaje asignado a la prestación, entre 0 y 100, mayor que cero.';
 if(r.count>1)warning='Hay más de una cifra de producción. Revisa el archivo de origen.';
 if(r.amount<=0)warning='El costo no es positivo. Revisa el saldo del centro antes de calcular.';
 const share=p?Math.round(Number(s.share)*1e4):1e6,assignedC=Math.floor(r.amount/1e6)*share+Math.round((r.amount%1e6)*share/1e6);
 const assigned=assignedC/100,units=Number(s.units),unit=unitCost(assignedC,units);
 if(!warning&&(!Number.isSafeInteger(cents(unit))||unit<0.005))warning='Revisa el volumen y la asignación. El resultado está fuera de la precisión admitida.';
 const calculated=r.count===1?'Según producción registrada':p?'Estimación por prestación':'Estimación por volumen';
 const info=r.count?'Unidades registradas':s.via?'Registros RIPS '+s.via:'Volumen ingresado';
 const source=ctx.local.has(s.month)?'Carga local':'Serie E.S.E.';
 const pending=!!warning&&!s.units&&!p&&r.amount>0&&r.count===0;
 const series=records.filter(x=>x.site===r.site&&x.service===r.service&&x.code===r.code&&x.month<=r.month).slice(0,6).reverse();
 const max=Math.max(...series.map(x=>x.amount),1);
 const chart=series.length>1&&series.every(x=>x.amount>0)?'<div class="rq-spark" aria-hidden="true">'+series.map(x=>'<div><i style="height:'+Math.max(2,Math.round(x.amount/max*44))+'px"></i><small>'+fecha(x.month).split(' ')[0]+'</small></div>').join('')+'</div>':'';
 const val=warning?'Pendiente':money(unit);
 const prev=series.at(-2);
 const adjacent=prev&&prev.amount>0&&Number(r.month.slice(0,4))*12+Number(r.month.slice(5))===Number(prev.month.slice(0,4))*12+Number(prev.month.slice(5))+1;
 const delta=adjacent?(r.amount-prev.amount)/prev.amount*100:null;
 const badge=adjacent?(delta>0?'+':'')+cifra(delta)+' %':'Sin volumen';
 const previous=adjacent?'Cambio del costo vs. '+fecha(prev.month):'Producción por completar';
 host.querySelector('.rq-result h2').innerHTML='<span class="cs-index">2</span>'+(pending?'Evolución del costo':'Costo por unidad');
 host.querySelector('#rq-live').innerHTML=pending?'<div class="rq-hero"><span>'+previous+'</span><strong>'+badge+'</strong><small>'+esc(s.site)+' · '+esc(s.code)+' · '+fecha(s.month)+'</small>'+chart+'</div>'+hint('El costo del mes ya está sumado. Solo falta el volumen para obtener el promedio por unidad.'):`<div class="rq-hero"><span>${warning?'Faltan datos':calculated} · COP</span><strong>${val}</strong><small>${esc(title)} · ${esc(s.site)} · ${fecha(s.month)}</small></div>${warning?hint(warning,true):`<div class="rq-formula"><div><span>${p?'Costo asignado':'Costo registrado'}</span><b>${money(assigned)}</b></div><span>÷</span><div><span>${info}</span><b>${cifra(units)}</b></div></div>`}`;
 host.querySelector('[data-rc="export"]').disabled=!!warning;
 exportRows=warning?null:[
  ['E.S.E. Carmen Emilia Ospina','Costeo mensual · COP'],['Fuente',source],['Mes',s.month],['Sede o ámbito',s.site],['Centro',s.code+' · '+r.name],
  ['Alcance',calculated],['Servicio',title],['Costo del grupo',r.amount/100],['Porcentaje del grupo',p?+s.share:100],['Costo asignado',assigned],[info,units],['Costo por unidad',cents(unit)/100],
  ['Método','Costo asignado dividido por unidades. Antes de distribución secundaria.'],
  ...(s.via?[['Control RIPS','Actividad observada de la sede. Validar atribución al centro y producción efectiva.']]:[]),
  ['Componente del grupo','Costo COP'],...[...r.parts].map(([k,v])=>[k,v/100])];
 exportName='ESE-CEO-costeo-'+s.month;
}
function referenceView(){
 const exists=!!catalog.length;
 const intro=`<section class="panel"><div class="cs-head"><h2>${ctx.icon('file-spreadsheet')} Referencias de costo por CUPS</h2><a class="btn" href="#cobertura">Cobertura 2027</a></div>
 <p class="cs-copy">Elige el Excel de Proyección 2027 de la E.S.E. Se lee la hoja «PORTAFOLIO POR SEDES» en este equipo. La columna J contiene el costo y la K el precio sugerido por evento. El catálogo se elimina al recargar la página.</p>
 <input hidden type="file" accept=".xlsx" data-r="catalog" aria-label="Libro de Proyección 2027">
 <div class="rq-actions">${btn('file',ctx.icon('upload')+(exists?' Elegir otro libro':' Seleccionar Excel'),!exists)}${exists?btn('forget','Retirar catálogo'):btn('goMes','Usar costos mensuales')}</div><div id="rq-message" role="status"></div></section>`;
 if(!exists)return intro+hint('El archivo es opcional. Para trabajar con los costos ya registrados en la base, elige «Costo del mes».');
 const sites=uniq(catalog.map(r=>r.site));
 return intro+`<section class="panel"><div class="cs-head">${step('1','Busca la prestación')}<span class="cs-pill">${cifra(catalog.length)} pares sede y CUPS · ${sites.length} sedes</span></div>
 <div class="rq-fields">${field('catalogSite','Sede',sites.map(k=>[k,k]))}<label>Buscar por código o nombre<input type="search" value="${esc(s.term)}" data-r="term" placeholder="Ej. 881302 o abdomen" maxlength="90"></label></div><div id="rq-choices"></div></section>`;
}
function choices(reset){
 const found=catalog.filter(r=>r.site===s.catalogSite&&norm(r.code+' '+r.name).includes(norm(s.term)));
 const box=host.querySelector('#rq-choices');exportRows=null;
 if(!found.length){box.innerHTML=hint('No hay coincidencias. Prueba otro código, nombre o sede.',true);return}
 if(reset||!found.some(r=>r.code===s.catalogCode))s.catalogCode=found[0].code;
 box.innerHTML=`<div class="rq-fields rq-catalog">${field('catalogCode','CUPS · '+cifra(found.length)+' coincidencias',found.map(r=>[r.code,r.code+' · '+r.name]))}${inp('q','Unidades previstas','Cantidad',1e6,'1')}</div><div id="rq-ack"></div><div id="rq-quote" role="status"></div><div class="rq-actions">${btn('export',ctx.icon('download')+' Descargar cálculo',true)}</div>`;
 quote()
}
function quote(){
 const item=catalog.find(r=>r.site===s.catalogSite&&r.code===s.catalogCode);
 const verify=host.querySelector('#rq-ack'),verified=verify.querySelector('input');
 if(item.mode!=='EVENTO'&&item.sale!=null){
  if(verified?.dataset.rcValidated!==item.code)verify.innerHTML='<label class="rq-hint rq-warn rq-auth"><input type="checkbox" data-rc-validated="'+esc(item.code)+'">Confirmo que este CUPS tiene pago adicional pactado y queda fuera de la cápita y de los paquetes aplicables.</label>'
 }else verify.replaceChildren();
 const q=Number(s.q),ok=attr('q').validity.valid&&item.cost!=null;
 const c=ok?item.cost*q:null;
 const notes='Referencia de la propuesta 2027. El volumen es un supuesto. Verifica metodología, vigencia y disponibilidad antes de usarla en una negociación.';
 host.querySelector('#rq-quote').innerHTML=`<h3>${esc(item.site)} · ${item.code} · ${esc(item.name)}</h3><div class="rq-fields"><section class="rq-hero"><span>Costo de referencia por unidad</span><strong>${item.cost?money(item.cost/100):'Por validar'}</strong><small>Proyección 2027 · J${item.row}</small></section><section class="rq-hero"><span>Costo para el volumen indicado</span><strong>${ok?money(c/100):'Pendiente'}</strong><small>${ok?cifra(q)+' unidades · COP':'Completa los datos'}</small></section></div>${hint(!item.cost?'No hay costo positivo en el archivo. Solicita una referencia validada a Costos.':!ok?'El volumen debe ser un entero de 1 a 1.000.000.':notes,!ok)}`;
 if(item.sale!=null){
  const mix=item.mode!=='EVENTO',eligible=!mix||host.querySelector('[data-rc-validated]')?.checked;
  host.querySelector('#rq-quote').insertAdjacentHTML('beforeend',`<div class="rq-fields"><section class="rq-hero"><span>Venta sugerida por evento</span><strong>${money(item.sale/100)}</strong><small>Proyección 2027 · K${item.row}</small></section><section class="rq-hero"><span>Diferencia por unidad</span><strong>${item.cost?money((item.sale-item.cost)/100):'Pendiente'}</strong><small>Precio menos costo</small></section></div>${ok&&eligible?'<p>Para '+cifra(q)+' unidades · Venta '+money(item.sale*q/100)+' · Diferencia '+money((item.sale-item.cost)*q/100)+'</p>':''}${hint(!eligible?'La venta del volumen queda pendiente hasta confirmar el pago separado. El costo se puede calcular y descargar.':mix?'Pago separado confirmado por el usuario para este ejercicio. La diferencia no es utilidad neta.':'Validar el reconocimiento con la EPS. La diferencia no es utilidad neta.',!eligible)}`)
 }
 host.querySelector('[data-rc="export"]').disabled=!ok;
 exportRows=ok?[['Proyección 2027','Referencia de costo, COP'],['Sede',item.site],['CUPS',item.code],['Servicio',item.name],['Costo por unidad',item.cost/100],['Volumen previsto',q],['Costo previsto',c/100],['Soporte','PORTAFOLIO POR SEDES · J'+item.row],['Alcance',notes]]:null;
 if(exportRows&&item.sale){
  const eligible=item.mode==='EVENTO'||host.querySelector('[data-rc-validated]')?.checked;
  exportRows.push(['Precio sugerido por evento',item.sale/100],['Modalidad',item.mode||'Por confirmar'],['Cobertura',!eligible?'Pago separado pendiente de validar':item.mode==='EVENTO'?'Evento sujeto a acuerdo':'Pago separado confirmado por el usuario'],['Venta del volumen',eligible?item.sale*q/100:'ND'],['Diferencia de referencia',eligible?(item.sale-item.cost)*q/100:'ND']);
 }
 exportName='ESE-CEO-referencia-'+item.code;
}
function parseCatalog(buf){
 const sheetName='PORTAFOLIO POR SEDES';
 const wb=XLSX.read(buf,{type:'array',sheets:sheetName,cellFormula:false,cellText:false,sheetRows:12002});
 const sheet=wb.Sheets[sheetName];
 if(!sheet?.['!ref'])throw Error('Usa el libro con la hoja «PORTAFOLIO POR SEDES».');
 const range=XLSX.utils.decode_range(sheet['!fullref']||sheet['!ref']);
 if(range.e.r>12000)throw Error('El catálogo supera las 12.000 filas permitidas.');
 const read=addr=>sheet[addr]?.v;
 if(norm(read('C1'))!=='SEDE'||!norm(read('G1')).includes('CUPS')||!norm(read('I1')).startsWith('DESCRIPCION')||norm(read('J1'))!=='VALOR DE COSTO')throw Error('Revisa la estructura del libro. Se esperan sede en C, CUPS en G, descripción en I y valor de costo en J.');
 const known=uniq(window.CoberturaG14.map(r=>r.site));
 const mapped=new Map();
 for(let row=2;row<=range.e.r+1;row++){
  const siteName=norm(read('C'+row)),code=norm(read('G'+row)),name=norm(read('I'+row)),price=read('J'+row);
  if(!siteName&&!code&&!name&&price==null)continue;
  const tidy=siteName.replace(/^(CENTRO DE SALUD |PUESTO DE SALUD |CENTRO DE ATENCION INTEGRAL MATERNO INFANTIL )/,'').replace(/ ZONA (NORTE|ORIENTE|SUR)$/,'');
  const site=known.find(k=>norm(k)===tidy);
  if(!site||!/^[0-9A-Z]{6}$/.test(code)||!name||name.length>350)throw Error('Verifica sede, CUPS y nombre en la fila '+row+'.');
  if(price!=null&&price!==''&&(!Number.isFinite(price)||price<0||price>5e7))throw Error('Revisa el costo numérico de la fila '+row+'.');
  const cost=price?cents(price)||null:null,k=site+'|'+code,prior=mapped.get(k);
  const kprice=read('K'+row);
  const sale=norm(read('K1')).startsWith('PRECIO DE VENTA SUGERIDO PARA 2027')&&Number.isFinite(kprice)&&kprice>0&&kprice<=5e7?cents(kprice):null;
  const mode=norm(read('S'+row));
  if(prior){
   if(prior.name!==name||prior.cost!==cost||prior.sale!==sale||prior.mode!==mode)throw Error('El mismo par sede y CUPS trae valores distintos en las filas '+prior.row+' y '+row+'.');
   continue
  }
  mapped.set(k,{site,code,name,cost,row,sale,mode})
 }
 if(!mapped.size)throw Error('La hoja no contiene referencias.');
 return [...mapped.values()]
}
async function loadCatalog(input){
 const file=input.files[0];if(!file)return;
 const target=host.querySelector('#rq-message');
 const show=(m,warn=false)=>{target.innerHTML=hint(esc(m),warn)};
 const fileBtn=host.querySelector('[data-rc="file"]');
 try{
  fileBtn.disabled=true;show('Leyendo el catálogo en este navegador…');
  if(!/\.xlsx$/i.test(file.name)||file.size>10*1024*1024)throw Error('Usa el libro XLSX de Proyección 2027, de hasta 10 MB.');
  const buf=await file.arrayBuffer();
  if(!target.isConnected)return;
  const updated=parseCatalog(buf);
  let mismatch=false;
  try{window.EventoESE.useSheet(buf)}catch{window.EventoESE.clear();mismatch=true}catalog=updated;s.term='';s.q='1';s.catalogSite=catalog.some(x=>x.site===s.site)?s.site:catalog[0].site;
  s.catalogCode=s.cups||'881302';
  draw();
  if(mismatch)host.querySelector('#rq-message').innerHTML=hint('Este libro sirve como referencia de costos. No cumple la validación completa de los 62 CUPS de la propuesta. Venta por evento conserva el escenario institucional original.',true);
  attr('term')?.focus({preventScroll:true})
 }catch(e){
  const safe=/^(Usa |El catálogo|Revisa |Verifica |El mismo par|La hoja no)/.test(e.message);
  show(safe?e.message:'No se pudo leer el libro. Comprueba el formato y los valores guardados en Excel.',true)
 }finally{input.value='';fileBtn.disabled=false}
}
function selectCost(v){
 s.cups=v;s.share='';s.name='';
 const record=rips[v],volume=record?.meses[s.month];
 s.units=volume?String(volume):'';s.via=volume?record.serie:'';
}
function choose(key,v){
 if(key==='site'){
  const a=records.filter(x=>x.site===v),same=a.filter(x=>x.month===s.month);setEntry(suggested(same.length?same:a))
 }
 if(key==='month'){
  const a=records.filter(x=>x.site===s.site&&x.month===v),code=s.code,prev=s.cups;
  setEntry(a.find(x=>x.code===code&&x.service===s.service)||a.find(x=>x.code===code)||suggested(a));
  if(s.code===code&&rips[prev]&&!s.service&&!ctx.local.has(s.month)&&!s.units&&a.filter(x=>x.code===code).length===1)selectCost(prev)
 }
 if(key==='code'){
  const a=records.filter(x=>x.site===s.site&&x.month===s.month&&x.code===v);
  setEntry(a.find(x=>x.units)||a[0]);
 }
 if(key==='service')setEntry(records.find(x=>x.site===s.site&&x.month===s.month&&x.code===s.code&&x.service===v));
 if(key==='cups')selectCost(v);
 draw(key)
}
function draw(focus){
 const tabs=[['mes','Costo del mes'],['ref','Referencia 2027'],['pro','Simulador avanzado']];
 const html=tabs.map(([k,t])=>`<button type="button" aria-pressed="${s.tab===k}" data-rt="${k}">${t}</button>`).join('');
 exportRows=null;
 host.innerHTML=`<div class="rq-tabs" role="group" aria-label="Método de costeo">${html}<a class="ev-go" href="#evento">Venta por evento ↗</a></div><div class="cs-stack" data-rq-body></div>`;
 const body=host.querySelector('[data-rq-body]');
 if(s.tab==='pro'){window.Costeo.render(body,ctx)}
 else if(s.tab==='mes'){body.innerHTML=quickPanel();if(records.length)compute()}
 else{body.innerHTML=referenceView();if(catalog.length)choices(false)}
 if(focus)attr(focus)?.focus({preventScroll:true});
}
function exportar(){
 if(s.tab==='pro'){
  const button=host.querySelector('[data-ca="download"]');
  if(button?.disabled)return host.querySelector('[data-ca="first"]')?.click();
  button?.click();return
 }
 if(!exportRows)return ctx.toast('Completa los datos del cálculo antes de descargar.');
 ctx.csv(exportName,exportRows)
}
function mount(root,context){
 ctx=context;host=document.createElement('div');host.className='cs-module rq cs-stack';root.replaceChildren(host);
 if(entries!==ctx.rows){records=group(ctx.rows);entries=ctx.rows}
 if(!s.site&&records.some(r=>r.site===ctx.initialSite))s.site=ctx.initialSite;
 host.addEventListener('input',event=>{
  const el=event.target,key=el.dataset.r;if(!['units','name','share','term','q'].includes(key))return;
  s[key]=el.value;
  if(key==='term'){choices(true);return}
  if(key==='q'){quote();return}
  if(key==='units')s.via='';
  compute()
 });
 host.addEventListener('change',event=>{
  const el=event.target,key=el.dataset.r;if(el.hasAttribute('data-rc-validated')){quote();return}if(!key)return;
  if(key==='catalog')return void loadCatalog(el);
  if(key==='catalogSite'){s.catalogSite=el.value;s.term='';attr('term').value='';choices(true);return}
  if(key==='catalogCode'){s.catalogCode=el.value;quote();return}
  if(['site','month','code','service','cups'].includes(key))choose(key,el.value)
 });
 host.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  const {rc,rt}=b.dataset;
  if(b.dataset.example){choose('cups',b.dataset.example);attr('share')?.focus({preventScroll:true});return}
  if(rt||rc==='goMes'){
   s.tab=rt||'mes';draw();host.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});return
  }
  if(rc==='clear'){setEntry(records.find(x=>x.site===s.site&&x.month===s.month&&x.code===s.code&&x.service===s.service));draw('cups')}
  if(rc==='export')exportar();
  if(rc==='file')attr('catalog').click();
  if(rc==='forget'){window.EventoESE.clear();catalog=[];s.catalogSite='';s.catalogCode='';s.q='1';s.term='';draw()}
 });
 draw()
}
function reset(){s=initial();records=null;entries=null;exportRows=null;pickSvc='';fromCover=false}
function abrir(site,svc){reset();s.site=site;pickSvc=svc;fromCover=true}
window.CosteoRapido=Object.freeze({leerEvento:buf=>{catalog=buf?parseCatalog(buf):(window.CatalogoInstitucional||[]);s.catalogSite="CAIMI";s.catalogCode="881302";s.term="";s.q="1"},mount,exportar,reset,abrir})
})();

