# DirectorVoice AI Studio

Estudio web de dirección de voz y locución con **Gemini TTS** (soporte multi-speaker, perfiles de audio, notas de director, acústica de escena, visualizador en vivo y guardado de configuraciones de voz).

---

## Opción A: Subir a GitHub y compartir un link público para que otros la usen

> **¿Por qué no GitHub Pages solo?**  
> GitHub Pages únicamente sirve archivos estáticos (HTML/JS). Esta aplicación incluye un backend en Node/Express (`server.ts`) para proteger tu `GEMINI_API_KEY` en el servidor y procesar el audio `.wav`.  
> Al conectar tu repositorio de GitHub a **Render** (plan gratuito) o **Railway**, obtienes un **link público HTTPS** que cualquier persona puede abrir y usar al instante sin ver ni necesitar tu clave.

### Paso 1: Subir el proyecto a tu GitHub
1. Crea un repositorio nuevo en [https://github.com/new](https://github.com/new) (por ejemplo `directorvoice-ai-studio`, público o privado).
2. En la terminal de VS Code, dentro de la carpeta del proyecto, ejecuta:

```bash
git init
git add .
git commit -m "Initial commit - DirectorVoice AI Studio"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/directorvoice-ai-studio.git
git push -u origin main
```

> **Seguridad:** El archivo `.gitignore` ya bloquea automáticamente `.env` y `node_modules/`, así que tu `GEMINI_API_KEY` local **nunca** se subirá a GitHub.

### Paso 2: Publicarlo desde GitHub (Gratis en Render.com)
El proyecto ya incluye el archivo `render.yaml` listo para detectar todo automáticamente:
1. Entra a [https://render.com](https://render.com) e inicia sesión con tu cuenta de **GitHub**.
2. Haz clic en **New +** → **Blueprint** (o **Web Service**) y selecciona tu repositorio `directorvoice-ai-studio`.
3. Render leerá `render.yaml` (`Build Command` y `Start Command`) y te pedirá únicamente la variable **`GEMINI_API_KEY`**: pega ahí tu clave real de Google AI Studio.
4. Haz clic en **Deploy**. En 1–2 minutos tendrás un enlace como:
   ```text
   https://directorvoice-ai-studio.onrender.com
   ```
5. Comparte ese link con quien quieras: cualquier persona que entre podrá redactar guiones, elegir voces y generar audio `.wav` directamente.

*(También incluye un `Dockerfile` por si prefieres conectarlo desde GitHub a **Railway**, **Koyeb**, **Fly.io** o **Google Cloud Run**).*

---

## Opción B: Correr en local con VS Code

### Requisitos previos
- **Node.js 18 o superior** (recomendado Node 20+): [https://nodejs.org](https://nodejs.org)
- **Visual Studio Code**: [https://code.visualstudio.com](https://code.visualstudio.com)
- Una **API Key de Gemini**: [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### Pasos en VS Code
1. Abre la carpeta del proyecto en **VS Code**.
2. Crea un archivo `.env` en la raíz (copiando `.env.example`) con tu clave:

```env
GEMINI_API_KEY="TU_CLAVE_DE_GEMINI_AQUI"
PORT=3000
```

3. En la terminal de VS Code (`Ctrl + ñ`) instala dependencias:

```bash
npm install
```
*(En Windows PowerShell si bloquea scripts, usa `npm.cmd install` y `npm.cmd run dev`).*

4. Inicia la página web local:

```bash
npm run dev
```

Se abrirá automáticamente tu navegador en **`http://localhost:3000`**.

---

## Comandos disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor local en modo desarrollo (`http://localhost:3000`). |
| `npm run build` | Compila el frontend en `dist/` para producción. |
| `npm start` | Inicia la aplicación en modo producción sirviendo `dist/`. |
| `npm run lint` | Verifica los tipos de TypeScript (`tsc --noEmit`). |
