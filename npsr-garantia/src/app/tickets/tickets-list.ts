import { Component, inject, OnInit } from '@angular/core';
import { TicketService } from '../core/ticket.service';

@Component({
  selector: 'app-tickets-list',
  standalone: false,
  templateUrl: './tickets-list.html',
})
export class TicketListComponent implements OnInit {
  private readonly service = inject(TicketService);
  readonly tickets$ = this.service.tickets$;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.service.load().subscribe({
      next: () => this.loading = false,
      error: () => { this.loading = false; this.error = 'Não foi possível carregar as solicitações. Verifique se a API está em execução.'; },
    });
  }
}
