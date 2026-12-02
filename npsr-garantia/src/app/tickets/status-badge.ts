import { Component, Input } from '@angular/core';
import { Evaluation } from '../core/npsr';

@Component({
  selector: 'app-status-badge',
  standalone: false,
  template: '<span class="status" [class.approved]="status === \'NPSR Pre-Authorized\'" [class.review]="status === \'NPSR In Review\'" [class.rejected]="status === \'NPSR Rejected\'"><span class="status-dot"></span>{{ status }}</span>',
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: Evaluation['status'];
}
