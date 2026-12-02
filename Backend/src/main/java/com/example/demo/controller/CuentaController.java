package com.example.demo.controller;

import com.example.demo.service.CuentaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/cuenta")
public class CuentaController {
    private final CuentaService cuentas;
    public CuentaController(CuentaService cuentas) { this.cuentas = cuentas; }
    public record DatosCuenta(@NotBlank @Size(max = 255) String nombre,
                              @NotBlank @Email @Size(max = 254) String email) {
        public DatosCuenta {
            nombre = nombre == null ? null : nombre.trim();
            email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        }
    }
    @PutMapping
    public Map<String, String> actualizar(@Valid @RequestBody DatosCuenta datos,
                                          Authentication auth, HttpServletRequest request) {
        try { cuentas.actualizar(auth.getName(), datos.nombre(), datos.email()); }
        catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.CONFLICT, "Ese correo ya está registrado en otra cuenta.");
        }
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return Map.of("mensaje", "Cuenta actualizada. Inicia sesión nuevamente con tu correo actualizado.");
    }
}
