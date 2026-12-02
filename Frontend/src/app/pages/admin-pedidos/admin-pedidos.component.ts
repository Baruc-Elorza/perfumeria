import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Pedido, PedidoService } from '../../services/pedido.service';
import { SessionActionsComponent } from '../../components/session-actions/session-actions.component';

@Component({
  selector: 'app-admin-pedidos',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, SessionActionsComponent],
  templateUrl: './admin-pedidos.component.html',
})
export class AdminPedidosComponent implements OnInit {
  private readonly pedidoService = inject(PedidoService);
  private readonly cdr = inject(ChangeDetectorRef);

  pendienteEliminar: string | null = null;
  eliminandoId: string | null = null;

  eliminarPedido(pedido: Pedido): void {
    if (this.eliminandoId || this.guardandoId) return;
    this.eliminandoId = pedido.id; this.error = ''; this.mensaje = '';
    this.pedidoService.eliminarDeAdministracion(pedido.id).subscribe({
      next: () => {
        this.pedidos = this.pedidos.filter(p => p.id !== pedido.id);
        this.pendienteEliminar = null; this.eliminandoId = null;
        this.mensaje = 'Pedido eliminado de la lista de administración.';
        this.cdr.detectChanges();
      },
      error: err => {
        this.error = err.error?.message || 'No se pudo eliminar el pedido.';
        this.eliminandoId = null; this.cdr.detectChanges();
      }
    });
  }

  pedidos: Pedido[] = [];
  guias: Record<string, string> = {};
  guardandoId: string | null = null;
  cargando = true;
  error = '';
  mensaje = '';

  ngOnInit(): void {
    this.cargarPedidos();
  }

  cargarPedidos(): void {
    if (this.guardandoId || this.eliminandoId) return;
    this.pendienteEliminar = null;
    this.cargando = true;
    this.error = '';
    this.pedidoService.obtenerPedidosParaEnvio().subscribe({
      next: pedidos => {
        this.pedidos = pedidos;
        this.guias = Object.fromEntries(pedidos.map(pedido => [pedido.id, pedido.numeroGuia ?? '']));
        this.cargando = false;
        this.cdr.detectChanges();
        

      },
      error: () => {
        this.error = 'No se pudieron cargar los pedidos pagados.';
        this.cargando = false;
      },
    });
  }

  guiaValida(valor: string | undefined): boolean {
    return /^[A-Za-z0-9]{10,39}$/.test(valor ?? '');
  }

  guardarGuia(pedido: Pedido): void {
  const numeroGuia = this.guias[pedido.id] ?? '';

  if (this.guardandoId || this.eliminandoId || pedido.estado === 'ENTREGADO') return;
  if (!this.guiaValida(numeroGuia)) {
    this.error = 'La guía debe tener de 10 a 39 caracteres alfanuméricos, sin espacios ni símbolos.';
    return;
  }

  this.guardandoId = pedido.id;
  this.error = '';
  this.mensaje = '';

  this.pedidoService.actualizarGuia(pedido.id, numeroGuia).subscribe({
    next: actualizado => {
      this.pedidos = this.pedidos.map(item =>
        item.id === actualizado.id ? actualizado : item
      );

      this.guias[actualizado.id] = actualizado.numeroGuia ?? '';

      this.guardandoId = null;
      this.mensaje = `El pedido ${actualizado.id} quedó marcado como enviado.`;

      this.cdr.detectChanges();
    },
    error: err => {
      this.guardandoId = null;
      this.error = err.error?.message || 'No se pudo guardar el número de guía.';

      this.cdr.detectChanges();
    },
  });
}
}
