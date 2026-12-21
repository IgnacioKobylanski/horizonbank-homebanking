import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { TransfersApi } from '../../core/api/transfers.api';
import { MoneyPipe } from '../../core/money.pipe';

interface Receipt {
  id: string;
  createdAt: string;
  amount: number;
  currency: string;
  concept: string | null;
  source: string;
  destination: string;
}

const MESSAGES: Record<string, string> = {
  'Insufficient funds': 'Saldo insuficiente.',
  'Destination account not found': 'No existe la cuenta de destino.',
  'Account not found': 'No se encontró la cuenta de origen.',
  'Account is not active': 'La cuenta de origen no está activa.',
  'Source and destination must be different accounts':
    'La cuenta de origen y la de destino deben ser distintas.',
  'Accounts must share the same currency': 'Las dos cuentas deben tener la misma moneda.',
  'Invalid amount': 'El monto no es válido.',
};

@Component({
  selector: 'app-transfer',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MoneyPipe,
    DatePipe,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './transfer.component.html',
  styleUrl: './transfer.component.scss',
})
export class TransferComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly accountsApi = inject(AccountsApi);
  private readonly transfersApi = inject(TransfersApi);

  private idempotencyKey = crypto.randomUUID();

  readonly accounts = signal<Account[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly receipt = signal<Receipt | null>(null);

  readonly form = this.fb.group({
    sourceAccountId: ['', Validators.required],
    destination: ['', [Validators.required, Validators.maxLength(30)]],
    amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    concept: ['', Validators.maxLength(140)],
  });

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.idempotencyKey = crypto.randomUUID();
      this.error.set(null);
    });
  }

  ngOnInit(): void {
    this.loadAccounts();
  }

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    const source = this.accounts().find((account) => account.id === value.sourceAccountId);

    this.transfersApi
      .create(
        {
          sourceAccountId: value.sourceAccountId,
          destination: value.destination.trim(),
          amount: value.amount as number,
          concept: value.concept.trim() || undefined,
        },
        this.idempotencyKey,
      )
      .subscribe({
        next: (transfer) => {
          this.loading.set(false);
          this.receipt.set({
            id: transfer.id,
            createdAt: transfer.createdAt,
            amount: transfer.amount,
            currency: source?.currency ?? 'ARS',
            concept: transfer.concept,
            source: source?.alias ?? source?.type ?? '',
            destination: value.destination.trim(),
          });
          this.form.reset({ sourceAccountId: value.sourceAccountId });
          this.loadAccounts();
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(this.describe(err));
        },
      });
  }

  newTransfer(): void {
    this.receipt.set(null);
  }

  print(): void {
    window.print();
  }

  private loadAccounts(): void {
    this.accountsApi.list().subscribe((accounts) => {
      this.accounts.set(accounts);
      if (!this.form.controls.sourceAccountId.value && accounts.length > 0) {
        this.form.controls.sourceAccountId.setValue(accounts[0].id);
      }
    });
  }

  private describe(err: HttpErrorResponse): string {
    if (err.status === 0 || err.status >= 500) {
      return 'No pudimos confirmar la operación. Podés reintentar sin riesgo de duplicarla.';
    }
    const body = err.error;
    if (body?.errors && typeof body.errors === 'object') {
      return Object.values(body.errors).join('. ');
    }
    if (typeof body?.detail === 'string') {
      return MESSAGES[body.detail] ?? body.detail;
    }
    return 'No se pudo realizar la transferencia.';
  }
}
