<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar el controlador de clasificaciones
require_once 'php/controladorClasificaciones.php';
//Crear instancia de la clase ControladorClasificaciones
$controlador = new ControladorClasificaciones();
//Obtener el contenido completo que se incorpora a <main>
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Mariana Patricia Miranda Martín" />
    <meta name="description" content="Documento clasificaciones del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />

    <link rel="icon" type="image/x-icon" href="multimedia/favicon.ico" />

    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
   <!-- contenido de clasificaciones.html  -->
    <header>
        <h1>
            <a href="index.html" title="Página de inicio">LaVuelta2026</a>
        </h1> 
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="index.html" title="Página de inicio">Inicio</a>
            <a href="ciclista.html" title="Información ciclista">Ciclista</a>
            <a href="equipo.html" title="Información equipo">Equipo</a>
            <a href="etapa.html" title="Información etapa">Etapa</a>
            <a href="meteorologia.html" title="Información meteorológica">Meteorología</a>
            <a href="clasificaciones.php" title="Información clasificación" aria-current="page">Clasificaciones</a>
            <a href="juegos.html" title="Juegos">Juegos</a>
            <a href="ayuda.html" title="Ayuda">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda">
                <img src="multimedia/buscador.png" alt="icono lupa" width="16" height="16" />
            </label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        
        <a href="php/admin.php" title="Acceso a la administración">
            <img src="multimedia/admin.png" alt="icono admin" width="16" height="16" />
            Admin
        </a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li> <a href="index.html">Inicio</a> </li>  
            <li>>></li>
            <li> <a href="clasificaciones.php">Clasificaciones</a> </li>   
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