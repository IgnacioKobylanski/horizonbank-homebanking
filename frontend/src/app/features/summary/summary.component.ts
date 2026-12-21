import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { MovementsApi, RecentMovement } from '../../core/api/movements.api';
import { movementDetail, movementTitle } from '../../core/movement-format';
import { MoneyPipe } from '../../core/money.pipe';

const CURRENCY_NAMES: Record<string, string> = {
  ARS: 'pesos',
  USD: 'dólares',
};

@Component({
  selector: 'app-summary',
  imports: [DatePipe, MatCardModule, MatButtonModule, MoneyPipe, RouterLink],
  templateUrl: './summary.component.html',
  styleUrl: './summary.component.scss',
})
export class SummaryComponent implements OnInit {
  private readonly accountsApi = inject(AccountsApi);
  private readonly movementsApi = inject(MovementsApi);

  readonly accounts = signal<Account[]>([]);
  readonly movements = signal<RecentMovement[]>([]);
  readonly loadingAccounts = signal(true);
  readonly loadingMovements = signal(true);
  readonly error = signal<string | null>(null);

  readonly totals = computed(() => {
    const cents = new Map<string, number>();
    for (const account of this.accounts()) {
      cents.set(account.currency, (cents.get(account.currency) ?? 0) + Math.round(account.balance * 100));
    }
    return [...cents.entries()].map(([currency, total]) => ({ currency, total: total / 100 }));
  });

  private readonly accountById = computed(
    () => new Map(this.accounts().map((account) => [account.id, account])),
  );

  ngOnInit(): void {
    this.accountsApi.list().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.loadingAccounts.set(false);
      },
      error: () => {
        this.loadingAccounts.set(false);
        this.error.set('No pudimos cargar tus cuentas.');
      },
    });
    this.movementsApi.listRecent(8).subscribe({
      next: (page) => {
        this.movements.set(page.items);
        this.loadingMovements.set(false);
      },
      error: () => {
        this.loadingMovements.set(false);
        this.error.set('No pudimos cargar tus movimientos.');
      },
    });
  }

  currencyName(code: string): string {
    return CURRENCY_NAMES[code] ?? code;
  }

  accountLabel(movement: RecentMovement): string {
    const account = this.accountById().get(movement.accountId);
    return account ? (account.alias ?? account.type) : '';
  }

  currencyOf(movement: RecentMovement): string {
    return this.accountById().get(movement.accountId)?.currency ?? 'ARS';
  }

  title(movement: RecentMovement): string {
    return movementTitle(movement.type, movement.direction);
  }

  detail(movement: RecentMovement): string | null {
    return movementDetail(movement.type, movement.description);
  }
}