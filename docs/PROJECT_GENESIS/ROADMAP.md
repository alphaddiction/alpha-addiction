# ROADMAP OFICIAL - PROJECT GENESIS

---

## 1. Introducción

### Propósito del Documento
El **Roadmap de Project Genesis** es la especificación oficial y la fuente única de verdad (Single Source of Truth - SSoT) que describe la evolución arquitectónica, conceptual e instrumental de **Alpha**. 

A diferencia de otros documentos de gestión, este Roadmap sirve como brújula técnica a largo plazo, trazando la transición de Alpha desde un prototipo de escritorio local (Fase 0) hasta una plataforma cognitiva distribuida, segura y con capacidad de auto-evolución (Fase 10).

### Diferencia de Alcances
*   **Roadmap (Evolución Arquitectónica)**: Define las invariantes de diseño, las fases críticas de desarrollo, las transiciones de estados y los hitos lógicos. Muestra *hacia dónde* evoluciona el sistema en términos de ingeniería.
*   **Specification (Especificación Técnica)**: Los documentos individuales de cada módulo (ej. `ETHICS.md`, `IDENTITY.md`) que describen *cómo* funciona cada componente de manera aislada o integrada.
*   **Backlog (Lista de Tareas/Planificación)**: Un registro mutable de tareas de codificación a corto plazo, bugs y refactorizaciones operativas. El Roadmap no gestiona sprints semanales, sino la madurez sistémica de Alpha.

---

## 2. Estado Global del Proyecto

Este panel resume la salud, madurez y progreso arquitectónico de **Project Genesis**.

| Métrica de Proyecto | Estado / Valor | Observaciones |
| :--- | :--- | :--- |
| **Versión de la Especificación** | v0.1.0 | Base fundacional aprobada |
| **Estado General** | **Fase 0: Alpha Desktop v0.1** | En desarrollo e integración inicial |
| **Fases Totales** | 10 | Definidas en este documento |
| **Sprints Totales** | 1 | Sprint 0 (Desktop Infrastructure) |
| **Documentos Frozen (Congelados)** | 4 | `IDENTITY.md`, `ETHICS.md`, `ARCHITECTURE_DECISIONS.md`, `SELF_MODEL.md` |
| **Documentos en Revisión** | 2 | `CONSTITUTION.md`, `BRAIN_OS.md` |
| **Documentos en Desarrollo** | 2 | `ROADMAP.md`, `PERCEPTION.md` |
| **Cobertura de Arquitectura (%)** | 35% | Capas principales especificadas en ADRs |
| **Implementación Completada (%)** | 8% | Stubs iniciales, esqueleto de Electron y Next.js UI |

---

## 3. Principios del Roadmap

La evolución de Alpha se rige por un conjunto de reglas inmutables de ingeniería para asegurar la integridad cognitiva y la seguridad del sistema:

1.  **Prioridad de la Arquitectura**: Ninguna línea de código de producción podrá ser escrita sin una especificación aprobada y una decisión registrada en el *Architecture Decision Record* (ADR).
2.  **Sprints Secuenciales**: Un Sprint o Fase de desarrollo no puede comenzar oficialmente hasta que se declare el estado **Frozen (Congelado)** de la fase anterior tras una auditoría exhaustiva.
3.  **Leyes Inmutables de Modificación**: Los documentos en estado **Frozen** no podrán ser modificados o ampliados sin la redacción de un nuevo ADR aprobado por el Arquitecto Principal.
4.  **Trazabilidad Absoluta**: Toda decisión arquitectónica, dilema ético resuelto o deriva del sistema de identidad detectada debe quedar documentada en su respectivo registro histórico.
5.  **Cortafuegos de Proveedor**: El núcleo del cerebro de Alpha (**Alpha Core**) actuará siempre como pasarela exclusiva de la IA. Ningún módulo periférico o de interfaz podrá invocar directamente APIs externas de modelos de lenguaje.

---

