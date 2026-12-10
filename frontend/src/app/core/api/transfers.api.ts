import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface TransferRequest {
  sourceAccountId: string;
  destination: string;
  amount: number;
  concept?: string;
}

export interface Transfer {
  id: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amount: number;
  status: string;
  concept: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class TransfersApi {
  private readonly http = inject(HttpClient);

  create(request: TransferRequest, idempotencyKey: string): Observable<Transfer> {
    return this.http.post<Transfer>('/api/v1/transfers', request, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  }
}