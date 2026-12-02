package com.example.demo.service;

import com.example.demo.model.Pedido;
import java.util.List;
import com.example.demo.repository.PedidoRepository;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class GestionPedidoService {
    @Transactional
    public void eliminarDeAdministracion(Long id) {
        Pedido pedido = pedidos.bloquearPorId(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "El pedido no existe."));
        pedido.ocultarParaAdmin();
    }

    private final PedidoRepository pedidos;
    private final PagoService pagos;
    private final CompraService compras;
    private final PreciosPedidoService precios;
    private final ControlPreciosService controlPrecios;

    public GestionPedidoService(PedidoRepository pedidos, PagoService pagos, CompraService compras, PreciosPedidoService precios, ControlPreciosService controlPrecios) {
        this.pedidos = pedidos;
        this.pagos = pagos;
        this.compras = compras;
        this.precios = precios;
        this.controlPrecios = controlPrecios;
    }

    private Pedido pendiente(Long id, String email) {
        Pedido pedido = pedidos.bloquearPorIdYClienteEmail(id, email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el pedido en tu cuenta."));
        if (pedido.getEstado() != Pedido.EstadoPedido.PENDIENTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El pedido ya no está pendiente de pago.");
        }
        return pedido;
    }

    @Transactional(rollbackFor = StripeException.class)
    public InicioPago iniciarPago(Long id, String email) throws StripeException {
        controlPrecios.bloquear();
        Pedido pedido = pendiente(id, email);
        precios.recalcular(pedido);
        PaymentIntent intent;
        if (pedido.getPaymentIntentId() == null) {
            compras.validarExistencias(pedido);
            intent = pagos.crearPagoRevision(pedido.getTotal(), id.toString(), pedido.getRevisionPago());
            pedido.setPaymentIntentId(intent.getId());
        } else {
            intent = pagos.obtenerPago(pedido.getPaymentIntentId());
            if (!"succeeded".equals(intent.getStatus()) && !"canceled".equals(intent.getStatus())) {
                compras.validarExistencias(pedido);
            }
        }
        if ("canceled".equals(intent.getStatus())) {
            pedido.renovarIntentoPago();
            compras.validarExistencias(pedido);
            intent = pagos.crearPagoRevision(pedido.getTotal(), id.toString(), pedido.getRevisionPago());
            pedido.setPaymentIntentId(intent.getId());
        }
        boolean confirmado = "succeeded".equals(intent.getStatus());
        if (confirmado) compras.confirmarCompraYPago(id, intent.getId(), email);
        return new InicioPago(confirmado ? null : intent.getClientSecret(), intent.getId(), confirmado, pedido.getSubtotal(), pedido.getTotal(), List.copyOf(pedido.getProductos()));
    }

    @Transactional(rollbackFor = StripeException.class)
    public void cancelar(Long id, String email) throws StripeException {
        Pedido pedido = pendiente(id, email);
        if (pedido.getPaymentIntentId() != null) {
            PaymentIntent intent = pagos.obtenerPago(pedido.getPaymentIntentId());
            if ("succeeded".equals(intent.getStatus()) || "processing".equals(intent.getStatus())
                    || "requires_capture".equals(intent.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "El pago ya fue aprobado o está en proceso. Revisa su estado antes de cancelar.");
            }
            if (!"canceled".equals(intent.getStatus())) pagos.cancelarPago(intent.getId());
        }
        pedido.setEstado(Pedido.EstadoPedido.CANCELADO);
    }

    public record InicioPago(String clientSecret, String paymentIntentId, boolean pagoConfirmado,
            java.math.BigDecimal subtotal, java.math.BigDecimal total, List<Pedido.ItemProducto> productos) {}
}
