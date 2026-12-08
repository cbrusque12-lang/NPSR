import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Answer, evaluateNpsr, Scenario, scenarios, warrantyExpirationDate } from '../core/npsr';
import { TicketService } from '../core/ticket.service';

function nonBlank(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'string' && control.value.trim().length ? null : { required: true };
}

function isoDate(value: string): string {
  return /^\d{2}\/\d{2}\/\d{4}$/.test(value) ? value.split('/').reverse().join('-') : '';
}

function validDate(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (!value) return null;
  if (typeof value !== 'string') return { date: true };
  const iso = isoDate(value);
  if (!iso) return { date: true };
  const date = new Date(iso + 'T00:00:00Z');
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso || date.getTime() > today
    ? { date: true } : null;
}

@Component({
  selector: 'app-ticket-form',
  standalone: false,
  templateUrl: './tickets-form.html',
})
export class TicketFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(TicketService);
  private readonly router = inject(Router);
  readonly runtimeUnit = this.fb.nonNullable.control<1 | 24 | 168 | 720>(1);
  readonly scenarios = scenarios;
  readonly answers: { value: Answer; label: string }[] = [
    { value: 'yes', label: 'Sim' }, { value: 'no', label: 'Não' }, { value: 'unknown', label: 'Não informado' },
  ];
  readonly form = this.fb.group({
    catalogCode: this.fb.nonNullable.control('', [nonBlank, Validators.maxLength(120)]),
    serialNumber: this.fb.nonNullable.control('', [nonBlank, Validators.maxLength(120)]),
    manufacturingDate: this.fb.nonNullable.control('', [Validators.required, validDate]),
    customerName: this.fb.nonNullable.control('', [nonBlank, Validators.maxLength(120)]),
    companyName: this.fb.nonNullable.control('', [Validators.maxLength(120)]),
    phone: this.fb.nonNullable.control('', [nonBlank, Validators.pattern(/^[+0-9()\s.-]{8,30}$/)]),
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email, Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/), Validators.maxLength(254)]),
    problem: this.fb.nonNullable.control('', [nonBlank, Validators.maxLength(5000)]),
    tests: this.fb.nonNullable.control('', [nonBlank, Validators.maxLength(5000)]),
    runtimeHours: this.fb.control<number | null>(null, [
      Validators.required, Validators.min(0),
      control => control.value !== null && control.value * this.runtimeUnit.value > 13149 ? { max: true } : null,
    ]),
    runtimeUnit: this.runtimeUnit,
    purchaseDate: this.fb.nonNullable.control('', [validDate]),
    isNew: this.fb.nonNullable.control<Answer>('unknown'),
    powerApplied: this.fb.nonNullable.control<Answer>('unknown'),
    canApplyPower: this.fb.nonNullable.control<Answer>('unknown'),
    hasAccess: this.fb.nonNullable.control<Answer>('unknown'),
    inService: this.fb.nonNullable.control<Answer>('unknown'),
    nonFunctional: this.fb.nonNullable.control<Answer>('unknown'),
    scenario: this.fb.nonNullable.control<Scenario>('unknown'),
  });
  saving = false;
  saved = false;
  error = '';

  constructor() {
    this.runtimeUnit.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.form.controls.runtimeHours.updateValueAndValidity();
    });
  }

  private get ticketInput() {
    const { runtimeUnit, ...values } = this.form.getRawValue();
    return {
      ...values,
      runtimeHours: values.runtimeHours === null ? null : values.runtimeHours * runtimeUnit,
      manufacturingDate: isoDate(values.manufacturingDate),
      purchaseDate: isoDate(values.purchaseDate),
    };
  }

  get evaluation() { return evaluateNpsr(this.ticketInput); }

  get warrantyExpiration(): string {
    const manufacturingDate = this.form.controls.manufacturingDate;
    return manufacturingDate.valid
      ? warrantyExpirationDate(isoDate(manufacturingDate.value)).split('-').reverse().join('/')
      : '';
  }

  canDeactivate(): boolean {
    return this.saved || !this.form.dirty || confirm('Descartar as informações preenchidas nesta solicitação?');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error = 'Revise os campos obrigatórios e os dados informados.';
      return;
    }
    this.error = '';
    this.saving = true;
    this.service.create(this.ticketInput).subscribe({
      next: ticket => { this.saved = true; this.saving = false; void this.router.navigate(['/tickets', ticket.id]); },
      error: () => { this.saving = false; this.error = 'Não foi possível salvar. Verifique os dados e a conexão com a API.'; },
    });
  }
}
