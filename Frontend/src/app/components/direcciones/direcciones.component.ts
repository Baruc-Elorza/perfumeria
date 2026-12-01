import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Direccion } from '../../models/direccion.model';
import { DireccionService } from '../../services/direccion.service';
import { SessionActionsComponent } from '../session-actions/session-actions.component';

@Component({
  selector: 'app-direcciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SessionActionsComponent],
  template: `
    <div class="dir-wrapper">
      <header class="dir-header site-header">
  <div class="site-header__inner">
        <h1 class="logo site-header__brand">PERFUMERÍA</h1>
        <nav aria-label="Navegación de la página" class="site-header__nav">
<a routerLink="/" class="btn-regresar site-header__link">Volver al catálogo</a>
  </nav>
  <app-session-actions class="site-header__account"></app-session-actions>
  </div>
</header>

      <main class="dir-main-grid">
        <!-- Formulario dinámico (Crear / Editar) -->
        <section class="dir-card">
          <div class="form-header-title">
            <h2 class="card-title">{{ modoEdicion ? 'Editar Dirección' : 'Agregar Nueva Dirección' }}</h2>
            <button *ngIf="modoEdicion" type="button" class="btn-cancelar-edicion" (click)="cancelarEdicion(dirForm)">Cancelar</button>
          </div>

          <p *ngIf="mensajeError" role="alert" class="error-msg">{{ mensajeError }}</p>
          <form (ngSubmit)="guardarDireccion(dirForm)" #dirForm="ngForm" class="dir-form">

            <!-- Calle -->
            <div class="form-group">
              <label for="calle">Calle y Número / Referencia *</label>
              <input
                type="text"
                id="calle"
                name="calle" maxlength="255"
                [ngModel]="nuevaDireccion.calle"
                (ngModelChange)="nuevaDireccion.calle = capitalizarPalabras($event)"
                required
                minlength="3"
                #calle="ngModel"
                placeholder="Ej. Av. Juárez #123">
              <div *ngIf="intentoEnvio && calle.invalid" class="error-msg">
                <small *ngIf="calle.errors?.['required']">La calle es obligatoria.</small>
                <small *ngIf="calle.errors?.['minlength']">Debe tener al menos 3 caracteres.</small>
              </div>
            </div>

            <!-- Números Exterior e Interior -->
            <div class="form-row">
              <div class="form-group">
                <label for="numExt">Nº Exterior</label>
                <input
                  type="text"
                  id="numExt"
                  name="numeroExterior" maxlength="255"
                  [ngModel]="nuevaDireccion.numeroExterior"
                  (ngModelChange)="nuevaDireccion.numeroExterior = capitalizarPalabras($event)"
                  placeholder="Ej. 123 o S/N">
              </div>
              <div class="form-group">
                <label for="numInt">Nº Interior</label>
                <input
                  type="text"
                  id="numInt"
                  name="numeroInterior" maxlength="255"
                  [ngModel]="nuevaDireccion.numeroInterior"
                  (ngModelChange)="nuevaDireccion.numeroInterior = capitalizarPalabras($event)"
                  placeholder="Ej. A-4">
              </div>
            </div>

            <!-- Colonia -->
            <div class="form-group">
              <label for="colonia">Colonia / Barrio *</label>
              <input
                type="text"
                id="colonia"
                name="colonia" maxlength="255"
                [ngModel]="nuevaDireccion.colonia"
                (ngModelChange)="nuevaDireccion.colonia = capitalizarPalabras($event)"
                required
                minlength="3"
                #colonia="ngModel"
                placeholder="Ej. Centro">
              <div *ngIf="intentoEnvio && colonia.invalid" class="error-msg">
                <small *ngIf="colonia.errors?.['required']">La colonia es obligatoria.</small>
                <small *ngIf="colonia.errors?.['minlength']">Debe tener al menos 3 caracteres.</small>
              </div>
            </div>

            <!-- Ciudad y Estado -->
            <div class="form-row">
              <div class="form-group">
                <label for="ciudad">Ciudad *</label>
                <input
                  type="text"
                  id="ciudad"
                  name="ciudad" maxlength="255"
                  [ngModel]="nuevaDireccion.ciudad"
                  (ngModelChange)="nuevaDireccion.ciudad = capitalizarPalabras($event)"
                  required
                  minlength="3"
                  #ciudad="ngModel"
                  placeholder="Ej. Oaxaca">
                <div *ngIf="intentoEnvio && ciudad.invalid" class="error-msg">
                  <small *ngIf="ciudad.errors?.['required']">La ciudad es obligatoria.</small>
                </div>
              </div>
              <div class="form-group">
                <label for="estado">Estado *</label>
                <input
                  type="text"
                  id="estado"
                  name="estado" maxlength="255"
                  [ngModel]="nuevaDireccion.estado"
                  (ngModelChange)="nuevaDireccion.estado = capitalizarPalabras($event)"
                  required
                  minlength="3"
                  #estado="ngModel"
                  placeholder="Ej. Oaxaca">
                <div *ngIf="intentoEnvio && estado.invalid" class="error-msg">
                  <small *ngIf="estado.errors?.['required']">El estado es obligatorio.</small>
                </div>
              </div>
            </div>

            <!-- Código Postal y Teléfono -->
            <div class="form-row">
              <div class="form-group">
                <label for="cp">Código Postal *</label>
                <input
                  type="text"
                  id="cp"
                  name="codigoPostal"
                  [(ngModel)]="nuevaDireccion.codigoPostal"
                  required
                  pattern="^[0-9]{5}$"
                  #cp="ngModel"
                  placeholder="Ej. 68000">
                <div *ngIf="intentoEnvio && cp.invalid" class="error-msg">
                  <small *ngIf="cp.errors?.['required']">El C.P. es obligatorio.</small>
                  <small *ngIf="cp.errors?.['pattern']">Debe ser de 5 dígitos.</small>
                </div>
              </div>

              <div class="form-group">
                <label for="tel">Teléfono de contacto *</label>
                <input
                  type="tel"
                  id="tel"
                  name="telefono"
                  [(ngModel)]="nuevaDireccion.telefono"
                  required
                  pattern="^[0-9]{10}$"
                  #tel="ngModel"
                  placeholder="Ej. 9511234567">
                <div *ngIf="intentoEnvio && tel.invalid" class="error-msg">
                  <small *ngIf="tel.errors?.['required']">El teléfono es obligatorio.</small>
                  <small *ngIf="tel.errors?.['pattern']">Debe ser de 10 dígitos.</small>
                </div>
              </div>
            </div>

            <!-- Referencias -->
            <div class="form-group">
              <label for="ref">Referencias opcionales</label>
              <textarea
                id="ref"
                name="referencias" maxlength="255"
                [ngModel]="nuevaDireccion.referencias"
                (ngModelChange)="nuevaDireccion.referencias = capitalizarPalabras($event)"
                rows="2"
                placeholder="Color de fachada, entre calles...">
              </textarea>
            </div>

            <button type="submit" class="btn-submit">
              {{ modoEdicion ? 'Actualizar Dirección' : 'Guardar Dirección' }}
            </button>

            <p *ngIf="mensajeExito" class="success-msg">{{ mensajeExito }}</p>
          </form>
        </section>

        <!-- Listado -->
        <section class="dir-card">
          <h2 class="card-title">Tus Direcciones Registradas</h2>

          <div *ngIf="direcciones.length === 0" class="empty-notice">
            No tienes direcciones registradas todavía. Agrega una llenando el formulario.
          </div>

          <div class="addresses-list" *ngIf="direcciones.length > 0">
            <div *ngFor="let dir of direcciones" class="address-item">
              <div class="address-details">
                <strong>{{ dir.calle }} #{{ dir.numeroExterior || 'S/N' }} <span *ngIf="dir.numeroInterior">Int. {{ dir.numeroInterior }}</span></strong>
                <span>Col. {{ dir.colonia }}, {{ dir.ciudad }}, {{ dir.estado }}</span>
                <span class="cp-text">C.P. {{ dir.codigoPostal }} | Tel: {{ dir.telefono || 'No registrado' }}</span>
                <small class="ref-text" *ngIf="dir.referencias">Ref: {{ dir.referencias }}</small>
              </div>
              <div class="action-buttons">
                <button class="btn-edit" (click)="cargarParaEditar(dir)">Editar</button>
                <button class="btn-delete" (click)="eliminarDireccion(dir.id)">Eliminar</button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  `,})
