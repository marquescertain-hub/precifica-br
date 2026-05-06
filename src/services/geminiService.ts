/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { MarketInsight } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getMarketInsight(category: string, region: string, city: string, totalCost: number, targetMargin: number): Promise<MarketInsight> {
  const marginMultiplier = 1 + (targetMargin / 100);
  const location = city ? `${city}, ${region}` : region;
  const prompt = `Analise o mercado em "${location}" para o seguinte serviço/produto: "${category}". 
  
  DADOS DO USUÁRIO:
  - Localização: ${location}
  - Custo Total de Produção: R$ ${totalCost.toFixed(2)}
  - Margem de Lucro Alvo: ${targetMargin}% (Preço ideal de custo + margem: R$ ${(totalCost * marginMultiplier).toFixed(2)})

  OBJETIVO:
  Compare o preço ideal do usuário com os preços praticados na região.
  
  FORNEÇA EM JSON:
  - low, average, high: Preços de mercado na região.
  - suggestedPrice: Um preço FINAL sugerido. Se o custo+margem do usuário for muito maior que a média, sugira um valor competitivo e mencione a necessidade de reduzir custos. Se for menor, sugira um valor que maximize o lucro sem perder competitividade.
  - justification: Explique por que você sugeriu ESSE preço específico (ex: "Acima da média por ser uma região de alta demanda", ou "Abaixo da sua margem alvo para entrar no mercado local").
  - analysis: Análise geral do cenário.
  - regionalFactors: 3 fatores locais.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["low", "average", "high", "currency", "analysis", "regionalFactors", "suggestedPrice", "justification"],
          properties: {
            low: { type: Type.NUMBER },
            average: { type: Type.NUMBER },
            high: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            analysis: { type: Type.STRING },
            regionalFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedPrice: { type: Type.NUMBER },
            justification: { type: Type.STRING }
          }
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return result as MarketInsight;
  } catch (error) {
    console.error("Erro ao buscar insights do Gemini:", error);
    return {
      low: totalCost * 0.8,
      average: totalCost * 1.2,
      high: totalCost * 1.5,
      currency: "BRL",
      analysis: "Erro na conexão com a IA.",
      regionalFactors: ["Conexão instável"],
      suggestedPrice: totalCost * 1.3,
      justification: "Calculado automaticamente com margem de 30% (fallback)."
    };
  }
}
