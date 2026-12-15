# -*- coding: utf-8 -*-
"""
xml2altimetria.py
Genera altimetria.svg a partir de etapaEsquema.xml con un aspecto similar al
perfil del libro de ruta de La Vuelta:
  - polilinea cerrada rellena de rojo
  - escala horizontal en km y escala vertical en metros
  - nombres de salida y meta
  - hitos (salida, bonificacion, sprint, puerto, meta) con su icono y su
    nombre en vertical
  - puntos anonimos que tienen nombre (localidades)
  - desnivel positivo al pie  (sin la fecha del libro de ruta)

Uso (desde cualquier carpeta):   python xml2altimetria.py
"""
import os
import datetime
import xml.etree.ElementTree as ET

DIRECTORIO = os.path.dirname(os.path.abspath(__file__))
miArchivoXML = os.path.join(DIRECTORIO, "etapaEsquema.xml")
miArchivoSVG = os.path.join(DIRECTORIO, "altimetria.svg")

NS = "{http://tempuri.org/etapa}"

# ---------------------------------------------------------------------------
# El XML no guarda nombres para los puntos anonimos ni para los hitos, asi que
# se toman del libro de ruta (etapa 5): (km, altitud en m, nombre)
# ---------------------------------------------------------------------------
PUNTOS_CON_NOMBRE = [
    (15.3, 44, "Móra la Nova"),
    (49.5, 157, "El Perelló"),
    (58.3, 13, "L'Ampolla"),
    (70.7, 10, "Deltebre"),
    (83.8, 10, "Amposta"),
    (101.3, 10, "Tortosa"),
    (126.9, 18, "Benifallet"),
]
NOMBRES_HITOS = {148.4: "Puerto de Paüls", 114.7: "Tivenys"}
KM_CON_BONIFICACION = {114.7}      # en el libro Tivenys lleva icono B + SP

COLOR_RELLENO = "#c0391b"
COLOR_PUERTO = {"4": "#6aa84f", "3": "#b06fb0", "2": "#e69138", "1": "#cc4125", "E": "#222222"}


def num(valor):
    """Numero con coma decimal (formato espanol): 173.3 -> 173,3 ; 20.0 -> 20"""
    texto = f"{valor:.1f}".rstrip("0").rstrip(".")
    return texto.replace(".", ",")


def miles(valor):
    """1662 -> 1.662"""
    return f"{int(round(valor)):,}".replace(",", ".")


class PuntoAltimetria:
    def __init__(self, km, altitud, nombre="", tipo="anonimo", iconos=None):
        self.km = km
        self.altitud = altitud
        self.nombre = nombre
        self.tipo = tipo                 # salida, meta, puerto, sprint, nombrado, anonimo
        self.iconos = iconos or []       # lista de (texto, color) de abajo a arriba


class Etapa:
    """Datos de la etapa leidos del XML"""
    def __init__(self):
        self.fecha = None
        self.longitud = 0.0
        self.desnivel = 0.0
        self.salida = ""
        self.meta = ""
        self.puntos = []


class ConvertidorXMLAltimetria:
    def _texto(self, nodo, etiqueta):
        hijo = nodo.find(f"{NS}{etiqueta}")
        return hijo.text.strip() if hijo is not None and hijo.text else ""

    def obtenerPuntosXML(self, archivoXML):
        try:
            arbol = ET.parse(archivoXML)
        except IOError:
            print("No se encuentra el archivo", archivoXML)
            exit()
        except ET.ParseError:
            print("Error procesando el archivo XML", archivoXML)
            exit()

        raiz = arbol.getroot()
        etapa = Etapa()
        etapa.fecha = datetime.date.fromisoformat(self._texto(raiz, "fechaEtapa"))
        etapa.longitud = float(self._texto(raiz, "longitudEtapa"))
        etapa.desnivel = float(self._texto(raiz, "desnivelEtapa"))
        etapa.salida = self._texto(raiz, "ciudadComienzo")
        etapa.meta = self._texto(raiz, "ciudadFinal")

        puntos = []
        # 1. Salida y meta
        salida = raiz.find(f"{NS}lugarSalida")
        puntos.append(PuntoAltimetria(0.0, float(self._texto(salida, "altitud")), etapa.salida,
                                      "salida", [("S", "#4fb3e0")]))
        meta = raiz.find(f"{NS}lugarMeta")
        puntos.append(PuntoAltimetria(etapa.longitud, float(self._texto(meta, "altitud")), etapa.meta,
                                      "meta", [("M", "#d9402a")]))

        # 2. Puertos de montana (nombre desde el libro de ruta)
        for p in raiz.findall(f"{NS}hitos/{NS}puertos/{NS}puerto"):
            km = float(self._texto(p, "distanciaDesdeSalida"))
            categoria = "".join(c for c in self._texto(p, "tipoPuerto") if c.isdigit()) or "E"
            iconos = [(categoria, COLOR_PUERTO.get(categoria, "#b06fb0"))]
            puntos.append(PuntoAltimetria(km, float(self._texto(p, "altitud")),
                                          NOMBRES_HITOS.get(km, "Puerto"), "puerto", iconos))

        # 3. Sprint intermedio (con icono B encima si esta bonificado)
        for s in raiz.findall(f"{NS}hitos/{NS}sprintIntermedio"):
            km = float(self._texto(s, "distanciaDesdeSalida"))
            iconos = [("SP", "#dde58a")]
            if s.get("esBonificado") == "true" or km in KM_CON_BONIFICACION:
                iconos.append(("B", "#a3b36b"))
            puntos.append(PuntoAltimetria(km, float(self._texto(s, "altitud")),
                                          NOMBRES_HITOS.get(km, "Sprint"), "sprint", iconos))

        # 4. Puntos anonimos del XML (solo dan forma al perfil)
        for pa in raiz.findall(f"{NS}puntosAnonimos/{NS}puntoAnonimo"):
            puntos.append(PuntoAltimetria(float(self._texto(pa, "distanciaDesdeSalida")),
                                          float(self._texto(pa, "altitud"))))

        # 5. Puntos anonimos con nombre (localidades del libro de ruta)
        for km, alt, nombre in PUNTOS_CON_NOMBRE:
            puntos.append(PuntoAltimetria(km, float(alt), nombre, "nombrado"))

        puntos.sort(key=lambda p: p.km)
        etapa.puntos = puntos
        return etapa


