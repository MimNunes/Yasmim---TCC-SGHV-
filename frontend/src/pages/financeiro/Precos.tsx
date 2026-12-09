import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { InputText } from '../../components/InputText';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { usePrecos, useSalvarPreco } from '../../hooks/useFinanceiro';
import { TIPO_CONSULTA_ROTULO } from '../../models/consulta';
import { formatarMoeda, type PrecoAtendimento, paraValor } from '../../models/financeiro';
import { precoSchema } from '../../schemas/financeiro';
import { mensagemDeErro } from '../../services/api';

// Tabela de preços por tipo de atendimento: valor da cobrança gerada no encerramento (RN15).
// O administrador edita; o atendente consulta.
export function Precos() {
  const { data, isLoading, isError, error, refetch } = usePrecos();
  const { temPerfil } = useAuth();
  const administrador = temPerfil('Administrador');

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="🏷️"
        titulo="Tabela de preços"
        subtitulo="Valor cobrado por tipo de atendimento ao encerrar o prontuário (RN15)"
        acoes={
          <Link
            to="/financeiro"
            className="self-center text-sm font-medium text-primary-dark hover:underline"
          >
            ← Financeiro
          </Link>
        }
      />
      <div className="max-w-2xl">
        <Secao icone="🏷️" titulo="Atendimentos">
          {isLoading && <Carregando />}
          {isError && (
            <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />
          )}
          {data && (
            <ul aria-label="Preços" className="divide-y divide-divider">
              {data.map((p) =>
                administrador ? (
                  // key com o valor: a linha se recria quando o preço salvo volta da API (sem reset()).
                  <LinhaEditavel key={`${p.tipoConsulta}-${p.valor}`} preco={p} />
                ) : (
                  <li key={p.tipoConsulta} className="flex justify-between py-3 text-sm">
                    <span>{TIPO_CONSULTA_ROTULO[p.tipoConsulta]}</span>
                    <strong>{formatarMoeda(p.valor)}</strong>
                  </li>
                ),
              )}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">
            Medicamentos, exames e outros serviços entram na cobrança como itens avulsos.
          </p>
        </Secao>
      </div>
    </main>
  );
}

function LinhaEditavel({ preco: p }: { preco: PrecoAtendimento }) {
  const salvar = useSalvarPreco();
  const rotulo = TIPO_CONSULTA_ROTULO[p.tipoConsulta];
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ valor: string }>({
    resolver: zodResolver(precoSchema),
    defaultValues: { valor: p.valor.toFixed(2).replace('.', ',') },
  });

  const enviar = handleSubmit((f) =>
    salvar.mutate(
      { tipo: p.tipoConsulta, valor: paraValor(f.valor) },
      {
        onSuccess: (salvo) => {
          toast.success(`${rotulo}: ${formatarMoeda(salvo.valor)}.`);
        },
        onError: (erro) => toast.error(mensagemDeErro(erro)),
      },
    ),
  );

  return (
    <li>
      <form
        noValidate
        onSubmit={enviar}
        className="grid grid-cols-[1fr_10rem_auto] items-start gap-2 py-3"
      >
        <span className="pt-8 text-sm font-medium">{rotulo}</span>
        <InputText
          label={`Preço de ${rotulo} (R$)`}
          inputMode="decimal"
          erro={errors.valor?.message}
          {...register('valor')}
        />
        <Button type="submit" variant="outline" className="mt-5" loading={salvar.isPending}>
          Salvar
        </Button>
      </form>
    </li>
  );
}
