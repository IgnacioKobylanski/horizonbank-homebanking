import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';

import { describeError } from '../../core/api/error-message';
import { Card, CardBrand, CardsApi } from '../../core/api/ards.api';

const MESSAGES: Record<string, string> = {
  'Card limit reached': 'Llegaste al máximo de 5 tarjetas.',
  'Account not found': 'No se encontró la cuenta.',
  'Account is not active': 'La cuenta no está activa.',
  'Card not found': 'No se encontró la tarjeta.',
};

@Component({
  selector: 'app-cards',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
  ],
  templateUrl: './cards.component.html',
  styleUrl: './cards.component.scss',
})
export class CardsComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly accountsApi = inject(AccountsApi);
  private readonly cardsApi = inject(CardsApi);

  readonly accounts = signal<Account[]>([]);
  readonly cards = signal<Card[]>([]);
  readonly loaded = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    accountId: ['', Validators.required],
    brand: this.fb.control<CardBrand>('VISA', Validators.required),
  });

  private readonly accountById = computed(
    () => new Map(this.accounts().map((account) => [account.id, account])),
  );

  ngOnInit(): void {
    this.accountsApi.list().subscribe((accounts) => {
      this.accounts.set(accounts);
      if (accounts.length > 0 && !this.form.controls.accountId.value) {
        this.form.controls.accountId.setValue(accounts[0].id);
      }
      this.loaded.set(true);
    });
    this.cardsApi.list().subscribe((cards) => this.cards.set(cards));
  }

  accountLabel(card: Card): string {
    const account = this.accountById().get(card.accountId);
    return account ? `${account.alias ?? account.type} (${account.currency})` : '';
  }

  expiry(card: Card): string {
    const month = String(card.expiryMonth).padStart(2, '0');
    const year = String(card.expiryYear % 100).padStart(2, '0');
    return `${month}/${year}`;
  }

  create(): void {
    if (this.form.invalid || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    const { accountId, brand } = this.form.getRawValue();
    this.cardsApi.create(accountId, brand).subscribe({
      next: (card) => {
        this.busy.set(false);
        this.cards.update((current) => [card, ...current]);
      },
      error: (err: HttpErrorResponse) => this.fail(err, 'No se pudo emitir la tarjeta.'),
    });
  }

  toggle(card: Card): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    const request =
      card.status === 'ACTIVE' ? this.cardsApi.block(card.id) : this.cardsApi.unblock(card.id);
    request.subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.cards.update((current) => current.map((c) => (c.id === updated.id ? updated : c)));
      },
      error: (err: HttpErrorResponse) => this.fail(err, 'No se pudo actualizar la tarjeta.'),
    });
  }

  private fail(err: HttpErrorResponse, fallback: string): void {
    this.busy.set(false);
    this.error.set(describeError(err, MESSAGES, fallback));
  }
}