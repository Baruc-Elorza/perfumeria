import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AdminPedidosComponent } from './admin-pedidos.component';
import { PedidoService } from '../../services/pedido.service';
import { AuthService } from '../../services/auth.service';

describe('Pedidos entregados en administración', () => {
  it('muestra el estado, impide editar la guía y confirma la eliminación', async () => {
    const pedido = { id: '1', estado: 'ENTREGADO', numeroGuia: '1234', total: 100, fechaCreacion: '2026-12-01' };
    const servicio = { obtenerPedidosParaEnvio: () => of([pedido]), eliminarDeAdministracion: vi.fn(() => of(undefined)), actualizarGuia: vi.fn() };
    TestBed.configureTestingModule({ imports: [AdminPedidosComponent], providers: [provideRouter([]),
      { provide: PedidoService, useValue: servicio }, { provide: AuthService, useValue: { usuario: signal(null) } }] });
    const fixture = TestBed.createComponent(AdminPedidosComponent); fixture.detectChanges(); await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('ENTREGADO');
    expect(fixture.nativeElement.querySelector('form.form-guia')).toBeNull();
    const botones = () => Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    botones().find(b => b.textContent?.trim() === 'Eliminar pedido')!.click(); fixture.detectChanges();
    expect(servicio.eliminarDeAdministracion).not.toHaveBeenCalled();
    botones().find(b => b.textContent?.trim() === 'Confirmar eliminación')!.click(); fixture.detectChanges();
    expect(servicio.eliminarDeAdministracion).toHaveBeenCalledWith('1');
    expect(fixture.componentInstance.pedidos).toEqual([]);
  });
  it('valida guía y muestra todos los datos de compra', async () => {
    const pedido = { id: '321', estado: 'PAGADO', clienteNombre: 'Comprador', clienteEmail: 'cliente@example.test',
      destinatarioEnvio: 'Destinatario', direccionEnvio: 'Calle Centro, Oaxaca', telefono: '9511234567',
      numeroGuia: '', total: 220, subtotal: 200, descuento: 0, costoEnvio: 20, fechaCreacion: '2026-12-01',
      productos: [{ nombre: 'Perfume Eros', marca: 'Versace', cantidad: 2, precioUnitario: 100 }] };
    const servicio = { obtenerPedidosParaEnvio: () => of([pedido]), actualizarGuia: vi.fn(() => of({ ...pedido, estado: 'ENVIADO' })) };
    TestBed.configureTestingModule({ imports: [AdminPedidosComponent], providers: [provideRouter([]),
      { provide: PedidoService, useValue: servicio }, { provide: AuthService, useValue: { usuario: signal(null) } }] });
    const fixture = TestBed.createComponent(AdminPedidosComponent); fixture.detectChanges(); await fixture.whenStable();
    for (const texto of ['Comprador', 'Destinatario', 'Calle Centro', '9511234567', 'Perfume Eros', 'Versace', 'Precio unitario', 'Subtotal', 'Descuento', '220.00']) {
      expect(fixture.nativeElement.textContent).toContain(texto);
    }
    for (const guia of ['123456789', 'A'.repeat(40), 'AB1234-7890', 'AB1234 7890']) {
      fixture.componentInstance.guias['321'] = guia;
      fixture.componentInstance.guardarGuia(pedido as any);
    }
    expect(servicio.actualizarGuia).not.toHaveBeenCalled();
    fixture.componentInstance.guias['321'] = 'AB12345678';
    fixture.componentInstance.guardarGuia(pedido as any);
    expect(servicio.actualizarGuia).toHaveBeenCalledWith('321', 'AB12345678');
  });

});
