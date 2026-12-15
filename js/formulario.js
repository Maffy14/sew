"use strict";

class Formulario {
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";

        const botonSubmit = document.querySelector('button[type="submit"]');

        if (botonSubmit) {
            botonSubmit.addEventListener("click", (evento) => this.analizar(evento));
        }
    }

    analizar(evento) {
        if (evento) {
            evento.preventDefault();
        }

        this.puntuacion = 0;

        const form = evento?.target ? evento.target.closest("form") : document.querySelector("form");
        if (!form) {
            return;
        }

        const numEtapa = Number(form.querySelector("#numEtapaInput")?.value);
        if (numEtapa === 5) {
            this.puntuacion++;
        }

        const fechaEtapa = form.querySelector("#fechaEtapaInput")?.value;
        if (fechaEtapa === "2026-08-26") {
            this.puntuacion++;
        }

        const lugarSalida = form.querySelector("#lugarSalidaInput")?.value;
        if (lugarSalida === "Falset-Costa Daurada") {
            this.puntuacion++;
        }

        const lugarMeta = form.querySelector("#lugarMetaInput")?.value;
        if (lugarMeta === "Roquetes-Tierres de L'Ebre") {
            this.puntuacion++;
        }

        const tipoEtapa = form.querySelector('input[name="tipoEtapa"]:checked')?.value;
        if (tipoEtapa && tipoEtapa.trim().toLowerCase() === "llana") {
            this.puntuacion++;
        }

        const hitosMarcados = Array.from(
            form.querySelectorAll('input[name="hitos"]:checked')
        ).map((cb) => cb.value);

        const hitosEsperados = ["Puerto de montaña", "Sprint intermedio"];
        const tieneMismosHitos =
            hitosMarcados.length === hitosEsperados.length &&
            hitosEsperados.every((hito) => hitosMarcados.includes(hito));

        if (tieneMismosHitos) {
            this.puntuacion++;
        }

        const longitud = parseFloat(form.querySelector('input[name="longitud"]')?.value);
        if (longitud === 173.3) {
            this.puntuacion++;
        }

        const desnivel = Number(form.querySelector('input[name="desnivel"]')?.value);
        if (desnivel === 1662) {
            this.puntuacion++;
        }

        // Preguntas que no suman puntuación
        this.dureza = form.querySelector('input[name="dureza"]')?.value ?? "";
        this.descripcion = form.querySelector('textarea[name="descripcion"]')?.value ?? "";
        this.usuario = form.querySelector('input[name="nombre"]')?.value ?? "";

        this.calificar();
    }

    calificar() {
        const mensaje = `${this.usuario} has obtenido ${this.puntuacion} puntos, la dureza que has asignado a la etapa es ${this.dureza} y tu descripción ${this.descripcion}.`;

        const parrafoResultado = document.createElement("p");
        parrafoResultado.textContent = mensaje;

        const form = document.querySelector("form");
        if (form) {
            // Si ya existe un párrafo previo de calificación, lo actualizamos en lugar de apilar duplicados
            const parrafoExistente = form.nextElementSibling?.matches("p[data-calificacion]")
                ? form.nextElementSibling
                : null;

            if (parrafoExistente) {
                parrafoExistente.textContent = mensaje;
            } else {
                parrafoResultado.setAttribute("data-calificacion", "true");
                form.insertAdjacentElement("afterend", parrafoResultado);
            }
        }
    }
}

new Formulario();