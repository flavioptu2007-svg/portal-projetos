"""Verifica no Chromium se o portal e o OMREdu funcionam offline na mesma origem."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORTAL = ("index.html", "sw.js")
OMR = ("omredu_corretor_hibrido.html", "sw_omredu.js")


def verificar(browser, origem, ordem):
    with browser.new_context() as ctx:
        ctx.route("**/*", lambda rota: rota.continue_() if rota.request.url.startswith(origem) else rota.abort())
        pagina = ctx.new_page()
        erros = []
        pagina.on("pageerror", lambda erro: erros.append(str(erro)))
        titulos = {}
        for nome, script in ordem:
            pagina.goto(origem + nome)
            pagina.wait_for_function(
                """script => {
                    const worker = navigator.serviceWorker.controller;
                    return worker?.state === 'activated' &&
                           worker.scriptURL === new URL(script, location.href).href;
                }""", arg=script, timeout=60000
            )
            titulos[nome] = pagina.title()
            if len(titulos) == 1:
                pagina.evaluate("caches.open('outra-aplicacao')")
        escopos = pagina.evaluate("""async () => (await navigator.serviceWorker.getRegistrations())
            .map(r => r.scope).sort()""")
        assert escopos == [origem, origem + OMR[0]], escopos
        assert pagina.evaluate("caches.has('outra-aplicacao')"), "Cache alheio removido"
        assert titulos[PORTAL[0]] != titulos[OMR[0]]
        ctx.set_offline(True)
        for nome, _ in ordem:
            resposta = pagina.goto(origem + nome)
            assert resposta.ok and resposta.from_service_worker, nome
            assert pagina.title() == titulos[nome], nome
            if nome == PORTAL[0]:
                assert pagina.evaluate("typeof window.IAApi?.injectWidget === 'function'")
            if nome == OMR[0]:
                assert pagina.evaluate("typeof registerSW === 'function'")
                assert pagina.evaluate("async () => (await fetch('./omredu_claude.js')).ok")
        assert not erros, erros
        print("OK offline:", " → ".join(titulos))


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as servidor, sync_playwright() as pw:
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        origem = f"http://127.0.0.1:{servidor.server_port}/"
        with pw.chromium.launch(executable_path=os.getenv("CHROME_PATH")) as chrome:
            for ordem in [(PORTAL, OMR), (OMR, PORTAL)]:
                verificar(chrome, origem, ordem)
        servidor.shutdown()
