# Burbuja Redactora

Burbuja flotante para tu escritorio (Windows/Mac/Linux) que mejora la redacción
de tus mensajes con la API de OpenAI.

## Uso

1. Haz clic en la burbuja flotante.
2. Pega tu mensaje, elige **tipo** (Correo / WhatsApp / Otro) y **tono** (Formal / Informal).
3. Pulsa **✨ Mejorar** y luego **Copiar**.

Clic derecho en la burbuja: **Ajustes** y **Salir**. Arrastra la burbuja para moverla.
El panel se cierra con **Esc**, con el botón **✕** o al hacer clic fuera de él.

## Configuración

Abre los ajustes (⚙) y pega tu API key de OpenAI
(consíguela en https://platform.openai.com/api-keys).
La clave se guarda únicamente en tu computadora.

También puedes cambiar el modelo (por defecto `gpt-4o-mini`) y el tipo/tono por defecto.

## Desarrollo

```bash
npm install        # instalar dependencias
npm test           # pruebas unitarias
npm start          # ejecutar la app
npm run dist       # generar instalador de Windows (carpeta dist/)
```
