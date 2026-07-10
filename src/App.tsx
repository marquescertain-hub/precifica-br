/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Calculator, 
  MapPin, 
  BarChart3, 
  Info, 
  AlertCircle,
  TrendingUp,
  DollarSign,
  Briefcase,
  ChevronRight,
  TrendingDown,
  Scale,
  Download,
  Lock,
  Unlock
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { BRAZIL_STATES, Material, PricingData, MarketInsight } from './types.ts';
import { getMarketInsight } from './services/geminiService.ts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Link da plataforma de pagamento (ex: Kiwify, Hotmart, etc.)
const CHECKOUT_URL = "https://pay.kiwify.com.br/YOUR_PAYMENT_LINK"; // Altere para seu link de checkout real

export default function App() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isPremium, setIsPremium] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('precifica_premium') === 'true';
    }
    return false;
  });

  useEffect(() => {
    localStorage.setItem('precifica_premium', String(isPremium));
  }, [isPremium]);

  const [data, setData] = useState<PricingData>({
    laborCostPerHour: 8.02, // R$ 1.412 / 176h (Salário Mínimo 2024/2025)
    timeSpentHours: 2,
    materials: [],
    overheadMonthly: 500,
    region: 'São Paulo (SP)',
    city: '',
    category: '',
    targetMargin: 30,
  });
  const [marketInsight, setMarketInsight] = useState<MarketInsight | null>(null);
  const [isLoadingMarket, setIsLoadingMarket] = useState(false);

  // Constants
  const WORKING_DAYS_MONTH = 22;
  const WORKING_HOURS_DAY = 8;
  const TOTAL_WORKING_HOURS_MONTH = WORKING_DAYS_MONTH * WORKING_HOURS_DAY;

  // Calculations
  const calculations = useMemo(() => {
    const labor = data.laborCostPerHour * data.timeSpentHours;
    const materialsTotal = data.materials.reduce((acc, curr) => acc + curr.cost, 0);
    const overheadPerProject = (data.overheadMonthly / TOTAL_WORKING_HOURS_MONTH) * data.timeSpentHours;
    const totalCost = labor + materialsTotal + overheadPerProject;
    const targetPrice = totalCost * (1 + (data.targetMargin / 100));
    
    return {
      labor,
      materialsTotal,
      overheadPerProject,
      totalCost,
      targetPrice
    };
  }, [data]);

  const fetchMarketData = async () => {
    if (!data.category) return;
    setIsLoadingMarket(true);
    const insight = await getMarketInsight(data.category, data.region, data.city, calculations.totalCost, data.targetMargin);
    setMarketInsight(insight);
    setIsLoadingMarket(false);
    setStep(3);
  };

  const addMaterial = () => {
    setData(prev => ({
      ...prev,
      materials: [...prev.materials, { id: crypto.randomUUID(), name: '', cost: 0 }]
    }));
  };

  const updateMaterial = (id: string, field: keyof Material, value: string | number) => {
    setData(prev => ({
      ...prev,
      materials: prev.materials.map(m => m.id === id ? { ...m, [field]: value } : m)
    }));
  };

  const removeMaterial = (id: string) => {
    setData(prev => ({
      ...prev,
      materials: prev.materials.filter(m => m.id !== id)
    }));
  };

  const exportToPDF = () => {
    if (!marketInsight) return;

    const doc = new jsPDF();
    const now = new Date();
    const formattedDate = now.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Dark slate & gold accents
    const primaryColor = [10, 11, 13]; // #0A0B0D (Charcoal/Dark Gray)
    const accentColor = [212, 175, 55]; // #D4AF37 (Gold accent)
    const grayBg = [249, 250, 251]; // #F9FAFB
    const textGray = [75, 85, 99]; // #4B5563

    // Header Stripe (Sleek accent and brand bar)
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 15, 'F');
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(0, 15, 210, 2, 'F');

    // Title / App Brand
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("PRECIFICA.BR", 20, 35);
    
    // Tiny subtitle
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(156, 163, 175);
    doc.text("Orçamento Profissional para Freelancers & Empreendedores", 20, 42);

    // Date
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(textGray[0], textGray[1], textGray[2]);
    doc.text(`GERADO EM: ${formattedDate}`, 190, 35, { align: 'right' });

    // Header separator line
    doc.setDrawColor(229, 231, 235);
    doc.line(20, 48, 190, 48);

    // --- SEÇÃO 1: INFORMAÇÕES DO PROJETO ---
    doc.setFillColor(grayBg[0], grayBg[1], grayBg[2]);
    doc.rect(20, 54, 170, 35, 'F');
    doc.setDrawColor(229, 231, 235);
    doc.rect(20, 54, 170, 35, 'D');

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("INFO DO PROJETO / CATEGORIA DO SERVIÇO", 25, 62);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    doc.text("Serviço / Categoria:", 25, 72);
    doc.setFont("helvetica", "bold");
    doc.text(data.category || "-", 60, 72);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    doc.text("Estado / Região:", 25, 80);
    doc.setFont("helvetica", "bold");
    doc.text(data.region || "-", 60, 80);

    doc.setFont("helvetica", "normal");
    doc.text("Cidade:", 120, 80);
    doc.setFont("helvetica", "bold");
    doc.text(data.city || "Não especificado", 135, 80);

    // --- SEÇÃO 2: DETALHAMENTO DE CUSTOS OBTIDOS ---
    let currentY = 100;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("DETALHAMENTO DE CUSTOS OPERACIONAIS (R$)", 20, currentY);
    currentY += 5;

    const tableData = [
      ["Tipo de Custo", "Fórmula / Critério de Rateio", "Valor Equivalente"],
      [
        "Mão de Obra de Produção", 
        `R$ ${data.laborCostPerHour.toFixed(2)}/h × ${data.timeSpentHours.toFixed(2)}h`, 
        `R$ ${calculations.labor.toFixed(2)}`
      ],
      [
        "Insumos & Materiais", 
        `${data.materials.length} material(is) relacionado(s)`, 
        `R$ ${calculations.materialsTotal.toFixed(2)}`
      ],
      [
        "Fração Custos Fixos (Rateio)", 
        `Rateio de Custo Fixo de R$ ${data.overheadMonthly.toFixed(2)}/mês`, 
        `R$ ${calculations.overheadPerProject.toFixed(2)}`
      ],
      [
        "Custo Operacional Total (Break-even)", 
        "Limite mínimo de viabilidade (sem margem)", 
        `R$ ${calculations.totalCost.toFixed(2)}`
      ]
    ];

    autoTable(doc, {
      startY: currentY,
      head: [tableData[0]],
      body: tableData.slice(1),
      theme: 'grid',
      headStyles: {
        fillColor: [17, 24, 39], // tailwind gray 900
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5
      },
      styles: {
        fontSize: 8,
        cellPadding: 4,
        lineColor: [229, 231, 235],
        textColor: [55, 65, 81]
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 60 },
        1: { cellWidth: 75 },
        2: { fontStyle: 'bold', halign: 'right', cellWidth: 35 }
      },
      margin: { left: 20, right: 20 },
      didParseCell: function (cellData) {
        // highlight break-even / cumulative sum row
        if (cellData.row.index === 3) {
          cellData.cell.styles.fillColor = [243, 244, 246];
          cellData.cell.styles.textColor = [17, 24, 39];
          cellData.cell.styles.fontStyle = 'bold';
        }
      }
    });

    currentY = (doc as any).lastAutoTable.finalY + 12;

    // --- SEÇÃO 3: ESTRATÉGIA COMERCIAL ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("ESTRATÉGIA COMERCIAL & PREÇO SUGERIDO", 20, currentY);
    currentY += 5;

    // Golden / Slate Gray card
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(229, 231, 235);
    doc.rect(20, currentY, 170, 32, 'FD');

    // Accent left bar
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(20, currentY, 2, 32, 'F');

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text("MARGEM DESEJADA", 26, currentY + 10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`${data.targetMargin}%`, 26, currentY + 18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text("PREÇO DE ALVO CALCULADO", 65, currentY + 10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`R$ ${calculations.targetPrice.toFixed(2)}`, 65, currentY + 18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text("PREÇO FINAL SUGERIDO (IA)", 125, currentY + 10);
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`R$ ${marketInsight.suggestedPrice.toFixed(2)}`, 125, currentY + 19);

    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.5);
    doc.setTextColor(156, 163, 175);
    doc.text("Recomendação baseada em benchmark regional", 125, currentY + 25);

    currentY += 40;

    // --- SEÇÃO 4: BENCHMARK REGIONAL & DETALHES DE MERCADO ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`BENCHMARK REGIONAL PARA ${data.region.toUpperCase()}`, 20, currentY);
    currentY += 5;

    doc.setFillColor(243, 244, 246);
    doc.rect(20, currentY, 170, 18, 'F');
    doc.setDrawColor(229, 231, 235);
    doc.rect(20, currentY, 170, 18, 'D');

    // Horizontal statistics
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text("PROJETADO DE ACORDO COM COMPARAÇÃO DIRETA DE CONCORRENTES REGIONAIS", 25, currentY + 5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    doc.text("Preço Mínimo: ", 25, currentY + 12);
    doc.setFont("helvetica", "bold");
    doc.text(`R$ ${marketInsight.low.toFixed(2)}`, 45, currentY + 12);

    doc.setFont("helvetica", "normal");
    doc.text("Preço Médio: ", 80, currentY + 12);
    doc.setFont("helvetica", "bold");
    doc.text(`R$ ${marketInsight.average.toFixed(2)}`, 100, currentY + 12);

    doc.setFont("helvetica", "normal");
    doc.text("Preço Premium: ", 135, currentY + 12);
    doc.setFont("helvetica", "bold");
    doc.text(`R$ ${marketInsight.high.toFixed(2)}`, 158, currentY + 12);

    currentY += 26;

    // --- SEÇÃO 5: JUSTIFICATIVA & ANÁLISE IA DO GEMINI ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("AVALIAÇÃO E JUSTIFICATIVA DO CONSULTOR IA:", 20, currentY);
    currentY += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    const splitJustify = doc.splitTextToSize(marketInsight.justification, 170);
    doc.text(splitJustify, 20, currentY);
    currentY += (splitJustify.length * 4) + 6;

    // Safety multi-page check
    if (currentY + 45 > 280) {
      doc.addPage();
      currentY = 25;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("DIAGNÓSTICO E VIABILIDADE DE MERCADO:", 20, currentY);
    currentY += 5;

    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 65, 81);
    const splitAnalysis = doc.splitTextToSize(marketInsight.analysis, 170);
    doc.text(splitAnalysis, 20, currentY);
    currentY += (splitAnalysis.length * 4) + 10;

    // Safety page check
    if (currentY + 25 > 280) {
      doc.addPage();
      currentY = 25;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("Fatores Competitivos Regionais Identificados:", 20, currentY);
    currentY += 5;

    marketInsight.regionalFactors.forEach((factor) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
      doc.text("• ", 25, currentY);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(55, 65, 81);
      doc.text(factor, 28, currentY);
      currentY += 5;
    });

    // Final Footer Note
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("Precifica.BR • Orçamento Estratégico Independente de Serviços", 105, 287, { align: 'center' });

    doc.save(`PrecificaBR_Relatorio_${(data.category || "Orcamento").trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] font-sans text-[#E5E7EB] selection:bg-accent selection:text-black">
      {/* Header */}
      <header className="bg-black/50 border-b border-white/5 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center shadow-lg shadow-accent/20">
              <Scale className="text-black w-6 h-6" />
            </div>
            <h1 className="text-xl font-light tracking-widest uppercase">Precifica<span className="font-bold accent-text italic text-xs">.BR</span></h1>
          </div>
          <div className="flex gap-8 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
            <span className={step === 1 ? "text-accent border-b border-accent pb-1" : ""}>01 Custos</span>
            <span className={step === 2 ? "text-accent border-b border-accent pb-1" : ""}>02 Mercado</span>
            <span className={step === 3 ? "text-accent border-b border-accent pb-1" : ""}>03 Estratégia</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {/* STEP 1: COST CALCULATOR */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              <div className="lg:col-span-8 space-y-8">
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <Briefcase className="w-5 h-5 text-gray-400" />
                    <h2 className="text-xl font-medium tracking-tight">Mão de Obra e Tempo</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 glass-card p-8 shadow-2xl">
                    <div className="space-y-3">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Valor Hora (R$)</label>
                      <input 
                        type="number"
                        id="labor_rate"
                        value={data.laborCostPerHour}
                        onChange={(e) => setData(prev => ({ ...prev, laborCostPerHour: Number(e.target.value) }))}
                        className="w-full bg-black/40 border border-gray-800 rounded-lg p-4 text-xl font-mono focus:outline-none focus:border-accent transition-colors"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Tempo Estimado</label>
                      <div className="flex gap-4">
                        <div className="flex-1 space-y-1">
                          <input 
                            type="number"
                            placeholder="Horas"
                            value={Math.floor(data.timeSpentHours)}
                            onChange={(e) => {
                              const hrs = Math.max(0, Number(e.target.value));
                              const mins = (data.timeSpentHours % 1) * 60;
                              setData(prev => ({ ...prev, timeSpentHours: hrs + (mins / 60) }));
                            }}
                            className="w-full bg-black/40 border border-gray-800 rounded-lg p-4 text-xl font-mono focus:outline-none focus:border-accent transition-colors"
                          />
                          <span className="text-[9px] text-gray-600 uppercase font-bold tracking-widest ml-1">Horas</span>
                        </div>
                        <div className="flex-1 space-y-1">
                          <input 
                            type="number"
                            placeholder="Minutos"
                            min="0"
                            max="59"
                            value={Math.round((data.timeSpentHours % 1) * 60)}
                            onChange={(e) => {
                              const hrs = Math.floor(data.timeSpentHours);
                              const mins = Math.max(0, Math.min(59, Number(e.target.value)));
                              setData(prev => ({ ...prev, timeSpentHours: hrs + (mins / 60) }));
                            }}
                            className="w-full bg-black/40 border border-gray-800 rounded-lg p-4 text-xl font-mono focus:outline-none focus:border-accent transition-colors"
                          />
                          <span className="text-[9px] text-gray-600 uppercase font-bold tracking-widest ml-1">Minutos</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-gray-400" />
                      <h2 className="text-xl font-medium tracking-tight">Materiais e Custos Fixos</h2>
                    </div>
                    <button 
                      onClick={addMaterial}
                      id="add_material"
                      className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest accent-text hover:opacity-80 transition-opacity"
                    >
                      <Plus className="w-4 h-4" /> Adicionar Material
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {data.materials.map((m) => (
                      <div key={m.id} className="flex gap-4 glass-card p-5 items-end group shadow-lg">
                        <div className="flex-1 space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Nome do Material</label>
                          <input 
                            type="text"
                            placeholder="Ex: Domínio .com.br"
                            value={m.name}
                            onChange={(e) => updateMaterial(m.id, 'name', e.target.value)}
                            className="w-full bg-black/20 border border-gray-800 rounded p-2 text-sm focus:outline-none focus:border-accent"
                          />
                        </div>
                        <div className="w-32 space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Custo (R$)</label>
                          <input 
                            type="number"
                            value={m.cost}
                            onChange={(e) => updateMaterial(m.id, 'cost', Number(e.target.value))}
                            className="w-full bg-black/20 border border-gray-800 rounded p-2 text-sm font-mono text-right focus:outline-none focus:border-accent"
                          />
                        </div>
                        <button 
                          onClick={() => removeMaterial(m.id)}
                          className="p-2 text-gray-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                    <div className="glass-card p-8 shadow-2xl mt-8 space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold border-b border-gray-800 pb-2 inline-block">Custos Fixos Mensais (R$)</h3>
                          <p className="text-[10px] uppercase text-gray-500 font-bold tracking-widest mt-2">Total de gastos operacionais por mês</p>
                        </div>
                        <div className="text-right">
                          <input 
                            type="number"
                            value={data.overheadMonthly}
                            onChange={(e) => setData(prev => ({ ...prev, overheadMonthly: Number(e.target.value) }))}
                            className="w-32 bg-black/40 border border-gray-800 rounded p-3 text-xl font-mono text-right focus:outline-none focus:border-accent"
                          />
                        </div>
                      </div>
                      <div className="p-4 bg-white/5 rounded-xl flex items-center gap-3 text-[11px] text-gray-400 border border-white/5">
                        <Info className="w-4 h-4 accent-text" />
                        <p>Rateio baseado em 176h/mês. Custo para este serviço: <span className="font-mono accent-text">R$ {calculations.overheadPerProject.toFixed(2)}</span></p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Sidebar Summary */}
              <div className="lg:col-span-4">
                <div className="glass-card p-10 shadow-2xl sticky top-24 border-white/10">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-10 text-center">Resumo de Investimento</h3>
                  
                  <div className="space-y-6 mb-10">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400 uppercase text-[10px] font-bold">Mão de Obra</span>
                      <span className="font-mono">R$ {calculations.labor.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400 uppercase text-[10px] font-bold">Materiais</span>
                      <span className="font-mono">R$ {calculations.materialsTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400 uppercase text-[10px] font-bold">Fixos (Rateio)</span>
                      <span className="font-mono">R$ {calculations.overheadPerProject.toFixed(2)}</span>
                    </div>
                    <div className="pt-8 border-t border-white/10 flex flex-col items-center">
                      <span className="text-[10px] uppercase font-bold text-gray-500 mb-2">Custo de Realização</span>
                      <span className="text-5xl font-light tracking-tighter accent-text">R$ {Math.floor(calculations.totalCost)}<span className="text-xl text-gray-500">,{((calculations.totalCost % 1) * 100).toFixed(0).padStart(2, '0')}</span></span>
                    </div>
                  </div>

                  <button 
                    onClick={() => setStep(2)}
                    id="go_to_market"
                    className="btn-primary w-full py-5 rounded-xl text-sm flex items-center justify-center gap-3 group"
                  >
                    CONSULTAR MERCADO <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                  <p className="mt-6 text-[9px] text-gray-600 text-center leading-relaxed uppercase tracking-widest">
                    Este valor representa seu break-even operacional unitário.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: MARKET SELECTOR */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-2xl mx-auto space-y-12 py-12"
            >
              <div className="text-center space-y-4">
                <h2 className="text-4xl font-light tracking-widest uppercase">Contexto de <span className="accent-text font-bold">Mercado</span></h2>
                <p className="text-gray-500 uppercase text-[10px] font-bold tracking-[0.3em]">IA para estimativa de valor regional</p>
              </div>

              <div className="space-y-10 glass-card p-12 shadow-3xl border-white/10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
                      <MapPin className="w-4 h-4 accent-text" /> Estado
                    </label>
                    <select 
                      id="region"
                      value={data.region}
                      onChange={(e) => setData(prev => ({ ...prev, region: e.target.value }))}
                      className="w-full p-4 bg-black/40 border border-gray-800 rounded-xl font-medium focus:outline-none focus:border-accent transition-all appearance-none text-[#E5E7EB]"
                    >
                      {BRAZIL_STATES.map(state => <option key={state} value={state} className="bg-[#0A0B0D]">{state}</option>)}
                    </select>
                  </div>

                  <div className="space-y-4">
                    <label className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
                      <MapPin className="w-4 h-4 accent-text opacity-50" /> Cidade (Opcional)
                    </label>
                    <input 
                      type="text"
                      id="city"
                      placeholder="Ex: São Paulo, Campinas..."
                      value={data.city}
                      onChange={(e) => setData(prev => ({ ...prev, city: e.target.value }))}
                      className="w-full p-4 bg-black/40 border border-gray-800 rounded-xl font-medium focus:outline-none focus:border-accent transition-all text-[#E5E7EB]"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
                    <TrendingUp className="w-4 h-4 accent-text" /> O que você oferece?
                  </label>
                  <input 
                    type="text"
                    id="category"
                    placeholder="Ex: Consultoria de Branding & Logo"
                    value={data.category}
                    onChange={(e) => setData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full p-4 bg-black/40 border border-gray-800 rounded-xl font-medium focus:outline-none focus:border-accent transition-all text-[#E5E7EB]"
                  />
                  <p className="text-[9px] text-gray-600 uppercase font-bold tracking-widest italic">Dica: Detalhe o serviço para mais precisão.</p>
                </div>

                <div className="pt-6 space-y-4">
                  <button 
                    onClick={fetchMarketData}
                    disabled={!data.category || isLoadingMarket}
                    className="btn-primary w-full py-6 rounded-2xl text-lg flex items-center justify-center gap-4 disabled:opacity-30 disabled:cursor-not-allowed shadow-3xl"
                  >
                    {isLoadingMarket ? (
                      <>
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-black border-t-transparent" />
                        PROCESSANDO DADOS...
                      </>
                    ) : (
                      <>CALCULAR PREÇO JUSTO <TrendingUp className="w-6 h-6" /></>
                    )}
                  </button>
                  <button 
                    onClick={() => setStep(1)}
                    className="w-full py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
                  >
                    REVER CUSTOS OPERACIONAIS
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: RESULTS & STRATEGY */}
          {step === 3 && marketInsight && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              {!isPremium ? (
                /* Paywall Screen for maximum conversion */
                <div className="max-w-2xl mx-auto py-6">
                  <div className="glass-card p-8 md:p-12 shadow-3xl border-white/10 relative overflow-hidden flex flex-col items-center text-center space-y-8">
                    {/* Background gold glow */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-accent/15 rounded-full blur-3xl -z-10" />

                    {/* Locked Icon Badge */}
                    <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center border border-accent/20 text-accent">
                      <Lock className="w-8 h-8" />
                    </div>

                    {/* Launch badge */}
                    <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-amber-500/10 text-accent border border-amber-500/20 uppercase tracking-widest">
                      PROMOÇÃO DE LANÇAMENTO 🚀
                    </span>

                    {/* Title and Description */}
                    <div className="space-y-3">
                      <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
                        Descubra o Seu Preço Justo com IA <span className="accent-text">🧠</span>
                      </h2>
                      <p className="text-sm text-gray-400 max-w-lg mx-auto leading-relaxed">
                        Nossa Inteligência Artificial já processou os seus custos e analisou o mercado da sua região. Desbloqueie o seu resultado agora!
                      </p>
                    </div>

                    {/* Benefits List */}
                    <div className="w-full max-w-md bg-white/5 border border-white/5 rounded-2xl p-6 text-left space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-5 h-5 rounded-full bg-accent/25 flex items-center justify-center text-accent shrink-0 mt-0.5 font-bold text-xs">
                          📊
                        </div>
                        <p className="text-sm text-gray-300">
                          Veja o <span className="text-white font-bold">Preço Final Sugerido</span> exato para não ter prejuízo.
                        </p>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-5 h-5 rounded-full bg-accent/25 flex items-center justify-center text-accent shrink-0 mt-0.5 font-bold text-xs">
                          💡
                        </div>
                        <p className="text-sm text-gray-300">
                          Acesse a <span className="text-white font-bold">análise comercial exclusiva</span> gerada pelo Gemini.
                        </p>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-5 h-5 rounded-full bg-accent/25 flex items-center justify-center text-accent shrink-0 mt-0.5 font-bold text-xs">
                          📄
                        </div>
                        <p className="text-sm text-gray-300">
                          Baixe o <span className="text-white font-bold">relatório completo em PDF</span> para enviar aos seus clientes.
                        </p>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-5 h-5 rounded-full bg-accent/25 flex items-center justify-center text-accent shrink-0 mt-0.5 font-bold text-xs">
                          📈
                        </div>
                        <p className="text-sm text-gray-300">
                          Descubra a sua <span className="text-white font-bold">margem de lucro real</span> calculada automaticamente.
                        </p>
                      </div>
                    </div>

                    {/* Price Offer Section */}
                    <div className="space-y-1">
                      <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">
                        Acesso Vitalício
                      </p>
                      <div className="flex items-baseline justify-center gap-2">
                        <span className="text-gray-500 line-through text-sm">De R$ 49,90</span>
                        <span className="text-gray-400 text-sm">por apenas</span>
                      </div>
                      <div className="text-4xl md:text-5xl font-extrabold text-[#D4AF37] tracking-tight">
                        R$ 19,90
                      </div>
                      <p className="text-xs text-gray-500 max-w-sm mx-auto pt-2">
                        Pague uma vez e use para sempre, com direito a todas as atualizações.
                      </p>
                    </div>

                    {/* CTA Button */}
                    <motion.a
                      href={CHECKOUT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.02, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full max-w-md py-4.5 bg-accent hover:bg-accent/90 text-black font-extrabold uppercase tracking-widest rounded-xl text-center shadow-lg shadow-accent/20 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                    >
                      🚀 DESBLOQUEAR MEU RESULTADO AGORA
                    </motion.a>

                    {/* Simulation bypass (subtle and excellent for user verification) */}
                    <div className="pt-4 border-t border-white/5 w-full">
                      <button 
                        onClick={() => setIsPremium(true)}
                        className="text-[10px] text-gray-600 hover:text-accent font-bold uppercase tracking-widest transition-colors cursor-pointer"
                      >
                        [ Modo Teste: Simular Liberação de Acesso ]
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Visual Chart */}
                  <div className="lg:col-span-12 xl:col-span-8 glass-card p-10 shadow-3xl space-y-10 border-white/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-6">
                      <div>
                        <h2 className="text-2xl font-light tracking-widest uppercase">Benchmark <span className="accent-text font-bold">Regional</span></h2>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mt-2">Sua posição competitiva em {data.region}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-[9px] font-bold uppercase tracking-widest bg-accent/10 border border-accent/20 text-accent px-3 py-2.5 rounded-full flex items-center gap-1.5 select-none">
                          <Unlock className="w-3 h-3" /> PREMIUM ATIVO
                        </span>
                        <button 
                          onClick={() => setIsPremium(false)}
                          className="text-[9px] font-bold uppercase tracking-widest bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white px-3 py-2.5 rounded-full transition-all cursor-pointer"
                          title="Voltar para a tela de vendas"
                        >
                          Bloquear (Modo Teste)
                        </button>
                        <button 
                          onClick={exportToPDF}
                          className="text-[10px] font-bold uppercase tracking-widest bg-accent hover:bg-accent/80 text-black px-4 py-2.5 rounded-full transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent/20 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Baixar Relatório em PDF
                        </button>
                        <button 
                          onClick={() => setStep(2)}
                          className="text-[10px] font-bold uppercase tracking-widest bg-white/5 px-4 py-2.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          Nova Pesquisa
                        </button>
                      </div>
                    </div>

                  <div className="h-80 w-full font-mono text-[10px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={[
                          { name: 'Custo Base', value: calculations.totalCost, color: '#1F2937' },
                          { name: 'Seu Alvo', value: calculations.targetPrice, color: '#D4AF37' },
                          { name: 'Sugestão IA', value: marketInsight.suggestedPrice, color: '#E5E7EB' },
                          { name: 'Mínimo', value: marketInsight.low, color: '#111827' },
                          { name: 'Média', value: marketInsight.average, color: '#374151' },
                          { name: 'Premium', value: marketInsight.high, color: '#9CA3AF' },
                        ]}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1F2937" />
                        <XAxis 
                          dataKey="name" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: '#6B7280', fontSize: 9 }}
                          angle={-15}
                          textAnchor="end"
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: '#6B7280' }}
                          tickFormatter={(val) => `R$ ${val}`}
                        />
                        <RechartsTooltip 
                          cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-[#1A1D24] border border-white/10 p-4 rounded-xl text-xs font-mono shadow-3xl backdrop-blur-xl">
                                  <p className="uppercase tracking-widest text-gray-500 mb-1">{payload[0].payload.name}</p>
                                  <p className="font-bold text-lg accent-text">R$ {Number(payload[0].value).toFixed(2)}</p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={40}>
                          {
                            [
                              { color: '#1F2937' }, // Custo Base
                              { color: '#D4AF37' }, // Seu Alvo
                              { color: '#E5E7EB' }, // Sugestão IA
                              { color: '#111827' }, // Mínimo
                              { color: '#374151' }, // Média
                              { color: '#9CA3AF' }, // Premium
                            ].map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))
                          }
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-gray-800">
                    <div className="p-6 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Gap p/ Média</p>
                      <div className="flex items-center gap-3 text-2xl font-light font-mono">
                        {calculations.totalCost < marketInsight.average ? (
                          <div className="flex items-center text-emerald-500">
                            <TrendingDown size={20} />
                            -{((1 - (calculations.totalCost / marketInsight.average)) * 100).toFixed(0)}%
                          </div>
                        ) : (
                          <div className="flex items-center text-rose-500">
                            <TrendingUp size={20} />
                            +{( ((calculations.totalCost / marketInsight.average) - 1) * 100).toFixed(0)}%
                          </div>
                        )}
                      </div>
                      <p className="text-[9px] text-gray-600 uppercase tracking-widest font-bold">Viabilidade Operacional</p>
                    </div>
                    <div className="p-6 bg-white/5 rounded-2xl border border-white/5 space-y-3">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Margem Alvo (%)</p>
                      <div className="flex items-center justify-between gap-4">
                        <input 
                          type="range"
                          min="0"
                          max="200"
                          step="5"
                          value={data.targetMargin}
                          onChange={(e) => setData(prev => ({ ...prev, targetMargin: Number(e.target.value) }))}
                          className="flex-1 accent-accent"
                        />
                        <span className="text-xl font-light font-mono accent-text w-12 text-right">
                          {data.targetMargin}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-white/5">
                        <p className="text-[9px] text-gray-600 uppercase tracking-widest font-bold">Preço Desejado:</p>
                        <span className="text-[10px] font-mono text-gray-400">R$ {calculations.targetPrice.toFixed(2)}</span>
                      </div>
                      <button 
                        onClick={fetchMarketData}
                        disabled={isLoadingMarket}
                        className="w-full mt-2 py-2 text-[8px] font-bold uppercase tracking-widest bg-accent/10 accent-text rounded hover:bg-accent/20 transition-colors disabled:opacity-50"
                      >
                        {isLoadingMarket ? "Processando..." : "Atualizar Insights IA"}
                      </button>
                    </div>
                    <div className="p-6 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Percepção de Valor</p>
                      {calculations.totalCost > marketInsight.high ? (
                        <div className="flex items-center text-orange-500 font-bold text-sm uppercase tracking-widest">
                          <AlertCircle size={18} className="mr-2" /> Risco de Preço
                        </div>
                      ) : (
                        <div className="flex items-center text-emerald-500 font-bold text-sm uppercase tracking-widest">
                          <Scale size={18} className="mr-2" /> Competitivo
                        </div>
                      )}
                      <p className="text-[9px] text-gray-600 uppercase tracking-widest font-bold">Status da Oferta</p>
                    </div>
                  </div>
                </div>

                {/* AI Analysis Sidebar */}
                <div className="lg:col-span-12 xl:col-span-4 space-y-8">
                  <div className="glass-card p-10 shadow-3xl h-full flex flex-col border-white/10">
                    <div className="flex items-center gap-3 mb-8 border-b border-gray-800 pb-4">
                      <BarChart3 className="w-5 h-5 accent-text" />
                      <h3 className="text-sm font-bold uppercase tracking-[0.2em]">Insights do <span className="accent-text">Consultor IA</span></h3>
                    </div>
                    <div className="flex-1 space-y-8">
                      <p className="text-xs text-gray-400 leading-[1.8] italic font-light tracking-wide">
                        "{marketInsight.analysis}"
                      </p>
                      
                      <div className="space-y-4">
                        <h4 className="text-[9px] font-bold uppercase tracking-[0.3em] text-gray-600">Alavancas Locais ({data.region})</h4>
                        <div className="flex flex-col gap-3">
                          {marketInsight.regionalFactors.map((factor, i) => (
                            <div key={i} className="flex items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/5">
                              <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                                {factor}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-10 mt-auto">
                        <p className="text-[10px] mb-6 text-gray-600 font-bold uppercase tracking-[0.3em]">Valuation Estratégico</p>
                        <div className="bg-white/5 border border-white/10 p-8 rounded-2xl relative overflow-hidden group hover:border-accent/30 transition-colors">
                          <div className="absolute -top-4 -right-4 p-2 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity">
                            <TrendingUp size={120} />
                          </div>
                          <h4 className="text-[10px] font-bold tracking-widest text-[#D4AF37] uppercase mb-4">
                            Ideal Price Target
                          </h4>
                          <p className="text-5xl font-light mt-2 tracking-tighter">
                            R$ {Math.floor(marketInsight.suggestedPrice)}<span className="text-xl text-gray-600">,{((marketInsight.suggestedPrice % 1) * 100).toFixed(0).padStart(2, '0')}</span>
                          </p>
                          <div className="mt-8 p-4 bg-white/5 rounded-xl border border-white/5">
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2">Justificativa da IA</p>
                            <p className="text-[11px] text-gray-500 leading-relaxed italic">
                              {marketInsight.justification}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => setStep(1)}
                      className="mt-10 py-4 text-[9px] font-bold uppercase tracking-[0.4em] text-gray-600 hover:text-accent transition-colors flex items-center justify-center gap-2 border-t border-gray-800"
                    >
                      Reiniciar Consultoria
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center gap-8 text-[9px] text-gray-600 font-bold uppercase tracking-[0.4em]">
        <p>© 2026 Precifica.BR • Governança de Preço para Freelancers</p>
        <div className="flex gap-10">
          <a href="#" className="hover:text-accent transition-colors">Privacidade</a>
          <a href="#" className="hover:text-accent transition-colors">Termos</a>
          <a href="#" className="hover:text-accent transition-colors">Suporte</a>
        </div>
      </footer>
    </div>
  );
}
