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

    // read raw bytes for pdf-lib merger
    const buffers = await Promise.all(files.map(f => f.arrayBuffer()));
    const mergedBytes = await mergePdfs(buffers);
    // show preview using pdf.js at higher resolution
    const canvases = [];
    for (const buffer of buffers) {
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        const page = await pdf.getPage(1);
        const scale = window.devicePixelRatio || 2;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: context, viewport }).promise;
        canvases.push(canvas);
    }

    if (canvases.length === 2) {
        const c1 = canvases[0];
        const c2 = canvases[1];
        const combined = document.createElement('canvas');
        const scale = 1; // kein zusätzlicher Skalierungsfaktor für die Anzeige
        combined.width = (c1.width + c2.width) * scale;
        combined.height = Math.max(c1.height, c2.height) * scale;
        const ctx = combined.getContext('2d');
        ctx.drawImage(c1, 0, 0, c1.width * scale, c1.height * scale);
        ctx.drawImage(c2, c1.width * scale, 0, c2.width * scale, c2.height * scale);
        pages.appendChild(combined);
        showDownloadButton(mergedBytes);
    } else {
        canvases.forEach(c => pages.appendChild(c));
    }
}

// zeigt den Download-Button und hängt die Erzeugung der PDF an das Canvas
function showDownloadButton(data) {
    const btn = document.getElementById('download-btn');
    btn.style.display = 'inline-block';
    btn.onclick = () => downloadPdf(data);
}

function downloadPdf(bytes) {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'merged.pdf';
    a.click();
    URL.revokeObjectURL(url);
}

// Erzeugt eine A4-Hochformat-PDF mit den ersten Seiten nebeneinander ohne Skalierung
async function mergePdfs(buffers) {
    const { PDFDocument } = window.PDFLib;
    const outputPdf = await PDFDocument.create();
    const a4Width = 595.28; // pt
    const a4Height = 841.89;
    const page = outputPdf.addPage([a4Width, a4Height]);

    const docs = await Promise.all(buffers.map(b => PDFDocument.load(b)));
    const [p1] = await outputPdf.copyPages(docs[0], [0]);
    const [p2] = await outputPdf.copyPages(docs[1], [0]);

    // direkte Zeichnung ohne Skalierung; Positionierung nebeneinander
    const { width: w1, height: h1 } = p1.getSize();
    page.drawPage(p1, { x: 0, y: a4Height - h1, width: w1, height: h1 });
    page.drawPage(p2, { x: w1, y: a4Height - p2.getSize().height, width: p2.getSize().width, height: p2.getSize().height });

    return await outputPdf.save();
}
