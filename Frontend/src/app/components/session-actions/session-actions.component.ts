import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-session-actions',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (auth.usuario(); as usuario) {
      <a routerLink="/mi-cuenta" class="site-header__link">Mi cuenta</a>
      <span class="site-header__name" [title]="usuario.nombre">{{ usuario.nombre }}</span>
      <button
        type="button"
        class="site-header__link"
        [disabled]="cerrando()"
        (click)="cerrarSesion()">
        {{ cerrando() ? 'Cerrando sesión...' : 'Cerrar sesión' }}
      </button>
      @if (error()) {
        <span class="site-header__session-error" role="alert">{{ error() }}</span>
      }
    }
  `,
})
export class SessionActionsComponent {
  readonly auth = inject(AuthService);
  readonly cerrando = signal(false);
  readonly error = signal('');

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  cerrarSesion(): void {
    if (this.cerrando()) return;
    this.cerrando.set(true);
    this.error.set('');

    this.auth.cerrarSesion().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.cerrando.set(false);
        void this.router.navigate(['/']);
      },
      error: err => {
        console.error('Error al cerrar sesión:', err);
        this.cerrando.set(false);
        this.error.set('No se pudo cerrar sesión. Inténtalo de nuevo.');
      },
    });
  }
}
