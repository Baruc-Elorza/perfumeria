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

    @OneToOne
    @JoinColumn(name = "cliente_id", unique = true, columnDefinition = "BIGINT") //un carrito corresponde a un solo cliente
    private Cliente cliente;

    @OneToOne
    @JoinColumn(name = "usuario_id", unique = true)
    private Usuario usuario;

    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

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
