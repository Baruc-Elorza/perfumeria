package com.example.demo.service;

import com.example.demo.model.Direccion;
import com.example.demo.model.Usuario;
import com.example.demo.repository.DireccionRepository;
import com.example.demo.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
@Transactional
public class DireccionService {
    private final DireccionRepository direcciones;
    private final UsuarioRepository usuarios;

    public DireccionService(DireccionRepository direcciones, UsuarioRepository usuarios) {
        this.direcciones = direcciones;
        this.usuarios = usuarios;
    }
    private Usuario usuario(String email) {
        Usuario usuario = usuarios.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión."));
        if (!usuario.getActivo()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tu cuenta no está activa.");
        return usuario;
    }
    @Transactional(readOnly = true)
    public List<Direccion> listar(String email) {
        return direcciones.findByUsuarioId(usuario(email).getId());
    }
    @Transactional(readOnly = true)
    public List<Direccion> listarPorUsuario(Long id, String email) {
        if (!usuario(email).getId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo puedes consultar tus direcciones.");
        }
        return listar(email);
    }
    public Direccion crear(Direccion datos, String email) {
        if (datos.getId() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usa la opción de editar para actualizar una dirección.");
        }
        Direccion nueva = new Direccion();
        nueva.setUsuario(usuario(email));
        copiar(datos, nueva);
        return direcciones.save(nueva);
    }
    public Direccion actualizar(Long id, Direccion datos, String email) {
        Direccion propia = buscarPropia(id, email);
        copiar(datos, propia);
        return direcciones.save(propia);
    }
    public void eliminar(Long id, String email) {
        direcciones.delete(buscarPropia(id, email));
    }
    @Transactional(readOnly = true)
    public Direccion obtenerPropia(Long id, String email) { return buscarPropia(id, email); }

    private Direccion buscarPropia(Long id, String email) {
        return direcciones.findByIdAndUsuarioId(id, usuario(email).getId()).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "La dirección no existe en tu cuenta."));
    }
    public void validar(Direccion datos) {
        if (datos == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La dirección es obligatoria.");
        for (String valor : new String[]{datos.getCalle(), datos.getColonia(), datos.getCiudad(), datos.getEstado()}) {
            if (valor == null || valor.trim().length() < 3 || valor.trim().length() > 255)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Calle, colonia, ciudad y estado deben tener entre 3 y 255 caracteres.");
        }
        if (datos.getCodigoPostal() == null || !datos.getCodigoPostal().matches("[0-9]{5}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El código postal debe tener exactamente 5 dígitos.");
        if (datos.getTelefono() == null || !datos.getTelefono().matches("[0-9]{10}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El teléfono debe tener exactamente 10 dígitos.");
        for (String valor : new String[]{datos.getNumeroExterior(), datos.getNumeroInterior(), datos.getReferencias()}) {
            if (valor != null && valor.length() > 255)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Los campos opcionales admiten hasta 255 caracteres.");
        }
    }

    private void copiar(Direccion datos, Direccion destino) {
        validar(datos);
        if (datos.getTelefono() == null || datos.getTelefono().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El teléfono de contacto es obligatorio.");
        }
        destino.setCalle(datos.getCalle().trim());
        destino.setNumeroExterior(datos.getNumeroExterior());
        destino.setNumeroInterior(datos.getNumeroInterior());
        destino.setColonia(datos.getColonia().trim());
        destino.setCiudad(datos.getCiudad().trim());
        destino.setEstado(datos.getEstado().trim());
        destino.setCodigoPostal(datos.getCodigoPostal().trim());
        destino.setTelefono(datos.getTelefono());
        destino.setReferencias(datos.getReferencias());
        destino.setEsPrincipal(Boolean.TRUE.equals(datos.getEsPrincipal()));
    }
}
