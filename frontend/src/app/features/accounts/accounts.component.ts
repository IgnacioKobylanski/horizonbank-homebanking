import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Router, RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-accounts',
  imports: [MatCardModule, MatButtonModule, CurrencyPipe, RouterLink],
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.scss',
})
export class AccountsComponent implements OnInit {
  private readonly accountsApi = inject(AccountsApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly accounts = signal<Account[]>([]);

  ngOnInit(): void {
    this.accountsApi.list().subscribe((accounts) => this.accounts.set(accounts));
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}