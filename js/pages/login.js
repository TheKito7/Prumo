import { loginDemo } from '../services/api.js';
const form = document.querySelector('#login');
const msg = document.querySelector('#message');
for (const btn of document.querySelectorAll('[data-toggle]')) {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.toggle);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Ocultar' : 'Mostrar';
    btn.setAttribute('aria-pressed', String(show));
  });
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const demo = await loginDemo(form.querySelector('#email').value, form.querySelector('#senha').value);
    sessionStorage.setItem('prumogo.demo', JSON.stringify(demo));
    form.querySelector('#senha').value = '';
    location.assign('dashboard.html');
  } catch (error) {
    msg.classList.add('error'); msg.textContent = error.message;
  }
});