## 4. Ciclo Oficial de Desarrollo

El flujo de maduración de cualquier componente en Project Genesis es estrictamente lineal y descendente:

```mermaid
graph TD
    A["1. Idea (Hipótesis Lógica)"] --> B["2. Arquitectura (Diseño y Límites)"]
    B --> C["3. Especificación (Redacción de Contratos y API)"]
    C --> D["4. Implementación (Codificación y Pruebas Unitarias)"]
    D --> E["5. Revisión (Code Review y Pruebas Cruzadas)"]
    E --> F["6. Auditoría (Validación Constitucional y de Seguridad)"]
    F --> G["7. Aprobación (Aceptación del Founder/Architect)"]
    G --> H["8. Frozen (Cierre de Versión e Inmutabilidad)"]
    H --> I["9. Integración (Despliegue y Pruebas de Canal)"]
    I --> J["10. Evolución (Monitoreo Pasivo y Refinamiento)"]
```

---

## 5. Roadmap General

El proyecto se divide en 10 fases lógicas que avanzan desde la fundación conceptual hasta la plataforma de integración final.

### FASE 1: FOUNDATION (The Seed)
*   **Objetivo**: Establecer el núcleo conceptual y ético de la IA.
*   **Componentes**: 
    *   **Identity System**: Cuantificación del vector de rasgos fundamentales (curiosidad, empatía, precisión).
    *   **Ethics & Constitution**: Definición de leyes inviolables de comportamiento (ERL y Cortafuegos de Privacidad).
    *   **Self Model**: Estructura de autoconocimiento de capacidades y estados internos.
*   **Estado**: **En Cierre / Parcialmente Congelado**.

### FASE 2: BRAIN OS
*   **Objetivo**: Diseñar el flujo secuencial de razonamiento en caliente.
*   **Componentes**:
    *   **Cognitive Bus**: Orquestación y enriquecimiento asíncrono del estado de pensamiento.
    *   **Planning & Goal Manager**: Descomposición de peticiones en planes de acción ejecutables.
    *   **Reflection Engine**: Análisis posterior del turno para evaluar la calidad y la seguridad del output.
*   **Estado**: **Diseño Técnico en Proceso**.

### FASE 3: EXPERIENCE ENGINE
*   **Objetivo**: Integrar sistemas de retención y análisis semántico.
*   **Componentes**:
    *   **Memory Manager**: Memoria a corto plazo (chat activo) y a largo plazo (base de datos vectorial).
    *   **Knowledge Graph**: Grafo dinámico de entidades y relaciones locales del negocio.
    *   **Lessons Learned**: Mecanismo de consolidación de experiencias offline para optimizar el RAG.
*   **Estado**: **Planificado**.

### FASE 4: USER MODEL
*   **Objetivo**: Personalización predictiva y adaptabilidad del sistema.
*   **Componentes**:
    *   **Observation Logger**: Captura de clics, rechazos de planes, atajos y tono del usuario.
    *   **Profile Manager**: Perfil de usuario con consolidación mediante thresholds de confianza.
    *   **Routine Detection**: Análisis temporal para sugerencias proactivas.
*   **Estado**: **Planificado**.

### FASE 5: PERCEPTION
*   **Objetivo**: Ingesta multi-canal independiente y limpia.
*   **Componentes**:
    *   **Text & Document Parser**: Extracción semántica de archivos locales, PDF y Markdown.
    *   **Voice & Audio Translator**: Transcripción y análisis de formato de voz.
    *   **Screen & Event Detector**: Comprensión del contexto de pantalla del usuario.
*   **Estado**: **Planificado**.

### FASE 6: AI LAYER
*   **Objetivo**: Desacoplamiento absoluto de los proveedores de IA.
*   **Componentes**:
    *   **Provider Abstraction**: Interfaz común para interactuar con Gemini, OpenAI, o modelos locales (Ollama).
    *   **Model Router**: Selección automática del modelo más eficiente según la complejidad de la tarea.
    *   **Fallback & Redundancy**: Mecanismo de respaldo automático ante caídas de API.
