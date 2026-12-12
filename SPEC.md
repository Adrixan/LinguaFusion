# LinguaFusion Spezifikation

## Projektübersicht
- **Projektname**: LinguaFusion
- **Typ**: Progressive Web App (PWA) Spiel
- **Kernfunktion**: Element-Kombinationsspiel mit Buchstabenrätseln
- **Zielgruppe**: Deutschsprachige Spieler (österreichisches Deutsch)

## UI/UX Spezifikation

### Layout-Struktur
- **Header**: Spieltitel, Fortschrittsanzeige, Einstellungen-Button
- **Main Area**: Kombinationsbereich oder Buchstabenrätsel
- **Sidebar/Modal**: Elementesammlung, Badges, Statistiken

### Responsive Breakpoints
- Mobile: < 640px (optimiert für Touch)
- Tablet: 640px - 1024px
- Desktop: > 1024px

### Visuelles Design
- **Farbpalette** (Prof.-Aufner-Hülle der Lernspiele, "Bioluminescent Night"):
  - Hintergrund: #121212
  - Flächen: #1E1E1E, erhöht #262626, Linien #3A3A3A
  - Text: #E0E0E0, gedämpft #9A9A9A
  - Akzent und Erfolg: #4ADE80 (Digital Fern)
  - Hinweise: #A7F3D0 (Cyber-Mint)
  - Warnungen: #F59E0B (Signal Amber)
  - Fehler: #E53935 (Rot)
  - Element-Kategorien behalten ihre eigenen Farben (Spielinhalt)
- **Typografie** (selbst gehostet):
  - Überschriften: "Space Grotesk", sans-serif
  - Body: "Inter", sans-serif
- **Kopfzeile**: Exportieren, Importieren und Einstellungen als SVG-Symbole (Lucide) mit sichtbarer Beschriftung; unter 720 px nur das Symbol, die Beschriftung bleibt der Name des Knopfs
- **Effekte**: 
  - Glühen bei Kombination
  - Partikel bei Erfolg
  - Karte umdrehen bei Buchstabenrätsel

### Komponenten
1. **ElementCard**: Zeigt Element mit Icon und Name
2. **CombinationArea**: Zwei Drop-Zones für Elemente
3. **LetterBoxes**: _ _ _ _ _ für Wortvervollständigung
4. **BadgeDisplay**: Errungene Abzeichen
5. **TutorialOverlay**: Schritt-für-Schritt Anleitung
6. **CelebrationModal**: Erfolgsmeldung mit Animation

### Dialoge
- Tutorial, Einstellungen, Erfolgsmeldung und neues Abzeichen sind native modale `<dialog>`-Elemente (`showModal()`): Seite dahinter inert, Fokus bleibt im Dialog (Tab kann nur zur Browser-Oberfläche wechseln), Fokus kehrt beim Schließen zum auslösenden Element zurück.
- Schließen mit Esc, Zurück-Geste, Klick auf den Hintergrund (`closedby="any"`; ohne `closedby`-Unterstützung, z. B. Safari, per Zeigerpositions-Fallback; Klick ins Innere und Ziehen nach außen schließen nicht) oder die Buttons im Dialog.
- Hinweise (Toast) und Speicherwarnungen sind manuelle Popovers in der Top Layer und erscheinen auch über einem bereits offenen Dialog (bleiben dort inert).

## Funktionalität

### Element-Kombination
- 4 Grundelemente zu Beginn: Feuer, Wasser, Erde, Luft
- Kombination erzeugt neues Element
- 220 Elemente mit eindeutigen Kombinationen

### Buchstabenrätsel
- Nach jeder neuen Elementfreischaltung
- Buchstabenkästen zeigen _ _ _ _
- Spieler tippt den deutschen Namen ein; Umlaute dürfen als ae/oe/ue/ss geschrieben werden
- Definitions-Hinweis wird sofort angezeigt
- Unbegrenzte Versuche; Lösen beim ersten Versuch zählt als perfekt
- Überspringen gibt das Element zurück: es muss erneut gefunden werden
- Ein offenes Rätsel bleibt nach dem Neuladen erhalten
- Elemente dürfen mit sich selbst kombiniert werden (z. B. Feuer + Feuer)

### Tutorial
- Erklärt Grundmechanik
- Schrittweise Freischaltung
- Belohnungen nach Abschluss

### Sammlung (Interaktiver DAG-Graph)
- Visualisierung aller Elemente als gerichteter azyklischer Graph; Kanten und Namen erscheinen erst nach der Entdeckung (keine Rezept-Spoiler)
- Powered by @xyflow/react (react-flow) und dagre für automatisches Layout
- Pan, Zoom und Klick auf Knoten
- Zeigt Abhängigkeiten und Kombinationspfade

### Element-Hervorhebung
- Bei Auswahl eines Elements leuchten kombinierbare Partner-Elemente auf
- Ein-/ausschaltbar in den Einstellungen

### Badges
- 27 Abzeichen, alle erreichbar; Bedingungen werden zentral im Spielzustand ausgewertet
- Sammelbar durch Erfolge
- Anzeige in Galerie

### Datenspeicherung
- LocalStorage für Spielstand (Schlüssel `linguafusion-save`, alter Schlüssel `alchemie-fusion-save` wird migriert)
- Validierung beim Laden und Import; beschädigte Spielstände werden gesichert
- Export als JSON
- Import aus JSON (max. 1 MB, mit Bestätigung)

### Wortschatz-Wiederholung
- Fällige, freigeschaltete Wörter werden als Abrufübung ohne sichtbare Lösung angezeigt.
- Nach dem Aufdecken helfen für kuratierte Wörter Artikel, Mehrzahl und Beispielsätze beim Einprägen.
- Wörter ohne kuratierte Zusatzinformationen bleiben mit Definition und eigenem Beispielsatz wiederholbar.
- Bewertungen „Nochmal“, „Gewusst“ und „Leicht“ planen die nächste Wiederholung; „Nochmal“ setzt einen kurzen 10-Minuten-Abstand.
- Wiederholungen verändern keine Entdeckungs- oder Rätselstatistik.
- Review-Zeitpunkte werden im Spielstand gespeichert und beim Import validiert.

## Akzeptanzkriterien
- [x] PWA installierbar und offline nutzbar
- [x] Alle 220 Elemente funktionieren
- [x] Buchstabenrätsel zeigt _ für jeden Buchstaben
- [x] Definitions-Hinweis wird sofort angezeigt
- [x] Feier bei Abschluss
- [x] LocalStorage funktioniert
- [x] Export/Import funktioniert
- [x] Alle 27 Badges erreichbar (Test: Durchspielen im Reducer)
- [x] Sammlung-DAG-Graph zeigt entdeckte Elemente korrekt an
- [x] Element-Hervorhebung funktioniert und ist in Einstellungen ein-/ausschaltbar
- [x] Responsive auf Mobile, Tablet und Desktop
- [x] Wortschatz-Wiederholung mit persistiertem Zeitplan
- [x] Offline-Neuladen samt Sammlung und Vokabeltraining getestet
- [x] Sicherheitsheader und maskierbares Icon im Produktionsbuild getestet
