package com.example.demo.service;

import com.example.demo.repository.ControlPreciosRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ControlPreciosService {
    private final ControlPreciosRepository control;
    public ControlPreciosService(ControlPreciosRepository control) { this.control = control; }

    // El bloqueo se libera al terminar la transacción exterior, nunca antes de guardar el intento de pago.
    @Transactional(propagation = Propagation.MANDATORY)
    public void bloquear() {
        if (control.bloquear().isEmpty()) throw new IllegalStateException("El control de precios todavía no está listo.");
    }
    @Configuration
    static class Inicio {
        @Bean ApplicationRunner inicializarControlPrecios(ControlPreciosRepository repositorio) {
            return args -> repositorio.inicializar();
        }
    }
}
