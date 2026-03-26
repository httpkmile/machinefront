import os
import cv2
import json
import base64
import numpy as np

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import uvicorn
from core.processor import GestureProcessor

app = FastAPI()

app.mount("/static", StaticFiles(directory="static"), name="static")

os.makedirs("assets", exist_ok=True)
app.mount("/assets", StaticFiles(directory="assets"), name="assets")

@app.get("/")
async def get():
    with open(os.path.join("static", "index.html"), "r", encoding="utf-8") as file:
        return HTMLResponse(file.read())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    processor = GestureProcessor()
    
    try:
        while True:
            data = await websocket.receive_text()
            
            if "," in data:
                base64_data = data.split(",")[1]
            else:
                base64_data = data

            try:
                img_bytes = base64.b64decode(base64_data)
                np_arr = np.frombuffer(img_bytes, np.uint8)
                frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

                if frame is not None:
                    processed_frame, labels, _ = processor.process_frame(frame, draw_landmarks=True)
                    
                    gesture_img_name = None
                    if labels:
                        # Pega o gesto da mão de maior probabilidade para definir a imagem
                        melhor_gesto = max(labels, key=lambda x: x['probability'])['gesture']
                        
                        # Verifica se o usuario realmente tem esse arquivo salvo em na pasta assets
                        caminho_foto = os.path.join("assets", f"{melhor_gesto}.png")
                        if os.path.exists(caminho_foto):
                            gesture_img_name = f"{melhor_gesto}.png"
                        else:
                            gesture_img_name = None # Protege contra imagens quebradas na tela (ex: hangloose faltante)

                    _, buffer = cv2.imencode('.jpg', processed_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 65])
                    response_b64 = base64.b64encode(buffer).decode('utf-8')

                    response = {
                        "image": "data:image/jpeg;base64," + response_b64,
                        "labels": labels,
                        "gesture_image": gesture_img_name
                    }
                    await websocket.send_text(json.dumps(response))
                else:
                    await websocket.send_text(json.dumps({"error": "Failed to decode frame"}))

            except Exception as e:
                pass

    except WebSocketDisconnect:
        processor.close()
    except Exception as e:
        processor.close()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=True)