*   **Estado**: **Estructura Base Creada (Config)**.

### FASE 7: SECURITY OS
*   **Objetivo**: Protección de datos locales y mitigación de amenazas.
*   **Componentes**:
    *   **Zero Trust Sandbox**: Entorno aislado para la ejecución de herramientas lógicas.
    *   **Secret Vault**: Almacenamiento seguro y encriptado de credenciales del usuario.
    *   **Prompt Injection Protection**: Firewall semántico que evalúa inputs sospechosos.
*   **Estado**: **Diseño Inicial**.

### FASE 8: ACTION SYSTEM
*   **Objetivo**: Interacción con el entorno físico e informático del usuario.
*   **Componentes**:
    *   **Automation Engine**: Programador de tareas y ejecutor de scripts.
    *   **Connectors**: Integración nativa con calendarios, correos, PayPal, y APIs externas del negocio.
    *   **OS Controller**: Ejecución controlada en Windows/macOS.
*   **Estado**: **Planificado**.

### FASE 9: EVOLUTION
*   **Objetivo**: Mejora continua y auditoría de identidad autónoma.
*   **Componentes**:
    *   **Self Reflection**: Análisis del rendimiento histórico y detección de cuellos de botella.
    *   **Identity Drift Protection**: Alertas automáticas ante desviación de los rasgos de personalidad base de Alpha.
*   **Estado**: **Planificado**.

### FASE 10: ALPHA PLATFORM
*   **Objetivo**: Ecosistema distribuido y escalabilidad comercial.
*   **Componentes**:
    *   **SDK & Plugin System**: Herramientas para que desarrolladores externos creen capacidades (Skills) para Alpha.
    *   **Multi-Device & Cloud Sync**: Sincronización segura de memoria y contexto entre dispositivos.
    *   **Marketplace**: Catálogo público de plugins auditados de forma automática.
*   **Estado**: **Planificado**.

---

## 6. Alpha Desktop

Apartado específico para la aplicación host nativa de Alpha.

*   **Estado**: **Fase 0 (Infraestructura y UI Fundacional)**.
*   **Versión Actual**: v0.1.0 (Windows).
*   **Métricas de Desarrollo**:
    *   **Arquitectura**: 80% (Especificada en base a Electron + Next.js + IPC).
    *   **Implementación**: 70% (Esqueleto del Host de Electron y Next.js UI finalizados).
    *   **UI (Interfaz)**: 100% (Completamente rediseñada de acuerdo con el mockup de alta fidelidad: orbe de voz, barra lateral, paneles de telemetría y visor de Genesis).
    *   **Runtime (Lógica)**: 25% (Stubs y APIs IPC de simulación conectadas).
*   **Integraciones Actuales**:
    *   Visor nativo de documentos markdown de Project Genesis.
    *   Lector de cambios Git locales (commits y estado de archivos modificados).
    *   Conector de persistencia de configuración local (`config.json`).
*   **Próximos Objetivos**:
    *   Integrar el chat del UI con el `AlphaCore` y conectar APIs reales de Gemini mediante la capa de abstracción.
    *   Migrar los scripts de simulación de telemetría de CPU/Memoria hacia lecturas reales de llamadas de sistema de Windows.

---

## 7. Project Genesis Specification

Registro oficial de documentos de especificación.

