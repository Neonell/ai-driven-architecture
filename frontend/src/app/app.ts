import { Component, inject, signal } from '@angular/core';
import { WelcomeService } from './welcome.service';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly welcomeService = inject(WelcomeService);

  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(false);

  protected sayHello(): void {
    this.loading.set(true);
    this.error.set(null);
    this.welcomeService.getWelcome().subscribe({
      next: (response) => {
        this.message.set(response.message);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('The backend could not be reached. Is Quarkus running on port 8080?');
        this.loading.set(false);
      },
    });
  }
}
