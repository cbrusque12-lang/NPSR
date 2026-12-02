import { Pipe, PipeTransform } from '@angular/core';
import { Ticket } from '../core/npsr';

@Pipe({ name: 'filterStatus', standalone: false })
export class FilterStatusPipe implements PipeTransform {
  transform(tickets: Ticket[], status: Ticket['evaluation']['status']): number {
    return tickets.filter(ticket => ticket.evaluation.status === status).length;
  }
}
