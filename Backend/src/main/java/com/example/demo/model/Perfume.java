package com.example.demo.model;



import jakarta.persistence.*;
import jakarta.validation.constraints.*; //Para validaciones de H.U.-02

@Entity
@Table(name = "perfume")
public class Perfume {

    @Id
    @Column(columnDefinition = "BIGINT")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El nombre es obligatorio") 
    @Column(nullable = false)
    private String nombre;

    @Column(length = 500)
    private String descripcion;

    @Column(nullable = false, length = 255)
    private String marca;

    public enum concentracionEnum{
        EDC,
        EDT,
        EDP,
        PARFUM
    }

    @Enumerated(EnumType.STRING)
    private concentracionEnum concentracion;

    public enum Categoria {
        HOMBRE,
        MUJER,
        UNISEX
    }

    @Enumerated(EnumType.STRING)
    @Column(length = 8)
    private Categoria categoria;

    @Column(length = 500)
    private String notasTop;
    
    @Column(length = 500)
    private String notasMiddle;

    @Column(length = 500)
    private String notasBase;

    @Column(length = 3)
    private Integer ml;

    @NotNull(message = "El precio es obligatorio") 
    @DecimalMin(value = "1.00", message = "El precio mínimo es $1.00 MXN")
    private Double precio;

    @NotNull(message = "El stock es obligatorio") 
    @Min(value = 0, message = "El stock debe ser mayor a 0") 
    private Integer stock;

    private String imagenUrl;

    public Perfume() {}

    public Perfume(String nombre, String marca, Integer ml, concentracionEnum concentracion, String notasTop, String notasMiddle,
        String notasBase, Double precio, Integer stock, String imagenUrl) {
        this.nombre = nombre;
        this.marca = marca;
        this.ml = ml;
        this.concentracion = concentracion;
        this.notasTop = notasTop;
        this.notasMiddle = notasMiddle;
        this.notasBase = notasBase;
        this.precio = precio;
        this.stock = stock;
        this.imagenUrl = imagenUrl;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; } // Util para Jackson/JPA

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public Integer getMl() { return ml; }
    public void setMl(Integer ml) { this.ml = ml; }

    public concentracionEnum getConcentracion() { return concentracion; }
    public void setConcentracion(concentracionEnum concentracion) { this.concentracion = concentracion; }

    public Categoria getCategoria() { return categoria; }
    public void setCategoria(Categoria categoria) { this.categoria = categoria; }

    public String getMarca() { return marca; }
    public void setMarca(String marca) { this.marca = marca; }

    public String getNotasTop() { return notasTop; }
    public void setNotasTop(String notasTop) { this.notasTop = notasTop; }

    public String getNotasMiddle() { return notasMiddle; }
    public void setNotasMiddle(String notasMiddle) { this.notasMiddle = notasMiddle; }

    public String getNotasBase() { return notasBase; }
    public void setNotasBase(String notasBase) { this.notasBase = notasBase; }

    public Double getPrecio() { return precio; }
    public void setPrecio(Double precio) { this.precio = precio; }

    public Integer getStock() { return stock; }
    public void setStock(Integer stock) { this.stock = stock; }

    public String getImagenUrl() { return imagenUrl; }
    public void setImagenUrl(String imagenUrl) { this.imagenUrl = imagenUrl; }
}
