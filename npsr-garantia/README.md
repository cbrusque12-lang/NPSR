# NPSR — solicitações de garantia

Aplicação de demonstração criada com Angular CLI, Angular Material e uma API local em Node.js. Permite cadastrar e consultar tickets de produto e calcular o resultado NPSR com base na planilha `NPSR.xlsx` que acompanha o projeto. NPSR significa NEW PRODUCT SATISFACTION RETURN, que é um programa que visa atender a satisfação do cliente e quais produto e critérios serão submetidos a analise. Basicamente existe 3 níveis de analise, NPSR Pre-Authorized, NPSR In Review e NPSR Rejected.


Nos dados do cliente, o nome da empresa é opcional; tickets antigos sem esse campo continuam disponíveis.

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

- **NPSR Pre-Authorized:** menos de 24 horas de funcionamento, produto novo, energia aplicada, cliente com acesso e envio pelo fabricante nos últimos 18 meses, inclusive a data limite.
- **NPSR In Review:** cliente sem acesso, não consegue aplicar energia agora ou o produto não está em serviço, falha confirmada e ausência de cenário de rejeição identificado.
- **NPSR Rejected:** o avaliador seleciona o cenário aplicável da planilha, que determina o `Reason Code` e as `TechSupport Ticket Notes`. O tempo desde a instalação é diferente do tempo de funcionamento; PSA/PN somente se aplica quando a notificação orienta devolução pela garantia.
- **Avaliação manual:** informações insuficientes ou caso não contemplado pelas condições anteriores. Registra `Others` e a orientação de avaliação pelo Customer Care, sem atribuir um dos três estados NPSR.

O avaliador deve verificar todas as condições e selecionar o cenário de rejeição aplicável antes de selecionar “Nenhum dos cenários abaixo”. A planilha não define prioridade entre cenários de rejeição simultâneos: nesses casos, cabe ao avaliador selecionar o motivo apropriado. O resultado exibido no formulário é preliminar; a API o recalcula e o armazena no momento do cadastro. O cálculo considera datas em UTC.

## Limitações

Esta versão é exclusivamente local e demonstrativa: não possui autenticação, autorização, criptografia, auditoria, edição ou integração com sistemas corporativos. A guarda de rota apenas avisa sobre dados não salvos; **não protege o acesso**. O arquivo local contém dados pessoais em texto simples. Não utilize dados reais nem exponha a aplicação em rede sem implementar proteção, armazenamento e controles adequados.
