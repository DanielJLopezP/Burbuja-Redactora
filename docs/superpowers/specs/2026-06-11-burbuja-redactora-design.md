# Burbuja Redactora — Diseño

**Fecha:** 2026-06-11
**Estado:** Aprobado por el usuario

## Propósito

Aplicación de escritorio con una burbuja flotante (estilo "chat heads" de Telegram/Messenger)
que mejora la redacción de mensajes usando la API de OpenAI. El usuario hace clic en la
burbuja, pega su texto, elige tipo y tono, y recibe una versión mejorada lista para copiar.

## Decisiones del usuario

- **Proveedor de IA:** OpenAI (API key del usuario).
- **Tecnología:** Electron (multiplataforma: Windows/Mac/Linux; prioridad Windows).
- **Entrada de texto:** pegado manual en el panel (sin lectura automática del portapapeles,
  sin atajo global).

## Experiencia de usuario

1. **Burbuja:** ventana circular ~64 px, sin marco, fondo transparente, siempre encima
   (always-on-top), arrastrable, sin presencia en la barra de tareas.
   - Clic izquierdo: abre/cierra el panel.
   - Clic derecho: menú contextual con "Ajustes" y "Salir".
2. **Panel** (~380×540 px, se abre junto a la burbuja):
   - Textarea para pegar el mensaje original.
   - Selector de **tipo de mensaje**: Correo, WhatsApp, Otro.
   - Selector de **tono**: Formal, Informal.
   - Botón **Mejorar**: llama a la API y muestra el resultado.
   - Área de resultado con botón **Copiar** (copia al portapapeles).
   - Botón de engranaje: cambia a la vista de ajustes.
3. **Ajustes** (vista dentro del mismo panel):
   - API key de OpenAI (se guarda localmente).
   - Modelo (por defecto `gpt-4o-mini`).
   - Tipo y tono por defecto.

## Arquitectura

- **Dos ventanas de Electron:**
  - `bubble`: transparente, frameless, alwaysOnTop, skipTaskbar, arrastrable.
  - `panel`: frameless, se posiciona junto a la burbuja, se oculta al perder foco o al
    volver a hacer clic en la burbuja.
  - Alternativa descartada: una sola ventana que se expande/colapsa — produce parpadeo
    con transparencia en Windows.
- **Proceso principal (main):**
  - Crea las ventanas, gestiona el menú contextual y el ciclo de vida.
  - Hace la llamada HTTP a la API de OpenAI (`/v1/chat/completions`) — la key nunca
    se expone al renderer más allá de la pantalla de ajustes.
  - Persiste la configuración en un JSON dentro de `app.getPath('userData')`.
- **IPC (preload con contextBridge):**
  - `improveMessage({ text, type, tone })` → respuesta o error.
  - `getSettings()` / `saveSettings(settings)`.
  - `toggle/hide panel`, posición de burbuja.
- **Prompt:** instrucción de sistema en español que pide mejorar redacción conservando
  el idioma y el significado, adaptada al tipo (correo = saludo/despedida apropiados;
  WhatsApp = breve y natural) y al tono (formal/informal). Devuelve solo el texto
  mejorado, sin explicaciones.

## Manejo de errores

- Sin API key configurada → el panel lo indica y ofrece abrir ajustes.
- Error 401 → "API key inválida, revísala en ajustes".
- Sin red / timeout → mensaje claro de conexión.
- Otros errores de la API → se muestra el mensaje devuelto.

## Pruebas

- Pruebas unitarias (node:test) de la lógica pura: construcción del prompt según
  tipo/tono, validación/persistencia de configuración, mapeo de errores de la API.
- Verificación manual de la UI (burbuja, arrastre, panel, flujo completo con API real).

## Empaquetado

- `electron-builder` con target NSIS para Windows (instalador `.exe`).
- Mac/Linux compilables después con el mismo código (no se generan en esta fase).
