"use strict";

var equipoJSON;
var ciclistas = [];

class Ciclista {
    constructor(dorsal, nacionalidad, nacionalidad_codigo,
        nombre, apellidos, fecha_nacimiento) {

        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto() {
        let nombreCompleto = this.nombre + " - " + this.apellidos;
        return nombreCompleto;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fecha_nacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {
    constructor(nombreEquipo, codigoUCI, paisEquipo) {
        this.nombreEquipo = nombreEquipo;
        this.codigoUCI = codigoUCI;
        this.paisEquipo = paisEquipo;
    }
    
    rellenarAtributos() {
        this.nombreDirectorEquipo = "LEYSEN Bart y LAMOISSON Morgan";
        this.categoriaEquipo = "UCI ProTeam";
        this.direccionPagWebEquipo = "https://www.lavuelta.es/es/equipo/TUD/tudor-pro-cycling-team";
    }
    
    datosBasicos() {
        return this.nombreEquipo + " - " + this.codigoUCI;
    }

    getPais() {
        return this.paisEquipo;
    }

    getInformacionSecundaria() {
        const listaNoOrdenada = document.createElement("ul")

        const elementoListaNombreDirectorEquipo = document.createElement("li");
        elementoListaNombreDirectorEquipo.textContent = this.nombreDirectorEquipo;

        const elementoListaCategoriaEquipo = document.createElement("li");
        elementoListaCategoriaEquipo.textContent = this.categoriaEquipo;

        listaNoOrdenada.appendChild(elementoListaNombreDirectorEquipo);
        listaNoOrdenada.appendChild(elementoListaCategoriaEquipo);

        return listaNoOrdenada;
    }

    getPaginaWeb() {
        const primeraSeccion = document.querySelector("section");

        if (primeraSeccion) {
            const parrafoEnlace = document.createElement("p");

            const enlace = document.createElement("a");
            enlace.textContent = this.direccionPagWebEquipo;
            enlace.href = this.direccionPagWebEquipo;

            parrafoEnlace.appendChild(enlace);
            primeraSeccion.appendChild(parrafoEnlace);
        } else {
            console.warn("No se encontró ninguna etiqueta <section> en equipo.html.");
        }
    }

    async leerEquipo() {
        const respuesta = await fetch("js/lavuelta.json");
        if (!respuesta.ok) {
            throw new Error('HTTP error! Status: ' + response.status);
        }

        const datos = await respuesta.json();

        equipoJSON = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);

        console.log(equipoJSON);
    }

    alinearCiclistas() {
        equipoJSON.corredores.forEach(ciclista => {
            ciclistas.push(
                new Ciclista(
                    ciclista.dorsal,
                    ciclista.nacionalidad,
                    ciclista.nacionalidad_codigo,
                    ciclista.nombre,
                    ciclista.apellidos,
                    ciclista.fecha_nacimiento
                )
            );
        });
    }

    mostrarAlineacion() {
        const seccionAlineacion = document.createElement("section");

        const h3Alineacion = document.createElement("h3");
        h3Alineacion.textContent = "Alineación de corredores";

        seccionAlineacion.appendChild(h3Alineacion);

        for (const ciclista of ciclistas) {
            const articuloCiclista = document.createElement("article");

            const h4Ciclista = document.createElement("h4");
            h4Ciclista.textContent = ciclista.getNombreCompleto();

            const imagenCiclista = document.createElement("img");
            imagenCiclista.src = "multimedia/ciclistaGenerico.jpg";
            imagenCiclista.alt = "Icono ciclista genérico";
            imagenCiclista.width = 128;
            imagenCiclista.height = 128;

            const dorsalCiclista = document.createElement("p");
            dorsalCiclista.textContent = ciclista.getDorsal();

            const infoAdicionalCiclista = document.createElement("p");
            infoAdicionalCiclista.textContent = ciclista.getInformacionAdicional();

            articuloCiclista.appendChild(h4Ciclista);
            articuloCiclista.appendChild(imagenCiclista);
            articuloCiclista.appendChild(dorsalCiclista);
            articuloCiclista.appendChild(infoAdicionalCiclista);

            seccionAlineacion.appendChild(articuloCiclista);
        }

        return seccionAlineacion;
    }
}


const nuevaSeccion = document.createElement("section");

let equipo = new Equipo("Tudor Pro Cycling Team", "TUD", "Suiza");

equipo.rellenarAtributos();

const titulo = document.createElement("h3");
titulo.textContent = equipo.datosBasicos() + ", " + equipo.getPais();
nuevaSeccion.appendChild(titulo);

nuevaSeccion.appendChild(equipo.getInformacionSecundaria());

const h2 = document.querySelector("h2");

if (h2) {
    h2.insertAdjacentElement("afterend", nuevaSeccion);
    equipo.getPaginaWeb();

    (async () => {
        await equipo.leerEquipo();
        console.log("codigoUCI:", equipo.codigoUCI);
        console.log("equipoJSON:", equipoJSON);

        equipo.alinearCiclistas();
        const seccionAlineacion = equipo.mostrarAlineacion(ciclistas);
        nuevaSeccion.insertAdjacentElement("afterend", seccionAlineacion);
    })();

} else {
    console.error("No se encontró la etiqueta <h2> en equipo.html.");
}


