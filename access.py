"""Wallet access for the local preview. All trust decisions happen here."""
import os, secrets, time, threading, json
from datetime import datetime, timezone
from http.cookies import SimpleCookie
from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

def contract(name):
    value=os.getenv("NOTRACK_"+name,"")
    if Web3.is_address(value) and int(value,16):
        return Web3.to_checksum_address(value)

TOKEN=contract("TOKEN")
FEED=contract("USD_FEED")
CHAIN=int(os.getenv("NOTRACK_CHAIN_ID","0"))
RPC=os.getenv("NOTRACK_RPC_URL","")
AGE=int(os.getenv("NOTRACK_FEED_MAX_AGE","0"))
READY=bool(TOKEN and FEED and TOKEN!=FEED and CHAIN>0 and RPC.startswith("https://") and AGE>0)
challenges={}
sessions={}
lock=threading.Lock()

def value(amount,decimals,price,scale,updated,now):
    if price<=0 or not 0<=now-updated<=AGE or updated<=0:
        raise ValueError("Invalid price")
    denominator=10**(decimals+scale)
    total=amount*price
    cents=total*100//denominator
    return {"eligible":total>=20*denominator,"usd":f"${cents//100}.{cents%100:02d}",
            "balance":str(amount).zfill(decimals+1)[:-decimals]+'.'+str(amount).zfill(decimals+1)[-decimals:] if decimals else str(amount),
            "updated":updated}

def holdings(address):
    w=Web3(Web3.HTTPProvider(RPC,request_kwargs={"timeout":6}))
    if w.eth.chain_id!=CHAIN:
        raise ValueError("RPC network mismatch")
    block=w.eth.block_number
    def call(target,sig,types,params=b""):
        data=Web3.keccak(text=sig)[:4]+params
        return w.codec.decode(types,w.eth.call({"to":target,"data":data},block_identifier=block))
    amount,=call(TOKEN,"balanceOf(address)",["uint256"],w.codec.encode(["address"],[address]))
    decimals,=call(TOKEN,"decimals()",["uint8"])
    scale,=call(FEED,"decimals()",["uint8"])
    rid,price,_,updated,answered=call(FEED,"latestRoundData()",["uint80","int256","uint256","uint256","uint80"])
    if not rid or answered<rid:
        raise ValueError("Incomplete price")
    return value(amount,decimals,price,scale,updated,int(time.time()))

def stamp(t):
    return datetime.fromtimestamp(t,timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")

def cleanup():
    with lock:
        for items in (challenges,sessions):
            for key,entry in list(items.items()):
                if entry["expires"]<=time.time():
                    items.pop(key,None)

def member(handler):
    jar=SimpleCookie(handler.headers.get("Cookie",""))
    key=jar["nt_access"].value if "nt_access" in jar else ""
    cleanup()
    return key,sessions.get(key)

def api(h):
    host=h.headers.get("Host","")
    origin="http://"+host
    def send(code,data,cookie=None):
        body=json.dumps(data).encode()
        h.send_response(code)
        h.send_header("Content-Type","application/json")
        h.send_header("Cache-Control","no-store")
        if cookie is not None:
            h.send_header("Set-Cookie",f"nt_access={cookie}; HttpOnly; SameSite=Strict; Path=/; Max-Age={900 if cookie else 0}")
        h.send_header("Content-Length",str(len(body)))
        h.end_headers()
        h.wfile.write(body)
    if host not in ("localhost:8137","127.0.0.1:8137") or h.headers.get("Origin")!=origin or h.headers.get("Content-Type")!="application/json":
        return send(403,{"error":"Use the local NOTRACK origin."})
    try:
        size=int(h.headers.get("Content-Length","0"))
        if not 0<size<=2048: raise ValueError()
        data=json.loads(h.rfile.read(size))
        if not isinstance(data,dict):raise ValueError()
    except ValueError:
        return send(400,{"error":"Invalid request."})
    key,entry=member(h)
    if h.path=="/api/logout":
        sessions.pop(key,None)
        return send(200,{},"")
    if h.path=="/api/config":
        return send(200,{"ready":READY,"chain":CHAIN,"token":TOKEN,"feed":FEED})
    if not READY:
        return send(503,{"error":"Token verification is not configured. Access is locked."})
    now=int(time.time())
    if h.path=="/api/challenge":
        address=data.get("address")
        if not isinstance(address,str) or not Web3.is_address(address) or data.get("chain")!=CHAIN:
            return send(400,{"error":"Select the configured chain and wallet."})
        address=Web3.to_checksum_address(address)
        nonce=secrets.token_hex(24)
        message=(f"{host} wants you to sign in with your Ethereum account:\n{address}\n\n"
                 "Sign in to NOTRACK and verify the $20 holding requirement. No transfer or approval.\n\n"
                 f"URI: {origin}/app/\nVersion: 1\nChain ID: {CHAIN}\nNonce: {nonce}\n"
                 f"Issued At: {stamp(now)}\nExpiration Time: {stamp(now+180)}")
        if len(challenges)>=500:return send(429,{"error":"Retry later."})
        challenges[nonce]=dict(address=address,message=message,expires=now+180)
        return send(200,dict(nonce=nonce,message=message))
    if h.path=="/api/verify":
        challenge=challenges.pop(str(data.get("nonce")),None)
        try:
            if not challenge or challenge["expires"]<=time.time():raise ValueError()
            address=Account.recover_message(encode_defunct(text=challenge["message"]),signature=data.get("signature"))
            if address!=challenge["address"]:raise ValueError()
        except Exception:
            return send(401,{"error":"Signature invalid or expired. Sign in again."})
        sessions.pop(key,None)
        key=secrets.token_urlsafe(32)
        entry=dict(address=address,expires=now+900)
    elif h.path!="/api/status" or not entry:
        return send(401,{"error":"Sign in to continue."})
    try:
        result=holdings(entry["address"])
    except Exception:
        sessions.pop(key,None)
        return send(503,{"error":"Balance or fresh USD price unavailable. Access is locked."},"")
    if not result["eligible"]:
        sessions.pop(key,None)
        return send(403,{**result,"error":"Hold at least $20 in NOTRACK to enter."},"")
    if h.path=="/api/status" and sessions.get(key) is not entry:
        return send(401,{"error":"Session ended."})
    entry["checked"]=time.time()
    sessions[key]=entry
    return send(200,{**entry,**result},key)

