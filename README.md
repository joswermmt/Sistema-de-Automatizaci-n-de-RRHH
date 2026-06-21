# Sistema de Automatización de RRHH — Molinos del Higuamo

MVP de la plataforma de automatización de procesos de Recursos Humanos para Molinos del Higuamo.

## Estructura del Proyecto

```
molinos-rrhh/
├── apps/
│   ├── backend/    # API REST en NestJS + Prisma + MongoDB
│   └── frontend/   # Portal web en React + Vite + TypeScript + Tailwind
├── docker-compose.yml
├── .env.example
└── README.md
```

## Requisitos Previos

- Node.js >= 20
- npm >= 10
- Docker & Docker Compose
- Git

## Inicio Rápido

### 1. Clonar y configurar variables de entorno

```bash
git clone <repo-url>
cd molinos-rrhh
cp .env.example .env
# Editar .env con tus valores
```

### 2. Levantar servicios de infraestructura (MongoDB + Redis)

```bash
docker-compose up -d mongodb redis
```

### 3. Instalar dependencias y migrar base de datos

```bash
# Backend
cd apps/backend
npm install
npx prisma generate
npx prisma db push

# Frontend
cd ../frontend
npm install
```

### 4. Iniciar en modo desarrollo

```bash
# Terminal 1 — Backend
cd apps/backend
npm run start:dev

# Terminal 2 — Frontend
cd apps/frontend
npm run dev
```

### Accesos

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| Swagger | http://localhost:3000/api/docs |
| MongoDB | mongodb://localhost:27017 |
| Redis | redis://localhost:6379 |

## Usuarios de Prueba (Seed)

Después de ejecutar `npm run seed` en el backend:

| Rol | Email | Contraseña |
|---|---|---|
| Administrador | admin@molinos.com | Admin123! |
| Soporte Técnico | soporte@molinos.com | Soporte123! |
| Empleado | empleado@molinos.com | Empleado123! |
| Candidato | candidato@molinos.com | Candidato123! |

## Módulos del Sistema

1. **Autenticación & Usuarios** — JWT + Refresh Token + RBAC
2. **Reclutamiento** — Vacantes, Candidatos, Postulaciones
3. **Análisis IA** — Análisis de CVs, Scoring, Ranking
4. **Capacitación** — Cursos, Materiales, Progreso
5. **Inducción** — Contenido institucional
6. **Evaluaciones** — Banco de preguntas, Motor de examen, Calificación automática
7. **Notificaciones** — In-app en tiempo real
8. **Reportes** — Estadísticas, exportación Excel y PDF

## Documentación Técnica

- API Docs: http://localhost:3000/api/docs (Swagger UI)
- Ver `apps/backend/README.md` para detalles del backend
- Ver `apps/frontend/README.md` para detalles del frontend
