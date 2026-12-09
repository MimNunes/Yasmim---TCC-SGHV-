// Dados de demonstração (capturas de tela da monografia e defesa), cadastrados pela API.
// Use num banco separado (ex.: vetcaredb_demo) — ver scripts/demo/README.md.
//
//   node scripts/demo/semear-demo.ts
//
// Requer a API (apontando para o banco de demonstração) e o Vite (proxy /api) em execução.
// O administrador é o de desenvolvimento (User Secrets SeedAdmin), lido como nos testes E2E.
// As senhas abaixo são só de demonstração.

import { execSync } from 'node:child_process';
import { SENHAS_DEMO } from './acessos.ts';

const BASE = process.env.DEMO_URL ?? 'http://localhost:5173/api';

function segredo(chave: string) {
  const saida = execSync('dotnet user-secrets list --project ../backend/VetCareApi', {
    encoding: 'utf-8',
  });
  return saida
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${chave} = `))
    ?.slice(chave.length + 3)
    .trim();
}

async function chamar<T>(metodo: string, caminho: string, token: string | null, corpo?: unknown) {
  const resposta = await fetch(`${BASE}${caminho}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  if (!resposta.ok) throw new Error(`${metodo} ${caminho} → ${resposta.status}: ${texto}`);
  return (texto ? JSON.parse(texto) : undefined) as T;
}

const login = async (email: string, senha: string) =>
  (await chamar<{ accessToken: string }>('POST', '/Auth/login', null, { email, senha }))
    .accessToken;

// CPF válido aleatório.
function cpf() {
  const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  for (const n of [10, 11]) {
    const resto = (d.reduce((acc, x, i) => acc + x * (n - i), 0) * 10) % 11;
    d.push(resto === 10 ? 0 : resto);
  }
  return d.join('');
}

