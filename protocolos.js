(()=>{
'use strict';
// Los montos monetarios se suman en centavos. Cada fila modela un único origen.
const kinds={
 person:['Talento humano','min / evento','COP / hora','Directo'],
 device:['Equipo o sala','min / evento','COP / hora','Directo'],
 supply:['Material o insumo','unid. / evento','COP / unidad','Directo'],
 drug:['Medicamento','unid. / evento','COP / unidad','Directo'],
 service:['Servicio contratado','unid. / evento','COP / unidad','Directo'],
 block:['Fijo directo','% atribuible','COP / mes','Directo'],
 indirect:['Apoyo o indirecto','% atribuible','COP / mes','Indirecto']
};
const fixed=k=>['block','indirect'].includes(k),hour=k=>['person','device'].includes(k),loss=k=>['supply','drug'].includes(k);
const toC=v=>Math.round(v*100+1e-7),number=(v,n=2)=>v==null?'—':v.toLocaleString('es-CO',{minimumFractionDigits:n,maximumFractionDigits:n});
const cop=c=>c==null?'—':(c<0?'−':'')+'$'+number(Math.abs(c)/100),pct=v=>v==null?'—':number(v,1)+' %';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=v=>String(v??'').trim(),ok=(v,a=0,b=1e10)=>clean(v)!==''&&Number.isFinite(+v)&&+v>=a&&+v<=b;
const row=(kind,name='',qty='',rate='',waste=0,ref='')=>({kind,name,qty,rate,waste,ref});
const demos={
 '890250':['Ginecobstetricia · primera vez','MISAM84',40,87000,[[ 'person','Especialista',20,129000],['person','Auxiliar',6,28500],['supply','Material de consulta',1,1900,3],['block','Bloque mensual de consultorio',40,810000],['indirect','Apoyo administrativo',20,1450000]]],
 '890283':['Pediatría · primera vez','MISAM84',40,86000,[['person','Especialista',22,122000],['person','Auxiliar',5,28500],['supply','Material de consulta',1,2250,2],['block','Bloque mensual de consultorio',35,810000],['indirect','Apoyo administrativo',20,1450000]]],
 '881431':['Ecografía obstétrica transabdominal','MIADIM78',60,99000,[['person','Profesional de imágenes',18,139000],['device','Ecógrafo',20,42000],['supply','Material de estudio',1,3200,2],['indirect','Apoyo y servicios',15,2690000]]],
 '902210':['Hemograma IV automatizado','MIADLB81',150,35000,[['person','Profesional de laboratorio',6,54000],['device','Analizador',4,49500],['supply','Reactivo e insumos',1,11700,4],['indirect','Apoyo y servicios',10,2280000]]]
};
const references=[
 ['Contaduría General de la Nación · Marco de referencia para la implantación del sistema de costos en las entidades públicas','https://www.contaduria.gov.co/documents/20127/36276/MarocRefencia_SistCostos.pdf/6ecff79f-4057-8512-0d15-7f3774af7470'],
 ['Ministerio de Salud y Protección Social · Guía para la elaboración de la nota técnica','https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/VP/DOA/nota-tecnica-decreto-441-de-2022.pdf'],
 ['Ministerio de Salud y Protección Social · Decreto 441 de 2022','https://www.minsalud.gov.co/Normatividad_Nuevo/Decreto%20No.%20441%20de%202022.pdf']
];
const methods=[
 ['Recursos por acto','Minutos × costo integral por hora / 60, o unidades útiles × costo unitario / (1 − merma). Si un costo se paga por bloque, registrarlo una sola vez como fijo directo.'],
 ['Costo del mes','Variable por acto × eventos terminados + fijos directos e indirectos atribuibles. Distribuir cada saldo mensual por su porcentaje documentado. La suma de los protocolos del centro debe respetar el saldo.'],
 ['Unidad y redondeo','Total mensual / eventos. Se redondea cada línea variable por acto y cada línea fija del mes al centavo. Las participaciones por unidad se presentan redondeadas.'],
 ['Precio objetivo','Costo unitario / [(1 − margen objetivo sobre venta neta) × (1 − descuento)]. Se aproxima al centavo superior. Precio de análisis en COP sujeto al acuerdo por EPS.'],
 ['Equilibrio','Fijos mensuales / (precio neto − variable por evento), al siguiente evento entero. Sin contribución positiva no hay umbral de recuperación creciente.'],
 ['Alcance','El modelo cubre los recursos registrados para una prestación. No acredita habilitación, demanda, nota técnica contractual o utilidad contable. Separar cápita y evento. Validar CUPS, alcance y protocolo institucional.']
];
function calc(s){
 const errors=[],notes=[],seen=new Set(),lines=[];
 if(!clean(s.name)||!clean(s.version)||!clean(s.site)||!clean(s.code)||!/^\d{4}-(0[1-9]|1[012])$/.test(s.month))errors.push('Completa el servicio, la versión, la sede, el centro y el periodo.');
 if(s.cups&&!/^[A-Z0-9]{6}$/i.test(s.cups))errors.push('El código debe tener seis caracteres alfanuméricos. Déjalo vacío si el servicio no tiene CUPS.');
 if(!ok(s.vol,1,1e6)||!Number.isInteger(+s.vol))errors.push('Usa un volumen mensual entero mayor que cero.');
 if(!ok(s.discount,0,99.99)||!ok(s.margin,0,99.99)||!ok(s.price,0,1e10))errors.push('Revisa el precio, el descuento y el margen. Los porcentajes deben estar entre 0 y 99,99.');
 if(!ok(s.costRise,0,500)||!ok(s.cut,0,99))errors.push('Revisa el estrés de costos (0–500 %) y de ingreso (0–99 %).');
 if(!Array.isArray(s.rows)||!s.rows.length||s.rows.length>100)return {errors:['Agrega entre 1 y 100 recursos.']};
 let variable=0,direct=0,indirect=0,limits=[],unbacked=0;
 s.rows.forEach((r,i)=>{
  if(!r||!Object.hasOwn(kinds,r.kind))return errors.push('Tipo de recurso sin reconocer.');
  const k=r.kind,monthly=fixed(k);
  if(r.key&&!ok(r.qty,.000001,100))return errors.push(`Recurso ${i+1} · ingresa el porcentaje mensual del centro que consume el protocolo. Usa 100 solo si le corresponde por completo.`);
  const valid=clean(r.name)&&ok(r.qty,0.000001,monthly?100:1e6)&&ok(r.rate,.000001,1e12)&&(!loss(k)||ok(r.waste,0,99.99))&&(!hour(k)||!clean(r.hours)||ok(r.hours,.01,1e7));
  if(!valid)return errors.push(`Recurso ${i+1} · verifica nombre, cantidad y costo positivos. El porcentaje mensual admite hasta 100 y la merma debe ser inferior a 100 %.`);
  if(r.key){
   if(!monthly||seen.has(r.key)||r.site!==s.site||r.code!==s.code||r.month!==s.month||+r.rate!==+r.original)errors.push(`Recurso ${i+1} · origen duplicado o incompatible con el centro, el valor o el periodo. Retira la fila y vuelve a vincularla.`);
   seen.add(r.key);
  }
  if(!clean(r.ref))unbacked++;
  const factor=monthly?0.01:hour(k)?1/60:loss(k)?1/(1-r.waste/100):1;
  const value=toC(+r.qty*r.rate*factor);
  if(!Number.isSafeInteger(value)||value<=0)errors.push(`Recurso ${i+1} · valor fuera del rango de cálculo en centavos.`);
  if(!monthly)variable+=value;else if(k==='block')direct+=value;else indirect+=value;
  if(hour(k)&&+r.hours>0)limits.push({item:r.name,n:Math.floor(r.hours*60/r.qty+1e-9)});
  lines.push({...r,value,monthValue:monthly?value:value*s.vol});
 });
 if(errors.length)return {errors};
 const f=direct+indirect,v=+s.vol,total=variable*v+f,unit=total/v,net=Math.round(toC(+s.price)*(1-s.discount/100)),target=Math.ceil(unit/(1-s.margin/100)/(1-s.discount/100)-1e-7),contribution=net-variable;
 const threshold=contribution>0?Math.ceil(f/contribution):null;
 const cap=limits.sort((a,b)=>a.n-b.n)[0];
 function model(label,n,vv=variable,ff=f,p=net){
  const cost=vv*n+ff,sales=p*n,delta=sales-cost;
  return {label,n,cost,sales,delta,margin:sales?delta*100/sales:null};
 }
 const cases=[model('Base',v),model('Volumen −20 %',Math.max(1,Math.round(v*.8))),model('Volumen +20 %',Math.round(v*1.2)),model('Escenario adverso',v,Math.round(variable*(1+s.costRise/100)),Math.round(f*(1+s.costRise/100)),Math.round(net*(1-s.cut/100)))];
 if(![target,target*v,toC(s.price)*v,total,...cases.flatMap(e=>[e.cost,e.sales,e.delta])].every(Number.isSafeInteger))return {errors:['Los valores exceden la precisión en centavos. Revisa cantidades y tarifas.']};
 if(!s.cups)notes.push('Sin CUPS registrado. Verifica si aplica al servicio.');
 if(!clean(s.source))notes.push('Registra la fuente del protocolo y del volumen.');
 if(unbacked)notes.push(`Falta documentar el origen en ${unbacked} recurso(s).`);
 if(!indirect)notes.push('Sin carga indirecta. Revisa si corresponde asignar apoyo.');
 if(!variable&&!direct)notes.push('Sin costos directos identificados.');
 if(cap&&v>cap.n)notes.push('El volumen supera las horas disponibles del recurso limitante.');
 if(threshold==null)notes.push('El precio neto no genera contribución positiva por acto.');
 else if(cap&&threshold>cap.n)notes.push('La capacidad registrada no alcanza para cubrir los costos al precio actual.');
 if(cases[3].delta<0)notes.push('El escenario adverso queda en déficit.');
 if(s.rows.some(x=>x.origin==='allocation')&&s.rows.some(x=>x.origin==='ledger'))notes.push('Se mezclan saldos del BI y prorrateos. Verifica que cada factura se incluya una sola vez.');
 return {errors,notes,variable,direct,indirect,f,total,unit,net,target,threshold,contribution,cap,cases,lines};
}
const label=s=>s.demo?'EJEMPLO EDITABLE · cantidades, tiempos y precios ilustrativos':'SIMULACIÓN · verificar con el protocolo autorizado';
const status=s=>[s.site,s.code,s.month,s.cups||'Sin CUPS',s.version].join(' · ');
const summary=(s,c)=>`${status(s)} · ${number(+s.vol,0)} eventos · ${cop(c.unit)} / evento`;
function sheets(s,c){
 const cash=x=>x==null?'ND':Math.round(x)/100;
 const rs=c.lines;
 return [
 {name:'Protocolo',widths:[25,68],rows:[['Ficha del servicio','Detalle'],['Uso',label(s)],['Servicio',s.name],['CUPS',s.cups||'Sin CUPS'],['Protocolo y revisión',s.version],['Sede / centro',s.site+' / '+s.code+' · '+s.centerName],['Periodo',s.month],['Base',s.series],['Soporte y volumen',s.source||'Pendiente'],['Eventos del mes',+s.vol],['Margen objetivo',pct(+s.margin)],['Descuento',pct(+s.discount)],['Capacidad parcial',c.cap?c.cap.item+' · '+c.cap.n+' eventos':'Sin horas verificadas'],['Equilibrio',c.threshold==null?'Sin contribución positiva':c.threshold+' eventos / mes'],['Revisión',c.notes.join(' ')||'Contrastar con la E.S.E. antes de usar.']]},
 {name:'Resultado',widths:[46,23,24],money:[1,2],rows:[['Componente','COP por acto','COP por mes'],...[
 ['Directos variables',c.variable*s.vol],['Directos fijos',c.direct],['Indirectos',c.indirect],['Costo total',c.total],['Precio bruto evaluado',toC(s.price)*s.vol],['Venta neta',c.cases[0].sales],['Diferencia estimada',c.cases[0].delta],['Precio bruto objetivo',c.target*s.vol]].map(([t,n])=>[t,cash(n/s.vol),cash(n)])]},
 {name:'Recursos',widths:[24,30,14,16,16,17],money:[3,5],rows:[['Clase','Recurso','Consumo¹','Costo base','Merma (%)','COP al mes'],...rs.map(r=>[kinds[r.kind][0],r.name,+r.qty,+r.rate,loss(r.kind)?+r.waste:'—',cash(r.monthValue)])]},
 {name:'Trazabilidad',widths:[24,27,15,49],rows:[['Recurso','Unidades¹','Horas libres²','Referencia y soporte'],...rs.map(r=>[r.name,kinds[r.kind].slice(1,3).join(' · '),hour(r.kind)&&r.hours?+r.hours:'—',r.ref||'Pendiente']),['¹ Unidades','Consumo y base de cálculo de la hoja Recursos.','',''],['² Capacidad','Horas mensuales asignables.','','Validar la disponibilidad por turno.']]},
 {name:'Sensibilidad',widths:[25,11,19,20,20,14],money:[2,3,4],rows:[['Escenario','Eventos','Costo mes','Venta neta','Diferencia','Margen'],...c.cases.map(r=>[r.label,r.n,cash(r.cost),cash(r.sales),cash(r.delta),pct(r.margin)]),['Choques','', '', '', '', ''],['Costo adicional',pct(+s.costRise)],['Reducción neta',pct(+s.cut)]]},
 {name:'Método',widths:[29,75],rows:[['Criterio','Cálculo y fuente'],...methods,...references]}
 ];
}
const offer=new Map();
for(const t of window.InstData?.cat||[])offer.set(t.cups,t.estudio);
for(const t of window.EventoDatos?.servicios||[])if(!offer.has(t.cups))offer.set(t.cups,t.nombre);
for(const [k,t] of Object.entries(window.ActividadCosteo||{}))offer.set(k,t.nombre);
const fmt=s=>clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function mount(holder,ctx){
 holder.innerHTML='<section class="pc"></section>';
 const root=holder.firstElementChild,$=q=>root.querySelector(q);
 const centers=ctx.centers.map(t=>({...t,site:String(t.site),code:String(t.code)})),origin=String(ctx.source||'Base activa');
 const sites=(ctx.sites||[]).map(String),months=ctx.months.slice().sort();
 const first=sites.includes('CAIMI')?'CAIMI':sites[0];
 const bySite=t=>centers.filter(x=>x.site===t),center=(t,c)=>bySite(t).find(x=>x.code===c);
 function fresh(k){
  const d=demos[k],ce=center(first,d?.[1]||'MISAM84')||bySite(first)[0];
  return {schema:'PC1',demo:!!d,name:d?.[0]||'',version:d?'Ejemplo 01':'01',cups:k,site:first,code:ce?.code||'',centerName:ce?.name||'',month:months.at(-1)||'',vol:d?.[2]||'',price:d?.[3]||0,discount:0,margin:15,source:d?'Supuesto didáctico de costeo. Validar tiempos y valores.':'',series:origin,costRise:10,cut:5,rows:d?d[4].map(a=>({...row(...a),ref:'Ejemplo de cálculo'})):[row('person')]};
 }
 function validState(x){
  return x?.schema==='PC1'&&Array.isArray(x.rows)&&x.rows.length<=100&&x.rows.every(r=>r&&Object.hasOwn(kinds,r.kind));
 }
 let s=validState(ctx.initial)?JSON.parse(JSON.stringify(ctx.initial)):fresh('890250'),allocation=ctx.fromAllocation||null,accounts=[],touched=false;
 const button=(a,t,p='',attrs='')=>`<button type="button" class="btn ${p}" data-pc-act="${a}" ${attrs}>${t}</button>`;
 const options=(xs,v)=>xs.map(x=>{const [key,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(key)}" ${String(v)===String(key)?'selected':''}>${esc(t)}</option>`}).join('');
 const sel=(a,t,xs,val,extra='')=>`<label>${t}<select data-pc="${a}" ${extra}>${options(xs,val)}</select></label>`;
 const input=(a,t,num=false,extra='',obj=s)=>`<label>${t}<input data-pc="${a}" ${num?'type="number" inputmode="decimal" step="any" min="0"':'type="text" maxlength="160"'} value="${esc(obj[a])}" ${extra}></label>`;
 function draft(){ctx.draft(s);touched=true}
 function setStatus(t){$('[data-pc-msg]').textContent=t}
 function checkRips(){
  const x=window.ActividadCosteo?.[s.cups],n=x?.meses?.[s.month];
  return s.site==='CAIMI'&&x?.centro===s.code&&n>0?{n,series:x.serie}:null;
 }
 function chooseOrigin(){
  const values=new Map();
  for(const r of ctx.data){
   if(r.site!==s.site||String(r.code)!==s.code||r.month!==s.month)continue;
   const k=JSON.stringify([r.category,r.account||'',r.detail||'']);
   if(!values.has(k))values.set(k,{key:k,name:[r.category,r.account,r.detail].filter(Boolean).join(' · '),amount:0});
   values.get(k).amount+=toC(r.amount);
  }
  accounts=[...values.values()].filter(t=>t.amount>0).sort((a,b)=>b.amount-a.amount);
 }
 function editor(r,i){
  const k=r.kind,t=kinds[k],idx=String(i+1).padStart(2,'0'),f=(a,b,n=false,ex='')=>input(a,b,n,ex,r);
  return `<article data-pc-i="${i}"><div class="pc-line"><b>${idx}</b>${sel('kind','Grupo',Object.keys(kinds).filter(q=>!r.key||fixed(q)).map(q=>[q,kinds[q][0]]),k)}
  ${f('name','Recurso',false,'placeholder="Nombre o referencia"')}
  ${f('qty',t[1],true,fixed(k)?'max="100" placeholder="Ej. 25"':'')}
  ${f('rate',t[2],true,r.key?'readonly':'')}
  ${loss(k)?f('waste','Merma %',true,'max="99.99"'):hour(k)?f('hours','Horas / mes',true,'placeholder="Opcional"'):'<span class="pc-chip">'+t[3]+'</span>'}
  <div class="pc-amt"><small>Por evento</small><strong data-pc-unit="${i}">—</strong></div>
  ${button('remove','×','pc-remove','aria-label="Quitar recurso '+idx+'"')}</div>
  <div class="pc-ref">${f('ref','Fuente',false,r.key?'readonly':'placeholder="Contrato, factura, tarifa o soporte"')}<small data-pc-line="${i}"></small></div>
  ${r.key?'<div class="pc-help"><b>Participación mensual.</b> Ingresa el porcentaje mensual del centro que consume el protocolo. Usa 100 solo si le corresponde por completo. Ejemplo, escribe 25 para asignar el 25 % del saldo.</div><small>'+esc(r.ref)+'</small>':''}</article>`;
 }
 const unavailable=(v,arr)=>v&&!arr.includes(v)?[[v,v+' · histórico']]:[];
 function activityInfo(){
  const activity=checkRips(),expected=window.ActividadCosteo?.[s.cups]?.centro;
  if(expected&&s.site==='CAIMI'&&s.code!==expected&&center('CAIMI',expected))return `${s.rows.some(r=>r.key)?'':button('suggest','Usar centro '+esc(expected))} El mapeo de RIPS asocia el CUPS con ${esc(expected)}. Confirma el ámbito y el centro de ejecución.`;
  return `${activity?`${button('rips','Usar '+number(activity.n,0)+' registros '+esc(activity.series))} RIPS del CAIMI · volumen de referencia, sujeto a validar ámbito y producción.`:'Elige el centro que ejecuta el servicio y registra cuántas unidades terminadas corresponden al mes. Los filtros del tablero son independientes.'}`;
 }
 function accountInfo(){return `
  <p>${esc(s.code)} · ${esc(s.month)} · ${esc(origin)}. Elige una cuenta y documenta la proporción que consume este protocolo. No sumes conceptos que ya detallaste en las filas anteriores.</p>
  ${accounts.length?`<div class="pc-bind">${sel('account','Cuenta, concepto y saldo positivo',accounts.map((x,n)=>[n,cop(x.amount)+' · '+x.name]),0)}${button('link','Vincular saldo')}</div>`:'<small>No hay saldos positivos para el centro y periodo. Puedes usar otros soportes.</small>'}`}
 function render(){
  chooseOrigin();
  const cc=bySite(s.site),locked=s.rows.some(r=>r.key)?'disabled title="Retira los vínculos antes de cambiar sede o periodo"':'';
  root.innerHTML=`<div class="pc-tools">
  <div class="pc-templates">${sel('preset','Punto de partida',[['','Protocolo nuevo'],...Object.entries(demos).map(([k,d])=>[k,d[0]])],s.demo?s.cups:'')}${button('load','Iniciar')}</div>
  <div class="pc-actions"><a href="#historial">Historial</a>${button('pdf','PDF')+button('xlsx','Excel')+button('save','Guardar versión','primary')}</div></div>
  <p data-pc-msg role="status"></p><div class="pc-results" aria-live="polite"></div>
  <div class="pc-help">${s.demo?'<b>Ejemplo editable.</b> Los tiempos, cantidades y precios son supuestos para probar el cálculo. Inicia un protocolo nuevo para documentar cifras propias.':'<b>Simulación por evento.</b> Usa soportes institucionales y datos agregados. Incluye los recursos del servicio una sola vez.'} No ingreses nombres o historias de pacientes.</div>
  <section class="pc-pane"><h2><i>1</i> Servicio y producción mensual</h2>
  <div class="pc-grid">${sel('site','Sede',[...unavailable(s.site,sites),...sites],s.site,locked)}
  ${sel('code','Centro de costo',[...unavailable(s.code,cc.map(c=>c.code)),...cc.map(c=>[c.code,c.code+' · '+c.name])],s.code,locked)}
  ${input('month','Periodo',false,'type="month" '+locked).replace('type="text" maxlength="160"','')}
  ${input('vol','Eventos terminados',true,'min="1" max="1000000"')}
  ${input('cups','CUPS · opcional',false,'list="pc-cups" placeholder="Buscar código"')}
  ${input('name','Servicio o procedimiento')}
  ${input('version','Código y revisión del protocolo')}
  ${input('source','Soporte de tiempos y volumen',false,'placeholder="Fuente y fecha"')}</div>
  <datalist id="pc-cups">${[...offer].map(([k,n])=>`<option value="${esc(k)}">${esc(n)}</option>`).join('')}</datalist>
  <div class="pc-tip" data-pc-rips>${activityInfo()}</div></section>
  <section class="pc-pane"><div class="pc-head"><h2><i>2</i> Recursos del protocolo</h2>${button('add','+ Recurso')}</div>
  <p>Registra minutos por acto y tarifa horaria integral. Las horas mensuales disponibles son opcionales. Para un pago pactado por bloque elige «Fijo directo». En insumos, la cantidad es neta de merma.</p>
  <div class="pc-list">${s.rows.map(editor).join('')}</div>
  <div class="pc-footer">${button('add','+ Recurso')+button('fixed','+ Costo fijo')+button('indirect','+ Indirecto')}</div>
  <div class="pc-sources"><h3>Traer costos del centro</h3>
  <div class="pc-balance">${accountInfo()}</div>
  <div data-pc-alloc>${allocation?`<b>Distribución recibida</b> · ${esc(allocation.site)} · ${esc(allocation.code)} · ${esc(allocation.month)} · ${cop(toC(allocation.amount))} · ${esc(allocation.reference)} ${button('attach','Vincular prorrateo')}`:'<a href="#inductores">Prorratear una factura por inductores →</a>'}</div>
  <small>Las vinculaciones guardan el importe del momento. Indica el porcentaje aplicable en la fila agregada. Para cambiar sede, centro o mes, retira primero las filas vinculadas.</small></div></section>
  <section class="pc-pane"><h2><i>3</i> Precio y sensibilidad</h2><div class="pc-grid pc-prices">${input('price','Precio bruto por acto',true)+input('discount','Descuento %',true)+input('margin','Margen objetivo %',true)+input('costRise','Aumento de costo %',true)+input('cut','Caída de ingreso %',true)}</div>
  <p>El margen se calcula sobre la venta neta. Los dos últimos campos se aplican juntos al escenario adverso. Los cambios de volumen conservan los costos fijos del mes.</p><div data-pc-risk></div>
  <div class="pc-actions">${button('target','Usar precio objetivo')+button('pdf','PDF')+button('xlsx','Excel')+button('save','Guardar versión','primary')}</div></section>
  <details class="pc-pane"><summary>Cómo se calcula y qué debes verificar</summary>${methods.map(([k,t])=>`<p><b>${k}.</b> ${t}</p>`).join('')}${references.map(([t,u])=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`).join('')}</details>`;
  update();
 }
 function update(){
  const c=calc(s),good=!c.errors.length,metric=(t,n,a)=>`<div><span>${t}</span><strong>${n}</strong><small>${a}</small></div>`;
  const group=good?[
   metric('Costo por evento',cop(c.unit),'Mes · '+cop(c.total)),
   metric('Precio objetivo',cop(c.target),'Margen neto · '+pct(+s.margin)),
   metric('Diferencia por mes',cop(c.cases[0].delta),'Venta neta · '+cop(c.cases[0].sales)),
   metric('Equilibrio mensual',c.threshold==null?'Sin umbral':number(c.threshold,0)+' eventos','Contribución · '+cop(c.contribution))
  ].join(''):'';
  $('.pc-results').innerHTML=good?`<div class="pc-kpis">${group}</div>`:`<div class="pc-warn">${esc(c.errors.slice(0,3).join(' '))}</div>`;
  root.querySelectorAll('[data-pc-i]').forEach((el,j)=>{
   const r=good?c.lines[j]:null;el.querySelector('[data-pc-unit]').textContent=r?cop(r.monthValue/s.vol):'—';
   el.querySelector('[data-pc-line]').textContent=r?cop(r.monthValue)+' / mes':'Completa el protocolo';
  });
  if(!good){$('[data-pc-risk]').innerHTML='<p class="pc-warn">'+esc(c.errors.join(' '))+'</p>';return}
  const parts=[['Variable directo',c.variable*s.vol],['Fijo directo',c.direct],['Indirecto',c.indirect]];
  $('[data-pc-risk]').innerHTML=`<div class="pc-recap"><span>Costo unitario <strong>${cop(c.unit)}</strong></span><span>Precio objetivo <strong>${cop(c.target)}</strong></span><span>Unidades al equilibrio <strong>${c.threshold==null?'Sin umbral':number(c.threshold,0)}</strong></span></div><div class="pc-mix">${parts.map(([t,v])=>`<div><small>${t} · ${pct(v*100/c.total)}</small><b>${cop(v)} / mes</b><span><i style="width:${100*v/c.total}%"></i></span></div>`).join('')}</div>
  <div class="pc-box" tabindex="0"><table><thead><tr>${['Escenario','Eventos','Costo mensual','Venta neta','Diferencia','Margen'].map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>
  ${c.cases.map(r=>`<tr><th scope="row">${r.label}</th><td>${number(r.n,0)}</td><td>${cop(r.cost)}</td><td>${cop(r.sales)}</td><td class="${r.delta<0?'pc-red':'pc-green'}">${cop(r.delta)}</td><td>${pct(r.margin)}</td></tr>`).join('')}</tbody></table></div>
  <p>El precio neto por evento es <b>${cop(c.net)}</b>. ${c.cap?'La capacidad parcial es de '+number(c.cap.n,0)+' eventos al mes por las horas de '+esc(c.cap.item)+'.':'Agrega horas disponibles para estimar el límite de producción.'} Verifica los recursos compartidos y las agendas antes de ampliar el volumen.</p>
  ${c.notes.length?'<div class="pc-warn"><b>Revisión pendiente.</b> '+esc(c.notes.join(' '))+'</div>':''}`;
 }
 function exportFile(type){
  const c=calc(s);if(c.errors.length){ctx.toast(c.errors[0]);return}
  const title='Protocolo-'+(s.cups||'servicio')+'-'+s.month;const book=sheets(s,c);
  if(type==='pdf')return ctx.print(title,book);
  return ctx.exportBook(title,book);
 }
 function handleInput(e){
  const t=e.target,a=t.dataset.pc;
  if(!a||['preset','account','site','code','kind'].includes(a))return;
  const ix=t.closest('[data-pc-i]')?.dataset.pcI;
  if(ix!==undefined){
   const r=s.rows[+ix];if(r.key&&['rate','ref'].includes(a))return;
   r[a]=t.value;
  }else if(a==='cups'){
   s.cups=clean(t.value).toUpperCase();
   if(offer.has(s.cups)){
    s.name=offer.get(s.cups);$('[data-pc="name"]').value=s.name;
   }
  }else s[a]=t.value;
  if(a==='vol'||a==='cups'||a==='month')if(s.volRef&&(s.volRef.n!==+s.vol||s.volRef.cups!==s.cups||s.volRef.month!==s.month)){delete s.volRef;if(s.source.startsWith('Volumen de referencia')){s.source='';$('[data-pc="source"]').value=''}}
  draft();update();setStatus('Cambios sin guardar como versión');
 }
 root.addEventListener('input',handleInput);
 root.addEventListener('change',e=>{
  const t=e.target,a=t.dataset.pc;if(!a||['account','preset'].includes(a))return;
  if(a==='kind'){
   const ix=t.closest('[data-pc-i]').dataset.pcI,r=s.rows[ix];
   if(r.key&&!fixed(t.value))return;
   if(!r.key&&kinds[t.value][1]!==kinds[r.kind][1]){r.qty='';r.rate='';r.hours='';r.waste=0}
   r.kind=t.value;
  }else if(a==='site'||a==='code'){
   if(a==='site'){s.site=t.value;s.code=bySite(s.site)[0]?.code||''}
   else s.code=t.value;
   if(s.volRef){delete s.volRef;if(s.source.startsWith('Volumen de referencia'))s.source=''}
   s.centerName=center(s.site,s.code)?.name||'';
  }else if(a==='month'||a==='cups'){
   // Al completar el campo se actualizan las fuentes sin interferir al escribir.
   if(a==='month')s.month=t.value;
   if(a==='cups'){s.cups=clean(t.value).toUpperCase();t.value=s.cups}
   if(a==='month'){chooseOrigin();$('.pc-balance').innerHTML=accountInfo()}
   $('[data-pc-rips]').innerHTML=activityInfo();
   draft();update();return;
  }else return;
  draft();render();setStatus('Cambios sin guardar como versión');
 });
 function add(r){
  if(s.rows.length>=100)return ctx.toast('Máximo de 100 recursos por protocolo.');
  s.rows.push(r);draft();render();
  const last=$('.pc-list article:last-child');
  last.querySelector('[data-pc="'+(r.key?'qty':'name')+'"]').focus({preventScroll:true});
  last.scrollIntoView({block:'center'});
 }
 function linkAllocation(){
  if(!allocation||!(allocation.amount>0))return ctx.toast('La asignación debe ser mayor que cero.');
  const {site,code,month,reference,amount}=allocation;
  const key='alloc|'+(allocation.identity||reference)+'|'+site+'|'+code+'|'+month;
  if(s.rows.some(r=>r.key===key))return ctx.toast('Ya existe una asignación de ese documento para este centro y período. Quita la fila anterior para vincular la nueva versión.');
  if(site!==s.site||String(code)!==s.code||month!==s.month){
   if(s.rows.some(r=>r.key))return ctx.toast('El vínculo no coincide con la sede y el mes de las otras filas. Inicia un protocolo nuevo.');
   if(!window.confirm('¿Cambiar a '+site+' · '+code+' · '+month+' para aplicar la distribución? Verifica servicio, tiempos e importes en el destino.'))return;
   if(s.volRef){delete s.volRef;if(s.source.startsWith('Volumen de referencia'))s.source=''}
   s.site=site;s.code=String(code);s.month=month;s.centerName=allocation.name||center(site,s.code)?.name||'';
  }
  if(s.rows.length>=100)return ctx.toast('Máximo de 100 recursos por protocolo.');
  allocation=null;
  add({...row('indirect','Prorrateo del centro','',amount,0,'Distribución · '+reference+' · '+status(s)),origin:'allocation',key,site,code:s.code,month,original:amount});
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-pc-act]');if(!b)return;
  const a=b.dataset.pcAct;
  if(a==='load'){
   if((touched||validState(ctx.initial))&&!window.confirm('¿Reemplazar el borrador actual? Las versiones guardadas se conservan.'))return;
   s=fresh($('[data-pc="preset"]').value);draft();render();return;
  }
  if(a==='suggest'){
   const c=center(s.site,window.ActividadCosteo?.[s.cups]?.centro);if(!c||s.rows.some(r=>r.key))return;
   s.code=c.code;s.centerName=c.name;draft();render();return;
  }
  if(a==='rips'){
   const ref=checkRips();if(!ref)return;
   s.vol=ref.n;s.volRef={n:ref.n,cups:s.cups,month:s.month};s.source='Volumen de referencia · RIPS '+ref.series+' CAIMI · '+s.cups+' · '+s.month+'. Confirmar producción y tiempos.';draft();render();return;
  }
  if(a==='link'){
   const item=accounts[+$('[data-pc="account"]').value];
   const key='ledger|'+item.key;
   if(s.rows.some(r=>r.key===key))return ctx.toast('Esta cuenta ya está vinculada. Ajusta el porcentaje de la fila existente.');
   add({...row('indirect',item.name,'',item.amount/100,0,origin+' · '+s.site+' · '+s.code+' · '+s.month+' · '+item.name),key,origin:'ledger',original:item.amount/100,site:s.site,code:s.code,month:s.month});return;
  }
  if(a==='attach'){linkAllocation();return}
  if(a==='add'||a==='fixed'||a==='indirect'){add(row(a==='add'?'supply':a==='fixed'?'block':'indirect'));return}
  if(a==='remove'){s.rows.splice(+b.closest('[data-pc-i]').dataset.pcI,1);draft();render();return}
  if(a==='xlsx'||a==='pdf'){exportFile(a);return}
  const c=calc(s);if(c.errors.length)return ctx.toast(c.errors[0]);
  if(a==='target'){if(c.target>1e12)return ctx.toast('El objetivo supera el máximo de ingreso permitido. Revisa los porcentajes.');s.price=c.target/100;draft();render();ctx.toast('Precio objetivo aplicado al escenario.');return}
  if(a==='save'){
   const payload={title:(s.cups?s.cups+' · ':'')+s.name+(s.demo?' · ejemplo':''),summary:summary(s,c),identity:JSON.stringify([s.site,s.code,s.month,s.cups||fmt(s.name),s.demo]),state:JSON.parse(JSON.stringify(s))};
   const r=ctx.save(payload);if(r){touched=false;setStatus('Versión guardada · '+s.version+' · '+new Date(r.at).toLocaleString('es-CO'));ctx.toast('Versión '+(r.version||s.version)+' disponible en el historial local.')}
  }
 });
 ctx.register({xlsx:()=>exportFile('xlsx'),pdf:()=>exportFile('pdf')});
 render();
 if(allocation){
  const ref=$('[data-pc-alloc]');
  ref.scrollIntoView({block:'center'});
  ctx.toast('Revisa la distribución recibida y el porcentaje aplicable.');
 }
}
window.ProtocolosCEO={mount,calc};
})();
//append
