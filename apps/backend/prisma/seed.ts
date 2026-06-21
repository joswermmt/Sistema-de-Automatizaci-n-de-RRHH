import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de la base de datos...');

  // ── 1. Crear roles ─────────────────────────────────────────────────────────
  const roles = [
    { nombre: 'Administrador', descripcion: 'Control total del sistema de RRHH' },
    { nombre: 'SoporteTecnico', descripcion: 'Monitoreo y soporte técnico del sistema' },
    { nombre: 'Empleado', descripcion: 'Acceso a capacitaciones y evaluaciones asignadas' },
    { nombre: 'Candidato', descripcion: 'Registro, postulación y proceso de selección' },
  ];

  const rolesCreados: Record<string, string> = {};
  for (const rol of roles) {
    const created = await prisma.rol.upsert({
      where: { nombre: rol.nombre },
      create: rol,
      update: { descripcion: rol.descripcion },
    });
    rolesCreados[rol.nombre] = created.id;
    console.log(`  ✅ Rol: ${rol.nombre}`);
  }

  // ── 2. Crear usuarios de prueba ────────────────────────────────────────────
  const BCRYPT_ROUNDS = 12;

  const usuarios = [
    {
      nombre: 'Admin',
      apellido: 'Sistema',
      correo: 'admin@molinos.com',
      password: 'Admin123!',
      rol: 'Administrador',
    },
    {
      nombre: 'Soporte',
      apellido: 'Técnico',
      correo: 'soporte@molinos.com',
      password: 'Soporte123!',
      rol: 'SoporteTecnico',
    },
    {
      nombre: 'Juan',
      apellido: 'Pérez',
      correo: 'empleado@molinos.com',
      password: 'Empleado123!',
      rol: 'Empleado',
    },
    {
      nombre: 'María',
      apellido: 'González',
      correo: 'candidato@molinos.com',
      password: 'Candidato123!',
      rol: 'Candidato',
    },
  ];

  for (const u of usuarios) {
    const hash = await bcrypt.hash(u.password, BCRYPT_ROUNDS);
    const usuario = await prisma.usuario.upsert({
      where: { correo: u.correo },
      create: {
        nombre: u.nombre,
        apellido: u.apellido,
        correo: u.correo,
        passwordHash: hash,
        rolId: rolesCreados[u.rol],
      },
      update: {},
    });
    console.log(`  ✅ Usuario: ${u.correo} (${u.rol})`);

    // Crear perfil de candidato si aplica
    if (u.rol === 'Candidato') {
      await prisma.candidato.upsert({
        where: { usuarioId: usuario.id },
        create: {
          usuarioId: usuario.id,
          nombres: u.nombre,
          apellidos: u.apellido,
          correo: u.correo,
        },
        update: {},
      });
    }
  }

  // ── 3. Crear estructura organizacional de ejemplo ──────────────────────────
  const fabrica = await prisma.fabrica.upsert({
    where: { id: 'molinos_principal' },
    create: {
      id: 'molinos_principal',
      nombre: 'Molinos del Higuamo S.A.',
      direccion: 'San Pedro de Macorís, República Dominicana',
      telefono: '(809) 529-0000',
      correo: 'info@molinosdelhiguamo.com',
    },
    update: {},
  }).catch(() =>
    prisma.fabrica.findFirst({ where: { nombre: 'Molinos del Higuamo S.A.' } }).then(
      (f) => f ?? prisma.fabrica.create({
        data: {
          nombre: 'Molinos del Higuamo S.A.',
          direccion: 'San Pedro de Macorís, República Dominicana',
          telefono: '(809) 529-0000',
          correo: 'info@molinosdelhiguamo.com',
        },
      }),
    ),
  );

  console.log(`  ✅ Fábrica: ${fabrica.nombre}`);

  const deptRRHH = await prisma.departamento.upsert({
    where: { id: 'dept_rrhh' },
    create: {
      id: 'dept_rrhh',
      fabricaId: fabrica.id,
      nombre: 'Recursos Humanos',
      descripcion: 'Gestión del talento humano',
    },
    update: {},
  }).catch(() =>
    prisma.departamento.findFirst({ where: { nombre: 'Recursos Humanos' } }) as any,
  );

  const deptProduccion = await prisma.departamento.create({
    data: {
      fabricaId: fabrica.id,
      nombre: 'Producción',
      descripcion: 'Planta de producción de harina',
    },
  }).catch(() =>
    prisma.departamento.findFirst({ where: { nombre: 'Producción' } }) as any,
  );

  console.log('  ✅ Departamentos creados');

  // ── 4. Crear curso de inducción de ejemplo ─────────────────────────────────
  await prisma.curso.upsert({
    where: { id: 'curso_induccion_general' },
    create: {
      id: 'curso_induccion_general',
      nombre: 'Inducción General — Molinos del Higuamo',
      descripcion:
        'Curso de bienvenida que presenta la historia, valores, políticas y normas de seguridad de la empresa.',
      duracionHoras: 4,
      tipo: 'induccion',
      modalidad: 'virtual',
      estado: 'activo',
    },
    update: {},
  }).catch(() => null);

  console.log('  ✅ Curso de inducción creado');

  // ── 5. Crear vacante de ejemplo ────────────────────────────────────────────
  const adminUser = await prisma.usuario.findUnique({
    where: { correo: 'admin@molinos.com' },
  });

  if (adminUser && deptProduccion) {
    const puesto = await prisma.puesto.create({
      data: {
        departamentoId: deptProduccion.id,
        nombrePuesto: 'Operador de Molino',
        descripcion: 'Responsable de la operación del equipo de molienda',
        salarioBase: 30000,
      },
    }).catch(() =>
      prisma.puesto.findFirst({ where: { nombrePuesto: 'Operador de Molino' } }) as any,
    );

    if (puesto) {
      await prisma.vacante.create({
        data: {
          departamentoId: deptProduccion.id,
          puestoId: puesto.id,
          titulo: 'Operador de Molino — Turno Nocturno',
          descripcion:
            'Buscamos operador para turno nocturno en nuestra planta de producción. Responsable del manejo y mantenimiento básico del equipo de molienda.',
          requisitosAcademicos: 'Bachiller técnico industrial o electromecánico',
          experienciaRequerida: '1 año en posiciones similares en industria de alimentos',
          habilidadesRequeridas: ['Operación de maquinaria industrial', 'Trabajo en equipo', 'Seguridad industrial'],
          ubicacion: 'San Pedro de Macorís',
          salarioOfrecido: 32000,
          estado: 'abierta',
          creadoPorUsuarioId: adminUser.id,
        },
      }).catch(() => null);
      console.log('  ✅ Vacante de ejemplo creada');
    }
  }

  console.log('\n🎉 Seed completado exitosamente!');
  console.log('\n📋 Credenciales de prueba:');
  console.log('  admin@molinos.com     → Admin123!     (Administrador)');
  console.log('  soporte@molinos.com   → Soporte123!   (Soporte Técnico)');
  console.log('  empleado@molinos.com  → Empleado123!  (Empleado)');
  console.log('  candidato@molinos.com → Candidato123! (Candidato)');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
