# NPSR — solicitações de garantia

Aplicação de demonstração criada com Angular CLI, Angular Material e uma API local em Node.js. Permite cadastrar e consultar tickets de produto e calcular o resultado NPSR com base na planilha `NPSR.xlsx` que acompanha o projeto. NPSR significa NEW PRODUCT SATISFACTION RETURN, que é um programa que visa atender a satisfação do cliente e quais produto e critérios serão submetidos a analise. Basicamente existe 3 níveis de analise, NPSR Pre-Authorized, NPSR In Review e NPSR Rejected. Esses critérios do NPSR, não desqualifica um produto do ponto de vista técnico para a troca ou não do produto em garantia, apenas qualifica o nível de atenção com que o produto passa a ser tratado dentro do programa NPSR.

NPSR Pre-Authorized é um produto que apresentou problema em menos de 24 horas de uso e não tem nenhuma condição de NPSR Rejected. 

NPSR Rejected é um produto que possa ter sido desqualificado por algumas condições como mal uso, produto que deve ser trocado por algum alerta de PSA ou PN, problemas conhecidos do produto. Produtos de baixo custo qualificados como Available Services Code 600, onde já não se justifica uma analise do produto e pode ser considerado uma troca como produto consumível.

NPSR In Review, normalmente são produto em que não se pode qualificar com Pre-Authorized ou Rejected, normalmente o problema descrito e os testes realizados, não permite uma qualificação precisa e muitas vezes esses produto devem ser encaminhados ao centro de reparos para avaliação.

As qualificações do NPSR serão encaminhadas para o atendimento ao cliente, qual fará a avaliação do ponto de vista comercial para determinar a troca ou não em garantia.


Nos dados do cliente, o nome da empresa é opcional; tickets antigos sem esse campo continuam disponíveis.

## Estrutura do projeto

O projeto é dividido em um **frontend Angular**, responsável pelas telas, e uma **API local Node.js**, responsável pela validação e persistência dos tickets. O frontend utiliza NgModules, Angular Material e formulários reativos.

```text
npsr-garantia\
├── src\
│   ├── main.ts                    Inicialização da aplicação Angular
│   ├── index.html                 Página que hospeda a aplicação
│   ├── styles.scss                Estilos globais
│   └── app\
│       ├── app-module.ts          Módulo principal
│       ├── app-routing-module.ts  Rotas principais
│       ├── app.ts                 Componente principal
│       ├── app.html               Cabeçalho, navegação e rodapé
│       ├── app.scss               Estilos do componente principal
│       ├── core\                  Tipos, regras NPSR e acesso à API
│       └── tickets\               Módulo e telas de solicitações
├── server\
│   ├── server.mjs                 API HTTP local
│   ├── server.test.mjs            Testes da API
│   └── data\tickets.json          Dados gerados no primeiro cadastro
├── public\                        Arquivos estáticos
├── angular.json                   Configuração de build e testes Angular
├── package.json                   Dependências e comandos npm
├── proxy.conf.json                Encaminhamento de /api para o backend
└── tsconfig*.json                  Configuração TypeScript
```

### Regras e acesso aos dados

- **`src\app\core\npsr.ts`:** define os tipos `TicketInput`, `Ticket` e `Evaluation`, os cenários disponíveis e a função `evaluateNpsr`. Essa função é compartilhada entre frontend e backend, evitando regras de classificação duplicadas.
- **`src\app\core\ticket.service.ts`:** usa `HttpClient` para listar, consultar e cadastrar tickets. Mantém a lista em um `BehaviorSubject` do RxJS e a disponibiliza aos componentes pelo observable `tickets$`.
- **`server\server.mjs`:** implementa a API com recursos nativos do Node.js. Valida os dados recebidos, gera o identificador do ticket, recalcula a avaliação e salva os registros em JSON. Não utiliza banco de dados.

### Telas e navegação

O `AppModule` inicializa a aplicação. O componente principal exibe a estrutura visual e um `router-outlet`, onde as telas são carregadas. O `TicketsModule` é carregado sob demanda por **lazy loading** e reúne:

