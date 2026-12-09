import { createFileRoute } from '@tanstack/react-router';
import { Recibo } from '../../../../pages/financeiro/Recibo';

export const Route = createFileRoute('/financeiro/cobrancas/$id/recibo')({
  component: function RotaRecibo() {
    const { id } = Route.useParams();
    return <Recibo key={id} id={Number(id)} />;
  },
});
