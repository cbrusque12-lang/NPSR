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
      catalogCode: 'CAT-1', serialNumber: 'SERIE-1', manufacturingDate: '01/01/2025', purchaseDate: '02/01/2025',
      customerName: 'Cliente', companyName: 'Empresa Exemplo', phone: '11999999999', email: 'cliente@example.com',
      problem: 'Falha no equipamento', tests: 'Teste de energia',
    });
    component.submit();
    expect(component.form.controls.runtimeHours.hasError('required')).toBe(true);
    http.expectNone('/api/tickets');
    component.form.controls.runtimeHours.setValue(0);
    component.submit();
    const req = http.expectOne('/api/tickets');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.serialNumber).toBe('SERIE-1');
    expect(req.request.body.companyName).toBe('Empresa Exemplo');
    expect(req.request.body.manufacturingDate).toBe('2025-01-01');
    expect(req.request.body.purchaseDate).toBe('2025-01-02');
    expect(req.request.body.runtimeHours).toBe(0);
    req.flush({ id: '123' });
    http.verify();
  });

  it('valida datas no formato brasileiro, inclusive datas inexistentes e futuras', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const manufacturing = component.form.controls.manufacturingDate;
    const purchase = component.form.controls.purchaseDate;
    for (const value of ['2025-01-01', '31/02/2024', '01/01/9999', '1/01/2025']) {
      manufacturing.setValue(value);
      purchase.setValue(value);
      expect(manufacturing.hasError('date')).toBe(true);
      expect(purchase.hasError('date')).toBe(true);
    }
    manufacturing.setValue('29/02/2024');
    purchase.setValue('');
    expect(manufacturing.valid).toBe(true);
    expect(purchase.valid).toBe(true);
    manufacturing.setValue('');
    expect(manufacturing.hasError('required')).toBe(true);
  });

  it('atualiza o vencimento da garantia conforme a data de fabricação', () => {
    const fixture = TestBed.createComponent(TicketFormComponent);
    fixture.detectChanges();
    const expiration: HTMLInputElement = fixture.nativeElement.querySelector('input[readonly]');
    expect(expiration.value).toBe('');
    fixture.componentInstance.form.controls.manufacturingDate.setValue('31/08/2023');
    fixture.detectChanges();
    expect(expiration.value).toBe('28/02/2025');
    fixture.componentInstance.form.controls.manufacturingDate.setValue('31/02/2023');
    fixture.detectChanges();
    expect(expiration.value).toBe('');
  });

  it('usa a data de fabricação na avaliação preliminar', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const now = new Date();
    const today = `${String(now.getUTCDate()).padStart(2, '0')}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${now.getUTCFullYear()}`;
    component.form.patchValue({
      manufacturingDate: today, runtimeHours: 1, isNew: 'yes', powerApplied: 'yes',
      hasAccess: 'yes', scenario: 'none',
    });
    expect(component.evaluation.status).toBe('NPSR Pre-Authorized');
    component.form.controls.manufacturingDate.setValue('data inválida');
    expect(component.evaluation.status).toBe('Avaliação manual');
  });

  it('limita o tempo de funcionamento a 13.149 horas', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const runtimeHours = component.form.controls.runtimeHours;
    runtimeHours.setValue(13149);
    expect(runtimeHours.valid).toBe(true);
    runtimeHours.setValue(13149.01);
    expect(runtimeHours.hasError('max')).toBe(true);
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
    http.verify();
  });

  it('considera o tempo convertido na avaliação preliminar', () => {
    const component = TestBed.createComponent(TicketFormComponent).componentInstance;
    const now = new Date();
    const today = `${String(now.getUTCDate()).padStart(2, '0')}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${now.getUTCFullYear()}`;
    component.form.patchValue({
      manufacturingDate: today, runtimeHours: 1, isNew: 'yes', powerApplied: 'yes',
      hasAccess: 'yes', scenario: 'none',
    });
    expect(component.evaluation.status).toBe('NPSR Pre-Authorized');
    component.runtimeUnit.setValue(24);
    expect(component.evaluation.status).toBe('Avaliação manual');
  });
});