export class DireccionesComponent implements OnInit {
  direcciones: Direccion[] = [];
  intentoEnvio = false;
  mensajeError = '';
  mensajeExito = '';
  modoEdicion = false;
  direccionIdEnEdicion?: number;

  nuevaDireccion: Direccion = {
    calle: '',
    colonia: '',
    ciudad: '',
    estado: '',
    codigoPostal: '',
    telefono: ''
  };

  private direccionService = inject(DireccionService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.cargarDirecciones();
  }

  // Función para capitalizar la primera letra de cada palabra
  capitalizarPalabras(valor: string): string {
    if (!valor) return '';
    return valor
      .toLowerCase()
      .split(' ')
      .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1))
      .join(' ');
  }

  cargarDirecciones(): void {
    this.direccionService.obtenerMisDirecciones().subscribe({
      next: (data) => {
        this.direcciones = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.direcciones = [];
        this.mensajeError = 'No se pudieron cargar tus direcciones.';
        this.cdr.detectChanges();
      }
    });
  }

  cargarParaEditar(dir: Direccion): void {
    this.modoEdicion = true;
    this.direccionIdEnEdicion = dir.id;
    this.intentoEnvio = false;
    this.nuevaDireccion = { ...dir };
    this.cdr.detectChanges();
  }

  cancelarEdicion(form: NgForm): void {
    this.modoEdicion = false;
    this.direccionIdEnEdicion = undefined;
    this.resetearFormulario(form);
  }

  guardarDireccion(form: NgForm): void {
    this.mensajeError = '';
    this.intentoEnvio = true;


    const calleValida = this.nuevaDireccion.calle && this.nuevaDireccion.calle.trim().length >= 3;
    const coloniaValida = this.nuevaDireccion.colonia && this.nuevaDireccion.colonia.trim().length >= 3;
    const ciudadValida = this.nuevaDireccion.ciudad && this.nuevaDireccion.ciudad.trim().length >= 3;
    const estadoValido = this.nuevaDireccion.estado && this.nuevaDireccion.estado.trim().length >= 3;
    const cpValido = this.nuevaDireccion.codigoPostal && /^[0-9]{5}$/.test(this.nuevaDireccion.codigoPostal.trim());
    const telValido = this.nuevaDireccion.telefono && /^[0-9]{10}$/.test(this.nuevaDireccion.telefono.trim());

    if (!calleValida || !coloniaValida || !ciudadValida || !estadoValido || !cpValido || !telValido || form.invalid) {
      this.mensajeError = 'Completa la dirección, un código postal de cinco dígitos y un teléfono de diez dígitos.';
      return;
    }


    if (this.modoEdicion && this.direccionIdEnEdicion) {
      this.nuevaDireccion.id = this.direccionIdEnEdicion;
      this.direccionService.guardarDireccion(this.nuevaDireccion).subscribe({
        next: () => {
          this.cargarDirecciones();
          this.cancelarEdicion(form);
          this.mensajeExito = '¡Dirección actualizada correctamente!';
          setTimeout(() => {
            this.mensajeExito = '';
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          this.mensajeError = err.error?.message || 'No se pudo actualizar la dirección.';
          this.cdr.detectChanges();
        }
      });
    } else {
      this.direccionService.guardarDireccion(this.nuevaDireccion).subscribe({
        next: () => {
          this.cargarDirecciones();
          this.resetearFormulario(form);
          this.mensajeExito = '¡Dirección guardada correctamente!';
          setTimeout(() => {
            this.mensajeExito = '';
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          this.mensajeError = err.error?.message || 'No se pudo guardar la dirección.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  eliminarDireccion(id?: number): void {
    if (id) {
      this.direccionService.eliminarDireccion(id).subscribe({
        next: () => {
          this.cargarDirecciones();
        },
        error: (err) => {
          this.mensajeError = err.error?.message || 'No se pudo eliminar la dirección.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  resetearFormulario(form: NgForm): void {
    this.intentoEnvio = false;
    form.resetForm();
    this.nuevaDireccion = {
        calle: '',
      numeroExterior: '',
      numeroInterior: '',
      colonia: '',
      ciudad: '',
      estado: '',
      codigoPostal: '',
      telefono: '',
      referencias: '',
      esPrincipal: false
    };
    this.cdr.detectChanges();
  }
}
