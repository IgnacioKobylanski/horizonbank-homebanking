import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  documentType: 'DNI' | 'PASSPORT';
  documentNumber: string;
  phone?: string;
  birthDate: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  userId: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class RegisterApi {
  private readonly http = inject(HttpClient);

  create(request: RegisterRequest): Observable<RegisterResult> {
    return this.http.post<RegisterResult>('/api/v1/auth/register', request);
  }
}