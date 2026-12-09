import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { Controller, type Resolver, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/Button';
import { InputText, SelectField } from '../../components/InputText';
import { Carregando, ErroCarregamento, PageHeader, Secao } from '../../components/ui';
import { useFuncionario, useSalvarFuncionario } from '../../hooks/useFuncionarios';
import {
  CARGOS,
  DEPARTAMENTOS,
  MODULOS_DO_PERFIL,
  PERFIL_ROTULO,
  type PerfilFuncionario,
  SEXO_PESSOA_ROTULO,
  TIPO_CONTRATO_ROTULO,
} from '../../models/funcionario';
import {
  type FuncionarioFormValores,
  formParaRequest,
  funcionarioCadastroSchema,
  funcionarioEdicaoSchema,
  funcionarioFormVazio,
  funcionarioParaForm,
} from '../../schemas/funcionario';
import { UFS } from '../../schemas/tutor';
import { mensagemDeErro } from '../../services/api';
import { aplicarErrosDoServidor } from '../../utils/errosFormulario';
import { hojeIso, mascaraCep, mascaraCpf, mascaraTelefone } from '../../utils/formatadores';

const CAMPOS = [...Object.keys(funcionarioFormVazio), 'perfil'] as (keyof FuncionarioFormValores)[];
const PERFIS = Object.keys(PERFIL_ROTULO) as PerfilFuncionario[];

// Cadastro e edição de funcionário — RF09. Protótipo: Latex/imagens/Diagramas/"Cadastro Funcionário.png".
export function FuncionarioForm({ id }: { id?: number }) {
  const { data: funcionario, isLoading, isError, error, refetch } = useFuncionario(id);

  if (id && isLoading) return <Carregando />;
  if (id && (isError || !funcionario))
    return <ErroCarregamento mensagem={mensagemDeErro(error)} onTentarNovamente={refetch} />;

  return (
    <Formulario
      key={funcionario?.id ?? 'novo'}
      id={id}
      valores={
        funcionario
          ? funcionarioParaForm(funcionario)
          : (funcionarioFormVazio as FuncionarioFormValores)
      }
    />
  );
}

// Inclui o valor atual mesmo que ele não esteja na lista sugerida (ex.: cargo antigo).
const opcoesCom = (lista: string[], atual: string) =>
  atual && !lista.includes(atual) ? [atual, ...lista] : lista;

function Formulario({ id, valores }: { id?: number; valores: FuncionarioFormValores }) {
  const navigate = useNavigate();
  const router = useRouter();
  const salvar = useSalvarFuncionario(id);
  const edicao = !!id;

  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<FuncionarioFormValores>({
    resolver: zodResolver(
      edicao ? funcionarioEdicaoSchema : funcionarioCadastroSchema,
    ) as Resolver<FuncionarioFormValores>,
    defaultValues: valores,
  });
  const perfil = watch('perfil');

  const enviar = handleSubmit((dados) =>
    salvar.mutate(formParaRequest(dados), {
      onSuccess: (salvo) => {
        toast.success(edicao ? 'Funcionário atualizado.' : 'Funcionário cadastrado.');
        navigate({ to: '/cadastros/funcionarios/$id', params: { id: String(salvo.id) } });
      },
      onError: (erro) => {
        if (!aplicarErrosDoServidor(erro, setError, CAMPOS)) toast.error(mensagemDeErro(erro));
      },
    }),
  );

  return (
    <>
      <PageHeader
        icone="🪪"
        titulo={edicao ? 'Editar funcionário' : 'Novo funcionário'}
        subtitulo={
          edicao
            ? 'Atualize os dados do membro da equipe'
            : 'Preencha os dados para cadastrar um novo membro da equipe'
        }
      />

      <form noValidate onSubmit={enviar} className="flex max-w-5xl flex-col gap-4">
        <Secao icone="👤" titulo="Dados pessoais">
          {/* TODO: envio de foto (protótipo) depende de armazenamento de arquivos — previsto com os exames (RF15). */}
          <div className="grid gap-4 md:grid-cols-4">
            <InputText
              label="Nome completo"
              obrigatorio
              placeholder="Ex.: Ana Paula Souza"
              erro={errors.nome?.message}
              wrapperClassName="md:col-span-4"
              {...register('nome')}
            />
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
            <InputText
              label="RG"
              placeholder="00.000.000-0"
              erro={errors.rg?.message}
              {...register('rg')}
            />
            <InputText
              label="Data de nascimento"
              type="date"
              max={hojeIso()}
              erro={errors.dataNascimento?.message}
              {...register('dataNascimento')}
            />
            <SelectField label="Sexo" erro={errors.sexo?.message} {...register('sexo')}>
              <option value="">Selecione…</option>
              {Object.entries(SEXO_PESSOA_ROTULO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </SelectField>
          </div>
        </Secao>

        <Secao icone="🪪" titulo="Dados profissionais">
          <div className="grid gap-4 md:grid-cols-3">
            <SelectField
              label="Cargo"
              obrigatorio
              erro={errors.cargo?.message}
              {...register('cargo')}
            >
              <option value="">Selecione…</option>
              {opcoesCom(CARGOS, valores.cargo).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Departamento"
              erro={errors.departamento?.message}
              {...register('departamento')}
            >
              <option value="">Selecione…</option>
              {opcoesCom(DEPARTAMENTOS, valores.departamento).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Tipo de contrato"
              erro={errors.tipoContrato?.message}
              {...register('tipoContrato')}
            >
              <option value="">Selecione…</option>
              {Object.entries(TIPO_CONTRATO_ROTULO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </SelectField>
            <InputText
              label="Data de admissão"
              obrigatorio
              type="date"
              erro={errors.dataAdmissao?.message}
              {...register('dataAdmissao')}
            />
            <InputText
              label="Carga horária semanal (h)"
              inputMode="numeric"
              placeholder="Ex.: 40"
              erro={errors.cargaHoraria?.message}
              {...register('cargaHoraria')}
            />
            <InputText
              label="Salário (R$)"
              inputMode="decimal"
              placeholder="0,00"
              erro={errors.salario?.message}
              {...register('salario')}
            />
            <InputText
              label="CRMV (se veterinário)"
              obrigatorio={perfil === 'Veterinario'}
              placeholder="CRMV-ES 00000"
              erro={errors.crmv?.message}
              {...register('crmv')}
            />
            <InputText
              label="Especialidade"
              placeholder="Ex.: Clínica geral, Ortopedia"
              erro={errors.especialidade?.message}
              {...register('especialidade')}
            />
            <label className="flex cursor-pointer items-center gap-2 self-end pb-3 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary-dark"
                {...register('atendeCirurgia')}
              />
              Atende cirurgias
            </label>
          </div>
        </Secao>

        <Secao icone="🔐" titulo="Perfil de acesso">
          <fieldset>
            <legend className="mb-3 text-xs font-medium text-muted">
              Define o que o funcionário pode acessar no sistema (RF10){' '}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
            </legend>
            <div className="grid gap-3 md:grid-cols-3">
              {PERFIS.map((p) => (
                <label
                  key={p}
                  className={`flex cursor-pointer flex-col gap-2 rounded-2xl border p-4 transition-colors ${
                    perfil === p
                      ? 'border-primary bg-primary-soft'
                      : 'border-border hover:bg-surface-muted'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    {/* Nome acessível = só o perfil; os módulos entram como descrição. */}
                    <input
                      type="radio"
                      value={p}
                      aria-label={PERFIL_ROTULO[p]}
                      aria-describedby={`modulos-${p}`}
                      className="size-4 accent-primary-dark"
                      {...register('perfil')}
                    />
                    {PERFIL_ROTULO[p]}
                  </span>
                  <span id={`modulos-${p}`} className="flex flex-wrap gap-1">
                    {MODULOS_DO_PERFIL[p].map((m) => (
                      <span
                        key={m}
                        className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted"
                      >
                        {m}
                      </span>
                    ))}
                  </span>
                </label>
              ))}
            </div>
            {errors.perfil && <p className="mt-2 text-xs text-danger">{errors.perfil.message}</p>}
          </fieldset>
        </Secao>

        <Secao icone="📞" titulo="Contato & endereço">
          <div className="grid gap-4 md:grid-cols-6">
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
                  wrapperClassName="md:col-span-2"
                  {...field}
                  onChange={(e) => field.onChange(mascaraTelefone(e.target.value))}
                />
              )}
            />
            <InputText
              label="E-mail (login)"
              obrigatorio
              type="email"
              autoComplete="off"
              placeholder="funcionario@vetcare.com.br"
              erro={errors.email?.message}
              wrapperClassName="md:col-span-4"
              {...register('email')}
            />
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
              label="Cidade"
              placeholder="Vila Velha"
              erro={errors.cidade?.message}
              wrapperClassName="md:col-span-3"
              {...register('cidade')}
            />
            <SelectField label="UF" erro={errors.uf?.message} {...register('uf')}>
              <option value="">—</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </SelectField>
          </div>
        </Secao>

        {!edicao && (
          <Secao icone="🔑" titulo="Senha inicial">
            <div className="grid gap-4 md:grid-cols-2">
              <InputText
                label="Senha"
                obrigatorio
                type="password"
                autoComplete="new-password"
                erro={errors.senha?.message}
                {...register('senha')}
              />
              <InputText
                label="Confirmar senha"
                obrigatorio
                type="password"
                autoComplete="new-password"
                erro={errors.confirmacaoSenha?.message}
                {...register('confirmacaoSenha')}
              />
            </div>
            <p className="mt-3 text-xs text-muted">
              Mínimo de 8 caracteres, com letra maiúscula, minúscula e número. Informe a senha ao
              funcionário pessoalmente.
            </p>
          </Secao>
        )}

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => router.history.back()}
            disabled={salvar.isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={salvar.isPending}>
            💾 Salvar funcionário
          </Button>
        </div>
      </form>
    </>
  );
}