| Arquivo em `src\app\tickets\` | Responsabilidade |
| --- | --- |
| `tickets-list.ts` e `tickets-list.html` | Listagem das solicitações. |
| `tickets-form.ts` e `tickets-form.html` | Cadastro com formulário reativo, validações e avaliação preliminar NPSR. |
| `tickets-detail.ts` e `tickets-detail.html` | Consulta dos dados e da avaliação de um ticket. |
| `status-badge.ts` | Componente reutilizável para exibir visualmente o status. |
| `filter-status.ts` | Pipe que conta os tickets de uma classificação. |
| `tickets-module.ts` | Declara os componentes e o pipe, importa os recursos utilizados e configura as rotas da funcionalidade. |

As rotas são `/tickets` para a listagem, `/tickets/novo` para o cadastro e `/tickets/:id` para os detalhes. A rota inicial e os caminhos desconhecidos redirecionam para `/tickets`. O cadastro possui uma guarda `canDeactivate` que pede confirmação antes de descartar alterações não salvas; ela não controla o acesso à aplicação.

Os arquivos `.ts` concentram a lógica, os `.html` definem a apresentação e os `.scss` definem os estilos.

Em dados do produto, “Garantia expira em” é calculada automaticamente somando 18 meses à data de fabricação, inclusive nos tickets já cadastrados. Se o mês resultante não tiver o mesmo dia, utiliza-se seu último dia.

### Fluxo de cadastro e testes

```text
Formulário → TicketService → API → Validação e avaliação NPSR → Arquivo JSON
```

O formulário mostra uma avaliação preliminar durante o preenchimento. Ao cadastrar, envia os dados para `POST /api/tickets`; a API recalcula e armazena o resultado, e a aplicação navega para os detalhes do ticket. A consulta utiliza `GET /api/tickets` e `GET /api/tickets/:id`.

Os testes Angular ficam nos arquivos `.spec.ts`, incluindo testes das regras NPSR e do formulário. Os testes do backend ficam em `server\server.test.mjs`. Os comandos para execução, compilação e testes estão na seção seguinte.

As pastas `node_modules\`, `.angular\` e `dist\` contêm, respectivamente, dependências instaladas, cache do Angular e arquivos gerados pela compilação; não são o código-fonte da aplicação.

## Executar

Requer Node.js 24 e npm. Em um terminal, dentro desta pasta:

```powershell
npm install
npm run api
```

Em outro terminal, na mesma pasta:

```powershell
npm start
```

Acesse `http://localhost:4200`. O servidor Angular encaminha `/api` para `http://127.0.0.1:3000`. Os tickets são persistidos em `server\data\tickets.json`, criado no primeiro cadastro. O arquivo fica fora do controle de versão.

Para compilar e testar:

```powershell
npm run build
.\node_modules\.bin\ng.cmd test --watch=false
npm run test:api
```

## Avaliação

O tempo de funcionamento é obrigatório e pode ser informado em horas, dias, semanas ou meses. Para a avaliação e o armazenamento, os valores são convertidos em horas: um dia tem 24 horas, uma semana tem 7 dias e um mês tem 30 dias. O limite é de 13.149 horas.

- **NPSR Pre-Authorized:** menos de 24 horas de funcionamento, produto novo, energia aplicada, cliente com acesso e data de fabricação nos últimos 18 meses, inclusive a data limite. A data de compra é registrada apenas como informação do produto.
- **NPSR In Review:** cliente sem acesso, não consegue aplicar energia agora ou o produto não está em serviço, falha confirmada e ausência de cenário de rejeição identificado.
- **NPSR Rejected:** o avaliador seleciona o cenário aplicável da planilha, que determina o `Reason Code` e as `TechSupport Ticket Notes`. O tempo desde a instalação é diferente do tempo de funcionamento; PSA/PN somente se aplica quando a notificação orienta devolução pela garantia.
- **Avaliação manual:** informações insuficientes ou caso não contemplado pelas condições anteriores. Registra `Others` e a orientação de avaliação pelo Customer Care, sem atribuir um dos três estados NPSR.

O avaliador deve verificar todas as condições e selecionar o cenário de rejeição aplicável antes de selecionar “Nenhum dos cenários abaixo”. A planilha não define prioridade entre cenários de rejeição simultâneos: nesses casos, cabe ao avaliador selecionar o motivo apropriado. O resultado exibido no formulário é preliminar; a API o recalcula e o armazena no momento do cadastro. O cálculo considera datas em UTC.

## Limitações

Esta versão é exclusivamente local e demonstrativa: não possui autenticação, autorização, criptografia, auditoria, edição ou integração com sistemas corporativos. A guarda de rota apenas avisa sobre dados não salvos; **não protege o acesso**. O arquivo local contém dados pessoais em texto simples. Não utilize dados reais nem exponha a aplicação em rede sem implementar proteção, armazenamento e controles adequados.
