#!/usr/bin/env python3
"""
Servidor HTTP simple para Neon Pong
"""

import http.server
import socketserver
import os

PORT = 3000

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

os.chdir(os.path.dirname(os.path.abspath(__file__)))

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"🎮 NEON PONG 80s - Servidor iniciado")
    print(f"🌐 Abre tu navegador en: http://localhost:{PORT}")
    print(f"⏹️  Presiona Ctrl+C para detener")
    print()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n👋 Servidor detenido")
