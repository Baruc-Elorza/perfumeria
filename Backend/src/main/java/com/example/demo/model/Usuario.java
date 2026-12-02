package com.example.demo.model;



import jakarta.persistence.*;
import jakarta.validation.constraints.*;

@Entity
@Table(name="usuario")
@Inheritance(strategy = InheritanceType.JOINED)
public class Usuario {
    @Id
    @Column(columnDefinition = "BIGINT")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El nombre es obligatorio") 
    @Column(nullable = false)
    private String nombre;

    @NotBlank(message = "El correo es obligatorio")
    @Column(nullable = false, unique = true)
    private String email;

    @NotBlank(message = "La contraseña es obligtoria")
    private String contrasenia;

    private boolean activo;

    @Column(nullable = false, columnDefinition = "bigint default 0")
    private long versionSesion;

    public long getVersionSesion() { return versionSesion; }
    public void revocarSesiones() { versionSesion++; }

    public Usuario(){}

    public Usuario(String nombre, String email, String contrasenia){
        this.nombre = nombre;
        this.email = email;
        this.contrasenia = contrasenia;
        this.activo = true;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getContrasenia() { return contrasenia; }
    public void setContrasenia(String contrasenia) { this.contrasenia = contrasenia; }

    public boolean getActivo(){ return activo;}
    public void setActivo(boolean activo){this.activo=activo;}
}
