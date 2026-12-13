"""Delayed-feature, same-fit transfer experiment. Emits aggregate diagnostics only."""
from pathlib import Path
import argparse
import hashlib
import json
import os
for key in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[key] = '1'

import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor
from series import SERIES

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'site' / 'data'
SEED = 357
FIRST, WARM, BEGIN = 1991, 1999, 2006
NAMES = ['Persistence', '3-year trend', 'Ridge', 'Forest', 'XGBoost', 'Blend']
N = len(SERIES)


def read_crosswalk(path, sha):
    s = path.read_text(encoding='utf-8-sig')
    info = json.loads(s.split('window.Coverage=', 1)[1].split(';', 1)[0])
    if info['hashes']['hpi_at_metro.csv'] != sha:
        raise ValueError('Coverage and validation require the same source vintage.')
    rows = json.loads(s.split('window.Coverage.metros=', 1)[1].split('.map(row', 1)[0])
    ids = [int(row[9]) for row in rows if row[9] is not None]
    if len(ids) != len(set(ids)) or not set(SERIES.values()).issubset(ids):
        raise ValueError('Duplicate or missing FHFA series')
    # Deterministic geographic tie breaking within the external group.
    return list(SERIES.values()) + sorted(set(ids) - set(SERIES.values())), len(rows)-len(ids)


