package com.example.demo;

import com.example.demo.dto.CarritoRespuesta;
import com.example.demo.model.*;
import com.example.demo.notificaciones.NotificacionCompraRepository;
import com.example.demo.repository.*;
import com.example.demo.service.*;
import com.stripe.model.PaymentIntent;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.*;
import org.springframework.test.context.ActiveProfiles;
import java.math.BigDecimal;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

@ActiveProfiles("test")
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:precios_pedidos;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "notificaciones.compra.habilitadas=false", "stripe.public.key=", "stripe.secret.key="})
@Import(PreciosPedidoTests.Config.class)
class PreciosPedidoTests {
    @Autowired CompraService compras;
    @Autowired GestionPedidoService gestion;
    @Autowired PreciosPedidoService precios;
    @Autowired PerfumeService catalogo;
    @Autowired PerfumeRepository perfumes;
    @Autowired PedidoRepository pedidos;
    @Autowired UsuarioRepository usuarios;
    @Autowired NotificacionCompraRepository correos;
    @Autowired PagosPrueba pagos;
    private Long perfumeId;
    private final String email = "precios@example.test";

    @TestConfiguration
    static class Config { @Bean @Primary PagosPrueba pagosPrueba() { return new PagosPrueba(); } }
    static class PagosPrueba extends PagoService {
        Map<String, PaymentIntent> intents = new HashMap<>();
        int cancelados;
        boolean fallar;
        @Override public PaymentIntent crearPagoRevision(BigDecimal monto, String id, int revision) {
            String referencia = "pi_precio_" + id + "_v" + revision;
            return intents.computeIfAbsent(referencia, k -> {
                PaymentIntent intent = new PaymentIntent(); intent.setId(k); intent.setClientSecret("ficticio_" + k);
                intent.setAmount(monto.movePointRight(2).longValueExact()); intent.setCurrency("mxn"); intent.setLivemode(false);
                intent.setMetadata(Map.of("pedidoId", id)); intent.setStatus("requires_payment_method"); return intent;
            });
        }
        @Override public PaymentIntent obtenerPago(String id) { return intents.get(id); }
        @Override public void cancelarPago(String id) {
            if (fallar) throw new IllegalStateException("Fallo simulado de Stripe");
            cancelados++; intents.get(id).setStatus("canceled");
        }
    }
    @BeforeEach
    void preparar() {
        correos.deleteAll(); pedidos.deleteAll(); perfumes.deleteAll();
        pagos.intents.clear(); pagos.cancelados = 0; pagos.fallar = false;
        if (!usuarios.existsByEmail(email)) usuarios.save(new com.example.demo.model.Cliente("Cliente", email, "hash_prueba"));
        Perfume p = new Perfume(); p.setNombre("Eros"); p.setMarca("Versace"); p.setCategoria(Perfume.Categoria.HOMBRE); p.setMl(100); p.setConcentracion(Perfume.concentracionEnum.EDP); p.setPrecio(1500.0); p.setStock(3);
        perfumeId = perfumes.save(p).getId();
    }
    private Pedido pedido() {
        return compras.crearPedidoPendiente(email, "Calle 10", "Centro", "Oaxaca", "68000", "9511234567",
                new CarritoRespuesta(List.of(new CarritoRespuesta.Linea(perfumeId, "Eros", "Versace", "",
                        new BigDecimal("1500.00"), 3, 2)), new BigDecimal("3000.00")));
    }
    private void cambiar(double precio) {
        Perfume p = perfumes.findById(perfumeId).orElseThrow(); p.setPrecio(precio); catalogo.actualizar(perfumeId, p);
    }
    private void monto(BigDecimal esperado, BigDecimal actual) { assertEquals(0, esperado.compareTo(actual)); }

    @Test
    void recalculaElTotalConservandoEnvioYDescuento() throws Exception {
        Pedido p = pedido();
        p.setCostoEnvio(new BigDecimal("100.00")); p.setDescuento(new BigDecimal("50.00"));
        p.setTotal(new BigDecimal("3050.00")); pedidos.save(p);
        cambiar(2000);
        var actualizado = precios.detalle(p.getId(), email);
        monto(new BigDecimal("4000"), actualizado.getSubtotal());
        monto(new BigDecimal("100"), actualizado.getCostoEnvio());
        monto(new BigDecimal("50"), actualizado.getDescuento());
        monto(new BigDecimal("4050"), actualizado.getTotal());
        var pago = gestion.iniciarPago(p.getId(), email);
        assertEquals(405000L, pagos.obtenerPago(pago.paymentIntentId()).getAmount());
    }

