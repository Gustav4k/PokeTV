# Desenha o ícone (uma TV com botão de play, arte própria) para o Windows e o Android.
from pathlib import Path
from PIL import Image, ImageDraw

VERMELHO, ESCURO, AMARELO, BRANCO = (227, 53, 13, 255), (16, 18, 26, 255), (255, 203, 5, 255), (255, 255, 255, 255)

def tv(lado=1024):
    im = Image.new('RGBA', (lado, lado))
    d = ImageDraw.Draw(im)
    k = lado / 1024
    p = lambda *v: [x * k for x in v]
    d.line(p(360, 150, 512, 300, 664, 150), fill=BRANCO, width=int(46 * k), joint='curve')  # antenas
    d.rounded_rectangle(p(130, 280, 894, 830), radius=110 * k, fill=BRANCO)
    d.rounded_rectangle(p(200, 350, 824, 760), radius=60 * k, fill=ESCURO)
    d.polygon(p(430, 440, 430, 670, 640, 555), fill=AMARELO)
    d.rounded_rectangle(p(300, 830, 390, 890), radius=20 * k, fill=BRANCO)
    d.rounded_rectangle(p(634, 830, 724, 890), radius=20 * k, fill=BRANCO)
    return im

def fundo(lado, forma, escala):
    base = Image.new('RGBA', (lado, lado))
    d = ImageDraw.Draw(base)
    if forma == 'redondo': d.ellipse([0, 0, lado - 1, lado - 1], fill=VERMELHO)
    elif forma == 'quadrado': d.rounded_rectangle([0, 0, lado - 1, lado - 1], radius=lado * .18, fill=VERMELHO)
    n = int(lado * escala)
    base.alpha_composite(tv().resize((n, n), Image.LANCZOS), ((lado - n) // 2, (lado - n) // 2))
    return base

fundo(512, 'quadrado', .88).save('icon.png')
fundo(256, 'quadrado', .88).save('icon.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])

res = Path('android/app/src/main/res')
if res.exists():
    for nome, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
        pasta = res / f'mipmap-{nome}'
        fundo(int(48 * k), 'quadrado', .88).save(pasta / 'ic_launcher.png')
        fundo(int(48 * k), 'redondo', .72).save(pasta / 'ic_launcher_round.png')
        fundo(int(108 * k), None, .6).save(pasta / 'ic_launcher_foreground.png')
    (res / 'values/ic_launcher_background.xml').write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#E3350D</color>\n</resources>\n', encoding='utf-8')
    # tela de abertura: troca o logo padrão do Capacitor
    for arq in res.glob('drawable*/splash.png'):
        w, h = Image.open(arq).size
        tela = Image.new('RGBA', (w, h), ESCURO)
        n = min(w, h) // 3
        tela.alpha_composite(tv().resize((n, n), Image.LANCZOS), ((w - n) // 2, (h - n) // 2))
        tela.convert('RGB').save(arq)
print('ícones gerados')
