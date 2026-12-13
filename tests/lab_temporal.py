"""Feature-window regression tests. No external data needed."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'models'))
import train as t
import numpy as np
import pandas as pd

end = 2026
years = np.arange(1984 * 4 + 3, 4 * end + 4)
rates = np.linspace(1.01, 1.07, t.N)
hpi = pd.DataFrame(100 * rates ** (np.arange(len(years))[:, None] / 4), index=years)
features, labels = t.features(hpi, end)
assert features.shape == (37, t.N, 7)
np.testing.assert_allclose(labels, np.repeat([100 * (rates-1)], 37, axis=0))
np.testing.assert_allclose(features[:, :, 1], labels)
np.testing.assert_allclose(features[:, :, 2], 100 * (np.repeat([rates], 37, axis=0) ** .25 - 1))
np.testing.assert_allclose(features[:, :, 3:5], 0, atol=1e-10)
np.testing.assert_allclose(features[:, :, 6], labels)
# Shock the 2006 outcome and everything later. The entire 2006 feature vector must be unchanged.
hpi.loc[2006 * 4 + 3:] *= 1.8
x2, y2 = t.features(hpi, end)
np.testing.assert_array_equal(x2[:17], features[:17])
np.testing.assert_array_equal(y2[:16], labels[:16])
assert np.min(y2[16] - labels[16]) > 80
assert np.min(x2[17, :, 0] - features[17, :, 0]) > 80
# Alter the final two outcomes alone. The analogue library cannot use these labels.
baseline = t.analogues(features, labels)
labels[-2:] = 1e9
assert t.analogues(features, labels) == baseline
print('OK: annual and quarterly feature windows, future shock isolation, lagged peers')
