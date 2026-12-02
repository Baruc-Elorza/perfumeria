package com.example.demo.repository;

import com.example.demo.model.Pedido;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Collection;


@Repository
public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    @org.springframework.data.jpa.repository.Query("select distinct p.id from Pedido p join p.productos i where p.estado = :estado and i.productoId = :perfumeId order by p.id")
    List<Long> pendientesConPerfume(@org.springframework.data.repository.query.Param("perfumeId") Long perfumeId,
            @org.springframework.data.repository.query.Param("estado") Pedido.EstadoPedido estado);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select p from Pedido p where p.id = :id")
    Optional<Pedido> bloquearPorId(@org.springframework.data.repository.query.Param("id") Long id);

    @org.springframework.data.jpa.repository.Query("select p.id from Pedido p where p.cliente.email = :email order by p.fechaCreacion desc, p.id desc")
    List<Long> idsHistorial(@org.springframework.data.repository.query.Param("email") String email);

    @org.springframework.data.jpa.repository.Query("select p from Pedido p where p.cliente.email = :email order by p.fechaCreacion desc")
    List<Pedido> findByClienteEmailOrderByFechaCreacionDesc(@org.springframework.data.repository.query.Param("email") String clienteEmail);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select p from Pedido p where p.id = :id and p.cliente.email = :email")
    Optional<Pedido> bloquearPorIdYClienteEmail(@org.springframework.data.repository.query.Param("id") Long id,
            @org.springframework.data.repository.query.Param("email") String email);

    @org.springframework.data.jpa.repository.Query("select p from Pedido p where p.id = :id and p.cliente.email = :email")
    Optional<Pedido> findByIdAndClienteEmail(@org.springframework.data.repository.query.Param("id") Long id,
            @org.springframework.data.repository.query.Param("email") String clienteEmail);

    List<Pedido> findByOcultoAdminFalseAndEstadoInOrderByFechaCreacionDesc(Collection<Pedido.EstadoPedido> estados);

    List<Pedido> findByEstadoInOrderByFechaCreacionDesc(Collection<Pedido.EstadoPedido> estados);
}
