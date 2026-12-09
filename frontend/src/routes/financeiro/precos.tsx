import { createFileRoute } from '@tanstack/react-router';
import { Precos } from '../../pages/financeiro/Precos';

export const Route = createFileRoute('/financeiro/precos')({ component: Precos });
