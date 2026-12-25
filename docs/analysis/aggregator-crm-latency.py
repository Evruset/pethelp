"""Summarise observed portal requests without writing identifiers or bodies."""
import json
from collections import defaultdict
from math import ceil
from pathlib import Path
from statistics import median

source = Path(__file__).with_name('aggregator-crm-ui') / 'evidence.json'
groups = defaultdict(list)
for step in json.loads(source.read_text(encoding='utf-8'))['steps']:
    for request in step['http']:
        path = request['url'].partition('?')[0]
        if request['method'] != 'POST' or '/clinic/' not in path:
            continue
        if request.get('status') != 200:
            continue
        api = (request.get('nest') or {}).get('ms')
        if api is None:
            raise ValueError(f"Missing API timing at frame {step['n']}")
        route = path.rsplit('/', 1)[-1]
        groups[route].append((step['n'], request['ms'], api))


def summarize(title, rows):
    if not rows:
        return
    values = sorted(row[1] for row in rows)
    api = [row[2] for row in rows]
    deltas = [total - handler for _, total, handler in rows]
    print(f'| {title} | {len(rows)} | {median(values):g} | '
          f'{values[ceil(len(values) * .95) - 1]} | {median(api):g} | {median(deltas):g} |')


print('| Выборка | n | Медиана браузера | p95 браузера | Медиана NestJS | Медиана разности |')
print('|---|---:|---:|---:|---:|---:|')
summarize('Все операции', [row for rows in groups.values() for row in rows])
summarize('Первое наблюдение каждого действия', [rows[0] for rows in groups.values()])
summarize('Повторные наблюдения', [row for rows in groups.values() for row in rows[1:]])
for route, rows in groups.items():
    summarize(route, rows)
