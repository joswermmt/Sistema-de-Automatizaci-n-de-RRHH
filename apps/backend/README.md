# Backend — Sistema de Automatización de RRHH

Esta es la API REST del MVP de Recursos Humanos para Molinos del Higuamo, construida con **NestJS**, **TypeScript**, **Prisma** y **MongoDB**.

---

## 🛠️ Stack Tecnológico

- **Framework**: NestJS (v11)
- **Base de Datos**: MongoDB (v7, réplica set para transacciones)
- **ORM**: Prisma (v6)
- **Mensajería & Colas**: BullMQ (Redis)
- **Seguridad**: Helmet, Passport JWT, bcrypt (12 rounds)
- **Documentación**: OpenAPI / Swagger UI
- **Generación de Archivos**: `exceljs` (Excel) y `pdfkit` (PDF)
- **Extracción de Texto**: `pdf-parse`

---

## 📂 Estructura de Módulos (`src/`)

```
src/
├── app.module.ts            # Módulo principal
├── audit/                   # Auditoría de acciones críticas (AuditLog)
├── auth/                    # Registro, login, rotación JWT, guardias de roles
├── candidatos/              # CRUD y perfiles de candidatos
├── config/                  # Validaciones de variables de entorno (.env)
├── cursos/                  # Cursos, materiales e inscripciones automáticas
├── evaluaciones/            # Banco de preguntas y motor de examen server-side
├── ia-analisis/             # Colas de BullMQ, worker y mock de compatibilidad
├── main.ts                  # Punto de entrada de la aplicación
├── notificaciones/          # Gestión de notificaciones in-app
├── organizacion/            # Fábricas, departamentos y puestos
├── postulaciones/           # Candidatos aplicando a vacantes
├── prisma/                  # Conexión al cliente de Prisma
├── reportes/                # Agregaciones, KPIs y exportaciones (Excel/PDF)
├── usuarios/                # Gestión de usuarios del sistema
└── vacantes/                # CRUD de vacantes
```

---

## 🔒 Roles y Permisos (RBAC)

La API cuenta con control de acceso basado en roles mediante los guards `@UseGuards(JwtAuthGuard, RolesGuard)` y el decorador `@Roles(...)`. Los roles soportados son:
- `Administrador`
- `Candidato`
- `Empleado`
- `SoporteTecnico`

---

## 📊 Casos de Uso Críticos & Arquitectura

### 1. Motor de Examen Server-side (RNF-10)
Ubicado en `evaluaciones.service.ts`.
- **Inicio de intento**: Crea un registro en `IntentoEvaluacion`.
- **Respuestas**: El cliente envía las respuestas de una en una. La base de datos las persiste sin marcar corrección, evitando filtraciones.
- **Finalización**: Se leen las opciones correctas directamente de la base de datos, se calcula la puntuación obtenida, el porcentaje y el estado final (`Aprobado`, `RequiereRevision`, `Reprobado`).
- **Notificación**: Se genera una notificación in-app y alerta al usuario de su resultado.

### 2. Procesamiento Asíncrono de CVs con IA
Ubicado en `ia-analisis/`.
- El candidato carga su currículum en PDF.
- Se encola el análisis a través de BullMQ (`ia-analisis`).
- El worker (`ia-analisis.worker.ts`):
  1. Extrae texto del PDF con `pdf-parse`.
  2. Evalúa las habilidades del currículum comparándolas con los requisitos de la vacante.
  3. Calcula la puntuación (0-100) y clasifica la recomendación (`Continuar`, `RevisarManual`, `NoContinuar`).
  4. Permite activar a Anthropic Claude mediante variable `ANTHROPIC_API_KEY`.

### 3. Registro de Auditoría (Audit Log)
Ubicado en `audit/audit.service.ts`.
- Registra cada acción relevante (crear vacante, cambiar estado de postulaciones, login, decisiones IA).
- Guarda usuario, dirección IP, acción, entidad y marcas de fecha.

---

## 🚀 Pruebas

El proyecto cuenta con suites de pruebas unitarias y de integración de extremo a extremo (E2E).

### Pruebas Unitarias
Verifican el motor de corrección de evaluaciones, lógica de compatibilidad de IA y transiciones de estados.
```bash
npm run test
```

### Pruebas E2E
Verifican flujos reales de API como el registro, inicio de sesión, denegación 403 para rutas de administrador por parte de candidatos y almacenamiento correcto de logs de auditoría.
```bash
npm run test:e2e
```
