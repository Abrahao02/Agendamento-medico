# CLAUDE.md

> **🚨 INSTRUÇÃO PRIMÁRIA:**
> Antes de executar qualquer task, leia o arquivo **`./CLAUDE_CODE_CONTEXT.md`**.
> Ele contém a "Fonte da Verdade" sobre arquitetura, regras de negócio (Status/Financeiro) e estrutura do projeto.

---

## 📌 Contexto do Projeto

Este repositório contém um **sistema de agendamento médico** em produção, estruturado como um **monorepo** com frontend em React e backend em Firebase Functions.

---

## ⛔ O Que NÃO Fazer (Anti-Patterns & Guidelines de UX)

Estas são regras de ouro baseadas em feedback de uso real. **Siga-as rigorosamente.**

### 1. Botões de Ação Principal ("Novo Item")
*   **NÃO** crie botões soltos no topo da página ou apenas no header em desktop.
*   **SIM:** Use o padrão de **Floating Action Button (FAB)** (botão flutuante fixo no canto inferior direito) para ações principais como "Novo Gasto", "Novo Paciente", "Novo Agendamento".
*   **Motivo:** Consistência e usabilidade mobile.

### 2. Responsividade de Modais
*   **NÃO** assuma que um modal vai caber na tela.
*   **SIM:** Teste mentalmente (ou via código) em **320px-375px** de largura.
    *   Use `width: 100%` e `margin: 0` em mobile.
    *   Use `max-height: 90vh` com `overflow-y: auto`.
    *   Botões de ação devem ficar visíveis ou fixos no rodapé do modal.
*   **Alvo:** Modais de "Pacientes" e "Agenda" devem ser perfeitos no celular.

### 3. Mentalidade Mobile-First
*   **NÃO** desenvolva pensando no Desktop e depois tente "espremer" para o mobile.
*   **SIM:** O layout deve funcionar nativamente no celular. Se algo quebra no mobile (ex: calendário, tabelas), a task **não está pronta**.

---

## 🧱 Arquitetura Geral

**Monorepo:**

```
agendamento-medico/
├── src/                # Frontend (React + Vite)
│   ├── docs/           # Documentação Técnica
├── functions/          # Backend (Firebase Functions - TypeScript)
├── firebase.json       # Configuração Firebase
└── vite.config.js      # Build do frontend
```

---

## 🎨 Frontend — React + Vite

### Organização por Camadas

#### � Pages (`src/pages/`)
* Orquestram hooks e definem layout. Sem regra de negócio pesada.

#### 🧩 Components (`src/components/`)
* **Por domínio:** `agenda/`, `dashboard/`, `patients/`.
* **Reutilizáveis:** `common/`.

#### 🪝 Hooks (`src/hooks/`)
* **Padrão:** Composição de hooks pequenos e testáveis.
* Ex: `useAgenda = useAgendaData + useAgendaStatus`.

#### 🧠 Utils (`src/utils/`)
* Funções puras (filtros, datas, validações). Sem efeitos colaterais.

---

## ✅ Pontos Fortes da Arquitetura

1.  **Separação de Responsabilidades:** Components → Hooks → Services.
2.  **Composição de Hooks:** Facilita testes e reutilização.
3.  **Utils Puras:** Lógica de negócio isolada da UI.

---

---

## 🧪 Testes

### Testes Unitários
Os testes unitários rodam no CI automaticamente em cada push/PR.
```bash
npm run test        # Modo watch (desenvolvimento)
npm run test:run    # Execução única (CI)
npm run test:coverage # Com cobertura
```

### Testes E2E (Playwright)
**Não rodam no CI** - devem ser executados localmente antes de PRs importantes.

```bash
npm run test:e2e      # Executa todos os testes E2E
npm run test:e2e:ui   # UI interativa do Playwright
```

**Estrutura dos testes E2E:**
- `src/__tests__/e2e/login.spec.js` - Fluxo de login
- `src/__tests__/e2e/appointment.spec.js` - Agendamento público
- `src/__tests__/e2e/responsive.spec.js` - Responsividade

**Mocks:** Os testes usam mocks do Firebase (`src/__tests__/e2e/mocks/firebase.js`) para não depender do backend real.
