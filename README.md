# Open Audio Collection

Open Audio Collection es una aplicacion de escritorio moderna, ligera y de alto rendimiento disenada para la gestion y reproduccion de colecciones de audio locales y archivos empaquetados. Desarrollada con tecnologias web modernas y un nucleo nativo en Rust, ofrece una experiencia fluida sin dependencia de servicios en la nube.

---

## Caracteristicas Principales

* **Soporte de archivos .oacoll:** Importa colecciones empaquetadas que combinan metadatos, pistas de audio y portadas en un solo archivo estructurado.
* **Rendimiento nativo:** Construida sobre Tauri v2 y Rust, garantizando un consumo minimo de recursos y tiempos de respuesta instantaneos.
* **Gestion de biblioteca y favoritos:** Organiza tus pistas, marca favoritos y accede a tu contenido de forma centralizada.
* **Listas de reproduccion personalizadas:** Crea, renombra y administra playlists adaptadas a tus preferencias.
* **Persistencia local:** Almacenamiento seguro mediante Tauri Store para conservar tu configuracion y estado entre sesiones.

---

## Tecnologias Utilizadas

* **Frontend:** TypeScript, HTML5, CSS3 (Grid y Flexbox).
* **Backend y Core:** Rust (Tauri v2 Core).
* **Plugins integrados:** 
  * @tauri-apps/plugin-dialog
  * @tauri-apps/plugin-fs
  * @tauri-apps/plugin-store

---

## Instalacion y Desarrollo Local

Para compilar y ejecutar el proyecto en tu entorno local, asegurate de contar con Node.js y Rust instalados.

1. Clona el repositorio:
   ```bash
   git clone https://github.com/FefinDev/open-audio-collection.git
   cd open-audio-collection
   ```

2. Instala las dependencias de Node:
   ```bash
   npm install
   ```

3. Inicia el entorno de desarrollo:
   ```bash
   npm run tauri dev
   ```

4. Genera el instalador ejecutable:
   ```bash
   npm run tauri build
   ```

---

## Licencia

Este proyecto esta distribuido bajo los terminos de la licencia MIT. Consulta el archivo LICENSE para mas detalles.
