# Burbuja Redactora

Burbuja flotante para tu escritorio (Windows/Mac/Linux) que mejora la redacción
de tus mensajes con la API de OpenAI. Diseño minimalista en modo oscuro.

![icono](build/icon.png)

## Uso

1. Haz clic en la burbuja flotante.
2. Escribe o pega tu mensaje y elige **tipo** (Correo / WhatsApp / Otro) y **tono** (Formal / Informal).
3. Pulsa **Mejorar**. Verás una animación de carga y, en el mismo lugar, el texto mejorado.
4. **Selecciona** el texto del resultado y se copia solo al portapapeles.

Clic derecho en la burbuja: **Ajustes** y **Salir**. Arrástrala para moverla.
El panel se cierra con **Esc**, con el botón **✕** o al hacer clic fuera.

## Ajustes

Los ajustes abren en una ventana aparte (icono de engranaje o clic derecho → Ajustes):

- **Clave de OpenAI**: cada usuario pone la suya (consíguela en
  https://platform.openai.com/api-keys). Se guarda **cifrada** en tu equipo.
- **Modelo**: por defecto `gpt-4o-mini`.
- **Persona**: automática / primera / segunda / tercera persona.
- **Tipo y tono por defecto**.
- **Longitud**: original / breve / detallada.
- **Idioma**: automático / español / inglés.
- **Creatividad**: baja / media / alta.
- **No inventar datos**: si falta información, la deja entre corchetes en vez de inventarla.
- **Instrucciones personalizadas**: un prompt propio para guiar la redacción.
- **Ejemplos de tu estilo**: agrega mensajes que hayas escrito y la IA imitará tu
  forma de redactar.
- **Ayuda**: versión, creador y términos de uso.

## Privacidad y seguridad

- Tu API key se guarda **cifrada** con el almacén seguro del sistema operativo
  (Electron `safeStorage`) en la carpeta de datos de la app; nunca se sube a ningún
  servidor propio.
- El texto que escribes solo se envía a la API de **OpenAI** para mejorarlo, usando
  tu propia clave. Revisa la política de uso de datos de OpenAI.
- Las ventanas usan una Content Security Policy estricta y aislamiento de contexto
  (`contextIsolation`); el render no tiene acceso a Node ni hace peticiones de red
  directas.

## Desarrollo

```bash
npm install        # instalar dependencias
npm test           # pruebas unitarias (node:test)
npm start          # ejecutar la app
npm run make-icon  # regenerar el icono desde build/icon.svg
npm run dist       # generar instalador de Windows (carpeta dist/)
```

## Licencia

Aplicación de **uso libre y gratuito**, creada por **Danimex** y compartida con la
comunidad. Prohibida su venta o distribución comercial; cualquier redistribución
u obra derivada requiere autorización expresa del autor. Ver [LICENSE](LICENSE)
para los términos completos.
