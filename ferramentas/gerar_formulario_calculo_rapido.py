"""Cria assets/formulario-calculo-rapido.xlsx a partir de data/formulario-calculo-rapido.js.

Uso, na raiz do projeto: pip install xlsxwriter && python ferramentas/gerar_formulario_calculo_rapido.py
"""
import json
from pathlib import Path

import xlsxwriter

raiz = Path(__file__).resolve().parent.parent
texto = (raiz / "data/formulario-calculo-rapido.js").read_text(encoding="utf-8")
form = json.loads(texto[texto.index("= {") + 2:].strip().rstrip(";"))

secoes = list(form["secoes"])
for i in range(1, form["limiteRecebidos"] + 1):
    secoes.append({"titulo": f"Benefício recebido {i} (preencha só se houver)", "campos": [
        {**c, "rotulo": f"Recebido {i}: {c['rotulo']}"} for c in form["camposRecebido"]]})

livro = xlsxwriter.Workbook(raiz / "assets/formulario-calculo-rapido.xlsx")
livro.set_properties({"title": "Formulário para cálculo judicial", "author": "ContadJus"})
f = lambda **k: livro.add_format({"font_name": "Calibri", "font_size": 11, "valign": "vcenter", "text_wrap": True, **k})
titulo = f(bold=True, font_size=16, font_color="#002B66", text_wrap=False)
texto_f = f(font_color="#334155")
secao = f(bold=True, font_size=12, bg_color="#002B66", font_color="#FFFFFF")
rotulo = f(border=1, border_color="#CBD5E1")
obrig = f(border=1, border_color="#CBD5E1", bold=True)
dica = f(border=1, border_color="#CBD5E1", font_color="#475569", font_size=10)
# Texto puro: o Excel não troca dia por mês nem apaga zeros à esquerda.
resposta = f(border=1, border_color="#94A3B8", bg_color="#FFF9E5", num_format="@", locked=False, align="left")

aba = livro.add_worksheet("Formulário")
aba.hide_gridlines(2)
aba.set_column("A:A", 46)
aba.set_column("B:B", 38)
aba.set_column("C:C", 62)
aba.set_row(0, 28)
aba.write("A1", "Formulário para cálculo judicial", titulo)
aba.merge_range("A2:C2", "Preencha só a coluna amarela e salve o arquivo. Os campos em negrito são obrigatórios. "
                "Escreva as datas como 15/03/2022 e os valores como 2.345,67. Se não souber, deixe em branco.", texto_f)
aba.set_row(1, 34)
linha = 3
primeira = linha
for s in secoes:
    aba.merge_range(linha, 0, linha, 2, s["titulo"], secao)
    aba.set_row(linha, 22)
    linha += 1
    for c in s["campos"]:
        aba.set_row(linha, 21)
        # Nos recebidos, a obrigação só vale se houver benefício; a dica da pergunta explica.
        aba.write(linha, 0, c["rotulo"], obrig if c.get("obrigatorio") else rotulo)
        aba.write_blank(linha, 1, None, resposta)
        aba.write(linha, 2, c["dica"], dica)
        opcoes = ["Sim", "Não"] if c["tipo"] == "simnao" else c.get("opcoes")
        if opcoes:
            aba.data_validation(linha, 1, linha, 1, {"validate": "list", "source": opcoes,
                                "error_title": "Escolha na lista", "error_message": "Escolha uma das opções da lista."})
        linha += 1
    linha += 1
aba.ignore_errors({"number_stored_as_text": f"B{primeira + 1}:B{linha}"})
aba.freeze_panes(2, 0)
aba.protect("", {"format_columns": True, "format_rows": True})
aba.set_portrait()
aba.set_paper(9)
aba.fit_to_pages(1, 0)
aba.repeat_rows(0, 1)
aba.set_selection("B5")
livro.close()
