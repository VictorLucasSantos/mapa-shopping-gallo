# Mapa Mega Moda — versão completa

App de mapa das lojas do Mega Moda (Shopping Gallo, Goiânia): busca por loja/produto, rota até a loja,
posição por QR Code, GPS por prédio, painel de lojistas, estatísticas e editor de planta.

## Arquivos

| Arquivo | Para quê |
|---|---|
| `index.html` | App do cliente (PWA instalável) |
| `admin.html` | Painel: lojistas, estatísticas, editor de planta, QR Codes |
| `core.js` | Núcleo compartilhado (planta, rotas, QR, dados) |
| `camera.js` | Navegar (mapa que gira ou câmera): seta no chão guiada pela bússola, passos e QR |
| `regiao.js` | Visão Região: prédios no lugar certo, ruas em volta e caminho a pé entre eles |
| `regiao-dados.js` | Ruas, nomes e caminhos (© colaboradores do OpenStreetMap, ODbL), gerado por `gerar_regiao.py` |
| `config.js` | **Você edita**: URL e chave pública do Supabase |
| `lojas-data.js` | Lojas embutidas (reserva offline) — gerado por `build.py` |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | PWA (instalar / abrir sem internet) |
| `supabase.sql` | Tabelas, regras de segurança (RLS) e funções |
| `seed.sql` | Carga das 684 lojas no banco — gerado por `build.py` |
| `atualizar_lojas.py`, `build.py`, `lojas.txt` | Reler o site megamoda.com.br e regenerar os dados |

## Instalação (uns 15 minutos)

1. **Supabase** — crie um projeto grátis em supabase.com.
   - SQL Editor → cole e rode `supabase.sql`; depois cole e rode `seed.sql`.
   - Project Settings → API: copie a *Project URL* e a chave *publishable* (ou *anon*).
2. **config.js** — cole a URL e a chave. Nunca use a chave *secret/service_role* aqui.
3. **GitHub Pages** — suba todos os arquivos desta pasta num repositório e ative o Pages (HTTPS é obrigatório para GPS e instalação).
4. **Administrador** — abra `admin.html`, clique em *Criar conta* e depois rode no SQL Editor:
   ```sql
   insert into public.perfis (user_id, papel)
   select id, 'admin' from auth.users where email = 'SEU_EMAIL'
   on conflict (user_id) do update set papel = 'admin';
   ```
   Saia e entre de novo no painel: aparecem as abas Lojas, Estatísticas, Planta e QR Codes.
5. **Authentication → URL Configuration** no Supabase: ponha o endereço do site em *Site URL* (o link de confirmação de e-mail volta para lá).

Sem preencher o `config.js` o app funciona em modo estático (dados embutidos, sem painel de lojista nem estatísticas).

## Dia a dia

- **Lojista**: cria conta no painel → você vincula a loja ao e-mail dele (aba Lojas → Vincular). Ele edita descrição, produtos/palavras-chave, promoção, WhatsApp e Instagram. Nome, endereço, segmentos e destaque (★) só o administrador altera.
- **Planta real**: aba Planta → envie a foto/planta do piso → arraste cada corredor para o lugar → informe o comprimento real de um corredor (escala) → Salvar. Pisos sem planta desenhada continuam no esquema automático.
- **QR Codes**: aba QR Codes → confira o endereço do app → Imprimir → cole cada etiqueta no ponto indicado (entrada, início/meio/fim de cada corredor). Os quadradinhos pretos no editor de planta mostram onde cada QR fica.
- **Atualizar lojas a partir do site**: `pip install requests && python atualizar_lojas.py && python build.py`, publique o `lojas-data.js` novo e rode o `seed.sql` novo (não apaga o que os lojistas editaram).

## Limites conhecidos

