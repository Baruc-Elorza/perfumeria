package com.example.demo.repository;

import java.util.Optional;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.demo.model.Usuario;

@Repository 
public interface UsuarioRepository extends JpaRepository<Usuario, Long>{
    // Bloquear la fila base evita combinar FOR UPDATE con las relaciones de la subclase Cliente.
    @org.springframework.data.jpa.repository.Query(value = "select id from usuario where id = :id for update", nativeQuery = true)
    Optional<Long> bloquearId(@org.springframework.data.repository.query.Param("id") Long id);

    @org.springframework.transaction.annotation.Transactional
    default Optional<Usuario> bloquearPorId(Long id) {
        return bloquearId(id).flatMap(this::findById);
    }
    @org.springframework.data.jpa.repository.Query("select u.id from Usuario u where u.email = :email")
    Optional<Long> buscarIdPorEmail(@org.springframework.data.repository.query.Param("email") String email);
    Optional<Usuario> findByEmail(String email); 
    boolean existsByEmail(String email);
}
