import { Directive, ElementRef, HostListener, Input, inject } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({ selector: 'input[soloDigitos]', standalone: true })
export class SoloDigitosDirective {
  @Input({ required: true }) soloDigitos!: number;
  private readonly elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly control = inject(NgControl, { self: true });
  @HostListener('input') limitar(): void {
    const campo = this.elemento.nativeElement;
    const valor = campo.value.replace(/[^0-9]/g, '').slice(0, this.soloDigitos);
    if (campo.value !== valor) {
      campo.value = valor;
      this.control.control?.setValue(valor);
    }
  }
}
