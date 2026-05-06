/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Material {
  id: string;
  name: string;
  cost: number;
}

export interface PricingData {
  laborCostPerHour: number;
  timeSpentHours: number;
  materials: Material[];
  overheadMonthly: number;
  region: string;
  city: string;
  category: string;
  targetMargin: number;
}

export interface MarketInsight {
  low: number;
  average: number;
  high: number;
  currency: string;
  analysis: string;
  regionalFactors: string[];
  suggestedPrice: number;
  justification: string;
}

export const BRAZIL_STATES = [
  "Acre (AC)", "Alagoas (AL)", "Amapá (AP)", "Amazonas (AM)", "Bahia (BA)",
  "Ceará (CE)", "Distrito Federal (DF)", "Espírito Santo (ES)", "Goiás (GO)",
  "Maranhão (MA)", "Mato Grosso (MT)", "Mato Grosso do Sul (MS)", "Minas Gerais (MG)",
  "Pará (PA)", "Paraíba (PB)", "Paraná (PR)", "Pernambuco (PE)", "Piauí (PI)",
  "Rio de Janeiro (RJ)", "Rio Grande do Norte (RN)", "Rio Grande do Sul (RS)",
  "Rondônia (RO)", "Roraima (RR)", "Santa Catarina (SC)", "São Paulo (SP)",
  "Sergipe (SE)", "Tocantins (TO)"
];
