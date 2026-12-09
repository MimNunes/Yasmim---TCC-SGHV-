import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

// Política de privacidade (LGPD, art. 9º: informações claras sobre o tratamento dos dados).
// Texto-modelo: a clínica que implantar o sistema completa o nome do controlador e o contato do encarregado.
export function PoliticaPrivacidade() {
  const { autenticado } = useAuth();

  return (
    <div className="min-h-full bg-background">
      <header className="flex h-14 items-center justify-between bg-primary px-4">
        <Link
          to="/"
          aria-label="VetCare — início"
          className="rounded-lg bg-primary-dark px-3 py-1.5 text-on-brand"
        >
          <Logo />
        </Link>
        <Link
          to={autenticado ? '/' : '/login'}
          className="rounded-lg bg-surface px-3 py-1.5 text-sm font-semibold text-primary-dark"
        >
          {autenticado ? 'Voltar ao sistema' : 'Ir para o login'}
        </Link>
      </header>

      <main className="mx-auto max-w-3xl p-4 md:p-8">
        <h1 className="text-2xl font-bold">Política de privacidade</h1>
        <p className="mt-2 text-sm text-muted">
          Como o VetCare trata os dados pessoais de tutores e funcionários, conforme a Lei Geral de
          Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018).
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <Bloco titulo="Quem trata os dados">
            <p>
              A clínica ou o hospital veterinário que utiliza o VetCare é o controlador dos dados
              pessoais. Dúvidas e pedidos sobre os seus dados devem ser feitos à recepção, que os
              encaminha ao encarregado pelo tratamento de dados indicado pela clínica.
            </p>
          </Bloco>

          <Bloco titulo="Quais dados são coletados">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Tutores (responsáveis):</strong> nome, CPF, telefone, e-mail e endereço.
              </li>
              <li>
                <strong>Animais:</strong> dados de cadastro, consultas, prontuários, exames,
                receituários, vacinas e internações.
              </li>
              <li>
                <strong>Financeiro:</strong> cobranças, pagamentos e recibos.
              </li>
              <li>
                <strong>Funcionários:</strong> dados pessoais e profissionais do cadastro e dados de
                acesso ao sistema.
              </li>
            </ul>
            <p className="mt-2">
              Senhas são guardadas apenas em forma de resumo criptográfico (<em>hash</em>), e não é
              possível lê-las.
            </p>
          </Bloco>

          <Bloco titulo="Para que os dados são usados">
            <p>
              Para agendar e realizar os atendimentos, manter o prontuário e o histórico dos
              animais, emitir receitas, cobranças e recibos, e permitir que o tutor acompanhe os
              próprios animais na área do tutor. Os dados são tratados para a execução do serviço
              contratado e para o cumprimento de obrigações legais e regulatórias da clínica (LGPD,
              art. 7º, II e V). Os dados não são vendidos nem compartilhados com terceiros para fins
              de propaganda.
            </p>
          </Bloco>

          <Bloco titulo="Quem tem acesso">
            <p>
              Cada funcionário acessa somente o que o seu perfil permite (administrador, veterinário
              ou atendente), e o tutor vê somente os próprios dados e os dos seus animais. A
              comunicação com o sistema é criptografada, e os dados pessoais não são gravados nos
              registros de erro.
            </p>
          </Bloco>

          <Bloco titulo="Por quanto tempo os dados são guardados">
            <p>
              Enquanto houver relacionamento com a clínica. Depois disso, os registros clínicos e
              financeiros podem ser conservados para o cumprimento de obrigações legais e
              regulatórias (LGPD, art. 16, I), mas, a pedido do titular, deixam de identificá-lo: o
              nome, o CPF, o telefone, o e-mail e o endereço são apagados (anonimização).
            </p>
          </Bloco>

          <Bloco titulo="Seus direitos">
            <p>A LGPD (art. 18) garante ao titular, entre outros, os direitos de:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong>confirmar e acessar</strong> os dados e <strong>receber uma cópia</strong>{' '}
                deles — o tutor com acesso ao sistema baixa a cópia em “Minha área”; os demais a
                pedem na recepção;
              </li>
              <li>
                <strong>corrigir</strong> dados incompletos, inexatos ou desatualizados — pedido
                feito na recepção;
              </li>
              <li>
                <strong>pedir a eliminação</strong> dos dados — atendida por anonimização, depois de
                quitadas as cobranças e encerrados os atendimentos em andamento;
              </li>
              <li>
                <strong>obter informações</strong> sobre o uso e o compartilhamento dos dados.
              </li>
            </ul>
          </Bloco>
        </div>
      </main>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-surface p-6 text-sm leading-relaxed shadow-sm">
      <h2 className="mb-2 text-base font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}
