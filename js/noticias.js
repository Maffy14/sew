"use strict";

class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.apiToken = "4hH3Qgy1rJa3YBrqBp3HhQUOzamoLc2NrejRECgF";
        this.url = "https://api.thenewsapi.com/v1/news/all";
    }

    // Devuelve una Promise con el JSON de la respuesta
    buscar() {
        const parametros = new URLSearchParams({
            api_token: this.apiToken,
            search: this.busqueda,
            language: "es",
            limit: 5
        });
        return fetch(this.url + "?" + parametros.toString())
            .then((respuesta) => {
                if (!respuesta.ok) {
                    throw new Error("Error HTTP " + respuesta.status);
                }
                return respuesta.json();
            });
    }

    // Extrae de cada noticia: titular, entradilla y enlace a la fuente
    procesarInformacion(json) {
        return json.data.map((n) => ({
            titular: n.title,
            entradilla: n.description || n.snippet,
            enlace: n.url,
            fuente: n.source
        }));
    }

    mostrarNoticias(lista) {
        const seccion = $("<section>").append($("<h3>").text("Noticias"));
        lista.forEach((n) => {
            const articulo = $("<article>");
            articulo.append($("<h4>").text(n.titular));
            articulo.append($("<p>").text(n.entradilla));
            articulo.append($("<a>").attr({ href: n.enlace, target: "_blank" })
                .text("Leer en " + n.fuente));
            seccion.append(articulo);
        });
        // siempre al final de main: queda debajo del carrusel aunque llegue antes
        $("main").append(seccion);
    }

    cargar() {
        this.buscar()
            .then((json) => this.mostrarNoticias(this.procesarInformacion(json)))
            .catch(() => $("main").append($("<p>").text("No se han podido obtener las noticias.")));
    }
}

const noticias = new Noticias('"Vuelta a España" | "Tudor Pro Cycling"');
noticias.cargar();