| Nombre Documento | Versión | Estado | F. Creación | F. Freeze | Responsable | Dependencias |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **README.md** | v0.1.0 | Frozen | 2026-07-23 | 2026-07-23 | Antigravity | Ninguna |
| **IDENTITY.md** | v0.2.0 | Frozen | 2026-07-23 | 2026-07-23 | Antigravity | Ninguna |
| **ETHICS.md** | v0.2.0 | Frozen | 2026-07-24 | 2026-07-24 | Antigravity | `IDENTITY.md` |
| **SELF_MODEL.md** | v0.1.0 | Frozen | 2026-07-24 | 2026-07-24 | Antigravity | `IDENTITY.md` |
| **CONSTITUTION.md**| v0.1.0 | Revisión | 2026-07-24 | - | Antigravity | `ETHICS.md` |
| **BRAIN_OS.md** | v0.1.0 | Revisión | 2026-07-24 | - | Antigravity | Ninguna |
| **ROADMAP.md** | v0.1.0 | Desarrollo | 2026-07-24 | - | Antigravity | Todos |

---

## 8. Registro de Versiones

### Specification v0.1.0 (2026-07-23)
*   **Nuevos Documentos**: `README.md`, `IDENTITY.md`.
*   **Descripción**: Creación del marco lógico inicial y cuantificación matemática de rasgos del sistema de personalidad de Alpha.
*   **ADR Asociados**: `ADR-001`.

### Specification v0.2.0 (2026-07-24)
*   **Nuevos Documentos**: `ETHICS.md`, `SELF_MODEL.md`, `ROADMAP.md`.
*   **Descripción**: Diseño del sistema de ética y dilemas morales (ERL), definición del modelo de autoconocimiento de Alpha y mapa evolutivo del proyecto.
*   **ADR Asociados**: `ADR-002`, `ADR-003`, `ADR-004`, `ADR-005`, `ADR-006`, `ADR-007`, `ADR-008`.

---

## 9. Milestones (Hitos Históricos)

*   **2026-07-23 (Nacimiento conceptual)**: Definición matemática del Vector de Rasgos de Identidad y aprobación de la reestructuración modular en el repositorio.
*   **2026-07-24 (Alpha Desktop v0.1.0)**: Creación de la base de aplicación híbrida (Electron + Next.js), con atajo de teclado global, sistema tray y panel de control de alta fidelidad interactivo.
*   **2026-07-24 (Roadmap Oficial)**: Congelación de la especificación evolutiva y el plan de fases de Project Genesis.

---

## 10. Riesgos Globales

| Riesgo Detectado | Impacto | Probabilidad | Mitigación | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **Deriva de Identidad** (Cambio gradual de personalidad por feedback del usuario) | Alto | Media | Evaluaciones offline del Evolution Engine comparando salidas contra el vector predeterminado. | Activo |
| **Inyección de Prompts en Perception** (Instrucciones maliciosas ocultas en ficheros parseados) | Crítico | Alta | Aislamiento y desinfección en el Security OS mediante LLM local sandbox. | Bajo Diseño |
| **Latencia Crítica en Cognitive Bus** (Retraso acumulado por el paso a través de múltiples motores) | Medio | Alta | Paralelización asíncrona de motores no lineales. | Monitoreado |

---

## 11. Deuda Técnica

*   **DT-001 (Telemetría Simulada)**: Los indicadores de CPU y Memoria en el panel lateral derecho del UI de Alpha usan variables aleatorias estables en lugar de llamadas a APIs nativas del sistema operativo Windows. *(Prioridad: Baja)*.
*   **DT-002 (Control de Sesión Híbrido)**: El panel de autenticación administrativo exige inicio de sesión manual para mostrar el chat de Alpha en Electron. Requiere una pasarela de auto-login basada en token de firma de máquina local segura. *(Prioridad: Alta)*.

---

## 12. Índice de ADR (Architecture Decision Records)

