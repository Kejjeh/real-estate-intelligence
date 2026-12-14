import sys,copy,json,unittest
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'pipeline'))
import watch
base=json.loads((root/'observations/2026-12-14.json').read_text())
class Watch(unittest.TestCase):
    def test_input(self):
        watch.validate(base,base['date'])
        for field,value in [('parcel',"1' OR 1=1"),('beds',[2,5]),('tax',0),('ask',True),('event','2027-03-01'),('other','hidden'),('url','https://example.org/home/5234'),('address','<script>'),('status','live')]:
            b=copy.deepcopy(base)
            b['rows'][0][field]=value
            with self.assertRaises(ValueError):watch.validate(b,b['date'])
        b=copy.deepcopy(base)
        b['rows'].append(b['rows'][0])
        with self.assertRaises(ValueError):watch.validate(b,b['date'])
    def test_history(self):
        b=copy.deepcopy(base)
        b['date']='2026-12-15'
        b['rows']=b['rows'][:2]
        b['checked']=[28]
        b['rows'][0]['ask']=210000
        b['rows'][0].pop('prior')
        d=watch.history([base,b],b['date'])
        self.assertEqual(d['coverage'][35],base['date'])
        self.assertEqual(d['coverage'][28],b['date'])
        self.assertEqual(len(d['rows']),12)
        self.assertEqual(len(d['rows'][0]['events']),2)
        self.assertEqual(len(d['rows'][1]['events']),1)
        self.assertEqual(d['rows'][1]['seen'],b['date'])
        self.assertEqual(d['rows'][2]['seen'],base['date'])
        self.assertEqual(d['rows'][0]['first'],base['date'])
if __name__=='__main__':unittest.main()
