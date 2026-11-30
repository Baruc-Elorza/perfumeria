package com.example.demo.controller;

import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpSession;
import com.example.demo.dto.CarritoRespuesta;
import com.example.demo.service.CarritoService;


@RestController 
@RequestMapping("/api/carrito")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")

public class CarritoController {
    private static final String CARRITO_ID = "carritoId";
    private final CarritoService carritoService;

    private final com.example.demo.service.CarritoCuentaService cuentas;
    public CarritoController(CarritoService carritoService, com.example.demo.service.CarritoCuentaService cuentas){
        this.cuentas = cuentas;
        this.carritoService = carritoService;
    }

    @GetMapping
    public CarritoRespuesta carrito(HttpSession session) {
        return carritoService.obtenerCarrito(resolverCarrito(session));
    }

    @PostMapping("/items/{perfumeId}")
    public CarritoRespuesta agregar(@PathVariable Long perfumeId, @RequestBody Cantidad body,
                                    HttpSession session) {
        synchronized (session) {
            Long id = resolverCarrito(session);
            if (id == null) {
                id = carritoService.crear();
                session.setAttribute(CARRITO_ID, id);
            }
            return carritoService.agregar(id, perfumeId, body.cantidad());
        }
    }

    @PatchMapping("/items/{perfumeId}")
    public CarritoRespuesta cambiarCantidad(@PathVariable Long perfumeId, @RequestBody Cantidad body,
                                            HttpSession session) {
        return carritoService.cambiarCantidad(resolverCarrito(session), perfumeId, body.cantidad());
    }

    @DeleteMapping("/items/{perfumeId}")
    public CarritoRespuesta eliminar(@PathVariable Long perfumeId, HttpSession session) {
        return carritoService.eliminar(resolverCarrito(session), perfumeId);
    }

    private Long resolverCarrito(HttpSession session) {
        var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()
                && !(auth instanceof org.springframework.security.authentication.AnonymousAuthenticationToken)) {
            Long id = cuentas.obtenerOCrear(auth.getName());
            session.setAttribute(CARRITO_ID, id);
            return id;
        }
        return (Long) session.getAttribute(CARRITO_ID);
    }
    public record Cantidad(Integer cantidad) {}
}
