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
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.scss',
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