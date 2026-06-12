# Direcao Pixel Art

Objetivo: transformar a experiencia em uma narrativa pixel art romantica, com
titulo em particulas WebGL e fundos low-res animados que mudam conforme a pessoa
desce pela historia.

## Regras visuais

- Renderizar o fundo em resolucao interna baixa e escalar com nearest-neighbor.
- Usar paletas controladas por cena: shopping claro, cinema roxo escuro,
  atelie quente, praia noturna e campo verde.
- Trabalhar em camadas: ceu, arquitetura, planos medios, objetos principais,
  personagens e particulas.
- Animar em loops discretos: brilho das estrelas, nuvens lentas, reflexo no
  lago, fogos, petalas e particulas pequenas.
- Evitar degrades suaves na arte principal; usar blocos, faixas e dithering.

## Cenas

1. Entrada: noite, lago, lua e casa pequena para o portal de voz.
2. Shopping: referencia da foto em pixel art, com teto de vidro em perspectiva,
   loja ZARA a direita, poltronas no centro, mesa, planta, pessoas pequenas e
   piso polido com reflexos.
3. Cinema: marquee, parede de posteres para os filmes e fileiras de assentos.
4. Atelie: quarto artistico com quadros, cavalete, janela e mesa de tintas.
5. Praia: noite com mar, areia e fogos de artificio.
6. Final: varanda com campo verde, petalas rosas, um gato, um lobo e a frase
   "Você é minha maior aventura".

## Titulo

O texto `Fale eu te amo e entre` fica em duas camadas:

- uma base pixelada legivel em HTML/CSS;
- uma camada WebGL com particulas coloridas que retornam ao texto e repelem com
  o mouse.

## Proxima evolucao

Se quisermos trazer Aseprite/Blender depois:

- Aseprite: criar tilemaps de 320x180 com camadas separadas para cada cena.
- Blender: montar diorama low-poly com camera ortografica e render em baixa
  resolucao, mantendo texturas pixeladas e sem antialias.
- Exportar sprites/camadas e substituir os desenhos procedurais do `PixelWorld`.
