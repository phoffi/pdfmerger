// pdf.js setzt workerSrc automatisch (ab Version 2.0).
// Wir benutzen die Standardkonfiguration.

const dropArea = document.getElementById('drop-area');
const pages = document.getElementById('pages');

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, preventDefaults, false);
});

['dragenter', 'dragover'].forEach(eventName => {
    dropArea.addEventListener(eventName, () => dropArea.classList.add('highlight'), false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, () => dropArea.classList.remove('highlight'), false);
});

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length < 2) {
        alert('Bitte mindestens zwei PDF-Dateien ablegen.');
        return;
    }
    // beschränke auf 2 Dateien (die ersten beiden)
    const pdfFiles = Array.from(files).slice(0, 2);
    loadAndRender(pdfFiles);
}

dropArea.addEventListener('drop', handleDrop, false);

async function loadAndRender(files) {
    dropArea.style.display = 'none';
    pages.innerHTML = '';
    const btn = document.getElementById('download-btn');
    if (btn) btn.style.display = 'none';

    const canvases = [];
    for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({data: arrayBuffer}).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({scale: 1});
        // Rendere Seite auf temporärem Canvas
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({canvasContext: context, viewport}).promise;
        canvases.push(canvas);
    }

    // Erstelle ein kombiniertes Canvas, das die beiden Seiten nebeneinander
    if (canvases.length === 2) {
        const c1 = canvases[0];
        const c2 = canvases[1];
        const combined = document.createElement('canvas');
        const scale = 1; // nicht skalieren, wir konvertieren später direkt in PDF-Punkte
        combined.width = (c1.width + c2.width) * scale;
        combined.height = Math.max(c1.height, c2.height) * scale;
        const ctx = combined.getContext('2d');
        ctx.drawImage(c1, 0, 0, c1.width * scale, c1.height * scale);
        ctx.drawImage(c2, c1.width * scale, 0, c2.width * scale, c2.height * scale);
        pages.appendChild(combined);
        showDownloadButton(combined);
    } else {
        canvases.forEach(c => pages.appendChild(c));
    }
}

// zeigt den Download-Button und hängt die Erzeugung der PDF an das Canvas
function showDownloadButton(canvas) {
    const btn = document.getElementById('download-btn');
    btn.style.display = 'inline-block';
    btn.onclick = () => createPdf(canvas);
}

// Erzeugt eine A4-Hochformat-PDF aus dem übergebenen Canvas
function createPdf(canvas) {
    // jsPDF exportiert in Punkten (pt). Ein Pixel entspricht etwa 0.75 pt (96dpi vs 72dpi).
    const pxToPt = 0.75;
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    const imgData = canvas.toDataURL('image/png');

    const imgWidth = canvas.width * pxToPt;
    const imgHeight = canvas.height * pxToPt;

    // Zeichne das Bild bei (0,0). Es wird nicht skaliert, nur umgerechnet.
    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    pdf.save('merged.pdf');
}
