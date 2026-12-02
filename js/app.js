const $=s=>document.querySelector(s);
const paths={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',users:'M16 21v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2 M19 14q3 1 3 5 M16 4q6 2 1 7 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',building:'M4 21V3h12v18 M16 9h4v12 M2 21h20 M8 7h4 M8 11h4 M8 15h4',bag:'M3 7h18v14H3z M8 7V4h8v3 M3 12q9 5 18 0 M12 12v4',match:'M3 7h4q3 0 5 5t5 5h4 M17 14l4 3-4 3 M3 17h4l3-3 M14 9l3-2h4 M17 4l4 3-4 3',chart:'M3 20h18 M6 16v-5 M12 16V4 M18 16V8',book:'M2 6q5-3 10 1 5-4 10-1v13q-5-3-10 0-5-3-10 0z M12 7v12',file:'M5 3h10l4 4v14H5z M9 12h6 M9 16h6',access:'M12 3v1 M3 8l9 2 9-2 M12 10v4l-5 7 M12 14l5 7',menu:'M3 5h18 M3 12h18 M3 19h18',pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',trend:'M3 17l6-6 4 3 8-9 M15 5h6v6',pie:'M10 3a9 9 0 1 0 11 11H10z M14 2v8h8q-1-7-8-8',calendar:'M3 5h18v16H3z M7 2v6 M17 2v6 M3 11h18',logout:'M10 3H4v18h6 M9 12h12 M17 8l4 4-4 4',down:'M6 9l6 6 6-6'};
function icon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'}
const modules=[['dashboard','Visão geral','grid'],['talentos','Banco de talentos','users'],['empresas','Empresas parceiras','building'],['vagas','Vagas inclusivas','bag'],['match','Compatibilidade','match'],['cotas','Monitoramento de cotas','pie'],['cursos','Capacitação profissional','book'],['relatorios','Relatórios','file'],['acessibilidade','Acessibilidade','access']];
let current,chart,period=12;
const months='Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ');
function nav(item){if(!roleRoutes[role()].includes(item[0]))return '';return '<a aria-label="'+item[1]+'" href="#'+item[0]+'" '+(current===item[0]?'aria-current="page"':'')+'>'+icon(item[2])+'<span>'+item[1]+'</span></a>'}
function table(headers,rows){return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function panel(title,content,link=''){return '<section class="panel"><div class="panelhead"><h2>'+title+'</h2>'+link+'</div>'+content+'</section>'}
function jobTable(){
  const rows=data.jobs.slice(0,4).map(j=>['<strong>'+esc(j.name)+'</strong><small>'+esc(companyName(j.company))+'</small>',esc(j.city),'<span class="pill">'+esc(j.mode)+'</span>']);
  return rows.length?table(['Vaga / Empresa','Localidade','Modalidade'],rows):'<p class="empty">Nenhuma vaga cadastrada.</p>';
}
function courses(){return data.courses.slice(0,4).map(c=>{
  const used=occupied(data,c.id);
  return '<div class="course"><div>'+esc(c.name)+'<b>'+used+'/'+c.seats+'</b></div><progress aria-label="Vagas ocupadas em '+esc(c.name)+'" max="'+c.seats+'" value="'+used+'"></progress></div>';
}).join('')||'<p class="empty">Nenhum curso cadastrado.</p>';}
function dashboard(){const quotas=data.companies.map(quota), applicable=quotas.filter(q=>q.rate),complete=applicable.filter(q=>!q.missing).length,pct=applicable.length?Math.round(100*complete/applicable.length):0;let cards=[['users','Talentos cadastrados',data.talents.length,'Banco de talentos','talentos'],['building','Empresas parceiras',quotas.length,'Rede de parceiros','empresas'],['bag','Vagas inclusivas',data.jobs.filter(j=>j.status==='Aberta').reduce((n,j)=>n+j.quantity,0),'Postos em vagas abertas','vagas'],['trend','Talentos contratados',data.talents.filter(t=>t.status==='Contratado').length,'Status atual no cadastro','talentos']];
return '<section class="hero"><div class="location">'+icon('pin')+' Vale do São Francisco</div><h1>Visão geral</h1><p>Acompanhe os indicadores de empregabilidade inclusiva.</p></section><div class="metrics">'+cards.map(([i,n,v,s,k],x)=>'<a href="#'+k+'" class="metric tone'+x+'"><span class="tile">'+icon(i)+'</span><span>'+n+'</span><b>'+v+'</b><small>'+s+'</small></a>').join('')+'</div><div class="columns">'+panel('Contratações por mês','<p class="sub">'+hireSeriesLabel(selectedYear)+' · '+selectedYear+'</p><div id="plot"></div><details><summary>Consultar valores do gráfico</summary><p id="plot-values"></p></details>','<div><select class="hire-year" aria-label="Ano do gráfico">'+yearOptions()+'</select> <select id="period" aria-label="Período do gráfico"><option value="12">Jan–Dez</option><option value="6">Jul–Dez</option></select></div>')+panel('Cumprimento de cotas','<p class="sub">Empresas com cota aplicável</p><div class="donut" style="--quota:'+pct+'%" role="img" aria-label="'+pct+'% das empresas aplicáveis com cota atingida"><div><b>'+(applicable.length?pct+'%':'—')+'</b><small>em dia</small></div></div><div class="legend"><span>Cota atingida <b>'+complete+'</b></span><span>Em acompanhamento <b>'+(applicable.length-complete)+'</b></span><span>Não aplicável <b>'+(quotas.length-applicable.length)+'</b></span></div>')+panel('Vagas recentes',jobTable(),'<a href="#vagas">Ver todas</a>')+panel('Capacitações',courses(),'<a href="#cursos">Ver todas</a>')+'</div>'}
function draw(){let vals=annualHires(selectedYear).slice(-period),labels=months.slice(-period),desc=labels.map((m,i)=>m+' • '+vals[i]).join(', ');$('#plot-values').textContent=desc;$('#plot').innerHTML='<canvas role="img" aria-label="Contratações mensais: '+desc+'"></canvas>';try{chart=new Chart($('#plot canvas'),{type:'line',data:{labels,datasets:[{data:vals,fill:true,backgroundColor:'rgba(35,155,128,.12)',borderColor:'#239b80',borderWidth:3,tension:.35,pointRadius:2.5,pointBackgroundColor:'#239b80'}]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{stepSize:10},grid:{color:'#e8eef0'},border:{display:false}},x:{grid:{display:false},border:{display:false}}}}})}catch{$('#plot').innerHTML='<div class="fallback" aria-label="'+desc+'">'+vals.map((v,i)=>'<div><small>'+v+'</small><i style="height:'+v*3+'px"></i><small>'+labels[i]+'</small></div>').join('')+'</div>'}}
function modulePage(id){let title=modules.find(m=>m[0]===id)[1],content;
switch(id){
case 'talentos':case 'empresas':case 'vagas':return recordsPage(registry[id]);
case 'cotas':return quotaPage();
case 'match':return matchPage();
case 'cursos':return recordsPage(registry.cursos);
case 'relatorios':return reportPage();
case 'acessibilidade':return settingsPage();
}}
function render(){const availableYears=years();if(!availableYears.includes(selectedYear))selectedYear=defaultHireYear;chart?.destroy();chart=null;let id=location.hash.slice(1);current=roleRoutes[role()].includes(id)?id:roleRoutes[role()][0];document.body.classList.remove('opened');let login=storage.get('saiu',false)||id==='login';document.body.classList.toggle('login',login);
document.querySelector('.workspace').inert=false;
if(login){loginPage();return}
$('#side').innerHTML='<div class="brand"><img class="brand-icon" src="assets/logo.svg#icone" alt=""><span class="brand-name">IncluJob</span></div><nav aria-label="Menu principal">'+(role()==='Gestor'?'<small>PRINCIPAL</small>':'')+''+nav(modules[0])+'<small>GESTÃO INCLUSIVA</small>'+modules.slice(1,8).map(nav).join('')+'</nav><div class="sidefoot">'+nav(modules[8])+'<a href="#login" id="exit" aria-label="Sair da conta">'+icon('logout')+'<span>Sair da conta</span></a></div>';
$('#top').innerHTML='<button type="button" id="toggle" aria-controls="side" aria-label="Alternar menu lateral">'+icon('menu')+'</button><span class="crumb">IncluJob <i>/</i> <b>'+modules.find(m=>m[0]===current)[1]+'</b></span><span class="demo">Dados demonstrativos</span><a class="profile" href="#login" aria-label="Acessar login demonstrativo"><span>'+esc(role()[0])+'</span><div><b>'+esc(role())+'</b><small>Perfil demonstrativo</small></div></a>';
$('#main').innerHTML=current==='dashboard'?dashboard():modulePage(current);$('#exit').onclick=()=>storage.set('saiu',true);const menuExpanded=()=>innerWidth<=800?document.body.classList.contains('opened'):!document.body.classList.contains('collapsed');
const syncMenu=()=>{const drawer=innerWidth<=800&&menuExpanded();document.querySelector('.workspace').inert=drawer;$('#toggle').setAttribute('aria-expanded',menuExpanded());};
syncMenu();
$('#toggle').onclick=()=>{document.body.classList.toggle(innerWidth<=800?'opened':'collapsed');syncMenu();if(innerWidth<=800&&menuExpanded())$('#side a').focus();};
$('#shade').onclick=()=>{document.body.classList.remove('opened');syncMenu();$('#toggle').focus();};
$('#side').onclick=e=>{if(document.body.classList.contains('opened')&&e.target.closest('a')?.hash===location.hash)$('#shade').click();};
if(current==='match')bindMatch();
if($('.hire-year'))$('.hire-year').onchange=e=>{selectedYear=Number(e.target.value);render();$('.hire-year').focus();};
if(registry[current]) bindRecords(registry[current]);
if(current==='dashboard'){$('#period').value=period;draw();$('#period').onchange=e=>{chart?.destroy();period=Number(e.target.value);draw()}}
if(current==='relatorios')bindReport();
if(current==='acessibilidade')bindSettings();
}
matchMedia('(max-width:800px)').addEventListener('change',()=>render());
document.querySelector('.skip').onclick=e=>{e.preventDefault();$('#main').focus();};
onhashchange=()=>{render();$('#main').focus();scrollTo(0,0)};onkeydown=e=>{if(e.key==='Escape'&&document.body.classList.contains('opened'))$('#shade').click()};prefs();render();

window.addEventListener('storage',event=>{
  if(['inclujob.perfil','inclujob.saiu'].includes(event.key)){render();return;}
  if(['inclujob.font','inclujob.contrast'].includes(event.key)){prefs();if(current==='acessibilidade')render();return;}
  if(event.key!=='inclujob.dados'||!event.newValue)return;
  data=JSON.parse(event.newValue);
  if(!document.querySelector('dialog[open]')) render();
  else document.querySelector('dialog').addEventListener('close',()=>{render();},{once:true});
});