<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión a la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT); /* Errores de mysqli como excepciones */
        $this->server   = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript; /* corregido: faltaba la barra tras __DIR__ */

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false || trim($contenido) === '') {
            throw new Exception("No se pudo leer el contenido de '$ruta' o está vacío.");
        }

        return $contenido;
    }

    /* Ejecuta un script con varias sentencias y consume todos los resultados (los errores saltan como excepción) */
    private function ejecutarScript(mysqli $conexion, string $sql): void
    {
        $conexion->multi_query($sql);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    /* Ejecuta una consulta preparada (SELECT) y devuelve todas las filas como array asociativo */
    private function consultar(mysqli $conexion, string $script, array $parametros = []): array
    {
        $stmt = $conexion->prepare($this->leerScriptSQL($script));
        try {
            $parametros === [] ? $stmt->execute() : $stmt->execute($parametros);
            return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        } finally {
            $stmt->close();
        }
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $this->leerScriptSQL("crearBD-Lavuelta2026.sql"));
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $this->leerScriptSQL("borrarBD-Lavuelta2026.sql"));
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Vacía el contenido de todas las tablas (mantiene la estructura) */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql"));
            return "Base de datos inicializada: todas las tablas están vacías.";
        } catch (Exception $e) {
            return "Error al inicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                /* Si el script falló a medias, las claves foráneas podrían haber quedado desactivadas */
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (Exception $e) {
                    /* conexión ya cerrada o inválida: nada más que hacer */
                }
                $conexion->close();
            }
        }
    }
    
    /* Carga las 21 etapas desde etapas.csv (cabecera + una etapa por línea, separador ';') */
    public function cargarCSV(): string
    {
        $conexion = null;
        $stmt = null;
        $fichero = null;
        try {
            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $fichero = fopen(__DIR__ . "/etapas.csv", "r");
            if ($fichero === false) {
                throw new Exception("No se pudo abrir etapas.csv.");
            }
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);
            $conexion->begin_transaction();

            fgetcsv($fichero, null, ";", "\"", ""); /* descarta la cabecera (con BOM) */
            $total = 0;
            while (($fila = fgetcsv($fichero, null, ";", "\"", "")) !== false) {
                if (count($fila) < 5 || trim((string) $fila[0]) === "") {
                    continue; /* línea en blanco */
                }
                $etapa    = (int) $fila[0];
                $fecha    = trim($fila[1]);
                $salida   = trim($fila[2]);
                $llegada  = trim($fila[3]);
                $km       = (float) $fila[4]; /* "173.3 km" -> 173.3 */
                $stmt->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $km);
                $stmt->execute();
                $total++;
            }
            $conexion->commit();
            return "Se han cargado $total etapas desde etapas.csv.";
        } catch (Exception $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error al cargar las etapas: " . $e->getMessage();
        } finally {
            if ($stmt !== null) {
                $stmt->close();
            }
            if (is_resource($fichero)) {
                fclose($fichero);
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga equipos y corredores desde js/lavuelta.json */
    public function cargarJSON(): string
    {
        $conexion = null;
        $stmtEquipo = null;
        $stmtCorredor = null;
        try {
            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $contenido = file_get_contents(__DIR__ . "/../js/lavuelta.json");
            if ($contenido === false) {
                throw new Exception("No se pudo leer lavuelta.json.");
            }
            $datos = json_decode(ltrim($contenido, "\xEF\xBB\xBF"), true, 512, JSON_THROW_ON_ERROR);

            $conexion = $this->conectarBaseDatos();
            $stmtEquipo = $conexion->prepare($sqlEquipo);
            $stmtCorredor = $conexion->prepare($sqlCorredor);
            $conexion->begin_transaction();

            $numEquipos = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $indice => $equipo) {
                $idEquipo = $indice + 1; /* el JSON no trae id: se asigna uno correlativo */
                $codigo = (string) $equipo["codigo_uci"];
                $nombreEquipo = (string) $equipo["nombre"];
                $stmtEquipo->bind_param("iss", $idEquipo, $codigo, $nombreEquipo);
                $stmtEquipo->execute();
                $numEquipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = trim($corredor["nombre"] . " " . $corredor["apellidos"]);
                    $nacionalidad = (string) $corredor["nacionalidad_codigo"];
                    $stmtCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $stmtCorredor->execute();
                    $numCorredores++;
                }
            }
            $conexion->commit();
            return "Se han cargado $numEquipos equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error al cargar equipos y corredores: " . $e->getMessage();
        } finally {
            if ($stmtEquipo !== null) {
                $stmtEquipo->close();
            }
            if ($stmtCorredor !== null) {
                $stmtCorredor->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos desde abandonos.xml (requiere etapas y corredores ya cargados) */
    public function cargarXML(): string
    {
        $conexion = null;
        $stmt = null;
        try {
            $sql = $this->leerScriptSQL("insertarAbandono.sql");
            $contenido = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($contenido === false) {
                throw new Exception("No se pudo leer abandonos.xml.");
            }
            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);
            $conexion->begin_transaction();

            $total = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $stmt->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $stmt->execute();
                    $total++;
                }
            }
            $conexion->commit();
            return "Se han cargado $total abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error al cargar los abandonos (¿están cargadas las etapas y los corredores?): " . $e->getMessage();
        } finally {
            if ($stmt !== null) {
                $stmt->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Obtiene los corredores clasificados en una etapa: etapa 21 desde etapa21.csv, el resto con el scraper */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $fichero = null;
            $lista = [];
            try {
                $fichero = fopen(__DIR__ . "/etapa21.csv", "r");
                if ($fichero === false) {
                    throw new Exception("No se pudo abrir etapa21.csv.");
                }
                fgetcsv($fichero, null, ";", "\"", ""); /* cabecera */
                while (($fila = fgetcsv($fichero, null, ";", "\"", "")) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    /* Orden de columnas = orden del constructor de Corredor */
                    $lista[] = new Corredor(...array_map("trim", array_slice($fila, 0, 8)));
                }
            } catch (Exception $e) {
                throw new Exception("Error al leer la etapa 21: " . $e->getMessage());
            } finally {
                if (is_resource($fichero)) {
                    fclose($fichero);
                }
            }
            return $lista;
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la indicada */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(600); /* el scraping de hasta 21 páginas puede tardar */
        $conexion = null;
        $stmt = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $this->ejecutarScript($conexion, $this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            /* Solo se insertan dorsales que existan en 'corredores' (clave foránea) */
            $validos = [];
            foreach ($this->consultarDorsales($conexion) as $dorsal) {
                $validos[$dorsal] = true;
            }
            if ($validos === []) {
                throw new Exception("No hay corredores en la base de datos. Carga antes el JSON y el CSV.");
            }

            $stmt = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));
            $conexion->begin_transaction();

            $total = 0;
            $sinDatos = [];
            for ($n = 1; $n <= $etapa; $n++) {
                $insertados = 0;
                $vistos = [];
                foreach ($this->descargarDatosEtapa($n) as $c) {
                    $dorsal = (int) $c->dorsal;
                    $tiempo = $this->tiempoEnSegundos($c->tiempo);
                    /* Se ignoran filas sin dorsal válido, repetidas o sin tiempo (abandonos, etapa sin datos) */
                    if ($dorsal === 0 || $tiempo === 0 || !isset($validos[$dorsal]) || isset($vistos[$dorsal])) {
                        continue;
                    }
                    $vistos[$dorsal] = true;
                    $posicion = (int) $c->puesto;
                    $bonificacion = $this->tiempoEnSegundos($c->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($c->penalizacion);
                    $stmt->bind_param("iiiiii", $n, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $stmt->execute();
                    $insertados++;
                }
                $total += $insertados;
                if ($insertados === 0) {
                    $sinDatos[] = $n;
                }
            }
            $conexion->commit();

            $mensaje = "Clasificaciones cargadas de las etapas 1 a $etapa ($total registros).";
            if ($sinDatos !== []) {
                $mensaje .= " Etapas sin datos publicados: " . implode(", ", $sinDatos) . ".";
            }
            return $mensaje;
        } catch (Exception $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error al obtener las clasificaciones: " . $e->getMessage();
        } finally {
            if ($stmt !== null) {
                $stmt->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Lista de dorsales existentes en la tabla corredores */
    private function consultarDorsales(mysqli $conexion): array
    {
        $dorsales = [];
        $resultado = $conexion->query("SELECT dorsal FROM corredores");
        foreach ($resultado->fetch_all(MYSQLI_NUM) as $fila) {
            $dorsales[] = (int) $fila[0];
        }
        $resultado->free();
        return $dorsales;
    }
    
    /* Abre una única conexión, detecta la última etapa cargada y devuelve todas las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $filas = $this->consultar($conexion, "consultarUltimaEtapa.sql");
            $ultima = (int) ($filas[0]["ultima"] ?? 0);

            if ($ultima === 0) {
                return ['etapaActual' => 0, 'infoEtapa' => '', 'etapa' => [], 'general' => [], 'equipos' => []];
            }

            return [
                'etapaActual' => $ultima,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $ultima),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $ultima),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $ultima),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $ultima)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error en la consulta a la base de datos: " . $e->getMessage());
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* "Salida > Llegada - dd/mm/aaaa" de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $filas = $this->consultar($conexion, "consultarInfoEtapa.sql", [$etapa]);
        if ($filas === []) {
            return "";
        }
        $fecha = (new DateTime($filas[0]["fecha"]))->format("d/m/Y");
        return $filas[0]["salida"] . " > " . $filas[0]["llegada"] . " - " . $fecha;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $resultado = [];
        foreach ($this->consultar($conexion, "consultarClasificacionEtapa.sql", [$etapa]) as $f) {
            $resultado[] = [
                'posicion'     => (int) $f["posicion"],
                'dorsal'       => (int) $f["dorsal"],
                'ciclista'     => $f["ciclista"],
                'nacionalidad' => $f["nacionalidad"],
                'equipo'       => $f["equipo"],
                'tiempo'       => $f["tiempo"]
            ];
        }
        return $resultado;
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa (con bonificaciones y penalizaciones) */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $resultado = [];
        $posicion = 1;
        foreach ($this->consultar($conexion, "consultarClasificacionGeneral.sql", [$hastaEtapa, $hastaEtapa]) as $f) {
            $resultado[] = [
                'posicion'     => $posicion++, /* la consulta ya viene ordenada por tiempo total */
                'dorsal'       => (int) $f["dorsal"],
                'ciclista'     => $f["ciclista"],
                'nacionalidad' => $f["nacionalidad"],
                'equipo'       => $f["equipo"],
                'tiempo'       => $f["tiempo_total"]
            ];
        }
        return $resultado;
    }

    /* Clasificación por equipos: suma de los 3 mejores tiempos de cada equipo en cada etapa */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $filas = $this->consultar($conexion, "consultarClasificacionEquipos.sql", [$hastaEtapa]);

        $contador = [];  /* "etapa-equipo" => nº de tiempos ya sumados */
        $equipos = [];   /* id_equipo => datos y total de segundos */
        foreach ($filas as $f) { /* ordenadas por etapa, equipo y tiempo ascendente */
            $clave = $f["etapa"] . "-" . $f["id_equipo"];
            $contador[$clave] = $contador[$clave] ?? 0;
            if ($contador[$clave] >= 3) {
                continue;
            }
            $contador[$clave]++;

            $id = (int) $f["id_equipo"];
            if (!isset($equipos[$id])) {
                $equipos[$id] = ['codigo_uci' => $f["codigo_uci"], 'equipo' => $f["equipo"], 'segundos' => 0];
            }
            $equipos[$id]['segundos'] += (int) $f["tiempo_segundos"];
        }

        usort($equipos, fn(array $a, array $b): int => $a['segundos'] <=> $b['segundos']);

        $resultado = [];
        foreach ($equipos as $i => $e) {
            $resultado[] = [
                'posicion'   => $i + 1,
                'codigo_uci' => $e['codigo_uci'],
                'equipo'     => $e['equipo'],
                'tiempo'     => sprintf("%02d:%02d:%02d", intdiv($e['segundos'], 3600), intdiv($e['segundos'] % 3600, 60), $e['segundos'] % 60)
            ];
        }
        return $resultado;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} 
