const roleRoutes={
  Gestor:['dashboard','talentos','empresas','vagas','match','cotas','cursos','relatorios','acessibilidade'],
  Candidato:['vagas','cursos','acessibilidade'],
  Empresa:['vagas','match','cotas','acessibilidade'],
  Instrutor:['cursos','acessibilidade'],
  Fiscal:['cotas','relatorios','acessibilidade']
};
function role(){const r=storage.get('perfil','Gestor');return Object.hasOwn(roleRoutes,r)?r:'Gestor';}
function canEdit(key){return role()==='Gestor'||role()==='Instrutor'&&key==='courses'||role()==='Empresa'&&key==='jobs';}
function loginPage(){
  $('#main').innerHTML='<section class="loginbox"><div class="brand"><img class="brand-icon" src="assets/logo.svg#icone" alt=""><span class="brand-name">IncluJob</span></div><h1>Acesso demonstrativo</h1><p>Painel de Monitoramento da Empregabilidade Inclusiva e Cotas</p><form id="login-form"><label>Perfil de acesso<select name="profile">'+Object.keys(roleRoutes).map(r=>'<option '+(r===role()?'selected':'')+'>'+r+'</option>').join('')+'</select></label><p>Autenticação e permissões simuladas para fins acadêmicos, sem segurança real de acesso.</p><button>Entrar no sistema</button></form></section>';
  $('#login-form').onsubmit=e=>{e.preventDefault();const r=new FormData(e.target).get('profile');storage.set('perfil',r);storage.set('saiu',false);location.hash=roleRoutes[r][0];render();};
}
function fontSize(){return Number(storage.get('font',storage.get('large',false)?120:100));}
function prefs(){
  document.documentElement.classList.toggle('contrast',storage.get('contrast',false));
  document.documentElement.style.fontSize=fontSize()+'%';
}
function settingsPage(){
  const size=fontSize();
  return '<h1>Acessibilidade e configurações</h1>'+panel('Preferências de leitura','<label class="setting"><input type="checkbox" id="contrast" '+(storage.get('contrast',false)?'checked':'')+'> Alto contraste</label><p>Tamanho da fonte · <output id="font-size">'+size+'%</output></p><div class="actions"><button id="smaller" '+(size<=85?'disabled':'')+'>Diminuir fonte</button><button id="larger" '+(size>=150?'disabled':'')+'>Aumentar fonte</button><button id="reset-pref">Restaurar preferências</button></div>')+(role()==='Gestor'?panel('Dados demonstrativos','<p>Substitui os cadastros, matrículas e contratações deste navegador pela base inicial.</p><button id="reset-data">Restaurar dados demonstrativos</button><dialog id="restore-dialog" aria-labelledby="restore-title"><h2 id="restore-title">Restaurar os dados iniciais?</h2><p>Os registros e as alterações locais serão substituídos.</p><footer><button id="cancel-reset" autofocus>Cancelar</button><button class="danger" id="confirm-reset">Sim, substituir os dados</button></footer></dialog>'):'')+'<p id="settings-msg" role="status"></p>';
}
function bindSettings(){
  function apply(id,msg){prefs();render();$(id).focus();$('#settings-msg').textContent=msg;}
  $('#contrast').onchange=e=>{storage.set('contrast',e.target.checked);apply('#contrast','Contraste atualizado.');};
  for(const [id,delta] of [['#smaller',-5],['#larger',5]])$(id).onclick=()=>{const size=Math.max(85,Math.min(150,fontSize()+delta));storage.set('font',size);apply(size===85?'#larger':size===150?'#smaller':id,'Fonte em '+size+'%.');};
  $('#reset-pref').onclick=()=>{storage.set('contrast',false);storage.set('large',false);storage.set('font',100);apply('#reset-pref','Preferências restauradas.');};
  if(!$('#reset-data'))return;
  $('#reset-data').onclick=()=>$('#restore-dialog').showModal();
  $('#cancel-reset').onclick=()=>$('#restore-dialog').close();
  $('#confirm-reset').onclick=async()=>{
    try{
      await changeState(next=>{for(const key of Object.keys(next))delete next[key];Object.assign(next,withTraining(upgrade(null)));});
      selectedYear=undefined;selectedJob='';for(const key of Object.keys(filterState))delete filterState[key];Object.assign(reportFilter,{city:'',company:'',status:''});
      $('#restore-dialog').close();apply('#reset-data','Dados demonstrativos restaurados.');
    }catch(err){$('#restore-dialog p').textContent='Não foi possível restaurar os dados. '+err.message;}
  };
}
