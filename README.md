# pdfmerger

Ein einfaches Web‑Tool zum Nebeneinanderstellen von zwei PDF‑Seiten (z. B. Deutschlandticket) auf einer A4‑Seite.

## Funktionsweise

Ziehen Sie zwei PDF‑Dateien per Drag & Drop auf die Webseite. Die erste Seite jeder Datei wird geladen und nebeneinander auf einer A4‑Hochformatseite dargestellt (ohne Skalierung der Eingangsseiten). Die Vorschau nutzt eine höhere Auflösung, und das Ergebnis‑PDF wird mit `pdf-lib` direkt aus den Quellseiten zusammengesetzt – dadurch bleibt die ursprüngliche Qualität erhalten. Anschließend erhalten Sie einen Button zum Herunterladen der neuen PDF-Datei.

Das Projekt besteht lediglich aus statischen Dateien und kann lokal mit einem einfachen HTTP‑Server (z. B. `python -m http.server`) ausgeführt werden.
