import { CONFIG } from '../core/config.js';
// Contrato inicial. O modo demo não realiza chamadas de rede.
export async function loginDemo(email, senha) {
  if (CONFIG.modo !== 'demo') throw new Error('API real ainda não configurada.');
  if (email.trim().toLowerCase() !== 'demo@prumogo.test' || senha !== 'Prumo@123') {
    throw new Error('Use o e-mail e a senha fictícios indicados na tela.');
  }
  // Apenas marcador de navegação; nunca utilizar como autorização real.
  return { modo: 'demo', nome: 'Profissional de teste' };
}
