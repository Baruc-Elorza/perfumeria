import { Routes } from '@angular/router';
import { RecuperacionComponent } from './pages/recuperacion/recuperacion.component';
import { AdminPerfumesComponent } from './pages/admin-perfumes/admin-perfumes.component';
import { Carrito } from './pages/carrito/carrito';
import { CatalogoPerfumesComponent } from './pages/catalogo-perfumes/catalogo-perfumes.component';
import { CheckoutComponent } from './components/checkout/checkout.component'; // 1. Importar el componente
import { LoginComponent } from './pages/login/login.component';
import { CuentaComponent } from './pages/cuenta/cuenta.component';
import { clienteGuard, authGuard } from './services/auth.guard';
import { HistorialPedidosComponent } from './pages/historial-pedidos/historial-pedidos.component';
import { DireccionesComponent } from './components/direcciones/direcciones.component';
import { AdminPedidosComponent } from './pages/admin-pedidos/admin-pedidos.component';
import { adminGuard } from './services/admin.guard';
import { AdminUsuariosComponent } from './pages/admin-usuarios/admin-usuarios.component';

export const routes: Routes = [
    { path: '', component: CatalogoPerfumesComponent, pathMatch: 'full' },
    { path: 'mi-cuenta', component: CuentaComponent, canActivate: [authGuard] },
    { path: 'login', component: LoginComponent },
    { path: 'recuperar-contrasena', component: RecuperacionComponent },
    { path: 'restablecer-contrasena', component: RecuperacionComponent, data: { restablecer: true } },
    { path: 'carrito', component: Carrito, canActivate: [clienteGuard] },
    { path: 'checkout', component: CheckoutComponent, canActivate: [clienteGuard] },
    { path: 'direcciones', component: DireccionesComponent, canActivate: [clienteGuard] },
    { path: 'admin/perfumes', component: AdminPerfumesComponent, canActivate: [adminGuard] },
    { path: 'admin/pedidos', component: AdminPedidosComponent, canActivate: [adminGuard] },
    { path: 'admin/usuarios', component: AdminUsuariosComponent, canActivate: [adminGuard] },
    { path: 'mis-pedidos', component: HistorialPedidosComponent, canActivate: [clienteGuard] },
    { path: '**', redirectTo: '' } // Siempre debe ir al final
];
