import { evaluateNpsr, TicketInput, warrantyExpirationDate } from './npsr';

describe('vencimento da garantia', () => {
  it('soma 18 meses e ajusta ao último dia do mês quando necessário', () => {
    expect(warrantyExpirationDate('2025-01-15')).toBe('2026-07-15');
    expect(warrantyExpirationDate('2023-08-31')).toBe('2025-02-28');
    expect(warrantyExpirationDate('2022-08-31')).toBe('2024-02-29');
  });

  it('não calcula o vencimento para datas inválidas', () => {
    expect(warrantyExpirationDate('')).toBe('');
    expect(warrantyExpirationDate('2025-02-30')).toBe('');
  });
});

describe('avaliação NPSR', () => {
  const now = new Date('2026-12-02T12:00:00Z');
  const eligible: TicketInput = {
    catalogCode: 'CAT', serialNumber: 'SN', manufacturingDate: '2025-06-02',
    customerName: 'Cliente', phone: '11999999999', email: 'cliente@example.com',
    problem: 'Falha', tests: 'Teste', runtimeHours: 23.9, purchaseDate: '2025-06-02',
    isNew: 'yes', powerApplied: 'yes', canApplyPower: 'yes', hasAccess: 'yes', inService: 'yes',
    nonFunctional: 'yes', scenario: 'none',
  };
  it('pré-autoriza com menos de 24 horas e fabricação no limite de 18 meses', () => {
    expect(evaluateNpsr(eligible, now).status).toBe('NPSR Pre-Authorized');
  });
  it('usa fabricação, não compra, para determinar o limite de 18 meses', () => {
    expect(evaluateNpsr({ ...eligible, manufacturingDate: '2025-06-01', purchaseDate: '2026-12-02' }, now).status).toBe('Avaliação manual');
    expect(evaluateNpsr({ ...eligible, manufacturingDate: '2025-06-02', purchaseDate: '2020-01-01' }, now).status).toBe('NPSR Pre-Authorized');
  });
  it('encaminha duração de 24 horas ou fabricação anterior ao limite para análise manual', () => {
    expect(evaluateNpsr({ ...eligible, runtimeHours: 24 }, now).status).toBe('Avaliação manual');
    expect(evaluateNpsr({ ...eligible, manufacturingDate: '2025-06-01' }, now).status).toBe('Avaliação manual');
  });
  it('prioriza rejeição explícita mesmo com outros critérios atendidos', () => {
    const result = evaluateNpsr({ ...eligible, scenario: 'service-code-600' }, now);
    expect(result.status).toBe('NPSR Rejected');
    expect(result.reasonCode).toBe('NPSR Rejected Consumable Warranty');
  });
  it('exige falta de acesso, falha confirmada e ausência de energia ou de serviço para revisão', () => {
    const review = { ...eligible, hasAccess: 'no' as const, canApplyPower: 'no' as const };
    expect(evaluateNpsr(review, now).status).toBe('NPSR In Review');
    expect(evaluateNpsr({ ...review, nonFunctional: 'unknown' }, now).status).toBe('Avaliação manual');
    expect(evaluateNpsr({ ...review, scenario: 'unknown' }, now).status).toBe('Avaliação manual');
  });
  it('não presume elegibilidade com dados faltantes ou futuros', () => {
    expect(evaluateNpsr({ ...eligible, runtimeHours: null }, now).status).toBe('Avaliação manual');
    expect(evaluateNpsr({ ...eligible, manufacturingDate: '2026-12-03' }, now).status).toBe('Avaliação manual');
  });
});
