// =============================================
// PRUMOGO! - FOURBYTE
// Ambientes de trabalho
// =============================================

(async () => {

    const dados = await window.prumogoReady;

    if (!dados) return;

    const session = await import(

        '../core/session.js'

    );

    const ambientes = dados.ambientes;

    const atual = dados.ambiente;

    const container = document.querySelector(

        '#environment-list'

    );

    // =========================================
    // NENHUM AMBIENTE
    // =========================================

    if (!ambientes.length) {

        document.querySelector(

            '#empty-environments'

        ).hidden = false;

        return;

    }

    // =========================================
    // CARDS DE AMBIENTES
    // =========================================

    for (const ambiente of ambientes) {

        const empresa = ambiente.tipo === 'EMPRESA';

        const selecionado =

            atual?.idAmbiente === ambiente.idAmbiente;

        const card = document.createElement('article');

        card.className = 'environment-card';

        if (selecionado) {

            card.classList.add('selected');

        }

        const tipo = document.createElement('small');

        tipo.className = 'environment-type';

        tipo.textContent = empresa

            ? 'AMBIENTE EMPRESARIAL'

            : 'AMBIENTE PROFISSIONAL';

        const nome = document.createElement('h2');

        nome.textContent = ambiente.nome;

        const perfil = document.createElement('p');

        perfil.textContent = 'Perfil: ' +

            ambiente.perfis

                .map(p => p.replace(/_/g, ' '))

                .join(' / ');

        const permissoes =

            document.createElement('p');

        permissoes.textContent =

            ambiente.permissoes.length +

            ' permissões disponíveis';

        const status = document.createElement('small');

        status.className = 'environment-status';

        status.textContent = selecionado

            ? 'Ambiente selecionado'

            : 'Ambiente disponível';

        const botao = document.createElement('button');

        botao.className = 'primary';

        botao.textContent = selecionado

            ? 'Acessar ambiente atual'

            : 'Selecionar ambiente';

        botao.addEventListener('click', () => {

            session.selecionarAmbiente(

                ambiente.idAmbiente

            );

            location.assign('dashboard.html');

        });

        card.append(

            tipo,

            nome,

            perfil,

            permissoes,

            status,

            botao

        );

        container.append(card);

    }

})();