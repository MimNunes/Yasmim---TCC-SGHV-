import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { InputText, SelectField } from '../../components/InputText';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useSalvarTutor, useTutor } from '../../hooks/useTutores';
import {
  formParaRequest,
  type TutorForm,
  tutorFormVazio,
  tutorParaForm,
  tutorSchema,
  UFS,
} from '../../schemas/tutor';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { mascaraCep, mascaraCpf, mascaraTelefone } from '../../utils/formatadores';

const CAMPOS = Object.keys(tutorFormVazio) as (keyof TutorForm)[];

// Cadastro (sem id) e edição (com id) de responsável — RF02, RN02, RN03.
export function ResponsavelForm({ id }: { id?: number }) {
  const { data: tutor, isLoading, isError, error, refetch } = useTutor(id);

  if (id && isLoading) return <Carregando />;
  if (id && isError)
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  // key: remonta o formulário com os valores carregados, em vez de sincronizá-los num efeito.
  return (
    <Formulario
      key={tutor?.id ?? 'novo'}
      id={id}
      valores={tutor ? tutorParaForm(tutor) : tutorFormVazio}
    />
  );
}

function Formulario({ id, valores }: { id?: number; valores: TutorForm }) {
  const navigate = useNavigate();
  const router = useRouter();
  const salvar = useSalvarTutor(id);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TutorForm>({ resolver: zodResolver(tutorSchema), defaultValues: valores });

  const enviar = handleSubmit((dados) =>
    salvar.mutate(formParaRequest(dados), {
      onSuccess: (salvo) => {
        toast.success(id ? 'Responsável atualizado.' : 'Responsável cadastrado.');
        navigate({ to: '/cadastros/responsaveis/$id', params: { id: String(salvo.id) } });
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS)) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <>
      <PageHeader
        icone="👤"
        titulo={id ? 'Editar responsável' : 'Novo responsável'}
        subtitulo={
          id
            ? 'Atualize os dados do responsável'
            : 'Preencha os dados para cadastrar um novo responsável'
        }
      />

      <form noValidate onSubmit={enviar} className="flex max-w-4xl flex-col gap-4">
        <Secao icone="👤" titulo="Dados pessoais">
          <div className="grid gap-4 md:grid-cols-2">
            <InputText
              label="Nome completo"
              obrigatorio
              placeholder="Ex.: Ana Paula Souza"
              erro={errors.nome?.message}
              wrapperClassName="md:col-span-2"
              {...register('nome')}
            />
            {/* Controller: a máscara reescreve o valor a cada tecla. */}
            <Controller
              name="cpf"
              control={control}
              render={({ field }) => (
                <InputText
                  label="CPF"
                  obrigatorio
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  erro={errors.cpf?.message}
                  {...field}
                  onChange={(e) => field.onChange(mascaraCpf(e.target.value))}
                />
              )}
            />
            <Controller
              name="telefone"
              control={control}
              render={({ field }) => (
                <InputText
                  label="Telefone"
                  obrigatorio
                  type="tel"
                  placeholder="(27) 99999-0000"
                  erro={errors.telefone?.message}
                  {...field}
                  onChange={(e) => field.onChange(mascaraTelefone(e.target.value))}
                />
              )}
            />
            <InputText
              label="E-mail"
              type="email"
              placeholder="responsavel@email.com"
              erro={errors.email?.message}
              wrapperClassName="md:col-span-2"
              {...register('email')}
            />
          </div>
        </Secao>

        <Secao icone="📍" titulo="Endereço">
          <div className="grid gap-4 md:grid-cols-6">
            <Controller
              name="cep"
              control={control}
              render={({ field }) => (
                <InputText
                  label="CEP"
                  inputMode="numeric"
                  placeholder="00000-000"
                  erro={errors.cep?.message}
                  wrapperClassName="md:col-span-2"
                  {...field}
                  onChange={(e) => field.onChange(mascaraCep(e.target.value))}
                />
              )}
            />
            <InputText
              label="Logradouro"
              placeholder="Rua, avenida…"
              erro={errors.logradouro?.message}
              wrapperClassName="md:col-span-4"
              {...register('logradouro')}
            />
            <InputText
              label="Número"
              erro={errors.numero?.message}
              wrapperClassName="md:col-span-1"
              {...register('numero')}
            />
            <InputText
              label="Complemento"
              erro={errors.complemento?.message}
              wrapperClassName="md:col-span-2"
              {...register('complemento')}
            />
            <InputText
              label="Bairro"
              erro={errors.bairro?.message}
              wrapperClassName="md:col-span-3"
              {...register('bairro')}
            />
            <InputText
              label="Cidade"
              placeholder="Serra"
              erro={errors.cidade?.message}
              wrapperClassName="md:col-span-4"
              {...register('cidade')}
            />
            <SelectField
              label="UF"
              erro={errors.uf?.message}
              wrapperClassName="md:col-span-2"
              {...register('uf')}
            >
              <option value="">Selecione…</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </SelectField>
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
            💾 Salvar responsável
          </Button>
        </div>
      </form>
    </>
  );
}
