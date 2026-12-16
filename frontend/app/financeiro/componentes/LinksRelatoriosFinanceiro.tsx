"use client";

import { BarChart3, Calendar, PieChart } from "lucide-react";

export interface LinksRelatoriosFinanceiroProps {

}

export default function LinksRelatoriosFinanceiro() {
  return (
    <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
      <a 
        href="/financeiro/relatorios"
        className="bg-white p-4 rounded-xl shadow-sm border hover:shadow-md transition-shadow flex items-center gap-3"
      >
        <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <p className="font-medium text-gray-900">Relatorios</p>
          <p className="text-sm text-gray-500">Analises detalhadas</p>
        </div>
      </a>
      <a 
        href="/financeiro/dashboard"
        className="bg-white p-4 rounded-xl shadow-sm border hover:shadow-md transition-shadow flex items-center gap-3"
      >
        <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
          <PieChart className="w-5 h-5 text-purple-600" />
        </div>
        <div>
          <p className="font-medium text-gray-900">Dashboard</p>
          <p className="text-sm text-gray-500">Graficos e metricas</p>
        </div>
      </a>
      <a 
        href="/financeiro/contas"
        className="bg-white p-4 rounded-xl shadow-sm border hover:shadow-md transition-shadow flex items-center gap-3"
      >
        <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
          <Calendar className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <p className="font-medium text-gray-900">Contas</p>
          <p className="text-sm text-gray-500">A pagar / A receber</p>
        </div>
      </a>
    </div>
  );
}
