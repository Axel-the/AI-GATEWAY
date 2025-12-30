# AI Gateway: Resilience Engine

![AI Gateway Banner](https://img.shields.io/badge/AI--Gateway-Resilience--Engine-black?style=for-the-badge&logoColor=white)
![Build](https://img.shields.io/badge/Build-Bun-white?style=flat-square&logo=bun)
![Frontend](https://img.shields.io/badge/Frontend-React_/_Vite-white?style=flat-square&logo=react)

Una plataforma de orquestación de IA minimalista y de alto rendimiento diseñada para centralizar el acceso a múltiples proveedores (Groq, Cerebras, OpenRouter) bajo una única interfaz segura y resiliente.

## Vista Previa de la Interfaz

![Demostración de Interfaz](interfaz.png)

## Características Principales

- **Orquestación Inteligente:** Equilibrio de carga (Round-Robin) y reintentos automáticos (Failover) entre proveedores.
- **Interfaz Resilience Engine:** Un diseño ultra-minimalista "Flat Dark" orientado a la eficiencia y el enfoque.
- **Persistencia de Sesiones:** Almacenamiento automático y gestión de historial de conversaciones.
- **Seguridad Dinámica:** Gestión de API Keys local (localStorage) y soporte para variables de entorno en el servidor.
- **Arquitectura Ligera:** Construido íntegramente con **Bun** para una latencia mínima en streaming.
- **Edición de Mensajes:** Capacidad de re-enrutar conversaciones editando prompts previos.

## Estructura del Proyecto

- `/backend`: Servidor de alta velocidad construido con Bun, gestiona la lógica de proveedores y persistencia.
- `/frontend`: SPA moderna construida con React 18, Vite y TailwindCSS.

## Guía de Instalación y Pruebas

### Requisitos Previos

- [Bun Runtime](https://bun.sh/) (v1.0 o superior)
- API Keys de los proveedores (Versiones Gratuitas disponibles):
    - **Groq:** [console.groq.com/keys](https://console.groq.com/keys)
    - **Cerebras:** [cloud.cerebras.ai](https://cloud.cerebras.ai/platform/org_cn9m3y39ntwpc2y49fcyjx45/apikeys)
    - **OpenRouter:** [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys)

### Configuración del Servidor (Backend)

1.  Navega al directorio:
    ```bash
    cd backend
    ```
2.  Instala las dependencias:
    ```bash
    bun install
    ```
3.  Configura las credenciales:
    ```bash
    cp .env.example .env
    ```
    *Edita el archivo `.env` e inserta tus claves API.*
4.  Inicia el motor:
    ```bash
    bun index.ts
    ```
    *El motor escuchará en `http://localhost:3000`.*

### Configuración de la Interfaz (Frontend)

1.  Navega al directorio:
    ```bash
    cd frontend
    ```
2.  Instala las dependencias:
    ```bash
    bun install
    ```
3.  Despliega el entorno de desarrollo:
    ```bash
    bun run dev
    ```
    *Accede a través de la URL proporcionada (usualmente `http://localhost:5173`).*

## Cómo Probarlo

1.  **Conexión:** Al abrir la interfaz, verifica el estado en la cabecera (Badge "BALANCED").
2.  **Consulta:** Escribe un mensaje en el campo inferior "Comience a escribir...".
3.  **Monitoreo:** Observa los metadatos de hardware habilitando la "Telemetría de Red" en la sección de Configuración (Icono ⌘ en la barra lateral).
4.  **Resiliencia:** Si un proveedor falla, el sistema rotará automáticamente al siguiente disponible sin interrumpir tu flujo de trabajo.

## 📄 Licencia

Este proyecto es publico y se distribuye bajo fines de desarrollo.

---
*Desarrollado para el despliegue de soluciones de IA de alto rendimiento.*
