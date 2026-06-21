import { Injectable, Logger } from '@nestjs/common';

export interface AnalisisIAResult {
  habilidadesDetectadas: string[];
  experienciaDetectada: string;
  formacionDetectada: string;
  puntuacionCompatibilidad: number;
  recomendacion: 'Continuar' | 'NoContinuar' | 'RevisarManual';
  observacionesIA: string;
}

/**
 * Interfaz que deben implementar todos los proveedores de IA.
 * Actualmente: MockIAProvider (default) | AnthropicIAProvider (cuando se configure ANTHROPIC_API_KEY)
 */
export abstract class IAProvider {
  abstract analizarCV(
    textoCV: string,
    tituloVacante: string,
    habilidadesRequeridas: string[],
  ): Promise<AnalisisIAResult>;
}

/**
 * Proveedor MOCK — devuelve un análisis plausible generado localmente.
 * Reemplazar por AnthropicIAProvider cuando se configure la API key.
 */
@Injectable()
export class MockIAProvider extends IAProvider {
  private readonly logger = new Logger(MockIAProvider.name);

  async analizarCV(
    textoCV: string,
    tituloVacante: string,
    habilidadesRequeridas: string[],
  ): Promise<AnalisisIAResult> {
    this.logger.log(
      `[MOCK] Analizando CV para vacante: ${tituloVacante} (${textoCV.length} caracteres)`,
    );

    // Simulación de extracción de habilidades del texto
    const palabrasCV = textoCV.toLowerCase();
    const habilidadesEncontradas = habilidadesRequeridas.filter((h) =>
      palabrasCV.includes(h.toLowerCase()),
    );

    // Score basado en coincidencia de habilidades
    const matchRatio = habilidadesRequeridas.length > 0
      ? habilidadesEncontradas.length / habilidadesRequeridas.length
      : 0.5;

    const score = Math.min(95, Math.round(40 + matchRatio * 55));

    // Análisis básico del texto
    const tieneExperiencia =
      palabrasCV.includes('experiencia') || palabrasCV.includes('trabajé') || palabrasCV.includes('empresa');
    const tieneFormacion =
      palabrasCV.includes('universidad') ||
      palabrasCV.includes('bachiller') ||
      palabrasCV.includes('licenciatura');

    const recomendacion: AnalisisIAResult['recomendacion'] =
      score >= 75 ? 'Continuar' : score >= 50 ? 'RevisarManual' : 'NoContinuar';

    // Simular pequeño delay para parecer real
    await new Promise((r) => setTimeout(r, 500));

    return {
      habilidadesDetectadas: habilidadesEncontradas.length > 0
        ? habilidadesEncontradas
        : ['Trabajo en equipo', 'Comunicación'],
      experienciaDetectada: tieneExperiencia
        ? 'Experiencia laboral detectada en el CV'
        : 'Sin experiencia laboral explícita detectada',
      formacionDetectada: tieneFormacion
        ? 'Formación académica detectada'
        : 'No se detectó formación académica formal',
      puntuacionCompatibilidad: score,
      recomendacion,
      observacionesIA: `[MODO MOCK] Análisis generado automáticamente. Score de compatibilidad: ${score}/100. ` +
        `Se detectaron ${habilidadesEncontradas.length}/${habilidadesRequeridas.length} habilidades requeridas. ` +
        `Para análisis real, configure ANTHROPIC_API_KEY en las variables de entorno.`,
    };
  }
}
