(()=>{
'use strict';
const D=window.RedDatos,C=D.cap,E=D.ep;
const fm=(x,p=0)=>x==null?'—':new Intl.NumberFormat('es-CO',{minimumFractionDigits:p,maximumFractionDigits:p}).format(x);
const tb=(headers,rows)=>`<div class="rd-table" tabindex="0"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>i?`<td>${x??'—'}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const kpis=items=>`<div class="rd-kpis">${items.map(([n,t])=>`<div><strong>${n}</strong><span>${t}</span></div>`).join('')}</div>`;
const box=(h,t)=>`<div class="rd-note"><b>${h}</b><p>${t}</p></div>`;
const tabs=(attr,labels,ix)=>`<div class="rd-tabs" role="group" aria-label="${attr==='page'?'Secciones del portafolio':'Opciones de consulta'}">${labels.map((t,j)=>`<button type="button" data-rd-${attr}="${j}" aria-pressed="${j===ix}">${t}</button>`).join('')}</div>`;
const link=(name,href)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
const routes=[
['Materna','Ginecobstetricia con seguimiento del riesgo','320 · Mediana','1.688','documentos con Z35 en la red','2.265','consultas Z35 en el CAIMI','38,71','días de control por 100 primeras Z35',
'Recibir órdenes de las 14 sedes, revisar el riesgo y definir en consulta especializada qué puede seguir en el CAIMI, qué requiere remisión y cuándo debe volver a su sede. Las imágenes se ordenan según la indicación clínica.',
'De 1.482 documentos con primera consulta Z35 fuera de los dos CUPS de la especialidad, 260 tienen consulta o control especializado en los días 0–30 y 245 lo tienen en el CAIMI. Se desconoce la atención fuera de la red.',
'890250 · Primera vez / 890350 · Control','Distinguir el circuito de urgencia y el prestador del parto. Auditar la causa del riesgo en 5.564 de 5.824 AC con Z359. Revisar también 3.810 consultas ginecológicas N70–N98, de ellas 732 locales.',
'279 primeras Z35 en el CAIMI dieron lugar a 108 días de control. En 85 hubo al menos un control a 90 días. Para 20 primeras Z35 se esperan 7,74 controles frente a 6,52 con la mezcla general de la especialidad.'],
['Pediatría','Pediatría al regreso de la atención aguda','342 · Mediana','1.595','menores con ingreso AH o AU','683','con AC en los días 1 a 30','26','con consulta o control pediátrico',
'Recibir a los menores con indicación de retorno, verificar el plan de egreso y comunicar su continuidad al equipo de origen. Confirmar egreso, prioridad, orden y prestador responsable antes de reservar la cita.',
'La medición toma el primer ingreso de enero a agosto. De los 1.595 documentos, 30 tienen otra fecha de ingreso en la ventana. Hay 5.170 consultas respiratorias J00–J99 en menores de la red, 1.133 en el CAIMI.',
'890283 · Primera vez / 890383 · Control','Separar la interconsulta 890483 solicitada durante otra atención. Se registraron 29 en la red y ninguna en CAIMI. Confirmar ámbito y pago antes de ofertarla.',
'El uso general observado en 134 primeras consultas fue de 41 días de control. Solo se observaron índices en mayo y junio. Recalcular con los casos que tengan orden de egreso.'],
['Cardiorrenal','Estudiar una agenda de Medicina interna','329 · Por habilitar en CAIMI','1.905','adultos con dos o más familias principales','439','con Interna o Familiar','179','con AH o AU por cualquier causa',
'El portafolio ubica el ECG programado en Canaima. Conciliar los 1.643 ECG de ámbito 1 del CAIMI antes de proyectar otra agenda. Coordinar el control de hipertensión, diabetes y enfermedad renal con Canaima. Estudiar una extensión presencial si persisten esperas documentadas y mejora el acceso neto de la red.',
'La matriz de 2026 ubica Medicina Interna en Canaima, donde se registraron las 2.997 consultas. Al incluir diagnósticos relacionados, el grupo de dos o más familias pasa de 1.905 a 5.763 documentos. Verificar estadio y seguimiento por EPS.',
'890266 · Primera vez / 890366 · Control','No desplazar capacidad de Canaima. Verificar REPS local, profesional, soporte diagnóstico y retorno. El catálogo comercial por sí solo no habilita esta actividad.',
'En Canaima se observaron 113 días de control por 690 primeras. Transferir esa frecuencia a 20 primeras supondría 23,28 actos. El análisis económico independiente está en la página 5 del portafolio.'],
['Cirugía y ortopedia','Evaluar el control especializado antes de invertir en sala','Estudio de factibilidad','112','gestiones con mención de fractura','815','consultas K40 o K42 en la red','25','gestiones con mención de apendicitis',
'Contrastar con los receptores qué pacientes tienen orden de retorno por fractura o valoración de hernia pendiente. Comparar el costo del seguimiento ambulatorio con una apertura quirúrgica y su soporte permanente.',
'En las gestiones de urgencias constan 72 aceptaciones con mención de fractura, nueve de hernia y 22 de apendicitis. Las menciones pueden coincidir. Un dolor abdominal no predice indicación quirúrgica.',
'Consulta de retorno y valoración prequirúrgica en estudio','No ofrecer cirugía o apendicectomía en la sede actual. Faltan habilitación, demanda quirúrgica confirmada, anestesia, recuperación, personal, costos de sala y soporte de traslado.',
'Umbral de casos = costo fijo anual / aporte por caso, redondeado hacia arriba. Solo existe umbral si el aporte neto unitario es positivo. Los insumos locales faltantes impiden cotizar.'],
['Alta complejidad','Atención compartida con el hospital receptor','Alta · Prestador externo','1.089','episodios con trazador a 30 días','967','documentos con trazador principal','162','aceptaciones del HUHMP',
'Acordar continuidad local de casos estabilizados por indicación del receptor. Registrar plan de egreso, responsable, control local y confirmación de cupo externo liberado. Reservar el acto de alta complejidad al prestador habilitado.',
'El CAIMI presentó 4,860 consultas con trazador por mil tras ajuste por edad y sexo frente a 3,999 en la red. El intervalo del 95 % de la diferencia va de −0,384 a 2,105 e incluye cero.',
'Oncología · Cardiorrenal · Materno infantil','En el HUHMP figuran quimioterapia, radioterapia, hemodiálisis, hemodinamia y cuidados intensivos. REPS no informa convenio, disponibilidad ni aceptación inmediata.',
'En el corte previo de 1.495 gestiones, 32 registran contenido en el campo de retorno. En el consolidado ampliado, 159 de las 266 filas CAIMI al Moncaleano corresponden a Medicina Interna o Pediatría. Verificar la orden y el retorno.']
];
const courses=['Primera infancia · 0–5','Infancia · 6–11','Adolescencia · 12–17','Juventud · 18–28','Adultez · 29–59','Vejez · 60+'];
const bar=(n,maximum)=>n==null?'—':'<div class="rd-scale"><strong>'+fm(n)+'</strong><i><span style="width:'+((n*100/maximum)||0).toFixed(2)+'%"></span></i></div>';
const capNames={camasPediatricas:'Camas pediátricas',camasAdultos:'Camas de adulto',unidadMovil:'Unidad móvil',urgencias:'Consultorios de urgencias',obsPediatrica:'Observación pediátrica',obsAdultos:'Observación de adultos',partos:'Sala de partos',externa:'Consultorios externos',camasParto:'Camas de parto',ambulanciaBasica:'Ambulancia básica',procedimientos:'Salas de procedimientos'};
function mount(root,bi=false){
 let page=bi?4:0,route=0,zone=0,site='CAIMI',days=30,kind=0;
 const pages=['Rutas clínicas','RIPS y episodios','Sedes y especialistas','Cruce de facturación',bi?'Simular cohorte':'Costo y riesgo','Acuerdo EPS'];
 root.innerHTML=`<section class="rd"><div class="rd-top"><div><div class="rd-tag">PORTAFOLIO 2027 &nbsp; / &nbsp; 14 SEDES</div><h2>${bi?'Costo de una ruta de atención':'Qué puede resolver el CAIMI'}</h2></div><div class="rd-links">${link('Ficha técnica','portafolio.pdf')}${link('Perfil de red','perfil-red.pdf')}<a href="#institucional">Portafolio 2026 →</a><a href="ficha-actuarial.xlsx" download>Modelo Excel ↓</a></div></div>${tabs('page',pages,page)}<div class="rd-main"></div></section>`;
 const area=root.querySelector('.rd-main');
 function paint(){
 let html='';
 if(page===0){
 let a=routes[route];
 html=`<div class="rd-intro"><b>Decisión propuesta</b> · Ampliar el seguimiento materno y pediátrico que la red ya presta. Evaluar una tercera agenda con Canaima. Exigir demanda adicional, capacidad y reconocimiento por EPS antes de abrir cupos.</div>${tabs('route',routes.map(x=>x[0]),route)}
 <div class="rd-h"><h3>${a[1]}</h3><span>${a[2]}</span></div>${kpis([[a[3],a[4]],[a[5],a[6]],[a[7],a[8]]])}
 <div class="rd-split"><div><h4>Servicio propuesto</h4><p>${a[9]}</p><h4>${a[11]}</h4><p>${a[12]}</p></div><div><h4>Qué sustenta la decisión</h4><p>${a[10]}</p><p>${a[13]}</p></div></div>
 <div class="rd-links"><button data-rd-page="1">Consultar episodios →</button><button data-rd-page="${route<2?4:2}">${route<2?'Ver costo y agenda':'Contrastar con REPS'} →</button></div><small>RIPS de enero a septiembre de 2026. Referencia de junio de 2025 al 25 de noviembre de 2026. El antecedente de julio de 2025 a junio de 2026 se estudia por separado. El escenario económico cubre las dos primeras rutas.</small>`;
 }
 if(page===1){
 const A=E[zone],v=A.total,dx=kind===0?A.traza:kind===1?A.cond:A.cie,me='e'+days;
 html=`<div class="rd-h">${tabs('zone',['Red completa','CAIMI'],zone)}${tabs('days',['7 días','30 días','60 días'],[7,30,60].indexOf(days))}</div>
 ${kpis([[fm(v.ac),'consultas AC'],[fm(v.docs),'documentos distintos'],[fm(v[me]),'episodios a '+days+' días']])}
 <h3>Diagnósticos y episodios · Ene–sep 2026</h3>${tabs('kind',['Mayor complejidad potencial','Condiciones F22','CIE-10 principal'],kind)}
 ${tb(['Grupo','Consultas','Documentos','Episodios',...(kind?[]:['AC confirmados','Con relacionados'])],[...dx].sort((a,b)=>b[me]-a[me]).map(t=>[t.nombre,fm(t.ac),fm(t.docs),bar(t[me],Math.max(...dx.map(x=>x[me]))),...(kind?[]:[fm(t.conf),fm(t.amp)])]))}
 <small>${kind===0?'Selección de trazadores, con reserva de grupos pequeños y complementarios. Tipo 2 o 3 confirma el diagnóstico principal. Un diagnóstico no acredita la complejidad de la atención.':kind===1?'Principales familias clínicas clasificadas en F22. Se excluyen etiquetas sin asignación clínica.':'Selección de las categorías con más consultas. Los códigos Z incluyen contactos preventivos.'} Un nuevo episodio comienza al superar ${days} días desde la fecha previa del mismo documento y categoría CIE-10.</small>
 <h3>Consultas por curso de vida y sexo registrado</h3>
 ${tb(['Grupo etario','Femenino','Masculino','Total'],v.cruce.map((p,j)=>[courses[j],fm(p[0]),fm(p[1]),bar(v.edad[j],Math.max(...v.edad))]))}
 <small>Se muestran edades y sexo identificados en US. Los RIPS permiten describir el sexo registrado. La identidad de género no está disponible. La raya indica reserva de celdas pequeñas y complementarias o falta de dato. Ver detalles de faltantes en el perfil de red.</small>`;
 }
 if(page===2){
 const pf=window.InstData.sites.find(x=>x.sede===site),s=C.sedes.find(x=>x.sede===site),t=D.sedes.find(x=>x.nombre===site),serv=site==='CAIMI'?C.caimi.map(o=>[o.codigo,o.servicio,o.complejidad,fm(o.horasSemana)]):s.serviciosJulio.map(o=>[o,C.catalogo[o]]);
 html=`<div class="rd-h"><h3>Oferta y capacidad registrada</h3><label>Sede &nbsp;<select data-rd-site>${C.sedes.map(o=>`<option ${site===o.sede?'selected':''}>${o.sede}</option>`).join('')}</select></label></div>
 ${kpis([[fm(t.ac),'consultas AC · enero a septiembre'],[fm(t.e30),'episodios a 30 días'],[serv.length,'servicios declarados · '+(site==='CAIMI'?'17 dic':'23 jul')]])}
 ${pf?box(pf.sede+" · Zona "+pf.zona+" · "+(pf.consulta||"Horario por confirmar"),pf.observaciones[0]||"Confirmar agenda disponible."):""}<p><b>Capacidad del 14 de diciembre</b> · ${s.capacidadDiciembre?Object.entries(s.capacidadDiciembre).map(([n,x])=>capNames[n]+' '+x).join(' &nbsp; · &nbsp; '):'Sin recurso consignado en el corte disponible'}</p>
 ${tb(['REPS','Servicio',...(site==='CAIMI'?['Complejidad','Horas / semana']:[])],serv)}
 <small>${s.reps} · Las 14 declaraciones de julio suman 115 servicios por sede. La primera página del consolidado del 14 de diciembre permite revisar 50 de los 119 pares. En Portafolio 2026 se pueden contrastar los cortes. Para el CAIMI se usa el detalle de diciembre. Confirmar las novedades de cada sede.</small>
 <h3>Profesionales y capacidad de agenda</h3>
 ${tb(['E.S.E. · enero y marzo','Códigos profesionales','Citas cumplidas','Días con actividad'],C.especialistas.map(o=>[o.servicio,o.codigosProfesional,fm(o.cumplidas),o.diasConCumplida]))}
 <small>Muestra de comprobantes. Un código profesional puede repetirse entre sedes. La planta tiene 146 filas, incluidas 17 con retiro. El horario declarado no demuestra horas libres ni dedicación contractual.</small>
 <h4>Oportunidad de la E.S.E. · Enero a octubre de 2026</h4>
 ${tb(['Servicio','Espera media en días','Meta en días'],[['Medicina interna','2,93','15'],['Pediatría','3,09','5'],['Ginecología','3,27','10'],['Obstetricia','3,60','5']])}
 <small>Tablero de Calidad. Media simple de promedios mensuales de toda la red. La espera media cumple la meta en estas especialidades. Revisar cada lista antes de atribuir saturación o dimensionar nuevos cupos.</small>
 ${box('Ginecobstetricia · E.S.E. completa','Cinco registros de SECOP II suman $142.315.500 de valor contractual. El 418 figura modificado. Contrastar contratos individuales y de apoyo con turnos y pagos antes de calcular costo por hora.')}
 ${tb(['Contrato','SECOP II','Valor contractual'],D.sec.map(o=>[link(o[0],o[3]),o[1],'$'+fm(o[2])]))}
 <details><summary>Otros contratos de apoyo, tecnología y lectura</summary><p>Estos objetos combinan personal o tecnología. No se imputa su valor completo a una especialidad.</p>${tb(['Referencia','Grupo','SECOP II'],D.mix.map((o,h)=>[o[0],h<5?'Apoyo asistencial':h<7?'Tecnología y ecografía':'Lectura de imágenes',link(o[1],o[2])]))}</details>`;
 }
 if(page===3)html=`<h3>Cómo se identificó la actividad ya cubierta</h3>
 ${kpis([['3.050','consultas locales de las dos especialidades'],['2.789','en controles de capitación'],['261','en documentos CEO']])}
 ${tb(['Sede y especialidad','AC','Cantidades iguales','Control ESE','CEO'],[['CAIMI · Ginecobstetricia','1.854','1.854','1.638','216'],['CAIMI · Pediatría','1.196','1.196','1.151','45'],['Red · Ginecobstetricia','2.293','2.293','2.061','232'],['Red · Pediatría','2.931','2.919','2.772','147'],['Red · Medicina interna','2.997','2.994','2.762','232'],['Red · Medicina familiar','3.322','3.322','3.104','218']])}
 ${box('La participación CEO del 8,56 % es documental','El ingreso adicional depende del contrato de cada EPS. Un acto cubierto por cápita no se vende de nuevo. Los documentos no prueban pago ni rentabilidad.')}
 <h4>Control del cruce · enero a septiembre de 2026</h4><p>Se cruzan número con prefijo, sede y CUPS, comprobando cantidad AD y valor de línea AF. La cabecera W puede repetirse por actividad. De 3.951 líneas de enero a octubre se retiraron 363 copias completas. Las primeras nueve mensualidades reúnen 3.103 unidades. Hay 53 por conciliar con las fechas de prestación y 485 de octubre separadas.</p><small>La red incluye al CAIMI. Los datos de las cuatro especialidades cubren primera vez y control. Ver ficha técnica, página 10.</small>`;
 if(page===4)html='<div class="rd-est"></div>';
 if(page===5)html=`<h3>Acuerdos por evento con las EPS</h3><p>El artículo 2.5.3.4.2.4 del Decreto 780, sustituido en el marco del Decreto 441 de 2022, exige la caracterización poblacional en cualquier modalidad. La nota técnica completa es obligatoria en pagos prospectivos y puede incluirse en los retrospectivos.</p>
 ${tb(['Componente','Soporte disponible','Por cerrar'],[['Población','CIE-10, edad, sexo y episodios de usuarios atendidos','EPS y Comercial · afiliación y meses de exposición por grupo de riesgo'],['Frecuencia','Uso por primera consulta e intervalo a 90 días','Asistencial · indicación y remisión, espera y atención externa'],['Costo y tarifa','Referencia comercial y sensibilidad','Costos y Contratación · horas, reparto y autorización de pago'],['Monto y control','Cohorte ilustrativa y percentiles','EPS y Financiera · volumen incremental, monto, vigencia y ajustes']])}
 ${box('Acuerdo propuesto para el acta','En 30 días, identificar órdenes y casos admisibles. En 60 días, verificar disponibilidad, aportes, habilitación y acuerdo EPS. Al día 90, revisar avances y continuar observando hasta que cada cohorte complete su seguimiento.')}
 <h4>Fuentes para la revisión contractual</h4><div class="rd-links">${D.refs.map(o=>link(...o)).join('')}</div>`;
 area.innerHTML=html;
 if(page===4)window.EscenarioRed.mount(area.querySelector('.rd-est'),bi,D.int);
 root.querySelectorAll('.rd > .rd-tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===page)));
 }
 root.addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn)return;
 let key=['page','route','zone','kind','days'].find(v=>btn.hasAttribute('data-rd-'+v));if(!key)return;
 let n=Number(btn.getAttribute('data-rd-'+key)),fromMain=area.contains(btn);
 if(key==='page')page=n;if(key==='route')route=n;if(key==='zone')zone=n;if(key==='days')days=[7,30,60][n];if(key==='kind')kind=n;
 paint();const now=root.querySelector('[data-rd-'+key+'="'+n+'"]');now?.focus({preventScroll:true});
 if(key==='page'&&fromMain)root.scrollIntoView({block:'start'});
 });
 root.addEventListener('change',ev=>{if(ev.target.matches('[data-rd-site]')){site=ev.target.value;paint();area.querySelector('select').focus({preventScroll:true});}});
 paint();
}
window.RedESE={mount};
})();

