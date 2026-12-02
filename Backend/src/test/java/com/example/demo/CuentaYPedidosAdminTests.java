package com.example.demo;

import com.example.demo.model.*;
import com.example.demo.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.http.MediaType;
import java.math.BigDecimal;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ActiveProfiles("test")
@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:cuenta_pedidos;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "app.admin.emails=admin-cuenta@example.test", "notificaciones.compra.habilitadas=false"})
@AutoConfigureMockMvc
class CuentaYPedidosAdminTests {
    @Autowired MockMvc mvc;
    @Autowired UsuarioRepository usuarios;
    @Autowired PedidoRepository pedidos;
    @Autowired CarritoRepository carritos;
    @Autowired DireccionRepository direcciones;
    @Autowired PerfumeRepository perfumes;
    String registrar() throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        mvc.perform(post("/api/usuarios/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Cliente\",\"email\":\""+email+"\",\"contrasenia\":\"prueba123\"}"))
                .andExpect(status().isCreated());
        return email;
    }
    MockHttpSession login(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\""+email+"\",\"contrasenia\":\"prueba123\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession();
    }
    Pedido entregado(String email) {
        Pedido p = new Pedido(); p.setCliente(usuarios.findByEmail(email).orElseThrow());
        p.setClienteNombre("Cliente"); p.setDestinatarioEnvio("Cliente"); p.setEstado(Pedido.EstadoPedido.ENTREGADO);
        p.setSubtotal(BigDecimal.TEN); p.setTotal(BigDecimal.TEN); p.setDescuento(BigDecimal.ZERO);
        return pedidos.save(p);
    }
    @Test void actualizaSoloCuentaPropiaConservaRelacionesYCierraSesiones() throws Exception {
        String email = registrar(), nuevo = UUID.randomUUID()+"@example.test";
        MockHttpSession primera = login(email), segunda = login(email);
        Long id = usuarios.buscarIdPorEmail(email).orElseThrow();
        Long carrito = carritos.findByClienteId(id).orElseThrow().getId();
        Long pedido = entregado(email).getId();
        mvc.perform(put("/api/cuenta").session(primera).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\" Nuevo nombre \",\"email\":\" "+nuevo.toUpperCase()+" \",\"activo\":false,\"administrador\":true,\"contrasenia\":\"otra\"}"))
                .andExpect(status().isOk());
        assertTrue(primera.isInvalid());
        mvc.perform(get("/api/auth/me").session(segunda)).andExpect(status().isUnauthorized());
        var usuario = usuarios.findByEmail(nuevo).orElseThrow();
        assertEquals(id, usuario.getId()); assertEquals("Nuevo nombre", usuario.getNombre()); assertTrue(usuario.getActivo());
        assertEquals(carrito, carritos.findByClienteId(id).orElseThrow().getId());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\""+email+"\",\"contrasenia\":\"prueba123\"}")).andExpect(status().isUnauthorized());
        MockHttpSession actual = login(nuevo);
        mvc.perform(get("/api/pedidos/"+pedido).session(actual)).andExpect(status().isOk());
    }
    @Test void rechazaDuplicadosDatosInvalidosYEscaladaDeRol() throws Exception {
        String email = registrar(), otro = registrar(); MockHttpSession sesion = login(email);
        mvc.perform(put("/api/cuenta").session(sesion).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Cliente\",\"email\":\""+otro+"\"}")).andExpect(status().isConflict());
        for (String datos : new String[]{"{\"nombre\":\" \",\"email\":\"a@example.test\"}",
                "{\"nombre\":\"Nombre\",\"email\":\"incorrecto\"}", "{}"}) {
            mvc.perform(put("/api/cuenta").session(sesion).contentType(MediaType.APPLICATION_JSON).content(datos))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(put("/api/cuenta").session(sesion).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Cliente\",\"email\":\"admin-cuenta@example.test\"}")).andExpect(status().isBadRequest());
        mvc.perform(put("/api/cuenta").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        assertTrue(usuarios.findByEmail(email).isPresent());
    }
    @Test void mantieneEntregadosYPermiteEliminarSoloDeLaListaAdministrativa() throws Exception {
        String email = registrar(); MockHttpSession cliente = login(email);
        String adminEmail = "admin-cuenta@example.test";
        mvc.perform(post("/api/usuarios/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Admin\",\"email\":\""+adminEmail+"\",\"contrasenia\":\"prueba123\"}"));
        MockHttpSession admin = login(adminEmail);
        Pedido pedido = entregado(email); Long id = pedido.getId();
        mvc.perform(get("/api/pedidos/admin").session(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == "+id+")].estado").value(org.hamcrest.Matchers.hasItem("ENTREGADO")));
        mvc.perform(patch("/api/pedidos/"+id+"/guia").session(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"numeroGuia\":\"AB12345678\"}")).andExpect(status().isConflict());
        mvc.perform(delete("/api/pedidos/admin/"+id).session(cliente)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/pedidos/admin/"+id).session(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/pedidos/admin").session(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == "+id+")]").isEmpty());
        mvc.perform(get("/api/pedidos/"+id).session(cliente)).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREGADO"))
                .andExpect(jsonPath("$.cliente").doesNotExist())
                .andExpect(jsonPath("$.clienteEmail").value(email));
        assertTrue(pedidos.existsById(id));
        mvc.perform(delete("/api/pedidos/admin/999999999").session(admin)).andExpect(status().isNotFound());
    }
    @Test void validaGuiasAlfanumericasDeDiezACuarentaMenosUno() throws Exception {
        String email = registrar(); Pedido pedido = entregado(email);
        pedido.setEstado(Pedido.EstadoPedido.PAGADO); pedidos.save(pedido);
        String adminEmail = "admin-cuenta@example.test";
        mvc.perform(post("/api/usuarios/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Admin\",\"email\":\""+adminEmail+"\",\"contrasenia\":\"prueba123\"}"));
        MockHttpSession admin = login(adminEmail);
        for (String guia : new String[]{"", "A".repeat(9), "A".repeat(40), "AB1234-7890", "AB1234 7890", "ÁB12345678"}) {
            mvc.perform(patch("/api/pedidos/"+pedido.getId()+"/guia").session(admin).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"numeroGuia\":\""+guia+"\"}")).andExpect(status().isBadRequest());
        }
        assertEquals(Pedido.EstadoPedido.PAGADO, pedidos.findById(pedido.getId()).orElseThrow().getEstado());
        for (String guia : new String[]{"AB12345678", "a".repeat(39), "1234567890"}) {
            mvc.perform(patch("/api/pedidos/"+pedido.getId()+"/guia").session(admin).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"numeroGuia\":\""+guia+"\"}")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.numeroGuia").value(guia));
        }
    }

    @Test void checkoutUsaSoloDireccionesPropiasYConservaLaDireccionCompleta() throws Exception {
        String email = registrar(), otroEmail = registrar();
        MockHttpSession sesion = login(email), otra = login(otroEmail);
        String datos = "{\"calle\":\"Calle Reforma\",\"numeroExterior\":\"12\",\"numeroInterior\":\"B-2\",\"colonia\":\"Centro\",\"ciudad\":\"Oaxaca\",\"estado\":\"Oaxaca\",\"codigoPostal\":\"68000\",\"telefono\":\"9511234567\",\"referencias\":\"Casa azul\"}";
        for (String invalida : new String[]{datos.replace("9511234567", "95112345678"),
                datos.replace("9511234567", "95112A4567"), datos.replace("68000", "680000"),
                datos.replace("Calle Reforma", "  A  "), datos.replace("Oaxaca", "  ")}) {
            mvc.perform(post("/api/direcciones").session(sesion).contentType(MediaType.APPLICATION_JSON).content(invalida))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/direcciones").session(sesion).contentType(MediaType.APPLICATION_JSON).content(datos))
                .andExpect(status().isCreated());
        Long usuarioId = usuarios.buscarIdPorEmail(email).orElseThrow();
        Long direccionId = direcciones.findByUsuarioId(usuarioId).get(0).getId();
        String seleccion = "{\"direccionId\":"+direccionId+"}";
        mvc.perform(post("/api/compras/pendiente").session(otra).contentType(MediaType.APPLICATION_JSON).content(seleccion))
                .andExpect(status().isNotFound());
        Perfume perfume = new Perfume(); perfume.setNombre("Eros"); perfume.setMarca("Versace");
        perfume.setPrecio(100.0); perfume.setStock(3); perfume.setCategoria(Perfume.Categoria.HOMBRE);
        perfume.setConcentracion(Perfume.concentracionEnum.EDP); perfume.setMl(100);
        Long perfumeId = perfumes.save(perfume).getId();
        mvc.perform(post("/api/carrito/items/"+perfumeId).session(sesion).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cantidad\":1}")).andExpect(status().isOk());
        mvc.perform(post("/api/compras/pendiente").session(sesion).contentType(MediaType.APPLICATION_JSON).content(seleccion))
                .andExpect(status().isOk());
        assertEquals(1, direcciones.findByUsuarioId(usuarioId).size());
        Pedido pedido = pedidos.findByClienteEmailOrderByFechaCreacionDesc(email).get(0);
        for (String parte : new String[]{"Calle Reforma", "12", "B-2", "Centro", "Oaxaca", "68000", "Casa azul"})
            assertTrue(pedido.getDireccionEnvio().contains(parte));
        assertEquals("9511234567", pedido.getTelefono());
    }

}
