(()=>{
'use strict';
const data=window.ESTADO_ESE;
const live=()=>!!window.CostosESE;
const views={pg:'P&G de la E.S.E.',lineas:'Por servicio',centro:'Ventas de Costos',sedes:'Por sede y mes',carga:'Cargar ventas'};
const periods=[['2026-09','Ene – sep 2026'],['2026-06','Ene – jun 2026'],['2026-04','Ene – abr 2026'],['2025','Ene – dic 2025'],['2025-09','Ene – sep 2025'],['2025-06','Ene – jun 2025'],['2025-04','Ene – abr 2025'],['2024','Ene – dic 2024'],['todo','Ene 2024 – sep 2026 · 33 meses']];
const labels=Object.fromEntries(periods),comp={'2026-09':'2025-09','2026-06':'2025-06','2026-04':'2025-04','2025':'2024'};
const state={view:'pg',period:'2026-09',center:2,area:'red',year:'2026',month:'',line:'ventas'};
let local=[],busy=false,failed=false,rows=[],filename='',seq=0,root=null;
const escape=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fmt=[0,1,2].map(x=>new Intl.NumberFormat('es-CO',{minimumFractionDigits:x,maximumFractionDigits:x}));
const cop=n=>n==null?'ND':(n<0?'−':'')+'$'+fmt[2].format(Math.abs(n));
const small=n=>n==null?'ND':Math.abs(n)<1e6?cop(n):(n<0?'−':'')+'$'+fmt[1].format(Math.abs(n)/1e6)+' M';
const pct=(v,base)=>v!=null&&base>0?fmt[1].format(100*v/base)+' %':'ND';
const cent=n=>Math.round(n*100);
const sum=xs=>xs.reduce((a,x)=>a+cent(x),0)/100;
const diff=(a,b)=>a==null||b==null?null:(cent(a)-cent(b))/100;
const tone=n=>n==null||!n?'':n<0?'er-neg':'er-pos';
const sign=n=>n==null?'Sin calcular':n>0?'Utilidad':n<0?'Pérdida':'Equilibrio';
const tag=(n,txt)=>`<span class="er-flag ${tone(n)}">${txt}</span>`;
const get=(line,k)=>k==='todo'?(line.valores[0]==null&&line.valores[1]==null&&line.valores[3]==null?null:sum([0,1,3].map(i=>line.valores[i]??0))):line.valores[data.periodos.indexOf(k)];
const stmt=k=>Object.fromEntries([...data.rubros,...data.detalle].map(line=>[line.id,get(line,k)]));
const label=m=>['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][+m.slice(5)-1]+' '+m.slice(0,4);
const field=(key,name,options)=>`<label class="er-field"><span>${name}</span><select data-er-f="${key}">${options.map(([v,l])=>`<option value="${escape(v)}" ${String(v)===String(state[key])?'selected':''}>${escape(l)}</option>`).join('')}</select></label>`;
const nav=(key,title)=>`<button type="button" class="er-action" data-er-tab="${key}">${title} <span aria-hidden="true">→</span></button>`;
const card=(name,val,hint,accent='')=>`<div class="er-card ${accent}"><div>${name}</div><strong title="${cop(val)}" aria-label="${cop(val)}">${small(val)}</strong><small>${hint}</small></div>`;
const bar=(label,v,t,c='')=>`<div class="er-row ${c}"><span>${label}</span><div><i style="width:${Math.max(0,Math.min(100,v/t*100))}%"></i></div><b>${pct(v,t)}</b></div>`;
const panel=(title,text,body,action='')=>`<section class="er-panel"><div class="er-head"><div><h2>${title}</h2>${text?'<p>'+text+'</p>':''}</div>${action}</div>${body}</section>`;
const note=(s,alert=false)=>`<div class="er-note${alert?' er-warn':''}">${s}</div>`;
const head=(name,extra='')=>`<div class="er-top"><div><div class="er-kicker">${name}</div><strong>${extra||'Cifras en pesos colombianos · M indica millones'}</strong></div>${field('period','Período acumulado',periods)}</div>`;
const tbl=(headers,body,name)=>`<div class="er-scroll" role="region" tabindex="0" aria-label="${escape(name)}"><table class="er-table"><thead><tr>${headers.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const row=(cols,cls='')=>`<tr class="${cls}">${cols.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')}</tr>`;
function fuente(k){
 const src=data.fuentes[data.periodos.indexOf(k)];
 return `<p class="er-source"><b>Fuente</b> · E.S.E. Carmen Emilia Ospina. ${src?escape(src.archivo)+' · '+src.columna+' · Estado individual, p. '+src.individual+' e integral, pp. '+src.integral.join('–')+'.':'Suma de los cierres de 2024 y 2025 y del corte a septiembre de 2026. Los cortes parciales anteriores quedan excluidos. Cálculo agregado, sin ajuste por inflación.'}${k.includes('-')?' El período parcial no anticipa el cierre anual.':''}</p>`
}
function resumen(){
 const t=stmt('2026-09');
 return `<a class="er-snapshot" href="#resultados"><div><b>Ventas y P&amp;G · Toda la E.S.E.</b><small>Contabilidad · Ene – sep 2026 · Corte fijo</small></div>${[['Ventas de salud',t.ingresos],['Costo de servicios',t.costo],['Resultado operacional',t.operacion],[sign(t.resultado)+' del período',t.resultado]].map(([a,b],i)=>`<div><small>${a}</small><b class="${i>1?tone(b):''}" title="${cop(b)}">${small(b)}</b></div>`).join('')}<span>Ver P&amp;G →</span></a>`;
}
function pyg(){
 const k=state.period,last=comp[k],t=stmt(k),total=t.ingresos,r=t.resultado,op=t.operacion;
 const capita=get(data.ventas.find(x=>/capitación/i.test(x.nombre)),k);
 const headers=['Concepto',labels[k],...(last?[labels[last],'Cambio en COP']:[])];
 const net=diff(r,op),income=sum([total,t.ingresosFinancieros,t.transferencias,t.diversos]),out=sum([t.administracion,t.otrosOperacionales,t.gastosFinancieros,t.otrosGastos]);
 const title=k==='todo'?'Resultado acumulado de 33 meses':k.includes('-')?'Resultado al corte':'Resultado al cierre anual';
 const sourceMonths=data.resumen.filter(([m])=>k==='todo'||m.startsWith(k.slice(0,4))&&(k.length===4||m<=k)),reg=i=>sourceMonths.reduce((s,r)=>s+r[i],0)/100;
 const regTotal=reg(1),regOp=reg(2),regAdmin=reg(3);
 const nt=data.notas.find(x=>x.periodo===k);
 rows=[['Estado de resultados · Toda la E.S.E. · COP'],headers];filename='estado-'+k;
 function line(x,add=false){
  const v=get(x,k),c=last?get(x,last):null,change=diff(v,c),label=(x.signo===-1?'(−) ':x.signo===1?'(+) ':'')+x.nombre;
  rows.push([label,v,...(last?[c,change]:[])]);
  return row([label,'<b class="'+(!x.signo?tone(v):'')+'">'+cop(v)+'</b>',...(last?[cop(c),cop(change)]:[])],add?'er-sub':x.id==='resultado'?'er-grand':x.signo?'':'er-key');
 }
 const main=tbl(headers,data.rubros.map(x=>line(x)).join(''),'Estado de resultados');
 rows.push([],['Composición de rubros ya incluidos'],headers);
 let detail=['otrosOperacionales','otrosNetos'].map(key=>{
  const parent=data.rubros.find(x=>x.id===key);
  return data.detalle.filter(x=>x.grupo===key).map(x=>line(x,true)).join('')+line({...parent,signo:0});
 }).join('');
 rows.push([],['Control de ingresos y egresos',labels[k]],['Ingresos totales',income],['Costo de servicios',t.costo],['Gastos totales',out],['Resultado',r],['Incluye capitación en la prestación. No adicionar recaudos o documentos operativos.']);
 rows.push([],['Registro de Costos de referencia antes del reparto. No añadir al estado.'],['Operativos',regOp],['Administrativos',regAdmin],['Total de Costos',regTotal]);
 return head('Estado de resultados · Toda la E.S.E.')+
 `<div class="er-grid">${card('Ventas de salud',total,'Ingreso reconocido por servicios','er-blue')}${card('Costo de servicios',t.costo,pct(t.costo,total)+' de las ventas')}${card('Resultado operacional',op,'Margen operacional de '+pct(op,total),tone(op))}${card(sign(r)+' del período',r,pct(r,total)+' sobre ventas de salud',tone(r)+' er-focus')}</div>`+
 panel(title+' · '+labels[k],'Contabilidad · Base de devengo · '+(last?'Comparación con el mismo período del año anterior':'Sin comparación de períodos desiguales'),
 `<div class="er-bridge"><div>${bar('Costo de servicios',t.costo,total)}${bar('Utilidad bruta',t.bruta,total,'er-green')}</div><div>${tag(r,sign(r))}<p>El resultado operacional fue de <b>${cop(op)}</b>. Las partidas financieras y demás conceptos no operacionales ${net>=0?'aportaron':'restaron'} <b>${cop(Math.abs(net))}</b>. El resultado del período fue de <b>${cop(r)}</b>.</p></div></div>`+
 main+
 `<details class="er-more"><summary>Por qué el BI de Costos registra ${small(regTotal)} y el P&amp;G muestra ${small(t.costo)}</summary><p>En los ${sourceMonths.length} meses del período, los libros de Costos de la E.S.E. suman ${cop(regOp)} operativos y ${cop(regAdmin)} administrativos, antes del reparto secundario. El P&amp;G separa el costo de prestar servicios (${cop(t.costo)}) de los gastos de administración y operación (${cop(t.administracion)}) y otros gastos. Las clasificaciones difieren. Usar el total del BI como costo de ventas y volver a restar los gastos duplicaría partidas.</p><p>Fuente de gestión · Costos, archivos mensuales de CONSULTOR. Esta explicación usa la serie institucional original. Las cargas locales no modifican los estados contables.</p></details>`+
 `<details class="er-more"><summary>Desglose de gastos operacionales, transferencias y otros conceptos</summary><p>Estos valores explican los rubros anteriores. Ya están incluidos en el resultado.</p>${tbl(headers,detail,'Composición de rubros')}</details>`+
 note(`<b>Control del resultado</b> · Ingresos totales ${cop(income)} menos costo de servicios ${cop(t.costo)} y gastos ${cop(out)} = <b>${cop(r)}</b>. Los ingresos incluyen transferencias por ${cop(t.transferencias)}.`)+
 (nt?`<details class="er-more"><summary>Cómo conciliar las ventas con las notas contables</summary><p>Las notas registran ventas por ${cop(nt.ventasNota)}. Incluyen ${cop(nt.serviciosSalud)} en salud y ${cop(nt.adicional)} de ${nt.conceptoAdicional.toLowerCase()}. Este último importe figura en otros ingresos del estado integral. Sumárselo de nuevo duplicaría el ingreso. Ver pp. ${nt.paginas.join(' y ')}.</p>${nt.detalleNoExplicadoOtrosIngresosNota?note('El detalle de otros ingresos deja '+cop(nt.detalleNoExplicadoOtrosIngresosNota)+' por explicar en la nota. Solicitar el detalle a Contabilidad.',true):''}</details>`:'')+
 fuente(k),nav('lineas','Ver por servicio'))+
 note(`<b>Capitación incluida</b> · ${cop(capita)} (${pct(capita,total)} de las ventas de salud). Este estado utiliza las cifras reconocidas en Contabilidad. El recaudo, los documentos de facturación y las cargas del BI se consultan por separado.`);
}
function lineas(){
 const k=state.period,kind=state.line,revenue=kind==='ventas',last=comp[k],t=stmt(k),total=revenue?t.ingresos:t.costo;
 const header=['Servicio',labels[k],'Peso',...(last?[labels[last],'Cambio en COP']:[])],title=revenue?'Ventas de salud':'Costo de servicios';
 rows=[[title+' · Toda la E.S.E. · COP'],header];filename=kind+'-servicios-'+k;
 const lines=[...data[kind]].sort((a,b)=>(get(b,k)??-1)-(get(a,k)??-1));
 let body=lines.concat({...data.rubros[revenue?0:1],nombre:'Total'}).map(l=>{
  const v=get(l,k),c=last?get(l,last):null,other=last?[c,diff(v,c)]:[];
  rows.push([l.nombre,v,pct(v,total),...other]);
  return row([l.nombre,cop(v),pct(v,total),...other.map(cop)],l.nombre==='Total'?'er-grand':/capitación/i.test(l.nombre)?'er-key':'');
 }).join('');
 return head('Servicios · Toda la E.S.E.')+panel(title+' · '+small(total),labels[k]+' · Participación dentro del total de '+(revenue?'ventas':'costos'),
 `<div class="er-chart">${lines.slice(0,5).map(l=>bar(l.nombre,get(l,k),total,revenue?'':'er-green')).join('')}</div>`+
 tbl(header,body,title)+note('La capitación es un ingreso agrupado. Los costos se clasifican por servicio. Para calcular rentabilidad por línea se requiere asignar la cápita y conciliar los costos indirectos. ND indica que el estado no presenta la línea por separado.'+(k==='todo'?' En el acumulado cada línea suma los importes publicados en los tres cortes.':''))+
 (revenue&&['2025','2025-09','todo'].includes(k)?note('Contabilidad debe aclarar la disminución de $2.866.836.702 en la cápita entre septiembre y diciembre de 2025. Se conservan los saldos de cada informe.',true):'')+fuente(k),field('line','Medida',[['ventas','Ventas reconocidas'],['costos','Costos de servicios']]));
}

function center(){
 const f=data.f24[state.center],v=f.control,o=f.original,partial=v.facturado_vacio>0;
 const header=['Centro de costo','Facturado · N','Costo total · M','Diferencia N − M'];
 filename='gestion-CAIMI-'+f.anio;rows=[['Sede CAIMI · Gestión de Costos · COP',f.periodo],header];
 const names={'IMAGENOLOGIA':'Imagenología','LABORATORIO CLINICO':'Laboratorio clínico','P Y P':'Promoción y prevención','HOSPITALIZACION':'Hospitalización','C. EXT':'Consulta externa','SALA DE PARTOS':'Sala de partos','SALA DE CIRUGIA':'Sala de cirugía','URGENCIAS':'Urgencias','URGENCIAS -OBSERVACIÓN':'Urgencias y observación','S. MENTAL':'Salud mental','VIGILANCIA EPIDEMIOLOGICA':'Vigilancia epidemiológica'};
 let body=f.centros.map(x=>{
  const r=x.facturado?diff(x.facturado,x.total):null,title=names[x.centro.replace(' CAIMI','')]||x.centro;
  rows.push([title,x.facturado,x.total,r]);
  return row([escape(title)+'<small>'+escape(x.codigo)+'</small>',cop(x.facturado),cop(x.total),cop(r)]);
 }).join('');
 const result=partial?null:v.resultado;
 rows.push(['Control del archivo',v.facturado,v.total,result],['Resultado original de la hoja',o.resultado],['Diferencia aritmética de los totales, sujeta a conciliación',v.resultado],['Campo vacío o en cero sin soporte de asignación por centro = ND en la diferencia individual. No es utilidad contable.']);
 body+=row(['Control de la hoja',cop(v.facturado),cop(v.total),cop(result)],'er-key');
 const h2=['Centro','Primaria · K','Secundaria · L','M − (K + L)'];
 rows.push([],h2);
 const controls=f.centros.map(x=>{
  rows.push([x.centro,x.primaria,x.secundaria,x.diferencia_costo]);
  return row([x.centro.replace(' CAIMI',''),cop(x.primaria),cop(x.secundaria),cop(x.diferencia_costo)],Math.abs(x.diferencia_costo)>1?'er-key':'');
 }).join('');
 return `<div class="er-top"><div><div class="er-kicker">Ventas de Costos · Sede CAIMI</div><strong>Informe por centro · ${f.hasta_mes} meses · COP</strong></div>${field('center','Hoja de Costos',[[2,'Ene – jun 2026'],[1,'Ene – dic 2025'],[0,'Ene – dic 2024']])}</div>`+
 note('<b>Alcance de la fuente</b> · El único anexo con ventas por centro corresponde a la sede CAIMI. La diferencia entre lo facturado y el costo total sirve para revisar la asignación. No acredita utilidad o pérdida contable de la sede ni de la red.')+
 `<div class="er-grid er-three">${card('Facturado según Costos',v.facturado,partial?'Total con un campo vacío':'Columna N · Hoja '+f.hoja,'er-blue')}${card('Costo total del anexo',v.total,'Columna M · Total reportado')}${card('Diferencia de gestión',result,partial?'Falta el dato de cirugía':'N − M · Por conciliar')}</div>`+
 panel('Facturado y costo por centro','Sede CAIMI · '+f.periodo,
 (f.anio===2026?note(`<b>Corrección del primer semestre</b> · El resultado original, ${cop(o.resultado)}, omite ${cop(o.diferencia_resultado)} de Vigilancia Epidemiológica. Al incluir esa fila, la diferencia es <b>${cop(v.resultado)}</b>. En Urgencias y Observación, el costo total supera la suma primaria y secundaria en ${cop(f.centros.find(x=>x.codigo==='MISUAU81').diferencia_costo)}. Costos debe conciliar esa partida.`,true):partial?note('Sala de cirugía tiene el campo Facturado vacío. La resta de totales del archivo da '+cop(v.resultado)+', pero la cobertura es incompleta. La diferencia de gestión queda sin determinar.',true):'')+
 tbl(header,body,'Facturación del reporte de Costos')+
 `<p class="er-source">ND indica que falta el dato o que el centro registra cero sin soporte sobre la distribución del ingreso. La resta de totales incluye todos los costos informados.</p><details class="er-more"><summary>Distribución primaria y secundaria</summary>${tbl(h2,controls,'Revisión del costo total')}<p>Se conserva el costo total de la columna M. Las diferencias de centavos corresponden a la precisión de las columnas del archivo. El valor de la distribución primaria puede diferir del registro mensual.</p></details>`+
 `<p class="er-source"><b>Fuente</b> · Costos, ${escape(f.archivo)} · Hoja ${f.hoja}, columnas K a O. El anexo semestral reemplaza al del primer trimestre. Las bases tienen diferencias de facturación y se mantienen separadas.</p>`,nav('pg','Ver P&G institucional'));
}
const uniq=xs=>Array.from(new Set(xs)).sort((a,b)=>a.localeCompare(b,'es'));
function sedes(){
 const costs=live()?window.CostosESE.costosPorSede():Object.entries(data.areas).flatMap(([sede,a])=>a.flatMap((v,i)=>v==null?[]:[{sede,mes:data.meses[i],costo:v/100,origen:'ESE'}]));
 const all=uniq([...costs,...local].map(x=>x.sede));
 const months=uniq([...costs,...local].map(x=>x.mes)),years=uniq(months.map(m=>m.slice(0,4))).reverse();
 if(!years.includes(state.year)&&state.year!=='all')state.year=years[0]||'all';
 if(!['red','total',...data.sedes,...all].includes(state.area))state.area='red';
 const available=months.filter(m=>state.year==='all'||m.startsWith(state.year));
 if(!available.includes(state.month))state.month='';
 const chosen=state.month?[state.month]:available;
 const group=state.area==='red'||state.area==='total',selected=state.area==='red'?data.sedes:state.area==='total'?all:[state.area];
 const series=new Map();
 function add(o){if(!chosen.includes(o.mes)||!selected.includes(o.sede))return;
  const k=JSON.stringify([o.sede,o.mes]);series.set(k,{...series.get(k),...o})}
 costs.forEach(add);local.forEach(add);
 const records=Array.from(series.values());
 const lines=(group?selected:chosen).map(a=>{
  const points=records.filter(x=>(group?x.sede:x.mes)===a);
  const withC=points.filter(p=>p.costo!=null),withV=points.filter(p=>p.ventas!=null),count=points.filter(p=>p.ventas!=null&&p.costo!=null).length;
  const v=withV.length?sum(withV.map(p=>p.ventas)):null,c=withC.length?sum(withC.map(p=>p.costo)):null;
  const total=group?chosen.length:1,r=count===total&&count?diff(v,c):null;
  return {name:group?a:label(a),v,c,r,total,count,local:withC.some(p=>p.origen==='local')};
 });
 
 const total=lines.reduce((s,x)=>s+x.total,0),matched=lines.reduce((s,x)=>s+x.count,0);
 const vs=lines.filter(x=>x.v!=null),cs=lines.filter(x=>x.c!=null);
 const v=vs.length?sum(vs.map(x=>x.v)):null,c=cs.length?sum(cs.map(x=>x.c)):null,r=matched===total&&total?diff(v,c):null;
 const head=[group?'Sede o grupo':'Mes','Meses con cruce','Ventas cargadas','Costo registrado','Diferencia'];
 const sc=state.area==='red'?'Red de 14 sedes':state.area==='total'?'Todos los registros':state.area;
 const period=state.month?label(state.month):state.year==='all'?'Todos los meses':state.year;
 filename='gestion-mensual-'+state.year;
 rows=[['Gestión · '+sc,period,'COP'],head];
 let body=lines.map(x=>{
  const name=x.name+(x.local?' · costo local':'');
  rows.push([name,x.count+' de '+x.total,x.v,x.c,x.r]);
  return row([group?`<button type="button" class="er-pick" data-er-area="${escape(x.name)}">${escape(x.name)} →</button>`:escape(x.name),x.count+' de '+x.total,cop(x.v),cop(x.c),cop(x.r)]) .replace('</th>',(x.local?'<small>Costo local</small>':'')+'</th>');
 }).join('');
 body+=row(['Total disponible',matched+' de '+total,cop(v),cop(c),cop(r)],'er-key');
 rows.push(['Total disponible',matched+' de '+total,v,c,r],['Solo se calcula la diferencia con cobertura completa de ventas y costos. Costos previos al reparto secundario. No equivale al P&G.']);
 const filters=`<div class="er-filters">${field('area','Cobertura',[['red','Red de 14 sedes'],['total','Todos los registros'],...uniq([...data.sedes,...all]).map(x=>[x,x])])}${field('year','Vigencia',[['all','Todas'],...years.map(y=>[y,y])])}${field('month','Mes',[['','Todos los disponibles'],...available.map(m=>[m,label(m)])])}</div>`;
 const info=live()?(failed?note('El navegador no pudo leer las ventas guardadas. Abre Cargar ventas para recuperar el acceso. Se suspendió el cálculo.',true):busy?note('Consultando ventas guardadas en este navegador…'):!local.length?note('Los 33 archivos mensuales de Costos contienen costos y gastos. Para ver una diferencia de gestión, carga las ventas netas reconocidas por sede y mes.'):note('Las ventas proceden de las cargas de este navegador. El costo corresponde a la base activa, con los períodos locales identificados en la tabla.')):note('Contabilidad publica los ingresos para toda la E.S.E. Los archivos mensuales carecen de una distribución de ventas por sede. En el BI de Costos puedes completar el cruce con ventas netas validadas. Las cargas locales se mantienen privadas.');
 return filters+info+`<div class="er-grid er-three">${card('Ventas registradas',v,vs.length?'Importes disponibles':'Sin venta asignada','er-blue')}${card('Costo registrado',c,'Antes del reparto secundario')}${card('Diferencia de gestión',r,matched+' de '+total+' cruces sede y mes')}</div>`+
 panel(escape(sc)+' · '+period,(group?'Selecciona una sede para ver sus meses. ':'')+'La diferencia exige ventas y costos del mismo mes para toda la selección.',
 tbl(head,body,'Detalle mensual por sede')+`<p class="er-source">Los totales suman importes disponibles. ND indica cobertura insuficiente. Los costos de los grupos administrativos, extramurales y otras ubicaciones se consultan en «Todos los registros». Esta vista de gestión no mide utilidad contable.</p>`,
 live()?nav('carga','Cargar ventas'):`<a class="er-action" href="https://casz56.github.io/CAIMI_Costos/?v=1.8#resultados" target="_blank" rel="noopener noreferrer">Abrir BI de Costos ↗</a>`);
}
function exportar(){
 if(state.view==='carga'){(root?.querySelector('[data-v-op="backup"]:not(:disabled)')||root?.querySelector('[data-v-op="xlsx"]'))?.click();return}
 if(!rows.length||state.view==='sedes'&&(busy||failed))return;
 const csv=rows.map(line=>line.map(v=>typeof v==='number'?String(v).replace('.',','):'"'+String(v??'ND').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download='ESE-'+filename+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function markup(){
 rows=[];
 const tabs=Object.entries(views).filter(([k])=>live()||k!=='carga').map(([k,v])=>`<button type="button" data-er-tab="${k}" aria-pressed="${k===state.view}">${v}</button>`).join('');
 const page=({pg:pyg,lineas,centro:center,sedes,carga:()=>window.VentasESE.render()})[state.view]();
 return `<div class="er-nav"><div role="group" aria-label="Vistas de resultados">${tabs}</div><div class="er-download"><a href="ventas-resultados.xlsx" download title="Anexo de ventas y resultados de la E.S.E.">Anexo Excel ↓</a>${state.view==='carga'?'':`<button type="button" data-er-export ${state.view==='sedes'&&(busy||failed)?'disabled':''}>CSV ↓</button>`}</div></div>${page}`;
}
function render(){return '<div class="er-app"></div>'}
function paint(focus){
 if(!root?.isConnected)return;
 root.innerHTML=markup();
 if(state.view==='carga')window.VentasESE.bind(root);
 if(focus)root.querySelector(focus)?.focus({preventScroll:true});
}
async function readSales(){
 const id=++seq;busy=true;failed=false;local=[];
 if(state.view==='sedes')paint();
 try{const vs=await window.VentasESE.leer();if(id===seq)local=vs}
 catch(e){if(id===seq)failed=true}
 finally{if(id===seq){busy=false;if(state.view==='sedes')paint()}}
}
function bind(host){
 root=host.querySelector('.er-app');
 root.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.hasAttribute('data-er-export'))return exportar();
  if(el.dataset.erArea){state.area=el.dataset.erArea;paint('[data-er-f="area"]');return}
  if(el.dataset.erTab){
   state.view=el.dataset.erTab;
   if(live()&&state.view==='sedes'){readSales();return}
   paint('[aria-pressed="true"]');
   if(el.classList.contains('er-action'))root.scrollIntoView({block:'start'});
  }
 });
 root.addEventListener('change',e=>{
  const key=e.target.dataset.erF;if(!key)return;
  state[key]=e.target.value;if(key==='year')state.month='';
  paint('[data-er-f="'+key+'"]');
 });
 if(live()&&state.view==='sedes')readSales();else paint();
}
// La tarjeta de corte fijo siempre abre el mismo período y la vista de P&G.
document.addEventListener('click',e=>{
 if(e.target.closest?.('.er-snapshot[href="#resultados"]')){state.view='pg';state.period='2026-09'}
});
window.addEventListener('ventasactualizadas',()=>{if(root?.isConnected&&live())readSales()});
window.ResultadosESE=Object.freeze({render,bind,exportar,resumen});
})();

