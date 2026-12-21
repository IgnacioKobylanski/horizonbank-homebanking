import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { DepositsApi } from '../../core/api/deposits.api';
import { describeError } from '../../core/api/error-message';
import { MoneyPipe } from '../../core/money.pipe';

const MESSAGES: Record<string, string> = {
  'Amount exceeds the limit per deposit': 'El monto supera el límite por depósito.',
  'Invalid amount': 'El monto no es válido.',
  'Account not found': 'No se encontró la cuenta.',
  'Account is not active': 'La cuenta no está activa.',
};

@Component({
  selector: 'app-deposit',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MoneyPipe,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  templateUrl: './deposit.component.html',
  styleUrl: './deposit.component.scss',
})
export class DepositComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly accountsApi = inject(AccountsApi);
  private readonly depositsApi = inject(DepositsApi);

  private accountId = '';

  readonly account = signal<Account | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    amount: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
      Validators.max(1000000),
      Validators.pattern(/^\d+(\.\d{1,2})?$/),
    ]),
  });

  ngOnInit(): void {
    this.accountId = this.route.snapshot.paramMap.get('id') ?? '';
    this.accountsApi.get(this.accountId).subscribe({
      next: (account) => this.account.set(account),
      error: () => this.error.set('No se encontró la cuenta.'),
    });
  }

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.depositsApi.create(this.accountId, this.form.getRawValue().amount as number).subscribe({
      next: () => this.router.navigate(['/accounts', this.accountId, 'statement']),
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(describeError(err, MESSAGES, 'No se pudo realizar el depósito.'));
      },
    });
  }
}
