import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Ticket, scenarios, warrantyExpirationDate } from '../core/npsr';
import { TicketService } from '../core/ticket.service';

@Component({ selector: 'app-ticket-detail', standalone: false, templateUrl: './tickets-detail.html' })
export class TicketDetailComponent implements OnInit {
  ticket?: Ticket;
  error = '';
  loading = true;
  readonly scenarios = scenarios;
  readonly warrantyExpirationDate = warrantyExpirationDate;
  constructor(private readonly route: ActivatedRoute, private readonly service: TicketService,
    private readonly changeDetector: ChangeDetectorRef) {}
  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.error = 'Ticket não encontrado.'; this.loading = false; return; }
    this.service.get(id).subscribe({
      next: ticket => { this.ticket = ticket; this.loading = false; this.changeDetector.markForCheck(); },
      error: error => { this.loading = false; this.error = error.status === 404 ? 'Ticket não encontrado.' : 'Não foi possível carregar o ticket. Verifique a conexão com a API.'; this.changeDetector.markForCheck(); },
    });
  }
  answer(value: string): string { return value === 'yes' ? 'Sim' : value === 'no' ? 'Não' : 'Não informado'; }
  scenarioLabel(value: string): string { return this.scenarios.find(s => s.value === value)?.label ?? value; }
}
