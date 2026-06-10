# FindMind - Frontend

SPA con Vue 3 que proporciona la interfaz de usuario del tracker de ánimo y hábitos FindMind.

## Requisitos

- Node.js ^20.19.0 o ≥ 22.12.0
- El backend en ejecución y accesible (ver `backend/README.md`)


## Estructura del proyecto

```
src/
├── main.ts                  # Punto de entrada - monta Vue e inicializa el tema
├── App.vue                  # Componente raíz - carga el perfil del usuario al arrancar
├── router/
│   └── index.ts             # Definición de rutas y guard de autenticación
├── views/                   # Un archivo por página/ruta
│   ├── LoginView.vue        # Login + registro (con confirmación de contraseña)
│   ├── DashboardView.vue    # Estadísticas (14 días), gráfico de tendencia + radar de bienestar, entradas recientes
│   ├── EntriesView.vue      # Lista de entradas agrupadas por mes; modal con todos los campos, hábitos y textos; confirmación antes de eliminar
│   ├── EntryFormView.vue    # Formulario de nueva entrada (todas las métricas + hábitos)
│   ├── HabitsView.vue       # Crear y gestionar hábitos
│   ├── ChatView.vue         # Chat IA con sesiones persistentes
│   └── AnalysisView.vue     # Lanzar análisis con selector de período (7/14/30 días) y ver resultados anteriores
├── components/
│   ├── layout/
│   │   ├── NavBar.vue        # Sidebar de escritorio + barra inferior móvil
│   │   ├── PageLayout.vue    # Cabecera (título + toggle de tema + perfil) + slot principal
│   │   └── ProfileButton.vue # Desplegable de avatar -> modal de perfil (pestañas info y contraseña)
│   ├── entries/
│   │   ├── EntryCard.vue     # Tarjeta de entrada: métricas principales, secundarias, badges (objetivo/ejercicio/alcohol), puntos de hábitos y nota truncada
│   │   └── MoodSlider.vue    # Rango 1-10 con relleno del color de acento
│   ├── habits/
│   │   └── HabitItem.vue     # Fila de hábito con checkbox activo/inactivo y borrado (soft-delete)
│   ├── charts/
│   │   ├── LineChart.vue     # Gráfico de línea (ánimo, energía, estrés - últimos 14 días, escala 1-10)
│   │   └── RadarChart.vue    # Radar de bienestar (6 ejes: ánimo, energía, calma, sueño, productividad, foco)
│   └── ui/
│       ├── BaseButton.vue    # Variantes primario / secundario / ghost / danger
│       └── BaseInput.vue     # Campo de texto con etiqueta
├── stores/
│   ├── auth.store.ts         # Token, usuario actual, login/register/logout
│   ├── entries.store.ts      # CRUD de la lista de entradas
│   └── analysis.state.ts    # Flags de análisis en curso / completado
├── services/
│   └── api.ts                # Todas las llamadas fetch - auth, entradas, hábitos, chat, análisis, perfil, usuarios
├── composables/
│   └── useTheme.ts           # Toggle oscuro/claro, persistido en localStorage
└── assets/
    └── main.css              # Importación de Tailwind, custom properties CSS, temas claro/oscuro
```

## Rutas

| Ruta           | Vista           | Requiere auth |
|----------------|-----------------|---------------|
| `/`            | -> `/dashboard` | sí            |
| `/login`       | LoginView       | no            |
| `/dashboard`   | DashboardView   | sí            |
| `/entries`     | EntriesView     | sí            |
| `/entries/new` | EntryFormView   | sí            |
| `/habits`      | HabitsView      | sí            |
| `/chat`        | ChatView        | sí            |
| `/analysis`    | AnalysisView    | sí            |

El guard `beforeEach` del router redirige a los usuarios no autenticados a `/login` y a los autenticados fuera de `/login`.

## Gestión de estado (Pinia)

**`auth.store`** - autenticación  
Guarda el token JWT en `localStorage`. Expone `user` (nombre y email obtenidos de `GET /api/profile`), `isLoggedIn`, `doLogin`, `doRegister`, `fetchMe`, `updateProfile` y `logout`.

**`entries.store`** - entradas del diario  
Contiene la lista completa de entradas. Métodos: `fetchEntries`, `addEntry`, `updateEntry`, `removeEntry`.

**`analysis.state`** - flags compartidos  
Dos refs a nivel de módulo (`analysisRunning`, `analysisSuccess`) compartidos entre `AnalysisView` y cualquier otro componente que necesite reaccionar a un análisis en curso.

## Sistema de temas

Las custom properties CSS controlan toda la paleta de colores. Hay dos conjuntos de valores definidos:

- **Modo oscuro** (por defecto): aplicado vía `@theme` en `main.css`
- **Modo claro**: aplicado vía `[data-theme="light"]` en `<html>`

`useTheme.ts` lee la preferencia de `localStorage`, escribe `data-theme` en el elemento documento y exporta una función `toggle()`. El botón sol/luna de `PageLayout` la invoca.

| Token                   | Uso                                            |
|-------------------------|------------------------------------------------|
| `--color-bg`            | Fondo de página                                |
| `--color-surface`       | Fondo de tarjetas / paneles                    |
| `--color-surface-2`     | Fondo de campos de formulario                  |
| `--color-surface-hover` | Fondo en estado hover                          |
| `--color-edge`          | Color de bordes                                |
| `--color-edge-hover`    | Color de bordes en hover                       |
| `--color-fg`            | Texto principal                                |
| `--color-muted`         | Texto secundario / placeholder                 |
| `--color-accent`        | Color de marca                                 |
| `--color-on-accent`     | Color del texto sobre fondos de color acento   |
| `--color-success`       | Valores positivos (ánimo alto, hábito activo)  |
| `--color-warn`          | Valores intermedios                            |
| `--color-danger`        | Acciones destructivas / valores negativos      |

## Comunicación con la API

Todas las peticiones pasan por `src/services/api.ts`. Lee `VITE_API_URL` en tiempo de build y adjunta el JWT de `localStorage` como `Authorization: Bearer <token>` en cada llamada protegida. Un helper compartido `handleResponse` parsea el cuerpo, expone mensajes de error y gestiona los 204 No Content de forma transparente.
