"""
Inicia un servidor HTTP local y abre index.html en el navegador.
Uso: python run.py
"""
import http.server
import socketserver
import webbrowser
import os

PORT = 8000
DIR = os.path.dirname(os.path.abspath(__file__))

os.chdir(DIR)

Handler = http.server.SimpleHTTPRequestHandler
Handler.extensions_map.update({".js": "application/javascript"})

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    url = f"http://localhost:{PORT}/index.html"
    print(f"Servidor corriendo en {url}")
    print("Presiona Ctrl+C para detenerlo.")
    webbrowser.open(url)
    httpd.serve_forever()
