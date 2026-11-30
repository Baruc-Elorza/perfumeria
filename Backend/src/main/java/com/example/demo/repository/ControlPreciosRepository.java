package com.example.demo.repository;

import com.example.demo.model.ControlPrecios;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

public interface ControlPreciosRepository extends JpaRepository<ControlPrecios, Long> {
    @Modifying @Transactional
    @Query(value = "insert ignore into control_precios (id) values (1)", nativeQuery = true)
    void inicializar();
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ControlPrecios c where c.id = 1")
    Optional<ControlPrecios> bloquear();
}