- Região: o prédio é o que o OpenStreetMap chama de "Shopping Galo". A rua da entrada de cada prédio vem do endereço; confira no local. Se for outra, mude `rua` em `gerar_regiao.py`, rode o script e suba a versão do cache em `sw.js`.
- O crédito "© colaboradores do OpenStreetMap" na visão Região é exigido pela licença dos dados: não remova.
- A parte Supabase foi testada com um servidor simulado (login, leitura, edição, estatísticas, eventos); o `supabase.sql` ainda não rodou num projeto real — confira a primeira execução.
- As coordenadas GPS dos prédios são aproximadas até você gravar a entrada de cada um (aba Planta → GPS do prédio).
- Lojas com endereço "Rua 01–21" foram atribuídas ao Mega Moda Park e "Via Pirulito/Caramelo" ao Mini Moda por dedução; confira no local.
- Estatísticas não guardam dados pessoais: só um identificador aleatório por aparelho, termos buscados e lojas abertas.
- Uso comercial dos dados e da marca depende de autorização do Grupo Mega Moda.


## Novidades

### Painel: componentes do site (cache v27)

O painel usa os mesmos componentes do mapa: placa com o número do box (calculada por `MM.refOf`), chips de filtro com contagem, campo de busca, abas com a atual em dourado, botões, comandos de zoom e ícones de traço no lugar dos emojis. Os ícones ficam em `ICO`, no `admin.html`; os de marco vêm de `MM.MTI`.

### Painel: lojas, estatísticas e visual (cache v26)

- **Lojas:** filtros com contagem (boxes vagos, sem WhatsApp, sem produtos, sem lojista, em destaque), "Mostrar mais", "Baixar planilha" (preencha e reimporte), confirmação antes de marcar vago ou ocupado, e edição no topo com "Fechar".
- **Estatísticas:** gráfico com todos os dias do período, datas e maior dia.
- **Planta:** "Remover imagem" e "Detectar formas" só aparecem com imagem de fundo; "Voltar ao esquemático", só com planta personalizada.
- Visual igual ao do site (fonte Archivo, placa chapada, cantos retos); abas e "Editar" funcionam pelo teclado.

### Painel revisto (cache v25)

- Editor de planta: nomes das lojas legíveis e sem sobreposição (apareciam como tarjas pretas). O desenho vem do `core.js`: ao mudar cor ou classe do mapa, confira também o `admin.html`.
- Trocar de aba não descarta a planta sem salvar; tamanho das lojas e largura do corredor ajustados pelo teclado também contam como mudança; "Desvincular" aparece logo após vincular o lojista.

### Nomes das ruas na Região (cache v24)

- O nome da rua da entrada aparece no trecho mais perto da porta e, no celular, a placa do prédio não cobre essa rua. Ruas que vinham por extenso no OpenStreetMap ficaram com o número (Rua 227, Rua 62).

### Região com as ruas (cache v23)

- Aba **Região**: o shopping no lugar certo, com as ruas em volta. Tocar no prédio abre o mapa das lojas. Funciona sem internet e sem mensalidade.
- Posição dos prédios corrigida (era usada pelo GPS e estava errada em centenas de metros).
- Mapa em 3D (botão 3D/2D, girar ⟲ ⟳)
- Minha lista: várias lojas, ordem da mais perto à mais longe, rota única e Navegar por parada
- Ícones por tipo de loja e nova interface (busca, categorias, barra inferior)

- Busca tolerante a erros de digitação (Fuse.js, `fuse.min.js` local) e link direto por loja: `index.html?loja=slug`
- Boxes vagos: status "vaga" em `lojas` (dourado no mapa, botão "Tenho interesse" via `whatsLocacao` em `config.js`)
- Painel: marcar vago/ocupado, criar box vago e importar CSV. **Rode o `supabase.sql` de novo** (é idempotente) para criar as colunas `status`/`locacao_info`, os tipos de evento `link`/`locacao` e a visão `metricas_busca`.