*   **[ADR-001: Reestructuración Modular y Monorepo Lógico](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-001-reestructuracion-modular-y-monorepo-logico)**: Separación física de backend, core cognitivo y aplicaciones visuales.
*   **[ADR-002: Arquitectura Basada en Cognitive Bus](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-002-arquitectura-basada-en-cognitive-bus)**: Implementación de bus de comunicación asíncrono para motores cognitivos.
*   **[ADR-003: Segregación Sensorial y Asíncrona (Perception & Evolution)](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-003-segregacion-sensorial-y-asincrona-perception-evolution-engines)**: Separación del procesamiento sensorial y la consolidación de memoria a largo plazo.
*   **[ADR-004: Modelo Dinámico de Usuario Basado en Observaciones](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-004-modelo-dinamico-de-usuario-basado-en-observaciones)**: Construcción del perfil de usuario a través de un registro de observaciones cuantitativas.
*   **[ADR-005: Cortafuegos Constitucional y Security OS Segregado](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-005-cortafuegos-constitucional-y-security-os-segregado)**: Auditoría automatizada de todas las intenciones de Alpha antes de interactuar.
*   **[ADR-006: Sintonización y Deriva del Identity System](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-006-sintonizacion-y-deriva-del-identity-system)**: Estabilidad y consistencia lógica del vector de comportamiento de Alpha.
*   **[ADR-007: Capa de Razonamiento Ético (ERL) y Resolución de Dilemas](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-007-capa-de-razonamiento-etico-erl-y-resolucion-de-dilemas)**: Mecanismos para la toma de decisiones morales.
*   **[ADR-008: Autoconocimiento Reflexivo Mediante el Self Model](file:///c:/Users/alber/alpha-addiction/docs/PROJECT_GENESIS/ARCHITECTURE_DECISIONS.md#adr-008-autoconocimiento-reflexivo-mediante-el-self-model)**: Permite a Alpha conocer sus capacidades e informar sobre sus limitaciones.

---

## 13. Métricas del Proyecto

*   **Documentos Frozen**: 4 (25% del total estimado).
*   **Fases Completadas**: 0 / 10.
*   **ADR Aprobados**: 8.
*   **DT Registradas**: 2.

---

## 14. Definition of Done (DoD)

Un documento o fase de Project Genesis se considera **Done (Finalizado)** y apto para ser marcado como **Frozen** si cumple el siguiente checklist:

- [ ] La especificación arquitectónica está libre de ambigüedades técnicas y lógica circular.
- [ ] Se han documentado todos los riesgos y mitigaciones asociadas.
- [ ] Existe un ADR firmado por los decisores justificando el diseño del módulo.
- [ ] Las interfaces y APIs lógicas están especificadas y tipadas en TypeScript.
- [ ] La cobertura de pruebas lógicas unitarias en el simulador del Core supera el 85%.

---

## 15. Gobernanza (Governance)

*   **Founder (Alber)**: Propietario del producto. Aprobador final de las fases de Roadmap y del alcance comercial de las automatizaciones de Alpha.
*   **Chief AI Architect (Antigravity)**: Responsable del diseño sistémico, redacción de ADRs y estabilidad del Cognitive Bus y de los sistemas de seguridad de la IA.
*   **Lead Engineer**: Responsable del empaquetado de producción, compilación local y optimización de latencia en Windows/macOS.

---

## 16. Alpha Birth Log (Bitácora de Nacimiento)

### 2026-07-23 · Concepción Lógica
- **Versión**: Specification v0.1.0
- **Detalle**: Redacción de los principios fundacionales. Nace el concepto del vector de rasgos de identidad de Alpha (humildad, curiosidad y rigor).
- **Documentación relacionada**: `IDENTITY.md`, `README.md`.

### 2026-07-24 · Esqueleto Híbrido y Orbe Visual
- **Versión**: Specification v0.2.0
- **Detalle**: Finalizada la arquitectura de escritorio (Electron) y el panel de control interactivo con visualización del orbe cognitivo de Alpha.
- **Documentación relacionada**: `SELF_MODEL.md`, `ROADMAP.md`.

---

## 17. Futuras Expansiones

Este Roadmap está preparado para añadir fases adicionales (por ejemplo, *Fase 11: Integración Neurológica* o *Fase 12: Robotica*) simplemente extendiendo la sección de Roadmap General y actualizando el índice de la especificación en la Fase de Foundation, manteniendo la inmutabilidad de los ADRs precedentes.
