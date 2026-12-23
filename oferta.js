(()=>{
'use strict';
const D=window.InstData;
const esc=t=>String(t??'Sin dato').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=(n,p=0)=>typeof n==='number'?n.toLocaleString('es-CO',{minimumFractionDigits:p,maximumFractionDigits:p}):esc(n);
const delta=(a,b)=>(b>a?'+':'')+num((b/a-1)*100,1)+' %';
const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const note=(a,t)=>`<div class="rd-note"><b>${a}</b><p>${t}</p></div>`;
const kpis=l=>`<div class="rd-kpis">${l.map(([v,t])=>`<div><strong>${v}</strong><span>${t}</span></div>`).join('')}</div>`;
const table=(h,r)=>`<div class="rd-table" tabindex="0"><table><thead><tr>${h.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${r.map(([a,...x])=>`<tr><th scope="row">${a}</th>${x.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const sel=(title,n,options,v)=>`<label>${title}<select data-in-${n}>${options.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const act=(n,t)=>`<button type="button" data-in-p="${n}">${t} →</button>`;
const split=(a,b)=>`<div class="rd-split"><div>${a}</div><div>${b}</div></div>`;
const roll=(t,b)=>`<details><summary>${t}</summary>${b}</details>`;
function mount(root,bi=false){
 let p=0,area='Toda la red',site='CAIMI',cat='Todos los estudios',rule='Todos los controles',query='';
 const q=s=>root.querySelector(s),names=['Sedes y horarios','Estudios y CUPS','ECG y ecografías','Rutas y programas','Validaciones y normas'];
 const ext=location.protocol.startsWith('http')?'?v='+(bi?'1.8':'12'):'';
 root.innerHTML=`<section class="rd pf"><div class="rd-top"><div><div class="rd-tag">SUBGERENCIA TÉCNICO-CIENTÍFICA &nbsp; / &nbsp; 23 NOV 2026</div><h2>Portafolio institucional 2026</h2></div><div class="rd-links"><a href="oferta-2026.pdf${ext}" target="_blank" rel="noopener">Análisis PDF ↗</a><a href="oferta-2026.xlsx${ext}" download>Excel de contraste ↓</a></div></div><div class="rd-tabs" role="group" aria-label="Portafolio institucional">${names.map((t,n)=>`<button type="button" data-in-tab="${n}" aria-pressed="${!n}">${t}</button>`).join('')}</div><div class="rd-main"></div></section>`;
 const main=q('.rd-main');
 function territory(){
 const l=D.sites.filter(s=>[s.zona,s.area,'Toda la red'].includes(area)),s=l.find(x=>x.sede===site)||l[0];site=s.sede;
 const [cnt,prior,now,rooms,hours]=D.zonas[area==='Toda la red'?'Total':area];
 const hor=(t,r)=>t?esc(t)+'<small>'+esc(r)+'</small>':'Sin horario individual';
 const rows=D.pares.filter(t=>t.sede===site&&t.codigo&&/^\d+$/.test(t.codigo)).map(t=>[esc(t.codigo),esc(t.servicio),t.autoevaluacionJulio?'Sí':'—',s.serviciosDiciembre?(t.repsDiciembre?'Sí':'—'):'Sin página',esc(t.accion)]);
 const max=Math.max(...l.flatMap(x=>[x[2025],x[2026]]));
 const bar=(v)=>`<span class="pf-track"><i style="width:${100*v/max}%"></i></span>`;
 return `<div class="rd-h"><h3>Acceso y actividad de la red</h3>${sel('Zona o área','area',['Toda la red','Norte','Oriente','Sur','Urbana','Rural'],area)}</div>
 ${kpis([[num(now),'consultas · ene–sep 2026'],[delta(prior,now),num(prior)+' consultas · ene–sep 2025'],[hours+' de '+cnt,'sedes con horario individual']])}
 <div class="pf-grid"><div><div class="pf-key"><b>Consultas por sede</b> <span>2025</span><span>2026</span></div>
 <div class="pf-list">${l.map(x=>`<button type="button" data-in-site="${esc(x.sede)}" aria-pressed="${x===s}" aria-label="${esc(x.sede)}, ${num(x[2025])} en 2025, ${num(x[2026])} en 2026"><span>${esc(x.sede)}</span><span>${bar(x[2025])}${bar(x[2026])}</span><strong>${num(x[2026])}</strong></button>`).join('')}</div>
 <small>Elige una sede para consultar su horario. Las barras muestran registros AC de enero a septiembre por lugar de prestación. El dato de residencia requiere otra fuente.</small></div>
 <div class="pf-card" aria-live="polite"><div class="rd-tag">${s.area.toUpperCase()} · ZONA ${s.zona.toUpperCase()}</div><h3>${esc(site)}</h3><small>REPS ${s.reps} · ${s.directorio}</small>
 <p><b>${num(s[2026])} consultas</b> frente a ${num(s[2025])} en 2025 (${delta(s[2025],s[2026])}).</p><dl>
 <dt>Consulta externa</dt><dd>${hor(s.consultaTexto,s.consultaFuente)}</dd>${s.urgencias?`<dt>${esc(s.urgencias)}</dt><dd>${hor(s.urgenciasHorario,s.urgenciasFuente)}</dd>`:''}
 <dt>Farmacia</dt><dd>${hor(s.farmacia,s.farmaciaFuente)}</dd><dt>Consultorios externos</dt><dd>${s.consultorios??'Sin dato'} · corte del 14 dic</dd></dl>
 ${s.observaciones.map(t=>`<p>${esc(t)}</p>`).join('')}${site==='CAIMI'?'<p><b>Agenda por especialidad.</b> Ginecobstetricia registra 20 horas semanales, Pediatría 25 e imágenes no ionizantes 22. Coinciden 16 horas, de lunes a jueves de 13 a 17. Confirmar cupos y costo por turno.</p>':''}
 </div></div>
 ${rows.length?roll(esc(site)+' · servicios y cortes REPS',table(['Código','Servicio','Julio','Diciembre','Revisión'],rows)):''}
 <small>Las 14 declaraciones de julio reúnen 115 pares de sede y servicio. El extracto del 14 de diciembre muestra 50 de los 119 reportados. El soporte del 17 aporta 15 del CAIMI. Una página faltante impide concluir si el servicio sigue activo.</small>
 ${note('Acceso rural y jornadas','Guacirco, San Francisco y San Antonio suman 921 consultas en 2026 al corte y requieren un itinerario confirmado. Los 11 puntos satélite complementan las jornadas de las 14 sedes.')}
 ${roll('Puntos satélite por zona',table(['Zona','Localidades'],D.sat.map((v,j)=>[['Norte','Oriente','Sur'][j],esc(v)])))}
 <div class="rd-links">${act(1,'Examinar los estudios')}${act(4,'Ver pendientes por área')}</div>`;
 }
 const rules={'Todos los controles':()=>true,'Equivalencia aproximada':t=>t.vinculo==='Aproximado','Sin fila local':t=>!t.filaCAIMI,'Revisar 745':t=>t.estado==='Revisar 745','Falta costo':t=>t.estado==='Falta costo','Precio inferior':t=>t.estado==='Precio inferior','Sin actividad local':t=>!t.apLocal,'Modalidad mixta':t=>t.modalidad==='Mixta','Solo evento':t=>t.modalidad==='Evento','En modelo de 62 CUPS':t=>t.web62};
 function studies(){
 return `${kpis([['186','62 pruebas de laboratorio, 68 radiografías y 56 ecografías'],['167','coincidencias de nombre y 19 equivalencias por validar'],['136','códigos candidatos con registros AP en el CAIMI']])}
 <p>Contraste entre el listado institucional, las filas de Comercial (G14) y los procedimientos RIPS de enero a septiembre de 2026. Abre un estudio para ver las sedes, la modalidad de pago y el control previo a la oferta.</p>
 <div class="rd-h pf-filter"><label>Buscar por nombre o CUPS<input type="search" data-in-search placeholder="Ej. 881302 o hemograma" value="${esc(query)}"></label>${sel('Grupo','cat',['Todos los estudios','Laboratorio','Radiografía','Ecografía'],cat)}${sel('Control del CAIMI','rule',Object.keys(rules),rule)}<div class="rd-links"><button type="button" data-in-reset>Limpiar</button></div></div>
 <div class="pf-count" role="status"></div><div class="pf-rows"></div>
 <small>Las filas AP miden registros por CUPS candidato. Las frecuencias de 1 a 9 se agrupan. Una fila en Comercial o un registro previo no acredita habilitación, cupo o venta adicional. Los controles se pueden superponer.</small>
 ${note('Validar el alcance del catálogo','El listado del documento no incluye la prueba 904508 ni la ecografía de mama 881201. En el CAIMI se observan 869 y 23 registros AP, respectivamente. Verificar la sede efectiva, la contratación y si corresponde actualizar el portafolio.')}
 ${roll('Cobertura del cruce con Comercial y facturación',`<p>La matriz G14 contiene 180 de los 186 códigos candidatos para el CAIMI. De ellos, 122 tienen modalidad mixta y 58 corresponden a evento. Revisar los códigos 870451 a 870456 sin fila local, siete radiografías bajo el servicio 745, siete costos sin valor positivo y cinco precios inferiores al costo.</p><p>En la red coinciden 469.717 de 472.618 filas AP por documento, centro y CUPS. En el CAIMI coinciden 49.842 de 50.159. El vínculo documental no equivale a recaudo. Los 51 códigos compartidos con el modelo de 62 prestaciones están marcados en el filtro.</p>`)}
 <div class="rd-links">${act(2,'Comprobar ámbitos')}<a href="#${bi?'evento':'junta'}">${bi?'Venta por evento':'Decisiones 2027'} →</a></div>`;
 }
 function search(){
 const list=D.cat.filter(t=>(cat==='Todos los estudios'||t.categoria===cat)&&rules[rule](t)&&norm([t.cups,t.estudio,t.descripcionG14,t.area].join(' ')).includes(norm(query)));
 q('.pf-count').textContent=`${list.length} de 186 estudios · ${list.filter(t=>t.filaCAIMI).length} con fila local en Comercial`;
 const card=t=>`<details class="pf-one"><summary><span>${esc(t.cups)}</span><span>${esc(t.estudio)}<small>${t.categoria} · ${t.ref}${t.vinculo==='Aproximado'?' · equivalencia por validar':''}</small></span><span>${num(t.ripsRed)}</span><span>${num(t.ripsCAIMI)}</span><span>${esc(t.estado)}</span></summary>
 <div><p><b>Comercial</b> · ${esc(t.descripcionG14)}. ${esc(t.sedesG14.join(', '))}.</p>
 <p><b>CAIMI</b> · ${t.filaCAIMI?`Fila ${t.filaCAIMI} de G14 · Servicio ${esc(t.servicioCAIMI)} · ${esc(t.modalidadCAIMI)}`:'Sin fila local'} · Vínculo ${t.vinculo.toLowerCase()} · ${t.web62?'Incluido':'Sin incluir'} en el modelo de 62 CUPS.</p>
 ${Object.hasOwn(t,'costo')?`<p><b>Uso interno · COP</b> · Costo ${t.costo>0?'$'+num(t.costo,2):'por confirmar'} · Precio sugerido ${t.venta>0?'$'+num(t.venta,2):'por confirmar'}. Validar antes de contratar.</p>`:''}
 <p>${esc(t.validar)}</p></div></details>`;
 q('.pf-rows').innerHTML=list.length?`<div class="pf-head"><span>CUPS</span><span>Estudio · origen</span><span>AP red</span><span>AP CAIMI</span><span>Control</span></div>${list.map(card).join('')}`:note('Sin coincidencias','Prueba con otro término o limpia los filtros.');
 }
 function ecg(){
 const matrix=D.ec.map(([n,c,l,...r])=>[n+' · '+c,l,...r.map(v=>v==null?'ND':num(v))]);
 const months=[['CAIMI',1451,192],['Canaima',1646,2380]];
 return `<h3>¿Hay agenda ambulatoria para nuevos eventos?</h3>${note('Electrocardiograma · 895101',D.ecgnote+' El documento sitúa la agenda programada en Canaima de lunes a viernes, de 6 a 18 horas, con orden y cita.')}
 <h4>Promedio mensual de ECG con ámbito 1 · 2026</h4>
 ${table(['Sede','Ene–may','AP / mes','Jun–sep','AP / mes','Variación'],months.map(([s,a,b])=>[s,num(a),num(a/5,1),num(b),num(b/4,1),delta(a/5,b/4)]))}
 <small>División exploratoria del periodo. Los promedios usan cinco y cuatro meses, respectivamente. La variación no identifica la causa. El Excel actuarial conserva la serie por mes.</small>
 <h4>Procedimientos según ámbito registrado · enero a septiembre</h4>
 ${table(['Estudio · CUPS','Sede','Ambulatorio','Hospitalario','Urgencias','Total'],matrix)}
 <small>Interpretación provisional del campo 8 del archivo AP histórico, pendiente del diccionario de Índigo. ND protege cifras pequeñas y sus complementos. Las sedes forman parte del total de red.</small>
 ${split(note('345 ecografías en otros ámbitos','En el CAIMI, 153 registros corresponden a hospitalización y 192 a urgencias. Ninguno de los códigos 881302 y 881332 figura en consulta externa. El ejemplo de 10 + 10 al mes sigue siendo hipotético.'),note('2.617 ecografías obstétricas ambulatorias','Los registros de los códigos 881431 y 881432 reflejan actividad existente. Verificar riesgo, orden, pagador y cupos libres para estimar el trabajo adicional.'))}
 <div class="rd-links">${act(1,'Consultar códigos')}${act(3,'Revisar las rutas')}</div>`;
 }
 function routes(){
 return `${note('Recomendación para 2027','Priorizar controles de Ginecobstetricia y Pediatría con orden pendiente y retorno documentado. La red ya atiende ambas rutas. Excluir las prestaciones cubiertas y comprobar el incremento neto de acceso antes de negociar por evento.')}
 ${table(['Ruta · páginas','Alcance actual','Decisión operativa'],D.rutas.map(([n,a,t,r])=>[n+'<br><small>pp. '+r+'</small>',esc(a),esc(t)]))}
 ${split(note('Transporte asistencial básico','Cinco ambulancias operativas en el corte, tres urbanas y dos rurales. Acreditar la entrada en servicio de las tres adquiridas. Confirmar receptor, tiempo de traslado y tipo de transporte adecuado.'),note('Dispensación','La farmacia de 24 horas apoya a urgencias. Confirmar el régimen y la red de cada EPS. En San Luis y Vegalarga, de martes a viernes, la farmacia cierra dos horas antes que la consulta.'))}
 ${roll('Programa Ampliado de Inmunizaciones · 20 entradas del anexo',table(['N.º','Referencia institucional','Biológico'],D.pai.map(r=>r.map(esc))))}
 <small>La lista reproduce las denominaciones del portafolio. Verificar el esquema vigente y la disponibilidad local con el equipo del PAI. Estas entradas se mantienen aparte de los estudios diagnósticos.</small>
 <div class="rd-links"><a href="#${bi?'red2027':'junta'}">${bi?'Modelar costo, traslados y retorno':'Consultar decisión y sensibilidad'} →</a>${act(4,'Consultar responsables')}</div>`;
 }
 function review(){
 return `<h3>Qué debe confirmar cada área</h3>${note('Antes de asignar pacientes','En IPC el portafolio describe urgencias y apoyo de farmacia 24 horas. Se requiere soporte de reapertura tras el cierre temporal del 22 de abril. En el CAIMI, separar las nueve camas para parto de la internación efectiva de adultos y pediatría.')}
 ${table(['Control · páginas','Área responsable','Solicitud','Evidencia de cierre'],D.acciones.map(([n,a,t,b,r])=>[n+'<br><small>'+r+'</small>',esc(a),esc(t),esc(b)]))}
 ${roll('Contraste documental · 13 hallazgos',table(['Tema','Fuente','Hallazgo','Aplicación'],D.contrastes.map(t=>[t.tema,t.fuentes,t.hallazgo,t.impacto].map(esc))))}
 <h3>Normas y criterios de lectura</h3>
 <p>La aprobación consta en la página 77 el 23 de noviembre de 2026. Verificar el código XXXX y la fecha de portada. Para los RIPS se usan edades excluyentes según la página 53, evitando la superposición del glosario de la página 29.</p>
 ${table(['Tema','Página o archivo','Aplicación','Fuente oficial'],D.law.map(([r,t,m,l,u])=>[esc(t),esc(r),esc(m),`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)} ↗</a>`]))}
 <small>Fuente institucional · E.S.E. Carmen Emilia Ospina. Portafolio de servicios de salud institucional 2026, versión 1. Las páginas siguen la paginación de la copia recibida. Los documentos originales se conservan bajo custodia local.</small>`;
 }
 function render(){
 root.querySelectorAll('[data-in-tab]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===p)));
 main.innerHTML=[territory,studies,ecg,routes,review][p]();if(p===1)search();
 }
 root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const t=b.dataset;
 if('inTab'in t||'inP'in t){p=Number(t.inP??t.inTab);render();if('inP'in t){q('.pf').scrollIntoView({block:'start'});q('[data-in-tab="'+p+'"]').focus({preventScroll:true})}}
 if('inSite'in t){site=t.inSite;render();q('[data-in-site][aria-pressed=true]').focus({preventScroll:true});if(root.clientWidth<790)q('.pf-card').scrollIntoView({block:'start'})}
 if('inReset'in t){cat='Todos los estudios';rule='Todos los controles';query='';render();q('[data-in-search]').focus({preventScroll:true})}
 });
 root.addEventListener('change',e=>{
 const t=e.target.dataset,v=e.target.value;
 if('inArea'in t){area=v;render();q('[data-in-area]').focus({preventScroll:true})}
 if('inCat'in t){cat=v;search()}
 if('inRule'in t){rule=v;search()}
 });
 root.addEventListener('input',e=>{if('inSearch'in e.target.dataset){query=e.target.value;search()}});
 render();
}
window.OfertaESE={mount};
})();
//ok
