package com.example.demo;

import com.example.demo.model.Perfume;
import com.example.demo.model.Usuario;
import com.example.demo.repository.PerfumeRepository;
import com.example.demo.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ActiveProfiles("test")
@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:carrito_persistencia;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "notificaciones.compra.habilitadas=false", "app.admin.emails=admin-cart@example.test"})
@AutoConfigureMockMvc
class CarritoPersistenciaTests {
    @Autowired MockMvc mvc;
    @Autowired UsuarioRepository usuarios;
    @Autowired PerfumeRepository perfumes;
    @Autowired com.example.demo.recuperacion.RestablecimientoService recuperacion;
    @Autowired PasswordEncoder encoder;
    @Autowired com.example.demo.repository.CarritoRepository carritos;
    @Autowired com.example.demo.repository.ClienteRepository clientes;
    @Autowired com.example.demo.service.CarritoCuentaService cuentas;
    @Autowired com.example.demo.migracion.CarritosClienteMigracion migracion;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;

    MockHttpSession login(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"contrasenia\":\"prueba123\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession();
    }

    @Test
    void conservaProductosTrasLogoutYAislaLasCuentas() throws Exception {
        usuarios.save(new com.example.demo.model.Cliente("Comprador A", "cart-a@example.test", encoder.encode("prueba123")));
        usuarios.save(new com.example.demo.model.Cliente("Comprador B", "cart-b@example.test", encoder.encode("prueba123")));
        Perfume perfume = new Perfume();
        perfume.setNombre("Prueba"); perfume.setMarca("Marca"); perfume.setPrecio(100.0); perfume.setStock(5);
        Long id = perfumes.save(perfume).getId();
        org.junit.jupiter.api.Assertions.assertTrue(recuperacion.generar("cart-a@example.test").isPresent());
        MockHttpSession primera = login("cart-a@example.test");
        Long clienteId = usuarios.buscarIdPorEmail("cart-a@example.test").orElseThrow();
        var carritoPropio = carritos.findByClienteId(clienteId).orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(clienteId, carritoPropio.getCliente().getId());
        mvc.perform(post("/api/carrito/items/" + id).session(primera).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cantidad\":2}")).andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(primera)).andExpect(status().isOk());
        MockHttpSession otra = login("cart-b@example.test");
        mvc.perform(get("/api/carrito").session(otra)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty());
        MockHttpSession regreso = login("cart-a@example.test");
        mvc.perform(get("/api/carrito").session(regreso)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].perfumeId").value(id))
                .andExpect(jsonPath("$.items[0].cantidad").value(2));
        mvc.perform(delete("/api/carrito/items/" + id).session(regreso)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(regreso)).andExpect(status().isOk());
        mvc.perform(get("/api/carrito").session(login("cart-a@example.test")))
                .andExpect(jsonPath("$.items").isEmpty());
    }
    @Test
    void restringeComprasAGestionAdministrativa() throws Exception {
        usuarios.save(new Usuario("Admin", "admin-cart@example.test", encoder.encode("prueba123")));
        MockHttpSession admin = login("admin-cart@example.test");
        org.junit.jupiter.api.Assertions.assertNull(admin.getAttribute("carritoId"));
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> cuentas.obtenerOCrear("admin-cart@example.test"));
        org.junit.jupiter.api.Assertions.assertTrue(carritos.findByClienteId(
                usuarios.buscarIdPorEmail("admin-cart@example.test").orElseThrow()).isEmpty());
        String[][] operaciones = {
            {"GET", "/api/carrito"}, {"POST", "/api/carrito/items/1"},
            {"PATCH", "/api/carrito/items/1"}, {"DELETE", "/api/carrito/items/1"},
            {"POST", "/api/compras/pendiente"}, {"POST", "/api/compras/confirmar"},
            {"POST", "/api/pagos/crear"}, {"GET", "/api/pagos/estado/1"},
            {"GET", "/api/pagos/config"}, {"GET", "/api/direcciones"},
            {"POST", "/api/direcciones"}, {"GET", "/api/pedidos"},
            {"GET", "/api/pedidos/1"}, {"PATCH", "/api/pedidos/1/cancelar"},
            {"PATCH", "/api/pedidos/1/confirmar-entrega"}
        };
        for (String[] operacion : operaciones) {
            mvc.perform(request(org.springframework.http.HttpMethod.valueOf(operacion[0]), operacion[1])
                    .session(admin).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden());
            mvc.perform(request(org.springframework.http.HttpMethod.valueOf(operacion[0]), operacion[1])
                    .contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/pedidos/admin").session(admin)).andExpect(status().isOk());
        mvc.perform(get("/api/perfumes").session(admin)).andExpect(status().isOk());
        usuarios.save(new com.example.demo.model.Cliente("Cliente", "roles-cart@example.test", encoder.encode("prueba123")));
        MockHttpSession cliente = login("roles-cart@example.test");
        mvc.perform(get("/api/pedidos").session(cliente)).andExpect(status().isOk());
        mvc.perform(get("/api/direcciones").session(cliente)).andExpect(status().isOk());
        String direccion = "{\"calle\":\"Centro\",\"colonia\":\"Centro\",\"ciudad\":\"Oaxaca\",\"codigoPostal\":\"68000\",\"telefono\":\"9511234567\"}";
        for (String invalida : new String[] {direccion.replace("68000", "6800"),
                direccion.replace("9511234567", "123"), direccion.replace("Oaxaca", "a".repeat(256))}) {
            mvc.perform(post("/api/compras/pendiente").session(cliente)
                    .contentType(MediaType.APPLICATION_JSON).content(invalida)).andExpect(status().isBadRequest());
        }
        mvc.perform(get("/api/pedidos/admin").session(cliente)).andExpect(status().isForbidden());
        mvc.perform(post("/api/perfumes").session(cliente).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
        mvc.perform(patch("/api/pedidos/1/guia").session(cliente).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
    }

    @Test
    void migraCuentaAnteriorYCarritoSinPerderProductos() throws Exception {
        Long id = usuarios.save(new Usuario("Legado", "legado-cart@example.test", encoder.encode("prueba123"))).getId();
        jdbc.execute("alter table carrito alter column cliente_id drop not null");
        jdbc.execute("alter table carrito add column usuario_id bigint");
        jdbc.execute("alter table carrito add constraint fk_carrito_usuario_legado foreign key (usuario_id) references usuario(id)");
        jdbc.update("insert into carrito (subtotal, usuario_id) values (200, ?)", id);
        Long carritoId = jdbc.queryForObject("select id from carrito where usuario_id=?", Long.class, id);
        Perfume p = new Perfume(); p.setNombre("Legado"); p.setMarca("Marca"); p.setPrecio(100.0); p.setStock(5);
        p = perfumes.save(p);
        jdbc.update("insert into carrito_perfume (carrito_id, perfume_id, cantidad) values (?, ?, 2)", carritoId, p.getId());
        migracion.run(null);
        migracion.run(null);
        org.junit.jupiter.api.Assertions.assertTrue(clientes.existsById(id));
        org.junit.jupiter.api.Assertions.assertEquals(carritoId, cuentas.obtenerOCrear("legado-cart@example.test"));
        MockHttpSession sesion = login("legado-cart@example.test");
        mvc.perform(get("/api/carrito").session(sesion)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].cantidad").value(2));
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
                () -> jdbc.queryForList("select usuario_id from carrito"));
    }

    @Test
    void registroCreaClienteYRechazaCuentaGenericaParaCarrito() throws Exception {
        mvc.perform(post("/api/usuarios/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Nuevo cliente\",\"email\":\"registro-cart@example.test\",\"contrasenia\":\"prueba123\"}"))
                .andExpect(status().isCreated());
        Long id = usuarios.buscarIdPorEmail("registro-cart@example.test").orElseThrow();
        org.junit.jupiter.api.Assertions.assertTrue(clientes.existsById(id));
        Long carritoId = cuentas.obtenerOCrear("registro-cart@example.test");
        org.junit.jupiter.api.Assertions.assertEquals(id, carritos.findById(carritoId).orElseThrow().getCliente().getId());
        usuarios.save(new Usuario("Genérico", "generico-cart@example.test", encoder.encode("prueba123")));
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> cuentas.obtenerOCrear("generico-cart@example.test"));
        org.junit.jupiter.api.Assertions.assertThrows(jakarta.validation.ConstraintViolationException.class,
                () -> carritos.saveAndFlush(new com.example.demo.model.Carrito(0)));
    }

}
