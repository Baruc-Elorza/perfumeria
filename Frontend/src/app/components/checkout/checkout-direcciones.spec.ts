import { Component, Input, Output, EventEmitter } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CheckoutComponent } from './checkout.component';
import { PagoComponent } from '../../pages/pago/pago.component';

@Component({ selector: 'app-pago', standalone: true, template: '' })
class PagoPrueba {
  @Input() monto = 0; @Input() pedidoId = '';
  @Output() compraConfirmada = new EventEmitter<void>();
  @Output() cotizacionActualizada = new EventEmitter<any>();
}
const api = 'http://localhost:8080/api';
const direccion = { calle: 'Calle Reforma', numeroExterior: '12', numeroInterior: 'A', colonia: 'Centro',
  ciudad: 'Oaxaca', estado: 'Oaxaca', codigoPostal: '68000', telefono: '9511234567', referencias: 'Casa azul' };

async function crear(direcciones: any[] = []) {
  TestBed.configureTestingModule({ imports: [CheckoutComponent], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  TestBed.overrideComponent(CheckoutComponent, { remove: { imports: [PagoComponent] }, add: { imports: [PagoPrueba] } });
  const fixture = TestBed.createComponent(CheckoutComponent), http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  http.expectOne(api + '/carrito').flush({ items: [], subtotal: 100 });
  http.expectOne(api + '/direcciones').flush(direcciones);
  await fixture.whenStable();
  return { fixture, http };
}

describe('Direcciones en checkout', () => {
  it('elige una dirección guardada sin duplicarla y conserva sus campos completos', async () => {
    const { fixture, http } = await crear([{ ...direccion, id: 1 }, { ...direccion, id: 2, calle: 'Otra calle' }]);
    expect(fixture.nativeElement.querySelector('app-direccion-campos')).toBeNull();
    const radios = fixture.nativeElement.querySelectorAll('[name="dirSeleccionada"]');
    radios[1].dispatchEvent(new Event('change')); fixture.detectChanges();
    fixture.componentInstance.crearPedido();
    http.expectNone(req => req.method === 'POST' && req.url.endsWith('/direcciones'));
    const pedido = http.expectOne(api + '/compras/pendiente');
    expect(pedido.request.body).toEqual({ direccionId: 2 });
    pedido.flush({ pedidoId: '1', total: 100, estado: 'PENDIENTE' });
    fixture.detectChanges(); expect(fixture.componentInstance.pedidoId).toBe('1');
    http.verify();
  });
  it('muestra el mismo formulario, guarda la dirección antes del pedido y evita dobles envíos', async () => {
    const { fixture, http } = await crear();
    expect(fixture.nativeElement.querySelector('app-direccion-campos')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[name="estado"]')).not.toBeNull();
    for (const [nombre, valor] of Object.entries(direccion)) {
      const input = fixture.nativeElement.querySelector(`[name="${nombre}"]`);
      input.value = valor; input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    fixture.detectChanges(); await fixture.whenStable();
    fixture.componentInstance.crearPedido(); fixture.componentInstance.crearPedido();
    const guardar = http.expectOne(api + '/direcciones');
    expect(guardar.request.body.numeroInterior).toBe('A');
    expect(guardar.request.body.estado).toBe('Oaxaca');
    http.expectNone(api + '/compras/pendiente');
    guardar.flush({ ...direccion, id: 9 });
    const pedido = http.expectOne(api + '/compras/pendiente');
    expect(pedido.request.body).toEqual({ direccionId: 9 });
    pedido.flush({ error: 'Intenta nuevamente' }, { status: 500, statusText: 'Error' });
    fixture.componentInstance.crearPedido();
    http.expectNone(req => req.method === 'POST' && req.url.endsWith('/direcciones'));
    http.expectOne(api + '/compras/pendiente').flush({ pedidoId: '2', total: 100 });
    http.verify();
  });
  it('no crea pedidos si la dirección es inválida o no pudo guardarse', async () => {
    const { fixture, http } = await crear();
    fixture.componentInstance.direccion = { ...direccion, telefono: '123' };
    fixture.componentInstance.crearPedido(); http.expectNone(req => req.method === 'POST');
    fixture.componentInstance.direccion = { ...direccion };
    fixture.componentInstance.crearPedido();
    http.expectOne(api + '/direcciones').flush({ message: 'Dirección inválida' }, { status: 400, statusText: 'Error' });
    http.expectNone(api + '/compras/pendiente');
    expect(fixture.componentInstance.creandoPedido).toBe(false);
    expect(fixture.componentInstance.mensaje).toBe('Dirección inválida');
    http.verify();
  });
});