const fuso = { timeZone: 'America/Sao_Paulo' } as const;
const dataBrasilia = (d: Date) => d.toLocaleDateString('en-CA', fuso);
const hoje = () => dataBrasilia(new Date());
function diaRelativo(n: number) {
  const d = new Date(`${hoje()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
// Horário de Brasília daqui a N minutos, arredondado para múltiplo de 5.
function agoraMais(minutos: number) {
  const d = new Date(Date.now() + minutos * 60_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  const hora = d.toLocaleTimeString('en-GB', { ...fuso, hour: '2-digit', minute: '2-digit' });
  return `${dataBrasilia(d)}T${hora}:00`;
}

async function main() {
  const adminToken = await login(
    segredo('SeedAdmin:Email') ?? '',
    segredo('SeedAdmin:Senha') ?? '',
  );

  const existentes = await chamar<{ total: number }>(
    'GET',
    '/Tutores?busca=Maria%20da%20Silva',
    adminToken,
  );
  if (existentes.total > 0) {
    console.log('Dados de demonstração já cadastrados neste banco.');
    return;
  }

  // Equipe
  const funcionario = (
    nome: string,
    acesso: { email: string; senha: string },
    perfil: string,
    extra: object,
  ) =>
    chamar<{ id: number }>('POST', '/Funcionarios', adminToken, {
      nome,
      cpf: cpf(),
      email: acesso.email,
      senha: acesso.senha,
      perfil,
      telefone: '27998765432',
      dataAdmissao: '2024-02-01',
      cidade: 'Serra',
      uf: 'ES',
      ...extra,
    });
  await funcionario('Mariana Alves', SENHAS_DEMO.administradora, 'Administrador', {
    cargo: 'Gerente administrativa',
  });
  const carlos = await funcionario('Dr. Carlos Mendes', SENHAS_DEMO.veterinario, 'Veterinario', {
    cargo: 'Médico-veterinário',
    crmv: 'CRMV-ES 12345',
    especialidade: 'Clínica geral',
    atendeCirurgia: true,
  });
  const ana = await funcionario('Dra. Ana Ribeiro', SENHAS_DEMO.veterinaria, 'Veterinario', {
    cargo: 'Médica-veterinária',
    crmv: 'CRMV-ES 23456',
    especialidade: 'Dermatologia',
  });
  await funcionario('Juliana Costa', SENHAS_DEMO.atendente, 'Atendente', {
    cargo: 'Recepcionista',
  });
  const tokenCarlos = await login(SENHAS_DEMO.veterinario.email, SENHAS_DEMO.veterinario.senha);
  const tokenAna = await login(SENHAS_DEMO.veterinaria.email, SENHAS_DEMO.veterinaria.senha);
  // A recepção registra os resultados que chegam do laboratório.
  const tokenJuliana = await login(SENHAS_DEMO.atendente.email, SENHAS_DEMO.atendente.senha);

  // Responsáveis e pacientes (nomes dos protótipos)
  const tutor = (nome: string, telefone: string, email?: string) =>
    chamar<{ id: number }>('POST', '/Tutores', adminToken, {
      nome,
      cpf: cpf(),
      telefone,
      email,
      cep: '29160000',
      logradouro: 'Rua das Palmeiras',
      numero: String(100 + Math.floor(Math.random() * 800)),
      bairro: 'Laranjeiras',
      cidade: 'Serra',
      uf: 'ES',
    });
  const maria = await tutor('Maria da Silva', '27999990000', SENHAS_DEMO.tutora.email);
  const carlosF = await tutor('Carlos Ferreira', '27998881111');
  const fernanda = await tutor('Fernanda Lima', '27997772222');
  const joao = await tutor('João Melo', '27996663333');
  const anaS = await tutor('Ana Souza', '27995554444');
  const pedro = await tutor('Pedro Alves', '27994445555');
  const luciana = await tutor('Luciana Costa', '27993336666');

  const animal = (
    tutorId: number,
    nome: string,
    especie: string,
    raca: string,
    sexo: 'Macho' | 'Femea',
    dataNascimento: string,
    peso: number,
    extra: object = {},
  ) =>
    chamar<{ id: number }>('POST', '/Animais', adminToken, {
      tutorId,
      nome,
      especie,
      raca,
      sexo,
      dataNascimento,
      peso,
      ...extra,
    });
  const rex = await animal(
    maria.id,
    'Rex',
    'Canina',
    'Golden Retriever',
    'Macho',
    '2023-03-12',
    28.4,
    {
      microchip: '985141002345678',
      alergias: 'Dipirona',
    },
  );
  const duque = await animal(maria.id, 'Duque', 'Canina', 'Dachshund', 'Macho', '2020-07-02', 9.1);
  const thor = await animal(carlosF.id, 'Thor', 'Canina', 'Labrador', 'Macho', '2021-05-18', 32);
  const rexinho = await animal(
    fernanda.id,
    'Rexinho',
    'Canina',
    'Poodle',
    'Macho',
    '2022-01-09',
    6.3,
  );
  const mimi = await animal(joao.id, 'Mimi', 'Felina', 'SRD', 'Femea', '2019-11-23', 4.2);
  const luna = await animal(anaS.id, 'Luna', 'Canina', 'Shih Tzu', 'Femea', '2022-09-30', 5.8);
  const nina = await animal(pedro.id, 'Nina', 'Canina', 'Beagle', 'Femea', '2021-12-14', 11.5);
  const pipoca = await animal(luciana.id, 'Pipoca', 'Felina', 'Persa', 'Femea', '2020-04-05', 3.9);

  // Estoque
  const item = async (
    nome: string,
    principioAtivo: string,
    concentracao: string,
    unidade: string,
    minimo: number,
    lotes: [string, string, number][],
  ) => {
    const criado = await chamar<{ id: number }>('POST', '/Estoque', adminToken, {
      nome,
      tipo: 'Medicamento',
      principioAtivo,
      concentracao,
      unidade,
      estoqueMinimo: minimo,
    });
    for (const [lote, validade, quantidade] of lotes)
      await chamar('POST', `/Estoque/${criado.id}/entradas`, adminToken, {
        lote,
        validade,
        quantidade,
        motivo: 'Compra',
      });
    return criado;
  };
  const amoxicilina = await item('Amoxicilina', 'Amoxicilina', '250 mg', 'comprimido', 20, [
    ['AMX-2611', diaRelativo(300), 60],
  ]);
  await item('Meloxicam', 'Meloxicam', '2 mg', 'comprimido', 15, [
    ['MLX-2609', diaRelativo(20), 12],
  ]);
  await item('Vacina antirrábica', 'Vírus rábico inativado', '1 dose', 'frasco', 10, [
    ['RAB-2701', diaRelativo(180), 40],
  ]);
  await item('Prednisolona', 'Prednisolona', '5 mg', 'comprimido', 10, [
    ['PRD-2702', diaRelativo(240), 30],
  ]);

  const solicitar = (
    animalId: number,
    token: string,
    tipo: string,
    categoria: string,
    prioridade: string,
    extra: object = {},
  ) =>
    chamar<{ id: number }>('POST', '/Exames', token, {
      animalId,
      tipo,
      categoria,
      prioridade,
      prazoHoras: 24,
      ...extra,
    });

  // Atendimentos de hoje: cada um vira prontuário encerrado (histórico e cobrança — RN15).
  const atender = async (
    animalId: number,
    veterinarioId: number,
    token: string,
    minutos: number,
    motivo: string,
    registro: {
      anamnese: string;
      diagnostico: string;
      evolucaoClinica?: string;
      tratamento: string;
    },
    receita?: {
      itemEstoqueId?: number;
      medicamento?: string;
      posologia: string;
      quantidadeDispensada?: number;
    }[],
    // Exames pedidos no atendimento: antes do encerramento (RN08).
    antesDeEncerrar?: (prontuarioId: number) => Promise<void>,
  ) => {
    const consulta = await chamar<{ id: number }>('POST', '/Consultas', adminToken, {
      animalId,
      veterinarioId,
      dataHora: agoraMais(minutos),
      tipo: 'Consulta',
      motivo,
    });
    const prontuario = await chamar<{ id: number }>('POST', '/Prontuarios', token, {
      consultaId: consulta.id,
    });
    if (receita)
      await chamar('POST', '/Receituarios', token, {
        prontuarioId: prontuario.id,
        orientacoes: 'Retornar em caso de piora.',
        itens: receita,
      });
    if (antesDeEncerrar) await antesDeEncerrar(prontuario.id);
    await chamar('POST', `/Prontuarios/${prontuario.id}/encerrar`, token, registro);
    return prontuario;
  };
  let hemogramaId = 0;
  await atender(
    rex.id,
    carlos.id,
    tokenCarlos,
    5,
    'Apatia e falta de apetite',
    {
      anamnese: 'Apatia há 3 dias, hiporexia e mucosas hipocoradas.',
      diagnostico: 'Suspeita de anemia; solicitado hemograma.',
      tratamento: 'Amoxicilina 250 mg a cada 12 h por 7 dias. Internação para observação.',
    },
    [
      {
        itemEstoqueId: amoxicilina.id,
        posologia: '1 comprimido a cada 12 horas por 7 dias',
        quantidadeDispensada: 14,
      },
    ],
    async (prontuarioId) => {
      hemogramaId = (
        await solicitar(rex.id, tokenCarlos, 'Hemograma completo', 'Laboratorial', 'Urgente', {
          prontuarioId,
          hipoteseDiagnostica: 'Anemia',
        })
      ).id;
    },
  );
  await atender(luna.id, ana.id, tokenAna, 5, 'Coceira e queda de pelos', {
    anamnese: 'Prurido intenso há duas semanas, lesões na região dorsal.',
    diagnostico: 'Dermatite alérgica à picada de pulgas.',
    tratamento: 'Antipulgas mensal e banho terapêutico semanal.',
  });
  await atender(thor.id, carlos.id, tokenCarlos, 40, 'Claudicação no membro posterior', {
    anamnese: 'Claudicação há 5 dias após corrida.',
    diagnostico: 'Entorse leve do joelho esquerdo.',
    tratamento: 'Repouso por 10 dias e anti-inflamatório.',
  });

  // Consultas a seguir (indicador "Consultas hoje" e agenda)
  const agendar = (
    animalId: number,
    veterinarioId: number,
    dataHora: string,
    tipo: string,
    motivo: string,
  ) =>
    chamar('POST', '/Consultas', adminToken, { animalId, veterinarioId, dataHora, tipo, motivo });
  await agendar(nina.id, ana.id, agoraMais(120), 'Vacinacao', 'Vacina V10 anual');
  await agendar(mimi.id, carlos.id, agoraMais(150), 'Consulta', 'Check-up anual');
  await agendar(rexinho.id, ana.id, agoraMais(180), 'Retorno', 'Retorno dermatológico');
  await agendar(pipoca.id, carlos.id, agoraMais(210), 'Consulta', 'Vômitos ocasionais');
  await agendar(
    duque.id,
    carlos.id,
    `${diaRelativo(1)}T09:00:00`,
    'Consulta',
    'Avaliação odontológica',
  );
  await agendar(
    rex.id,
    carlos.id,
    `${diaRelativo(7)}T10:00:00`,
    'Retorno',
    'Retorno após internação',
  );

  // Exames (protótipo de gestão de exames)
  await chamar('PUT', `/Exames/${hemogramaId}/resultado`, tokenJuliana, {
    laudo: 'Amostra de sangue total com EDTA.',
    parametros: [
      { nome: 'Eritrócitos', resultado: '3,2 M/µL', referencia: '5,5–8,5 M/µL', situacao: 'Baixo' },
      {
        nome: 'Hemoglobina',
        resultado: '8,1 g/dL',
        referencia: '12,0–18,0 g/dL',
        situacao: 'Baixo',
      },
      { nome: 'Hematócrito', resultado: '24%', referencia: '37–55%', situacao: 'Baixo' },
      {
        nome: 'Leucócitos',
        resultado: '12.400/µL',
        referencia: '6.000–17.000/µL',
        situacao: 'Normal',
      },
      { nome: 'Neutrófilos', resultado: '78%', referencia: '60–77%', situacao: 'Alto' },
      {
        nome: 'Plaquetas',
        resultado: '210.000/µL',
        referencia: '200–500 mil/µL',
        situacao: 'Normal',
      },
    ],
  });
  await chamar('PUT', `/Exames/${hemogramaId}/interpretacao`, tokenCarlos, {
    interpretacao:
      'Anemia regenerativa moderada com leucocitose por neutrofilia. Sugere processo inflamatório ou ' +
      'infeccioso ativo. Recomendo suplementação de ferro e repetição do exame em 7 dias.',
  });
  await solicitar(mimi.id, tokenAna, 'Bioquímica sérica', 'Laboratorial', 'Normal');
  const raioX = await solicitar(thor.id, tokenCarlos, 'Raio-X de tórax', 'Imagem', 'Normal');
  await chamar('PUT', `/Exames/${raioX.id}/resultado`, tokenJuliana, {
    laudo: 'Campos pulmonares sem alterações. Silhueta cardíaca dentro da normalidade.',
  });
  const ultrassom = await solicitar(luna.id, tokenAna, 'Ultrassom abdominal', 'Imagem', 'Normal');
  await chamar('PUT', `/Exames/${ultrassom.id}/resultado`, tokenJuliana, {
    laudo: 'Órgãos abdominais com ecogenicidade preservada.',
  });
  await solicitar(nina.id, tokenAna, 'Cultura e antibiograma', 'Microbiologia', 'Normal');
  const fiv = await solicitar(pipoca.id, tokenAna, 'Teste FIV/FeLV', 'Laboratorial', 'Normal');
  await chamar('PUT', `/Exames/${fiv.id}/resultado`, tokenJuliana, {
    parametros: [
      { nome: 'FIV', resultado: 'Negativo', referencia: 'Negativo', situacao: 'Normal' },
      { nome: 'FeLV', resultado: 'Positivo', referencia: 'Negativo', situacao: 'Alterado' },
    ],
  });
  const urina = await solicitar(
    duque.id,
    tokenCarlos,
    'Urinálise completa',
    'Laboratorial',
    'Normal',
  );
  await chamar('PUT', `/Exames/${urina.id}/resultado`, tokenJuliana, {
    parametros: [
      { nome: 'Densidade', resultado: '1,030', referencia: '1,015–1,045', situacao: 'Normal' },
      { nome: 'pH', resultado: '6,5', referencia: '5,5–7,5', situacao: 'Normal' },
    ],
  });

  // Vacinas (uma com reforço a vencer, para a lista da RN21)
  const vacinar = (
    animalId: number,
    token: string,
    imunobiologico: string,
    aplicacao: string,
    reforco: string,
    lote: string,
  ) =>
    chamar('POST', '/Vacinacoes', token, {
      animalId,
      imunobiologico,
      dataAplicacao: aplicacao,
      lote,
      dataReforco: reforco,
    });
  await vacinar(rex.id, tokenCarlos, 'Antirrábica', diaRelativo(-340), diaRelativo(25), 'RAB-2511');
  await vacinar(
    rex.id,
    tokenCarlos,
    'V10 (polivalente canina)',
    diaRelativo(-120),
    diaRelativo(245),
    'V10-2603',
  );
  await vacinar(
    nina.id,
    tokenAna,
    'V10 (polivalente canina)',
    diaRelativo(-360),
    diaRelativo(5),
    'V10-2512',
  );
  await vacinar(
    mimi.id,
    tokenAna,
    'V4 (quádrupla felina)',
    diaRelativo(-400),
    diaRelativo(-35),
    'V4-2510',
  );

  // Internação do Rex (protótipo de pesquisa: "Internado — Leito A-01")
  const leitos = [];
  for (const identificacao of ['A-01', 'A-02', 'A-03', 'B-01'])
    leitos.push(await chamar<{ id: number }>('POST', '/Leitos', adminToken, { identificacao }));
  await chamar('POST', '/Internacoes', tokenCarlos, {
    animalId: rex.id,
    leitoId: leitos[0].id,
    motivo: 'Anemia moderada; observação e suporte.',
    status: 'EmTratamento',
  });

  // Financeiro: pagamento parcial da consulta do Rex e uma venda de balcão.
  const cobrancas = await chamar<{ itens: { id: number; animalNome: string | null }[] }>(
    'GET',
    '/Financeiro/cobrancas',
    adminToken,
  );
  const cobrancaRex = cobrancas.itens.find((c) => c.animalNome === 'Rex');
  if (cobrancaRex) {
    await chamar('POST', `/Financeiro/cobrancas/${cobrancaRex.id}/itens`, adminToken, {
      descricao: 'Hemograma completo',
      quantidade: 1,
      valorUnitario: 85,
    });
    await chamar('POST', `/Financeiro/cobrancas/${cobrancaRex.id}/pagamentos`, adminToken, {
      valor: 100,
      forma: 'Pix',
    });
  }
  await chamar('POST', '/Financeiro/cobrancas', adminToken, {
    tutorId: joao.id,
    animalId: mimi.id,
    descricao: 'Venda de balcão',
    itens: [{ descricao: 'Ração terapêutica 2 kg', quantidade: 1, valorUnitario: 129.9 }],
  });

  // Área do tutor: acesso da Maria da Silva
  await chamar('PUT', `/Tutores/${maria.id}/acesso`, adminToken, {
    senha: SENHAS_DEMO.tutora.senha,
  });

  console.log('Dados de demonstração cadastrados.');
}

main().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
