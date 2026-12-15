"use strict";
class Ciudad {
    constructor(nombreCiudad, pais, gentilicio) {
        this.nombreCiudad = nombreCiudad;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.urlMeteo = "https://api.openweathermap.org/data/2.5/weather";
        this.apiKey = "b17688b5b753324c24f71ed6f449c344";
    }
    rellenarAtributos() {
        this.cantidadPoblacion = 2856;
        this.cordenadasPuntoCentral = [41.14576, 0.81979]; 
    }
    getCiudad() {
        return this.nombreCiudad;
    }
    getPais() {
        return this.pais;
    }
    getInformacionSecundaria(){
        const listaNoOrdenada = document.createElement("ul")

        const elementoListaGentilicio = document.createElement("li");
        elementoListaGentilicio.textContent = this.gentilicio;

        const elementoListaCantidadPoblacion = document.createElement("li");
        elementoListaCantidadPoblacion.textContent = this.cantidadPoblacion;

        listaNoOrdenada.appendChild(elementoListaGentilicio);
        listaNoOrdenada.appendChild(elementoListaCantidadPoblacion);

        return listaNoOrdenada;
    }
    escribeCoordenadas() {
        // primera sección del documento con querySelector
        const primeraSeccion = document.querySelector("section");

        if (primeraSeccion) {
            const parrafoCoordenadas = document.createElement("p");
            parrafoCoordenadas.textContent = `Coordenadas: Latitud ${this.cordenadasPuntoCentral[0]}, Longitud ${this.cordenadasPuntoCentral[1]}`;
            primeraSeccion.appendChild(parrafoCoordenadas);
        } else {
            console.warn("No se encontró ninguna etiqueta <section> en el meterología.html.");
        }
    }

    // Llamada AJAX (jQuery) a OpenWeatherMap pidiendo la respuesta en XML
    getMeteorologia() {
        $.ajax({
            url: this.urlMeteo,
            method: "GET",
            dataType: "xml",
            data: {
                lat: this.cordenadasPuntoCentral[0],
                lon: this.cordenadasPuntoCentral[1],
                mode: "xml",
                units: "metric",
                lang: "es",
                appid: this.apiKey
            },
            success: (xml) => this.procesarXML(xml),
            error: () => {
                $("main").append($("<p>").text("No se ha podido obtener la información meteorológica."));
            }
        });
    }

    // Extrae del XML los datos mínimos y los muestra en una <section>
    procesarXML(xml) {
        const $xml = $(xml);
        const valor = (etiqueta) => $xml.find(etiqueta).attr("value");
        const hora = (iso) => new Date(iso + "Z").toLocaleTimeString("es-ES"); // el XML viene en UTC
        const icono = $xml.find("weather").attr("icon");
        const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

        const datos = [
            "Temperatura: " + valor("temperature") + " ºC",
            "Sensación térmica: " + valor("feels_like") + " ºC",
            "Humedad: " + valor("humidity") + " %",
            "Presión atmosférica: " + valor("pressure") + " hPa",
            "Velocidad del viento: " + $xml.find("wind speed").attr("value") + " m/s",
            "Dirección del viento: " + $xml.find("wind direction").attr("value") + " grados",
            "Salida del sol: " + hora($xml.find("sun").attr("rise")),
            "Puesta del sol: " + hora($xml.find("sun").attr("set"))
        ];

        const lista = $("<ul>");
        datos.forEach((d) => lista.append($("<li>").text(d)));

        const seccion = $("<section>");
        seccion.append($("<h3>").text("El tiempo meteorológico hoy (" + hoy + ")"));
        seccion.append($("<img>").attr({
            src: "https://openweathermap.org/img/wn/" + icono + ".png",
            alt: $xml.find("weather").attr("value"),
            width: 50,
            height: 50
        }));
        seccion.append(lista);
        $("main").append(seccion);
    }
}

const nuevaSeccion = document.createElement("section");

let ciudadSalidaEtapa5 = new Ciudad("Falset. Costa Daurada", "España", "Falsetano/Falsetana");
ciudadSalidaEtapa5.rellenarAtributos();

const titulo = document.createElement("h3");
titulo.textContent = ciudadSalidaEtapa5.getCiudad() + ", " + ciudadSalidaEtapa5.getPais();
nuevaSeccion.appendChild(titulo);

nuevaSeccion.appendChild(ciudadSalidaEtapa5.getInformacionSecundaria());

const h2 = document.querySelector("h2");

if (h2) {
    h2.insertAdjacentElement("afterend", nuevaSeccion);
    ciudadSalidaEtapa5.escribeCoordenadas();
    ciudadSalidaEtapa5.getMeteorologia();
} else {
    console.error("No se encontró la etiqueta <h2> en meteorología.html.");
}

