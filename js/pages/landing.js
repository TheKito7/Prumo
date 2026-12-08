// PrumoGo! | Interações da página pública, sem dependências externas.
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
function closeMenu() {
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menu');
}
if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
        const opened = navigation.classList.toggle('is-open');
        menuButton.setAttribute('aria-expanded', String(opened));
        menuButton.setAttribute('aria-label', opened ? 'Fechar menu' : 'Abrir menu');
    });
    navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
            closeMenu();
            menuButton.focus();
        }
    });
}
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();
