# Meu Amor

Experiencia interativa de Dia dos Namorados com portal de voz, fundo pixel art,
titulo em particulas WebGL, transicao de carregamento, storytelling por cenas
e trilha sonora gerada no navegador.

## Rodar localmente

Use um servidor local para liberar microfone e modulos JavaScript:

```powershell
npm install
python -m http.server 5173
```

Depois abra:

```text
http://localhost:5173
```

## Editar a historia

Os textos principais ficam em `js/content.js`, no objeto `storyData`.

Troque:

- `films` pelos filmes que voces viram juntos.
- `arts` pelos detalhes do quarto/atelie.
- `songs` pelos nomes das musicas de voces.

Para usar fotos ou posteres, coloque os arquivos em `assets/photos` e preencha
o campo `image`, por exemplo:

```js
image: "./assets/photos/filme-1.jpg"
```

## Vozes

O validador usa reconhecimento de fala do navegador e uma assinatura acustica
local salva no `localStorage`. E romantico e funcional para a experiencia, mas
nao deve ser tratado como biometria de seguranca.

## Direcao visual

O fundo e uma sequencia de cenas pixel art geradas em baixa resolucao pelo
`PixelWorld` em `js/app.js`:

- entrada noturna com lago e particulas;
- shopping claro inspirado na referencia, com teto de vidro, ZARA, vitrines,
  poltronas centrais, mesa, planta e piso polido;
- cinema com marquee, posteres e fileiras de assentos;
- quarto/atelie com quadros, cavalete e mesa de tintas;
- praia noturna com fogos de artificio;
- varanda final com campo verde, petalas rosas e a frase
  "Você é minha maior aventura".

O titulo `Fale eu te amo e entre` combina:

- texto base pixelado em HTML/CSS;
- particulas WebGL que voltam ao texto e repelem com o mouse;
- paleta noturna com dourado, rosa e teal.

Leia o pipeline completo em `docs/3d-pipeline.md`.
