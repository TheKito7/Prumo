const form = document.querySelector('#cadastro');
const senha = document.querySelector('#senha');
const confirmacao = document.querySelector('#confirmacao');
const msg = document.querySelector('#message');
const rules = {length:s=>s.length>=8,upper:s=>/\p{Lu}/u.test(s),lower:s=>/\p{Ll}/u.test(s),digit:s=>/\d/.test(s),special:s=>/[^\p{L}\p{N}\s]/u.test(s)};
function toggleSection(id, visible) {
  const section = document.getElementById(id); section.hidden = !visible; section.disabled = !visible;
}
function updateFields() {
  const tipo = form.querySelector('[name=tipo]:checked').value;
  toggleSection('empresa',tipo==='EMPRESA');
  toggleSection('profissional',tipo==='AUTONOMO');
  toggleSection('convite',tipo==='COLABORADOR');
  toggleSection('registro',tipo==='AUTONOMO' && Boolean(document.querySelector('#conselho').value));
}
function validatePassword() {
  for (const li of document.querySelectorAll('[data-rule]')) li.classList.toggle('valid',rules[li.dataset.rule](senha.value));
  senha.setCustomValidity(Object.values(rules).every(fn=>fn(senha.value))?'':'Atenda a todos os requisitos da senha de teste.');
  confirmacao.setCustomValidity(confirmacao.value===senha.value?'':'As senhas não coincidem.');
}
form.addEventListener('change',updateFields);
senha.addEventListener('input',validatePassword); confirmacao.addEventListener('input',validatePassword);
for(const btn of document.querySelectorAll('[data-toggle]')) btn.addEventListener('click',()=>{
  const input=document.getElementById(btn.dataset.toggle); const show=input.type==='password'; input.type=show?'text':'password'; btn.textContent=show?'Ocultar':'Mostrar'; btn.setAttribute('aria-pressed',String(show));
});
form.addEventListener('submit',e=>{
  e.preventDefault(); validatePassword(); if(!form.reportValidity())return;
  form.reset(); updateFields(); validatePassword();
  msg.textContent='Cadastro simulado com sucesso. Nenhuma conta foi criada e nenhum dado foi armazenado. Utilize a conta de teste para entrar.';
  document.querySelector('#continue').hidden=false;
});
updateFields();
