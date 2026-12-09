import { createFileRoute } from '@tanstack/react-router';
import { ReceitaImpressa } from '../../pages/receituarios/ReceitaImpressa';

export const Route = createFileRoute('/receituarios/$id')({
  component: function RotaReceituario() {
    const { id } = Route.useParams();
    return <ReceitaImpressa key={id} id={Number(id)} />;
  },
});
