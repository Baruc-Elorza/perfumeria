import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ItemPedido {
  productoId: string;
  nombre: string;
  marca: string;
  cantidad: number;
  precioUnitario: number;
}

export interface Pedido {
  id: string;
  estado: string;
  numeroGuia?: string | null;
  fechaEnvio?: string | null;
  clienteEmail: string;
  fechaCreacion: string;
  clienteNombre: string;
  destinatarioEnvio: string;
  direccionEnvio: string;
  telefono: string;
  subtotal: number;
  envio: number;
  costoEnvio?: number;
  descuento: number;
  total: number;
  productos: ItemPedido[];
}

@Injectable({
  providedIn: 'root'
})
export class PedidoService {
  private readonly apiUrl = 'http://localhost:8080/api/pedidos';

  constructor(private http: HttpClient) {}

  obtenerHistorial(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(this.apiUrl, {
      withCredentials: true
    });
  }

  obtenerDetalle(id: string): Observable<Pedido> {
    return this.http.get<Pedido>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  obtenerPedidosParaEnvio(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.apiUrl}/admin`, { withCredentials: true });
  }

  eliminarDeAdministracion(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/${encodeURIComponent(id)}`, { withCredentials: true });
  }

  actualizarGuia(id: string, numeroGuia: string): Observable<Pedido> {
    return this.http.patch<Pedido>(
      `${this.apiUrl}/${encodeURIComponent(id)}/guia`,
      { numeroGuia },
      { withCredentials: true },
    );
  }
  cancelarPedido(id: string): Observable<{ id: string; estado: string }> {
    return this.http.patch<{ id: string; estado: string }>(
      `${this.apiUrl}/${encodeURIComponent(id)}/cancelar`, {}, { withCredentials: true });
  }

  confirmarEntrega(id: string): Observable<Pedido> {
    return this.http.patch<Pedido>(
      `${this.apiUrl}/${encodeURIComponent(id)}/confirmar-entrega`,
      {},
      { withCredentials: true },
    );
  }
}

