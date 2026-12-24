# weishaupt-heatpump-card

Dashboard-Karte für Home Assistant: Live-Schema einer Weishaupt-Wärmepumpe mit Innengerät, Puffer im Rücklauf, Warmwasserspeicher, Überströmventil und mehreren Etagen.

Privates Projekt, keine Verbindung zur Max Weishaupt SE.

## Was die Karte zeigt

- Strömung in den Rohren: schnell beim Heizen, langsam in der Heizpause, stehend in der Standzeit
- Etagen: leuchtend orange = Wärme angefordert und Heizwasser fließt, schwach orange = angefordert, aber gerade kein Heizwasser, grau = keine Anforderung oder keine Angabe zu Heizkörpern
- Räume, die Wärme anfordern: Name farbig mit Flamme; bei Etagen ohne `rooms` die Zeile `info` oder der Etagenname
- Fenster je Raum: geschlossen, offen oder Fragezeichen bei fehlenden Daten
- Umwälzpumpe und Zirkulationspumpe drehen sich, solange sie laufen
- Fehler und Warnungen nur, wenn welche anliegen, mit Bedeutung nach dem Handbuch Evoblock WEB
- Arbeitszahl sowie Strom und Wärme von heute
- Band der letzten 24 Stunden: Heizen, Pause, Standzeit, Warmwasser, Abtauen und Zahl der Verdichterstarts
- Auf schmalen Bildschirmen stehen die Etagen untereinander
- Klick auf einen Wert öffnet den Verlauf

Die Hydraulik ist fest gezeichnet: ein Heizkreis, Puffer im Rücklauf, Umschaltung auf Warmwasser im Innengerät. Andere Anlagen brauchen ein angepasstes Schema.

## Installation

**Über den Marketplace** (Home Assistant ab 2026.11): Einstellungen → Marketplace → „Add from link“ und die Adresse dieses Repositorys eintragen.

**Von Hand:** `weishaupt-heatpump-card.js` nach `/config/www/` kopieren und unter Einstellungen → Dashboards → Ressourcen `/local/weishaupt-heatpump-card.js` als JavaScript-Modul eintragen.

## Konfiguration

```yaml
type: custom:weishaupt-heatpump-card
labels:
  buffer: Puffer 120 l
  tank: 300 l
entities:
  status: sensor.betriebsanzeige
  supply: sensor.vorlauf
  return: sensor.ruecklauf
  # … siehe Tabelle
floors:
  - name: Obergeschoss
    rooms:
      - name: Zimmer 1
        entity: sensor.zimmer_1_temperatur
        window: binary_sensor.zimmer_1_fenster
    radiators:
      - entity: sensor.zimmer_1_ventil   # gemessene Ventilöffnung in %
        above: 10                        # zählt über 10 %
        room: Zimmer 1                   # färbt diesen Raumnamen bei Anforderung
  - name: Erdgeschoss
    info: Wohnzimmer
    temperature: sensor.wohnzimmer_temperatur
    radiators:
      - entity: climate.thermostat_1     # Thermostat am Heizkörper
        demand: climate.wohnzimmer       # Raumregelung, deren hvac_action zählt
  - name: Keller
    underground: true
    temperature: sensor.buero_temperatur
```

### `entities`

Die Karte ist auf die Zustände der Integration `weishaupt_modbus` abgestimmt. Ausgewertet wird jeweils die letzte Zahl im Zustand. Nicht angegebene Werte erscheinen als „–“, Kennzahlen ohne Entität werden ausgeblendet. Ohne `status` steht dort „Unbekannt“.

| Schlüssel | Bedeutung |
|---|---|
| `status` | Betriebsanzeige (z. B. 19 = Heizen, 20 = Warmwasser, 15 = Standzeit) |
| `supply`, `return` | Vor- und Rücklauf der Wärmepumpe |
| `circuit_supply` | Heizkreis-Vorlauf, erkennt die Heizpause |
| `circuit_setpoint` | Vorlauf-Solltemperatur |
| `modulation`, `power` | Leistungsanforderung in %, elektrische Leistung in W |
| `outdoor`, `intake` | Außen- und Luftansaugtemperatur |
| `hot_water`, `hot_water_setpoint` | Warmwasser Ist und Soll |
| `circulation` | Leistung der Zirkulationspumpe in W |
| `heater_1`, `heater_2` | Status der E-Heizung |
| `error`, `warning` | Fehler- und Warncode (65535 = keiner) |
| `error_free`, `fault` | Störmeldung (0 = Störung) |
| `cop_month`, `cop_yesterday` | Arbeitszahl des Monats und von gestern |
| `electricity_today`, `heat_today` | Strom und Wärme heute in kWh |

### `floors`

| Schlüssel | Bedeutung |
|---|---|
| `name` | Name der Etage, Pflicht |
| `info` | Zeile darunter; ohne Angabe bei mehreren Räumen „Ø aus n Räumen“ |
| `temperature` | Temperatur der Etage; ohne Angabe Mittelwert der Räume |
| `rooms` | Liste aus `name`, `entity` und optional `window` |
| `window` | Fensterkontakt oder Liste von Kontakten; für Etagen ohne `rooms` direkt an der Etage. `on`, `open` und `tilted` gelten als offen, `off` und `closed` als geschlossen, alles andere als unbekannt |
| `radiators` | Liste aus `entity` und entweder `above` (Ventilöffnung) oder `demand` (Raumregelung), dazu optional `room` mit dem Namen aus `rooms`. Ein Thermostat zählt, wenn es eingeschaltet ist und `hvac_action` `heating` meldet. Ohne Liste wird die Etage beim Heizen als durchströmt gezeichnet |
| `count_entity` | Entität, die ein Klick auf die Heizkörper-Zeile öffnet |
| `underground` | `true` für Etagen unter der Erde |

### Weitere Einstellungen

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `running_above` | `100` | ab dieser Leistung (W) gilt der Verdichter als laufend |
| `circulation_above` | `2` | ab dieser Leistung (W) gilt die Zirkulation als laufend |
| `history` | `true` | `false` blendet das 24-Stunden-Band aus |
| `labels` | | `heat_pump`, `buffer`, `tank`, `note` |

## Fehlertexte

Die Texte sind sinngemäß aus der Montage- und Betriebsanleitung des Innengeräts (83336001, Kapitel 10.2) übernommen und gelten für den Evoblock WEB. Dass die über Modbus gemeldeten Codes genau diesen Codes entsprechen, ist nicht an einem echten Fehler geprüft. Maßgeblich sind Anzeige am Gerät und Handbuch.

## Entwicklung

Es gibt keinen Build-Schritt. `demo/index.html` im Browser öffnen: Die Karte läuft dort mit simulierten Zuständen ohne Home Assistant.
