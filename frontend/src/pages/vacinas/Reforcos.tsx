import { Link } from '@tanstack/react-router';
import { SituacaoReforco } from '../../components/CarteiraVacinacao';
import { SelectField } from '../../components/InputText';
import { Carregando, ErroCarregamento, PageHeader } from '../../components/ui';
import { useReforcosPendentes } from '../../hooks/useVacinacoes';
import { DIAS_ALERTA_REFORCO } from '../../models/vacina';
import { mensagemDeErro } from '../../services/api';
import { formatarData, formatarTelefone } from '../../utils/formatadores';

// RN21: reforços de vacina a vencer (e atrasados), para a equipe contatar o responsável.
// O aviso automático por e-mail/SMS seria do RF12, fora do escopo. Sem protótipo.
const PERIODOS = [7, 15, DIAS_ALERTA_REFORCO, 60, 90];

export function Reforcos({
  dias,
  onMudarDias,
}: {
  dias: number;
  onMudarDias: (dias: number) => void;
}) {
  const { data, isLoading, isError, error, refetch } = useReforcosPendentes(dias);

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="💉"
        titulo="Vacinas: reforços a vencer"
        subtitulo="Reforços atrasados e os que vencem no período, para avisar os responsáveis"
      />

      <div className="mb-4 max-w-xs">
        <SelectField
          label="Vencendo nos próximos"
          value={dias}
          onChange={(e) => onMudarDias(Number(e.target.value))}
        >
          {PERIODOS.map((d) => (
            <option key={d} value={d}>
              {d} dias{d === DIAS_ALERTA_REFORCO ? ' (padrão)' : ''}
            </option>
          ))}
        </SelectField>
      </div>

      {isLoading && <Carregando />}
      {isError && <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />}
      {data && (
        <div className="rounded-3xl bg-surface p-2">
          {data.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              Nenhum reforço pendente no período.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table aria-label="Reforços a vencer" className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reforço</th>
                    <th className="px-4 py-3 font-medium">Vacina</th>
                    <th className="px-4 py-3 font-medium">Paciente</th>
                    <th className="px-4 py-3 font-medium">Responsável</th>
                    <th className="px-4 py-3 font-medium">Última dose</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr
                      key={r.vacinacaoId}
                      className="border-t border-divider hover:bg-surface-muted"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatarData(r.dataReforco)}
                        <SituacaoReforco vacinacao={r} />
                      </td>
                      <td className="px-4 py-3 font-medium">{r.imunobiologico}</td>
                      <td className="px-4 py-3">
                        <Link
                          to="/cadastros/pacientes/$id"
                          params={{ id: String(r.animalId) }}
                          className="hover:text-primary-dark hover:underline"
                        >
                          {r.animalNome}
                        </Link>
                        <span className="block text-xs text-muted">{r.animalEspecie}</span>
                      </td>
                      <td className="px-4 py-3">
                        {r.tutorNome}
                        <span className="block text-xs text-muted">
                          {formatarTelefone(r.tutorTelefone)}
                        </span>
                      </td>
                      <td className="px-4 py-3">{formatarData(r.dataAplicacao)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
