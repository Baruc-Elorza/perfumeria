package com.example.demo.model;



import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

@Entity
@Table(name = "direcciones")
public class Direccion {

    @Id
    @Column(columnDefinition = "BIGINT")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne
    @JoinColumn(name = "usuario_id", nullable = false, columnDefinition = "BIGINT")
    private Usuario usuario;

    @NotBlank(message = "La calle es obligatoria")
    @Size(min = 3, max = 255, message = "El campo debe tener entre 3 y 255 caracteres")
    private String calle;

    @Size(max = 255, message = "El campo no debe superar 255 caracteres")
    private String numeroExterior;
    @Size(max = 255, message = "El campo no debe superar 255 caracteres")
    private String numeroInterior;

    @NotBlank(message = "La colonia es obligatoria")
    @Size(min = 3, max = 255, message = "El campo debe tener entre 3 y 255 caracteres")
    private String colonia;

    @NotBlank(message = "La ciudad es obligatoria")
    @Size(min = 3, max = 255, message = "El campo debe tener entre 3 y 255 caracteres")
    private String ciudad;

    @NotBlank(message = "El estado es obligatorio")
    @Size(min = 3, max = 255, message = "El campo debe tener entre 3 y 255 caracteres")
    private String estado;

    @NotBlank(message = "El código postal es obligatorio")
    @Size(max = 255, message = "El campo no debe superar 255 caracteres")
    @Pattern(regexp = "[0-9]{5}", message = "El código postal debe tener cinco dígitos")
    private String codigoPostal;

    @Size(max = 255, message = "El campo no debe superar 255 caracteres")
    private String referencias;

    @NotBlank(message = "El teléfono de contacto es obligatorio")
    @Column(length = 10)
    @Pattern(regexp = "[0-9]{10}", message = "El teléfono debe tener diez dígitos")
    private String telefono;

    private Boolean esPrincipal = false;

    // Getters y Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public String getCalle() { return calle; }
    public void setCalle(String calle) { this.calle = calle; }

    public String getNumeroExterior() { return numeroExterior; }
    public void setNumeroExterior(String numeroExterior) { this.numeroExterior = numeroExterior; }

    public String getNumeroInterior() { return numeroInterior; }
    public void setNumeroInterior(String numeroInterior) { this.numeroInterior = numeroInterior; }

    public String getColonia() { return colonia; }
    public void setColonia(String colonia) { this.colonia = colonia; }

    public String getCiudad() { return ciudad; }
    public void setCiudad(String ciudad) { this.ciudad = ciudad; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public String getCodigoPostal() { return codigoPostal; }
    public void setCodigoPostal(String codigoPostal) { this.codigoPostal = codigoPostal; }

    public String getTelefono() { return telefono; }
    public void setTelefono(String telefono) { this.telefono = telefono; }

    public String getReferencias() { return referencias; }
    public void setReferencias(String referencias) { this.referencias = referencias; }

    public Boolean getEsPrincipal() { return esPrincipal; }
    public void setEsPrincipal(Boolean esPrincipal) { this.esPrincipal = esPrincipal; }
}
