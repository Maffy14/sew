"use strict";

class Carrusel {
    constructor(busqueda) {
        // término de búsqueda (etiquetas separadas por comas) para la API de Flickr
        this.busqueda = busqueda;
        // número de foto actual que se visualiza en el carrusel
        this.actual = 0;
        // índice de la última foto (el carrusel tiene 5 fotos: 0..4)
        this.maximo = 4;
        this.fotografias = [];
        this.url = "https://www.flickr.com/services/feeds/photos_public.gne";
    }

    // Llamada AJAX con jQuery al feed público de Flickr (JSON vía JSONP, sin api key)
    getFotografias() {
        $.ajax({
            url: this.url,
            dataType: "jsonp",
            jsonp: "jsoncallback",
            data: { tags: this.busqueda, tagmode: "any", format: "json" },
            success: (datos) => {
                this.procesarJSONFotografias(datos);
                this.mostrarFotografias();
            },
            error: () => {
                $("main").append($("<p>").text("No se han podido obtener las fotografías de Flickr."));
            }
        });
    }

    // Extrae título y URL de 5 fotos distintas; el sufijo _z da 640px en el lado mayor
    procesarJSONFotografias(datos) {
        this.fotografias = datos.items.slice(0, this.maximo + 1).map((item) => ({
            titulo: item.title || "Fotografía de La Vuelta",
            url: item.media.m.replace("_m.", "_z.")
        }));
    }

    // Crea <article><h2/><img/></article> con la primera foto y arranca el temporizador
    mostrarFotografias() {
        if (this.fotografias.length === 0) {
            return;
        }
        const articulo = $("<article>");
        articulo.append($("<h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<img>").attr({
            src: this.fotografias[0].url,
            alt: this.fotografias[0].titulo
        }));
        $("main > h2").after(articulo);

        // bind para no perder el contexto (this) dentro del temporizador
        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual = this.actual < this.maximo ? this.actual + 1 : 0;
        const foto = this.fotografias[this.actual];
        $("article h2 + img").attr({ src: foto.url, alt: foto.titulo });
    }
}

const carrusel = new Carrusel("lavuelta,vuelta2026,vueltaaespaña");
carrusel.getFotografias();
