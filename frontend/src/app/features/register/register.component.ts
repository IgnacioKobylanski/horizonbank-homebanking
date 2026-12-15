import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { describeError } from '../../core/api/error-message';
import { RegisterApi } from '../../core/api/register.api';
import { AuthService } from '../../core/auth.service';

const MESSAGES: Record<string, string> = {
  'Email already registered': 'Ya existe una cuenta con ese email.',
  'Document already registered': 'Ya existe un cliente con ese documento.',
  'You must be at least 18 years old': 'Tenés que ser mayor de 18 años.',
};

const MINIMUM_AGE = 18;

function adult(control: AbstractControl<string>): ValidationErrors | null {
  if (!control.value) {
    return null;
  }
  const birth = new Date(`${control.value}T00:00:00`);
  const limit = new Date();
  limit.setFullYear(limit.getFullYear() - MINIMUM_AGE);
  return birth > limit ? { underage: true } : null;
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly registerApi = inject(RegisterApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      documentType: this.fb.control<'DNI' | 'PASSPORT'>('DNI', Validators.required),
      documentNumber: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{6,20}$/)]],
      phone: ['', Validators.maxLength(30)],
      birthDate: ['', [Validators.required, adult]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(72)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    this.registerApi
      .create({
        firstName: value.firstName.trim(),
        lastName: value.lastName.trim(),
        documentType: value.documentType,
        documentNumber: value.documentNumber.trim(),
        phone: value.phone.trim() || undefined,
        birthDate: value.birthDate,
        email: value.email.trim(),
        password: value.password,
      })
      .subscribe({
        next: () => this.signIn(value.email.trim(), value.password),
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(describeError(err, MESSAGES, 'No se pudo crear la cuenta.'));
        },
      });
  }

  private signIn(email: string, password: string): void {
    this.auth.login(email, password).subscribe({
      next: () => this.router.navigateByUrl('/accounts'),
      error: () => this.router.navigateByUrl('/login'),
    });
  }
}