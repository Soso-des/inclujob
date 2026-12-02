function quota(company) {
  const {staff,pcd}=company;
  const rate=staff<100?0:staff<=200?2:staff<=500?3:staff<=1000?4:5;
  const target=Math.ceil(staff*rate/100);
  const missing=Math.max(0,target-pcd);
  return {rate,target,missing,percent:target?100*pcd/target:null,
    status:!rate?'Não aplicável':missing?'Em acompanhamento':'Cota atingida'};
}
function skillMap(text){
  const items=String(text||'').split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
  return new Map(items.map(s=>[normalized(s),s]));
}
function matchScore(t,j){
  const required=skillMap(j.skills),skills=skillMap(t.skills),matched=[],missing=[];
  for(const [key,label] of required)(skills.has(key)?matched:missing).push(label);
  const skillPoints=required.size?60*matched.length/required.size:60;
  const levels=education.map(normalized);
  const level=levels.indexOf(normalized(t.education)), minimum=levels.indexOf(normalized(j.education));
  const area=normalized(j.field||''),training=' '+normalized(t.training)+' ';
  const educationPoints=minimum>=0&&level>=minimum?(area?15:25):0;
  const trainingPoints=area&&training.includes(' '+area+' ')?10:0;
  const city=s=>normalized(s).replace(/\s*[,/-]\s*[a-z]{2}$/,'').trim();
  const same=city(t.city)===city(j.city);
  const geoPoints=j.mode==='Remoto'||same?15:0;
  return {matched,missing,skillPoints,educationPoints,trainingPoints,geoPoints,
    score:skillPoints+educationPoints+trainingPoints+geoPoints};
}
const numberPT=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:1});
function placements(state){return state.placements||[];}
function applyPlacement(state,jobId,talentId,action,counts,date=new Date()){
  const job=state.jobs.find(j=>j.id===jobId),talent=state.talents.find(t=>t.id===talentId);
  const company=state.companies.find(c=>c.id===job?.company);
  if(!company||!job||!talent)throw Error('Cadastro indisponível. Atualize a seleção.');
  const entries=placements(state),pair=entries.find(e=>e.job===jobId&&e.talent===talentId);
  if(talent.status==='Contratado'||entries.some(e=>e.talent===talentId&&e.hired))throw Error('Este candidato já foi contratado.');
  if(job.status==='Encerrada'||job.quantity<1)throw Error('Esta vaga está encerrada ou sem postos disponíveis.');
  if(action==='refer'&&pair)throw Error('Já existe encaminhamento para esta vaga.');
  if(action==='hire'&&!pair)throw Error('Encaminhe o candidato antes de registrar a contratação.');
  const stamp=date.toISOString();
  if(action==='refer'){
    state.placements=[...entries,{job:jobId,talent:talentId,company:company.id,referred:stamp}];
    talent.status='Encaminhado';return;
  }
  if(action!=='hire')throw Error('Operação desconhecida.');
  pair.hired=stamp;pair.counts=Boolean(counts)&&job.contract!=='Aprendizagem';
  company.staff++;if(pair.counts)company.pcd++;
  job.quantity--;if(!job.quantity)job.status='Encerrada';
  talent.status='Contratado';
}
function validateLinks(state,key,record,values){
  if(!record.id||key==='courses')return;
  const linked=placements(state).filter(p=>p[{jobs:'job',companies:'company',talents:'talent'}[key]]===record.id);
  if(!linked.length)return;
  if(!values)throw Error('O cadastro possui histórico de encaminhamento ou contratação e deve ser preservado.');
  if(key==='jobs'&&values.company!==record.company)throw Error('Uma vaga com encaminhamentos deve manter sua empresa.');
  if(key==='talents'&&values.status!==record.status&&!linked.some(p=>p.hired))throw Error('Registre a contratação pelo módulo Compatibilidade para atualizar a vaga e a empresa.');
  if(key==='talents'&&linked.some(p=>p.hired)&&values.status!=='Contratado')throw Error('Este candidato possui contratação registrada.');
}
function annualHires(year){
  const values=Number(year)===2025?[...data.hires]:Array(12).fill(0);
  for(const p of placements(data).filter(p=>p.hired)){
    const date=new Date(p.hired);
    if(date.getFullYear()===Number(year))values[date.getMonth()]++;
  }
  return values;
}
const defaultHireYear=2026;
function years(){return [...new Set([defaultHireYear,2025,...placements(data).filter(p=>p.hired).map(p=>new Date(p.hired).getFullYear())])].sort((a,b)=>b-a);}
let selectedJob='',selectedYear=defaultHireYear;
function hireSeriesLabel(year,filtered=false){
  return year===2025&&!filtered?'Histórico fictício e admissões datadas':'Admissões datadas da base demonstrativa';
}
function yearOptions(){return years().map(y=>'<option '+(y===selectedYear?'selected':'')+'>'+y+'</option>').join('');}
function quotaPage(){
  const rows=data.companies.map(c=>{
    const q=quota(c);
    return [esc(c.name),c.staff,q.rate?q.rate+'%':'—',q.rate?q.target:'—',c.pcd,q.rate?q.missing:'—',
      q.rate?'<progress aria-label="Cumprimento da cota" max="100" value="'+Math.min(100,q.percent)+'"></progress> '+numberPT(q.percent)+'%':'—',q.status];
  });
  const groups=['Cota atingida','Em acompanhamento','Não aplicável'].map(s=>[s,data.companies.filter(c=>quota(c).status===s).length]);
  const bars=groups.map(([s,n])=>'<div class="course"><div>'+s+'<b>'+n+'</b></div><progress aria-label="'+s+'" max="'+Math.max(1,data.companies.length)+'" value="'+n+'"></progress></div>').join('');
  return '<h1>Monitoramento de cotas</h1><p class="sub">Simulação acadêmica, sem caráter de fiscalização oficial. A estimativa aplica a faixa ao quadro informado e arredonda a exigência para cima. <a href="https://www.planalto.gov.br/ccivil_03/leis/l8213compilado.htm#art93">Consultar o art. 93 da Lei 8.213/1991</a></p>'+panel('Situação das empresas',bars)+panel('Acompanhamento por empresa',rows.length?table(['Empresa','Empregados','Faixa','Exigida','Preenchida','Faltante','Cumprimento','Situação'],rows):'<p class="empty">Nenhuma empresa cadastrada.</p>');
}
function matchPage(){
  const job=data.jobs.find(j=>j.id===selectedJob)||data.jobs[0];
  if(!job)return '<h1>Compatibilidade profissional</h1><p class="empty">Cadastre uma vaga para consultar os candidatos.</p>';
  selectedJob=job.id;
  const ranked=data.talents.map(t=>({t,r:matchScore(t,job)})).sort((a,b)=>b.r.score-a.r.score||a.t.name.localeCompare(b.t.name,'pt-BR')||a.t.id.localeCompare(b.t.id));
  const cards=ranked.map(({t,r})=>{
    const pair=placements(data).find(p=>p.job===job.id&&p.talent===t.id);
    const available=job.quantity>0&&job.status!=='Encerrada'&&t.status!=='Contratado';
    const action=available?'<button data-talent="'+esc(t.id)+'" data-step="'+(pair?'hire':'refer')+'">'+(pair?'Registrar contratação':'Encaminhar candidato')+'</button>':'';
    const fields=[['Formação',t.education+' · '+t.training],['Município',t.city],['Competências correspondentes',r.matched.join(', ')||'Nenhuma identificada'],['A desenvolver',r.missing.join(', ')||'Nenhuma competência pendente'],['Necessidades de acessibilidade',t.access],['Recursos físicos e adaptações',job.physical],['Tecnologias assistivas',job.assistive]];
    return '<article class="panel"><div class="panelhead"><h2>'+esc(t.name)+'</h2><b class="pill">'+numberPT(r.score)+'%</b></div><small>'+esc(pair?.hired?'Contratado para esta vaga':pair?'Encaminhado para esta vaga':t.status)+'</small><dl class="details">'+fields.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl><p class="sub">Competências: '+numberPT(r.skillPoints)+'/60 · Escolaridade e formação: '+(r.educationPoints+r.trainingPoints)+'/25 · Localidade: '+r.geoPoints+'/15.</p>'+action+'</article>';
  }).join('');
  return '<h1>Compatibilidade profissional</h1><section class="panel"><div class="filters"><label>Selecionar vaga<select id="match-job">'+data.jobs.map(j=>'<option value="'+esc(j.id)+'" '+(j===job?'selected':'')+'>'+esc(j.name+' · '+companyName(j.company))+'</option>').join('')+'</select></label></div><p>'+job.quantity+' posto(s) disponível(is) · '+esc(job.status)+'</p><details><summary>Como funciona a recomendação baseada em regras</summary><p>As competências pontuam proporcionalmente aos requisitos atendidos. Separe os termos por vírgula, ponto e vírgula ou linha. A escolaridade mínima vale 25 pontos. Quando a vaga especifica área de formação, são 15 pela escolaridade e 10 pela área citada na formação. O mesmo município ou o trabalho remoto soma 15 pontos. Todos os municípios participam da classificação. As informações de acessibilidade orientam a negociação de adaptações e ficam fora da pontuação.</p></details></section><p id="match-notice" role="status"></p><div class="ranking">'+(cards||'<p class="empty">Nenhum candidato cadastrado.</p>')+'</div><dialog id="hire-dialog" aria-labelledby="hire-title"></dialog>';
}
function bindMatch(){
  if(!$('#match-job'))return;
  $('#match-job').onchange=e=>{selectedJob=e.target.value;render();$('#match-job').focus();};
  $('.ranking').onclick=e=>{
    const btn=e.target.closest('[data-step]');if(!btn)return;
    const jobId=selectedJob,talentId=btn.dataset.talent,action=btn.dataset.step;
    const j=data.jobs.find(j=>j.id===jobId),t=data.talents.find(t=>t.id===talentId);
    const dialog=$('#hire-dialog');
    async function save(counts){
      function write(){
        const next=JSON.parse(localStorage.getItem('inclujob.dados'));
        applyPlacement(next,jobId,talentId,action,counts);
        localStorage.setItem('inclujob.dados',JSON.stringify(next));data=next;
      }
      try{
        if(navigator.locks)await navigator.locks.request('inclujob-registros',write);else write();
        if(action==='hire')selectedYear=new Date().getFullYear();
        if(dialog.open)dialog.close();
        render();$('#match-notice').textContent=action==='hire'?'Contratação registrada.':'Encaminhamento registrado.';
      }catch(err){(dialog.open?dialog.querySelector('[role=alert]'):$('#match-notice')).textContent=err.message;}
    }
    if(action==='refer'){save(false);return;}
    dialog.innerHTML='<h2 id="hire-title">Registrar contratação</h2><p>'+esc(t.name)+' · '+esc(j.name)+' · '+esc(companyName(j.company))+'</p><p>O registro ocupa um posto e acrescenta uma pessoa ao quadro da empresa.</p>'+(j.contract==='Aprendizagem'?'<p>Contrato de aprendizagem excluído da contagem de preenchimento da cota.</p>':'<label class="setting"><input type="checkbox" id="counts"> Contabilizar esta admissão como PcD ou reabilitado para a cota simulada</label>')+'<p role="alert"></p><footer><button class="secondary">Cancelar</button><button id="confirm-hire">Confirmar contratação</button></footer>';
    dialog.querySelector('.secondary').onclick=()=>dialog.close();$('#confirm-hire').onclick=()=>save(Boolean($('#counts')?.checked));dialog.showModal();
  };
}
