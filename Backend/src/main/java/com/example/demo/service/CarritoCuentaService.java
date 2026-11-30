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
    public CarritoCuentaService(CarritoRepository carritos, UsuarioRepository usuarios) {
        this.carritos = carritos;
        this.usuarios = usuarios;
    }
    @Transactional
    public Long obtenerOCrear(String email) {
        Long usuarioId = usuarios.buscarIdPorEmail(email).orElseThrow();
        var usuario = usuarios.bloquearPorId(usuarioId).orElseThrow();
        return carritos.findByUsuarioId(usuarioId).orElseGet(() -> {
            Carrito carrito = new Carrito(0);
            carrito.setUsuario(usuario);
            return carritos.save(carrito);
        }).getId();
    }
}
