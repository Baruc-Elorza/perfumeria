import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SessionActionsComponent } from './session-actions.component';

describe('SessionActionsComponent', () => {
  it('muestra el nombre y cierra la sesión del usuario autenticado', () => {
    TestBed.configureTestingModule({
      imports: [SessionActionsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(SessionActionsComponent);
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    auth.usuario.set({
      mensaje: 'Sesión activa',
      email: 'cliente@example.test',
      nombre: 'Cliente de prueba',
      administrador: false,
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cliente de prueba');
    expect(fixture.nativeElement.textContent).not.toContain('cliente@example.test');
    fixture.nativeElement.querySelector('button').click();

    const logout = http.expectOne('http://localhost:8080/api/auth/logout');
    expect(logout.request.method).toBe('POST');
    expect(logout.request.withCredentials).toBe(true);
    logout.flush({ mensaje: 'Sesión cerrada', email: '', nombre: '', administrador: false });

    expect(auth.usuario()).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/']);
    http.verify();
  });

  it('muestra un error y conserva la sesión si el cierre falla', () => {
    TestBed.configureTestingModule({
      imports: [SessionActionsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(SessionActionsComponent);
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    auth.usuario.set({
      mensaje: 'Sesión activa',
      email: 'cliente@example.test',
      nombre: 'Cliente de prueba',
      administrador: false,
    });

    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    http.expectOne('http://localhost:8080/api/auth/logout')
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No se pudo cerrar sesión.');
    expect(auth.usuario()?.nombre).toBe('Cliente de prueba');
    errorLog.mockRestore();
    http.verify();
  });
});
