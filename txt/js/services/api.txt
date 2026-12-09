import { CONFIG } from '../core/config.js';
const KEY = 'prumogo.auth';
export function encerrarSessao() {
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem('prumogo.demo');
  sessionStorage.removeItem('prumogo.environment');
}
export function obterSessao() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (typeof s?.accessToken === 'string' && s.accessToken && Date.parse(s.expiraEm) > Date.now()) return s;
  } catch { /* sessão inválida */ }
  encerrarSessao();
  return null;
}
export async function requisicao(caminho, { method = 'GET', body, autenticado = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (autenticado) {
    const sessao = obterSessao();
    if (!sessao) throw new Error('Sessão expirada. Entre novamente.');
    headers.Authorization = `Bearer ${sessao.accessToken}`;
  }
  let resposta;
  try {
    resposta = await fetch(CONFIG.apiBase + caminho, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit' });
  } catch {
    throw new Error('Não foi possível acessar a API. Confira o Visual Studio, o HTTPS e o CORS.');
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    if (autenticado && resposta.status === 401) encerrarSessao();
    const validacao = Object.values(dados?.errors || {}).flat().join(' ');
    const mensagem = resposta.status === 429 ? 'Muitas tentativas. Tente novamente em instantes.' : (dados?.mensagem || validacao || `Erro HTTP ${resposta.status}.`);
    throw new Error(mensagem);
  }
  return dados;
}
export async function login(email, senha) {
  encerrarSessao();
  const dados = await requisicao('/auth/login', { method: 'POST', body: { email: email.trim(), senha }, autenticado: false });
  if (typeof dados?.accessToken !== 'string' || !dados.accessToken || !(Date.parse(dados.expiraEm) > Date.now()) || !dados.usuario?.idUsuario) throw new Error('Resposta de autenticação inválida.');
  sessionStorage.setItem(KEY, JSON.stringify({ accessToken: dados.accessToken, expiraEm: dados.expiraEm }));
  try { return await usuarioAtual(); } catch (e) { encerrarSessao(); throw e; }
}
export function usuarioAtual() { return requisicao('/usuarios/me'); }
