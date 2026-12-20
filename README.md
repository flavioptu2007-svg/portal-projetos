# Portal de projetos educacionais de História

Catálogo estático de jogos, atividades e ferramentas educacionais. A página
`index.html` reúne os links das atividades e carrega o assistente de IA.

## Executar localmente

Com Python 3 instalado, na raiz do repositório:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Abra http://localhost:8765. Para disponibilizar na rede da escola, configure
explicitamente o endereço de escuta e o acesso de rede conforme o ambiente.

## Integração com IA

O cliente `ia_api.js` usa `window.IA_API_BASE` quando configurado antes de seu
carregamento. Sem configuração, usa `https://ia-lab-api.onrender.com`.
Quando aberto em um endereço `192.168.*`, o código tenta usar a API local na
porta 8099. Outros endereços de rede podem exigir configuração explícita.

O cliente utiliza:

| Método | Rota | Finalidade |
| --- | --- | --- |
| GET | `/api/health` | Disponibilidade |
| POST | `/api/chat` | Conversa |
| POST | `/api/audio/tts` | Síntese de voz |

O servidor precisa permitir a origem do Portal via CORS. Credenciais de provedores
devem permanecer no backend. Testar geração exige configurar um provedor local ou
gratuito; não habilitar chamadas pagas automaticamente.

## Instalação e funcionamento offline

O service worker é registrado em contexto seguro, como HTTPS ou localhost.
O cache inicial inclui a página principal, o cliente `ia_api.js`, o manifesto e os ícones. As navegações
HTML usam rede primeiro e cache como alternativa. O cache não garante que todos os
scripts, recursos de atividades ou serviços de IA estejam disponíveis offline.

O corretor híbrido OMREdu tem um registro próprio limitado à sua página.
Depois de abrir os dois aplicativos online, cada um mantém seu cache ao atualizar
o outro. O modo local de leitura ainda depende do carregamento do OpenCV.

Para verificar a navegação offline nas duas ordens de abertura, use um ambiente
virtual com Playwright e execute na raiz do projeto

```bash
python -m pip install playwright
python -m playwright install chromium
python tools/check_offline.py
```

Se o Chromium já estiver instalado, defina `CHROME_PATH` com o caminho do executável
e pule a instalação do navegador.

Em um endereço IP da rede local via HTTP, o registro do service worker não ocorre.
Um atalho na tela inicial não comprova funcionamento offline.

## Verificação antes de publicar

- Abrir os links do catálogo e corrigir caminhos que retornem erro.
- Conferir manifesto, ícones e registro do service worker em contexto seguro.
- Abrir uma atividade online, desconectar a rede e verificar seus recursos.
- Confirmar mensagem de indisponibilidade quando o backend não responder.
- Usar dados fictícios na validação do assistente.

## Papel no ecossistema

Direção proposta para organizar o desenvolvimento; integrações futuras devem ser
validadas antes de serem anunciadas como disponíveis.

| Repositório | Responsabilidade |
| --- | --- |
| [IA-Lab-Monolito](https://github.com/flavioptu2007-svg/IA-Lab-Monolito) | Serviços reutilizáveis de IA, provedores, áudio e RAG. |
| [portal-projetos](https://github.com/flavioptu2007-svg/portal-projetos) | Acesso às atividades e jogos educacionais; já possui cliente da API IA-Lab. |

> **Nota (07/12/2026):** os repositórios `historiaia-copilot`, `historiaia-platform` e `IA-Lab-Enterprise` existem nesta conta, mas são privados — por isso os links retornam 404 para quem não tem acesso. As linhas foram removidas até que sejam tornados públicos. (Corrige a nota de 04/12/2026, que os tratava como inexistentes.)

Novas funcionalidades pedagógicas devem priorizar o Copilot; capacidades genéricas
de IA devem priorizar o Monolito. A comunicação entre aplicações deve usar contratos
de API documentados, evitando copiar implementações entre repositórios. Isso é uma
diretriz de evolução, não uma declaração de integração já concluída.

## Licença

A definir — este repositório ainda não tem arquivo `LICENSE` nem declaração de licença (verificado em 04/12/2026). O repositório `IA-Lab-Monolito` usa a licença MIT; padronizar com MIT é uma opção a confirmar antes de publicar.
