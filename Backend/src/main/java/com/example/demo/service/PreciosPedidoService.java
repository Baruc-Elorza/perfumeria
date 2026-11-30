package com.example.demo.service;

import com.example.demo.model.Pedido;
import com.example.demo.repository.PedidoRepository;
import com.example.demo.repository.PerfumeRepository;
import com.stripe.exception.StripeException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class PreciosPedidoService {
    private final PedidoRepository pedidos;
    private final PerfumeRepository perfumes;
    private final PagoService pagos;
    private final ControlPreciosService control;

    public PreciosPedidoService(PedidoRepository pedidos, PerfumeRepository perfumes, PagoService pagos, ControlPreciosService control) {
        this.pedidos = pedidos; this.perfumes = perfumes; this.pagos = pagos; this.control = control;
    }

    @Transactional(rollbackFor = StripeException.class)
    public void actualizarPorPerfume(Long perfumeId, Double precio) throws StripeException {
        control.bloquear();
        for (Long id : pedidos.pendientesConPerfume(perfumeId, Pedido.EstadoPedido.PENDIENTE)) {
            Pedido pedido = pedidos.bloquearPorId(id).orElse(null);
            if (pedido != null) recalcular(pedido, perfumeId, precio);
        }
    }

    @Transactional(rollbackFor = StripeException.class)
    public List<Pedido> historial(String email) throws StripeException {
        control.bloquear();
        var ids = pedidos.idsHistorial(email);
        var resultado = new ArrayList<Pedido>();
        for (Long id : ids) {
            Pedido pedido = pedidos.bloquearPorIdYClienteEmail(id, email).orElseThrow();
            recalcular(pedido);
            pedido.getProductos().size();
            resultado.add(pedido);
        }
        return resultado;
    }

    @Transactional(rollbackFor = StripeException.class)
    public Pedido detalle(Long id, String email) throws StripeException {
        control.bloquear();
        Pedido pedido = pedidos.bloquearPorIdYClienteEmail(id, email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el pedido en tu cuenta."));
        recalcular(pedido);
        pedido.getProductos().size();
        return pedido;
    }

    public boolean recalcular(Pedido pedido) throws StripeException { return recalcular(pedido, null, null); }

    private boolean recalcular(Pedido pedido, Long perfumeId, Double precio) throws StripeException {
        if (pedido.getEstado() != Pedido.EstadoPedido.PENDIENTE) return false;
        var precios = new ArrayList<BigDecimal>();
        boolean cambio = false;
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var item : pedido.getProductos()) {
            Double vigente = perfumeId != null && perfumeId.equals(item.getProductoId()) ? precio
                    : perfumes.findById(item.getProductoId()).map(p -> p.getPrecio()).orElse(null);
            BigDecimal nuevo = vigente == null ? item.getPrecioUnitario() : BigDecimal.valueOf(vigente).setScale(2, RoundingMode.HALF_UP);
            if (nuevo == null || nuevo.signum() <= 0 || item.getCantidad() == null || item.getCantidad() < 1) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "El pedido contiene productos con datos inválidos.");
            }
            precios.add(nuevo);
            cambio |= item.getPrecioUnitario() == null || nuevo.compareTo(item.getPrecioUnitario()) != 0;
            subtotal = subtotal.add(nuevo.multiply(BigDecimal.valueOf(item.getCantidad())));
        }
        if (!cambio) return false;
        if (pedido.getPaymentIntentId() != null) {
            var intent = pagos.obtenerPago(pedido.getPaymentIntentId());
            // Conservar lo que ya se cobró o se está procesando; no modificar un pago iniciado.
            if (List.of("succeeded", "processing", "requires_capture").contains(intent.getStatus())) return false;
            if (!"canceled".equals(intent.getStatus())) pagos.cancelarPago(intent.getId());
            pedido.renovarIntentoPago();
        }
        for (int i = 0; i < precios.size(); i++) pedido.getProductos().get(i).setPrecioUnitario(precios.get(i));
        pedido.setSubtotal(subtotal);
        BigDecimal envio = pedido.getCostoEnvio() == null ? BigDecimal.ZERO : pedido.getCostoEnvio();
        BigDecimal descuento = pedido.getDescuento() == null ? BigDecimal.ZERO : pedido.getDescuento();
        BigDecimal total = subtotal.add(envio).subtract(descuento);
        if (total.signum() <= 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "El total actualizado no es válido.");
        pedido.setTotal(total);
        return true;
    }
}
