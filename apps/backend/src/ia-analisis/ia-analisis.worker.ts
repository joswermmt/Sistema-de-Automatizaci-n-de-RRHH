import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { IaAnalisisService, IA_ANALISIS_QUEUE } from './ia-analisis.service';

interface AnalisisCVJob {
  analisisId: string;
  candidatoId: string;
  documentoId: string;
  vacanteId?: string;
}

@Processor(IA_ANALISIS_QUEUE)
export class IaAnalisisWorker {
  private readonly logger = new Logger(IaAnalisisWorker.name);

  constructor(private readonly iaAnalisisService: IaAnalisisService) {}

  @Process('analizar-cv')
  async handleAnalizarCV(job: Job<AnalisisCVJob>): Promise<void> {
    const { analisisId, candidatoId, documentoId, vacanteId } = job.data;

    this.logger.log(
      `Procesando job ${job.id}: análisis ${analisisId} para candidato ${candidatoId}`,
    );

    await this.iaAnalisisService.procesarAnalisis(
      analisisId,
      candidatoId,
      documentoId,
      vacanteId,
    );

    this.logger.log(`Job ${job.id} completado exitosamente`);
  }
}
