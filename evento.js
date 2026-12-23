(()=>{
'use strict';
const D=window.EventoDatos, items=D.servicios;
const xlsx='PORTAFOLIO POR SEDES',pair=['881302','881332'];
const groups=[
 ['Apoyo',pair,'Ejemplo de imágenes por evento','Estimar, como ejercicio complementario, una agenda para órdenes pendientes de abdomen total y vías urinarias. Cada estudio realizado y soportado se negociaría como un evento. Verificar pagador, exclusiones, capacidad del ecógrafo y lectura del informe.'],
 ['Otros estudios',['881305','881301','882317'],'Siguiente grupo de imágenes','Evaluar primero abdomen superior y pared abdominal. Para el Doppler venoso se requiere confirmar equipo y operador. Comparar el tiempo por estudio y las órdenes en espera antes de escoger una agenda.'],
 ['Especialidades',['890483','890283','890383','890250','890350'],'Consultas e interconsulta','Negociar la interconsulta pediátrica por separado. Para primera vez y control, revisar la población cubierta por cada EPS. Una atención incluida en cápita no genera una segunda venta.'],
 ['Procedimientos',['865101','865102','861101','862701','869501'],'Procedimientos menores','Precisar qué parte puede programarse fuera de Urgencias. Verificar si los materiales y la atención ya se pagan en un paquete. Confirmar la ruta asistencial de cada código antes de ofertarlo.'],
 ['Materno-perinatal',['881431','881432','881401','881402','735301'],'Proteger la agenda materna','Sostener el acceso a ecografías obstétricas y ginecológicas. Conciliar el libro de partos con los RIPS y la ruta de atención. El precio del parto no autoriza una ampliación de la oferta.'],
 ['62 códigos',items.map(r=>r.cups),'Catálogo de servicios analizados','La selección reúne 48 códigos de mediana complejidad propuestos por evento y 14 de modalidad mixta. Consulta un código para conocer su actividad y el alcance de la propuesta.']
];
const short={'881302':'Ecografía de abdomen total','881332':'Ecografía de vías urinarias','881305':'Ecografía de abdomen superior','881301':'Ecografía de pared abdominal y pelvis','882317':'Doppler venoso de miembros inferiores','890483':'Interconsulta de Pediatría','890283':'Pediatría · Primera vez','890383':'Pediatría · Control','890250':'Ginecobstetricia · Primera vez','890350':'Ginecobstetricia · Control','865101':'Sutura de herida única','865102':'Sutura de heridas múltiples','861101':'Drenaje superficial','862701':'Onicectomía','869501':'Curación de lesión cutánea','881431':'Ecografía obstétrica transabdominal','881432':'Ecografía obstétrica transvaginal','881401':'Ecografía ginecológica transvaginal','881402':'Ecografía ginecológica transabdominal','735301':'Asistencia del parto'};
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const name=x=>short[x.cups]||x.nombre.slice(0,1)+x.nombre.slice(1).toLowerCase();
const f=new Intl.NumberFormat('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=v=>v==null?'—':(v<0?'−':'')+'$'+f.format(Math.abs(v)/100);
const pct=(v,b)=>!b?'—':f.format(v*100/b)+' %';
const cents=n=>Math.round(Number(n+'e2')||n*100);
// Redondear la venta neta al centavo, como en el libro de la Junta, incluso para medio centavo.
function netSale(p,disc){
 const keep=10000-Math.round(disc*100);
 return Math.floor(p/10000)*keep+Math.round((p%10000)*keep/10000)
}
const num=n=>n==null?'—':n;
const posCode=k=>items.find(x=>x.cups===k);
const initial=D.interno?items.map(x=>[x.cups,{c:cents(x.costo),p:cents(x.precio),row:x.fila}]):[];
let book=new Map(initial),focus='881302',group=0,q='',tabbed=false,host,loaded=false;
const plan={abd:10,uri:10,disc:0};
function readSheet(buf){
 const wb=window.XLSX.read(buf,{type:'array',sheets:xlsx,cellFormula:false,cellText:false,sheetRows:12002});
 const sh=wb.Sheets[xlsx];if(!sh?.['!ref'])throw Error('No se encontró la hoja PORTAFOLIO POR SEDES.');
 const at=s=>sh[s]?.v;
 const end=window.XLSX.utils.decode_range(sh['!fullref']||sh['!ref']).e.r+1;
 if(end>12000||clean(at('C1'))!=='SEDE'||!clean(at('G1')).includes('CUPS')||clean(at('J1'))!=='VALOR DE COSTO'||!clean(at('K1')).startsWith('PRECIO DE VENTA SUGERIDO PARA 2027')||!clean(at('S1')).startsWith('MODALIDAD'))throw Error('Verifica las columnas C, G, J, K y S de la Proyección 2027.');
 const mapped=new Map();
 for(let i=2;i<=end;i++){
  const seat=clean(at('C'+i)),code=clean(at('G'+i));
  if(!/^(CENTRO DE ATENCION INTEGRAL MATERNO INFANTIL )?CAIMI$/.test(seat)||!posCode(code))continue;
  const x=posCode(code),a=at('J'+i),b=at('K'+i);
  if(![a,b].every(n=>Number.isFinite(n)&&n>0&&n<=5e7)||clean(at('S'+i))!==x.modalidad||clean(at('I'+i))!==clean(x.nombre))throw Error('Comprueba el nombre, modalidad e importes del CUPS '+code+' en la fila '+i+'.');
  const v={c:cents(a),p:cents(b),row:i},old=mapped.get(code);
  if(!v.c||!v.p)throw Error('Comprueba los centavos del CUPS '+code+' en la fila '+i+'.');
  if(old&&(old.c!==v.c||old.p!==v.p))throw Error('Valores contradictorios para '+code+'.');
  mapped.set(code,v)
 }
 if(mapped.size!==items.length)throw Error('Se encontraron '+mapped.size+' de los 62 códigos del CAIMI. Verifica el libro completo.');
 return mapped;
}
function useSheet(buf,alsoCatalog=false){
 const next=readSheet(buf);if(alsoCatalog)window.CosteoRapido?.leerEvento(buf);book=next;loaded=true;plan.abd=plan.uri=10;plan.disc=0;redraw();return true;
}
const link=()=>location.protocol.startsWith('http')?'?v='+(tabbed?'1.8':'12'):'';
const opposite=id=>location.protocol==='file:'&&D.interno?(tabbed?'../Gerencia/index.html#':'../Costos/index.html#')+id:'https://casz56.github.io/'+(tabbed?'CAIMI_Fase_II_1048/?v=12#':'CAIMI_Costos/?v=1.8#')+id;
function calc(){
 const a=book.get(pair[0]),b=book.get(pair[1]);
 const c=a?plan.abd*a.c+plan.uri*b.c:plan.abd*18308127;
 const p=a?plan.abd*a.p+plan.uri*b.p:plan.abd*21054346;
 const q=plan.abd+plan.uri,net=netSale(p,plan.disc);
 return {c,p,q,net,d:net-c}
}
const metric=(head,val,small,klass='')=>`<div class="ev-metric ${klass}"><span>${head}</span><b>${val}</b><small>${small}</small></div>`;
function totals(){
 const {c,p,q,net,d}=calc();
 return `<div class="ev-grid">${metric('Costo estimado',money(c),q+' estudios adicionales')+
 metric('Venta sugerida',money(p),'Antes de ajustes','ev-blue')+
 (tabbed?metric('Venta tras descuento',money(net),f.format(plan.disc)+' % de descuento'):metric('Diferencia con 5 % de descuento',money(netSale(p,5)-c),'Si la EPS aplica este ajuste'))+
 metric('Diferencia estimada',money(d),pct(d,net)+(plan.disc?' de la venta ajustada':' de la venta sugerida'),d<0?'ev-down':'ev-up')}</div>
 <div class="ev-meaning"><b>${d<0?'El precio ajustado queda por debajo del costo.':d===0?'La venta ajustada cubre el costo de referencia.':'Este valor aún debe cubrir los costos adicionales que falten.'}</b> ${d>0&&tabbed?'Con un descuento del 5 % sobre la venta sugerida quedarían '+money(netSale(p,5)-c)+'. ':''}El cálculo usa el costo de la proyección. Evita restar de nuevo personal, insumos o apoyo ya incluidos. No representa utilidad neta.</div>`;
}
function picker(){
 const g=groups[group];
 return `<div class="ev-buttons" role="group" aria-label="Grupo de servicios">${groups.map(([t],i)=>`<button type="button" data-ev-g="${i}" aria-pressed="${group===i}">${t}</button>`).join('')}</div>
 <div class="ev-copy"><h3>${g[2]}</h3><p>${g[3]}</p></div>
 ${group===5?'<label class="ev-search">Buscar por CUPS o nombre <input type="search" data-ev-query maxlength="90" placeholder="Ej. 881302 o abdomen" value="'+esc(q)+'"></label>':''}`
}
function getRows(){return groups[group][1].map(posCode).filter(x=>!q||clean(x.cups+' '+name(x)+' '+x.nombre).includes(clean(q)))}
function unitTable(){
 const rs=getRows(),on=book.size>0;
 if(!rs.length)return '<p class="ev-muted">Sin coincidencias. Busca por otra palabra o código.</p>';
 if(!rs.some(x=>x.cups===focus))focus=rs[0].cups;
 return `<div class="ev-scroll" tabindex="0" role="region" aria-label="Servicios y precios en pesos colombianos"><table><thead><tr><th>Servicio y CUPS</th><th>Registros¹</th><th>Modalidad</th>${on?'<th>Costo unitario</th><th>Venta sugerida</th><th>Diferencia</th><th>Sobre venta</th>':'<th>Fuente del costo y la venta</th>'}</tr></thead><tbody>
 ${rs.map(x=>{
 const v=book.get(x.cups);
 return `<tr class="${x.cups===focus?'ev-picked':''}"><th scope="row"><button data-ev-c="${x.cups}" type="button" aria-pressed="${x.cups===focus}">${esc(name(x))}<small>${x.cups} · Servicio ${x.servicio}</small></button></th><td>${esc(x.actividad)} ${x.tipo}</td><td><span class="${x.modalidad==='EVENTO'?'ev-event':'ev-mixed'}">${x.modalidad==='EVENTO'?'Evento':'Mixta'}</span></td>${v?`<td>${money(v.c)}</td><td class="ev-price">${money(v.p)}</td><td>${money(v.p-v.c)}</td><td>${pct(v.p-v.c,v.p)}</td>`:`<td>J${x.fila} · K${x.fila}</td>`}</tr>`
 }).join('')}</tbody></table></div>
 <p class="ev-muted">¹ CAIMI · Enero a septiembre de 2026. AC cuenta consultas y AP procedimientos. Son registros históricos, sin compromiso de compra. Selecciona el nombre para abrir la ficha.</p>`;
}
function detail(){
 if(!getRows().length)return '';
 const x=posCode(focus),v=book.get(focus),m=x.modalidad!=='EVENTO';
 let check=focus==='881302'?'Verificar la orden de abdomen total, el tiempo de ecógrafo, el profesional y la entrega del informe. Evitar duplicar estudios ya incluidos en otra atención.':focus==='881332'?'Confirmar el alcance del estudio de vías urinarias y la orden específica. Revisar posibles solapamientos con otros estudios y el tiempo de lectura.':focus==='890483'?'El registro no muestra interconsultas de este código al corte. Las 1.196 consultas de Pediatría corresponden a primeras veces y controles. No trasladar su volumen a este evento.':x.grupo==='Consultas'?'Validar agenda y distinguir consultas de primera vez, controles e interconsultas. Separar pacientes cubiertos por cápita.':x.grupo==='Ruta materna'?'Preservar los controles de la ruta materna. Conciliar la atención con el paquete del pagador, el registro asistencial y los apoyos disponibles.':x.grupo==='Procedimientos'?'Distinguir atención ambulatoria de Urgencias. Definir con la EPS qué cubre el episodio y cómo se reconocen insumos y sala.':'Validar órdenes pendientes, tiempo de equipo y profesional, mantenimiento y entrega del informe. Confirmar el código vigente y el alcance de la habilitación.';
 if(['881112','881313','881410','881402'].includes(focus))check+=' Revisar con Comercial la base del recargo de esta fila antes de cotizar.';
 const r=v?.row||x.fila;
 return `<div class="ev-read"><div><strong>${focus} · ${esc(name(x))}</strong><p>${check}</p></div><div><b>${m?'Cobertura mixta':'Pago por evento'}</b><p>${m?'Requiere verificar exclusión de la cápita o pago adicional pactado. Se excluye del escenario base.':'Confirmar que la EPS reconozca cada prestación adicional, la tarifa neta, los soportes y las exclusiones.'}</p></div></div>
 ${v?`<p class="ev-formula">${money(v.p)} de venta − ${money(v.c)} de costo = <b>${money(v.p-v.c)} por evento</b>. Equivale al ${pct(v.p-v.c,v.c)} sobre el costo y al ${pct(v.p-v.c,v.p)} sobre la venta.</p>`:''}
 ${tabbed&&v?`<div class="ev-quote"><b>Calcular para ${focus} · ${esc(name(x))}</b><div class="ev-inputs">
 <label>Eventos adicionales<input type="number" data-ev-unit="qty" min="1" max="10000" value="1" step="1" required></label>
 <label>Descuento de la EPS (%)<input type="number" data-ev-unit="off" min="0" max="100" step="0.01" value="0" required></label>
 </div>${m?'<label class="ev-ack"><input type="checkbox" data-ev-unit="ack"> Confirmo que el pago separado está validado y que el evento no está cubierto por cápita ni por un paquete.</label>':''}<div data-ev-quote role="status">${m?'Validar la cobertura antes de proyectar la venta.':quote(v,1,0)}</div></div>`:''}
 <p class="ev-muted">Proyección 2027 · PORTAFOLIO POR SEDES · Fila ${r}. J indica costo, K precio sugerido y S modalidad actual. ${m?'Mixta significa capitación y evento.':''} El precio requiere acuerdo con la EPS.</p>`
}
function quote(v,n,off){const p=v.p*n,net=netSale(p,off),c=v.c*n;return `<b>${money(c)}</b> de costo &nbsp; · &nbsp; <b>${money(net)}</b> de venta ajustada &nbsp; · &nbsp; <b>${money(net-c)}</b> de diferencia. Cálculo independiente de la canasta mensual.`}
const inp=(key,t,max,step,min)=>`<label>${t}<input type="number" data-ev-n="${key}" min="${min}" max="${max}" step="${step}" value="${plan[key]}" required></label>`;
function rendering(){
 const price=book.size>0;
 return `<section class="ev-box" aria-label="Propuesta por evento">
 <div class="ev-head"><div><span class="ev-eyebrow">CAIMI &nbsp; / &nbsp; PROPUESTA 2027 &nbsp; / &nbsp; COP</span><h2>${tabbed?'Costo y venta por prestación':'Qué ofrecer y cuánto cobrar por evento'}</h2></div><div class="ev-links"><a href="#institucional">Ámbitos y sedes →</a><a href="precios-evento.xlsx${link()}" download>Excel por servicio ↓</a><button type="button" data-ev-download>CSV ↓</button></div></div>
 <div class="ev-scenario"><div class="ev-banner"><div><b>Ejemplo mensual · Ecografías adicionales</b><p>${tabbed?'El CAIMI registró 153 en hospitalización y 192 en urgencias, ninguna ambulatoria según el campo 8 de AP. Ajusta la cantidad para explorar el costo y el precio de venta del ejemplo.':'Ejemplo con 10 de abdomen total y 10 de vías urinarias al mes. Es un supuesto. Los 345 registros del CAIMI se distribuyen entre hospitalización y urgencias según el campo 8 de AP.'}</p></div>
 ${tabbed?'':`<a href="${opposite('evento')}" target="_blank" rel="noopener">Ajustar cantidades en Costos ↗</a>`}</div>
 ${tabbed?`<div class="ev-inputs">${price?inp('abd','Abdomen total',10000,1,0)+inp('uri','Vías urinarias',10000,1,0):inp('abd','Pares de estudios (1 de cada tipo)',10000,1,1)}${inp('disc','Descuento conjunto (%)',100,.01,0)}<button type="button" data-ev-default>Restablecer 10 + 10</button></div>`:''}
 <div data-ev-total aria-live="polite">${totals()}</div></div>
 <div class="ev-bar"><div><b>${price?'Valores por CUPS · '+(loaded?'Excel local':'Uso interno'):'Detalle por servicio · 48 de evento y 14 mixtos'}</b><p>${price?'Precios sugeridos en la proyección comercial. Comprobar la composición del costo y las condiciones del acuerdo.':'Los importes públicos corresponden a la canasta. Para ver cada costo y precio, abre la Proyección 2027 de Comercial en este navegador. El archivo permanece en el equipo.'}</p></div>
 <div class="ev-links"><button type="button" class="ev-file" data-ev-file>${price?'Cambiar Excel':'Abrir Proyección 2027'}</button>${loaded?'<button data-ev-clear type="button">Retirar</button>':''}<input type="file" accept=".xlsx" data-ev-sheet hidden></div></div>
 <div class="ev-msg" role="status"></div>${picker()}<div data-ev-table>${unitTable()}</div><div data-ev-detail>${detail()}</div>
 <details class="ev-more"><summary>Alcance, exclusiones y decisiones pendientes</summary><p>El primer paso es validar demanda adicional y capacidad durante 30 días. Las 22 horas semanales declaradas en imágenes incluyen agenda ocupada. Identificar cupos libres sin desplazar ecografías obstétricas. Medir espera, cumplimiento, lectura y valor reconocido en cada bloque.</p><p>El costo de Comercial es una estimación. El BI mensual mide centros antes del reparto secundario. Las medianas de facturación histórica, la columna L y los ejemplos de costos fijos del bloque se consultan por separado. No sumarlos al costo estimado.</p><p>El REPS del 17 de diciembre de 2026 no acredita alta complejidad ni grupo quirúrgico en la sede. Las herniorrafias y apendicectomías quedan fuera de esta cotización. La red receptora requiere verificación por EPS.</p><p>Se redondean J y K por separado a centavos antes de restar y multiplicar por unidades. El descuento se aplica sobre la venta de la canasta. El cálculo no modifica el P&G ni representa recaudo.</p></details>
 </section>`;
}
function redraw(){if(!host?.isConnected)return;
 host.innerHTML=rendering();
 if(book.size&&!tabbed){
  const t=host.querySelector('.ev-scenario'),bar=host.querySelector('.ev-bar');
  host.querySelector('[data-ev-detail]').after(t,bar)
 }
}
function download(){
 const a=calc(),r=[['CAIMI','Escenario ilustrativo · COP'],['Abdomen total',plan.abd],['Vías urinarias',plan.uri],['Descuento %',plan.disc],['Costo estimado',a.c/100],['Venta sugerida',a.p/100],['Venta ajustada',a.net/100],['Diferencia estimada, sin atribuir utilidad neta',a.d/100],[],['CUPS','Servicio','Modalidad','RIPS ene-sep 2026','Fuente','Fila','Costo unitario J','Venta sugerida K','Diferencia']];
 for(const x of getRows()){const v=book.get(x.cups);r.push([x.cups,name(x),x.modalidad,x.actividad,x.tipo,v?.row||x.fila,...(v?[v.c/100,v.p/100,(v.p-v.c)/100]:['Uso interno','Uso interno','Uso interno'])])}
 const csv=r.map(a=>a.map(x=>typeof x==='number'?String(x).replace('.',','):'"'+String(x).replaceAll('"','""').replace(/^[=+\-@]/,"'$&")+'"').join(';')).join('\r\n');
 const el=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));el.download='CAIMI-evento-'+(book.size?'interno':'resumen')+'.csv';el.href=url;el.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function mount(target,cost=false){
 host=document.createElement('div');host.className='ev-host';target.replaceChildren(host);tabbed=cost;
 host.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const ds=b.dataset;
  if(ds.evG!=null){group=+ds.evG;q='';focus=groups[group][1][0];redraw();host.querySelector('[data-ev-g="'+group+'"]').focus({preventScroll:true})}
  if(ds.evC){focus=ds.evC;host.querySelectorAll('[data-ev-c]').forEach(t=>{t.setAttribute('aria-pressed',String(t.dataset.evC===focus));t.closest('tr').classList.toggle('ev-picked',t.dataset.evC===focus)});host.querySelector('[data-ev-detail]').innerHTML=detail();if(group===5)host.querySelector('[data-ev-detail]').scrollIntoView({block:'nearest'})}
  if(ds.evDownload!=null)download();
  if(ds.evDefault!=null){plan.abd=plan.uri=10;plan.disc=0;redraw()}
  if(ds.evFile!=null)host.querySelector('[data-ev-sheet]').click();
  if(ds.evClear!=null){window.CosteoRapido?.leerEvento(null);book=new Map(initial);loaded=false;plan.abd=plan.uri=10;plan.disc=0;redraw()}
 });
 host.addEventListener('input',e=>{
  if(e.target.hasAttribute('data-ev-query')){q=e.target.value;host.querySelector('[data-ev-table]').innerHTML=unitTable();host.querySelector('[data-ev-detail]').innerHTML=detail()}
  if(e.target.dataset.evUnit){
   const qty=host.querySelector('[data-ev-unit="qty"]'),off=host.querySelector('[data-ev-unit="off"]'),ack=host.querySelector('[data-ev-unit="ack"]');
   host.querySelector('[data-ev-quote]').innerHTML=ack&&!ack.checked?'Validar la cobertura antes de proyectar la venta.':qty.validity.valid&&off.validity.valid?quote(book.get(focus),qty.valueAsNumber,off.valueAsNumber):'Revisa la cantidad entera y el descuento entre 0 y 100 %.';
   return
  }
  if(!e.target.dataset.evN)return;
  const inputs=Array.from(host.querySelectorAll('[data-ev-n]')),o=Object.fromEntries(inputs.map(t=>[t.dataset.evN,t.valueAsNumber]));
  if(!book.size)o.uri=o.abd;
  const valid=inputs.every(t=>t.validity.valid)&&o.abd+o.uri>0;
  if(valid)Object.assign(plan,o);
  host.querySelector('[data-ev-total]').innerHTML=valid?totals():'<p role="alert">Indica cantidades enteras, al menos un estudio en total y un descuento de 0 a 100 %.</p>';
  host.querySelector('[data-ev-download]').disabled=!valid;
 });
 host.addEventListener('change',async e=>{
  if(!e.target.hasAttribute('data-ev-sheet'))return;
  const f=e.target.files[0],dest=host.querySelector('.ev-msg');if(!f)return;
  try{if(!/\.xlsx$/i.test(f.name)||f.size>10485760)throw Error('Elige el archivo XLSX de Comercial de hasta 10 MB.');const buf=await f.arrayBuffer();if(!dest.isConnected)return;useSheet(buf,true)}
  catch(err){dest.textContent='No se reemplazaron los valores. '+(/^(No se|Verifica|Comprueba|Valores|Se encontraron|Elige|El mismo par|Revisa)/.test(err.message)?err.message:'Revisa el Excel de Proyección 2027.');e.target.value=''}
 });
 redraw()
}
function choose(i){if(i===3)return;group=[0,2,3][i]??0;q='';focus=groups[group][1][0];redraw()}
window.EventoESE=Object.freeze({mount,choose,useSheet,download:()=>{if(host?.querySelector('[data-ev-download]')?.disabled!==true)download()},clear:()=>{book=new Map(initial);loaded=false;plan.abd=plan.uri=10;plan.disc=0;redraw()}});
})();
