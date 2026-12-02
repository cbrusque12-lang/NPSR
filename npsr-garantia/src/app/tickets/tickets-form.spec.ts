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
      catalogCode: 'CAT-1', serialNumber: 'SERIE-1', manufacturingDate: '2025-01-01',
      customerName: 'Cliente', companyName: 'Empresa Exemplo', phone: '11999999999', email: 'cliente@example.com',
      problem: 'Falha no equipamento', tests: 'Teste de energia',
    });
    component.submit();
    const req = http.expectOne('/api/tickets');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.serialNumber).toBe('SERIE-1');
    expect(req.request.body.companyName).toBe('Empresa Exemplo');
    req.flush({ id: '123' });
    http.verify();
  });
});
