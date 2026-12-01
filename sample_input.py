import pandas as pd
import json

columns = (
    ['engine_id', 'cycle'] +
    [f'op_setting_{i}' for i in range(1, 4)] +
    [f'sensor_{i}' for i in range(1, 22)]
)

df = pd.read_csv(
    'data/train_FD001.txt',
    sep=r'\s+',
    header=None,
    names=columns
)

sample = df.iloc[0].drop('engine_id').to_dict()

print(json.dumps(sample, indent=4))