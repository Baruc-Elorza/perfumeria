package com.example.demo.notificaciones;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.math.BigDecimal;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

@ActiveProfiles("test")
@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:numero_correo;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "notificaciones.compra.habilitadas=false"})
class NumeroPedidoCorreoTests {
    @Autowired NotificacionCompraService servicio;
    @Autowired NotificacionCompraRepository correos;
    @Test @Transactional
    void soloCorreoAdministrativoIncluyeNumeroPedido() {
        servicio.registrar(new CompraParaNotificar(987654321L, "pi_prueba", CompraParaNotificar.EstadoPago.EXITOSO,
                Instant.now(), "Cliente", "cliente@example.test", "Destinatario", "Oaxaca", "9511234567",
                List.of(new CompraParaNotificar.Producto(1L, "Eros", "Versace", 1, BigDecimal.TEN)),
                BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.TEN, "MXN"));
        var registros = correos.findAllByPedidoId(987654321L);
        var comprador = registros.stream().filter(c -> c.tipo.equals("COMPRADOR")).findFirst().orElseThrow();
        var admin = registros.stream().filter(c -> c.tipo.equals("ADMIN")).findFirst().orElseThrow();
        assertFalse(comprador.asunto.contains("987654321")); assertFalse(comprador.cuerpo.contains("987654321"));
        assertTrue(admin.asunto.contains("987654321")); assertTrue(admin.cuerpo.contains("987654321"));
        assertTrue(comprador.cuerpo.contains("Eros"));
    }
}
