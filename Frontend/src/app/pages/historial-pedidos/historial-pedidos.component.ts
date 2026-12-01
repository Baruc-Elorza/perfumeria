
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { CotizacionPago } from '../../services/pago.service';
import { PagoComponent } from '../pago/pago.component';
import { SessionActionsComponent } from '../../components/session-actions/session-actions.component';
import { Pedido, PedidoService } from '../../services/pedido.service';

@Component({
  selector: 'app-historial-pedidos',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, PagoComponent, SessionActionsComponent],
  templateUrl: './historial-pedidos.html',
})
export class HistorialPedidosComponent implements OnInit {
  private pedidoService = inject(PedidoService);
  private cdr = inject(ChangeDetectorRef);

  pedidos: Pedido[] = [];
  pedidoSeleccionado: Pedido | null = null;
  cargando = true;
  error = '';
  confirmandoEntrega = false;
  mensajeEntrega = '';
  mensajePedido = '';
  compraExitosa = false;
  pagoPendiente: Pedido | null = null;
  confirmacionCancelacion: string | null = null;
  cancelandoId: string | null = null;

  ngOnInit(): void {
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.cargando = true;
    this.error = '';

    this.pedidoService.obtenerHistorial().subscribe({
      next: pedidos => {
        console.log('1. Respuesta recibida:', pedidos.length);

        this.pedidos = pedidos;
        this.cargando = false;
        this.cdr.detectChanges();

        console.log('2. Pedidos guardados:', this.pedidos.length);
        console.log('3. Estado de carga:', this.cargando);
      },
      error: err => {
        console.error('Error al cargar el historial:', err);

        this.error =
          err.status === 401 || err.status === 403
            ? 'Inicia sesión para consultar tus pedidos.'
            : 'No se pudo cargar el historial. Inténtalo de nuevo.';

        this.cargando = false;
      }
    });
  }


verDetalle(pedido: Pedido): void {
  // Si ese pedido ya está abierto, cerrarlo inmediatamente.
  if (this.pedidoSeleccionado?.id === pedido.id) {
    this.pedidoSeleccionado = null;
    return;
  }

  // Mostrar el pedido seleccionado inmediatamente.
  this.pedidoSeleccionado = pedido;
  this.cdr.detectChanges();

  // Consultar el detalle actualizado en el backend.
  this.pedidoService.obtenerDetalle(pedido.id).subscribe({
    next: detalle => {
      this.pedidos = this.pedidos.map(p => p.id === detalle.id ? detalle : p);
      // Actualizar los datos cuando llegue la respuesta.
      if (this.pedidoSeleccionado?.id === pedido.id) {
        this.pedidoSeleccionado = detalle;
        this.cdr.detectChanges();
      }
    },
    error: err => {
      console.error('Error al cargar el detalle:', err);
      this.error = 'No se pudo cargar el detalle del pedido.';
      this.cdr.detectChanges();
    }
  });
}

confirmarRecepcion(pedido: Pedido): void {
  const confirmar = window.confirm(
    `¿Confirmas que recibiste el pedido ${pedido.id} en buenas condiciones?`
  );

  if (!confirmar) {
    return;
  }

  this.confirmandoEntrega = true;
  this.mensajeEntrega = '';
  this.error = '';

  this.pedidoService.confirmarEntrega(pedido.id).subscribe({
    next: pedidoActualizado => {
      this.pedidos = this.pedidos.map(p =>
        p.id === pedidoActualizado.id ? pedidoActualizado : p
      );

      if (this.pedidoSeleccionado?.id === pedidoActualizado.id) {
        this.pedidoSeleccionado = pedidoActualizado;
      }

      this.confirmandoEntrega = false;
      this.mensajeEntrega = '¡Recepción confirmada! El pedido aparece como entregado.';
      this.cdr.detectChanges();
    },
    error: err => {
      console.error('Error al confirmar la recepción:', err);

      this.confirmandoEntrega = false;
      this.error = err.status === 409
        ? 'Este pedido ya no está disponible para confirmar la recepción.'
        : 'No se pudo confirmar la recepción. Inténtalo de nuevo.';

      this.cdr.detectChanges();
    }
  });
}


  pagarPendiente(pedido: Pedido): void {
    if (pedido.estado !== 'PENDIENTE' || this.cancelandoId !== null) return;
    this.pagoPendiente = pedido;
    this.confirmacionCancelacion = null;
    this.mensajePedido = '';
  }

  actualizarCotizacion(pedido: Pedido, cotizacion: CotizacionPago): void {
    this.pedidos = this.pedidos.map(p => p.id === pedido.id ? {
      ...p, subtotal: cotizacion.subtotal ?? p.subtotal, total: cotizacion.total ?? p.total,
      productos: cotizacion.productos ?? p.productos,
    } : p);
    this.cdr.detectChanges();
  }

  compraPagada(pedido: Pedido): void {
    this.pagoPendiente = null;
    this.pedidos = this.pedidos.map(p => p.id === pedido.id ? { ...p, estado: 'PAGADO' } : p);
    this.compraExitosa = true;
    this.cdr.detectChanges();
  }

  cancelarPendiente(pedido: Pedido): void {
    if (pedido.estado !== 'PENDIENTE' || this.cancelandoId !== null) return;
    this.pagoPendiente = null;
    this.cancelandoId = pedido.id;
    this.mensajePedido = '';
    this.pedidoService.cancelarPedido(pedido.id).subscribe({
      next: respuesta => {
        this.pedidos = this.pedidos.map(p => p.id === pedido.id ? { ...p, estado: respuesta.estado } : p);
        this.confirmacionCancelacion = null;
        this.cancelandoId = null;
        this.mensajePedido = 'Pedido cancelado.';
        this.cdr.detectChanges();
      },
      error: err => {
        this.cancelandoId = null;
        this.mensajePedido = err.error?.message || 'No se pudo cancelar el pedido. Actualiza su estado e inténtalo de nuevo.';
        this.cdr.detectChanges();
      }
    });
  }

  textoEstado(estado: string): string {
    switch (estado) {
      case 'PAGADO':
        return 'Pagado';
      case 'PENDIENTE':
        return 'Pago pendiente';
      case 'RECHAZADO':
        return 'Pago rechazado';
      case 'CANCELADO':
        return 'Cancelado';
      case 'ENVIADO':
        return 'Enviado';
      case 'ENTREGADO':
        return 'Entregado';
      default:
        return estado;
    }
  }
}
