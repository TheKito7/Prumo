
// =============================================
// PRUMOGO! - FOURBYTE
// Autenticação real
// =============================================

import { login } from '../services/api.js';

const form = document.querySelector('#login');

const msg = document.querySelector('#message');

const submit = form.querySelector('[type=submit]');

// =============================================
// MOSTRAR E OCULTAR SENHA
// =============================================

for (
    const btn of document.querySelectorAll('[data-toggle]')
) {

    btn.addEventListener('click', () => {

        const input = document.getElementById(
            btn.dataset.toggle
        );

        const show = input.type === 'password';

        input.type = show
            ? 'text'
            : 'password';

        btn.textContent = show
            ? 'Ocultar'
            : 'Mostrar';

        btn.setAttribute(
            'aria-pressed',
            String(show)
        );

    });

}

// =============================================
// REALIZAR LOGIN
// =============================================

form.addEventListener('submit', async e => {

    e.preventDefault();

    submit.disabled = true;

    msg.classList.remove('error');

    msg.textContent = 'Autenticando...';

    try {

        const email = document
            .querySelector('#email').value;

        const senha = document
            .querySelector('#senha').value;

        // Comunicação com a API C#

        await login(email, senha);

        // Redirecionar para o dashboard

        location.assign('dashboard.html');

    } catch (error) {

        msg.classList.add('error');

        msg.textContent = error.message;

    } finally {

        document.querySelector('#senha').value = '';

        submit.disabled = false;

    }

});
