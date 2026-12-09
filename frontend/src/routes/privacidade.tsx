import { createFileRoute } from '@tanstack/react-router';
import { PoliticaPrivacidade } from '../pages/PoliticaPrivacidade';

// Pública: o titular consulta a política antes de entrar no sistema (LGPD, art. 9º).
export const Route = createFileRoute('/privacidade')({ component: PoliticaPrivacidade });
