# Organização e validação da v10.0

Registro da revisão de 21/12/2026. Este documento descreve verificações locais e não certifica a versão implantada no Firebase.

## Separação dos projetos

- `deploy-webapp`, `forms-front` e `forms-back` foram transferidos para `D:\Programação\Tech4h\`, incluindo arquivos ocultos e repositórios internos. As três origens deixaram de existir na pasta do agendamento.
- A primeira tentativa de movimentação parou na pasta `.git` interna de `deploy-webapp`. A transferência foi concluída com robocopy, após comparar hashes de arquivos sobrepostos para impedir sobrescrita de conteúdo diferente.
- Não foram identificadas dependências dessas pastas no frontend, backend, manifests ou workflow do agendamento.
- `init` e Data Connect foram preservados como material legado/gerado. O pacote gerado continua declarado no manifest.
- Documentos em `ia` e o relatório acadêmico pertencem ao contexto do agendamento. `nul` permanece local, ignorado.

## Verificações locais

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | Passou: 0 erros e 12 avisos |
| `npm run test:run` | Passou: 205 testes em 15 arquivos |
| `npm run test:coverage -- --run` | Passou e gerou relatório local em `coverage/` |
| `npm run build` | Passou, com avisos de CSS, imports estáticos/dinâmicos e chunks maiores que 500 kB |
| `npm --prefix functions run build` | Passou: compilação TypeScript |
| E2E de login, Chromium, um worker | Passou: seis cenários, com serviços Firebase mockados |
| Links locais do README | Destinos existentes |
| Configuração Firebase | JSON válido; arquivos de regras e índices explicitados |
| Inspeção de arquivos candidatos | Sem padrões conhecidos de chaves privadas, tokens Stripe/GitHub/AWS ou conteúdo dos projetos externos |

Os comandos locais usaram Node 20.20.2, que não estava disponível no PATH do sandbox. O runtime declarado para Functions e a versão configurada no CI são Node 24. O [CI remoto da primeira publicação](https://github.com/Abrahao02/Agendamento-medico/actions/runs/50893805411) passou com Node 24: lint, testes/cobertura e ambos os builds.

## Limites e pendências

- Os avisos do lint incluem pureza na renderização, efeitos que atualizam estado e exports usados pelo Fast Refresh. Não impedem a execução configurada, mas merecem manutenção futura.
- Os avisos do build incluem a ordem de um `@import` CSS e o tamanho dos chunks. Não houve alteração de estilos nesta organização.
- Os dois cenários E2E desabilitados de disponibilidade e validação do agendamento precisam de fixtures isoladas. A suíte completa de navegadores e os testes de responsividade não foram executados nesta entrega.
- Não foram exercitados agendamentos ou assinaturas em serviços reais, regras no emulador, webhooks Stripe nem comportamento sob concorrência.
- A inspeção por padrões não equivale a uma auditoria completa de segurança ou de todo o histórico Git.
- Não houve deploy, migração de dados nem alteração da branch `main`.

## Base Git e CI

Antes dos novos commits, `HEAD` e `origin/v9.0` apontavam para `ebc3389`. A comparação `HEAD...origin/main` retornou `0 2`; a main remota incluía o merge da v9.0. Nenhum pull ou merge foi aplicado.

A entrega é publicada em `v10.0`, com commits separados para alterações funcionais existentes, configuração e documentação. O CI passa a validar essa branch com Node 24, sem jobs ativos de deploy. Consulte o resultado associado ao último commit em [GitHub Actions](https://github.com/Abrahao02/Agendamento-medico/actions?query=branch%3Av10.0).

A conferência remota também identificou `firebase-hosting.yml`, um arquivo legado vazio que o GitHub classificou como workflow inválido. Um commit adicional o substitui por um build acionado somente por `workflow_dispatch`, sem etapa de deploy.
