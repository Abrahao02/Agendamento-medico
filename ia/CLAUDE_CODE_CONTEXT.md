# 🤖 CLAUDE CODE CONTEXT - AGENDAMENTO MÉDICO

> **Objetivo:** Este arquivo serve como a **Fonte da Verdade Única** para uma IA sem histórico (Stateless) entender o projeto, sua arquitetura, regras de negócio críticas e padrões de código em uma única leitura.

---

## 1. 🌍 Visão Geral do Sistema

- **Produto:** Sistema de agendamento para médicos autônomos.
- **Arquitetura:** Monorepo (Frontend + Backend).
- **Frontend:** React (Vite) + JavaScript (sem TS).
- **Backend:** Firebase Functions v2 + TypeScript.
- **Banco de Dados:** Firestore (NoSQL).
- **Pagamentos:** Stripe Integration.

---

## 2. 🧱 Estrutura e Navegação

### 📂 Frontend (`src/`)
- **`src/pages/`**: Rotas principais. Apenas orquestram componentes e hooks.
  - *Ex:* `Dashboard`, `Agenda`, `Patients`, `Availability`.
- **`src/components/`**: UI Components organizados por **Domínio**.
  - `common/`: genéricos (`Button`, `Input`, `Modal`).
  - `dashboard/`: widgets e gráficos financeiros (`FinancialView`, `PatientsView`).
  - `agenda/`: itens da agenda (`AppointmentItem`).
  - `expenses/`: Módulo financeiro (`ExpenseForm`, `ExpensesList`). ✨ *Novo*
- **`src/hooks/`**: Lógica de estado e efeitos. **Padrão de Composição**.
  - `useAgenda`: Lógica complexa da agenda diária.
  - `useDashboard`: Carregamento de dados para visão geral.
  - `useExpenses`: Sync em tempo real de gastos. ✨ *Novo*
- **`src/services/firebase/`**: Camada de dados (Firestore/Auth).
  - `appointments.service.js`: CRUD agendamentos.
  - `expenses.service.js`: CRUD gastos.
- **`src/utils/`**: Funções puras (Formatadores, Validadores, Lógica de Filtro).
  - `filters/appointmentFilters.js`: Regras de filtro cruciais.

### 📂 Backend (`functions/`)
- **TypeScript**: Código fortemente tipado.
- **Triggers**: Firestore Triggers e HTTP Callables.
- **Regras Críticas**: Validação de limites do plano e integridade de dados ocorrem aqui.

---

## 3. 🧠 Regras de Negócio Críticas (NÃO IGNORAR)

### 🚦 Lógica de Status (Appointment Status)
O sistema possui uma lógica estrita de **Ocupação de Horário** definida em `documentacaoStatus.md`:

1.  **ACTIVE (Ocupa Slot):** Horários que NINGUÉM mais pode agendar.
    - `CONFIRMED` (Verde): Confirmado.
    - `PENDING` (Amarelo): Pendente de aprovação.
    - `MESSAGE_SENT` (Azul): Mensagem enviada.
    - `NO_SHOW` (Vermelho): Paciente não foi, MAS o horário foi "gasto". **Isso conta como slot ocupado.**

2.  **CANCELLED (Libera Slot):** Único status que libera o horário.
    - `CANCELLED`: Consulta cancelada explicitamente.

> **⚠️ Regra de Ouro:** Ao verificar conflitos ou disponibilidade, use `STATUS_GROUPS.ACTIVE`. Jamais conte `NO_SHOW` como "cancelado" para fins de slot.

### 💰 Financeiro & Gastos (Expenses)
- O módulo de gastos é independente dos agendamentos.
- **Hooks:** `useExpenses(doctorId)` sincroniza `expenses` em tempo real.
- **Service:** `expenses.service.js`.
- **Dashboard:** A visão financeira (`FinancialView`) cruza receitas (Agendamentos `CONFIRMED`) com despesas (`Expenses`) para calcular lucro.

---

## 4. 🎨 Padrões de Código (Diretrizes de Atuação)

1.  **Estilização:** CSS Puro / Modules. **NÃO use Tailwind**. O projeto usa variáveis CSS (`variables.css`).
2.  **Hooks:** Prefira hooks pequenos e específicos. Se a lógica crescer, extraia para `useLogicName.js`.
3.  **Imports:** Use caminhos relativos ou alias `@/` se configurado (prefira consistência com o arquivo atual).
4.  **Utils:** Se é lógica pura (cálculo, formatação), mova para `src/utils`. Não deixe "tripa" de lógica dentro de componentes.
5.  **Mobile-First:** Verifique sempre a responsividade. O calendário, por exemplo, tem comportamentos específicos para mobile (<640px).

---

## 5. 🗺️ Mapa de Documentação Profunda

Se precisar de detalhes específicos, consulte estes arquivos na pasta `src/docs/`:

- **Arquitetura Geral:** `CLAUDE.MD` (Visão filosófica).
- **Regras de Status:** `DocumentacaoStatus.md` (Detalhe técnico dos status).
- **Backend:** `DocumentacaoBackend.md`.
- **Hooks & Services:** `DocumentacaoHooks.md` / `DocumentacaoServices.md`.
- **Componentes:** `DocumentacaoComponents.md`.

---

## 6. 🛠️ Estado Atual do Projeto

- **Versão:** 8.0 (Foco em Financeiro/Expenses).
- **Recursos Recentes:**
  - Módulo completo de Despesas (CRUD + UI).
  - Refatoração da Dashboard para incluir visão financeira.
  - Correção de bugs de layout no Calendário Mobile.
  - Padronização total da lógica de Status.

Use este contexto para responder dúvidas, gerar código ou refatorar componentes com segurança.
