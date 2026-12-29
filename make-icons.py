# Gera os ícones do Windows e do Android a partir de logo.png (desenho próprio, 1024x1024).
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

AZUL, ESCURO = '#2455c3', (16, 18, 26, 255)
LOGO = Image.open('logo.png').convert('RGBA')

def logo(lado):
    return LOGO.resize((lado, lado), Image.LANCZOS)

def redondo(lado):
    mascara = Image.new('L', (lado * 4, lado * 4))
    ImageDraw.Draw(mascara).ellipse([0, 0, lado * 4 - 1, lado * 4 - 1], fill=255)
    im = logo(lado)
    im.putalpha(ImageChops.multiply(im.getchannel('A'), mascara.resize((lado, lado), Image.LANCZOS)))
    return im

def centrado(largura, altura, lado, cor=(0, 0, 0, 0)):
    tela = Image.new('RGBA', (largura, altura), cor)
    tela.alpha_composite(logo(lado), ((largura - lado) // 2, (altura - lado) // 2))
    return tela

logo(512).save('icon.png')
logo(256).save('icon.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])

res = Path('android/app/src/main/res')
if res.exists():
    for nome, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
        pasta = res / f'mipmap-{nome}'
        logo(int(48 * k)).save(pasta / 'ic_launcher.png')
        redondo(int(48 * k)).save(pasta / 'ic_launcher_round.png')
        # ícone adaptativo: o launcher mostra os 72dp do meio dos 108dp
        centrado(int(108 * k), int(108 * k), int(72 * k)).save(pasta / 'ic_launcher_foreground.png')
    (res / 'values/ic_launcher_background.xml').write_text(
        f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{AZUL}</color>\n</resources>\n', encoding='utf-8')
    # tela de abertura: troca o logo padrão do Capacitor
    for arq in res.glob('drawable*/splash.png'):
        w, h = Image.open(arq).size
        centrado(w, h, min(w, h) // 3, ESCURO).convert('RGB').save(arq)
print('ícones gerados')
