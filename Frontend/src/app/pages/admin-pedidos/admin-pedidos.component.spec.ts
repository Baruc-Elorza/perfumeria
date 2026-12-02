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
});
