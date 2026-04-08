import json
import sys
from pathlib import Path

from openpyxl import load_workbook

ROLE_MARKERS = [
    'Auxiliar',
    'Assistente',
    'Supervisor',
    'Inspetor',
    'Encarregado',
    'Tecnico',
    'Técnico',
    'Analista',
    'Coordenador',
    'Gerente',
    'Pintor',
    'Operador',
    'Montador',
    'Caldeireiro',
    'Soldador',
    'Eletricista',
    'Mecanico',
    'Mecânico',
    'Rigger',
]


def normalize_text(value):
    if value is None:
        return ''
    return str(value).strip()


def split_name_and_role(raw_value):
    text = normalize_text(raw_value)
    if not text:
        return '', ''

    for marker in ROLE_MARKERS:
        marker_index = text.find(marker)
        if marker_index > 3:
            return text[:marker_index].strip(), text[marker_index:].strip()

    for index in range(1, len(text) - 1):
        prev_char = text[index - 1]
        current_char = text[index]
        next_char = text[index + 1]
        if prev_char.isupper() and current_char.isupper() and next_char.islower():
            return text[:index].strip(), text[index:].strip()

    return text, ''


def parse_file(path_str):
    workbook = load_workbook(path_str, read_only=True, data_only=True)
    worksheet = workbook.active
    imported = []

    for row in worksheet.iter_rows(min_row=3, values_only=True):
        matricula = normalize_text(row[0] if len(row) > 0 else '')
        raw_name = row[1] if len(row) > 1 else ''
        cpf = normalize_text(row[3] if len(row) > 3 else '')

        if not matricula and not raw_name and not cpf:
            continue

        nome, funcao = split_name_and_role(raw_name)
        imported.append(
            {
                'matricula': matricula,
                'nome': nome,
                'funcao': funcao,
                'cpf': cpf,
                'sispat': normalize_text(row[4] if len(row) > 4 else ''),
                'regime': normalize_text(row[5] if len(row) > 5 else ''),
                'cidade': normalize_text(row[6] if len(row) > 6 else ''),
                'telefone': normalize_text(row[7] if len(row) > 7 else ''),
                'email': normalize_text(row[8] if len(row) > 8 else ''),
                'aso_status': normalize_text(row[9] if len(row) > 9 else ''),
                'fonte_cadastro': 'MiO',
            }
        )

    return imported


def main():
    if len(sys.argv) < 2:
        raise SystemExit('Uso: python import_mio.py <caminho-do-xlsx>')

    file_path = Path(sys.argv[1]).expanduser()
    if not file_path.exists():
        raise SystemExit(f'Arquivo nao encontrado: {file_path}')

    payload = {
        'source': str(file_path),
        'records': parse_file(str(file_path)),
    }
    print(json.dumps(payload, ensure_ascii=False))


if __name__ == '__main__':
    main()