- Identidade visual do Shopping Gallo (vinho, vermelho e dourado; fonte Archivo servida do próprio site), temas claro, escuro e alto contraste, ícones em SVG. O logo é carregado de regiaoda44.com; se estiver fora do ar, aparece o selo "G".
- Marcos de referência (banheiro, escada rolante, elevador, entrada, informações, alimentação, caixa eletrônico): no painel, aba Planta → "Marcos de referência". Salvos na hora e exibidos em 2D e 3D.
- Painel, aba Lojas: botão "Carregar lojas de exemplo da Shopping Gallo" (não altera lojas já existentes).

### Dezembro de 2026 (v10)

- Visual e correções do Mega Moda Mapa trazidos para cá, com as cores do Gallo.
- Passo a passo com lojas de referência ("Perto da loja X, vire à direita"), tirado do cadastro de lojas.
- Um passo por vez no celular, com o trecho destacado no mapa (2D e 3D). No computador, toque num passo da lista.
- Voltar do celular (botão ou gesto) fecha uma tela por vez e só sai do app quando resta o mapa.
- Enviar loja, rota ou lista por link e QR Code: `?loja=slug`, `?loja=slug&rota=1` e `?lista=slug,slug`. O gerador é o `qr.js`, sem biblioteca externa.
- "Onde parei" (tela Onde estou, com atalho na tela inicial) e buscas recentes: ficam só no aparelho (`gallo_parei` e `gallo_rec` no localStorage).
- "Me encontre aqui" (tela Onde estou): link e QR Code com a posição marcada, `#encontro-<prédio>~<andar>~x~y`. O trecho depois do `#` não vai ao servidor; nada é gravado no banco nem nas estatísticas.
- Lojas favoritas: coração na ficha, com atalho na tela inicial. Separadas da Minha lista e só no aparelho (`gallo_fav`).
- Instruções faladas: botão de som no passo a passo, desligado por padrão (`gallo_voz`). Usa a voz em português do aparelho; sem ela, o botão não aparece.
- Ofertas no caminho: cada passo avisa das lojas com promoção cadastrada que ficam naquele trecho. Sem promoção, nada aparece.
- Foco na rota: as outras lojas recuam no mapa; ficam acesas a de destino e as citadas no passo. O primeiro passo enquadra a rota inteira, e a chegada aproxima da loja.
- Busca: as palavras procuradas aparecem marcadas no nome e no tipo da loja.
- Visual "Placa de sinalização": dourado marca o lugar (andar atual e box escolhido, na ficha e no mapa), a cor escura é a placa (números e comandos) e a cor de ação fica só na ação principal.
- Rota acesa: com uma rota aberta (ou a Minha lista), o mapa perde a cor e escurece; ficam acesos o caminho, o destino e as lojas citadas nos passos. No alto contraste o fundo continua claro.
- `.github/workflows/manter-supabase.yml` consulta o banco a cada 3 dias para o plano gratuito não pausar o projeto. Se ele já estiver pausado, a tarefa falha até alguém reativar.

## Apresentar e usar em totem

- **Apresentação:** `?apresentar=1` mostra sozinha busca, rota, 3D, lista, "Onde parei" e painel. Setas do teclado ou do passador avançam; tocar no mapa pausa. Não grava nada no aparelho nem conta nas estatísticas. Os passos de boxes disponíveis e de destaques só entram se houver algum cadastrado.
- **Totem:** `?totem=1#qr-<código>` numa tela no local, com o código da etiqueta daquele ponto (painel, aba QR Codes); sem código, as rotas saem da entrada. Volta ao início após 60 s parado (`&espera=90` muda o tempo). A rota passa para o celular por QR Code e já sai do ponto do totem. Abra em tela cheia (F11 ou modo quiosque do navegador) e confira se o teclado na tela aparece ao tocar na busca.
- **Boxes disponíveis:** o filtro aparece quando há loja com status "vaga".
- **Destaques e promoções:** o bloco da tela inicial aparece quando há loja marcada como destaque ou com promoção.
- **Prévia do link:** imagem `previa.jpg` (1200 × 630) e etiquetas `og:` no `index.html`. O WhatsApp guarda a prévia antiga por um tempo.
- Os dois modos ficam em `extras.js`, baixado só quando são usados.
