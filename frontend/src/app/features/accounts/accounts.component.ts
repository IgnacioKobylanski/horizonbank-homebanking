import { HttpClient } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

interface Account {
  id: string;
  accountNumber: string;
  alias: string | null;
  currency: string;
  type: string;
  balance: number;
}

@Component({
  selector: 'app-accounts',
  imports: [MatCardModule, MatButtonModule, CurrencyPipe],
  template: `
    <div class="page">
      <header>
        <h1>Mis cuentas</h1>
        <button mat-stroked-button (click)="logout()">Salir</button>
      </header>
      @for (account of accounts(); track account.id) {
        <mat-card class="account">
          <mat-card-header>
            <mat-card-title>{{ account.alias ?? account.type }}</mat-card-title>
            <mat-card-subtitle>{{ account.accountNumber }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <p class="balance">
              {{ account.balance | currency: account.currency : 'symbol-narrow' }}
            </p>
          </mat-card-content>
        </mat-card>
      } @empty {
        <p>Todavía no tenés cuentas.</p>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 640px;
      margin: 0 auto;
      padding: 16px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .account {
      margin-bottom: 16px;
    }
    .balance {
      font-size: 1.5rem;
      margin: 8px 0 0;
    }
  `,
})
export class AccountsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly accounts = signal<Account[]>([]);

  ngOnInit(): void {
    this.http.get<Account[]>('/api/v1/accounts').subscribe((accounts) => this.accounts.set(accounts));
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}