const seed = {
  jobs:[['Assistente administrativo','Agrovale','Juazeiro, BA','Presencial','Organização'],['Auxiliar de logística','ValeLog','Petrolina, PE','Presencial','Logística'],['Atendente de suporte','Conecta Vale','Petrolina, PE','Híbrido','Atendimento'],['Analista de qualidade','Frutos do Vale','Juazeiro, BA','Presencial','Qualidade']],
  talents:[['Ana Lima','Organização'],['Rafael Souza','Logística'],['Beatriz Costa','Atendimento'],['Pedro Alves','Qualidade']],
  courses:[['Inclusão digital',75],['Preparação para entrevistas',60],['Comunicação profissional',40]],
  hires:[8,12,10,18,15,23,19,26,24,32,28,36],
  quotas:[['Agrovale',12,10],['ValeLog',6,8],['Conecta Vale',10,10],['Frutos do Vale',4,4]]
};
const storage = {get(key,fallback){try{return JSON.parse(localStorage.getItem('inclujob.'+key)) ?? fallback}catch{return fallback}},set(key,value){try{localStorage.setItem('inclujob.'+key,JSON.stringify(value))}catch{}}};
const towns = ['Petrolina, PE', 'Juazeiro, BA', 'Lagoa Grande, PE', 'Casa Nova, BA'];
const candidateStates = ['Disponível', 'Encaminhado', 'Contratado'];
const jobStates = ['Aberta', 'Em seleção', 'Encerrada'];
const education = ['Ensino fundamental', 'Ensino médio', 'Ensino técnico', 'Ensino superior', 'Pós-graduação'];
const additionalCompanies = ['Oficina Mandacaru Demo', 'Rede Ribeirinha Demo'];
const extraRoles = [
  ['Auxiliar de produção','Produção'], ['Assistente comercial','Vendas'],
  ['Técnico de informática','Informática'], ['Auxiliar de estoque','Inventário'],
  ['Agente de atendimento','Atendimento'], ['Assistente financeiro','Planilhas'],
  ['Auxiliar de expedição','Logística'], ['Assistente de compras','Negociação']
];
function upgrade(previous) {
  const legacy = previous || seed;
  const cities = new Map(legacy.jobs.map(j => [j[1], j[2]]));
  const quotas = new Map(legacy.quotas.map(([name,pcd,target]) => [name,{pcd,target}]));
  const names = [...new Set([...quotas.keys(), ...cities.keys(), ...additionalCompanies])];
  const companies = names.map((name,i) => ({
    id:'empresa-'+(i+1), name, city:cities.get(name) || towns[(i+2)%4],
    sector:['Agroindústria','Logística','Tecnologia','Fruticultura','Manutenção','Comércio'][i%6],
    contact:'Equipe de RH '+(i+1), email:'rh'+(i+1)+'@example.invalid',
    staff:(quotas.get(name)?.target || 5)*50, pcd:quotas.get(name)?.pcd ?? (i+1)
  }));
  const openings = [...legacy.jobs,...extraRoles.map(([title,skill],i) => {
    const company=companies[(i+4)%companies.length];
    return [title,company.name,company.city,i%3?'Presencial':'Híbrido',skill];
  })];
  const jobs = openings.map(([name,company,city,mode,skills],i) => ({
    id:'vaga-'+(i+1), name, company:companies.find(c=>c.name===company).id, city, mode, skills,
    description:'Apoiar a equipe de '+company+' em atividades de '+skills.toLocaleLowerCase('pt-BR')+'.',
    education:education[1+i%3], quantity:1+i%3, salary:'', contract:i%5?'CLT':'Aprendizagem',
    physical:i%2?'Entrada sem degraus e banheiro acessível.':'Adaptações a negociar antes da admissão.',
    assistive:i%3?'Leitor de tela disponível.':'Tecnologias assistivas a negociar.',
    status:i<9?'Aberta':jobStates[1+i%2]
  }));
  const extraNames=['Lia do Vale','Bento Luz','Iara Serra','Caio Prado','Nina Brito','Davi Melo','Eva Sá','Hugo Reis','Lara Freire','Noé Silva','Mila Dias'];
  const profiles=[...legacy.talents,...extraNames.map((name,i)=>[name,jobs[(i+4)%jobs.length].skills])];
  const talents=profiles.map(([name,skills],i)=>({
    id:'talento-'+(i+1),name,skills,email:'talento'+(i+1)+'@example.invalid',phone:'(00) 90000-'+String(i+1).padStart(4,'0'),
    city:towns[i%4],education:education[1+i%3],training:'Curso de '+skills,
    experience:i%2?'Experiência em atividades de '+skills.toLocaleLowerCase('pt-BR')+'.':'Em busca do primeiro emprego.',
    role:jobs.find(j=>j.skills===skills)?.name || 'Assistente', access:i%2?'Materiais digitais acessíveis.':'A combinar na entrevista.',
    status:candidateStates[i%3]
  }));
  return {version:2,companies,jobs,talents,courses:legacy.courses,hires:legacy.hires};
}
const stored=storage.get('dados',null);
let data=stored?.version===2?stored:upgrade(stored);
if(stored?.version!==2) storage.set('dados',data);
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function normalized(value){return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');}
function companyName(id){return data.companies.find(c=>c.id===id)?.name || '';}
