import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SessionActionsComponent } from '../../components/session-actions/session-actions.component';

@Component({
  selector: 'app-cuenta', standalone: true, imports: [FormsModule, RouterLink, SessionActionsComponent],
  template: `
    <div class="page-admin-perfumes">
      <header class="site-header"><div class="site-header__inner">
        <a routerLink="/" class="logo site-header__brand">PERFUMERÍA</a>
        <nav class="site-header__nav" aria-label="Mi cuenta"><a routerLink="/" class="site-header__link">Ver catálogo</a></nav>
        <app-session-actions class="site-header__account"></app-session-actions>
      </div></header>
      <main class="container cuenta-contenido">
        <h1>Mi cuenta</h1>
        @if (mensaje()) {
          <p class="estado shipping" role="status">{{ mensaje() }}</p>
          <a routerLink="/login">Iniciar sesión</a>
        } @else {
          <form #form="ngForm" (ngSubmit)="guardar(form)" class="cart-products formulario">
            <h2>Editar nombre y correo</h2>
            <p>Al guardar, se cerrarán tus sesiones. Podrás volver a entrar con tu correo y tu contraseña actual.</p>
            <fieldset [disabled]="guardando()">
              <div class="campos">
                <label>Nombre *<input name="nombre" [(ngModel)]="nombre" required maxlength="255" autocomplete="name"></label>
                <label>Correo electrónico *<input type="email" name="email" [(ngModel)]="email" required email maxlength="254" autocomplete="email"></label>
              </div>
              @if (error()) { <p class="estado error" role="alert">{{ error() }}</p> }
              <button type="submit" class="checkout" [disabled]="form.invalid || !nombre.trim() || guardando()">
                {{ guardando() ? 'Guardando...' : 'Guardar cambios' }}
              </button>
            </fieldset>
          </form>
        }
      </main>
    </div>`,
  styles: [`.cuenta-contenido { max-width: 800px; }`]
})
export class CuentaComponent {
  readonly auth = inject(AuthService);
  nombre = this.auth.usuario()?.nombre ?? '';
  email = this.auth.usuario()?.email ?? '';
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  guardar(form: NgForm): void {
    if (form.invalid || !this.nombre.trim() || this.guardando() || this.mensaje()) return;
    this.guardando.set(true); this.error.set('');
    this.auth.actualizarCuenta(this.nombre, this.email).subscribe({
      next: respuesta => { this.mensaje.set(respuesta.mensaje); this.guardando.set(false); },
      error: err => { this.error.set(err.error?.message || 'No se pudo actualizar la cuenta.'); this.guardando.set(false); }
    });
  }
}
