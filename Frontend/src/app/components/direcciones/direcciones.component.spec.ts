import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { DireccionesComponent } from './direcciones.component';

const api = 'http://localhost:8080/api/direcciones';
async function crear() {
  TestBed.configureTestingModule({ imports: [DireccionesComponent],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(DireccionesComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges(); http.expectOne(api).flush([]);
  await fixture.whenStable();
  for (const [nombre, valor] of Object.entries({ calle: 'Calle 10', colonia: '5 de Mayo', ciudad: 'Oaxaca',
      estado: 'Oaxaca', codigoPostal: '68000', telefono: '9511234567' })) {
    const campo = fixture.nativeElement.querySelector(`input[name="${nombre}"]`);
    campo.value = valor; campo.dispatchEvent(new Event('input', { bubbles: true }));
  }
  fixture.detectChanges(); await fixture.whenStable();
  return { fixture, http };
}

describe('Mis direcciones', () => {
  it('guarda una dirección con colonia numérica y teléfono sin enviar un propietario arbitrario', async () => {
    const { fixture, http } = await crear();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const guardar = http.expectOne(api);
    expect(guardar.request.method).toBe('POST');
    expect(guardar.request.body.telefono).toBe('9511234567');
    expect(guardar.request.body.colonia).toContain('5');
    expect(guardar.request.body.usuario).toBeUndefined();
    expect(guardar.request.body.usuarioId).toBeUndefined();
    const guardada = { ...guardar.request.body, id: 1 };
    guardar.flush(guardada, { status: 201, statusText: 'Created' });
    http.expectOne(api).flush([guardada]); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('9511234567');
    expect(fixture.componentInstance.direcciones.length).toBe(1);
    http.verify();
  });
  it('muestra un mensaje si el servidor rechaza la dirección', async () => {
    const { fixture, http } = await crear();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    http.expectOne(api).flush({ message: 'Revisa los datos de la dirección.' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Revisa los datos de la dirección.');
    http.verify();
  });
  it('limita teléfono y código postal y bloquea datos inválidos aunque se omita el límite visual', async () => {
    const { fixture, http } = await crear();
    const telefono = fixture.nativeElement.querySelector('[name="telefono"]') as HTMLInputElement;
    telefono.value = '951123456789abc'; telefono.dispatchEvent(new Event('input', { bubbles: true }));
    const cp = fixture.nativeElement.querySelector('[name="codigoPostal"]') as HTMLInputElement;
    cp.value = '680001abc'; cp.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(telefono.value).toBe('9511234567'); expect(cp.value).toBe('68000');
    expect(fixture.componentInstance.nuevaDireccion.telefono).toBe('9511234567');
    fixture.componentInstance.nuevaDireccion.telefono = '123';
    fixture.changeDetectorRef.detectChanges(); await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    http.expectNone(req => req.method === 'POST');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('10 dígitos');
    http.verify();
  });

});
