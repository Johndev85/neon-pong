# 🎮 NEON PONG 80s

Un juego de Pong clásico con estética retro de los años 80, construido con **Astro.js**, **Sass** y efectos visuales neon.

![Neon Pong](https://img.shields.io/badge/NEON-PONG-ff00ff?style=for-the-badge&logo=gamepad&logoColor=white)
![Astro](https://img.shields.io/badge/Astro-4.0-BC52EE?style=for-the-badge&logo=astro&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-1.69-CC6699?style=for-the-badge&logo=sass&logoColor=white)

## ✨ Características

- 🕹️ **Jugabilidad clásica** de Pong con física mejorada
- 💜 **Estética Retro-80s** con efectos neon y glow
- 📺 **Efectos CRT** y líneas de escaneo para autenticidad vintage
- 🤖 **IA de CPU** con comportamiento humanizado (no perfecta)
- 🎨 **Animaciones** de partículas y efectos de impacto
- 🔊 **Sintetizador de audio** Web Audio API para efectos de sonido
- 📱 **Responsive** - adaptable a móviles
- ⚡ **Alto rendimiento** con canvas optimizado

## 🚀 Instalación

### Requisitos
- Node.js 18+
- npm, yarn, pnpm o bun

### Pasos

1. **Clonar o crear el proyecto:**
```bash
# Si clonas el repositorio
cd neon-pong

# O crea desde cero
npm create astro@latest neon-pong
```

2. **Instalar dependencias:**
```bash
npm install
# o
pnpm install
# o
yarn install
```

3. **Instalar Sass:**
```bash
npm install -D sass
```

4. **Iniciar servidor de desarrollo:**
```bash
npm run dev
```

5. **Abrir en navegador:**
```
http://localhost:3000
```

## 🎮 Controles

| Tecla | Acción |
|-------|--------|
| `W` / `↑` | Mover paleta hacia arriba |
| `S` / `↓` | Mover paleta hacia abajo |
| `ESPACIO` | Iniciar / Reiniciar juego |
| `P` | Pausar / Reanudar |

## 🏗️ Estructura del Proyecto

```
neon-pong/
├── src/
│   ├── components/     # Componentes Astro
│   ├── layouts/        # Layouts base
│   ├── pages/          # Páginas (index.astro)
│   ├── scripts/        # JavaScript del juego
│   │   └── pong.js     # Lógica principal
│   └── styles/         # Estilos Sass
│       └── main.scss   # Estilos neon
├── public/             # Archivos estáticos
├── package.json
├── astro.config.mjs
└── README.md
```

## 🎨 Paleta de Colores

| Color | Hex | Uso |
|-------|-----|-----|
| Neon Pink | `#ff00ff` | Título, CPU, Efectos |
| Neon Cyan | `#00ffff` | Paleta jugador, UI |
| Neon Green | `#39ff14` | Pelota, victorias |
| Neon Yellow | `#ffff00` | VS, indicadores |
| Neon Purple | `#bf00ff` | Bordes, acentos |

## 🛠️ Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilar para producción |
| `npm run preview` | Previsualizar build |

## 📝 Configuración del Juego

Puedes modificar las constantes en `pong.js`:

```javascript
const GAME_CONFIG = {
  WINNING_SCORE: 10,        // Puntos para ganar
  PADDLE_SPEED: 8,          // Velocidad de paleta
  INITIAL_BALL_SPEED: 5,    // Velocidad inicial pelota
  MAX_BALL_SPEED: 12,       // Velocidad máxima
  CPU_SPEED: 5.5,           // Velocidad de la IA
};
```

## 🎯 Características Técnicas

- **Canvas API** con soporte HiDPI
- **Sass** con variables CSS custom properties
- **Web Audio API** para sonidos sin archivos externos
- **requestAnimationFrame** para animaciones fluidas
- **CSS Grid/Flexbox** para layout responsive

## 📄 Licencia

MIT License - Libre para usar y modificar.

---

**¡Inserta una moneda y disfruta!** 🕹️✨
