// ============================================
// 📁 src/components/dashboard/FinancialOverviewCards/FinancialOverviewCards.jsx
// 4 cards principais de visão geral financeira
// ============================================

import React from "react";
import { Wallet, CheckCircle, TrendingDown, TrendingUp } from "lucide-react";
import StatsCard from "../StatsCard";
import { formatCurrency } from "../../../utils/formatter/formatCurrency";
import "./FinancialOverviewCards.css";

export default function FinancialOverviewCards({
  received = 0,
  toReceive = 0,
  atRisk = 0,
  totalExpenses = 0,
  netIncome = 0,
}) {
  // Total previsto = Recebido + A receber + Em risco
  const totalPredicted = received + toReceive + atRisk;

  return (
    <div className="financial-overview-cards">
      <StatsCard
        icon={Wallet}
        value={formatCurrency(totalPredicted)}
        title="Total previsto"
        subtitle="Receita esperada"
        color="blue"
      />
      <StatsCard
        icon={CheckCircle}
        value={formatCurrency(received)}
        title="Recebido"
        subtitle="Consultas pagas"
        color="green"
      />
      <StatsCard
        icon={TrendingDown}
        value={formatCurrency(totalExpenses)}
        title="Gastos"
        subtitle="Despesas do período"
        color="red"
      />
      <StatsCard
        icon={TrendingUp}
        value={formatCurrency(netIncome)}
        title="Lucro Líquido"
        subtitle="Recebido - Gastos"
        color="blue"
      />
    </div>
  );
}
