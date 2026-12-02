package com.example.demo;

import com.example.demo.model.Perfume;
import com.example.demo.repository.PerfumeRepository;
import com.example.demo.service.PerfumeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@ActiveProfiles("test")
@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:perfume_validacion;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "notificaciones.compra.habilitadas=false"})
class PerfumeValidacionTests {
    @Autowired PerfumeService servicio;
    @Autowired PerfumeRepository perfumes;
    Perfume valido() {
        Perfume p = new Perfume(); p.setNombre("Eros"); p.setMarca("Versace"); p.setPrecio(1500.0);
        p.setStock(0); p.setMl(100); p.setConcentracion(Perfume.concentracionEnum.EDP);
        p.setCategoria(Perfume.Categoria.HOMBRE); return p;
    }
    @Test
    void exigeLosTresCamposAlCrearYEditarSinModificarElOriginal() {
        Perfume original = servicio.guardar(valido());
        for (int campo = 0; campo < 4; campo++) {
            Perfume datos = valido();
            switch (campo) {
                case 0 -> datos.setMl(null);
                case 1 -> datos.setMl(0);
                case 2 -> datos.setConcentracion(null);
                case 3 -> datos.setCategoria(null);
            }
            long cantidad = perfumes.count();
            assertEquals(400, assertThrows(ResponseStatusException.class, () -> servicio.guardar(datos)).getStatusCode().value());
            assertEquals(400, assertThrows(ResponseStatusException.class, () -> servicio.actualizar(original.getId(), datos)).getStatusCode().value());
            assertEquals(cantidad, perfumes.count());
            assertEquals(100, perfumes.findById(original.getId()).orElseThrow().getMl());
        }
        Perfume datos = valido(); datos.setConcentracion(Perfume.concentracionEnum.PARFUM); datos.setMl(50);
        Perfume actualizado = servicio.actualizar(original.getId(), datos);
        assertEquals(50, actualizado.getMl());
        assertEquals(Perfume.concentracionEnum.PARFUM, actualizado.getConcentracion());
        assertEquals(0, actualizado.getStock());
    }
}
