<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar el controlador de administración
require_once 'controladorAdmin.php';
//Crear instancia de la clase ControladorAdmin
$controlador = new ControladorAdmin();
//Obtener el contenido completo que se incorpora a <main> de Admin
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Mariana Patricia Miranda Martín" />
    <meta name="description" content="Documento de administración del proyecto LaVuelta2026" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="icon" href="../multimedia/favicon.ico" />
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />

    <!--Enlace script Javascript-->
    <script src="../js/menu.js" defer></script>
    <script src="../js/buscador.js" defer></script>
</head>

<body>
    <!-- contenido de admin.php  -->
    <header>
        <h1>
            <a href="../index.html" title="Página de inicio">LaVuelta2026</a>
        </h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página de inicio">Inicio</a>
            <a href="../ciclista.html" title="Información ciclista">Ciclista</a>
            <a href="../equipo.html" title="Información equipo">Equipo</a>
            <a href="../etapa.html" title="Información etapa">Etapa</a>
            <a href="../meteorologia.html" title="Información meteorológica">Meteorología</a>
            <a href="../clasificaciones.php" title="Información clasificación">Clasificaciones</a>
            <a href="../juegos.html" title="Juegos">Juegos</a>
            <a href="../ayuda.html" title="Ayuda">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda">
                <img src="../multimedia/buscador.png" alt="icono lupa" width="16" height="16" />
            </label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>

        <a href="admin.php" title="Acceso a la administración" aria-current="page">
            <img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" />
            Admin
        </a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li> <a href="../index.html">Inicio</a> </li>
            <li>>></li>
            <li> <a href="admin.php">Admin</a> </li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Mariana Patricia Miranda Martín</p>
        <address>
            <a href="mailto:uo307423@uniovi.es" title="Enviar correo a Mariana Patricia Miranda Martín">uo307423@uniovi.es</a>
        </address>
    </footer>
</body>
</html>
