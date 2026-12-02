import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Ticket, TicketInput } from './npsr';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly ticketsSubject = new BehaviorSubject<Ticket[]>([]);
  readonly tickets$ = this.ticketsSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  load(): Observable<Ticket[]> {
    return this.http.get<Ticket[]>('/api/tickets').pipe(tap(tickets => this.ticketsSubject.next(tickets)));
  }

  get(id: string): Observable<Ticket> {
    return this.http.get<Ticket>(`/api/tickets/${encodeURIComponent(id)}`);
  }

  create(input: TicketInput): Observable<Ticket> {
    return this.http.post<Ticket>('/api/tickets', input).pipe(
      tap(ticket => this.ticketsSubject.next([ticket, ...this.ticketsSubject.value])),
    );
  }
}
