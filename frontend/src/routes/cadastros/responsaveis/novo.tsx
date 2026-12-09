import { createFileRoute } from '@tanstack/react-router';
import { ResponsavelForm } from '../../../pages/responsaveis/ResponsavelForm';

export const Route = createFileRoute('/cadastros/responsaveis/novo')({
  component: () => <ResponsavelForm />,
});