class AltimetriaSVG:
    ANCHO, ALTO = 960, 480        # sistema de coordenadas (viewBox)
    ANCHO_FINAL = 640             # width del svg; height proporcional

    X0, X1 = 170, 860             # inicio y fin del perfil
    Y_BASE = 400                  # linea de 0 m
    Y_ETIQUETAS = 290             # donde empiezan iconos y textos verticales
    ESCALA_Y = 0.22               # pixeles por metro

    def __init__(self):
        alto_final = round(self.ALTO / (self.ANCHO / self.ANCHO_FINAL), 2)
        if alto_final == int(alto_final):
            alto_final = int(alto_final)
        self.raiz = ET.Element("svg", {
            "xmlns": "http://www.w3.org/2000/svg",
            "viewBox": f"0 0 {self.ANCHO} {self.ALTO}",
            "width": str(self.ANCHO_FINAL),
            "height": str(alto_final),
            "font-family": "Arial, Helvetica, sans-serif",
        })

    # --- utilidades de dibujo ---
    def _x(self, km, longitud):
        return self.X0 + km / longitud * (self.X1 - self.X0)

    def _y(self, altitud):
        return self.Y_BASE - altitud * self.ESCALA_Y

    def _texto(self, x, y, contenido, tamano=13, peso="normal", ancla="start", color="#222"):
        t = ET.SubElement(self.raiz, "text", {
            "x": f"{x:.1f}", "y": f"{y:.1f}", "font-size": str(tamano),
            "font-weight": peso, "text-anchor": ancla, "fill": color})
        t.text = contenido

    def _texto_vertical(self, x, y, negrita, normal, tamano=17, color="#222"):
        """Texto en vertical (de abajo a arriba): parte en negrita + parte normal"""
        t = ET.SubElement(self.raiz, "text", {
            "transform": f"translate({x:.1f} {y:.1f}) rotate(-90)",
            "font-size": str(tamano), "fill": color})
        a = ET.SubElement(t, "tspan", {"font-weight": "bold"})
        a.text = negrita
        if normal:
            b = ET.SubElement(t, "tspan")
            b.text = normal

    def _icono(self, x, y, texto, color):
        """Escudo de 26x30 centrado en x cuya base esta en y"""
        g = ET.SubElement(self.raiz, "g", {"transform": f"translate({x:.1f} {y - 30:.1f})"})
        ET.SubElement(g, "path", {
            "d": "M-13 0 H13 V17 Q13 25 0 30 Q-13 25 -13 17 Z",
            "fill": color, "stroke": "#ffffff", "stroke-width": "1.5"})
        if texto == "M":                      # banda de cuadros de meta
            for fila in range(2):
                for col in range(6):
                    if (fila + col) % 2 == 0:
                        ET.SubElement(g, "rect", {"x": f"{-13 + col * 26 / 6:.2f}", "y": str(fila * 4),
                                                  "width": f"{26 / 6:.2f}", "height": "4", "fill": "#ffffff"})
        letra_color = "#222222" if texto == "SP" else "#ffffff"
        t = ET.SubElement(g, "text", {"x": "0", "y": "22" if texto == "M" else "20",
                                       "text-anchor": "middle", "font-size": "13" if len(texto) > 1 else "15",
                                       "font-weight": "bold", "fill": letra_color})
        t.text = texto

    # --- generacion ---
    def generarSVG(self, etapa, nombreArchivo):
        L = etapa.longitud
        titulo = ET.SubElement(self.raiz, "title")
        titulo.text = f"Altimetría de la etapa: {etapa.salida} a {etapa.meta}"
        ET.SubElement(self.raiz, "rect", {"width": str(self.ANCHO), "height": str(self.ALTO), "fill": "#ffffff"})

        # Escala vertical (metros): rejilla y etiquetas cada 200 m
        maximo = max(p.altitud for p in etapa.puntos)
        tope = int(-(-maximo // 200) * 200)
        for metros in range(0, tope + 1, 200):
            y = self._y(metros)
            ET.SubElement(self.raiz, "line", {"x1": str(self.X0), "y1": f"{y:.1f}", "x2": str(self.X1),
                                               "y2": f"{y:.1f}", "stroke": "#dddddd", "stroke-width": "1"})
            self._texto(self.X0 - 8, y + 4, str(metros), tamano=13, ancla="end", color="#555")
        self._texto(self.X0 - 8, self._y(tope) - 12, "m", tamano=13, ancla="end", color="#555")

        # Lineas verticales de hitos y puntos con nombre
        for p in etapa.puntos:
            if p.nombre:
                x = self._x(p.km, L)
                ET.SubElement(self.raiz, "line", {"x1": f"{x:.1f}", "y1": str(self.Y_ETIQUETAS),
                                                   "x2": f"{x:.1f}", "y2": f"{self._y(p.altitud):.1f}",
                                                   "stroke": "#999999", "stroke-width": "1"})

        # Polilinea cerrada rellena (el ultimo punto repite el primero)
        coordenadas = [(self.X0, self.Y_BASE)]
        coordenadas += [(self._x(p.km, L), self._y(p.altitud)) for p in etapa.puntos]
        coordenadas += [(self.X1, self.Y_BASE), (self.X0, self.Y_BASE)]
        ET.SubElement(self.raiz, "polyline", {
            "points": " ".join(f"{x:.1f},{y:.1f}" for x, y in coordenadas),
            "fill": COLOR_RELLENO, "stroke": "#8f2a12", "stroke-width": "1.5", "stroke-linejoin": "round"})

        # Escala horizontal (km): marcas cada 20 km y la longitud total
        ET.SubElement(self.raiz, "line", {"x1": str(self.X0), "y1": str(self.Y_BASE), "x2": str(self.X1),
                                           "y2": str(self.Y_BASE), "stroke": "#333333", "stroke-width": "1.5"})
        marcas = list(range(0, int(L) + 1, 20))
        if L - marcas[-1] < 8:
            marcas.pop()
        for km in marcas + [L]:
            x = self._x(km, L)
            ET.SubElement(self.raiz, "line", {"x1": f"{x:.1f}", "y1": str(self.Y_BASE), "x2": f"{x:.1f}",
                                               "y2": str(self.Y_BASE + 6), "stroke": "#333333", "stroke-width": "1.5"})
            self._texto(x, self.Y_BASE + 20, num(km), tamano=14, peso="bold", ancla="middle")
        self._texto(self.X1 + 28, self.Y_BASE + 20, "km", tamano=14, color="#555")

        # Iconos y nombres verticales de hitos y puntos con nombre
        for p in etapa.puntos:
            x = self._x(p.km, L)
            if p.tipo in ("salida", "meta"):
                self._icono(x, self.Y_ETIQUETAS, *p.iconos[0])
            elif p.nombre:
                y_texto = self.Y_ETIQUETAS - 6
                for i, (texto, color) in enumerate(p.iconos):      # de abajo a arriba
                    self._icono(x, self.Y_ETIQUETAS - 32 * i, texto, color)
                    y_texto -= 32
                self._texto_vertical(x - 4, y_texto, p.nombre, f" / {miles(p.altitud)} m")

        # Nombres de salida y meta (dos lineas en vertical a cada lado)
        for p, x_base in ((etapa.puntos[0], self.X0 - 66), (etapa.puntos[-1], self.X1 + 48)):
            partes = [s.strip() for s in p.nombre.split("-")]
            linea1 = partes[0].upper() + "."
            linea2 = partes[1].upper() if len(partes) > 1 else ""
            self._texto_vertical(x_base - 22, self.Y_BASE - 10, linea1, "", tamano=18)
            self._texto_vertical(x_base, self.Y_BASE - 10, linea2, f" / {miles(p.altitud)} m", tamano=18)

        # Desnivel positivo al pie
        pie = ET.SubElement(self.raiz, "text", {"x": str(self.ANCHO // 2), "y": str(self.ALTO - 22),
                                                "text-anchor": "middle", "font-size": "24", "fill": "#222"})
        negrita = ET.SubElement(pie, "tspan", {"font-weight": "bold"})
        negrita.text = "Desnivel positivo: "
        valor = ET.SubElement(pie, "tspan")
        valor.text = f"{miles(etapa.desnivel)} m"

        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivo, encoding="utf-8", xml_declaration=True)
        print("Archivo SVG de altimetría generado:", nombreArchivo, f"({len(etapa.puntos)} puntos)")


def main():
    convertidor = ConvertidorXMLAltimetria()
    etapa = convertidor.obtenerPuntosXML(miArchivoXML)
    AltimetriaSVG().generarSVG(etapa, miArchivoSVG)


if __name__ == "__main__":
    main()