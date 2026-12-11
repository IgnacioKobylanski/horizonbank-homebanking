import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { Movement, MovementsApi } from '../../core/api/movements.api';

const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: 'Depósito',
  TRANSFER: 'Transferencia',
};

@Component({
  selector: 'app-statement',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatButtonModule],
  templateUrl: './statement.component.html',
  styleUrl: './statement.component.scss',
})
export class StatementComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly accountsApi = inject(AccountsApi);
  private readonly movementsApi = inject(MovementsApi);

  private accountId = '';

  readonly account = signal<Account | null>(null);
  readonly movements = signal<Movement[]>([]);
  readonly nextCursor = signal<number | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly currency = computed(() => this.account()?.currency ?? 'ARS');

  ngOnInit(): void {
    this.accountId = this.route.snapshot.paramMap.get('id') ?? '';
    this.accountsApi.get(this.accountId).subscribe({
      next: (account) => this.account.set(account),
      error: () => this.error.set('No se encontró la cuenta.'),
    });
    this.loadMore();
  }

  loadMore(): void {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    this.movementsApi.list(this.accountId, this.nextCursor()).subscribe({
      next: (page) => {
        this.movements.update((current) => [...current, ...page.items]);
        this.nextCursor.set(page.nextCursor);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No pudimos cargar los movimientos.');
      },
    });
  }

  title(movement: Movement): string {
    const label = TYPE_LABELS[movement.type] ?? movement.type;
    if (movement.type === 'TRANSFER') {
      const direction = movement.direction === 'CREDIT' ? 'recibida' : 'enviada';
      return `${label} ${direction}`;
    }
    return label;
  }

  detail(movement: Movement): string | null {
    return movement.type === 'TRANSFER' && movement.description !== 'Transfer'
      ? movement.description
      : null;
  }
}