import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TicketListComponent } from './tickets-list';
import { TicketFormComponent } from './tickets-form';
import { TicketDetailComponent } from './tickets-detail';
import { StatusBadgeComponent } from './status-badge';
import { FilterStatusPipe } from './filter-status';

const routes: Routes = [
  { path: '', component: TicketListComponent },
  { path: 'novo', component: TicketFormComponent,
    canDeactivate: [component => component.canDeactivate()] },
  { path: ':id', component: TicketDetailComponent },
];

@NgModule({
  declarations: [TicketListComponent, TicketFormComponent, TicketDetailComponent, StatusBadgeComponent, FilterStatusPipe],
  imports: [CommonModule, ReactiveFormsModule, RouterModule.forChild(routes),
    MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
})
export class TicketsModule {}
