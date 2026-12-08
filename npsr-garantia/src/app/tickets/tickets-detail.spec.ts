import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TicketDetailComponent } from './tickets-detail';
import { TicketsModule } from './tickets-module';

describe('detalhes do ticket', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'abc-123' }) } } },
      ],
    }).compileComponents();
  });

  it('exibe o ticket após a resposta da API', async () => {
    const fixture = TestBed.createComponent(TicketDetailComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/tickets/abc-123').flush({
      id: 'abc-123', createdAt: '2025-01-01T12:00:00Z', catalogCode: 'CAT-1',
      serialNumber: 'SERIE-1', manufacturingDate: '2025-01-01', purchaseDate: '',
      runtimeHours: 1, customerName: 'Cliente', phone: '11999999999',
      email: 'cliente@example.com', problem: 'Falha', tests: 'Teste',
      isNew: 'yes', powerApplied: 'yes', canApplyPower: 'yes', hasAccess: 'yes',
      inService: 'yes', nonFunctional: 'yes', scenario: 'none',
      evaluation: { status: 'NPSR Pre-Authorized', explanation: 'Aprovado', reasonCode: 'NPSR', notes: 'Notas' },
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Ticket #ABC-123');
    expect(fixture.nativeElement.textContent).toContain('CAT-1');
    expect(fixture.nativeElement.textContent).toContain('GARANTIA EXPIRA EM');
    expect(fixture.nativeElement.textContent).toContain('01/07/2026');
    expect(fixture.nativeElement.textContent).not.toContain('Carregando ticket');
  });

  it('exibe erro quando o ticket não é encontrado', async () => {
    const fixture = TestBed.createComponent(TicketDetailComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/tickets/abc-123')
      .flush({ error: 'Ticket não encontrado.' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Ticket não encontrado.');
    expect(fixture.nativeElement.textContent).not.toContain('Carregando ticket');
  });
});
