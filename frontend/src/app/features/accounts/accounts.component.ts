import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { Account, AccountsApi } from '../../core/api/accounts.api';
import { MoneyPipe } from '../../core/money.pipe';

@Component({
  selector: 'app-accounts',
  imports: [MatCardModule, MatButtonModule, MoneyPipe, RouterLink],
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.scss',
})
export class AccountsComponent implements OnInit {
  private readonly accountsApi = inject(AccountsApi);

  readonly accounts = signal<Account[]>([]);

  ngOnInit(): void {
    this.accountsApi.list().subscribe((accounts) => this.accounts.set(accounts));
  }
}
