import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: 'summary',
        loadComponent: () =>
          import('./features/summary/summary.component').then((m) => m.SummaryComponent),
      },
      {
        path: 'accounts',
        loadComponent: () =>
          import('./features/accounts/accounts.component').then((m) => m.AccountsComponent),
      },
      {
        path: 'accounts/new',
        loadComponent: () =>
          import('./features/account-create/account-create.component').then(
            (m) => m.AccountCreateComponent,
          ),
      },
      {
        path: 'accounts/:id/statement',
        loadComponent: () =>
          import('./features/statement/statement.component').then((m) => m.StatementComponent),
      },
      {
        path: 'accounts/:id/deposit',
        loadComponent: () =>
          import('./features/deposit/deposit.component').then((m) => m.DepositComponent),
      },
      {
        path: 'transfer',
        loadComponent: () =>
          import('./features/transfer/transfer.component').then((m) => m.TransferComponent),
      },
      { path: '', pathMatch: 'full', redirectTo: 'summary' },
      {
        path: 'exchange',
        loadComponent: () =>
          import('./features/exchange/exchange.component').then((m) => m.ExchangeComponent),
      },
      {
        path: 'cards',
        loadComponent: () =>
          import('./features/cards/cards.component').then((m) => m.CardsComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'summary' },
];
