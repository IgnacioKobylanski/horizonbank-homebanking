import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type CardBrand = 'VISA' | 'MASTERCARD';
export type CardStatus = 'ACTIVE' | 'BLOCKED';

export interface Card {
  id: string;
  accountId: string;
  brand: CardBrand;
  last4: string;
  holderName: string;
  expiryMonth: number;
  expiryYear: number;
  status: CardStatus;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class CardsApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Card[]> {
    return this.http.get<Card[]>('/api/v1/cards');
  }

  create(accountId: string, brand: CardBrand): Observable<Card> {
    return this.http.post<Card>('/api/v1/cards', { accountId, brand });
  }

  block(id: string): Observable<Card> {
    return this.http.post<Card>(`/api/v1/cards/${id}/block`, {});
  }

  unblock(id: string): Observable<Card> {
    return this.http.post<Card>(`/api/v1/cards/${id}/unblock`, {});
  }
}