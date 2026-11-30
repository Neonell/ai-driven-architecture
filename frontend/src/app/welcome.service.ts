import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface WelcomeResponse {
  message: string;
}

@Injectable({ providedIn: 'root' })
export class WelcomeService {
  private readonly http = inject(HttpClient);

  getWelcome(): Observable<WelcomeResponse> {
    return this.http.get<WelcomeResponse>('/api/welcome');
  }
}
