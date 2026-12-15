"use strict";

class Menu {
    constructor() {
        this.boton = document.querySelector("header > button");
        if (this.boton) {
           this.boton.addEventListener("click", () => this.desplegar());
        }

        this.menu = document.querySelector("nav");

    }

    desplegar() {
        if (this.menu.classList.toggle("abierto")) { // cerrado
            this.boton.textContent = "x";
            this.boton.ariaExpanded == "true";
        } else { // abierto
            this.boton.textContent = "☰";
            this.boton.ariaExpanded == "false";
        }
    }
}

const menu = new Menu();