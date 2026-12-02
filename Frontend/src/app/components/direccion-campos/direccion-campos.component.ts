import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ControlContainer, NgForm } from '@angular/forms';
import { Direccion } from '../../models/direccion.model';
import { SoloDigitosDirective } from './solo-digitos.directive';

@Component({
  selector: 'app-direccion-campos', standalone: true,
  imports: [CommonModule, FormsModule, SoloDigitosDirective],
  viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
  template: `            <!-- Calle -->
            <div class="form-group">
              <label for="calle">Calle y Número / Referencia *</label>
              <input
                type="text"
                id="calle"
                name="calle" maxlength="255"
                [ngModel]="direccion.calle"
                (ngModelChange)="direccion.calle = capitalizarPalabras($event)"
                required
                minlength="3"
                #calle="ngModel"
                placeholder="Ej. Av. Juárez #123">
              <div *ngIf="(intentoEnvio || calle.touched) && calle.invalid" class="error-msg">
                <small *ngIf="calle.errors?.['required']">La calle es obligatoria.</small>
                <small *ngIf="calle.errors?.['minlength']">Debe tener al menos 3 caracteres.</small>
              </div>
            </div>

            <!-- Números Exterior e Interior -->
            <div class="form-row">
              <div class="form-group">
                <label for="numExt">Nº Exterior</label>
                <input
                  type="text"
                  id="numExt"
                  name="numeroExterior" maxlength="255"
                  [ngModel]="direccion.numeroExterior"
                  (ngModelChange)="direccion.numeroExterior = capitalizarPalabras($event)"
                  placeholder="Ej. 123 o S/N">
              </div>
              <div class="form-group">
                <label for="numInt">Nº Interior</label>
                <input
                  type="text"
                  id="numInt"
                  name="numeroInterior" maxlength="255"
                  [ngModel]="direccion.numeroInterior"
                  (ngModelChange)="direccion.numeroInterior = capitalizarPalabras($event)"
                  placeholder="Ej. A-4">
              </div>
            </div>

            <!-- Colonia -->
            <div class="form-group">
              <label for="colonia">Colonia / Barrio *</label>
              <input
                type="text"
                id="colonia"
                name="colonia" maxlength="255"
                [ngModel]="direccion.colonia"
                (ngModelChange)="direccion.colonia = capitalizarPalabras($event)"
                required
                minlength="3"
                #colonia="ngModel"
                placeholder="Ej. Centro">
              <div *ngIf="(intentoEnvio || colonia.touched) && colonia.invalid" class="error-msg">
                <small *ngIf="colonia.errors?.['required']">La colonia es obligatoria.</small>
                <small *ngIf="colonia.errors?.['minlength']">Debe tener al menos 3 caracteres.</small>
              </div>
            </div>

            <!-- Ciudad y Estado -->
            <div class="form-row">
              <div class="form-group">
                <label for="ciudad">Ciudad *</label>
                <input
                  type="text"
                  id="ciudad"
                  name="ciudad" maxlength="255"
                  [ngModel]="direccion.ciudad"
                  (ngModelChange)="direccion.ciudad = capitalizarPalabras($event)"
                  required
                  minlength="3"
                  #ciudad="ngModel"
                  placeholder="Ej. Oaxaca">
                <div *ngIf="(intentoEnvio || ciudad.touched) && ciudad.invalid" class="error-msg">
                  <small *ngIf="ciudad.errors?.['required']">La ciudad es obligatoria.</small>
                </div>
              </div>
              <div class="form-group">
                <label for="estado">Estado *</label>
                <input
                  type="text"
                  id="estado"
                  name="estado" maxlength="255"
                  [ngModel]="direccion.estado"
                  (ngModelChange)="direccion.estado = capitalizarPalabras($event)"
                  required
                  minlength="3"
                  #estado="ngModel"
                  placeholder="Ej. Oaxaca">
                <div *ngIf="(intentoEnvio || estado.touched) && estado.invalid" class="error-msg">
                  <small *ngIf="estado.errors?.['required']">El estado es obligatorio.</small>
                </div>
              </div>
            </div>

            <!-- Código Postal y Teléfono -->
            <div class="form-row">
              <div class="form-group">
                <label for="cp">Código Postal *</label>
                <input
                  type="text"
                  id="cp"
                  name="codigoPostal" maxlength="5" minlength="5" inputmode="numeric" [soloDigitos]="5" autocomplete="postal-code"
                  [(ngModel)]="direccion.codigoPostal"
                  required
                  pattern="^[0-9]{5}$"
                  #cp="ngModel"
                  placeholder="Ej. 68000">
                <div *ngIf="(intentoEnvio || cp.touched) && cp.invalid" class="error-msg">
                  <small *ngIf="cp.errors?.['required']">El C.P. es obligatorio.</small>
                  <small *ngIf="cp.errors?.['pattern'] || cp.errors?.['minlength'] || cp.errors?.['maxlength']">Debe ser de 5 dígitos.</small>
                </div>
              </div>

              <div class="form-group">
                <label for="tel">Teléfono de contacto *</label>
                <input
                  type="tel"
                  id="tel"
                  name="telefono" maxlength="10" minlength="10" inputmode="numeric" [soloDigitos]="10" autocomplete="tel-national"
                  [(ngModel)]="direccion.telefono"
                  required
                  pattern="^[0-9]{10}$"
                  #tel="ngModel"
                  placeholder="Ej. 9511234567">
                <div *ngIf="(intentoEnvio || tel.touched) && tel.invalid" class="error-msg">
                  <small *ngIf="tel.errors?.['required']">El teléfono es obligatorio.</small>
                  <small *ngIf="tel.errors?.['pattern'] || tel.errors?.['minlength'] || tel.errors?.['maxlength']">Debe ser de 10 dígitos.</small>
                </div>
              </div>
            </div>

            <!-- Referencias -->
            <div class="form-group">
              <label for="ref">Referencias opcionales</label>
              <textarea
                id="ref"
                name="referencias" maxlength="255"
                [ngModel]="direccion.referencias"
                (ngModelChange)="direccion.referencias = capitalizarPalabras($event)"
                rows="2"
                placeholder="Color de fachada, entre calles...">
              </textarea>
            </div>

`,
  styles: [':host { display: grid; gap: 16px; }']
})
export class DireccionCamposComponent {
  @Input({ required: true }) direccion!: Direccion;
  @Input() intentoEnvio = false;
  capitalizarPalabras(valor: string): string {
    return (valor || '').toLowerCase().split(' ').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
  }
}
