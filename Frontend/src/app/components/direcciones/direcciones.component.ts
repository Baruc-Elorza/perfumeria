import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Direccion } from '../../models/direccion.model';
import { DireccionService } from '../../services/direccion.service';
import { DireccionCamposComponent } from '../direccion-campos/direccion-campos.component';
import { validarDireccion, normalizarDireccion } from '../../models/direccion-validacion';
import { SessionActionsComponent } from '../session-actions/session-actions.component';

@Component({
  selector: 'app-direcciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SessionActionsComponent, DireccionCamposComponent],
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
            <fieldset [disabled]="guardando">

            <app-direccion-campos [direccion]="nuevaDireccion" [intentoEnvio]="intentoEnvio"></app-direccion-campos>

            <button type="submit" class="btn-submit" [disabled]="guardando">
              {{ modoEdicion ? 'Actualizar Dirección' : 'Guardar Dirección' }}
            </button>

            <p *ngIf="mensajeExito" class="success-msg">{{ mensajeExito }}</p>
            </fieldset>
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
  guardando = false;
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
    if (this.guardando) return;
    this.modoEdicion = true;
    this.direccionIdEnEdicion = dir.id;
    this.intentoEnvio = false;
    this.nuevaDireccion = { ...dir };
    this.cdr.detectChanges();
  }

  cancelarEdicion(form: NgForm): void {
    if (this.guardando) return;
    this.modoEdicion = false;
    this.direccionIdEnEdicion = undefined;
    this.resetearFormulario(form);
  }

  guardarDireccion(form: NgForm): void {
    this.mensajeError = '';
    this.intentoEnvio = true;


    if (this.guardando) return;
    const error = validarDireccion(this.nuevaDireccion);
    if (error || form.invalid) {
      form.control.markAllAsTouched();
      this.mensajeError = error || 'Revisa los campos de la dirección.';
      return;
    }
    this.nuevaDireccion = normalizarDireccion(this.nuevaDireccion);
    this.guardando = true;

    if (this.modoEdicion && this.direccionIdEnEdicion) {
      this.nuevaDireccion.id = this.direccionIdEnEdicion;
      this.direccionService.guardarDireccion(this.nuevaDireccion).subscribe({
        next: () => {
          this.guardando = false;
          this.cargarDirecciones();
          this.cancelarEdicion(form);
          this.mensajeExito = '¡Dirección actualizada correctamente!';
          setTimeout(() => {
            this.mensajeExito = '';
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError = err.error?.message || 'No se pudo actualizar la dirección.';
          this.cdr.detectChanges();
        }
      });
    } else {
      this.direccionService.guardarDireccion(this.nuevaDireccion).subscribe({
        next: () => {
          this.guardando = false;
          this.cargarDirecciones();
          this.resetearFormulario(form);
          this.mensajeExito = '¡Dirección guardada correctamente!';
          setTimeout(() => {
            this.mensajeExito = '';
            this.cdr.detectChanges();
          }, 3000);
        },
        error: (err) => {
          this.guardando = false;
          this.mensajeError = err.error?.message || 'No se pudo guardar la dirección.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  eliminarDireccion(id?: number): void {
    if (this.guardando) return;
    if (id) {
      this.direccionService.eliminarDireccion(id).subscribe({
        next: () => {
          this.guardando = false;
          this.cargarDirecciones();
        },
        error: (err) => {
          this.guardando = false;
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
