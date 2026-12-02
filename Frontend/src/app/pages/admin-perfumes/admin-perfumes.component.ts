import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PerfumeService } from '../../services/perfume.service';
import { Perfume } from '../../models/perfume.model';
import { SessionActionsComponent } from '../../components/session-actions/session-actions.component';

@Component({
  selector: 'app-admin-perfumes',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, SessionActionsComponent],
  templateUrl: './admin-perfumes.component.html',
})
export class AdminPerfumesComponent implements OnInit {
  private readonly servicio = inject(PerfumeService);
  private readonly destroyRef = inject(DestroyRef);
  readonly perfumes = signal<Perfume[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly pendienteEliminar = signal<Perfume | null>(null);
  readonly detalle = signal<Perfume | null>(null);
  readonly estadoImagen = signal<{ url: string; estado: 'lista' | 'error' } | null>(null);
  editandoId: number | null = null;

  get urlVistaPrevia(): string {
    const valor = this.nuevoPerfume.imagenUrl?.trim() ?? '';
    try {
      const url = new URL(valor);
      return ['https:', 'http:'].includes(url.protocol) ? valor : '';
    } catch { return ''; }
  }

  actualizarEstadoImagen(url: string, estado: 'lista' | 'error'): void {
    if (url === this.urlVistaPrevia) this.estadoImagen.set({ url, estado });
  }
  nuevoPerfume: Omit<Perfume, 'precio' | 'stock'> & { precio: number | null; stock: number | null } = this.vacio();

  ngOnInit(): void { this.cargarPerfumes(); }

  capitalizarPalabras(valor: string): string {
    return valor.replace(/(^|\s)(\p{L})/gu, (_coincidencia, espacio: string, letra: string) =>
      espacio + letra.toLocaleUpperCase('es-MX'));
  }

  nombreCategoria(categoria: Perfume['categoria']): string {
    switch (categoria) {
      case 'HOMBRE': return 'Hombre';
      case 'MUJER': return 'Mujer';
      case 'UNISEX': return 'Unisex';
      default: return 'Sin clasificar';
    }
  }

  private vacio(): Perfume {
    return { nombre: '', marca: '', precio: 0, stock: 0, ml: null, concentracion: null, categoria: null, descripcion: '',
      imagenUrl: '', notasTop: '', notasMiddle: '', notasBase: '' };
  }

  limpiarCero(campo: 'precio' | 'stock'): void {
    if (this.nuevoPerfume[campo] === 0) this.nuevoPerfume[campo] = null;
  }

  cargarPerfumes(): void {
    this.cargando.set(true);
    this.error.set('');
    this.servicio.getPerfumes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: productos => { this.perfumes.set(productos); this.cargando.set(false); },
      error: () => { this.error.set('No se pudo cargar el inventario. Intenta actualizar la lista.'); this.cargando.set(false); }
    });
  }

  editar(perfume: Perfume, formulario: NgForm): void {
    if (this.guardando() || perfume.id == null) return;
    this.estadoImagen.set(null);
    this.editandoId = perfume.id;
    this.nuevoPerfume = { ...perfume };
    formulario.resetForm(this.nuevoPerfume);
    this.pendienteEliminar.set(null);
    this.error.set('');
    this.mensaje.set('');
  }

  cancelar(formulario: NgForm): void {
    this.estadoImagen.set(null);
    this.editandoId = null;
    this.nuevoPerfume = this.vacio();
    formulario.resetForm(this.nuevoPerfume);
  }

  guardarPerfume(formulario: NgForm): void {
    if (this.guardando() || this.cargando()) return;
    const datos = { ...this.nuevoPerfume, nombre: this.capitalizarPalabras(this.nuevoPerfume.nombre.trim()),
      marca: this.capitalizarPalabras(this.nuevoPerfume.marca.trim()) };
    if (formulario.invalid || !datos.nombre || !datos.marca || datos.precio == null
      || !Number.isFinite(datos.precio) || datos.precio < 0.01 || datos.stock == null
      || !Number.isInteger(datos.stock) || datos.stock < 0 || !['HOMBRE', 'MUJER', 'UNISEX'].includes(datos.categoria ?? '')
      || !['EDC', 'EDT', 'EDP', 'PARFUM'].includes(datos.concentracion ?? '')) {
      this.error.set('Completa nombre, marca, categoría y concentración, un precio mínimo de $0.01 MXN y existencias enteras no negativas.');
      return;
    }
    if (datos.ml == null || !Number.isInteger(datos.ml) || datos.ml < 1 || datos.ml > 2147483647) {
      this.error.set('Los mililitros deben ser un número entero mayor que cero.');
      return;
    }
    const payload: Perfume = { ...datos, precio: datos.precio, stock: datos.stock };
    const editando = this.editandoId !== null;
    const solicitud = this.editandoId === null ? this.servicio.agregarPerfume(payload)
      : this.servicio.actualizarPerfume(this.editandoId, payload);
    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');
    solicitud.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: guardado => {
        this.perfumes.update(lista => editando ? lista.map(p => p.id === guardado.id ? guardado : p) : [...lista, guardado]);
        if (this.detalle()?.id === guardado.id) this.detalle.set(guardado);
        this.guardando.set(false);
        this.cancelar(formulario);
        this.mensaje.set(editando ? 'Perfume actualizado.' : 'Perfume agregado al catálogo.');
      },
      error: err => { this.guardando.set(false); this.error.set(err.error?.message || 'No se pudo guardar el perfume. Inténtalo de nuevo.'); }
    });
  }

  eliminarPerfume(formulario: NgForm): void {
    const perfume = this.pendienteEliminar();
    if (this.guardando() || this.cargando() || perfume?.id == null) return;
    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');
    this.servicio.eliminarPerfume(perfume.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.perfumes.update(lista => lista.filter(p => p.id !== perfume.id));
        if (this.editandoId === perfume.id) this.cancelar(formulario);
        if (this.detalle()?.id === perfume.id) this.detalle.set(null);
        this.pendienteEliminar.set(null);
        this.guardando.set(false);
        this.mensaje.set('Perfume eliminado.');
      },
      error: err => { this.guardando.set(false); this.pendienteEliminar.set(null);
        this.error.set(err.error?.message || 'No se pudo eliminar el perfume. Inténtalo de nuevo.'); }
    });
  }
}
