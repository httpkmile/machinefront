# ✋ GestureVision (Estudo de Detecção)

## 📌 Sobre o Projeto
Este projeto é um **estudo aprofundado de detecção geométrica e classificação em tempo real**, focado na portabilidade para dispositivos móveis. A aplicação captura o feed da câmera do celular de forma nativa e transmite o stream para ser computado no Back-End. O motor escaneia as marcações esqueléticas da mão (landmarks) em *milissegundos* e imediatamente reage renderizando a arte ou comando do gesto associado na interface do usuário (ex: 'Paz', 'Coração', 'Rock', etc.).

## 🚀 Tecnologias Utilizadas
A arquitetura foi desenhada buscando máxima eficiência no transporte e renderização das imagens:
* **FastAPI**: Back-end assíncrono para manipulação estrutural super rápida.
* **WebSockets (Vanilla)**: Utilizado puro no JavaScript para gerir um tunelamento bidirecional e veloz dos frames de vídeo com trava de congestionamento de rede (_Backpressure_).
* **MediaPipe & OpenCV**: O núcleo visual. O OpenCV processa as matrizes da imagem, enquanto o MediaPipe atua rastreando e vetorizando 21 micro-juntas diferentes nas mãos na mesma hora.
* **Scikit-learn (Joblib)**: Motor classificador base que usa o conhecimento importado das predições numéricas do esqueleto.
* **HTML/JS + Vanilla CSS**: Front-end blindado sem bibliotecas pesadas. Utiliza o conceito de _Glassmorphism_ em modo escuro com design *Mobile-First*.

## 🔮 Futuro do Projeto (Roadmap)
Apesar de já utilizarmos modelos e coordenadas para o mapeamento atual, eu **pretendo crescer substancialmente este projeto futuramente implementando muito mais usos da IA**. O foco das próximas atualizações será escalar a coleta (Machine Learning) para novas classes em cenários e iluminações variadas, construindo um cérebro inteligente cada vez maior e imersivo.

<br>
*(Aplicativo construído como laboratório de Computer Vision focado em Web Front)*
