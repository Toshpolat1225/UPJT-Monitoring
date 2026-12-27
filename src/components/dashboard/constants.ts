export interface FuelStyle {
  limit: string;
  fact: string;
}

// ============================================================
// Constants
// ============================================================

export const FUEL_ORDER = ['DIESEL', 'PETROL', 'SPG'] as const;
export type FuelCode = (typeof FUEL_ORDER)[number];

export const FUEL_STYLES: Record<string, FuelStyle> = {
  DIESEL: { limit: 'hsl(var(--chart-diesel-limit))', fact: 'hsl(var(--chart-diesel-fact))' },
  PETROL: { limit: 'hsl(var(--chart-petrol-limit))', fact: 'hsl(var(--chart-petrol-fact))' },
  SPG: { limit: 'hsl(var(--chart-spg-limit))', fact: 'hsl(var(--chart-spg-fact))' },
};
