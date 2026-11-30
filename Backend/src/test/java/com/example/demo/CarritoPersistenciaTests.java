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
    @Autowired PasswordEncoder encoder;

    MockHttpSession login(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"contrasenia\":\"prueba123\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession();
    }

    @Test
    void conservaProductosTrasLogoutYAislaLasCuentas() throws Exception {
        usuarios.save(new Usuario("Comprador A", "cart-a@example.test", encoder.encode("prueba123")));
        usuarios.save(new Usuario("Comprador B", "cart-b@example.test", encoder.encode("prueba123")));
        Perfume perfume = new Perfume();
        perfume.setNombre("Prueba"); perfume.setMarca("Marca"); perfume.setPrecio(100.0); perfume.setStock(5);
        Long id = perfumes.save(perfume).getId();
        MockHttpSession primera = login("cart-a@example.test");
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
        usuarios.save(new Usuario("Cliente", "roles-cart@example.test", encoder.encode("prueba123")));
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

}
