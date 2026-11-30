import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, UrlTree } from '@angular/router';
import { firstValueFrom, of, Observable } from 'rxjs';
import { clienteGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('Acceso exclusivo de clientes', () => {
  for (const caso of [
    { usuario: null, destino: '/login?returnUrl=%2Fcheckout' },
    { usuario: { administrador: true }, destino: '/admin/perfumes' },
    { usuario: { administrador: false }, destino: true }
  ]) {
    it(`resuelve acceso para ${JSON.stringify(caso.usuario)}`, async () => {
      TestBed.configureTestingModule({ providers: [provideRouter([]),
        { provide: AuthService, useValue: { sesionActual: () => of(caso.usuario) } }] });
      const resultado = await firstValueFrom(TestBed.runInInjectionContext(() =>
        clienteGuard({} as any, { url: '/checkout' } as any)) as Observable<boolean | UrlTree>);
      expect(resultado === true ? true : TestBed.inject(Router).serializeUrl(resultado as UrlTree))
        .toBe(caso.destino);
    });
  }
});
