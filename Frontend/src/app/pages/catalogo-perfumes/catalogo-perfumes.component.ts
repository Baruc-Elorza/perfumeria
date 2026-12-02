import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, map, of, startWith, switchMap, timer } from 'rxjs';
import { CategoriaPerfume, Perfume } from '../../models/perfume.model';
import { PerfumeService } from '../../services/perfume.service';
import { CarritoService } from '../../services/carrito.service';
import { AuthService } from '../../services/auth.service';
import { SessionActionsComponent } from '../../components/session-actions/session-actions.component';

@Component({
  selector: 'app-catalogo-perfumes',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, SessionActionsComponent],
  templateUrl: './catalogo-perfumes.component.html',
})
export class CatalogoPerfumesComponent implements OnInit {
  private readonly resultadosBusqueda = signal<Perfume[]>([]);
  readonly categoriaSeleccionada = signal<CategoriaPerfume | 'TODOS'>('TODOS');
  readonly categorias: { valor: CategoriaPerfume | 'TODOS'; etiqueta: string }[] = [
    { valor: 'TODOS', etiqueta: 'Todos' },
    { valor: 'HOMBRE', etiqueta: 'Hombre' },
    { valor: 'MUJER', etiqueta: 'Mujer' },
    { valor: 'UNISEX', etiqueta: 'Unisex' },
  ];
  readonly perfumesFiltrados = computed(() => {
    const seleccion = this.categoriaSeleccionada();
    const productos = this.resultadosBusqueda();
    return seleccion === 'TODOS' ? productos : productos.filter(perfume => perfume.categoria === seleccion);
  });
  readonly cargando = signal(true);
  readonly errorCarga = signal(false);
  readonly agregando = signal<number | null>(null);
  readonly errorCompra = signal('');
  readonly detalle = signal<Perfume | null>(null);
  readonly cargandoDetalle = signal(false);
  readonly errorDetalle = signal('');
  @ViewChild('ventanaDetalle', { static: true }) ventanaDetalle!: ElementRef<HTMLDialogElement>;
  private readonly seleccion = new Subject<Perfume | null>();
  textoBusqueda = '';
  private readonly cambios = new Subject<string>();
  private readonly perfumes = inject(PerfumeService);
  private readonly carrito = inject(CarritoService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.seleccion.pipe(
      switchMap(perfume => perfume?.id == null ? EMPTY : this.perfumes.getPerfumePorId(perfume.id).pipe(
        map(producto => ({ producto, error: false })),
        catchError(() => of({ producto: perfume, error: true }))
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ producto, error }) => {
      this.detalle.set(producto);
      this.cargandoDetalle.set(false);
      this.errorDetalle.set(error ? 'No se pudieron cargar los detalles del perfume.' : '');
    });
    this.auth.sesionActual().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.cambios.pipe(
      startWith(''),
      switchMap(nombre => {
        this.cargando.set(true);
        this.errorCarga.set(false);
        // Cancelar respuestas anteriores evita resultados desactualizados al escribir rápido.
        return timer(nombre ? 250 : 0).pipe(
          switchMap(() => this.perfumes.buscarPorNombre(nombre)),
          map(perfumes => ({ perfumes, error: false })),
          catchError(() => of({ perfumes: [] as Perfume[], error: true }))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resultado => {
      this.resultadosBusqueda.set(resultado.perfumes);
      this.errorCarga.set(resultado.error);
      this.cargando.set(false);
    });
  }

  abrirDetalle(perfume: Perfume): void {
    this.detalle.set(perfume);
    this.errorDetalle.set('');
    this.errorCompra.set('');
    this.cargandoDetalle.set(true);
    if (!this.ventanaDetalle.nativeElement.open) this.ventanaDetalle.nativeElement.showModal();
    this.seleccion.next(perfume);
  }

  cerrarDetalle(): void {
    this.seleccion.next(null);
    this.ventanaDetalle.nativeElement.close();
    this.detalle.set(null);
    this.cargandoDetalle.set(false);
    this.errorDetalle.set('');
  }

  cerrarAlFondo(evento: MouseEvent): void {
    const ventana = this.ventanaDetalle.nativeElement;
    const limites = ventana.getBoundingClientRect();
    if (evento.target === ventana && (evento.clientX < limites.left || evento.clientX > limites.right
        || evento.clientY < limites.top || evento.clientY > limites.bottom)) this.cerrarDetalle();
  }

  moverZoom(evento: MouseEvent): void {
    const marco = evento.currentTarget as HTMLElement;
    const limites = marco.getBoundingClientRect();
    marco.style.setProperty('--zoom-x', `${(evento.clientX - limites.left) / limites.width * 100}%`);
    marco.style.setProperty('--zoom-y', `${(evento.clientY - limites.top) / limites.height * 100}%`);
  }

  buscar(texto: string): void {
    this.textoBusqueda = texto;
    this.cambios.next(texto.trim());
  }

  seleccionarCategoria(categoria: CategoriaPerfume | 'TODOS'): void {
    this.categoriaSeleccionada.set(categoria);
  }

  nombreCategoria(categoria: CategoriaPerfume | null | undefined): string {
    return this.categorias.find(opcion => opcion.valor === categoria)?.etiqueta ?? 'Sin clasificar';
  }

  comprar(perfume: Perfume): void {
    if (this.auth.usuario()?.administrador) return;
    if (perfume.id == null || !(perfume.stock > 0) || this.agregando() !== null) return;
    const perfumeId = perfume.id;
    this.agregando.set(perfumeId);
    this.errorCompra.set('');
    // Consultar al servidor evita redirigir al login si el estado local aún carga.
    this.auth.sesionActual().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(usuario => {
      if (!usuario) {
        this.agregando.set(null);
        void this.router.navigate(['/login'], { queryParams: { perfumeId } });
        return;
      }
      if (usuario.administrador) {
        this.agregando.set(null);
        return;
      }
      this.agregarAlCarrito(perfumeId);
    });
  }

  private agregarAlCarrito(perfumeId: number): void {
    this.carrito.agregar(perfumeId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.agregando.set(null);
        this.cerrarDetalle();
        void this.router.navigate(['/carrito']);
      },
      error: err => {
        this.agregando.set(null);
        this.errorCompra.set(err.error?.message || 'No se pudo agregar el perfume. Intenta nuevamente.');
        this.buscar(this.textoBusqueda);
      }
    });
  }
}
