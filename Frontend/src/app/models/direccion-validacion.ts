import { Direccion } from './direccion.model';

export function normalizarDireccion(datos: Direccion): Direccion {
  return Object.fromEntries(Object.entries(datos).map(([clave, valor]) =>
    [clave, typeof valor === 'string' ? valor.trim() : valor])) as unknown as Direccion;
}
export function validarDireccion(datos: Direccion): string {
  for (const campo of ['calle', 'colonia', 'ciudad', 'estado'] as const) {
    const valor = datos[campo]?.trim() ?? '';
    if (valor.length < 3 || valor.length > 255) return 'Calle, colonia, ciudad y estado deben tener entre 3 y 255 caracteres.';
  }
  if (!/^[0-9]{5}$/.test(datos.codigoPostal ?? '')) return 'El código postal debe tener exactamente 5 dígitos.';
  if (!/^[0-9]{10}$/.test(datos.telefono ?? '')) return 'El teléfono debe tener exactamente 10 dígitos.';
  if (['numeroExterior', 'numeroInterior', 'referencias'].some(campo =>
      ((datos[campo as keyof Direccion] as string) ?? '').length > 255)) return 'Los campos opcionales admiten hasta 255 caracteres.';
  return '';
}
