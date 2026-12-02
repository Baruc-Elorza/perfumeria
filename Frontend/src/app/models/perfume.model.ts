export type CategoriaPerfume = 'HOMBRE' | 'MUJER' | 'UNISEX';

export interface Perfume {
  categoria?: CategoriaPerfume | null;
  id?: number;
  nombre: string;
  marca: string;
  descripcion?: string;
  ml?: number | null;
  concentracion?: 'EDC' | 'EDT' | 'EDP' | 'PARFUM' | null;
  notasTop?: string;
  notasMiddle?: string;
  notasBase?: string;
  precio: number;
  stock: number;
  imagenUrl?: string;
}
