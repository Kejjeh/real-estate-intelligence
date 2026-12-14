"""Check public data fields, without exporting names or contact information."""
from acquire import get, rows, U
from concurrent.futures import ThreadPoolExecutor
def inventory(k):
    if k in ['pit','mke','sales']:
        print(k,rows(get(U[k]).content).fieldnames)
    elif k=='cle':
        print(k,[f['name'] for f in get(U[k],f='json').json()['fields']])
    else:
        print(k,list(get(U[k],**{'$limit':1}).json()[0]))
with ThreadPoolExecutor(5) as pool:
    list(pool.map(inventory,['buf','bs','cle','mke','pit','sales']))
