import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TicketFormComponent } from './tickets-form';
import { TicketsModule } from './tickets-module';

describe('formulário de ticket', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketsModule],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });
  it('não envia dados inválidos e envia os dados válidos à API', () => {
    const fixture = TestBed.createComponent(TicketFormComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    component.submit();
    expect(component.error).toContain('Revise');
    http.expectNone('/api/tickets');
    component.form.patchValue({
      catalogCode: 'CAT-1', serialNumber: 'SERIE-1', manufacturingDate: '01/01/2025', shipmentDate: '02/01/2025',
      customerName: 'Cliente', companyName: 'Empresa Exemplo', phone: '11999999999', email: 'cliente@example.com',
      problem: 'Falha no equipamento', tests: 'Teste de energia',
    });
    component.submit();
    const req = http.expectOne('/api/tickets');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.serialNumber).toBe('SERIE-1');
    expect(req.request.body.companyName).toBe('Empresa Exemplo');
    expect(req.request.body.manufacturingDate).toBe('2025-01-01');
    expect(req.request.body.shipmentDate).toBe('2025-01-02');
    req.flush({ id: '123' });
    http.verify();
  });

  it('valida datas no formato brasileiro, inclusive datas inexistentes e futuras', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const manufacturing = component.form.controls.manufacturingDate;
    const shipment = component.form.controls.shipmentDate;
    for (const value of ['2025-01-01', '31/02/2024', '01/01/9999', '1/01/2025']) {
      manufacturing.setValue(value);
      shipment.setValue(value);
      expect(manufacturing.hasError('date')).toBe(true);
      expect(shipment.hasError('date')).toBe(true);
    }
    manufacturing.setValue('29/02/2024');
    shipment.setValue('');
    expect(manufacturing.valid).toBe(true);
    expect(shipment.valid).toBe(true);
    manufacturing.setValue('');
    expect(manufacturing.hasError('required')).toBe(true);
  });

  it('usa a data de envio convertida na avaliação preliminar', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const now = new Date();
    const today = `${String(now.getUTCDate()).padStart(2, '0')}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${now.getUTCFullYear()}`;
    component.form.patchValue({
      shipmentDate: today, runtimeHours: 1, isNew: 'yes', powerApplied: 'yes',
      hasAccess: 'yes', scenario: 'none',
    });
    expect(component.evaluation.status).toBe('NPSR Pre-Authorized');
    component.form.controls.shipmentDate.setValue('data inválida');
    expect(component.evaluation.status).toBe('Avaliação manual');
  });

  it('limita o tempo de funcionamento a 13.149 horas', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const runtimeHours = component.form.controls.runtimeHours;
    runtimeHours.setValue(13149);
    expect(runtimeHours.valid).toBe(true);
    runtimeHours.setValue(13149.01);
    expect(runtimeHours.hasError('max')).toBe(true);
    runtimeHours.setValue(null);
    expect(runtimeHours.valid).toBe(true);
  });

  it('converte a unidade escolhida para horas ao enviar e revalida o limite', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    component.form.patchValue({
      catalogCode: 'CAT-1', serialNumber: 'SERIE-1', manufacturingDate: '01/01/2025',
      customerName: 'Cliente', phone: '11999999999', email: 'cliente@example.com',
      problem: 'Falha', tests: 'Teste', runtimeHours: 2,
    });
    for (const [unit, expected] of [[1, 2], [24, 48], [168, 336], [720, 1440]] as const) {
      component.runtimeUnit.setValue(unit);
      component.submit();
      const request = http.expectOne('/api/tickets');
      expect(request.request.body.runtimeHours).toBe(expected);
      expect(request.request.body.runtimeUnit).toBeUndefined();
      request.flush({ id: '123' });
    }
    component.form.controls.runtimeHours.setValue(19);
    expect(component.form.controls.runtimeHours.hasError('max')).toBe(true);
    component.runtimeUnit.setValue(24);
    expect(component.form.controls.runtimeHours.valid).toBe(true);
    component.form.controls.runtimeHours.setValue(null);
    component.submit();
    const request = http.expectOne('/api/tickets');
    expect(request.request.body.runtimeHours).toBeNull();
    request.flush({ id: '123' });
    http.verify();
  });

  it('considera o tempo convertido na avaliação preliminar', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const now = new Date();
    const today = `${String(now.getUTCDate()).padStart(2, '0')}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${now.getUTCFullYear()}`;
    component.form.patchValue({
      shipmentDate: today, runtimeHours: 1, isNew: 'yes', powerApplied: 'yes',
      hasAccess: 'yes', scenario: 'none',
    });
    expect(component.evaluation.status).toBe('NPSR Pre-Authorized');
    component.runtimeUnit.setValue(24);
    expect(component.evaluation.status).toBe('Avaliação manual');
  });
});