def load(path, ids):
    raw = pd.read_csv(path, names=['name', 'id', 'y', 'q', 'hpi', 'se'],
                      encoding='latin1', na_values=['-'])
    data = raw.loc[raw.id.isin(ids)].copy()
    if not data.q.between(1, 4).all() or (data.hpi.dropna() <= 0).any():
        raise ValueError('Invalid quarterly panel')
    data['t'] = 4*data.y+data.q
    h = data.pivot(index='t', columns='id', values='hpi')[ids]
    end = int((max(h.index)-3)//4)
    if end < 2026:
        raise ValueError('Short FHFA panel')
    return h.reindex(range(h.index.min(), end*4+4)), end


def make_features(h, end):
    x, target = [], []
    for year in range(FIRST, end+1):
        # Predict Q3 y-1 to Q3 y, using only data through Q1 y-1.
        k = (year-1)*4+1
        history = h.loc[k-20:k].to_numpy()
        assert history.shape[0] == 21
        annual = 100*(history[4:]/history[:-4]-1)
        def trend(q):
            return 100*((history[-1]/history[-q-1])**(4/q)-1)
        z = np.stack([trend(4), trend(12), 100*(history[-1]/history[-2]-1),
                      annual[-12:].std(axis=0), 100*(history[-1]/history.max(axis=0)-1),
                      annual[-5], trend(20)], axis=1)
        # Require the whole observable window. No imputation.
        z[~np.isfinite(history).all(axis=0)] = np.nan
        x.append(z)
        target.append((100*(h.loc[k+6]/h.loc[k+2]-1)).to_numpy())
    x, target = np.array(x), np.array(target)
    assert np.isfinite(x[:, :N]).all() and np.isfinite(target[:, :N]).all()
    return x, target


def predict(x, y, j, usable):
    # Labels for y-1 and y are explicitly purged. Training uses original 53 only.
    fit_x = x[:j-1, :N].reshape(-1, x.shape[-1])
    fit_y = y[:j-1, :N].ravel()
    assert len(fit_y) == (j-1)*N and j > 2
    scaler = StandardScaler().fit(fit_x)
    u = scaler.transform(fit_x)
    available = x[j, usable]
    v = scaler.transform(available)
    models = [Ridge(10),
              RandomForestRegressor(n_estimators=70, min_samples_leaf=14, max_features=.8,
                                    random_state=SEED, n_jobs=1),
              XGBRegressor(n_estimators=55, max_depth=3, learning_rate=.07, n_jobs=1,
                           random_state=SEED)]
    preds = [m.fit(u, fit_y).predict(v) for m in models]
    p = np.stack([available[:, 0], available[:, 1], *preds, np.mean(preds, axis=0)])
    assert np.isfinite(p).all()
    return p


def radii(residuals, year):
    # Earlier out-of-sample errors only. 80% empirical symmetric residual band.
    years = [y for y in residuals if y <= year-2]
    assert max(years) == year-2
    z = np.concatenate([residuals[y] for y in years], axis=1)
    assert z.shape == (len(NAMES), (year-WARM-1)*N)
    rank = min(z.shape[1], int(np.ceil(.8*(z.shape[1]+1))))
    return np.sort(z, axis=1)[:, rank-1]


def rounded(items):
    assert np.isfinite(items).all()
    return [round(float(v), 5) for v in items]


def measure(p, target, widths):
    assert np.isfinite(target).all()
    k = int(np.ceil(.1*len(target)))
    winners = np.argsort(-target, kind='stable')[:k]
    metrics = []
    for prediction, radius in zip(p, widths):
        delta = prediction - target
        err = np.abs(delta)
        top = np.argsort(-prediction, kind='stable')[:k]
        # Interval score for 80% band, penalizing misses and excessive width.
        score = 2*radius + 10*np.maximum(0, err-radius)
        rank = spearmanr(prediction, target).statistic
        metrics.append(rounded([err.mean(), np.mean(delta**2), delta.mean(), rank,
                                np.sum(err <= radius), radius*2, np.mean(score),
                                target[top].mean(), np.sum(target[top] < 0),
                                len(np.intersect1d(top, winners))]))
    return {'n':len(target), 'k':k, 'mean':round(float(target.mean()), 5),
            'metrics':metrics}


def run(path, coverage):
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    ids, missing = read_crosswalk(coverage, sha)
    h, end = load(path, ids)
    x, y = make_features(h, end)
    # Mutation checks on actual source series. The feature vector may not change
    # when a large artificial move occurs between the feature and label dates.
    cut = (BEGIN-1)*4+1
    z = h.copy()
    z.loc[cut+1:] *= 1.5
    assert np.allclose(x[:BEGIN-FIRST+1], make_features(z,end)[0][:BEGIN-FIRST+1], equal_nan=True)
    errors, output = {}, []
    for year in range(WARM, end+1):
        j = year-FIRST
        valid = np.isfinite(x[j]).all(axis=1)
        assert valid[:N].all()
        p = predict(x, y, j, valid)
        if year == BEGIN:
            altered = y.copy()
            altered[j-1:] = -1000
            altered[:, N:] = -1000
            assert np.allclose(p, predict(x, altered, j, valid))
        actual = y[j, valid]
        errors[year] = np.abs(p[:, :N]-actual[:N])
        if year < BEGIN:
            continue
        widths = radii(errors, year)
        extra = np.isfinite(actual)
        extra[:N] = False
        output.append({'year':year,'core':measure(p[:, :N], actual[:N], widths),
                       'transfer':measure(p[:, extra], actual[extra], widths),
                       'noFeatures':int((~valid).sum()),
                       'noOutcome':int((~np.isfinite(actual)).sum())})
    return dict(sha=sha, names=NAMES, count=len(ids), noIndex=missing,
                original=N, start=BEGIN, end=end, rows=output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hpi', required=True, type=Path)
    parser.add_argument('--coverage', type=Path, default=BASE/'coverage.js')
    parser.add_argument('--out', type=Path, default=BASE/'validation.js')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = run(args.hpi, args.coverage)
    payload = 'window.ValidationData=' + json.dumps(result, allow_nan=False, separators=(',', ':')) + ';\n'
    if args.check:
        assert payload == args.out.read_text(encoding='utf8')
    else:
        tmp = args.out.with_suffix('.tmp')
        tmp.write_text(payload, encoding='utf-8')
        tmp.replace(args.out)
    for part in ['core', 'transfer']:
        print(part, sum(r[part]['n'] for r in result['rows']))
        for i, name in enumerate(NAMES):
            a = np.array([r[part]['metrics'][i] for r in result['rows']])
            print(name, a.mean(axis=0).round(3))

