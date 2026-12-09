
// =============================================
// PRUMOGO! - FOURBYTE
// Service Worker temporário para integração
// =============================================

self.addEventListener('install', event => {

    event.waitUntil(
        self.skipWaiting()
    );

});

self.addEventListener('activate', event => {

    event.waitUntil(

        (async () => {

            const keys = await caches.keys();

            for (const key of keys) {

                if (
                    key.startsWith('prumogo-demo-')
                ) {

                    await caches.delete(key);

                }

            }

            await self.clients.claim();

        })()

    );

});

// Sem interceptação de requisições.
// Nenhuma resposta autenticada será armazenada
// em cache por este Service Worker.
