# La versión de escritorio

El mismo juego de la web, en su ventana. Lo que cambia:

- **La partida, el historial y las opciones se guardan en disco**, en `partidas/` dentro de:
  Windows, `%APPDATA%\garantia-expirada`; macOS, `~/Library/Application Support/garantia-expirada`; Linux,
  `~/.config/garantia-expirada`. Son archivos de texto: para llevarlos a otro ordenador, se copia la carpeta. Cada uno
  tiene al lado su versión anterior, por si se estropea. No se comparten con lo guardado en el navegador.
- **Pantalla completa** con F11, con Alt + Intro o en Opciones (también con el mando), y se recuerda.
- **Se pausa solo** al cambiar de ventana, y la pantalla no se apaga mientras se juega con mando.
- **No se conecta a internet.** A nada.

## Para instalarlo

En GitHub: **Actions → Escritorio →** la última ejecución en verde → **Artifacts** (hay que haber iniciado sesión).

| Sistema | Archivo | Qué hacer |
| --- | --- | --- |
| Windows | `…-instalador.exe` | Abrirlo. No está firmado: «Más información» → «Ejecutar de todas formas». El `.zip` no se instala: se descomprime y ya. |
| macOS | `…-arm64.dmg` (M1 o posterior) o `…-x64.dmg` | Arrastrarlo a Aplicaciones. Sin firmar: la primera vez hay que permitirlo en Ajustes → Privacidad y seguridad. |
| Linux | `.deb`, o `.AppImage` | En Ubuntu y parecidos, mejor el `.deb`: en Ubuntu 24.04 el `.AppImage` puede no arrancar por las restricciones del sistema. |

Para quitar los avisos hace falta un certificado de pago en Windows y una cuenta de desarrollador en macOS.

## Para trabajar en ello

```
cd escritorio && npm ci && cd ..      # trae Electron (solo aquí: el juego sigue sin dependencias)
npm run escritorio                    # lo prepara y lo abre
npm run escritorio -- instalador      # los instaladores de este sistema, en escritorio/salida/
npm run e2e:escritorio                # lo abre, juega, lo cierra y lo retoma (con «-- empaquetado», el programa ya hecho)
```

`src/main.ts` es la ventana; `src/preload.ts`, lo único que el juego ve del ordenador; `src/disk.ts`, los archivos guardados; y
`src/files.ts`, lo que la ventana puede leer. La parte del juego está en `src/render/platform.ts`.
