import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { InputText, SelectField, TextAreaField } from '../../components/InputText';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useItemEstoque, useSalvarItemEstoque } from '../../hooks/useEstoque';
import { TIPO_ITEM_ROTULO, type TipoItemEstoque, UNIDADES_SUGERIDAS } from '../../models/estoque';
import {
  formParaItem,
  type ItemEstoqueForm as ItemForm,
  itemEstoqueSchema,
  itemEstoqueVazio,
  itemParaForm,
} from '../../schemas/estoque';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';

const CAMPOS = [
  'nome',
  'tipo',
  'principioAtivo',
  'concentracao',
  'unidade',
  'estoqueMinimo',
  'observacoes',
] as const;

// Cadastro e edição de item do estoque (RF07). O saldo não é editável: muda só por entradas e saídas.
export function ItemEstoqueForm({ id }: { id?: number }) {
  if (!id) return <Formulario valores={itemEstoqueVazio()} />;
  return <FormularioEdicao id={id} />;
}

function FormularioEdicao({ id }: { id: number }) {
  const { data: item, isLoading, isError, error, refetch } = useItemEstoque(id);
  if (isLoading) return <Carregando />;
  if (isError || !item)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;
  return <Formulario key={item.id} id={id} valores={itemParaForm(item)} />;
}

function Formulario({ id, valores }: { id?: number; valores: Partial<ItemForm> }) {
  const navigate = useNavigate();
  const router = useRouter();
  const salvar = useSalvarItemEstoque(id);
  const idUnidades = useId();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<ItemForm>({ resolver: zodResolver(itemEstoqueSchema), defaultValues: valores });
  const tipo = watch('tipo');

  const enviar = handleSubmit((dados) =>
    salvar.mutate(formParaItem(dados), {
      onSuccess: (item) => {
        toast.success(id ? 'Item atualizado.' : 'Item cadastrado. Registre a primeira entrada.');
        navigate({ to: '/estoque/$id', params: { id: String(item.id) } });
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS)) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <main className="flex-1 p-4 md:p-6">
      <PageHeader
        icone="💊"
        titulo={id ? 'Editar item do estoque' : 'Novo item do estoque'}
        subtitulo="Medicamento ou insumo controlado pela clínica"
      />

      <form noValidate onSubmit={enviar} className="flex max-w-4xl flex-col gap-4">
        <Secao icone="💊" titulo="Identificação">
          <div className="grid gap-4 md:grid-cols-4">
            <InputText
              label="Nome"
              obrigatorio
              wrapperClassName="md:col-span-2"
              placeholder="Ex.: Amoxicilina, Seringa 3 mL"
              erro={errors.nome?.message}
              {...register('nome')}
            />
            <SelectField label="Tipo" obrigatorio erro={errors.tipo?.message} {...register('tipo')}>
              {(Object.keys(TIPO_ITEM_ROTULO) as TipoItemEstoque[]).map((t) => (
                <option key={t} value={t}>
                  {TIPO_ITEM_ROTULO[t]}
                </option>
              ))}
            </SelectField>
            <InputText
              label="Concentração"
              placeholder={tipo === 'Medicamento' ? 'Ex.: 250 mg' : ''}
              erro={errors.concentracao?.message}
              {...register('concentracao')}
            />
            {tipo === 'Medicamento' && (
              <InputText
                label="Princípio ativo"
                wrapperClassName="md:col-span-4"
                erro={errors.principioAtivo?.message}
                {...register('principioAtivo')}
              />
            )}
          </div>
        </Secao>

        <Secao icone="📦" titulo="Controle">
          <div className="grid gap-4 md:grid-cols-2">
            <InputText
              label="Unidade de contagem"
              obrigatorio
              list={idUnidades}
              placeholder="Ex.: comprimidos, mL, frascos"
              erro={errors.unidade?.message}
              {...register('unidade')}
            />
            <datalist id={idUnidades}>
              {UNIDADES_SUGERIDAS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <InputText
              label="Estoque mínimo"
              obrigatorio
              inputMode="decimal"
              erro={errors.estoqueMinimo?.message}
              {...register('estoqueMinimo')}
            />
            <p className="text-xs text-muted md:col-span-2">
              O sistema alerta quando a quantidade dentro da validade atinge ou fica abaixo do
              mínimo (RN12). Lotes, validades e quantidades entram pelo registro de entrada.
            </p>
            <TextAreaField
              label="Observações"
              wrapperClassName="md:col-span-2"
              erro={errors.observacoes?.message}
              {...register('observacoes')}
            />
          </div>
        </Secao>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => router.history.back()}
            disabled={salvar.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={salvar.isPending}>
            💾 Salvar
          </Button>
        </div>
      </form>
    </main>
  );
}
