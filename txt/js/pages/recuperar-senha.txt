document.querySelector('#recuperar').addEventListener('submit',e=>{
  e.preventDefault(); e.currentTarget.reset();
  document.querySelector('#message').textContent='Solicitação simulada. Nenhum e-mail foi enviado.';
});
