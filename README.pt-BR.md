# Agendamento médico

[English](README.md) | Português

Plataforma de agendamento para profissionais de saúde autônomos. O profissional organiza disponibilidade, consultas, pacientes e informações financeiras; o paciente solicita um horário por um link público, sem criar conta.

O repositório reúne um frontend React e um backend Firebase Functions. A presença de funcionalidades e testes não substitui a validação do ambiente implantado ou dos fluxos com usuários reais.

## Funcionalidades

- Cadastro, login, recuperação de senha e verificação de e-mail com Firebase Authentication.
- Cadastro de diferentes categorias de profissionais de saúde.
- Configuração de disponibilidade, locais e tipos de atendimento.
- Agenda com status das consultas e gerenciamento de pacientes.
- Agendamento público por link, com criação via backend e validação de disponibilidade.
- Dashboard com indicadores, receitas estimadas e controle de despesas. Valores de consultas não comprovam pagamentos recebidos.
- Plano gratuito com limite anunciado de 10 consultas confirmadas por mês e plano PRO anunciado a R$ 49/mês. A cobrança depende da configuração do produto e preço no Stripe.
- Checkout, webhook e gerenciamento de assinatura pelo Stripe.
- Páginas de termos, privacidade e responsabilidade do profissional.
- Links de WhatsApp com mensagem preenchida: o envio depende da ação de uma pessoa. Não há comprovação de lembretes automáticos nesta versão.

A opção de atendimento online descreve a modalidade da consulta; não representa uma plataforma própria de videochamada.

## Demonstração

