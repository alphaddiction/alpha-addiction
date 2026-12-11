# ALPHA DESKTOP - ESPECIFICACIÓN OFICIAL
---
## ESTADO: FROZEN
**Versión**: v0.1.0  
**Fecha de Creación**: 2026-07-24  
**Responsable**: Antigravity (Arquitecto Principal)  
**Aprobador**: Alber (Founder)

---

## 1. Objetivo General
Construir la primera versión funcional e instrumental de **Alpha Desktop**. 
Este entorno constituirá el hogar definitivo donde residirá Alpha durante toda su evolución. La arquitectura se diseñará con un enfoque de largo plazo (10-20 años) priorizando la modularidad, la seguridad Zero-Trust, el desacoplamiento de infraestructura y la independencia tecnológica. En esta Fase 0 se omitirá la ejecución de razonamientos avanzados y de motores cognitivos complejos (como Brain OS o RAG completo), centrándose exclusivamente en la estructura del ecosistema host y stubs del Runtime.

---

## 2. Tecnologías de la Plataforma
*   **Host**: Electron (v41.7.1)
*   **Frontend**: Next.js (v16.1.6)
*   **Lenguaje**: TypeScript (v5)
*   **Persistencia Local**: Prisma (v6) y PostgreSQL/SQLite
*   **Principios**: Clean Architecture y SOLID. Se prohíbe el acoplamiento directo entre la capa de presentación (UI) y las dependencias del motor de inferencia (AI Layer) o bases de datos locales.

---

## 3. Arquitectura del Directorio Lógico
*   `runtime/`: Ciclo de vida nativo de escritorio y demonios.
*   `core/`: Capas cognitivas abstractas independientes del framework.
    *   `alpha-core/`: Orquestador central.
    *   `context-manager/`: Gestor de contexto e inputs de sistema.
    *   `prompt-builder/`: Ensamblador único de prompts.
    *   `memory/`: Motor de recuerdos y bases vectoriales locales.
    *   `user-model/`: Modelo y almacén de hábitos y preferencias del usuario.
    *   `ai-layer/`: Interfaz y router para proveedores de IA.
    *   `initiative/`: Capa de decisiones y disparadores de acciones autónomas.
    *   `actions/`: Integración e interfaces de ejecución de herramientas.
    *   `security/`: Cortafuegos constitucional, sandbox y control de capacidades.
    *   `updater/`: Servicio modular de actualización independiente del runtime.
*   `ui/`: Interfaces gráficas de usuario.
*   `docs/`: Registros de especificaciones y ADRs.

---

## 4. Requisitos y Especificaciones de Módulos

### 4.1 Alpha Core
El corazón del sistema. Actúa como pasarela obligatoria para cualquier interacción.
*   **Función**: Recibe solicitudes, coordina submódulos, carga memoria, asimila contexto y perfiles, e invoca de manera aislada al `AI Layer`.
*   **Regla**: Ningún módulo de UI o servicio periférico podrá invocar directamente el proveedor de IA o bases de datos sin pasar por `AlphaCore`.

### 4.2 AI Layer (Capa de Inferencia)
Capa completamente abstracta e independiente de proveedores específicos.
*   **Soporte**: Preparada para enrutar peticiones a OpenAI, Claude, Gemini, modelos locales (Ollama/LM Studio), y futuros proveedores mediante implementaciones de la interfaz común `IAiProvider`.

### 4.3 Prompt Builder
Único módulo con permisos para estructurar las instrucciones dirigidas al modelo de lenguaje.
*   **Insumos**: Combina los documentos de identidad (`IDENTITY.md`), dilemas éticos (`ETHICS.md`), el modelo sobre sí mismo (`SELF_MODEL.md`), datos dinámicos del usuario (`USER_MODEL.md`), historial cargado y contexto local.

### 4.4 Memory Engine
*   **Límite Inicial**: Retener conversaciones e historial correspondientes a los **últimos tres meses** de actividad del usuario.
*   **Poda (Pruning)**: Rutina en segundo plano que elimina de forma pasiva los registros que sobrepasen el período establecido.

### 4.5 User Model
Estructura de perfil de usuario inicial.
*   **Registro**: Almacena información básica: nombre, preferencias explícitas, objetivos de la sesión, hábitos de conexión, proyectos en desarrollo, tono de respuesta preferido, canales y horarios de mayor productividad.

### 4.6 Knowledge Ingester
Mecanismo de indexación local.
*   **Fuentes**: Detecta y procesa dinámicamente los cambios y archivos en el repositorio Git, commits recientes, y lista los documentos congelados (`Frozen`) en `docs/PROJECT_GENESIS/` mediante un parser de sistema de archivos.

---

## 5. Integración con el Sistema Operativo

### 5.1 System Tray
Alpha se ejecuta en segundo plano.
*   **Acciones**: Icono de la bandeja del sistema con soporte para: *Abrir conversación*, *Configuración*, *Reiniciar Alpha*, *Buscar actualizaciones* y *Salir*.

### 5.2 Atajos de Teclado Globales
Atajo de teclado configurable en ajustes (por defecto `CommandOrControl+Alt+A`). 
*   **Comportamiento**: Al presionarse desde cualquier aplicación nativa de Windows, enfoca o minimiza el chat instantáneamente.

---

## 6. Modos de Visualización

### 6.1 User Mode
*   **Vista**: Minimalista, limpia, centrada puramente en la comunicación interactiva y conversación con Alpha. Se ocultan elementos informativos adicionales de telemetría y logs.

### 6.2 Developer Mode
*   **Vista**: Detallada y de auditoría técnica. Muestra en tiempo real: modelo en uso, proveedor, tiempo de respuesta en milisegundos, consumo de tokens, volumen de la memoria cargada en el prompt, y terminal interna de logs de depuración.

---

## 7. Estrategia de Actualización (Alpha Updater)
Sistema de actualizaciones distribuido e independiente del Runtime de Alpha.
*   **Canales**: Soporta segmentación por canales: `development`, `internal`, `beta`, `stable`, `enterprise`, `lts`.
*   **Formatos**: Capacidad de realizar actualizaciones silenciosas, manuales, diferenciales o completas mediante validación de integridad SHA-256 de archivos reemplazados.

---

## 8. Reglas Críticas de Desarrollo
1.  **Aislamiento de Prompts**: Prohibido codificar instrucciones de sistema directas en las vistas u otros servicios. Toda generación pasa por `PromptBuilder`.
2.  **Seguridad Zero-Trust**: Ninguna acción puede interactuar con el sistema operativo sin evaluar previamente los permisos asignados en la capa de seguridad.
3.  **Desacoplamiento Tecnológico**: Cualquier motor cognitivo o proveedor de base de datos debe ser fácilmente intercambiable mediante inyección de dependencias o interfaces de abstracción.
