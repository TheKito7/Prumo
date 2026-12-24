// PrumoGo! | Navegação da página pública, sem dependências externas.
(() => {
    'use strict';

    const menuButton = document.querySelector('.menu-toggle');
    const navigation = document.querySelector('#site-nav');
    const wrapper = menuButton?.closest('.nav-wrap');

    if (menuButton && navigation && wrapper) {
        const mobile = window.matchMedia('(max-width: 760px)');

        function setMenu(opened) {
            navigation.classList.toggle('is-open', opened);
            menuButton.setAttribute('aria-expanded', String(opened));
            menuButton.setAttribute('aria-label', opened ? 'Fechar menu' : 'Abrir menu');
        }

        wrapper.classList.add('has-menu');
        menuButton.hidden = false;
        setMenu(false);

        menuButton.addEventListener('click', () => {
            setMenu(!navigation.classList.contains('is-open'));
        });

        navigation.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                if (!mobile.matches) return;
                const href = link.getAttribute('href');
                setMenu(false);
                // Mantém o foco acessível após fechar o menu em links internos.
                if (href?.startsWith('#')) {
                    const target = document.getElementById(href.slice(1));
                    if (target) {
                        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
                        target.focus({ preventScroll: true });
                    }
                }
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
                setMenu(false);
                menuButton.focus();
            }
        });

        // Ao alternar entre desktop e celular, o estado anterior não fica preso.
        mobile.addEventListener('change', () => {
            const focusInMenu = navigation.contains(document.activeElement);
            setMenu(false);
            if (mobile.matches && focusInMenu) menuButton.focus();
        });
    }

    const year = document.querySelector('#year');
    if (year) year.textContent = new Date().getFullYear();
})();
