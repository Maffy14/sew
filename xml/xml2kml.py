import xml.etree.ElementTree as ET

miArchivoXML = "xml/etapaEsquema.xml"

class Punto:
    """Clase para facilitar el paso de datos de XML a KML"""
    def __init__(self, longitud, latitud, altitud):
        self.longitud = longitud  
        self.latitud = latitud  
        self.altitud = altitud  
    
    def toString(self):
        return f"{self.longitud},{self.latitud},{self.altitud}"


class CovertidorXMLaPuntosConXPath:
    def obtenerPuntosPartiendoXMLConXPath(self, archivoXML, expresionXPath):
        try:
            arbol = ET.parse(archivoXML)
        except IOError:
            print('No se encuentra el archivo ', archivoXML)
            exit()
        except ET.ParseError:
            print("Error procesando en el archivo XML = ", archivoXML)
            exit()
        
        raiz = arbol.getroot()
        puntos = list()
        
        for hijo in raiz.findall(expresionXPath):
            longitud = hijo.find("{http://tempuri.org/etapa}longitud").text
            latitud = hijo.find("{http://tempuri.org/etapa}latitud").text
            altitud = hijo.find("{http://tempuri.org/etapa}altitud").text
            punto = Punto(longitud, latitud, altitud)
            puntos.append(punto)
        return puntos

    def obtenerDatosCompletos(self, archivoXML):
        try:
            arbol = ET.parse(archivoXML)
        except IOError:
            print('No se encuentra el archivo ', archivoXML)
            exit()
        except ET.ParseError:
            print("Error procesando en el archivo XML = ", archivoXML)
            exit()   

        raiz = arbol.getroot()
        ns = "{http://tempuri.org/etapa}"

        # 1. Salida y Meta usando tu XSD
        puntosSalida = self.obtenerPuntosPartiendoXMLConXPath(archivoXML, f"{ns}lugarSalida")
        salida = puntosSalida[0] if puntosSalida else Punto("0", "0", "0")

        puntosMeta = self.obtenerPuntosPartiendoXMLConXPath(archivoXML, f"{ns}lugarMeta")
        meta = puntosMeta[0] if puntosMeta else Punto("0", "0", "0")

        # 2. Puertos de montaña (según XSD: hitos/puertos/puerto)
        puertos = []
        for p in raiz.findall(f"./{ns}hitos/{ns}puertos/{ns}puerto"):
            tipo_p = p.find(f"{ns}tipoPuerto")
            nombre = tipo_p.text if tipo_p is not None else "Puerto"
            punto = Punto(
                p.find(f"{ns}longitud").text,
                p.find(f"{ns}latitud").text,
                p.find(f"{ns}altitud").text
            )
            puertos.append((nombre, punto))

        # 3. Sprint intermedio (según XSD: hitos/sprintIntermedio)
        sprints = []
        for s in raiz.findall(f"./{ns}hitos/{ns}sprintIntermedio"):
            punto = Punto(
                s.find(f"{ns}longitud").text,
                s.find(f"{ns}latitud").text,
                s.find(f"{ns}altitud").text
            )
            sprints.append(("Sprint Intermedio", punto))

        # 4. Puntos anónimos (según XSD: puntosAnonimos/puntoAnonimo)
        puntosAnonimos = self.obtenerPuntosPartiendoXMLConXPath(archivoXML, f"{ns}puntosAnonimos/{ns}puntoAnonimo")

        return salida, meta, puertos, sprints, puntosAnonimos


class Kml(object):
    def __init__(self):
        self.raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc = ET.SubElement(self.raiz, 'Document')
        self._anadirEstilos()

    def _anadirEstilos(self):
        estilos = [
            ("salida_meta", "ff0000ff", "0.7"),     # Rojo
            ("puerto", "ff00ff00", "0.7"),          # Verde
            ("sprint", "ffff0000", "0.7"),          # Azul
            ("punto_anonimo", "ff00ffff", "0.5"),   # Amarillo
            ("linea_etapa", "ff0000ff", None)       # Línea Roja
        ]
        for id_estilo, color, escala in estilos:
            style = ET.SubElement(self.doc, 'Style', id=id_estilo)
            if escala:
                icon_style = ET.SubElement(style, 'IconStyle')
                ET.SubElement(icon_style, 'scale').text = escala
                ET.SubElement(icon_style, 'color').text = color
            else:
                line_style = ET.SubElement(style, 'LineStyle')
                ET.SubElement(line_style, 'color').text = color

    def addPlacemarkConEstilo(self, nombre, style_url, punto, modoAltitud='relativeToGround'):
        pm = ET.SubElement(self.doc, 'Placemark')
        if nombre:
            ET.SubElement(pm, 'name').text = nombre
        ET.SubElement(pm, 'styleUrl').text = f"#{style_url}"
        point = ET.SubElement(pm, 'Point')
        ET.SubElement(point, 'coordinates').text = punto.toString()
        ET.SubElement(point, 'altitudeMode').text = modoAltitud

    def addLineStringConEstilo(self, nombre, extrude, tesela, listaPuntos, modoAltitud, style_url):
        pm = ET.SubElement(self.doc, 'Placemark')
        if nombre:
            ET.SubElement(pm, 'name').text = nombre
        ET.SubElement(pm, 'styleUrl').text = f"#{style_url}"
        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls, 'extrude').text = extrude
        ET.SubElement(ls, 'tessellation').text = tesela
        ET.SubElement(ls, 'altitudeMode').text = modoAltitud 
        coordenadasStr = "\n".join([p.toString() for p in listaPuntos])
        ET.SubElement(ls, 'coordinates').text = coordenadasStr

    def escribir(self, nombreArchivoKML):
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoKML, encoding='utf-8', xml_declaration=True)


def main():
    convertidor = CovertidorXMLaPuntosConXPath()
    salida, meta, puertos, sprints, puntosAnonimos = convertidor.obtenerDatosCompletos(miArchivoXML)

    nombreKML = "xml/etapa.kml"
    nuevoKML = Kml()
    
    nuevoKML.addPlacemarkConEstilo('Salida', 'salida_meta', salida)
    nuevoKML.addPlacemarkConEstilo('Meta', 'salida_meta', meta)
    
    for nombre, puerto in puertos:
        nuevoKML.addPlacemarkConEstilo(nombre, 'puerto', puerto)

    for nombre, sprint in sprints:
        nuevoKML.addPlacemarkConEstilo(nombre, 'sprint', sprint)

    for punto in puntosAnonimos:
        nuevoKML.addPlacemarkConEstilo(None, 'punto_anonimo', punto)

    nuevoKML.addLineStringConEstilo("Etapa", "1", "1", puntosAnonimos, 'relativeToGround', 'linea_etapa')
    
    nuevoKML.escribir(nombreKML)
    print("Creado con éxito el archivo KML:", nombreKML)

if __name__ == "__main__":
    main()