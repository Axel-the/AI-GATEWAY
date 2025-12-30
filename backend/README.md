# AI Gateway Backend Core ⚙️

Este es el núcleo de procesamiento del **AI Gateway Discovery**. Gestiona la lógica de balanceo entre proveedores de IA y la persistencia de datos.

## 🛠️ Tecnologías
- **Bun:** Runtime de JavaScript ultra-rápido.
- **Provider Balancer:** Lógica personalizada para rotación de Groq, Cerebras y OpenRouter.
- **Session Manager:** Sistema de archivos JSON para persistir el historial de chat.

## 🚀 Ejecución
1. `bun install`
2. `bun index.ts`

## 🔗 Endpoints Principales
- `POST /chat`: Procesa diálogos y devuelve streaming de respuestas.
- `GET /sessions`: Lista el historial guardado.
- `DELETE /sessions/:id`: Elimina un registro específico.
