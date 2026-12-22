"""PrumoGo! / FourByte - testes de API locais (Python 3.8+; sem dependências)."""
import csv
import getpass
import json
import ssl
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPSHandler, HTTPRedirectHandler

class SemRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def main():
    base = input("URL local da API [https://localhost:7296]: ").strip().rstrip("/") or "https://localhost:7296"
    parsed = urlsplit(base)
    if (parsed.scheme not in ("http", "https") or parsed.hostname not in ("localhost", "127.0.0.1", "::1")
            or parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment):
        raise SystemExit("Use somente a origem da API local, sem /api/v1.")
    ambiente = str(uuid.UUID(input("ID do ambiente empresarial de TESTE: ").strip()))
    if input("Confirma criar e editar uma estrutura fictícia neste ambiente? [s/N] ").strip().lower() != "s":
        raise SystemExit("Cancelado, sem alterações.")
    ctx = ssl.create_default_context()
    if parsed.scheme == "https" and input("Aceitar certificado de desenvolvimento local não confiável? [s/N] ").lower() == "s":
        ctx = ssl._create_unverified_context()  # Somente loopback; nunca usar em produção.
    opener = build_opener(HTTPSHandler(context=ctx), SemRedirect())
    token = None
    resultados = []
    run = datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
    arquivo = Path("resultado_backend_" + run + ".csv")
    rota = "/api/v1/ambientes/" + ambiente + "/estruturas"

    def req(method, path, body=None, auth=True):
        headers = {"Accept": "application/json"}
        if body is not None:
            headers["Content-Type"] = "application/json"
        if auth and token:
            headers["Authorization"] = "Bearer " + token
        request = Request(base + path, data=None if body is None else json.dumps(body).encode("utf-8"),
                          headers=headers, method=method)
        inicio = time.perf_counter()
        try:
            with opener.open(request, timeout=20) as response:
                status, dados = response.status, response.read()
        except HTTPError as e:
            status, dados = e.code, e.read()
        except (URLError, TimeoutError, OSError):
            status, dados = 0, b""
        ms = round((time.perf_counter() - inicio) * 1000, 2)
        try:
            dados = json.loads(dados)
        except (ValueError, UnicodeError):
            dados = None
        return status, dados, ms

    def log(nome, esperado, observado, ok, tempo=""):
        situacao = "PENDENTE" if ok is None else "PASSOU" if ok else "FALHOU"
        resultados.append([nome, esperado, observado, situacao, tempo])
        print(f"{situacao:8} | {nome} | esperado: {esperado} | obtido: {observado} | {tempo} ms")
        return ok

    def testar(nome, method, path, esperado, body=None, auth=True, verificar=None):
        status, dados, ms = req(method, path, body, auth)
        ok = status == esperado
        if ok and verificar:
            try:
                ok = bool(verificar(dados))
            except (TypeError, KeyError, ValueError, AttributeError):
                ok = False
        log(nome, esperado, status if ok or status != esperado else f"{status} - conteúdo divergente", ok, ms)
        return ok, dados

    def localizar(dados, id_):
        return next((r for r in dados if str(r.get("idEstrutura", "")).lower() == id_.lower()), None)

    def lista_valida(dados):
        return isinstance(dados, list) and all(isinstance(r, dict) for r in dados)

    try:
        # Caixa-preta: acesso não autenticado.
        testar("01 - GET sem autenticação", "GET", rota, 401, auth=False)

        email = input("E-mail do proprietário/administrador de teste: ").strip()
        senha = getpass.getpass("Senha (não será exibida nem gravada): ")
        status, login, ms = req("POST", "/api/v1/auth/login", {"email": email, "senha": senha}, False)
        del senha
        token = login.get("accessToken") if isinstance(login, dict) else None
        log("02 - Login válido", 200, status, status == 200 and bool(token), ms)
        if status != 200 or not token:
            print("Login indisponível. Confira API, certificado e credenciais.")
            return
        login = None
        ok, cats = testar("03 - GET catálogos", "GET", rota + "/catalogos", 200,
                         verificar=lambda d: bool(d["tiposEstrutura"]) and d["podeCadastrar"] is True)
        if not ok:
            print("Escolha uma conta administrativa com permissão de cadastro.")
            return
        ok, antes = testar("04 - GET estruturas", "GET", rota, 200, verificar=lista_valida)
        if not ok:
            return
        tipo = cats["tiposEstrutura"][0]["id"]
        corpo = {"nome": "TESTE BACKEND " + run, "idTipoEstrutura": tipo, "status": "ATIVO",
                 "finalidade": "Teste automatizado SENAI", "areaConstruida": 100.00, "versao": 0}

        # Negativos: as validações não podem inserir registros.
        testar("05 - POST sem nome", "POST", rota, 400, dict(corpo, nome=""))
        testar("06 - POST status inválido", "POST", rota, 400, dict(corpo, status="STATUS_INVALIDO"))
        testar("07 - POST tipo inexistente", "POST", rota, 400, dict(corpo, idTipoEstrutura=4294967295))
        testar("08 - POST área negativa", "POST", rota, 400, dict(corpo, areaConstruida=-1))
        testar("09 - GET confirma ausência de inserção inválida", "GET", rota, 200,
               verificar=lambda d: lista_valida(d) and not any(r.get("nome") == corpo["nome"] for r in d))

        ok, criado = testar("10 - POST estrutura válida", "POST", rota, 201, corpo,
                             verificar=lambda d: bool(d["idEstrutura"]) and bool(d["codigo"]) and d["versao"] == 1)
        if not ok:
            print("Cadastro não confirmado; confira a listagem antes de executar novamente.")
            return
        try:
            id_ = str(uuid.UUID(str(criado["idEstrutura"])))
        except (ValueError, TypeError):
            log("Identificador criado", "GUID válido", "GUID inválido", False)
            return
        codigo = criado["codigo"]
        print("Estrutura fictícia criada:", id_, "|", codigo)

        ok, lista = testar("11 - GET após POST (persistência)", "GET", rota, 200,
            verificar=lambda d: (lista_valida(d) and (r := localizar(d, id_)) is not None
                                 and r["nome"] == corpo["nome"] and r["codigo"] == codigo and r["versao"] == 1))
        if not ok:
            return
        corpo_editado = dict(corpo, nome=corpo["nome"] + " - EDITADO", versao=criado["versao"])
        ok, _ = testar("12 - PUT com versão atual", "PUT", rota + "/" + id_, 200, corpo_editado)
        if ok:
            testar("13 - GET após PUT (persistência e código)", "GET", rota, 200,
                verificar=lambda d: (lista_valida(d) and (r := localizar(d, id_)) is not None
                                     and r["nome"] == corpo_editado["nome"] and r["codigo"] == codigo
                                     and r["versao"] == criado["versao"] + 1))
            testar("14 - PUT com versão desatualizada", "PUT", rota + "/" + id_, 409,
                   dict(corpo_editado, nome="NÃO DEVE SER GRAVADO"))
            testar("15 - GET confirma integridade após conflito", "GET", rota, 200,
                verificar=lambda d: (lista_valida(d) and (r := localizar(d, id_)) is not None
                                     and r["nome"] == corpo_editado["nome"]
                                     and r["versao"] == criado["versao"] + 1))
        else:
            log("13 a 15 - persistência e conflito", "PUT válido", "Dependência falhou", None)

        testar("16 - GET ambiente inexistente", "GET",
               "/api/v1/ambientes/" + str(uuid.uuid4()) + "/estruturas", 403)

        # Desempenho: leitura apenas, 20 chamadas com no máximo 5 simultâneas.
        inicio = time.perf_counter()
        with ThreadPoolExecutor(max_workers=5) as pool:
            carga = list(pool.map(lambda _: req("GET", rota), range(20)))
        total = round((time.perf_counter() - inicio) * 1000, 2)
        tempos = sorted(r[2] for r in carga)
        sucessos = sum(status == 200 and lista_valida(dados) for status, dados, _ in carga)
        p95 = tempos[18]  # nearest rank: ceil(0.95*20) = 19
        resumo = (f"{sucessos}/20 HTTP 200; média={sum(tempos)/20:.1f} ms; "
                  f"p95={p95:.1f} ms; máximo={tempos[-1]:.1f} ms")
        log("17 - Carga de 20 GET (5 concorrentes)", "20/20; p95 <= 2000 ms (meta de teste)",
            resumo, sucessos == 20 and p95 <= 2000, total)

        # A versão conhecida do controller não define DELETE: não inventar rota.
        log("18 - DELETE funcional", "Confirmar endpoint de exclusão", "Não executado", None)
        print("\nVerifique no MySQL Workbench, sem alterar dados:")
        print("SELECT codigo, nome, status, versao, data_exclusao FROM estrutura "
              f"WHERE id_estrutura = '{id_}' AND id_espaco_trabalho = '{ambiente}';")
        print("A estrutura fictícia permanece no ambiente de teste para comprovação.")
    finally:
        with arquivo.open("w", encoding="utf-8-sig", newline="") as f:
            writer = csv.writer(f, delimiter=";")
            writer.writerow(["Cenário", "Esperado", "Obtido", "Resultado", "Tempo (ms)"])
            writer.writerows(resultados)
        print("\nRelatório salvo:", arquivo.resolve())
        for estado in ("PASSOU", "FALHOU", "PENDENTE"):
            print(estado + ":", sum(r[3] == estado for r in resultados))

if __name__ == "__main__":
    main()
