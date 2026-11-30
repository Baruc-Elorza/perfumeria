import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.comprobarSesion().pipe(map(autenticado => autenticado
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })));
};

// Las páginas de compra solo están disponibles para clientes.
export const clienteGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.sesionActual().pipe(map(usuario => !usuario
    ? router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
    : usuario.administrador ? router.createUrlTree(['/admin/perfumes']) : true));
};
