package com.example.demo.model;

import jakarta.persistence.*;

/** Fila de coordinación para publicar precios y emitir cotizaciones de pago. */
@Entity
@Table(name = "control_precios")
public class ControlPrecios {
    @Id
    private Long id;
    protected ControlPrecios() {}
}
