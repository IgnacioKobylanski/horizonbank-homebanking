import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { describeError } from '../../core/api/error-message';
import { ExchangeApi, ExchangeSide, Quote, Rate } from '../../core/api/exchange.api';
import { MoneyPipe } from '../../core/money.pipe';

const MESSAGES: Record<string, string> = {
  'Quote expired': 'La cotización venció. Pedí una nueva.',
  'Quote not found': 'No se encontró la cotización.',
  'Insufficient funds': 'Saldo insuficiente.',
  'Invalid amount': 'El monto no es válido.',
  'Amount exceeds the limit per operation': 'El monto supera el límite por operación (10.000).',
  'The pesos account must be in ARS': 'La cuenta en pesos tiene que ser en ARS.',
  'Currency not available for exchange': 'Esa moneda no está disponible para operar.',
  'Account not found': 'No se encontró la cuenta.',
  'Account is not active': 'La cuenta no está activa.',
};

@Component({
  selector: 'app-exchange',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MoneyPipe,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './exchange.component.html',
  styleUrl: './exchange.component.scss',
})
export class ExchangeComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly accountsApi = inject(AccountsApi);
  private readonly exchangeApi = inject(ExchangeApi);

  private timer: ReturnType<typeof setInterval> | null = null;

  readonly accounts = signal<Account[]>([]);
  readonly rates = signal<Rate[]>([]);
  readonly loaded = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly quote = signal<Quote | null>(null);
  readonly done = signal<Quote | null>(null);
  readonly secondsLeft = signal(0);

  readonly pesosAccounts = computed(() => this.accounts().filter((a) => a.currency === 'ARS'));
  readonly foreignAccounts = computed(() => this.accounts().filter((a) => a.currency !== 'ARS'));
  readonly expired = computed(() => this.quote() !== null && this.secondsLeft() === 0);

  readonly form = this.fb.group({
    side: this.fb.control<ExchangeSide>('BUY', Validators.required),
    amount: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
      Validators.max(10000),
      Validators.pattern(/^\d+(\.\d{1,2})?$/),
    ]),
    pesosAccountId: ['', Validators.required],
    foreignAccountId: ['', Validators.required],
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopCountdown());
  }

  ngOnInit(): void {
    this.loadAccounts();
    this.exchangeApi.rates().subscribe((rates) => this.rates.set(rates));
  }

  requestQuote(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    this.exchangeApi
      .quote({
        side: value.side,
        foreignAmount: value.amount as number,
        pesosAccountId: value.pesosAccountId,
        foreignAccountId: value.foreignAccountId,
      })
      .subscribe({
        next: (quote) => {
          this.loading.set(false);
          this.quote.set(quote);
          this.startCountdown(quote.validForSeconds);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(describeError(err, MESSAGES, 'No se pudo cotizar.'));
        },
      });
  }

  confirm(): void {
    const quote = this.quote();
    if (!quote || this.expired() || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.exchangeApi.accept(quote.id).subscribe({
      next: (accepted) => {
        this.loading.set(false);
        this.stopCountdown();
        this.quote.set(null);
        this.done.set(accepted);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(describeError(err, MESSAGES, 'No se pudo completar la operación.'));
        if (err.error?.detail === 'Quote expired') {
          this.stopCountdown();
          this.secondsLeft.set(0);
        }
      },
    });
  }

  cancel(): void {
    this.stopCountdown();
    this.quote.set(null);
    this.error.set(null);
  }

  newOperation(): void {
    this.done.set(null);
    this.form.controls.amount.reset(null);
    this.loadAccounts();
  }

  private loadAccounts(): void {
    this.accountsApi.list().subscribe((accounts) => {
      this.accounts.set(accounts);
      const controls = this.form.controls;
      if (!controls.pesosAccountId.value && this.pesosAccounts().length > 0) {
        controls.pesosAccountId.setValue(this.pesosAccounts()[0].id);
      }
      if (!controls.foreignAccountId.value && this.foreignAccounts().length > 0) {
        controls.foreignAccountId.setValue(this.foreignAccounts()[0].id);
      }
      this.loaded.set(true);
    });
  }

  private startCountdown(seconds: number): void {
    this.stopCountdown();
    const deadline = Date.now() + seconds * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      this.secondsLeft.set(left);
      if (left === 0) {
        this.stopCountdown();
      }
    };
    tick();
    this.timer = setInterval(tick, 500);
  }

  private stopCountdown(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
