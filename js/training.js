const courseStates=['Inscrições abertas','Em andamento','Concluído','Cancelado'];
const outcomes=['Em curso','Concluído','Desistente'];
function withTraining(state){
  if(Array.isArray(state.enrollments))return state;
  const examples=[
    ['Informática básica','Informática, Planilhas'],['Atendimento ao cliente','Atendimento, Comunicação'],
    ['Administração','Organização, Administração'],['Almoxarifado','Inventário, Logística']
  ];
  const legacy=state.courses.map(([name,progress])=>({name,skills:name,progress}));
  state.courses=[...examples.map(([name,skills])=>({name,skills})),...legacy].map((c,i)=>({
    ...c,id:'curso-'+(i+1),description:'Oficinas práticas de '+c.name.toLowerCase()+' para o trabalho.',
    instructor:'Equipe de formação '+(i+1),hours:16+4*i,seats:15,start:'2026-12-07',end:'2026-12-21',
    access:'Materiais digitais acessíveis e legendas.',status:c.progress?'Em andamento':'Inscrições abertas'
  }));
  state.enrollments=[];return state;
}
if(!Array.isArray(data.enrollments)){withTraining(data);storage.set('dados',data);}
registry.cursos={
  key:'courses',noun:'curso',create:'Novo curso',title:'Capacitação profissional',
  columns:['name','instructor','hours','seats','status'],filters:['status','instructor'],
  fields:[['name','Nome do curso'],['description','Descrição','area'],['instructor','Instrutor'],
    ['hours','Carga horária (h)','integer'],['seats','Quantidade de vagas','integer'],['start','Data de início','date'],['end','Data de conclusão','date'],
    ['skills','Competências desenvolvidas'],['access','Recursos de acessibilidade','area'],['status','Status',courseStates]]
};
function occupied(state,id){return state.enrollments.filter(e=>e.course===id&&e.status!=='Desistente').length;}
function validateTraining(state,key,record,values){
  if(key==='courses'){
    const enrolled=state.enrollments.filter(e=>e.course===record.id);
    if(!values&&enrolled.length)throw Error('O curso possui matrículas. Preserve o histórico alterando o status do curso.');
    if(values&&(values.hours<1||values.seats<1||values.end<values.start))throw Error('Verifique a carga horária, as vagas e a ordem das datas.');
    if(values&&values.seats<occupied(state,record.id))throw Error('Há mais matrículas ativas que a nova quantidade de vagas.');
  }
  if(key==='talents'&&!values&&state.enrollments.some(e=>e.talent===record.id))throw Error('Este candidato possui matrícula vinculada.');
}
async function changeState(update){
  const write=()=>{
    const next=JSON.parse(localStorage.getItem('inclujob.dados'));
    update(next);localStorage.setItem('inclujob.dados',JSON.stringify(next));data=next;
  };
  if(navigator.locks)await navigator.locks.request('inclujob-registros',write);else write();
}
function classDialog(id){
  const dialog=$('#record-dialog'),course=data.courses.find(c=>c.id===id);
  const enrollments=data.enrollments.filter(e=>e.course===id);
  const candidates=data.talents.filter(t=>!enrollments.some(e=>e.talent===t.id));
  const allowEnroll=course.status===courseStates[0]&&occupied(data,id)<course.seats&&candidates.length;
  const form=allowEnroll?'<form id="enroll"><label>Candidato<select name="talent" required>'+candidates.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></label><button>Matricular</button></form>':'';
  const rows=enrollments.map(e=>{
    const t=data.talents.find(t=>t.id===e.talent);
    return '<form class="student" data-student="'+esc(e.talent)+'"><h3>'+esc(t.name)+'</h3><label>Frequência (%)<input name="attendance" type="number" required min="0" max="100" value="'+esc(e.attendance)+'"></label><label>Situação<select name="status">'+outcomes.map(s=>'<option '+(s===e.status?'selected':'')+'>'+s+'</option>').join('')+'</select></label><label><input name="sync" type="checkbox"> Incorporar competências ao concluir</label><button>Salvar acompanhamento</button></form>';
  }).join('');
  dialog.innerHTML='<h2 id="dialog-title">Turma · '+esc(course.name)+'</h2><p>'+occupied(data,id)+' de '+course.seats+' vagas ocupadas · '+esc(course.status)+'</p><p role="status" id="class-msg"></p>'+form+(rows||'<p class="empty">Nenhum candidato matriculado.</p>')+'<button type="button" class="secondary" id="close-class">Fechar</button>';
  $('#close-class').onclick=()=>{dialog.close();render();};
  if(!dialog.open)dialog.showModal();
  dialog.onsubmit=async e=>{
    e.preventDefault();const f=e.target,values=new FormData(f);
    try{
      await changeState(next=>{
        const c=next.courses.find(c=>c.id===id),tid=f.dataset.student||values.get('talent'),t=next.talents.find(t=>t.id===tid);
        if(!c||!t)throw Error('Cadastro removido em outra aba.');
        const entry=next.enrollments.find(e=>e.course===id&&e.talent===tid);
        if(f.id==='enroll'){
          if(entry||c.status!==courseStates[0]||occupied(next,id)>=c.seats)throw Error('Matrícula duplicada ou inscrições indisponíveis.');
          next.enrollments.push({course:id,talent:tid,attendance:0,status:'Em curso'});
        }else{
          if(!entry)throw Error('Matrícula indisponível.');
          const status=values.get('status');
          if(entry.status==='Desistente'&&status!=='Desistente'&&occupied(next,id)>=c.seats)throw Error('Turma sem vagas para reativar a matrícula.');
          if(values.has('sync')&&status!=='Concluído')throw Error('Selecione Concluído para incorporar as competências.');
          entry.attendance=Number(values.get('attendance'));entry.status=status;
          if(values.has('sync'))t.skills=[...skillMap(t.skills+', '+c.skills).values()].join(', ');
        }
      });
      classDialog(id);$('#class-msg').textContent='Registro salvo.';
    }catch(err){$('#class-msg').textContent=err.message;}
  };
}

