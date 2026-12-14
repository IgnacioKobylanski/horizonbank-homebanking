import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { AccountsApi } from '../../core/api/accounts.api';
import { describeError } from '../../core/api/error-message';

const MESSAGES: Record<string, string> = {
  'Alias already in use': 'Ese alias ya está en uso.',
  'Unsupported currency': 'Esa moneda no está disponible.',
  'Account type not allowed': 'Ese tipo de cuenta no está permitido.',
};

@Component({
  selector: 'app-account-create',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './account-create.component.html',
  styleUrl: './account-create.component.scss',
})
export class AccountCreateComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly accountsApi = inject(AccountsApi);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    currency: ['ARS', Validators.required],
    type: this.fb.control<'SAVINGS' | 'CHECKING'>('SAVINGS', Validators.required),
    alias: ['', Validators.pattern(/^[A-Za-z0-9.]{6,30}$/)],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    this.accountsApi
      .create({
        currency: value.currency,
        type: value.type,
        alias: value.alias.trim() || undefined,
      })
      .subscribe({
        next: () => this.router.navigateByUrl('/accounts'),
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(describeError(err, MESSAGES, 'No se pudo crear la cuenta.'));
        },
      });
  }
}