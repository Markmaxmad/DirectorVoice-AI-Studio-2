# DirectorVoice AI Studio — Guía para correr en local con VS Code

Esta aplicación web está lista para ejecutarse de forma local en tu computadora usando **Visual Studio Code** y **Node.js**.

---

## Requisitos previos

- **Node.js 18 o superior** (recomendado Node 20+): [https://nodejs.org](https://nodejs.org)
- **Visual Studio Code**: [https://code.visualstudio.com](https://code.visualstudio.com)
- Una **API Key de Gemini** (Google AI Studio): [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)

---

## Pasos para ejecutar en local

### 1. Descargar y abrir en VS Code
1. Descarga o descomprime esta carpeta en tu computadora.
2. Abre **VS Code** → `Archivo` (`File`) → `Abrir carpeta...` (`Open Folder...`) y selecciona la carpeta del proyecto.

### 2. Configurar tu API Key en `.env`
1. En el explorador de VS Code, crea un archivo llamado `.env` en la raíz del proyecto (puedes duplicar `.env.example` y renombrarlo a `.env`).
2. Coloca tu clave real de Gemini:

```env
GEMINI_API_KEY="TU_CLAVE_DE_GEMINI_AQUI"
PORT=3000
```

> **Importante:** No subas el archivo `.env` a repositorios públicos (ya está protegido en `.gitignore`).

### 3. Instalar dependencias
Abre la terminal integrada de VS Code (`Ctrl + ñ` o `Ctrl + \`` o menú `Terminal` → `Nuevo terminal`) y ejecuta:

```bash
npm install
```

### 4. Iniciar la aplicación web y abrir el navegador automáticamente
En la misma terminal de VS Code ejecuta:

```bash
npm run dev
```

Al ejecutarse en local, el servidor **abrirá automáticamente tu navegador predeterminado** en **`http://localhost:3000`**.

Si no se abrió solo, puedes hacer cualquiera de estas opciones en VS Code:
- **Ctrl + Clic** (o `Cmd + Clic` en Mac) sobre el enlace `http://localhost:3000` que aparece en la terminal.
- Presionar **`F5`** en VS Code (panel *Ejecutar y depurar* → **"Abrir Web en Local (Chrome)"** o **"Edge"**).
- Presionar **`Ctrl + Shift + P`** → escribir **`Simple Browser: Show`** → ingresar `http://localhost:3000` para abrirlo dentro del propio VS Code.

---

## Comandos útiles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor local (Express + Vite) en `http://localhost:3000` con recarga rápida. |
| `npm run build` | Compila la aplicación web en la carpeta `dist/`. |
| `npm run lint` | Verifica los tipos de TypeScript (`tsc --noEmit`). |
| `npm run start` | Ejecuta el servidor en modo producción (requiere haber corrido `npm run build` antes). |

---

## Nota importante sobre "Live Server"
No abras `index.html` con la extensión *Live Server* (puerto 5500), ya que esta app incluye un backend en `server.ts` para proteger tu `GEMINI_API_KEY` y convertir el audio PCM a `.wav`. Usa siempre `npm run dev` y accede por `http://localhost:3000`.
