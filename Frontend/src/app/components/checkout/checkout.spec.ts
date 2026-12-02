import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
//import { Checkout } from './checkout';
import { CheckoutComponent } from './checkout.component';

describe('Checkout', () => {
  let component: CheckoutComponent;
  let fixture: ComponentFixture<CheckoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckoutComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('http://localhost:8080/api/carrito').flush({ items: [], subtotal: 0 });
    http.expectOne('http://localhost:8080/api/direcciones').flush([]);
    await fixture.whenStable();
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra la confirmación y un enlace al catálogo tras completar el pago', () => {
    component.mostrarConfirmacionCompra();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('¡Compra exitosa!');
    const enlace = fixture.nativeElement.querySelector('.btn-success-catalogo');
    expect(enlace.textContent.trim()).toBe('Volver al catálogo');
    expect(enlace.getAttribute('href')).toBe('/');
    expect(fixture.nativeElement.querySelector('.checkout-grid')).toBeNull();
  });
  it('no muestra el número interno en el resumen del cliente', () => {
    component.pedidoId = '987654321'; fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('987654321');
    expect(fixture.nativeElement.textContent).not.toContain('Número de Pedido');
  });

});
