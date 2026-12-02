import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { AdminPerfumesComponent } from './admin-perfumes.component';
import { PerfumeService } from '../../services/perfume.service';
import { AuthService } from '../../services/auth.service';

const valido = { nombre: 'Eros', marca: 'Versace', precio: 1500, stock: 0, ml: 100,
  concentracion: 'EDP' as const, categoria: 'HOMBRE' as const };

describe('Formulario de perfumes', () => {
  async function crear() {
    const servicio = { getPerfumes: vi.fn(() => of([])),
      agregarPerfume: vi.fn(() => of({ ...valido, id: 1 })),
      actualizarPerfume: vi.fn(() => of({ ...valido, id: 1 })) };
    TestBed.configureTestingModule({ imports: [AdminPerfumesComponent], providers: [provideRouter([]),
      { provide: PerfumeService, useValue: servicio }, { provide: AuthService, useValue: { usuario: signal(null) } }] });
    const fixture = TestBed.createComponent(AdminPerfumesComponent);
    fixture.detectChanges(); await fixture.whenStable();
    const formulario = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    return { fixture, servicio, formulario };
  }

  it('exige mililitros, concentración y categoría en altas y ediciones', async () => {
    const { fixture, servicio, formulario } = await crear();
    for (const editando of [null, 1]) {
      fixture.componentInstance.editandoId = editando;
      for (const campo of ['ml', 'concentracion', 'categoria'] as const) {
        fixture.componentInstance.nuevoPerfume = { ...valido, [campo]: null };
        fixture.detectChanges(); await fixture.whenStable();
        expect(formulario.invalid).toBe(true);
        expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(true);
        fixture.componentInstance.guardarPerfume(formulario);
      }
    }
    expect(servicio.agregarPerfume).not.toHaveBeenCalled();
    expect(servicio.actualizarPerfume).not.toHaveBeenCalled();
  });

  it('borra únicamente el cero al enfocar y permite registrar cero existencias', async () => {
    const { fixture, servicio, formulario } = await crear();
    for (const campo of ['precio', 'stock'] as const) {
      const input = fixture.nativeElement.querySelector(`[name="${campo}"]`);
      input.dispatchEvent(new Event('focus')); fixture.detectChanges(); await fixture.whenStable();
      expect(input.value).toBe('');
      expect(fixture.componentInstance.nuevoPerfume[campo]).toBeNull();
    }
    fixture.componentInstance.nuevoPerfume = { ...valido, stock: 3 };
    fixture.detectChanges(); await fixture.whenStable();
    for (const campo of ['precio', 'stock']) {
      fixture.nativeElement.querySelector(`[name="${campo}"]`).dispatchEvent(new Event('focus'));
    }
    expect(fixture.componentInstance.nuevoPerfume.precio).toBe(1500);
    expect(fixture.componentInstance.nuevoPerfume.stock).toBe(3);
    fixture.componentInstance.nuevoPerfume.stock = 0;
    fixture.detectChanges(); await fixture.whenStable();
    fixture.componentInstance.guardarPerfume(formulario);
    expect(servicio.agregarPerfume).toHaveBeenCalledWith(valido);
  });
  it('actualiza la vista previa, avisa de errores y la limpia al borrar o cancelar', async () => {
    const { fixture, formulario } = await crear();
    const input = fixture.nativeElement.querySelector('[name="imagenUrl"]') as HTMLInputElement;
    const escribir = async (valor: string) => {
      input.value = valor; input.dispatchEvent(new Event('input'));
      fixture.detectChanges(); await fixture.whenStable();
    };
    expect(fixture.nativeElement.querySelector('.imagen-vista-previa')).toBeNull();
    await escribir('https://example.test/eros.jpg');
    let imagen = fixture.nativeElement.querySelector('.imagen-vista-previa img') as HTMLImageElement;
    expect(imagen.src).toBe('https://example.test/eros.jpg');
    imagen.dispatchEvent(new Event('load')); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Cargando vista previa');
    imagen.dispatchEvent(new Event('error')); fixture.detectChanges();
    expect(imagen.hidden).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('No se pudo cargar la imagen');
    await escribir('https://example.test/otro.jpg');
    imagen = fixture.nativeElement.querySelector('.imagen-vista-previa img');
    expect(imagen.hidden).toBe(false);
    expect(imagen.src).toBe('https://example.test/otro.jpg');
    await escribir('javascript:alert(1)');
    expect(fixture.nativeElement.querySelector('.imagen-vista-previa img')).toBeNull();
    await escribir('');
    expect(fixture.nativeElement.querySelector('.imagen-vista-previa')).toBeNull();
    fixture.componentInstance.editar({ ...valido, id: 1, imagenUrl: 'https://example.test/editar.jpg' }, formulario);
    fixture.detectChanges(); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.imagen-vista-previa img').src).toContain('editar.jpg');
    fixture.componentInstance.cancelar(formulario); fixture.detectChanges(); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.imagen-vista-previa')).toBeNull();
  });

});
