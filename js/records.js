const registry = {
  talentos: {
    key:'talents', noun:'candidato', create:'Novo candidato', title:'Banco de talentos',
    columns:['name','role','city','status'], filters:['city','status'],
    fields:[
      ['name','Nome completo'],['email','E-mail','email'],['phone','Telefone','tel'],['city','Município'],
      ['education','Escolaridade',education],['training','Formação profissional'],['skills','Competências profissionais'],
      ['experience','Experiência profissional','area'],['role','Cargo pretendido'],['access','Necessidades de acessibilidade','area'],
      ['status','Status',candidateStates]
    ]
  },
  empresas: {
    key:'companies', noun:'empresa', create:'Nova empresa', title:'Empresas parceiras',
    columns:['name','sector','city','staff','pcd'], filters:['city','sector'],
    fields:[
      ['name','Nome da empresa'],['sector','Segmento de atuação'],['city','Município'],['contact','Responsável pelo RH'],
      ['email','E-mail de contato','email'],['staff','Total de funcionários','integer'],['pcd','Funcionários PcD ou reabilitados','integer']
    ]
  },
  vagas: {
    key:'jobs', noun:'vaga', create:'Nova vaga', title:'Vagas inclusivas',
    columns:['name','company','city','quantity','status'], filters:['company','status','city'],
    fields:[
      ['name','Título da vaga'],['company','Empresa responsável','relation'],['city','Município'],
      ['description','Descrição da função','area'],['education','Escolaridade exigida',education],['skills','Competências exigidas'],['field','Área de formação exigida (opcional)'],
      ['quantity','Quantidade de vagas','integer'],['salary','Salário mensal (opcional)','money'],
      ['contract','Tipo de contratação',['CLT','Aprendizagem','Estágio','Temporário','Outro']],
      ['mode','Modalidade',['Presencial','Híbrido','Remoto']],['physical','Recursos de acessibilidade física','area'],
      ['assistive','Tecnologias assistivas disponíveis','area'],['status','Status da vaga',jobStates]
    ]
  }
};
const filterState = {};
function formatted(record,key){
  if((key==='start'||key==='end')&&record[key])return record[key].split('-').reverse().join('/');
  if(key==='company') return companyName(record.company);
  if(key==='salary') return record.salary===''?'Não informado':Number(record.salary).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  return String(record[key]??'');
}
function fieldLabel(config,key){return config.fields.find(f=>f[0]===key)[1];}
function recordsPage(config){
  const state=filterState[config.key] ||= {};
  const filters=config.filters.map(key=>{
    const values=[...new Set(data[config.key].map(r=>r[key]))].sort((a,b)=>formatted({[key]:a},key).localeCompare(formatted({[key]:b},key),'pt-BR'));
    if(!values.includes(state[key])) state[key]='';
    return '<label>'+fieldLabel(config,key)+'<select data-filter="'+key+'"><option value="">Todos</option>'+values.map(v=>'<option value="'+esc(v)+'" '+(v===state[key]?'selected':'')+'>'+esc(formatted({[key]:v},key))+'</option>').join('')+'</select></label>';
  }).join('');
  return '<div class="records-heading"><h1>'+config.title+'</h1>'+(canEdit(config.key)?'<button id="new-record">'+config.create+'</button>':'')+'</div><section class="panel"><div class="filters"><label>Pesquisar<input type="search" id="query" placeholder="Pesquisar nos cadastros" value="'+esc(state.query)+'"></label>'+filters+'</div><p id="notice" role="status"></p><div id="records-list"></div></section><dialog id="record-dialog" aria-labelledby="dialog-title"></dialog>';
}
function removeCompanyLinks(state,companyId){
  const jobIds=new Set(state.jobs.filter(job=>job.company===companyId).map(job=>job.id));
  const affected=new Set();
  const remaining=placements(state).filter(entry=>{
    if(entry.company!==companyId&&!jobIds.has(entry.job))return true;
    affected.add(entry.talent);
    return false;
  });
  const statuses=new Map();
  for(const entry of remaining){
    if(entry.hired)statuses.set(entry.talent,'Contratado');
    else if(!statuses.has(entry.talent))statuses.set(entry.talent,'Encaminhado');
  }
  state.jobs=state.jobs.filter(job=>!jobIds.has(job.id));
  state.placements=remaining;
  state.talents=state.talents.map(talent=>affected.has(talent.id)
    ? {...talent,status:statuses.get(talent.id)||'Disponível'}
    : talent);
}
function bindRecords(config){
  const state=filterState[config.key], list=$('#records-list'), dialog=$('#record-dialog');
  function refresh(){
    const rows=data[config.key].filter(r=>config.filters.every(k=>!state[k]||state[k]===r[k]) && config.fields.some(([k])=>normalized(formatted(r,k)).includes(normalized(state.query||''))));
    list.innerHTML=rows.length?table([...config.columns.map(k=>fieldLabel(config,k)),'Ações'],rows.map(r=>[
      ...config.columns.map(k=>k==='status'?'<span class="pill">'+esc(r[k])+'</span>':esc(formatted(r,k))),
      '<div class="actions">'+[['view','Ver'],...(canEdit(config.key)?[...(config.key==='courses'?[['class','Turma']]:[]),['edit','Editar'],['delete','Excluir']]:[])].map(([a,label])=>'<button data-action="'+a+'" data-id="'+esc(r.id)+'" aria-label="'+label+' '+esc(r.name)+'">'+label+'</button>').join('')+'</div>'
    ])):'<p class="empty">Nenhum cadastro encontrado.</p>';
  }
  $('#query').oninput=e=>{state.query=e.target.value;refresh();};
  document.querySelectorAll('[data-filter]').forEach(el=>el.onchange=()=>{state[el.dataset.filter]=el.value;refresh();});
  if($('#new-record'))$('#new-record').onclick=()=>open('new');
  list.onclick=e=>{const btn=e.target.closest('[data-action]');if(btn?.dataset.action==='class'){classDialog(btn.dataset.id);return;}if(btn) open(btn.dataset.action,data[config.key].find(r=>r.id===btn.dataset.id));};
  function open(action,record={}){
    dialog.onsubmit=null;
    const deletingCompany=action==='delete'&&config.key==='companies';
    const close='<button type="button" class="secondary" data-close>'+(deletingCompany?'Cancelar':'Fechar')+'</button>';
    let body,title;
    if(action==='view'){
      title=record.name;
      body='<dl class="details">'+config.fields.map(([k,label])=>'<div><dt>'+label+'</dt><dd>'+esc(formatted(record,k))+'</dd></div>').join('')+'</dl>'+close;
    }else if(action==='delete'){
      title='Excluir '+config.noun+'?';
      const message=deletingCompany
        ? 'Deseja realmente excluir a empresa '+esc(record.name)+'? Todas as vagas e registros vinculados a esta empresa também serão excluídos. Esta ação não poderá ser desfeita.'
        : 'Confirma a exclusão de <strong>'+esc(record.name)+'</strong>?';
      body='<p>'+message+'</p><footer>'+close+'<button id="remove" class="danger">Confirmar exclusão</button></footer>';
    }else{
      title=action==='new'?config.create:'Editar '+config.noun;
      if(config.key==='jobs'&&!data.companies.length){
        body='<p>Cadastre uma empresa parceira para vincular a vaga.</p>'+close;
      }else{
        body='<form><div class="form-grid">'+config.fields.map(field=>inputField(field,record)).join('')+'</div><footer>'+close+'<button type="submit">Salvar cadastro</button></footer></form>';
      }
    }
    dialog.innerHTML='<h2 id="dialog-title">'+esc(title)+'</h2><p role="alert" class="form-error"></p>'+body;
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.showModal();
    const form=dialog.querySelector('form');
    if(form){
      form.oninput=e=>{e.target.setCustomValidity('');};
      form.onsubmit=async e=>{
        e.preventDefault();
        const values={};
        for(const [k,,type] of config.fields){
          const el=form.elements.namedItem(k),v=el.value.trim();
          if(el.required&&!v){el.setCustomValidity('Preencha este campo.');el.reportValidity();return;}
          if(k==='skills'&&!skillMap(v).size){el.setCustomValidity('Informe pelo menos uma competência.');el.reportValidity();return;}
          if(type==='tel'&&!/^\d{10,11}$/.test(v.replace(/[ ()+.-]/g,''))){el.setCustomValidity('Informe o DDD e o telefone com 10 ou 11 dígitos.');el.reportValidity();return;}
          values[k]=type==='integer'||(type==='money'&&v!=='')?Number(v):v;
        }
        if(values.pcd>values.staff){form.elements.pcd.setCustomValidity('A quantidade deve ser menor ou igual ao total de funcionários.');form.elements.pcd.reportValidity();form.elements.pcd.setCustomValidity('');return;}
        await commit(values);
      };
    }
    if(action==='delete') dialog.querySelector('#remove').onclick=()=>commit(null);
    async function commit(values){
      const mutate=()=>{
        const latest=JSON.parse(localStorage.getItem('inclujob.dados')) || data;
        const rows=latest[config.key], idx=rows.findIndex(r=>r.id===record.id);
        if(action!=='new'&&JSON.stringify(rows[idx])!==JSON.stringify(record)) throw Error('Este cadastro mudou em outra aba. Feche e reabra a tela.');
        if(config.key==='jobs'&&values&&!latest.companies.some(c=>c.id===values.company)) throw Error('Selecione uma empresa cadastrada.');
        validateTraining(latest,config.key,record,values);
        if(!deletingCompany)validateLinks(latest,config.key,record,values);
        if(config.key==='jobs'&&values&&values.quantity===0&&values.status!=='Encerrada')throw Error('Informe postos disponíveis para reabrir a vaga.');
        const updated=[...rows];
        if(!values) updated.splice(idx,1);
        else if(action==='new') updated.unshift({...values,id:crypto.randomUUID()});
        else updated[idx]={...record,...values};
        const next={...latest,[config.key]:updated};
        if(deletingCompany)removeCompanyLinks(next,record.id);
        localStorage.setItem('inclujob.dados',JSON.stringify(next));
        data=next;
      };
      try{
        if(navigator.locks) await navigator.locks.request('inclujob-registros',mutate); else mutate();
      }catch(error){dialog.querySelector('.form-error').textContent=error instanceof DOMException?'Não foi possível salvar no armazenamento deste navegador.':error.message;return;}
      dialog.close();render();
      $('#notice').textContent=deletingCompany?'Empresa e registros vinculados excluídos com sucesso.':values?'Cadastro salvo com sucesso.':'Cadastro excluído com sucesso.';
      $('#new-record').focus();
    }
  }
  refresh();
}
function inputField([key,label,type],record){
  const value=record[key]??'', required=type==='money'||key==='field'?'':' required';
  const attrs=' name="'+key+'"'+required;
  let control;
  if(Array.isArray(type)||type==='relation'){
    const options=type==='relation'?data.companies.map(c=>[c.id,c.name]):type.map(v=>[v,v]);
    control='<select'+attrs+'><option value="">Selecione</option>'+options.map(([id,label])=>'<option value="'+esc(id)+'" '+(id===value?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';
  }else if(type==='area') control='<textarea'+attrs+' rows="2">'+esc(value)+'</textarea>';
  else{
    const numeric=type==='integer'||type==='money';
    control='<input'+attrs+' type="'+(numeric?'number':type||'text')+'" '+(numeric?'min="'+(key==='quantity'&&record.quantity!==0?1:0)+'" step="'+(type==='money'?'0.01':'1')+'" max="9007199254740991"':'')+' value="'+esc(value)+'">';
  }
  const hint=['physical','assistive'].includes(key)?'<small>Informe os recursos, a indisponibilidade ou as adaptações a negociar.</small>':'';
  return '<label>'+label+control+hint+'</label>';
}

