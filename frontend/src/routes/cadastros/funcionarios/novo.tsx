import { createFileRoute } from '@tanstack/react-router';
import { FuncionarioForm } from '../../../pages/funcionarios/FuncionarioForm';

export const Route = createFileRoute('/cadastros/funcionarios/novo')({
  component: () => <FuncionarioForm />,
});
