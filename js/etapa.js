"use strict";


class Etapa {
    constructor() {
        this.xml = null;
        this.inputArchivo = document.getElementById("archivoXML");
    
        if (this.inputArchivo) {
            this.files = this.inputArchivo.files;

            this.inputArchivo.addEventListener("change", (evento) => {
                this.files = evento.target.files;
                this.cargarArchivo();
            });
        }
    }

    // Lee el archivo local con la API File (FileReader) y guarda su contenido en this.xml
    cargarArchivo() {
        const lista = this.files || (this.inputArchivo && this.inputArchivo.files);
        if (!lista || lista.length === 0) {
            return;
        }
        const lector = new FileReader();
        lector.onload = (evento) => {
            this.xml = evento.target.result;
            this.procesarXML();
        };
        lector.readAsText(lista[0]);
    }


    procesarXML() {
        // $.parseXML devuelve un documento XML consultable con jQuery
        this.datos = $($.parseXML(this.xml));
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        new CargadorKML().leerArchivoKML();
        this.limpiarSelector();
    }

    // --- utilidades ---
    texto(etiqueta) {
        return this.datos.find(etiqueta).first().text();
    }

    // "2026-08-26" -> "26/08/2026"
    formatearFecha(iso) {
        return iso.split("-").reverse().join("/");
    }

    // "PT3H47M2S" -> "3 h 47 min 2 s"
    formatearDuracion(iso) {
        const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso);
        const partes = [];
        if (m[1]) partes.push(m[1] + " h");
        if (m[2]) partes.push(m[2] + " min");
        if (m[3]) partes.push(m[3] + " s");
        return partes.length ? partes.join(" ") : "0 s";
    }

    // Elemento con latitud/longitud -> "lat, lon (alt m)"
    formatearCoordenadas(nodo) {
        return nodo.find("latitud").text() + ", " + nodo.find("longitud").text()
            + " (" + nodo.find("altitud").text() + " m)";
    }

    crearSeccion(titulo) {
        const seccion = $("<section>").append($("<h3>").text(titulo));
        $("main").append(seccion);
        return seccion;
    }

        // --- tareas ---
    actualizarTitulo() {
        $("main > h2").text("Etapa " + this.texto("numEtapa") + ": "
            + this.texto("ciudadComienzo") + " a " + this.texto("ciudadFinal")
            + " (" + this.formatearFecha(this.texto("fechaEtapa")) + ")");
    }

    generarInformacionGeneral() {
        const seccion = this.crearSeccion("Datos");
        const items = [
            "Longitud: " + this.texto("longitudEtapa") + " km",
            "Desnivel: " + this.texto("desnivelEtapa") + " m",
            "Coordenadas de la salida: " + this.formatearCoordenadas(this.datos.find("lugarSalida")),
            "Coordenadas de la meta: " + this.formatearCoordenadas(this.datos.find("lugarMeta")),
            "Tiempo del ganador: " + this.formatearDuracion(this.texto("tiempoGanador"))
        ];
        const lista = $("<ul>");
        items.forEach((i) => lista.append($("<li>").text(i)));
        seccion.append(lista);

        seccion.append($("<h4>").text("Referencias"));
        const refs = $("<ul>");
        this.datos.find("referencia").each(function () {
            const url = $(this).text().trim();
            refs.append($("<li>").append($("<a>").attr({ href: url, target: "_blank" })
                .text(new URL(url).hostname)));
        });
        seccion.append(refs);
    }

    // Lista ordenada a partir de un contenedor (tresPrimeros...)
    listaClasificacion(contenedor) {
        const lista = $("<ol>");
        this.datos.find(contenedor).children().each((_, nodo) => {
            const $n = $(nodo);
            let linea = $n.find("nombreCiclista, nombreEquipo").text();
            const dif = $n.find("diferenciaTiempoRespectoPrimero").text();
            if (dif) {
                linea += dif === "PT0M0S" ? " (mismo tiempo)" : " (+" + this.formatearDuracion(dif) + ")";
            }
            lista.append($("<li>").text(linea));
        });
        return lista;
    }

    generarClasificaciones() {
        const seccion = this.crearSeccion("Clasificaciones");
        [["Clasificación de la etapa", "tresPrimerosEtapa"],
         ["Clasificación general", "tresPrimerosGeneral"],
         ["Clasificación general por equipos", "tresPrimerosEquiposEtapa"]].forEach(([titulo, tag]) => {
            seccion.append($("<h4>").text(titulo));
            seccion.append(this.listaClasificacion(tag));
        });
    }

    generarMultimedia() {
        const seccion = this.crearSeccion("Multimedia");
        const num = this.texto("numEtapa");

        this.datos.find("fotos foto").each((i, f) => {
            seccion.append($("<img>").attr({
                src: $(f).text(),
                alt: "Fotografía " + (i + 1) + " de la etapa " + num
            }));
        });
        this.datos.find("videos video").each((_, v) => {
            const video = $("<video controls width='640' height='480'>");
            video.append($("<source>").attr({ src: $(v).text(), type: "video/mp4" }));
            video.append("Tu navegador no admite el elemento video.");
            seccion.append(video);
        });
        this.datos.find("podcasts podcast").each((_, p) => {
            const audio = $("<audio controls>");
            audio.append($("<source>").attr({ src: $(p).text(), type: "audio/mpeg" }));
            audio.append("Tu navegador no admite el elemento audio.");
            seccion.append(audio);
        });
    }

    generarAltimetria() {
        const seccion = this.crearSeccion("Altimetría");
        seccion.append($("<img>").attr({
            src: "xml/altimetria.svg",
            alt: "Gráfico de altimetría de la etapa " + this.texto("numEtapa"),
            width: 640,
            height: 320
        }));
    }

    limpiarSelector() {
        $("label[for='archivoXML']").remove();
        $("#archivoXML").remove();
    }
}

