import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { Movement, MovementsApi } from '../../core/api/movements.api';
import { movementDetail, movementTitle } from '../../core/movement-format';
import { DatePipe } from '@angular/common';
import { MoneyPipe } from '../../core/money.pipe';

@Component({
  selector: 'app-statement',
  imports: [DatePipe, MoneyPipe, RouterLink, MatCardModule, MatButtonModule],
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
    return movementTitle(movement.type, movement.direction);
  }

  detail(movement: Movement): string | null {
    return movementDetail(movement.type, movement.description);
  }
}
