const webcamElement = document.getElementById('webcam');
const streamImg = document.getElementById('stream');
const canvasElement = document.getElementById('canvas');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const flipBtn = document.getElementById('flip-btn');
const overlay = document.getElementById('loading-overlay');
const resultsList = document.getElementById('labels-list');
const gestureAsset = document.getElementById('gesture-asset');

let ws;
let sendInterval;
let isStreaming = false;
let isWaitingForResponse = false; // Backpressure para não afogar o servidor
let currentFacingMode = "user"; // "user" = Frontal, "environment" = Traseira

async function startCamera() {
    try {
        if (webcamElement.srcObject) {
            webcamElement.srcObject.getTracks().forEach(track => track.stop());
        }

        const constraints = {
            video: {
                facingMode: currentFacingMode,
                width: { ideal: 640 },
                height: { ideal: 480 }
            }
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        webcamElement.srcObject = stream;
        
        webcamElement.onloadedmetadata = () => {
            canvasElement.width = webcamElement.videoWidth;
            canvasElement.height = webcamElement.videoHeight;
        };

        isStreaming = true;
        startBtn.style.display = 'none';
        stopBtn.style.display = 'flex';
        flipBtn.style.display = 'flex';
        overlay.classList.add('active');

        if (!ws || (ws.readyState !== WebSocket.OPEN && ws.readyState !== WebSocket.CONNECTING)) {
            connectWebSocket();
        } else {
            overlay.classList.remove('active');
        }
    } catch (error) {
        console.error("Erro ao acessar a câmera:", error);
        alert("Permissão de câmera negada ou dispositivo não suportado. Verifique se no celular o acesso é HTTPS. " + error.message);
    }
}

startBtn.addEventListener('click', startCamera);

flipBtn.addEventListener('click', () => {
    // Alterna o estado da variavel principal para trocar on-the-fly
    currentFacingMode = currentFacingMode === "user" ? "environment" : "user";
    startCamera(); // reinicia a captura com a nova camera
});

stopBtn.addEventListener('click', () => stopStreaming());

function stopStreaming() {
    isStreaming = false;
    
    if (sendInterval) clearInterval(sendInterval);
    if (ws) ws.close();
    ws = null; // reseta socket para renovar certinho no start da cam
    
    if (webcamElement.srcObject) {
        const tracks = webcamElement.srcObject.getTracks();
        tracks.forEach(track => track.stop());
    }

    streamImg.src = '';
    startBtn.style.display = 'flex';
    stopBtn.style.display = 'none';
    flipBtn.style.display = 'none';
    overlay.classList.remove('active');
    
    resultsList.innerHTML = '<li class="empty-state">Nenhuma mão na tela</li>';
    gestureAsset.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='%231e293b'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2364748b' font-family='sans-serif' font-size='14'>Sem Gesto</text></svg>";
}

function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let host = window.location.host;
    ws = new WebSocket(`${protocol}//${host}/ws`);

    ws.onopen = () => {
        console.log("Conectado ao servidor WebSocket");
        overlay.classList.remove('active');
        sendInterval = setInterval(captureAndSend, 45); 
    };

    ws.onmessage = (event) => {
        isWaitingForResponse = false; // Libera o envio quando chega o log do processador
        const data = JSON.parse(event.data);
        if (data.image) streamImg.src = data.image;
        if (data.labels) updateLabels(data.labels);

        if (data.gesture_image) {
            const newSrc = `/assets/${data.gesture_image}`;
            if (!gestureAsset.src.endsWith(newSrc)) gestureAsset.src = newSrc;
        } else {
             gestureAsset.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='%231e293b'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2364748b' font-family='sans-serif' font-size='14'>Sem Gesto</text></svg>";
        }
    };

    ws.onerror = (error) => console.error("Erro WebSocket:", error);

    ws.onclose = () => {
        console.log("WebSocket Fechado");
        if(isStreaming) {
            setTimeout(connectWebSocket, 2000);
            overlay.classList.add('active');
            const el = overlay.querySelector('p');
            if(el) el.innerText = "Reconectando...";
        }
    };
}

function captureAndSend() {
    if (!isStreaming || !ws || ws.readyState !== WebSocket.OPEN) return;
    if (isWaitingForResponse) return; // Aborta envio se a rede/API estiver lagando
    
    isWaitingForResponse = true; // Bloqueia ate receber retorno
    
    const ctx = canvasElement.getContext('2d');
    ctx.drawImage(webcamElement, 0, 0, canvasElement.width, canvasElement.height);
    const dataURL = canvasElement.toDataURL('image/jpeg', 0.4); // Qualidade 40% p/ trafego mais "liso"
    ws.send(dataURL);
}

function updateLabels(labels) {
    if (!labels || labels.length === 0) {
        resultsList.innerHTML = '<li class="empty-state">Nenhuma mão na tela</li>';
        return;
    }

    resultsList.innerHTML = '';
    labels.forEach(label => {
        const li = document.createElement('li');
        const handSpan = document.createElement('span');
        handSpan.innerText = label.hand === 'Right' ? 'Direita' : 'Esquerda';
        const infoDiv = document.createElement('div');
        const gestureSpan = document.createElement('strong');
        gestureSpan.innerText = label.gesture;
        const probSpan = document.createElement('span');
        probSpan.className = 'label-badge';
        probSpan.innerText = `${(label.probability * 100).toFixed(0)}%`;
        
        infoDiv.appendChild(gestureSpan);
        infoDiv.appendChild(document.createTextNode(' '));
        infoDiv.appendChild(probSpan);
        li.appendChild(handSpan);
        li.appendChild(infoDiv);
        resultsList.appendChild(li);
    });
}
