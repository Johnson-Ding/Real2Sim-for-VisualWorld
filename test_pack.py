import json, runpy, unittest
from pathlib import Path
api=runpy.run_path('skills/open-world/scripts/preflight.py')
class TestPack(unittest.TestCase):
    def setUp(self):
        self.p=json.loads(Path('pack.json').read_text())
    def test_visibility(self):
        for role,d in api['prepare'](self.p).items():
            expected={e['id'] for e in self.p['events'] if e['to']=='*' or role in e['to']}
            self.assertEqual(expected,{e['id'] for e in d['observations']})
            early=api['witness']['project'](self.p,role,1)
            self.assertTrue(all(e['frame']==1 for e in early['observations']))
    def test_wrong_price(self):
        self.p['roles'][0]['price']=899
        with self.assertRaises(AssertionError): api['prepare'](self.p)
    def test_private(self):
        self.p['roles'][0]['lines'][0][2]='override'
        with self.assertRaises(AssertionError): api['prepare'](self.p)
    def test_intro(self):
        self.p['opening']['frames']=359
        with self.assertRaises(AssertionError): api['prepare'](self.p)
