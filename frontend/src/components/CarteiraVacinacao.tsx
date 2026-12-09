import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { useCarteiraVacinacao, useRegistrarVacinacao } from '../hooks/useVacinacoes';
import { DIAS_ALERTA_REFORCO, VACINAS_SUGERIDAS, type Vacinacao } from '../models/vacina';
import {
  formParaVacinacao,
  type VacinacaoForm,
  vacinacaoSchema,
  vacinacaoVazia,
} from '../schemas/vacina';
import { mensagemDeErro } from '../services/api';
import { aplicarErrosDoServidor } from '../utils/errosFormulario';
import { diasAte, formatarData, hojeIso } from '../utils/formatadores';
import { Button } from './Button';
import { InputText, TextAreaField } from './InputText';
import { Dialogo, Secao } from './ui';

// Carteira de vacinação do paciente (RF13, RN20) com a situação de cada reforço (RN21).
export function CarteiraVacinacao({ animalId, ativo }: { animalId: number; ativo: boolean }) {
  const { data, isLoading, isError, error } = useCarteiraVacinacao(animalId);
  const { temPerfil } = useAuth();
  const [registrando, setRegistrando] = useState(false);

  return (
    <Secao
      icone="💉"
      titulo="Carteira de vacinação"
      acoes={
        ativo &&
        temPerfil('Veterinario') && (
          <Button variant="outline" size="sm" onClick={() => setRegistrando(true)}>
            + Registrar vacina
          </Button>
        )
      }
    >
      {isLoading && <p className="text-sm text-muted">Carregando…</p>}
      {isError && <p className="text-sm text-danger">{mensagemDeErro(error)}</p>}
      {data?.length === 0 && <p className="text-sm text-muted">Nenhuma vacina registrada.</p>}
      {data && data.length > 0 && <TabelaVacinas vacinas={data} />}

      <Dialogo
        aberto={registrando}
        titulo="Registrar vacina"
        onFechar={() => setRegistrando(false)}
      >
        <RegistrarForm animalId={animalId} onConcluir={() => setRegistrando(false)} />
      </Dialogo>
    </Secao>
  );
}

// Tabela da carteira, também usada na área do tutor (somente leitura).
export function TabelaVacinas({ vacinas }: { vacinas: Vacinacao[] }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label="Carteira de vacinação" className="w-full text-left text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">Vacina</th>
            <th className="px-3 py-2 font-medium">Aplicação</th>
            <th className="px-3 py-2 font-medium">Lote</th>
            <th className="px-3 py-2 font-medium">Reforço</th>
            <th className="px-3 py-2 font-medium">Veterinário</th>
          </tr>
        </thead>
        <tbody>
          {vacinas.map((v) => (
            <tr key={v.id} className="border-t border-divider align-top">
              <td className="px-3 py-2 font-medium">
                {v.imunobiologico}
                {v.observacoes && (
                  <span className="block text-xs font-normal text-muted">{v.observacoes}</span>
                )}
              </td>
              <td className="px-3 py-2">{formatarData(v.dataAplicacao)}</td>
              <td className="px-3 py-2">{v.lote}</td>
              <td className="px-3 py-2 whitespace-nowrap">
                {formatarData(v.dataReforco)} <SituacaoReforco vacinacao={v} />
              </td>
              <td className="px-3 py-2">{v.veterinarioNome}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SituacaoReforco({
  vacinacao,
}: {
  vacinacao: Pick<Vacinacao, 'dataReforco'> & { reforcoAplicado?: boolean };
}) {
  const base = 'ml-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium';
  if (vacinacao.reforcoAplicado)
    return <span className={`${base} bg-surface-muted text-muted`}>Reforço aplicado</span>;
  const dias = diasAte(vacinacao.dataReforco);
  if (dias < 0)
    return (
      <span className={`${base} bg-danger-soft text-danger`}>
        Atrasado há {-dias} {dias === -1 ? 'dia' : 'dias'}
      </span>
    );
  if (dias <= DIAS_ALERTA_REFORCO)
    return (
      <span className={`${base} bg-warning-soft text-warning`}>
        {dias === 0 ? 'Vence hoje' : `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`}
      </span>
    );
  return <span className={`${base} bg-primary-soft text-primary-dark`}>Em dia</span>;
}

function RegistrarForm({ animalId, onConcluir }: { animalId: number; onConcluir: () => void }) {
  const registrar = useRegistrarVacinacao();
  const idSugestoes = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<VacinacaoForm>({
    resolver: zodResolver(vacinacaoSchema),
    defaultValues: vacinacaoVazia(),
  });

  const enviar = handleSubmit((f) =>
    registrar.mutate(formParaVacinacao(animalId, f), {
      onSuccess: (v) => {
        toast.success(`${v.imunobiologico} registrada. Reforço em ${formatarData(v.dataReforco)}.`);
        onConcluir();
      },
      onError: (erro) => {
        if (
          !aplicarErrosDoServidor(erro, setError, [
            'imunobiologico',
            'dataAplicacao',
            'lote',
            'dataReforco',
            'observacoes',
          ])
        )
          toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <form noValidate onSubmit={enviar} className="mt-3 grid grid-cols-2 gap-3">
      <InputText
        label="Imunobiológico (vacina)"
        obrigatorio
        wrapperClassName="col-span-2"
        list={idSugestoes}
        erro={errors.imunobiologico?.message}
        {...register('imunobiologico')}
      />
      <datalist id={idSugestoes}>
        {VACINAS_SUGERIDAS.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
      <InputText
        label="Data de aplicação"
        obrigatorio
        type="date"
        max={hojeIso()}
        erro={errors.dataAplicacao?.message}
        {...register('dataAplicacao')}
      />
      <InputText label="Lote" obrigatorio erro={errors.lote?.message} {...register('lote')} />
      <InputText
        label="Reforço previsto"
        obrigatorio
        type="date"
        wrapperClassName="col-span-2"
        erro={errors.dataReforco?.message}
        {...register('dataReforco')}
      />
      <TextAreaField
        label="Observações"
        wrapperClassName="col-span-2"
        rows={2}
        erro={errors.observacoes?.message}
        {...register('observacoes')}
      />
      <div className="col-span-2 flex justify-end gap-2">
        <Button variant="outline" onClick={onConcluir} disabled={registrar.isPending}>
          Voltar
        </Button>
        <Button type="submit" loading={registrar.isPending}>
          Registrar
        </Button>
      </div>
    </form>
  );
}
