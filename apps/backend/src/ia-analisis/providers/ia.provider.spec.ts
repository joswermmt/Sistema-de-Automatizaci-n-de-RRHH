import { MockIAProvider } from './ia.provider';

describe('MockIAProvider', () => {
  let provider: MockIAProvider;

  beforeEach(() => {
    provider = new MockIAProvider();
  });

  it('debería calcular score y recomendación con compatibilidad alta', async () => {
    const textoCV = 'Tengo experiencia en Node.js, NestJS, TypeScript, Docker y bases de datos NoSQL.';
    const tituloVacante = 'Desarrollador Backend Senior';
    const habilidadesRequeridas = ['NestJS', 'TypeScript', 'Docker'];

    const resultado = await provider.analizarCV(textoCV, tituloVacante, habilidadesRequeridas);

    expect(resultado.puntuacionCompatibilidad).toBe(95);
    expect(resultado.recomendacion).toBe('Continuar');
    expect(resultado.habilidadesDetectadas).toEqual(['NestJS', 'TypeScript', 'Docker']);
    expect(resultado.experienciaDetectada).toContain('Experiencia laboral detectada');
    expect(resultado.formacionDetectada).toContain('No se detectó');
  });

  it('debería calcular score y recomendación con compatibilidad media (RevisarManual)', async () => {
    const textoCV = 'Tengo experiencia en TypeScript y Java.';
    const tituloVacante = 'Desarrollador Fullstack';
    const habilidadesRequeridas = ['NestJS', 'TypeScript', 'Docker'];

    const resultado = await provider.analizarCV(textoCV, tituloVacante, habilidadesRequeridas);

    // matchRatio = 1 / 3 = 0.333
    // score = 40 + 0.333 * 55 = 58
    expect(resultado.puntuacionCompatibilidad).toBe(58);
    expect(resultado.recomendacion).toBe('RevisarManual');
    expect(resultado.habilidadesDetectadas).toEqual(['TypeScript']);
  });

  it('debería calcular score y recomendación con compatibilidad baja (NoContinuar)', async () => {
    const textoCV = 'Trabajé como diseñador gráfico utilizando Photoshop e Illustrator.';
    const tituloVacante = 'Desarrollador Backend';
    const habilidadesRequeridas = ['NestJS', 'TypeScript', 'Docker'];

    const resultado = await provider.analizarCV(textoCV, tituloVacante, habilidadesRequeridas);

    // matchRatio = 0 / 3 = 0
    // score = 40 + 0 = 40
    expect(resultado.puntuacionCompatibilidad).toBe(40);
    expect(resultado.recomendacion).toBe('NoContinuar');
  });

  it('debería manejar habilidades requeridas vacías y retornar score por defecto', async () => {
    const textoCV = 'Estudié en la universidad.';
    const tituloVacante = 'Puesto General';
    const habilidadesRequeridas: string[] = [];

    const resultado = await provider.analizarCV(textoCV, tituloVacante, habilidadesRequeridas);

    // matchRatio default = 0.5
    // score = 40 + 0.5 * 55 = 68
    expect(resultado.puntuacionCompatibilidad).toBe(68);
    expect(resultado.recomendacion).toBe('RevisarManual');
    expect(resultado.formacionDetectada).toContain('Formación académica');
  });
});
