package com.example.demo.service;

import com.example.demo.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CuentaService {
    private final UsuarioRepository usuarios;
    private final UsuarioDetailsService roles;
    public CuentaService(UsuarioRepository usuarios, UsuarioDetailsService roles) {
        this.usuarios = usuarios; this.roles = roles;
    }
    @Transactional
    public void actualizar(String emailActual, String nombre, String emailNuevo) {
        Long id = usuarios.buscarIdPorEmail(emailActual).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "La cuenta ya no está disponible."));
        var usuario = usuarios.bloquearPorId(id).orElseThrow();
        if (!usuario.getActivo()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "La cuenta está bloqueada.");
        if (roles.esAdministrador(emailActual) != roles.esAdministrador(emailNuevo))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cambio de correo no puede modificar el rol de la cuenta. Contacta al administrador.");
        if (usuarios.findByEmail(emailNuevo).filter(otra -> !otra.getId().equals(id)).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese correo ya está registrado en otra cuenta.");
        usuario.setNombre(nombre);
        usuario.setEmail(emailNuevo);
        usuario.revocarSesiones();
        usuarios.saveAndFlush(usuario);
    }
}
