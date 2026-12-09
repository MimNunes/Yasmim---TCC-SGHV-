import { createFileRoute } from '@tanstack/react-router';
import { Internacoes } from '../../pages/internacoes/Internacoes';

export const Route = createFileRoute('/internacoes/')({ component: Internacoes });
