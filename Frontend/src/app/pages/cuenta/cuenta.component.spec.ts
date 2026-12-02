import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { CuentaComponent } from './cuenta.component';
import { AuthService } from '../../services/auth.service';

describe('Edición de cuenta', () => {
  async function crear(falla = false) {
    const auth = { usuario: signal({ nombre: 'Cliente', email: 'cliente@example.test', administrador: false }),
      actualizarCuenta: vi.fn(() => falla ? throwError(() => ({ error: { message: 'Ese correo ya está registrado.' } }))
        : of({ mensaje: 'Cuenta actualizada. Inicia sesión nuevamente.' })) };
    TestBed.configureTestingModule({ imports: [CuentaComponent], providers: [provideRouter([]), { provide: AuthService, useValue: auth }] });
    const fixture = TestBed.createComponent(CuentaComponent); fixture.detectChanges(); await fixture.whenStable();
    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    return { fixture, form, auth };
  }
  it('muestra solo nombre y correo y permite guardar los cambios', async () => {
    const { fixture, form, auth } = await crear();
    expect(fixture.nativeElement.querySelectorAll('input').length).toBe(2);
    expect(fixture.nativeElement.querySelector('[name="nombre"]').value).toBe('Cliente');
    fixture.componentInstance.nombre = 'Nuevo'; fixture.componentInstance.email = 'nuevo@example.test';
    fixture.detectChanges(); await fixture.whenStable();
    fixture.componentInstance.guardar(form); fixture.detectChanges();
    expect(auth.actualizarCuenta).toHaveBeenCalledWith('Nuevo', 'nuevo@example.test');
    expect(fixture.nativeElement.textContent).toContain('Inicia sesión nuevamente');
  });
  it('rechaza campos vacíos o inválidos y permite corregir un correo duplicado', async () => {
    const { fixture, form, auth } = await crear(true);
    fixture.componentInstance.email = 'incorrecto'; fixture.detectChanges(); await fixture.whenStable();
    fixture.componentInstance.guardar(form); expect(auth.actualizarCuenta).not.toHaveBeenCalled();
    fixture.componentInstance.email = 'otro@example.test'; fixture.detectChanges(); await fixture.whenStable();
    fixture.componentInstance.guardar(form); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ese correo ya está registrado');
    expect(fixture.componentInstance.guardando()).toBe(false);
  });
});
