export type Answer = 'yes' | 'no' | 'unknown';
export type Scenario =
  | 'none' | 'unknown' | 'missing-parts' | 'assembly' | 'installed-over-24'
  | 'service-code-600' | 'psa' | 'physical-damage' | 'misapplication'
  | 'wrong-order' | 'mislabelled' | 'shipping-damage' | 'unopened' | 'solved' | 'other';

export interface TicketInput {
  catalogCode: string;
  serialNumber: string;
  manufacturingDate: string;
  customerName: string;
  companyName?: string;
  phone: string;
  email: string;
  problem: string;
  tests: string;
  runtimeHours: number | null;
  purchaseDate: string;
  isNew: Answer;
  powerApplied: Answer;
  canApplyPower: Answer;
  hasAccess: Answer;
  inService: Answer;
  nonFunctional: Answer;
  scenario: Scenario;
}

export interface Evaluation {
  status: 'NPSR Pre-Authorized' | 'NPSR In Review' | 'NPSR Rejected' | 'Avaliação manual';
  reasonCode: string;
  notes: string;
  explanation: string;
}

export interface Ticket extends TicketInput {
  id: string;
  createdAt: string;
  evaluation: Evaluation;
}

export const scenarios: { value: Scenario; label: string }[] = [
  { value: 'unknown', label: 'Ainda não identificado' },
  { value: 'none', label: 'Nenhum dos cenários abaixo' },
  { value: 'missing-parts', label: 'Produto com peças faltantes' },
  { value: 'assembly', label: 'Material montado incorretamente' },
  { value: 'installed-over-24', label: 'Falha após mais de 24 horas de instalação' },
  { value: 'service-code-600', label: 'Available Services Code igual a 600' },
  { value: 'psa', label: 'PSA / Product Notice orienta devolução pela garantia' },
  { value: 'physical-damage', label: 'Produto danificado, embalagem intacta' },
  { value: 'misapplication', label: 'Uso ou aplicação incorreta pelo cliente' },
  { value: 'wrong-order', label: 'Produto ou quantidade pedidos incorretamente' },
  { value: 'mislabelled', label: 'Produto com etiqueta ou marcação incorreta' },
  { value: 'shipping-damage', label: 'Dano de transporte ou embalagem danificada' },
  { value: 'unopened', label: 'Produto não aberto' },
  { value: 'solved', label: 'Problema resolvido durante os testes' },
  { value: 'other', label: 'Outro cenário' },
];

const rejected: Partial<Record<Scenario, [string, string]>> = {
  'missing-parts': ['NPSR Rejected Manufacturing Error - missing parts', 'Replace by warranty transaction if it applies - "Manufacturing Error"'],
  assembly: ['NPSR Rejected Manufacturing Error - incorrectly assembled', 'Replace by warranty transaction if it applies - "Manufacturing Error"'],
  'installed-over-24': ['NPSR Rejected Consumable Warranty', 'Replace by warranty transaction if it applies - "Consumable Warranty"'],
  'service-code-600': ['NPSR Rejected Consumable Warranty', 'Replace by warranty transaction if it applies - "Consumable Warranty"'],
  psa: ['NPSR Rejected PSA/PN/Program Return', 'Replace by warranty transaction if it applies - "PSA/PN/Program Return"'],
  'physical-damage': ['NPSR Rejected The return has physical damage', 'Replace by warranty transaction if it applies - physical damage'],
  misapplication: ['NPSR Rejected Customer missaplication', 'Customer misapplication details:'],
  'wrong-order': ['NPSR Rejected Ordered wrong', 'Customer ordered the wrong product or the wrong quantity of product, Contact to Distributor'],
  mislabelled: ['NPSR Rejected Shipping Discrepancy', 'Replace by warranty transaction if it applies - "Shipping Discrepancy"'],
  'shipping-damage': ['NPSR Rejected Shipping damage', 'Replace by warranty transaction if it applies - Material damaged with box damaged'],
  unopened: ['NPSR Rejected Unopened product', 'Contact your distributor'],
  solved: ['NPSR Rejected No Return Required', 'NPSR Rejected Warranty Saved, Problem solved by troubleshooting'],
};

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export function warrantyExpirationDate(manufacturingDate: string): string {
  const date = parseDate(manufacturingDate);
  if (!date) return '';
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 18);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export function evaluateNpsr(input: TicketInput, now = new Date()): Evaluation {
  const rejection = rejected[input.scenario];
  if (rejection) {
    return { status: 'NPSR Rejected', reasonCode: rejection[0], notes: rejection[1],
      explanation: 'O cenário informado corresponde a uma condição de rejeição da planilha.' };
  }
  const manual = (explanation: string): Evaluation => ({
    status: 'Avaliação manual', reasonCode: 'Others',
    notes: 'Exchange to be evaluated by Customer Care', explanation,
  });
  if (input.scenario !== 'none') return manual('Identifique ou encaminhe o cenário para avaliação manual.');

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const minDate = new Date(today);
  const day = minDate.getUTCDate();
  minDate.setUTCDate(1);
  minDate.setUTCMonth(minDate.getUTCMonth() - 18);
  const lastDay = new Date(Date.UTC(minDate.getUTCFullYear(), minDate.getUTCMonth() + 1, 0)).getUTCDate();
  minDate.setUTCDate(Math.min(day, lastDay));
  const manufactured = parseDate(input.manufacturingDate);

  if (input.runtimeHours !== null && input.runtimeHours >= 0 && input.runtimeHours < 24 &&
      input.isNew === 'yes' && input.powerApplied === 'yes' && input.hasAccess === 'yes' &&
      manufactured !== null && manufactured >= minDate && manufactured <= today) {
    return { status: 'NPSR Pre-Authorized', reasonCode: 'NPSR Pre-Authorized',
      notes: 'Replace by NPSR. NPSR Pre-Authorized',
      explanation: 'Todos os critérios de pré-autorização informados foram atendidos.' };
  }
  if (input.hasAccess === 'no' && (input.canApplyPower === 'no' || input.inService === 'no') &&
      input.nonFunctional === 'yes') {
    return { status: 'NPSR In Review', reasonCode: 'NPSR In Review',
      notes: 'Replace by NPSR. NPSR In Review',
      explanation: 'Sem acesso ao produto, com falha confirmada e critérios de pré-autorização não verificáveis.' };
  }
  return manual('Os dados informados não correspondem a uma condição conclusiva da planilha.');
}
