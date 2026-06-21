# Frontend — Sistema de Automatización de RRHH

El portal web para el MVP de Recursos Humanos de Molinos del Higuamo, desarrollado con **React**, **TypeScript**, **Vite** y **TailwindCSS**.

---

## 🛠️ Stack Tecnológico

- **Framework**: React (v18)
- **Compilador/Bundle**: Vite
- **Lenguaje**: TypeScript
- **Estilos**: TailwindCSS
- **Visualización de Datos**: Recharts (para los gráficos del Dashboard de Admin)
- **Iconografía**: `lucide-react`
- **Peticiones HTTP**: Axios (o Fetch API mediante un wrapper de cliente HTTP)

---

## 📂 Estructura del Código (`src/`)

```
src/
├── api/             # Configuración del cliente API y peticiones al backend
├── components/      # Componentes reutilizables de UI (Navbar, Sidebar, etc.)
├── contexts/        # Estado global (Autenticación y Notificaciones)
├── pages/           # Vistas de la aplicación agrupadas por rol/área
│   ├── admin/       # Vistas de Administrador (Dashboard, Vacantes, Candidatos, Reportes)
│   ├── candidato/   # Panel de Candidato (Dashboard, Cursos, Evaluaciones)
│   ├── empleado/    # Panel de Empleado (Cursos asignados)
│   ├── public/      # Landing de vacantes, login y registro
│   └── soporte/     # Logs de auditoría y monitor de sistema
├── App.tsx          # Configuración de rutas y guards del cliente
├── index.css        # Estilos globales y personalización del diseño
└── main.tsx         # Punto de entrada de la aplicación React
```

---

## 🎨 Paleta de Colores y Diseño Premium

El portal sigue el branding corporativo del MVP utilizando tonalidades HSL profesionales para garantizar una estética premium:
- **Colores corporativos**: Azules profundos, verdes esmeralda suaves y grises elegantes.
- **Micro-animaciones**: Transiciones fluidas en hover de botones, cargas de tarjetas y despliegues de menús.
- **Glassmorphism**: Efectos de fondo difuminados y bordes sutiles en paneles y modales.
- **Diseño Móvil**: Adaptado para resoluciones móviles estándar de 375px de ancho sin scroll horizontal.

---

## 🖥️ Vistas Principales

### 🌐 Área Pública
- `http://localhost:5173/vacantes` — Visualización de puestos abiertos y descripción de funciones.
- `http://localhost:5173/login` / `/registro` — Formulario adaptativo de acceso y alta.

### 👤 Panel de Candidato y Empleado
- `/candidato/dashboard` — Estado actual de la postulación, tareas pendientes y notificaciones.
- `/candidato/perfil` — Información personal y carga de documentos curriculares (.pdf).
- `/candidato/cursos` — Visor de materiales formativos interactivos e inductivos con barra de progreso.
- `/candidato/evaluaciones` — Motor de examen adaptado con temporizador y alertas visuales.

### 📊 Panel de Administrador
- `/admin/dashboard` — KPIs operativos en tiempo real (Candidatos totales, Vacantes abiertas, Empleados activos).
- `/admin/candidatos` — Gestión y listado completo de candidatos con análisis de currículum mediante IA.
- `/admin/reportes` — Sección de analítica y descarga de informes estructurados en Excel y PDF.
- `/admin/usuarios` — Alta y control de accesos de empleados o soporte.

---

## ⚡ Ejecución en Desarrollo

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Ejecutar el servidor de desarrollo local:
   ```bash
   npm run dev
   ```

La aplicación estará accesible en: [http://localhost:5173](http://localhost:5173).
