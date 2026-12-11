# Tareas - Proyecto Genesis: Corrección de Duplicación de Respuestas

- [x] Auditar y reescribir `onEvent` en `apps/desktop/preload.js` para asegurar la des-suscripción correcta y única de listeners de streaming evitando proxies duplicados de ContextBridge.
- [x] Añadir trazas estructuradas de depuración de streaming (`requestId`, `streamId`, `chunkLength`, `responseBuilt`, etc.) en `GoogleAIProvider` y `BrainOS`.
- [x] Crear pruebas unitarias en `core/brain-os/tests/response-duplication.test.ts` para verificar la unicidad de llamadas de stream y callbacks.
- [x] Implementar bloqueo de concurrencia e hilos de eventos en `handleSendMessage` mediante referencias de React (`isSendingRef`) para blindar el chat frente a autorepeats del teclado o clicks en ráfaga.
