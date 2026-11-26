# Thor: Ragnarok — Fã-site

Site de fã inspirado no filme **Thor: Ragnarok** (2017), com visual de tempestade, raios que reagem ao clique e um martelo 3D. É um projeto de estudo e portfólio, feito para treinar animação, 3D no navegador e interfaces imersivas.

> Projeto de fã, sem fins lucrativos. Thor, Ragnarok e os personagens são marcas da Marvel Studios / The Walt Disney Company. O site não é afiliado nem endossado por elas. Cinemas, sessões e preços da área de ingressos são fictícios e nenhuma compra real é feita.

## O que o site tem

- **Hero** com vídeo de fundo, título em letras animadas e botão para os ingressos
- **Trailer** com player próprio
- **Sobre**, com frases do filme que aparecem ao rolar e uma frase aleatória no rodapé
- **Personagens**: carrossel com 8 personagens (Thor, Odin, Loki, Hela, Heimdall, Valquíria, Grandmaster e Hulk), com barras de Força, Poder e Astúcia
- **Mundos**: Asgard, Sakaar e Bifrost, cada um com sua paleta e sua cena
- **Ficha técnica**: contadores animados, elenco, equipe, duração, classificação, estreia e prêmios
- **Ingressos (demo)**: escolha de cinema, formato, data, sessão e poltronas, com resumo e um cartão de ingresso animado com QR code
- **Efeitos**: raios no fundo, cursor em forma de martelo, martelo 3D e sons de trovão (só nos cliques da Hero e no impacto do martelo)
- **Responsivo**: testado em 360 px, 390 px e 768 px, sem rolagem horizontal

## Tecnologias

- **HTML5** semântico e **CSS3** (variáveis, Grid, Flexbox, `clamp()` e media queries)
- **JavaScript** puro, sem framework
- **GSAP + ScrollTrigger** para as animações
- **three.js** (WebGL) com o martelo em `.glb`
- Fontes **Gravitas One**, **Bebas Neue** e **Roboto Mono**

## Como rodar

Não precisa de build. Como o 3D usa módulos ES, abra o site por um servidor local (e não direto pelo arquivo):

```bash
# dentro da pasta do projeto
python3 -m http.server 8000
# abra http://localhost:8000
```

Ou use a extensão Live Server do VS Code.

## Estrutura

```
index.html
css/         style.css (base) e secoes.css (mundos, ficha, ingressos, rodapé)
js/          main.js, personagens.js, secoes.js, raios.js, scene.js (3D)
assets/      imagens, fontes, vídeos, áudios e o modelo do martelo
```

## Publicação

Site estático, publicado na Vercel sem build command.

## Autor

**Douglas Rigol** — desenvolvedor front-end, Torres – RS
[linkedin.com/in/douglas-rigol](https://linkedin.com/in/douglas-rigol)