[Endereço de Hosting](https://etna-agendamento-medico.web.app/) — a versão implantada pode diferir do código no GitHub.

As capturas abaixo mostram componentes reais com hooks mockados, pacientes fictícios e nenhuma chamada a serviços externos. Não representam dados de uso real nem validação de ponta a ponta.

![Dashboard com dados fictícios](docs/images/dashboard-demo.png)

![Agenda com dados fictícios](docs/images/agenda-demo.png)

Para reproduzir: instale as dependências e o Chromium do Playwright e execute `node scripts/capture-portfolio.mjs`. O script usa um servidor local exclusivo e bloqueia requisições externas.

## Arquitetura e organização

| Caminho | Finalidade |
| --- | --- |
| `src/` | Frontend React, páginas, componentes, hooks, serviços e utilitários |
| `functions/` | Backend TypeScript: agendamento público, limites e Stripe |
| `public/` | Recursos estáticos |
| `firestore.rules` e `firestore.indexes.json` | Regras de acesso e índices do Firestore |
| `firebase.json` | Configuração compartilhada de Hosting, Functions e emuladores |
| `src/docs/` | Documentação técnica complementar; conferir possíveis diferenças com o código atual |
| `src/__tests__/` e arquivos `*.test.*` | Testes E2E, suporte e testes unitários/de integração |
| `ia/` | Contexto auxiliar do projeto para ferramentas de desenvolvimento |
| `Relatorio_Atividades_Complementares.md` | Relatório acadêmico complementar |
| `init/` | Esqueleto legado de Functions, sem funções ativas exportadas; não é o backend implantado |
| `dataconnect/` e `src/dataconnect-generated/` | Integração gerada preservada, sem uso identificado no fluxo atual; ainda declarada como dependência local |

O frontend usa React 19, React Router, Vite, CSS e Recharts. Autenticação e persistência usam Firebase Authentication e Firestore. As operações públicas de agendamento e a integração Stripe usam Functions v2.

`deploy-webapp`, `forms-front` e `forms-back` são projetos externos da Tech4h e não fazem parte deste produto. Na organização local, foram separados em `D:\Programação\Tech4h\`. O deploy deste sistema usa Firebase CLI, sem depender dessas pastas.

## Instalação

Use **Node.js 24 e npm**, alinhados ao runtime do backend e ao CI. Git e Firebase CLI são necessários para versionamento e operações Firebase.

```powershell
git clone https://github.com/Abrahao02/Agendamento-medico.git
cd Agendamento-medico
git switch main
npm ci
npm --prefix functions ci
Copy-Item .env.example .env.local
```

Preencha `.env.local` com a configuração do aplicativo web no Firebase Console. O arquivo `.env.example` contém somente nomes de variáveis e espaços para preenchimento.

| Variáveis | Uso |
| --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` | Configuração do aplicativo Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Demais campos exigidos pela validação atual |
| `VITE_FIREBASE_FUNCTIONS_REGION` | Opcional; região das Functions, padrão do cliente `us-central1` |
| `VITE_PUBLIC_SCHEDULE_SKIP_OCCUPIED_FETCH` | Opcional; `1` ou `true` força o modo degradado, sem seleção de horários e com contato por WhatsApp |
| `VITE_STRIPE_PUBLISHABLE_KEY`, `VITE_STRIPE_PRICE_ID` | Configuração do checkout PRO |
| `VITE_APPS_SCRIPT_URL` | Integração opcional de e-mail existente; conferir ativação antes de usar |

Variáveis `VITE_` são incorporadas ao frontend. Nunca coloque chaves secretas do Stripe ou credenciais administrativas nelas.

Para selecionar o projeto Firebase localmente:

```powershell
firebase login
firebase use --add
```

A seleção é salva em `.firebaserc`, ignorado pelo Git. Escolha o projeto correspondente às variáveis do frontend. Para recursos de cobrança, configure os secrets no projeto escolhido:

```powershell
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
```

Configure também produto/preço, endpoint do webhook e eventos no Stripe conforme a [documentação da integração](src/docs/DocumentacaoStripe.md). Use um projeto Firebase de desenvolvimento e Stripe em modo de teste para validar operações que gravam dados ou criam assinaturas.

```powershell
npm run dev
```

O servidor local normalmente abre em `http://localhost:5173`. Isso não isola os serviços: o app usa o Firebase configurado em `.env.local`. A configuração de emuladores, por si só, não conecta o frontend a eles.

## Validação

```powershell
npm run lint
npm run test:run
npm run test:coverage -- --run
npm run build
npm --prefix functions run build
```

Há testes unitários e de integração com Vitest/Testing Library, além de especificações E2E com Playwright. Os testes existentes não comprovam cobertura integral das regras do Firestore, concorrência, cobrança ou comportamento de produção.

Para executar somente os cenários de login que usam mocks de autenticação:

```powershell
npx playwright install chromium
npm run test:e2e -- src/__tests__/e2e/login.spec.js --project=chromium
```

Revise os mocks e o isolamento antes de ampliar a execução. Alguns cenários de agendamento estão desabilitados e precisam de fixtures de um profissional e horários disponíveis. Não use serviços reais para criar dados durante testes automatizados.

O workflow de CI valida `main`, `develop` e `v10.0`: lint, testes, cobertura, compilação do backend e build do frontend. O workflow não executa E2E nem publica automaticamente no Firebase. O workflow separado de Hosting permite somente um build manual, sem etapa de deploy.

Os resultados e limites desta revisão estão no [registro de validação da v10.0](src/docs/ValidacaoV10.md).

## Código local, GitHub e aplicação publicada

São três estados independentes:

1. **Local:** arquivos no computador, incluindo alterações ainda sem commit.
2. **GitHub:** commits enviados à branch remota; esta entrega usa `v10.0`.
3. **Firebase:** última versão implantada com sucesso. Um push não atualiza a aplicação.

Para conferir a branch e comparar com o GitHub:

```powershell
git fetch origin
git status -sb
git branch -vv
git rev-list --left-right --count HEAD...origin/v10.0
```

Na última linha, o primeiro número indica commits exclusivos locais; o segundo, remotos. `0 0` indica o mesmo histórico, mas confira também arquivos modificados em `git status`.

Links: [branch v10.0](https://github.com/Abrahao02/Agendamento-medico/tree/v10.0), [execuções do CI](https://github.com/Abrahao02/Agendamento-medico/actions) e [endereço de Hosting informado pelo projeto](https://etna-agendamento-medico.web.app/). A documentação não certifica qual commit está implantado nesse endereço.

## Deploy manual

Execute somente após validar a versão, selecionar o projeto correto e configurar os secrets necessários. Os comandos abaixo são instruções, não ações executadas por esta organização do repositório.

```powershell
npm run build
npm --prefix functions run build
firebase deploy --only hosting,functions
```

Para publicar regras e índices separadamente, indicando explicitamente os arquivos versionados:

```powershell
firebase deploy --only firestore
```

Revise as regras antes de publicar: mudanças podem interromper acessos do frontend. Para domínios próprios ou outra região, confira também a configuração de CORS das Functions e a região usada pelo cliente.

## Limitações e próximos cuidados

- Validar fluxos completos de agendamento, cancelamento, concorrência, limites e assinatura em ambiente isolado.
- Conferir isolamento dos dados e regras de acesso por profissional.
- Verificar proteção contra abuso, monitoramento, recuperação de dados e suporte antes de ampliar o uso.
- Avaliar paginação e custo de consultas com volumes maiores; não presumir escala a partir da arquitetura serverless.
- Conferir a ativação da integração de e-mail; links de WhatsApp não oferecem confirmação automática de entrega.
- As páginas legais não substituem a avaliação dos processos reais de tratamento de dados.

Documentação adicional: [índice técnico](src/docs/README.md), [backend](src/docs/DocumentacaoBackend.md) e [serviços](src/docs/DocumentacaoServices.md).

Desenvolvido por Eduardo de Sá Abrahão. Para dúvidas técnicas, utilize as [issues do repositório](https://github.com/Abrahao02/Agendamento-medico/issues).
