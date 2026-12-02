import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { of, switchMap, tap } from 'rxjs';
import { DireccionCamposComponent } from '../direccion-campos/direccion-campos.component';
import { normalizarDireccion, validarDireccion } from '../../models/direccion-validacion';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CarritoService } from '../../services/carrito.service';
import { PagoComponent } from '../../pages/pago/pago.component';
import { Direccion } from '../../models/direccion.model';
import { DireccionService } from '../../services/direccion.service';
import { SessionActionsComponent } from '../session-actions/session-actions.component';

interface RespuestaPedido {
  pedidoId: string;
  estado: string;
  total: number;
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    RouterLink,
    FormsModule,
    PagoComponent,
    SessionActionsComponent, DireccionCamposComponent
  ],
  template: `
    <div class="checkout-wrapper">
      <header class="checkout-header site-header">
  <div class="site-header__inner">
        <h1 class="logo site-header__brand">PERFUMERÍA</h1>
        @if (!compraExitosa) {
        <nav aria-label="Navegación de la página" class="site-header__nav">
<a routerLink="/carrito" class="btn-regresar site-header__link">Volver al carrito</a>
  </nav>
        }
        <app-session-actions class="site-header__account"></app-session-actions>
  </div>
</header>

      @if (compraExitosa) {
        <main class="checkout-success" role="status" aria-labelledby="checkout-success-title">
          <section class="checkout-card">
            <h1 id="checkout-success-title">¡Compra exitosa!</h1>
            <p>Tu pago fue confirmado. Gracias por tu compra.</p>
            <a routerLink="/" class="btn-success-catalogo">Volver al catálogo</a>
          </section>
        </main>
      } @else {
      <main class="checkout-grid">
        <div class="left-column">

          <section class="checkout-card form-section">
            <div class="section-title-bar">
              <h2 class="card-title">1. Dirección de Envío</h2>
<a routerLink="/direcciones" class="btn-admin-dir">+ Administrar Direcciones</a>
            </div>


            @if (cargandoDirecciones) {
              <p role="status">Cargando tus direcciones...</p>
            } @else if (errorDirecciones) {
              <p role="alert">No se pudieron cargar tus direcciones.</p>
              <button type="button" (click)="cargarDirecciones()">Reintentar</button>
            } @else {
              @if (direcciones.length) {
                <div class="saved-addresses-container">
                  <p>Selecciona una dirección guardada:</p>
                  <div class="addresses-grid">
                    @for (dir of direcciones; track dir.id) {
                      <label class="address-card-item" [class.selected]="!nuevaDireccion && direccionSeleccionadaId === dir.id">
                        <input type="radio" name="dirSeleccionada" [value]="dir.id"
                          [checked]="!nuevaDireccion && direccionSeleccionadaId === dir.id"
                          [disabled]="creandoPedido || !!pedidoId" (change)="seleccionarDireccion(dir)">
                        <span class="address-info">
                          <strong>{{ dir.calle }} {{ dir.numeroExterior || '' }} {{ dir.numeroInterior || '' }}</strong>
                          <span>{{ dir.colonia }}, {{ dir.ciudad }}, {{ dir.estado }} · C.P. {{ dir.codigoPostal }}</span>
                          <span>Tel. {{ dir.telefono }}</span>
                        </span>
                      </label>
                    }
                  </div>
                  <button type="button" [disabled]="creandoPedido || !!pedidoId" (click)="agregarNuevaDireccion()">Usar una nueva dirección</button>
                </div>
              } @else {
                <p>No tienes direcciones guardadas. Registra una para continuar con tu compra.</p>
              }
            }

            <form #direccionForm="ngForm" (ngSubmit)="crearPedido()">
              @if (nuevaDireccion && !cargandoDirecciones && !errorDirecciones) {
                <fieldset [disabled]="creandoPedido || !!pedidoId">
                  <app-direccion-campos [direccion]="direccion" [intentoEnvio]="intentoEnvio"></app-direccion-campos>
                </fieldset>
                <p>La dirección se guardará en tu cuenta antes de continuar.</p>
              }
              <button
                type="submit"
                [disabled]="(nuevaDireccion && direccionForm.invalid) || creandoPedido || !!pedidoId || cargandoDirecciones || errorDirecciones"
              >
                {{
                  creandoPedido
                    ? 'Guardando dirección y pedido...'
                    : pedidoId
                      ? 'Pedido guardado'
                      : (nuevaDireccion ? 'Guardar dirección y continuar' : 'Usar dirección y continuar')
                }}
              </button>

              <p *ngIf="mensaje" class="mensaje" role="alert">
                {{ mensaje }}
              </p>
            </form>
          </section>

          <section class="checkout-card payment-section">
            <h2 class="card-title">2. Método de Pago</h2>

            <div class="payment-options">
              <label class="payment-option selected">
                <input type="radio" name="metodoPago" value="TARJETA" checked disabled />
                <div class="option-content">
                  <strong>Tarjeta de Crédito / Débito (Stripe)</strong>
                  <span>Pago seguro en línea</span>
                </div>
              </label>
            </div>

            <div class="stripe-container">
              <p *ngIf="!pedidoId" class="notice-text">
                Primero completa tu dirección y guarda el pedido.
              </p>
              <p *ngIf="pedidoId && total <= 0" class="notice-text">
                El pedido se creó, pero el total no es válido.
              </p>
              <app-pago
                *ngIf="pedidoId && total > 0"
                [monto]="total"
                (cotizacionActualizada)="total = $event.total ?? total"
                (compraConfirmada)="mostrarConfirmacionCompra()"
                [pedidoId]="pedidoId">
              </app-pago>
            </div>
          </section>
        </div>

        <section class="checkout-card summary-section">
          <h2 class="card-title">Resumen del Pedido</h2>

          <div class="summary-details">

            <div class="detail-row">
              <span class="label">Método</span>
              <span class="value">Tarjeta (Stripe)</span>
            </div>

            <div class="detail-row">
              <span class="label">Envío</span>
              <span class="value free-shipping">Gratis</span>
            </div>

            <div class="detail-row total-row">
              <span class="label-total">Total a Pagar</span>
              <span class="value-total">
                {{ total | currency:'MXN':'symbol':'1.2-2' }}
              </span>
            </div>
          </div>
        </section>
      </main>
      }
    </div>
  `,})
