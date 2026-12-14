"""Comparable screening context when local assessor use codes are unavailable."""
from districts import table
def tracts():
    _,stock=table('B25024',['E001','E004','M004','E005','M005'])
    _,rent=table('B25031',['E004','M004'])
    return [[k,*v,*rent[k]] for k,v in stock.items() if k.startswith('47157') and k in rent and v[0] and (v[1] or v[3])]