    @Test
    void cambiarPrecioMientrasSeAbreElPagoNoDejaUnIntentoAntiguoActivo() throws Exception {
        Pedido p = pedido();
        try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var inicio = pool.submit(() -> gestion.iniciarPago(p.getId(), email));
            var cambio = pool.submit(() -> { cambiar(2000); return true; });
            var emitido = inicio.get(); assertTrue(cambio.get());
            var vigente = gestion.iniciarPago(p.getId(), email);
            assertEquals(400000L, pagos.obtenerPago(vigente.paymentIntentId()).getAmount());
            if (!emitido.paymentIntentId().equals(vigente.paymentIntentId())) {
                assertEquals("canceled", pagos.obtenerPago(emitido.paymentIntentId()).getStatus());
            }
        }
    }

    @Test
    void cambiarPrecioActualizaPendientesYSuTotalEnElHistorial() throws Exception {
        Pedido p = pedido(); cambiar(2000);
        Pedido actualizado = precios.detalle(p.getId(), email);
        monto(new BigDecimal("2000"), actualizado.getProductos().get(0).getPrecioUnitario());
        monto(new BigDecimal("4000"), actualizado.getSubtotal()); monto(new BigDecimal("4000"), actualizado.getTotal());
        monto(new BigDecimal("4000"), precios.historial(email).get(0).getTotal());
        var pago = gestion.iniciarPago(p.getId(), email);
        assertEquals(400000L, pagos.obtenerPago(pago.paymentIntentId()).getAmount());
        monto(new BigDecimal("4000"), pago.total());
    }
    @Test
    void invalidaUnPagoAbiertoYLoReemplazaConElPrecioVigente() throws Exception {
        Pedido p = pedido(); var anterior = gestion.iniciarPago(p.getId(), email);
        cambiar(2000);
        assertEquals("canceled", pagos.obtenerPago(anterior.paymentIntentId()).getStatus());
        assertNull(pedidos.findById(p.getId()).orElseThrow().getPaymentIntentId());
        var nuevo = gestion.iniciarPago(p.getId(), email);
        assertNotEquals(anterior.paymentIntentId(), nuevo.paymentIntentId());
        assertEquals(400000L, pagos.obtenerPago(nuevo.paymentIntentId()).getAmount());
        assertThrows(IllegalStateException.class, () -> compras.confirmarCompraYPago(p.getId(), anterior.paymentIntentId(), email));
        assertEquals(3, perfumes.findById(perfumeId).orElseThrow().getStock());
        pagos.obtenerPago(nuevo.paymentIntentId()).setStatus("succeeded");
        compras.confirmarCompraYPago(p.getId(), nuevo.paymentIntentId(), email);
        assertEquals(Pedido.EstadoPedido.PAGADO, pedidos.findById(p.getId()).orElseThrow().getEstado());
        assertEquals(1, perfumes.findById(perfumeId).orElseThrow().getStock());
        assertEquals(2, correos.count());
    }
    @Test
    void admiteBajadasYVolverAlPrecioOriginalSinReutilizarUnIntentoCancelado() throws Exception {
        Pedido p = pedido(); var inicial = gestion.iniciarPago(p.getId(), email);
        cambiar(1000); var rebajado = gestion.iniciarPago(p.getId(), email);
        assertEquals(200000L, pagos.obtenerPago(rebajado.paymentIntentId()).getAmount());
        cambiar(1500); var finalizado = gestion.iniciarPago(p.getId(), email);
        assertNotEquals(inicial.paymentIntentId(), finalizado.paymentIntentId());
        assertNotEquals(rebajado.paymentIntentId(), finalizado.paymentIntentId());
        assertEquals(300000L, pagos.obtenerPago(finalizado.paymentIntentId()).getAmount());
        assertEquals(2, pagos.cancelados);
    }
    @Test
    void noModificaLosPreciosHistoricosDeUnPedidoYaPagado() throws Exception {
        Pedido p = pedido(); var pago = gestion.iniciarPago(p.getId(), email);
        pagos.obtenerPago(pago.paymentIntentId()).setStatus("succeeded");
        compras.confirmarCompraYPago(p.getId(), pago.paymentIntentId(), email);
        cambiar(2000);
        Pedido historico = precios.detalle(p.getId(), email);
        monto(new BigDecimal("3000"), historico.getTotal());
        monto(new BigDecimal("1500"), historico.getProductos().get(0).getPrecioUnitario());
        assertEquals(0, pagos.cancelados);
    }
    @Test
    void respetaUnPagoQueStripeYaAproboAunqueFalteLaConfirmacionLocal() throws Exception {
        Pedido p = pedido(); var pago = gestion.iniciarPago(p.getId(), email);
        pagos.obtenerPago(pago.paymentIntentId()).setStatus("succeeded");
        cambiar(2000);
        var reconciliado = gestion.iniciarPago(p.getId(), email);
        assertTrue(reconciliado.pagoConfirmado());
        monto(new BigDecimal("3000"), reconciliado.total());
        assertEquals(0, pagos.cancelados);
    }
    @Test
    void corrigeUnaCotizacionAnteriorAlCargarElHistorial() throws Exception {
        Pedido p = pedido(); gestion.iniciarPago(p.getId(), email);
        Perfume perfume = perfumes.findById(perfumeId).orElseThrow(); perfume.setPrecio(1750.0); perfumes.save(perfume);
        var historial = precios.historial(email);
        monto(new BigDecimal("3500"), historial.get(0).getTotal());
        assertEquals(1, pagos.cancelados);
    }
    @Test
    void siFallaLaCancelacionNoGuardaUnPrecioQuePermitaPagarElAnterior() throws Exception {
        Pedido p = pedido(); gestion.iniciarPago(p.getId(), email); pagos.fallar = true;
        assertThrows(IllegalStateException.class, () -> cambiar(2000));
        assertEquals(1500.0, perfumes.findById(perfumeId).orElseThrow().getPrecio());
        monto(new BigDecimal("3000"), pedidos.findById(p.getId()).orElseThrow().getTotal());
    }
}
