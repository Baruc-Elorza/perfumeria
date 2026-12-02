
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';

export interface SesionUsuario {
  mensaje: string;
  email: string;
  nombre: string;
  administrador: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://localhost:8080/api';

  readonly usuario = signal<SesionUsuario | null>(null);

  login(email: string, contrasenia: string): Observable<SesionUsuario> {
    return this.http.post<SesionUsuario>(
      `${this.api}/auth/login`,
      {
        email: email.trim().toLowerCase(),
        contrasenia,
      },
      { withCredentials: true }
    ).pipe(
      tap(usuario => this.usuario.set(usuario))
    );
  }

  actualizarCuenta(nombre: string, email: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.api}/cuenta`,
      { nombre: nombre.trim(), email: email.trim().toLowerCase() }, { withCredentials: true })
      .pipe(tap(() => this.usuario.set(null)));
  }

  solicitarRecuperacion(email: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.api}/auth/recuperacion/solicitar`,
      { email: email.trim().toLowerCase() });
  }

  validarEnlaceRecuperacion(token: string): Observable<{ valido: boolean }> {
    return this.http.post<{ valido: boolean }>(`${this.api}/auth/recuperacion/validar`, { token });
  }

  restablecerContrasenia(token: string, contrasenia: string, confirmacion: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.api}/auth/recuperacion/restablecer`, { token, contrasenia, confirmacion });
  }

  registrar(
    nombre: string,
    email: string,
    contrasenia: string
  ): Observable<unknown> {
    return this.http.post(
      `${this.api}/usuarios/registro`,
      {
        nombre: nombre.trim(),
        email: email.trim().toLowerCase(),
        contrasenia,
      },
      { withCredentials: true }
    );
  }

  sesionActual(): Observable<SesionUsuario | null> {
    return this.http.get<SesionUsuario>(
      `${this.api}/auth/me`,
      { withCredentials: true }
    ).pipe(
      tap(usuario => this.usuario.set(usuario)),
      catchError(() => {
        this.usuario.set(null);
        return of(null);
      })
    );
  }

  comprobarSesion(): Observable<boolean> {
    return this.sesionActual().pipe(
      map(usuario => usuario !== null)
    );
  }

  cerrarSesion(): Observable<unknown> {
    return this.http.post(
      `${this.api}/auth/logout`,
      {},
      { withCredentials: true }
    ).pipe(
      tap(() => this.usuario.set(null))
    );
  }
}

