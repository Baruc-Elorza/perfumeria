package com.example.demo.service;
import com.example.demo.model.Carrito;
import com.example.demo.repository.CarritoRepository;
import com.example.demo.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service
public class CarritoCuentaService {
    private final CarritoRepository carritos;
    private final UsuarioRepository usuarios;
    private final com.example.demo.repository.ClienteRepository clientes;
    private final UsuarioDetailsService roles;
    public CarritoCuentaService(CarritoRepository carritos, UsuarioRepository usuarios,
                               com.example.demo.repository.ClienteRepository clientes, UsuarioDetailsService roles) {
        this.carritos = carritos;
        this.usuarios = usuarios;
        this.clientes = clientes;
        this.roles = roles;
    }
    @Transactional
    public Long obtenerOCrear(String email) {
        if (roles.esAdministrador(email)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "El administrador no puede tener carrito.");
        }
        Long usuarioId = usuarios.buscarIdPorEmail(email).orElseThrow();
        usuarios.bloquearPorId(usuarioId).orElseThrow();
        var cliente = clientes.findById(usuarioId).orElseThrow(() ->
                new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN, "La cuenta no corresponde a un cliente."));
        return carritos.findByClienteId(usuarioId).orElseGet(() -> {
            Carrito carrito = new Carrito(0);
            carrito.setCliente(cliente);
            return carritos.save(carrito);
        }).getId();
    }
}
