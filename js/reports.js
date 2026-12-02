const reportFilter={city:'',company:'',status:''};
function reportData(){
  const {city,company,status}=reportFilter;
  const candidateStatus=candidateStates.includes(status),jobStatus=jobStates.includes(status),courseStatus=courseStates.includes(status);
  const quotaStatus=['Não aplicável','Em acompanhamento','Cota atingida'].includes(status);
  const companies=data.companies.filter(c=>(!company||c.id===company)&&(!quotaStatus||quota(c).status===status));
  const companyIds=new Set(companies.map(c=>c.id));
  const jobs=data.jobs.filter(j=>companyIds.has(j.company)&&(!city||j.city===city)&&(!jobStatus||j.status===status));
  const events=placements(data).filter(p=>companyIds.has(p.company));
  const talents=data.talents.filter(t=>(!city||city===t.city)&&(!candidateStatus||t.status===status)&&(!company||events.some(p=>p.talent===t.id)));
  const ids=new Set(talents.map(t=>t.id));
  const scoped=Boolean(city||company||candidateStatus);
  const courses=data.courses.filter(c=>(!courseStatus||c.status===status)&&(!scoped||data.enrollments.some(e=>e.course===c.id&&ids.has(e.talent))));
  const courseIds=new Set(courses.map(c=>c.id));
  const completed=new Set(data.enrollments.filter(e=>ids.has(e.talent)&&courseIds.has(e.course)&&e.status==='Concluído').map(e=>e.talent));
  const localCompanies=companies.filter(c=>!city||city===c.city),quotas=localCompanies.map(quota);
  const hired=talents.filter(t=>t.status==='Contratado'&&(!company||events.some(e=>e.hired&&e.talent===t.id)));
  const metrics=[['Candidatos',talents.length],['Empresas',localCompanies.length],['Postos em vagas abertas',jobs.filter(j=>j.status==='Aberta').reduce((n,j)=>n+j.quantity,0)],['Talentos com status Contratado',hired.length],['Empresas com cota atingida',quotas.filter(q=>q.rate&&!q.missing).length],['Empresas em acompanhamento',quotas.filter(q=>q.missing).length],['Cota não aplicável',quotas.filter(q=>!q.rate).length],['Cursos disponíveis',courses.filter(c=>c.status===courseStates[0]&&occupied(data,c.id)<c.seats).length],['Participantes capacitados',completed.size]];
  const monthly=Array(12).fill(0);
  if(!city&&!company&&!status)return {metrics,monthly:annualHires(selectedYear)};
  for(const p of events.filter(p=>p.hired&&ids.has(p.talent)&&(!jobStatus||jobs.some(j=>j.id===p.job)))){
    const d=new Date(p.hired);if(d.getFullYear()===selectedYear)monthly[d.getMonth()]++;
  }
  return {metrics,monthly};
}
function reportPage(){
  if(reportFilter.company&&!data.companies.some(c=>c.id===reportFilter.company))reportFilter.company='';
  const cities=[...new Set([...data.jobs,...data.talents,...data.companies].map(r=>r.city))].sort();
  const select=(key,label,options)=>'<label>'+label+'<select data-report="'+key+'"><option value="">Todos</option>'+options.map(([v,s])=>'<option value="'+esc(v)+'" '+(reportFilter[key]===v?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>';
  const statuses=[...candidateStates,...jobStates,...courseStates,'Cota atingida','Em acompanhamento','Não aplicável'];
  const {metrics,monthly}=reportData();
  const source=hireSeriesLabel(selectedYear,Object.values(reportFilter).some(Boolean));
  return '<h1>Relatórios</h1><section class="panel report"><p class="print-filters">IncluJob · Relatório demonstrativo</p><div class="filters">'+select('city','Município',cities.map(c=>[c,c]))+select('company','Empresa',data.companies.map(c=>[c.id,c.name]))+select('status','Situação',statuses.map(s=>[s,s]))+'</div><p class="sub">A situação filtra o tipo de cadastro correspondente. Município considera o endereço de cada cadastro. Cursos são vinculados ao município ou à empresa por seus participantes. Com filtros, a série mensal considera apenas contratações identificadas.</p><p class="print-filters">'+esc([reportFilter.city,companyName(reportFilter.company),reportFilter.status].filter(Boolean).join(' · ')||'Todos os registros')+'</p>'+table(['Indicador','Total'],metrics)+'<h2>Contratações mensais · '+selectedYear+'</h2><label>Ano <select class="hire-year">'+yearOptions()+'</select></label><p class="sub">'+source+'</p>'+table(['Mês','Contratações'],months.map((m,i)=>[m,monthly[i]]))+'<div class="actions"><button id="print-report">Imprimir relatório</button><button id="csv">Exportar CSV</button></div></section>';
}
function bindReport(){
  document.querySelectorAll('[data-report]').forEach(el=>el.onchange=()=>{reportFilter[el.dataset.report]=el.value;render();document.querySelector('[data-report="'+el.dataset.report+'"]').focus();});
  $('#print-report').onclick=()=>window.print();
  $('#csv').onclick=()=>{
    const {metrics,monthly}=reportData();
  const source=hireSeriesLabel(selectedYear,Object.values(reportFilter).some(Boolean));
    const rows=[['IncluJob','Relatório demonstrativo'],['Município',reportFilter.city||'Todos'],['Empresa',companyName(reportFilter.company)||'Todas'],['Situação',reportFilter.status||'Todas'],['Indicador','Total'],...metrics,[],['Fonte da série',source],['Mês de '+selectedYear,'Contratações'],...months.map((m,i)=>[m,monthly[i]])];
    const cell=v=>'"'+String(v).replace(/^([=+@\-\t\r])/,"'$1").replace(/"/g,'""')+'"';
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='inclujob-relatorio-'+selectedYear+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
