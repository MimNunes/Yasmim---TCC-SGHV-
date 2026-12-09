import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { PacienteForm } from '../../../pages/pacientes/PacienteForm';

export const Route = createFileRoute('/cadastros/pacientes/novo')({
  // tutorId: vem do detalhe do responsável ("+ Novo paciente") e fixa o vínculo (RN01).
  validateSearch: z.object({ tutorId: z.number().int().positive().optional().catch(undefined) }),
  component: function RotaNovoPaciente() {
    const { tutorId } = Route.useSearch();
    return <PacienteForm key={tutorId ?? 'livre'} tutorId={tutorId} />;
  },
});
