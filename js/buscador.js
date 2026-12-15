"use strict";

class Buscador {
    constructor() {
        this.imagenLupa = document.querySelector("search > label > img");
        this.inputBusqueda = document.querySelector("search > input");

        if (this.imagenLupa) {
            this.imagenLupa.addEventListener("click", this.buscar.bind(this));
        }

        if (this.inputBusqueda) {
            this.inputBusqueda.addEventListener("keydown", (event) => {
                if (event.key === "Enter") {
                    this.buscar();
                }
            });
        }
    }

    buscar() {
        this.limpiar_busqueda();

        if (!this.inputBusqueda) {
            return;
        }

        const texto_buscar = this.inputBusqueda.value.trim();
        if (texto_buscar === "") {
            return;
        }
        // Se escapan los caracteres especiales para que "(" o "?" no rompan la expresión regular
        const textoSeguro = texto_buscar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const resultados = [];
        const regexBusqueda = new RegExp(textoSeguro, "gi");
        const walker = document.createTreeWalker(
            document.querySelector("body"),
            NodeFilter.SHOW_TEXT
        );

        let nodo = walker.nextNode();
        while (nodo) {
            const padreTag = nodo.parentElement?.tagName;
            const dentroDeControles = nodo.parentElement?.closest("search, script, style, noscript");

            if (
                !dentroDeControles &&
                padreTag !== "SCRIPT" &&
                padreTag !== "STYLE" &&
                regexBusqueda.test(nodo.textContent)
            ) {
                resultados.push(nodo);
            }

            // Reinicia lastIndex por si la expresión regular tuviera flag global
            regexBusqueda.lastIndex = 0;
            nodo = walker.nextNode();
        }

        resultados.forEach((node) => {
            const partes = node.textContent.split(new RegExp(`(${textoSeguro})`, "gi"));
            node.replaceWith(
                ...partes.map((parte, indice) => {
                    if (indice % 2 === 0) {
                        return document.createTextNode(parte);
                    }
                    const marca = document.createElement("mark");
                    marca.textContent = parte;
                    return marca;
                })
            );
        });
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach((marca) => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

new Buscador();