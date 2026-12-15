import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'accounts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/accounts/accounts.component').then((m) => m.AccountsComponent),
  },
  {
    path: 'transfer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transfer/transfer.component').then((m) => m.TransferComponent),
  },
  {
    path: 'accounts/:id/statement',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/statement/statement.component').then((m) => m.StatementComponent),
  },

  {
    path: 'accounts/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/account-create/account-create.component').then(
        (m) => m.AccountCreateComponent,
      ),
  },
  {
    path: 'accounts/:id/deposit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/deposit/deposit.component').then((m) => m.DepositComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/register/register.component').then((m) => m.RegisterComponent),
  },
  { path: '', pathMatch: 'full', redirectTo: 'accounts' },
  { path: '**', redirectTo: 'accounts' },
];
