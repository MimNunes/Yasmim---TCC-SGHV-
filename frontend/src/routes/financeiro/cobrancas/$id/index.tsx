import { createFileRoute } from '@tanstack/react-router';
import { CobrancaDetalhe } from '../../../../pages/financeiro/CobrancaDetalhe';

export const Route = createFileRoute('/financeiro/cobrancas/$id/')({
  component: function RotaCobranca() {
    const { id } = Route.useParams();
    return <CobrancaDetalhe key={id} id={Number(id)} />;
  },
});
