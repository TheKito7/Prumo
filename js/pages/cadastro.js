
// =============================================
// PRUMOGO! - FOURBYTE
// Cadastro real de usuários
// =============================================

import {
  cadastrarUsuario
} from '../services/api.js';

const form = document.querySelector('#cadastro');

const msg = document.querySelector('#message');

const submit = form.querySelector('[type=submit]');

const senha = document.querySelector('#senha');

const confirmarSenha = document.querySelector(
  '#confirmarSenha'
);

// =============================================
// MÁSCARA DE CPF
// =============================================

const cpf = document.querySelector('#cpf');

cpf.addEventListener('input', () => {

  let valor = cpf.value
      .replace(/\D/g, '')
      .slice(0, 11);

  valor = valor
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

  cpf.value = valor;

});

// =============================================
// MOSTRAR E OCULTAR SENHAS
// =============================================

document.querySelectorAll('[data-toggle]')
  .forEach(btn => {

      btn.addEventListener('click', () => {

          const input = document.getElementById(
              btn.dataset.toggle
          );

          const mostrar = input.type === 'password';

          input.type = mostrar
              ? 'text'
              : 'password';

          btn.textContent = mostrar
              ? 'Ocultar'
              : 'Mostrar';

          btn.setAttribute(
              'aria-pressed',
              String(mostrar)
          );

      });

  });

// =============================================
// INDICADOR DE REQUISITOS DA SENHA
// =============================================

function atualizarRequisitos() {

  const valor = senha.value;

  const requisitos = [

      {
          id: 'req-length',
          valido: valor.length >= 12
      },

      {
          id: 'req-match',
          valido:
              valor.length > 0 &&
              valor === confirmarSenha.value
      }

  ];

  requisitos.forEach(item => {

      const el = document.getElementById(item.id);

      el.style.color = item.valido
          ? '#16A34A'
          : '#64748B';

      el.textContent =

          (item.valido ? '✓ ' : '○ ') +

          el.dataset.label;

  });

}

senha.addEventListener(
  'input',
  atualizarRequisitos
);

confirmarSenha.addEventListener(
  'input',
  atualizarRequisitos
);

// =============================================
// REALIZAR CADASTRO
// =============================================

form.addEventListener('submit', async event => {

  event.preventDefault();

  msg.classList.remove('error');

  msg.textContent = '';

  // Conferir senha

  if (senha.value !== confirmarSenha.value) {

      msg.classList.add('error');

      msg.textContent = 'As senhas não coincidem.';

      return;

  }

  if (
      senha.value.length < 12 ||
      senha.value.length > 128
  ) {

      msg.classList.add('error');

      msg.textContent =
          'A senha deve ter entre 12 e 128 caracteres.';

      return;

  }

  // Preparar os dados

  const usuario = {

      nome: document
          .querySelector('#nome').value,

      email: document
          .querySelector('#email').value,

      cpf: cpf.value.replace(/\D/g, ''),

      telefone: document
          .querySelector('#telefone').value.trim(),

      senha: senha.value,

      confirmarSenha: confirmarSenha.value

  };

  submit.disabled = true;

  msg.textContent = 'Realizando cadastro...';

  let cadastrado = false;

  try {

      // Enviar para o backend C#

      const resposta =
          await cadastrarUsuario(usuario);

      if (!resposta?.usuario?.idUsuario) {

          throw new Error(
              'Resposta de cadastro inválida.'
          );

      }

      cadastrado = true;

      // Exibir confirmação

      form.reset();

      form.hidden = true;

      const sucesso = document.querySelector(
          '#cadastro-sucesso'
      );

      sucesso.hidden = false;

      sucesso.querySelector('#email-cadastrado')
          .textContent = resposta.usuario.email;

  } catch (erro) {

      msg.classList.add('error');

      msg.textContent = erro.message;

  } finally {

      senha.value = '';

      confirmarSenha.value = '';

      atualizarRequisitos();

      if (!cadastrado) {

          submit.disabled = false;

      }

  }

});
