package com.example.demo.migracion;

import com.example.demo.service.UsuarioDetailsService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.util.ArrayList;
import java.util.List;

/** Transición de la relación anterior usuario_id a la relación exclusiva cliente_id. */
@Component
public class CarritosClienteMigracion implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    private final DataSource dataSource;
    private final UsuarioDetailsService roles;

    public CarritosClienteMigracion(JdbcTemplate jdbc, DataSource dataSource, UsuarioDetailsService roles) {
        this.jdbc = jdbc;
        this.dataSource = dataSource;
        this.roles = roles;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        String tabla = null;
        String esquema = null;
        boolean legado = false;
        boolean mysql;
        List<String> claves = new ArrayList<>();
        try (var conexion = dataSource.getConnection()) {
            var meta = conexion.getMetaData();
            mysql = meta.getDatabaseProductName().equalsIgnoreCase("MySQL");
            try (var tablas = meta.getTables(conexion.getCatalog(), null, "%", new String[]{"TABLE"})) {
                while (tablas.next()) {
                    if ("carrito".equalsIgnoreCase(tablas.getString("TABLE_NAME"))) {
                        tabla = tablas.getString("TABLE_NAME");
                        esquema = tablas.getString("TABLE_SCHEM");
                        break;
                    }
                }
            }
            if (tabla == null) return;
            try (var columnas = meta.getColumns(conexion.getCatalog(), esquema, tabla, "%")) {
                while (columnas.next()) {
                    if ("usuario_id".equalsIgnoreCase(columnas.getString("COLUMN_NAME"))) legado = true;
                }
            }
            if (legado) {
                try (var fks = meta.getImportedKeys(conexion.getCatalog(), esquema, tabla)) {
                    while (fks.next()) {
                        if ("usuario_id".equalsIgnoreCase(fks.getString("FKCOLUMN_NAME")))
                            claves.add(fks.getString("FK_NAME"));
                    }
                }
            }
        }
        // Antes de modificar datos, rechazar situaciones ambiguas sin borrar carritos.
        if (legado) {
            Integer huerfanos = jdbc.queryForObject("select count(*) from carrito where cliente_id is null and usuario_id is null", Integer.class);
            if (huerfanos != null && huerfanos > 0)
                throw new IllegalStateException("Existen carritos antiguos sin propietario. Deben revisarse antes de migrar; no se borraron.");
            var propietarios = jdbc.queryForList("select u.email from carrito c join usuario u on u.id=c.usuario_id", String.class);
            if (propietarios.stream().anyMatch(roles::esAdministrador))
                throw new IllegalStateException("Existe un carrito antiguo de administrador. Debe revisarse antes de migrar; no se borró.");
            Integer conflictos = jdbc.queryForObject("select count(*) from carrito where cliente_id is not null and usuario_id is not null and cliente_id <> usuario_id", Integer.class);
            if (conflictos != null && conflictos > 0)
                throw new IllegalStateException("Existen carritos con propietarios contradictorios; no se modificaron.");
        }
        // Las cuentas compradoras anteriores solo tenían fila en usuario (herencia JOINED).
        jdbc.query("select id, email from usuario", rs -> {
            long id = rs.getLong("id");
            if (!roles.esAdministrador(rs.getString("email"))) {
                jdbc.update("insert into cliente (usuario_id) select ? where not exists (select 1 from cliente where usuario_id=?)", id, id);
            }
        });
        if (!legado) return;
        jdbc.update("update carrito set cliente_id=usuario_id where cliente_id is null and usuario_id is not null");
        // Hibernate update no elimina columnas obsoletas: retirar explícitamente solo la relación reemplazada.
        String comilla = mysql ? "`" : "\"";
        for (String clave : claves) {
            String identificador = comilla + clave.replace(comilla, comilla + comilla) + comilla;
            jdbc.execute("alter table carrito drop " + (mysql ? "foreign key " : "constraint ") + identificador);
        }
        jdbc.execute("alter table carrito drop column usuario_id");
        jdbc.execute(mysql ? "alter table carrito modify cliente_id bigint not null"
                : "alter table carrito alter column cliente_id set not null");
    }
}