class CargadorKML {
    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.xml = null;
        this.puntos_kml = [];   // [[lat, lon], ...] en orden de recorrido
        this.salida = null;     // [lat, lon]
    }

    leerArchivoKML() {
        fetch(this.ruta_kml)
            .then((r) => r.text())
            .then((texto) => {
                this.xml = texto;
                this.procesarArchivoKML();
                this.insertarCapaKML();
            })
            .catch(() => $("main").append($("<p>").text("No se ha podido leer el archivo KML.")));
    }

    // KML guarda lon,lat,alt; Leaflet usa [lat, lon]
    procesarArchivoKML() {
        const kml = $($.parseXML(this.xml));
        const aPunto = (cadena) => {
            const [lon, lat] = cadena.trim().split(",").map(Number);
            return [lat, lon];
        };
        // Punto de salida: Placemark cuyo nombre es "Salida"
        kml.find("Placemark").each((_, p) => {
            if ($(p).children("name").text() === "Salida") {
                this.salida = aPunto($(p).find("Point coordinates").text());
            }
        });
        // Recorrido: salida + coordenadas de la LineString + meta
        const meta = kml.find("Placemark").filter((_, p) => $(p).children("name").text() === "Meta");
        const linea = kml.find("LineString coordinates").text().trim().split(/\s+/).map(aPunto);
        this.puntos_kml = [this.salida, ...linea, aPunto(meta.find("coordinates").text())];
    }

    insertarCapaKML() {
        const seccion = $("<section>").append($("<h3>").text("Mapa dinámico"));
        const contenedor = $("<div>");
        seccion.append(contenedor);
        $("main").append(seccion);

        const mapa = L.map(contenedor[0]).setView(this.salida, 10);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap contributors"
        }).addTo(mapa);

        L.marker(this.salida).addTo(mapa).bindPopup("Salida de la etapa");
        const ruta = L.polyline(this.puntos_kml, { color: "red" }).addTo(mapa);
        mapa.fitBounds(ruta.getBounds()); // zoom para ver todo el recorrido
    }
}

new Etapa();