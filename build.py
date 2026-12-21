"""Genera index.html da index.src.html inserendo il simbolo del logo. Uso: python3 build.py"""
import pathlib
h=pathlib.Path('index.src.html').read_text();pathlib.Path('index.html').write_text(h.replace('%%LOGO%%',pathlib.Path('logo.txt').read_text()))
print('index.html aggiornato')
