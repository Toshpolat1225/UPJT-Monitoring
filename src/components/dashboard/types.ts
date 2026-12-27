export interface BreakdownRow {
  id: string;
  label: string;
  fuelCode: string;
  unit: string;
  type: 'dept-header' | 'dept-data' | 'section-data' | 'total';
  block1Limit: number;
  block1Fact: number;
  block2Limit: number;
  block2Fact: number;
}

export interface Warning {
  id: string;
  label: string;
  pct: number;
  mtdFact: number;
  mtdLimit: number;
}
