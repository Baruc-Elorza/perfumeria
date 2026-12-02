package com.example.demo.controller;

import com.example.demo.model.Pedido;
import com.example.demo.repository.PedidoRepository;
import com.example.demo.model.Envio;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.sql.Date;
import java.time.LocalDate;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/pedidos")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
public class PedidoController {

    private final PedidoRepository pedidoRepository;
    private final com.example.demo.service.PreciosPedidoService precios;
    private final com.example.demo.service.GestionPedidoService gestionPedidos;

    public PedidoController(PedidoRepository pedidoRepository, com.example.demo.service.GestionPedidoService gestionPedidos, com.example.demo.service.PreciosPedidoService precios) {
        this.pedidoRepository = pedidoRepository;
        this.precios = precios;
        this.gestionPedidos = gestionPedidos;
    }

    @GetMapping
    public List<Pedido> obtenerHistorial(Authentication authentication) throws com.stripe.exception.StripeException {
        return precios.historial(authentication.getName());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Pedido> obtenerDetalle(
            @PathVariable Long id,
            Authentication authentication) throws com.stripe.exception.StripeException {
        return ResponseEntity.ok(precios.detalle(id, authentication.getName()));
    }
    
    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<?> cancelar(@PathVariable Long id, Authentication authentication)
            throws com.stripe.exception.StripeException {
        gestionPedidos.cancelar(id, authentication.getName());
        return ResponseEntity.ok(Map.of("id", id, "estado", "CANCELADO"));
    }

    @PatchMapping("/{id}/confirmar-entrega")
    public ResponseEntity<?> confirmarEntrega(
            @PathVariable Long id,
            Authentication authentication) {

        Pedido pedido = pedidoRepository
                .findByIdAndClienteEmail(id, authentication.getName())
                .orElse(null);

        if (pedido == null) {
            return ResponseEntity.notFound().build();
        }

        if (pedido.getEstado() != Pedido.EstadoPedido.ENVIADO) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                        "message",
                        "Solo puedes confirmar la recepción de un pedido enviado."
                ));
        }

        pedido.setEstado(Pedido.EstadoPedido.ENTREGADO);

        return ResponseEntity.ok(pedidoRepository.save(pedido));
    }

    @GetMapping("/admin")
    public List<Pedido> obtenerPedidosParaEnvio() {
        return pedidoRepository.findByOcultoAdminFalseAndEstadoInOrderByFechaCreacionDesc(List.of(
                Pedido.EstadoPedido.PAGADO,
                Pedido.EstadoPedido.ENVIADO, Pedido.EstadoPedido.ENTREGADO));
    }

    @DeleteMapping("/admin/{id}")
    public ResponseEntity<Void> eliminarDeAdministracion(@PathVariable Long id) {
        gestionPedidos.eliminarDeAdministracion(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/guia")
public ResponseEntity<?> guardarGuia(
        @PathVariable Long id,
        @Valid @RequestBody GuiaRequest request) {

    Pedido pedido = pedidoRepository.findById(id).orElse(null);

    if (pedido == null) {
        return ResponseEntity.notFound().build();
    }

    if (pedido.getEstado() != Pedido.EstadoPedido.PAGADO
            && pedido.getEstado() != Pedido.EstadoPedido.ENVIADO) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message",
                        "Solo se puede registrar una guía para pedidos pagados."));
    }

    // Obtener el envío existente o crear uno nuevo.
    Envio envio = pedido.getEnvio();

    if (envio == null) {
        envio = new Envio();
        pedido.setEnvio(envio);
    }

    // Guardar el número de guía.
    envio.setNumeroGuia(request.numeroGuia().trim());
if (envio.getFechaEnvio() == null) {
    envio.setFechaEnvio(Date.valueOf(LocalDate.now()));
}

    // Actualizar el estado del pedido.
    pedido.setEstado(Pedido.EstadoPedido.ENVIADO);

    // Guardar el pedido y su envío.
    return ResponseEntity.ok(pedidoRepository.save(pedido));
}

    public record GuiaRequest(@NotBlank @Size(min = 10, max = 39)
            @jakarta.validation.constraints.Pattern(regexp = "[A-Za-z0-9]{10,39}",
                    message = "La guía debe tener de 10 a 39 caracteres alfanuméricos, sin espacios ni símbolos.") String numeroGuia) {}
}
