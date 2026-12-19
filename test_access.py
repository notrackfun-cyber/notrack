"""Offline gate regression tests. No chain requests or persistent test keys."""
import time, unittest, threading, requests
from unittest.mock import patch
from eth_account import Account
from eth_account.messages import encode_defunct
import access
from server import Handler, ThreadingHTTPServer

class Gate(unittest.TestCase):
    def test_threshold(self):
        with patch.object(access,'AGE',60):
            self.assertFalse(access.value(20*10**18-1,18,10**8,8,90,100)['eligible'])
            self.assertTrue(access.value(20*10**18,18,10**8,8,90,100)['eligible'])
            for price,stamp in [(0,90),(-1,90),(1,39),(1,101)]:
                with self.assertRaises(ValueError):
                    access.value(500,0,price,0,stamp,100)

    def test_login(self):
        server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        url='http://127.0.0.1:'+str(server.server_port)
        client=requests.Session()
        client.headers.update(Host='127.0.0.1:8137',Origin='http://127.0.0.1:8137')
        def post(path,**data):
            return client.post(url+'/api/'+path,json=data,timeout=3)
        def workspace():
            return client.get(url+'/app/workspace.js').status_code
        owner=Account.create()
        def sign(signer):
            data=post('challenge',address=owner.address,chain=1).json()
            sig=signer.sign_message(encode_defunct(text=data['message'])).signature.hex()
            return dict(nonce=data['nonce'],signature=sig)
        with patch.multiple(access,READY=True,CHAIN=1,AGE=60), patch.object(access,'holdings') as read:
            self.assertEqual(workspace(),401)
            self.assertEqual(post('verify',**sign(Account.create())).status_code,401)
            read.assert_not_called()
            read.return_value=access.value(1999,2,1,0,10,10)
            self.assertEqual(post('verify',**sign(owner)).status_code,403)
            self.assertEqual(workspace(),401)
            read.return_value=access.value(2000,2,1,0,10,10)
            data=sign(owner)
            self.assertEqual(post('verify',**data).status_code,200)
            self.assertEqual(post('verify',**data).status_code,401)
            self.assertEqual(workspace(),200)
            read.side_effect=TimeoutError()
            self.assertEqual(post('status').status_code,503)
            self.assertEqual(workspace(),401)
            read.side_effect=None
            self.assertEqual(post('verify',**sign(owner)).status_code,200)
            self.assertEqual(post('logout').status_code,200)
            self.assertEqual(workspace(),401)
