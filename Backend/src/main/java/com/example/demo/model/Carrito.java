package com.example.demo.model;

import jakarta.persistence.*;


import java.util.ArrayList;
import java.util.List;

@Entity 
@Table(name = "carrito")
public class Carrito {
    @Id
    @Column(columnDefinition = "BIGINT")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @jakarta.validation.constraints.NotNull(message = "El carrito debe pertenecer a un cliente")
    @OneToOne
    @JoinColumn(name = "cliente_id", unique = true, columnDefinition = "BIGINT") //un carrito corresponde a un solo cliente
    private Cliente cliente;

    public Cliente getCliente() { return cliente; }
    public void setCliente(Cliente cliente) { this.cliente = cliente; }

    @Column(nullable = false)
    private double subtotal;

    @OneToMany(mappedBy = "carrito")
    private List<CarritoPerfume> perfumes = new ArrayList<>();

    public Carrito(){}

    public Carrito(double subtotal){
        this.subtotal=subtotal;
    }

    public Long getId(){return id;}
    
    public double getSubtotal(){return subtotal;}
    public void setSubtotal(double subtotal){this.subtotal=subtotal;}
}