export class CheckoutComponent implements OnInit {
  pedidoId = '';
  total = 0;
  compraExitosa = false;
  creandoPedido = false;
  mensaje = '';

  direcciones: Direccion[] = [];
  direccionSeleccionadaId?: number;

  nuevaDireccion = true;
  intentoEnvio = false;
  cargandoDirecciones = true;
  errorDirecciones = false;
  direccion: Direccion = this.direccionVacia();

  private direccionVacia(): Direccion {
    return { calle: '', colonia: '', ciudad: '', estado: '', codigoPostal: '', telefono: '',
      numeroExterior: '', numeroInterior: '', referencias: '' };
  }

  agregarNuevaDireccion(): void {
    if (this.creandoPedido || this.pedidoId) return;
    this.nuevaDireccion = true;
    this.direccionSeleccionadaId = undefined;
    this.direccion = this.direccionVacia();
    this.intentoEnvio = false;
    this.mensaje = '';
  }

  private carritoService = inject(CarritoService);
  private direccionService = inject(DireccionService);
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.obtenerTotalCarrito();
    this.cargarDirecciones();
  }

  mostrarConfirmacionCompra(): void {
    this.compraExitosa = true;
    this.cdr.detectChanges();
  }

  cargarDirecciones(): void {
    this.cargandoDirecciones = true;
    this.errorDirecciones = false;
    this.direccionService.obtenerMisDirecciones().subscribe({
      next: data => {
        this.direcciones = data;
        this.cargandoDirecciones = false;
        if (data.length) this.seleccionarDireccion(data.find(d => d.esPrincipal) ?? data[0]);
        else this.agregarNuevaDireccion();
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargandoDirecciones = false;
        this.errorDirecciones = true;
        this.cdr.detectChanges();
      }
    });
  }

  seleccionarDireccion(dir: Direccion): void {
    if (this.creandoPedido || this.pedidoId) return;
    this.nuevaDireccion = false;
    this.direccionSeleccionadaId = dir.id;
    this.direccion = { ...dir };
    this.mensaje = '';
  }

  obtenerTotalCarrito(): void {
    this.total = 0;
    this.mensaje = '';

    this.carritoService.obtenerCarrito().subscribe({
      next: (carrito) => {
        this.total = Number(carrito.subtotal) || 0;

        if (this.total <= 0) {
          this.mensaje = 'El carrito está vacío o su subtotal es cero.';
        }

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al obtener el carrito:', error);
        this.total = 0;
        this.mensaje = 'No se pudo cargar el carrito.';
        this.cdr.detectChanges();
      }
    });
  }

  crearPedido(): void {
    if (this.creandoPedido || this.pedidoId || this.cargandoDirecciones || this.errorDirecciones) {
      return;
    }

    this.intentoEnvio = true;
    const error = validarDireccion(this.direccion);
    if (error) {
      this.mensaje = error;
      return;
    }

    if (this.total <= 0) {
      this.mensaje = 'Agrega productos al carrito antes de continuar.';
      return;
    }

    this.creandoPedido = true;
    this.mensaje = '';
    this.cdr.detectChanges();

    const direccionGuardada = this.nuevaDireccion
      ? this.direccionService.guardarDireccion(normalizarDireccion(this.direccion)).pipe(tap(guardada => {
          this.direcciones = [...this.direcciones, guardada];
          this.direccion = { ...guardada };
          this.direccionSeleccionadaId = guardada.id;
          this.nuevaDireccion = false;
        }))
      : of(this.direccion);
    direccionGuardada.pipe(switchMap(guardada => {
      if (guardada.id == null) throw new Error('No se pudo identificar la dirección guardada.');
      return this.http.post<RespuestaPedido>('http://localhost:8080/api/compras/pendiente',
        { direccionId: guardada.id }, { withCredentials: true });
    }))
      .subscribe({
        next: (respuesta) => {
          console.log('Respuesta del servidor:', respuesta);

          if (!respuesta?.pedidoId) {
            this.mensaje = 'El servidor no devolvió el identificador del pedido.';
            this.creandoPedido = false;
            this.cdr.detectChanges();
            return;
          }

          this.pedidoId = respuesta.pedidoId;
          this.total = Number(respuesta.total) || 0;
          this.creandoPedido = false;

          if (this.total <= 0) {
            this.mensaje = 'El pedido se creó, pero el total recibido no es válido.';
            this.cdr.detectChanges();
            return;
          }

          this.mensaje = 'Pedido guardado correctamente.';
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error al crear el pedido:', error);
          this.mensaje =
            error.error?.message || error.error?.error ||
            'No se pudo guardar el pedido. Verifica tu sesión y que el backend esté activo.';
          this.creandoPedido = false;
          this.cdr.detectChanges();
        },
        complete: () => {
          this.creandoPedido = false;
          this.cdr.detectChanges();
        }
      });
  }
}
